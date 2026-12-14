const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const pptx = require('../lib/pptx-sync');
const { renderAdminPage } = require('../views/admin');

// 构造 stored（无压缩）zip，用作最小 PPTX 夹具
function makeZip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBuf = Buffer.from(name);
    const data = Buffer.from(content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    chunks.push(local, nameBuf, data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(files).length, 8);
  eocd.writeUInt16LE(Object.keys(files).length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, eocd]);
}

function fakePptx() {
  const slide = (title, bullet) =>
    `<?xml version="1.0"?><p:sld xmlns:a="urn:a" xmlns:p="urn:p"><a:t>${title}</a:t><a:t>${bullet}</a:t></p:sld>`;
  return makeZip({
    '[Content_Types].xml': '<Types/>',
    'ppt/slides/slide1.xml': slide('第一页标题', '要点一'),
    'ppt/slides/slide2.xml': slide('第二页标题', '要点二')
  });
}

test('转换命令为参数数组，路径不进 shell', () => {
  assert.deepEqual(pptx.sofficeArgs('/data/uploads/courseware-x.pptx', '/tmp/out'),
    ['--headless', '--norestore', '--convert-to', 'pdf', '--outdir', '/tmp/out', '/data/uploads/courseware-x.pptx']);
  const args = pptx.pdftoppmArgs('/tmp/out/a.pdf', '/tmp/out/page');
  assert.ok(args.includes('-jpeg') && args.includes('-l'));
  assert.equal(args[args.indexOf('-l') + 1], String(pptx.MAX_PAGES + 1), '多渲染一页以检测超页数');
});

test('页图按页码数字排序而非字典序', () => {
  assert.deepEqual(
    pptx.sortPageFiles(['page-10.jpg', 'page-2.jpg', 'page-1.jpg', 'a.pdf']),
    ['page-1.jpg', 'page-2.jpg', 'page-10.jpg']);
});

test('PPTX 文字抽取生成标题/要点，非法文件返回 null', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-pptx-'));
  const file = path.join(dir, 'a.pptx');
  fs.writeFileSync(file, fakePptx());
  assert.deepEqual(pptx.extractPptxTextSlides(file), [
    { title: '第一页标题', bullets: ['要点一'] },
    { title: '第二页标题', bullets: ['要点二'] }
  ]);
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(64)]));
  assert.equal(pptx.extractPptxTextSlides(file), null, '只有 PK 头的伪 PPTX 被识别为非法');
  fs.writeFileSync(file, Buffer.from('not a pptx at all........'));
  assert.equal(pptx.extractPptxTextSlides(file), null);
});

test('服务器缺 soffice/pdftoppm 时降级提示明确', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-pptx-'));
  const file = path.join(dir, 'a.pptx');
  fs.writeFileSync(file, fakePptx());
  const r = await pptx.convertCoursewareToSlideImages({
    filePath: file, ext: '.pptx', mediaDir: path.join(dir, 'uploads'),
    env: { PPTX_SOFFICE_BIN: '/nonexistent/soffice', PPTX_PDFTOPPM_BIN: '/nonexistent/pdftoppm' }
  });
  assert.equal(r.ok, false);
  assert.equal(r.missingTools, true);
  assert.ok(r.message.includes('服务器未安装 LibreOffice/Poppler'));
  assert.ok(r.message.includes('安装后重新上传即可自动同步'));
});

test('后台文案讲清传 PPT 自动同步，DEPLOY 有依赖安装说明', () => {
  const html = renderAdminPage({});
  assert.ok(html.includes('配套课件（选填）'));
  assert.ok(html.includes('播放音频时同步自动翻页'));
  assert.ok(html.includes('一个 PPT / PDF 或多张图片'));
  const deploy = fs.readFileSync(path.join(__dirname, '..', 'DEPLOY.md'), 'utf8');
  assert.ok(deploy.includes('apt-get install -y libreoffice-impress poppler-utils'));
  assert.ok(deploy.includes('which soffice pdftoppm'));
});

function hasTool(bin) {
  try { execFileSync('which', [bin], { stdio: 'ignore' }); return true; } catch { return false; }
}

test('真实 PDF 经 pdftoppm 转逐页图（无工具时跳过）', async (t) => {
  if (!hasTool('pdftoppm')) return t.skip('本机无 pdftoppm');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-pdf-'));
  const pdf = path.join(dir, 'a.pdf');
  // 最小一页 PDF
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 360] /Contents 4 0 R >>',
    '<< /Length 44 >>\nstream\n1 0 0 rg 0 0 640 360 re f\nendstream'
  ];
  let body = '%PDF-1.4\n';
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(body.length); body += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xrefAt = body.length;
  body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offsets.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  fs.writeFileSync(pdf, body);
  const mediaDir = path.join(dir, 'uploads');
  const r = await pptx.convertCoursewareToSlideImages({ filePath: pdf, ext: '.pdf', mediaDir });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.pages, 1);
  const img = fs.readFileSync(path.join(mediaDir, path.basename(r.slideUrls[0])));
  assert.equal(img[0], 0xff); assert.equal(img[1], 0xd8); // JPEG 头
});

test('集成：缺工具时上传 PPTX 降级文字同步且保留下载，伪 PPTX 被拒', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-pptx-it-'));
  const port = 19100 + Math.floor(Math.random() * 200);
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env, PORT: String(port), LKY_DATA_DIR: dir,
      ADMIN_INITIAL_PASSWORD: 'testpass123', COOKIE_SECURE: '0',
      PPTX_SOFFICE_BIN: '/nonexistent/soffice', PPTX_PDFTOPPM_BIN: '/nonexistent/pdftoppm'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const base = `http://127.0.0.1:${port}`;
  try {
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      try { const r = await fetch(base + '/course'); up = r.status === 200; if (up) await r.text(); }
      catch { await new Promise(r => setTimeout(r, 200)); }
    }
    assert.ok(up, '服务启动');
    let res = await fetch(base + '/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'testpass123' })
    });
    const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
    const jsonHeaders = { Cookie: cookie, 'Content-Type': 'application/json' };
    res = await fetch(base + '/api/admin/courses', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ title: 'PPT 同步测试课', duration: '0:30', published: true })
    });
    const created = (await res.json()).course;

    // 伪 PPTX（只有 PK 头）被拒
    res = await fetch(base + '/api/admin/upload-courseware?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'fake.pptx' },
      body: Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(256)])
    });
    assert.equal(res.status, 400);

    // 真 PPTX 结构 + 缺工具：降级文字卡同步，课件下载保留，at 平均分配 0/15
    res = await fetch(base + '/api/admin/upload-courseware?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('新人课.pptx') },
      body: fakePptx()
    });
    assert.equal(res.status, 200);
    const up1 = await res.json();
    assert.equal(up1.converted, 'text');
    assert.equal(up1.pages, 2);
    assert.ok(up1.warning.includes('服务器未安装 LibreOffice/Poppler'));
    assert.ok(fs.existsSync(path.join(dir, 'uploads', path.basename(up1.url))), '课件文件保留可下载');

    res = await fetch(base + '/api/admin/courses', { headers: { Cookie: cookie } });
    const course = (await res.json()).find(c => c.id === created.id);
    assert.equal(course.slides.length, 2);
    assert.deepEqual(course.slides.map(s => s.title), ['第一页标题', '第二页标题']);
    assert.deepEqual(course.slides.map(s => s.start), [0, 15], '按 30 秒时长平均分配翻页');
    assert.equal(course.coursewareName, '新人课.pptx');
  } finally {
    child.kill('SIGTERM');
  }
});
