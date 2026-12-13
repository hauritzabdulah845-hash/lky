'use strict';
// PPT/PDF 课件自动同步：与原小程序/H5 方案一致。
// 上传 PPTX/PPT 后服务端用 LibreOffice Impress(soffice) 转 PDF，
// 再用 Poppler(pdftoppm) 渲染逐页 JPEG，写入 course.slides 按音频时长平均翻页；
// PDF 直接 pdftoppm。服务器缺工具或转换失败时降级：保留课件文件下载，
// PPTX 尝试零依赖抽取文字生成文字卡片同步。零第三方依赖。
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { execFile } = require('child_process');

const MAX_PAGES = 100;
const MAX_TOTAL_IMAGE_BYTES = 80 * 1024 * 1024;
const CONVERT_TIMEOUT_MS = 120 * 1000;

// 工具路径可由环境变量覆盖（部署自检/测试模拟缺失时用）
function toolBins(env = process.env) {
  return {
    soffice: env.PPTX_SOFFICE_BIN || 'soffice',
    pdftoppm: env.PPTX_PDFTOPPM_BIN || 'pdftoppm'
  };
}

// 命令构造（execFile 参数数组，防命令注入；路径均为服务端生成）
function sofficeArgs(inputPath, outDir) {
  return ['--headless', '--norestore', '--convert-to', 'pdf', '--outdir', outDir, inputPath];
}
function pdftoppmArgs(pdfPath, outPrefix, maxPages = MAX_PAGES) {
  return ['-jpeg', '-r', '150', '-f', '1', '-l', String(maxPages + 1), pdfPath, outPrefix];
}

function runTool(bin, args, { timeoutMs = CONVERT_TIMEOUT_MS, env } = {}) {
  return new Promise((resolve) => {
    execFile(bin, args, { timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024, env },
      (err, stdout, stderr) => {
        if (!err) return resolve({ ok: true, stdout: String(stdout || '') });
        const missing = err.code === 'ENOENT';
        const timedOut = Boolean(err.killed) || err.signal === 'SIGKILL';
        resolve({ ok: false, missing, timedOut, error: String(stderr || err.message || '').slice(0, 500) });
      });
  });
}

// pdftoppm 页图命名 page-1.jpg / page-01.jpg / page-001.jpg，按页码数字排序
function sortPageFiles(names) {
  const num = (n) => {
    const m = String(n).match(/-(\d+)\.jpe?g$/i);
    return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
  };
  return [...names].filter(n => /\.jpe?g$/i.test(n)).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
}

// ---- PPTX 文字抽取（零依赖 zip 读取，仅供降级文字卡片） ----
function readZipEntries(buf) {
  // 找 End Of Central Directory
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65536); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  if (count > 2000) return null;
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (off + 46 > buf.length || buf.readUInt32LE(off) !== 0x02014b50) return null;
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    entries.set(name, { method, compSize, localOff });
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readZipEntry(buf, entry) {
  const off = entry.localOff;
  if (off + 30 > buf.length || buf.readUInt32LE(off) !== 0x04034b50) return null;
  const nameLen = buf.readUInt16LE(off + 26);
  const extraLen = buf.readUInt16LE(off + 28);
  const start = off + 30 + nameLen + extraLen;
  const comp = buf.subarray(start, start + entry.compSize);
  if (comp.length !== entry.compSize || entry.compSize > 20 * 1024 * 1024) return null;
  try {
    if (entry.method === 0) return Buffer.from(comp);
    if (entry.method === 8) return zlib.inflateRawSync(comp, { maxOutputLength: 20 * 1024 * 1024 });
  } catch { return null; }
  return null;
}

function decodeXmlText(s) {
  return String(s)
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');
}

// 返回 [{title, bullets}]；不是合法 PPTX（无 slide 页）返回 null
function extractPptxTextSlides(filePath) {
  let buf;
  try { buf = fs.readFileSync(filePath); } catch { return null; }
  if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b) return null;
  const entries = readZipEntries(buf);
  if (!entries) return null;
  const slideNames = [...entries.keys()]
    .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]));
  if (!slideNames.length) return null;
  return slideNames.slice(0, MAX_PAGES).map((name) => {
    const xmlBuf = readZipEntry(buf, entries.get(name));
    const xml = xmlBuf ? xmlBuf.toString('utf8') : '';
    const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)]
      .map(m => decodeXmlText(m[1]).trim()).filter(Boolean);
    return {
      title: (texts[0] || '').slice(0, 60),
      bullets: texts.slice(1, 9).map(t => t.slice(0, 200))
    };
  });
}

const MISSING_TOOLS_MESSAGE = '服务器未安装 LibreOffice/Poppler，PPT 已保存为下载文件；安装后重新上传即可自动同步';

/**
 * 把已落盘的课件文件转成逐页图并复制进 mediaDir。
 * 成功: { ok:true, pages, slideUrls:['/media/...'] }
 * 失败: { ok:false, missingTools:boolean, message }
 */
async function convertCoursewareToSlideImages({ filePath, ext, mediaDir, env = process.env, timeoutMs = CONVERT_TIMEOUT_MS }) {
  const bins = toolBins(env);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-pptx-'));
  const generated = [];
  try {
    let pdfPath = filePath;
    if (ext !== '.pdf') {
      const r = await runTool(bins.soffice, sofficeArgs(filePath, tmpDir), {
        timeoutMs, env: { ...process.env, HOME: tmpDir }
      });
      if (!r.ok) {
        return { ok: false, missingTools: r.missing, message: r.missing ? MISSING_TOOLS_MESSAGE : 'PPT 转换失败，课件已保存为下载文件；请确认文件可正常打开后重新上传' };
      }
      const pdfs = fs.readdirSync(tmpDir).filter(n => n.toLowerCase().endsWith('.pdf'));
      if (!pdfs.length) return { ok: false, missingTools: false, message: 'PPT 转换失败，课件已保存为下载文件；请确认文件可正常打开后重新上传' };
      pdfPath = path.join(tmpDir, pdfs[0]);
    }
    const outPrefix = path.join(tmpDir, 'page');
    const r2 = await runTool(bins.pdftoppm, pdftoppmArgs(pdfPath, outPrefix), { timeoutMs });
    if (!r2.ok) {
      return { ok: false, missingTools: r2.missing, message: r2.missing ? MISSING_TOOLS_MESSAGE : '课件转图片失败，课件已保存为下载文件；请确认文件可正常打开后重新上传' };
    }
    const pages = sortPageFiles(fs.readdirSync(tmpDir));
    if (!pages.length) return { ok: false, missingTools: false, message: '课件没有可渲染的页面，已保存为下载文件' };
    if (pages.length > MAX_PAGES) {
      return { ok: false, missingTools: false, message: `课件超过 ${MAX_PAGES} 页，已保存为下载文件；请拆分后重新上传` };
    }
    let total = 0;
    for (const name of pages) total += fs.statSync(path.join(tmpDir, name)).size;
    if (total > MAX_TOTAL_IMAGE_BYTES) {
      return { ok: false, missingTools: false, message: '课件页图总大小超过 80MB，已保存为下载文件；请压缩图片后重新上传' };
    }
    fs.mkdirSync(mediaDir, { recursive: true });
    const stamp = Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
    const slideUrls = pages.map((name, i) => {
      const filename = `course-slide-${stamp}-${String(i + 1).padStart(3, '0')}.jpg`;
      const dest = path.join(mediaDir, filename);
      fs.copyFileSync(path.join(tmpDir, name), dest);
      generated.push(dest);
      return `/media/${filename}`;
    });
    return { ok: true, pages: slideUrls.length, slideUrls };
  } catch (err) {
    generated.forEach(f => { try { fs.unlinkSync(f); } catch {} });
    return { ok: false, missingTools: false, message: '课件转换异常，课件已保存为下载文件；请稍后重新上传' };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

module.exports = {
  MAX_PAGES, MISSING_TOOLS_MESSAGE,
  toolBins, sofficeArgs, pdftoppmArgs, sortPageFiles,
  extractPptxTextSlides, convertCoursewareToSlideImages
};
