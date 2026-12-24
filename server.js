const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { URL } = require('url');

const store = require('./lib/store');
const pptxSync = require('./lib/pptx-sync');
const geo = require('./lib/geo');
const { renderHomePage } = require('./views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('./views/insights');
const { renderAdminPage } = require('./views/admin');
const { renderDownloadPage } = require('./views/download');
const { renderPrivacyPage } = require('./views/chrome');
const { renderCoursePage, renderCourseDetailPage, safeAudioUrl, safeMediaUrl, parseDurationSec, averageSlideStarts, effectiveSlideStarts } = require('./views/course');
const { getAppVersion } = require('./lib/app-version');
const { renderNotFoundPage } = require('./views/design');
const baiduSubmit = require('./lib/baidu-submit');
const baiduAutoPush = require('./lib/baidu-auto-push');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
// 后台上传的音频放 data/uploads（部署保留 data/，不随代码覆盖丢失）
const MEDIA_DIR = path.join(store.DATA_DIR, 'uploads');
const AUDIO_MAX_BYTES = 120 * 1024 * 1024;
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
const COURSEWARE_MAX_BYTES = 50 * 1024 * 1024;
const AUDIO_EXTS = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };
// /media/* 可服务的文件类型：音频 + 封面/课件图 + 课件文件
const MEDIA_EXTS = {
  ...AUDIO_EXTS,
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
};
const SESSIONS = new Map(); // token -> expireTimestamp

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.ico': 'image/x-icon'
};

function securityHeaders(req) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "media-src 'self' https: blob:",
      "connect-src 'self' https:",
      "font-src 'self' data:",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  };
  if (isHttps(req)) headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  return headers;
}

function trustsProxy() {
  // 默认不信任任何转发头，避免客户端伪造来源 IP / HTTPS 状态；
  // 仅当反向代理已配置为覆盖并清洗转发头时，显式设置 TRUST_PROXY=1 启用。
  return process.env.TRUST_PROXY === '1';
}

function isHttps(req) {
  if (req.socket && req.socket.encrypted) return true;
  return trustsProxy() && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

// 登录/退出/后台写入的跨站校验：拒绝明确跨站的浏览器请求（防 CSRF/登录 CSRF）。
// 无 Origin 的非浏览器客户端放行（浏览器 POST 通常会携带 Origin）；
// 只比对 Origin 的 host、不比对 scheme：站点在反向代理后以 HTTPS 对外、
// Node 只看到 HTTP 时，同源登录的 Origin 是 https://同域名，不能误伤。
function requestOriginAllowed(req) {
  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  if (origin === 'null') return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = String(req.headers.host || '').toLowerCase();
    return Boolean(host) && parsed.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function rejectCrossOrigin(req, res) {
  if (requestOriginAllowed(req)) return false;
  sendJson(req, res, 403, { ok: false, error: '请求来源校验失败，请刷新页面后重试' });
  return true;
}

const ASSET_VERSION = (() => {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf-8'));
    return String(pkg.version || '1');
  } catch { return '1'; }
})();

function acceptsGzip(req) {
  return /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
}

// 文本响应 gzip：HTML/CSS/JS/JSON/XML/TXT/SVG 压缩后体积通常降 60%+；
// 小响应（<1KB）不压，避免无谓 CPU。带 Vary 防缓存串味。
// HEAD 与 GET 返回相同状态码与响应头（含 Content-Length），但不返回 body。
function send(req, res, status, contentType, body, extraHeaders = {}) {
  const isHead = req.method === 'HEAD';
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  const compressible = /^(text\/|application\/(json|xml|javascript)|image\/svg)/.test(contentType);
  if (compressible && buf.length >= 1024 && acceptsGzip(req)) {
    const gz = zlib.gzipSync(buf, { level: 6 });
    res.writeHead(status, {
      'Content-Type': contentType,
      'Content-Encoding': 'gzip',
      'Content-Length': gz.length,
      'Vary': 'Accept-Encoding',
      ...securityHeaders(req),
      ...extraHeaders
    });
    return res.end(isHead ? undefined : gz);
  }
  res.writeHead(status, { 'Content-Type': contentType, 'Content-Length': buf.length, 'Vary': 'Accept-Encoding', ...securityHeaders(req), ...extraHeaders });
  res.end(isHead ? undefined : buf);
}

function sendJson(req, res, status, obj) {
  send(req, res, status, 'application/json; charset=utf-8', JSON.stringify(obj));
}

function parseBody(req, maxBytes = 6 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let len = 0;
    req.on('data', chunk => {
      len += chunk.length;
      if (len > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf-8');
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function safeDecode(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

function getCookie(req, name) {
  const header = req.headers.cookie || '';
  const parts = header.split(';').map(v => v.trim());
  for (const p of parts) {
    if (p.startsWith(name + '=')) return safeDecode(p.slice(name.length + 1));
  }
  return null;
}

function isAuthed(req) {
  const token = getCookie(req, 'zx_admin_token');
  if (!token) return false;
  const exp = SESSIONS.get(token);
  if (!exp || Date.now() > exp) {
    SESSIONS.delete(token);
    return false;
  }
  return true;
}

function sessionCookie(req, token, maxAge) {
  // 默认带 Secure（生产走 HTTPS；localhost 亦可）。本地局域网 HTTP 调试可设 COOKIE_SECURE=0。
  const secure = process.env.COOKIE_SECURE === '0' ? '' : '; Secure';
  return `zx_admin_token=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

// 团队成员归属：专属链接 ?ref=<slug> 首次进入时写 Cookie（30 天），
// 后续无参数访问继续显示该成员的二维码/微信/电话；成员停用或不存在则回退主站。
const MEMBER_COOKIE = 'lky_ref';
const MEMBER_COOKIE_MAX_AGE = 30 * 24 * 3600;

function memberCookie(req, slug) {
  const secure = process.env.COOKIE_SECURE === '0' ? '' : '; Secure';
  return `${MEMBER_COOKIE}=${encodeURIComponent(slug)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MEMBER_COOKIE_MAX_AGE}${secure}`;
}

// 解析本次请求的成员归属。ref 参数优先：指向启用成员则归属并刷新 Cookie；
// 指向不存在/停用成员则本次回退主站（不清除已有 Cookie，避免渠道参数误伤归属）；
// 无 ref 参数时看 Cookie，成员仍启用才归属。
function resolveMemberAttribution(req, parsedUrl) {
  const ref = parsedUrl.searchParams.get('ref');
  if (ref !== null && ref.trim() !== '') {
    const member = store.findEnabledMember(ref);
    return member ? { member, setCookie: true } : { member: null, setCookie: false };
  }
  const cookieSlug = getCookie(req, MEMBER_COOKIE);
  const member = cookieSlug ? store.findEnabledMember(cookieSlug) : null;
  return { member, setCookie: false };
}

function memberPageHeaders(req, attribution) {
  return attribution && attribution.setCookie && attribution.member
    ? { 'Set-Cookie': memberCookie(req, attribution.member.slug) }
    : {};
}

// 登录失败限流：同一 IP 15 分钟内失败 5 次锁定 15 分钟
const LOGIN_FAILS = new Map(); // ip -> { count, firstAt, lockedUntil }
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function clientIp(req) {
  if (trustsProxy()) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xff) return xff;
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function loginLockedMinutes(ip) {
  const rec = LOGIN_FAILS.get(ip);
  if (!rec || !rec.lockedUntil) return 0;
  const remain = rec.lockedUntil - Date.now();
  return remain > 0 ? Math.ceil(remain / 60000) : 0;
}

function recordLoginFail(ip) {
  const now = Date.now();
  let rec = LOGIN_FAILS.get(ip);
  if (!rec || now - rec.firstAt > LOGIN_WINDOW_MS) rec = { count: 0, firstAt: now, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= LOGIN_MAX_FAILS) rec.lockedUntil = now + LOGIN_WINDOW_MS;
  LOGIN_FAILS.set(ip, rec);
}

// 埋点限流：同一 IP 每分钟最多 120 次，防刷爆 analytics
const TRACK_HITS = new Map(); // ip -> { count, windowStart }
function trackAllowed(ip) {
  const now = Date.now();
  let rec = TRACK_HITS.get(ip);
  if (!rec || now - rec.windowStart > 60000) rec = { count: 0, windowStart: now };
  rec.count += 1;
  TRACK_HITS.set(ip, rec);
  if (TRACK_HITS.size > 10000) TRACK_HITS.clear();
  return rec.count <= 120;
}

function makeSlug(input) {
  const cleaned = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || ('geo-' + Date.now().toString(36));
}

// Resolve only real files contained by PUBLIC_DIR. Checking a string prefix is
// insufficient: `/app/public-extra/file` also starts with `/app/public`.
// realpath additionally prevents a symlink inside public/ from exposing files
// elsewhere on the host.
function resolvePublicFile(rel) {
  try {
    const root = fs.realpathSync(PUBLIC_DIR);
    const file = fs.realpathSync(path.resolve(root, rel));
    const relative = path.relative(root, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
    return file;
  } catch {
    return null;
  }
}

// /media/* 只服务 data/uploads 下的音频/图片/课件文件，realpath 防目录穿越与符号链接外逃
function resolveMediaFile(rel) {
  try {
    if (!MEDIA_EXTS[path.extname(rel).toLowerCase()]) return null;
    const root = fs.realpathSync(MEDIA_DIR);
    const file = fs.realpathSync(path.resolve(root, rel));
    const relative = path.relative(root, file);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
    return file;
  } catch {
    return null;
  }
}

// 音频文件服务：支持 Range（拖动进度/断点续播）与 ETag
function serveMedia(req, res, pathname) {
  const rel = pathname.replace(/^\/media\//, '');
  const full = resolveMediaFile(rel);
  let stat;
  try { if (full) stat = fs.statSync(full); } catch {}
  if (!full || !stat || !stat.isFile()) {
    return send(req, res, 404, 'text/plain; charset=utf-8', 'Not Found');
  }
  const contentType = MEDIA_EXTS[path.extname(full).toLowerCase()];
  const etag = '"' + stat.size + '-' + Math.floor(stat.mtimeMs) + '"';
  const baseHeaders = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600, must-revalidate',
    'ETag': etag,
    ...securityHeaders(req)
  };
  const range = String(req.headers.range || '').match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] !== '' || range[2] !== '')) {
    let start;
    let end;
    if (range[1] === '') {
      const suffix = Number(range[2]);
      if (!suffix) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}`, ...securityHeaders(req) });
        return res.end();
      }
      start = Math.max(0, stat.size - suffix);
      end = stat.size - 1;
    } else {
      start = Number(range[1]);
      end = range[2] === '' ? stat.size - 1 : Math.min(Number(range[2]), stat.size - 1);
    }
    if (start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}`, ...securityHeaders(req) });
      return res.end();
    }
    res.writeHead(206, {
      ...baseHeaders,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': end - start + 1
    });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(full, { start, end }).pipe(res);
  }
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { 'ETag': etag, 'Cache-Control': baseHeaders['Cache-Control'], ...securityHeaders(req) });
    return res.end();
  }
  res.writeHead(200, { ...baseHeaders, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  return fs.createReadStream(full).pipe(res);
}

// 删除成员二维码文件：只删 public/uploads/member-*-qr.*，绝不碰主二维码
function deleteMemberQrFile(url) {
  const u = String(url || '');
  if (!/^\/public\/uploads\/member-[a-z0-9-]+-qr\.(jpg|png|webp)$/.test(u)) return;
  const file = resolvePublicFile(u.replace(/^\/public\//, ''));
  if (file) { try { fs.unlinkSync(file); } catch {} }
}

// 删除站内上传文件：只删 data/uploads 内文件，且没有其他课程还在引用时才删
function deleteMediaUrlIfUnreferenced(url, courses) {
  const u = String(url || '');
  if (!u.startsWith('/media/')) return;
  const referenced = (courses || []).some(c =>
    c.audioUrl === u || c.coverUrl === u || c.coursewareUrl === u ||
    (Array.isArray(c.slides) && c.slides.some(sl => sl.url === u)));
  if (referenced) return;
  const file = resolveMediaFile(u.replace(/^\/media\//, ''));
  if (file) { try { fs.unlinkSync(file); } catch {} }
}

// PPT 默认同步：按课程时长平均分配每页起始时间（round(index*duration/pages)）。
// 用户手动改过时间点（slidesManualTimes）时手动值优先，不自动重算。
function recalcAverageSlideTimes(course) {
  if (!course || course.slidesManualTimes) return;
  const slides = Array.isArray(course.slides) ? course.slides : [];
  if (!slides.length) return;
  const durationSec = parseDurationSec(course.duration);
  if (!(durationSec > 0)) return; // 时长未知：前台拿到音频真实时长后运行时平均分配
  const starts = averageSlideStarts(slides.length, durationSec);
  slides.forEach((sl, i) => { sl.start = starts[i]; });
}

function courseMediaUrls(course) {
  if (!course) return [];
  return [course.audioUrl, course.coverUrl, course.coursewareUrl,
    ...(Array.isArray(course.slides) ? course.slides.map(sl => sl.url) : [])].filter(Boolean);
}

// 通用后台上传：原始文件流落盘 data/uploads，验扩展名+文件头+大小，成功回调 (url, size, ext)
function handleMediaUpload(req, res, options, onSaved) {
  const rawName = safeDecode(String(req.headers['x-filename'] || ''));
  const ext = path.extname(rawName).toLowerCase();
  if (!options.exts.includes(ext)) {
    req.resume();
    return sendJson(req, res, 400, { ok: false, error: options.extError });
  }
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > options.maxBytes) {
    req.resume();
    return sendJson(req, res, 413, { ok: false, error: options.sizeError });
  }
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const tmpPath = path.join(MEDIA_DIR, `.tmp-upload-${crypto.randomBytes(8).toString('hex')}`);
  const out = fs.createWriteStream(tmpPath);
  let size = 0;
  let head = Buffer.alloc(0);
  let failed = false;
  const cleanup = () => { try { fs.unlinkSync(tmpPath); } catch {} };
  req.on('data', chunk => {
    if (failed) return;
    size += chunk.length;
    if (head.length < 16) head = Buffer.concat([head, chunk]).subarray(0, 16);
    if (size > options.maxBytes) {
      failed = true;
      out.destroy();
      cleanup();
      sendJson(req, res, 413, { ok: false, error: options.sizeError });
      req.destroy();
      return;
    }
    out.write(chunk);
  });
  req.on('error', () => { if (!failed) { failed = true; out.destroy(); cleanup(); } });
  req.on('end', () => {
    if (failed) return;
    out.end(() => {
      if (size === 0) {
        cleanup();
        return sendJson(req, res, 400, { ok: false, error: '文件为空，请重新选择文件上传' });
      }
      const finalExt = options.validateHead(head, ext);
      if (!finalExt) {
        cleanup();
        return sendJson(req, res, 400, { ok: false, error: options.headError });
      }
      const filename = `${options.prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}${finalExt}`;
      const finalPath = path.join(MEDIA_DIR, filename);
      try {
        fs.renameSync(tmpPath, finalPath);
      } catch {
        cleanup();
        return sendJson(req, res, 500, { ok: false, error: '文件保存失败，请稍后重试' });
      }
      onSaved(`/media/${filename}`, size, rawName);
    });
  });
}

// 后台上传音频到指定课程（无 courseId 时兼容旧版：绑定第一门课）
function handleAudioUpload(req, res, settings, courseId) {
  const courses = store.getCourses(settings);
  const course = courseId ? courses.find(c => c.id === courseId) : courses[0];
  if (!course) {
    req.resume();
    return sendJson(req, res, 404, { ok: false, error: '课程不存在，请先在音频课程管理里新增课程' });
  }
  handleMediaUpload(req, res, {
    exts: Object.keys(AUDIO_EXTS),
    maxBytes: AUDIO_MAX_BYTES,
    prefix: 'audio-course',
    extError: '只支持 mp3 / m4a / aac / wav / ogg 音频文件',
    sizeError: '音频文件不能超过 120MB',
    headError: '音频内容与扩展名不一致，请上传真实的 mp3/m4a/aac/wav/ogg 文件',
    validateHead: (head, ext) => {
      const detected = store.detectAudioType(head);
      const allowed = { mp3: ['.mp3'], m4a: ['.m4a', '.aac'], aac: ['.aac'], wav: ['.wav'], ogg: ['.ogg'] };
      return detected && allowed[detected].includes(ext) ? ext : null;
    }
  }, (url, size) => {
    const previous = course.audioUrl;
    course.audioUrl = url;
    const duration = req.headers['x-audio-duration'];
    if (typeof duration === 'string' && /^(?:\d{1,4}:)?\d{1,2}:[0-5]\d$/.test(duration)) course.duration = duration;
    recalcAverageSlideTimes(course); // 换音频后按时长重算平均翻页（手动时间优先）
    course.updatedAt = new Date().toISOString();
    const saved = store.saveCourses(courses);
    if (previous && previous !== url) deleteMediaUrlIfUnreferenced(previous, saved);
    if (course.published !== false) notifyBaidu(settings, ['course', `course/${course.id}`]);
    return sendJson(req, res, 200, { ok: true, url, size, courseId: course.id });
  });
}

// 后台上传封面图 / 课件图（kind=cover|slide），jpg/png/webp 单张 ≤10MB
function handleCourseImageUpload(req, res, settings, courseId, kind) {
  const courses = store.getCourses(settings);
  const course = courses.find(c => c.id === courseId);
  if (!course) {
    req.resume();
    return sendJson(req, res, 404, { ok: false, error: '课程不存在，请先保存课程再上传图片' });
  }
  if (!['cover', 'slide'].includes(kind)) {
    req.resume();
    return sendJson(req, res, 400, { ok: false, error: '图片类型不合法' });
  }
  handleMediaUpload(req, res, {
    exts: ['.jpg', '.jpeg', '.png', '.webp'],
    maxBytes: IMAGE_MAX_BYTES,
    prefix: kind === 'cover' ? 'course-cover' : 'course-slide',
    extError: '只支持 jpg / png / webp 图片',
    sizeError: '图片不能超过 10MB',
    headError: '图片内容不合法，请上传真实的 jpg/png/webp 图片',
    validateHead: head => {
      const detected = store.detectImageType(head);
      return detected ? '.' + detected : null;
    }
  }, (url, size) => {
    let previous = '';
    let slide = null;
    if (kind === 'cover') {
      previous = course.coverUrl;
      course.coverUrl = url;
    } else {
      slide = { id: 'slide-' + Date.now().toString(36) + crypto.randomBytes(2).toString('hex'), url, start: null };
      course.slides = [...(course.slides || []), slide];
      recalcAverageSlideTimes(course); // 上传课件后自动按时长平均分配，无需逐页填时间
    }
    course.updatedAt = new Date().toISOString();
    const saved = store.saveCourses(courses);
    if (previous && previous !== url) deleteMediaUrlIfUnreferenced(previous, saved);
    if (course.published !== false) notifyBaidu(settings, ['course', `course/${course.id}`]);
    return sendJson(req, res, 200, { ok: true, url, size, courseId: course.id, slide });
  });
}

// 后台上传 PPT 课件（pptx/ppt/pdf ≤50MB）：自动转逐页图写入 slides 与音频同步翻页
// （与原小程序/H5 一致），课件文件本身保留前台查看/下载。
// 服务器缺 LibreOffice/Poppler 或转换失败时不丢文件：保留下载，
// PPTX 尝试抽文字生成文字卡片同步，并给后台明确提示。
function handleCoursewareUpload(req, res, settings, courseId) {
  const courses = store.getCourses(settings);
  const course = courses.find(c => c.id === courseId);
  if (!course) {
    req.resume();
    return sendJson(req, res, 404, { ok: false, error: '课程不存在，请先保存课程再上传课件' });
  }
  handleMediaUpload(req, res, {
    exts: ['.pdf', '.ppt', '.pptx'],
    maxBytes: COURSEWARE_MAX_BYTES,
    prefix: 'courseware',
    extError: '只支持 pdf / ppt / pptx 课件文件',
    sizeError: '课件文件不能超过 50MB',
    headError: '课件内容与扩展名不一致，请上传真实的 pdf/ppt/pptx 文件',
    validateHead: (head, ext) => {
      const detected = store.detectCoursewareType(head);
      return detected && '.' + detected === ext ? ext : null;
    }
  }, async (url, size, rawName) => {
    const ext = path.extname(url).toLowerCase();
    const filePath = resolveMediaFile(url.replace(/^\/media\//, ''));
    // PPTX 结构校验：zip 里没有 slide 页的不是真 PPTX，直接拒绝且不落课程
    let textSlides = null;
    if (ext === '.pptx') {
      textSlides = filePath ? pptxSync.extractPptxTextSlides(filePath) : null;
      if (!textSlides) {
        if (filePath) { try { fs.unlinkSync(filePath); } catch {} }
        return sendJson(req, res, 400, { ok: false, error: '课件内容与扩展名不一致，请上传真实的 pptx 文件' });
      }
    }
    const previous = course.coursewareUrl;
    const previousSlideUrls = (Array.isArray(course.slides) ? course.slides : []).map(sl => sl.url).filter(Boolean);
    course.coursewareUrl = url;
    course.coursewareName = path.basename(String(rawName || '')).slice(0, 160);
    course.updatedAt = new Date().toISOString();

    let converted = false;
    let pages = 0;
    let warning = '';
    const result = filePath
      ? await pptxSync.convertCoursewareToSlideImages({ filePath, ext, mediaDir: MEDIA_DIR })
      : { ok: false, missingTools: false, message: '课件文件保存异常，请重新上传' };
    if (result.ok) {
      course.slides = result.slideUrls.map((slideUrl, i) => ({
        id: 'slide-' + Date.now().toString(36) + '-' + (i + 1),
        url: slideUrl,
        title: textSlides && textSlides[i] ? textSlides[i].title : '',
        bullets: textSlides && textSlides[i] ? textSlides[i].bullets : [],
        start: null
      }));
      course.slidesManualTimes = false; // 新课件按音频时长平均自动翻页
      recalcAverageSlideTimes(course);
      converted = true;
      pages = result.pages;
    } else if (textSlides && textSlides.length) {
      // 降级文字卡片：页图缺失时前台展示标题/要点，仍随音频同步翻页
      course.slides = textSlides.map((sl, i) => ({
        id: 'slide-' + Date.now().toString(36) + '-' + (i + 1),
        url: '', title: sl.title, bullets: sl.bullets, start: null
      }));
      course.slidesManualTimes = false;
      recalcAverageSlideTimes(course);
      converted = 'text';
      pages = textSlides.length;
      warning = result.message + '；已先用 PPT 文字生成同步页，安装依赖后重新上传即可显示原版页面图';
    } else {
      warning = result.message;
    }
    const saved = store.saveCourses(courses);
    if (previous && previous !== url) deleteMediaUrlIfUnreferenced(previous, saved);
    if (converted) previousSlideUrls.forEach(u => deleteMediaUrlIfUnreferenced(u, saved));
    if (course.published !== false) notifyBaidu(settings, ['course', `course/${course.id}`]);
    return sendJson(req, res, 200, {
      ok: true, url, size, courseId: course.id, name: course.coursewareName,
      converted, pages, warning,
      message: converted === true
        ? `PPT 已转换 ${pages} 页，播放音频时将同步自动翻页`
        : (warning || '课件文件上传成功，前台可查看/下载')
    });
  });
}

// 解析时间点输入：秒数或 mm:ss / h:mm:ss，返回整数秒或 null
function parseSlideStart(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 && value <= 6 * 3600 ? Math.floor(value) : undefined;
  }
  const s = String(value).trim();
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    return n <= 6 * 3600 ? n : undefined;
  }
  const m = s.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (!m) return undefined;
  const total = Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return total <= 6 * 3600 ? total : undefined;
}

// 百度推送 Token 来源：后台 settings 优先（不用宝塔也能在后台填），
// 未填时回退环境变量 BAIDU_PUSH_TOKEN，两者都无/非法则不推送。
function resolveBaiduPushToken(settings) {
  const fromSettings = String((settings && settings.baiduPushToken) || '').trim();
  if (baiduSubmit.isValidBaiduToken(fromSettings)) return fromSettings;
  const fromEnv = String(process.env.BAIDU_PUSH_TOKEN || '').trim();
  return baiduSubmit.isValidBaiduToken(fromEnv) ? fromEnv : '';
}

function notifyBaidu(settings, paths) {
  const token = resolveBaiduPushToken(settings);
  if (!token) return;
  const base = geo.baseUrl(settings);
  const urls = [...new Set((Array.isArray(paths) ? paths : [])
    .filter(p => typeof p === 'string' && p.trim())
    .map(p => `${base}/${p.replace(/^\/+/, '')}`))];
  if (urls.length) void baiduSubmit.submitUrls({ site: geo.baiduSite(base), token, urls, logger: console });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = safeDecode(parsedUrl.pathname);
    // HEAD 与 GET 走同一套页面/静态路由（状态码与响应头一致，body 在 send/静态段抑制）；
    // 搜索引擎与站长验证抓取会用 HEAD 探活，返回 404 会被误判为站点不可达。
    const isHead = req.method === 'HEAD';
    const method = isHead ? 'GET' : req.method;

    // 1. Static files (/public/*)
    if (pathname.startsWith('/public/')) {
      const rel = pathname.replace(/^\/public\//, '');
      const full = resolvePublicFile(rel);
      let stat;
      try { if (full) stat = fs.statSync(full); } catch {}
      if (!full || !stat || !stat.isFile()) {
        return send(req, res, 404, 'text/plain; charset=utf-8', 'Not Found');
      }
      const ext = path.extname(full).toLowerCase();
      const versioned = parsedUrl.searchParams.has('v');
      const etag = '"' + stat.size + '-' + Math.floor(stat.mtimeMs) + '"';
      // 带 ?v=版本号 的静态资源长缓存一年 immutable；无版本号短缓存+ETag 协商
      const cacheControl = versioned
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=3600, must-revalidate';
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304, { 'ETag': etag, 'Cache-Control': cacheControl, ...securityHeaders(req) });
        return res.end();
      }
      const contentType = MIME[ext] || 'application/octet-stream';
      if ((ext === '.svg' || ext === '.css' || ext === '.js') && acceptsGzip(req)) {
        const gz = zlib.gzipSync(fs.readFileSync(full), { level: 6 });
        res.writeHead(200, {
          'Content-Type': contentType, 'Content-Encoding': 'gzip', 'Content-Length': gz.length,
          'Cache-Control': cacheControl, 'ETag': etag, 'Vary': 'Accept-Encoding', ...securityHeaders(req)
        });
        return res.end(isHead ? undefined : gz);
      }
      res.writeHead(200, {
        'Content-Type': contentType, 'Content-Length': stat.size,
        'Cache-Control': cacheControl, 'ETag': etag, ...securityHeaders(req)
      });
      if (isHead) return res.end();
      return fs.createReadStream(full).pipe(res);
    }

    // 1.5 上传音频文件 (/media/*，支持 Range)
    if (pathname.startsWith('/media/') && (req.method === 'GET' || req.method === 'HEAD')) {
      return serveMedia(req, res, pathname);
    }

    const settings = store.getSettings();
    const articles = store.getArticles();

    // 百度站长文件验证备用通道：只认后台保存的这一条精确根路径，不做任意文件读取。
    // 文件名与内容都已在 store 层校验；未配置、未成对或路径不匹配时继续走原有逻辑。
    if (method === 'GET'
      && settings.baiduVerifyFileName
      && settings.baiduVerifyFileContent
      && pathname === '/' + settings.baiduVerifyFileName) {
      return send(req, res, 200, 'text/html; charset=utf-8', settings.baiduVerifyFileContent);
    }

    // 团队成员归属：内容全站共用，仅二维码/微信/电话按成员切换（canonical 仍为主站 URL）
    const attribution = resolveMemberAttribution(req, parsedUrl);
    const pageSettings = store.applyMemberContact(settings, attribution.member);
    const pageHeaders = memberPageHeaders(req, attribution);

    // 2. GEO Crawler Files
    if (pathname === '/robots.txt' && method === 'GET') {
      return send(req, res, 200, 'text/plain; charset=utf-8', geo.generateRobotsTxt(settings));
    }
    if (pathname === '/sitemap.xml' && method === 'GET') {
      return send(req, res, 200, 'application/xml; charset=utf-8', geo.generateSitemapXml(settings, articles, store.getCourses(settings)));
    }
    if (pathname === '/llms.txt' && method === 'GET') {
      return send(req, res, 200, 'text/plain; charset=utf-8', geo.generateLlmsTxt(settings, articles));
    }

    // 3. Public SSR Pages
    if (pathname === '/' && method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderHomePage(pageSettings, articles, store.getCourses(settings)), pageHeaders);
    }
    if ((pathname === '/download' || pathname === '/download/') && method === 'GET') {
      const version = await getAppVersion();
      return send(req, res, 200, 'text/html; charset=utf-8', renderDownloadPage(pageSettings, version), pageHeaders);
    }
    if ((pathname === '/course' || pathname === '/course/') && method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderCoursePage(pageSettings, store.getCourses(settings)), pageHeaders);
    }
    // PPT 当前页按需接口：前台不内嵌全部页图，播放翻到哪页才取哪页
    if (pathname === '/api/course-slide' && method === 'GET') {
      const courseId = parsedUrl.searchParams.get('courseId') || '';
      const index = Number(parsedUrl.searchParams.get('index'));
      const courses = store.getCourses(settings);
      const course = courses.find(c => c.id === courseId && (c.published !== false || isAuthed(req)));
      const slides = course && Array.isArray(course.slides)
        ? course.slides
          .map(sl => ({
            markup: sl.markup, url: safeMediaUrl(sl.url),
            start: sl.start,
            title: typeof sl.title === 'string' ? sl.title.trim() : '',
            bullets: Array.isArray(sl.bullets) ? sl.bullets.filter(b => typeof b === 'string' && b.trim()) : []
          }))
          .filter(sl => sl.url || sl.title || sl.bullets.length)
        : [];
      if (!course || !Number.isInteger(index) || index < 0 || index >= slides.length) {
        return sendJson(req, res, 404, { ok: false, error: '课件页不存在' });
      }
      const starts = effectiveSlideStarts(slides, parseDurationSec(course.duration));
      const sl = slides[index];
      return sendJson(req, res, 200, {
        ok: true,
        index,
        total: slides.length,
        slide: { markup: sl.markup, url: sl.url, start: starts[index], title: sl.title, bullets: sl.bullets }
      });
    }
    if (pathname.startsWith('/course/') && method === 'GET') {
      const courseId = pathname.replace(/^\/course\//, '').replace(/\/$/, '');
      const courses = store.getCourses(settings);
      const course = courses.find(c => c.id === courseId && (c.published !== false || isAuthed(req)));
      if (!course) return send(req, res, 404, 'text/html; charset=utf-8', renderNotFoundPage('课程不存在'));
      // 前台详情浏览计数（「链客云光哥 · 创始人 · N 次浏览」）；后台预览与 HEAD 探活不计数
      const counted = course.published !== false && !isAuthed(req) && !isHead
        ? (store.incrementCourseViews(settings, course.id) || course)
        : course;
      return send(req, res, 200, 'text/html; charset=utf-8', renderCourseDetailPage(pageSettings, counted, courses), pageHeaders);
    }
    if ((pathname === '/privacy' || pathname === '/privacy/') && method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderPrivacyPage(pageSettings), pageHeaders);
    }
    if (pathname === '/insights' && method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderInsightsListPage(pageSettings, articles), pageHeaders);
    }
    if (pathname.startsWith('/insights/') && method === 'GET') {
      const slug = pathname.replace(/^\/insights\//, '').replace(/\/$/, '');
      const art = articles.find(a => a.slug === slug && (a.status === 'published' || isAuthed(req)));
      if (!art) return send(req, res, 404, 'text/html; charset=utf-8', renderNotFoundPage('文章不存在'));
      return send(req, res, 200, 'text/html; charset=utf-8', renderArticleDetailPage(pageSettings, art, articles), pageHeaders);
    }

    // 4. Public Analytics Beacon
    if (pathname === '/api/track' && req.method === 'POST') {
      if (!trackAllowed(clientIp(req))) {
        return sendJson(req, res, 429, { ok: false, error: 'Too Many Requests' });
      }
      const body = await parseBody(req, 64 * 1024);
      // 成员归属以服务端 Cookie 为准（前端传值不可信）；首访 Cookie 未生效时
      // 允许用链接 ref 参数兜底，但必须对应启用中的成员。
      const cookieMember = store.findEnabledMember(getCookie(req, MEMBER_COOKIE) || '');
      const refMember = cookieMember ? null
        : store.findEnabledMember(String(body.member || body.ref || ''));
      body.member = (cookieMember || refMember || {}).slug || '';
      store.recordAnalyticsEvent(body);
      return sendJson(req, res, 200, { ok: true });
    }

    // 5. Admin Page & Auth APIs
    if (pathname === '/admin' && method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderAdminPage(settings));
    }
    if (pathname === '/api/admin/login' && req.method === 'POST') {
      if (rejectCrossOrigin(req, res)) return;
      const ip = clientIp(req);
      const locked = loginLockedMinutes(ip);
      if (locked > 0) {
        return sendJson(req, res, 429, { ok: false, error: `登录失败次数过多，请 ${locked} 分钟后再试` });
      }
      const body = await parseBody(req);
      const result = store.verifyPassword(body.password || '', settings);
      if (!result.ok) {
        recordLoginFail(ip);
        return sendJson(req, res, 401, { ok: false, error: '管理密码不正确' });
      }
      LOGIN_FAILS.delete(ip);
      if (result.needsUpgrade) store.setAdminPassword(body.password); // 旧 SHA-256 自动升级 scrypt
      const token = crypto.randomBytes(24).toString('hex');
      SESSIONS.set(token, Date.now() + 7 * 24 * 3600 * 1000);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        ...securityHeaders(req),
        'Set-Cookie': sessionCookie(req, token, 604800)
      });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (pathname === '/api/admin/logout' && req.method === 'POST') {
      if (rejectCrossOrigin(req, res)) return;
      const token = getCookie(req, 'zx_admin_token');
      if (token) SESSIONS.delete(token);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        ...securityHeaders(req),
        'Set-Cookie': sessionCookie(req, '', 0)
      });
      return res.end(JSON.stringify({ ok: true }));
    }

    // 6. Protected Admin APIs
    if (pathname.startsWith('/api/admin/')) {
      if (!isAuthed(req)) return sendJson(req, res, 401, { ok: false, error: 'Unauthorized' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && rejectCrossOrigin(req, res)) return;

      if (pathname === '/api/admin/analytics' && req.method === 'GET') {
        const summary = store.getAnalyticsSummary();
        const nameBySlug = new Map(store.getMembers().map(m => [m.slug, m.name]));
        summary.memberStats = (summary.memberStats || []).map(ms => ({
          ...ms,
          name: ms.slug ? (nameBySlug.get(ms.slug) || ms.slug) : '主站（无成员归属）'
        }));
        return sendJson(req, res, 200, summary);
      }
      if (pathname === '/api/admin/analytics/export.csv' && req.method === 'GET') {
        const { events } = store.getAnalytics();
        const header = '时间,访客ID,设备,动作,页面,详情,来源,媒介,活动,原始来源,成员归属\n';
        const rows = events.map(e =>
          [e.ts, e.sid, e.device, e.type, e.path, e.label, e.source || e.ref, e.medium, e.campaign, e.ref, e.member || '']
            .map(v => store.csvCell(v)).join(',')
        ).join('\n');
        res.writeHead(200, {
          ...securityHeaders(req),
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="zhixun-analytics.csv"'
        });
        return res.end('\uFEFF' + header + rows);
      }

      if (pathname === '/api/admin/articles' && req.method === 'GET') {
        return sendJson(req, res, 200, articles);
      }
      if (pathname === '/api/admin/articles' && req.method === 'POST') {
        const body = await parseBody(req);
        const check = store.validateArticleInput(body, articles);
        if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
        const now = new Date().toISOString();
        const fields = {
          title: check.title,
          slug: check.slug,
          category: check.category,
          coverUrl: check.coverUrl,
          coverAlt: check.coverAlt,
          ctaType: body.ctaType || 'ai',
          summary: body.summary || '',
          content: body.content || '',
          faqs: Array.isArray(body.faqs) ? body.faqs : [],
          status: body.status === 'draft' ? 'draft' : 'published',
          updatedAt: now
        };
        let list = [...articles];
        const previous = body.id ? articles.find(x => x.id === body.id) : null;
        if (body.id) {
          const idx = list.findIndex(x => x.id === body.id);
          list[idx] = { ...list[idx], ...fields };
        } else {
          list.unshift({ id: 'art-' + Date.now().toString(36), ...fields, createdAt: now });
        }
        store.saveArticles(list);
        const changedPaths = [];
        if (previous && previous.status === 'published' && (fields.status !== 'published' || previous.slug !== fields.slug)) {
          changedPaths.push('insights', `insights/${previous.slug}`);
        }
        if (fields.status === 'published') changedPaths.push('insights', `insights/${fields.slug}`);
        notifyBaidu(settings, changedPaths);
        return sendJson(req, res, 200, { ok: true, slug: check.slug });
      }
      if (pathname === '/api/admin/articles' && req.method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id');
        if (!articles.some(a => a.id === id)) {
          return sendJson(req, res, 404, { ok: false, error: '文章不存在' });
        }
        const removed = articles.find(a => a.id === id);
        const list = articles.filter(a => a.id !== id);
        store.saveArticles(list);
        if (removed.status === 'published') notifyBaidu(settings, ['insights', `insights/${removed.slug}`]);
        return sendJson(req, res, 200, { ok: true });
      }

      if (pathname === '/api/admin/change-password' && req.method === 'POST') {
        const body = await parseBody(req);
        const current = store.verifyPassword(body.currentPassword || '', settings);
        if (!current.ok) return sendJson(req, res, 400, { ok: false, error: '当前密码不正确' });
        if (body.newPassword !== body.confirmPassword) {
          return sendJson(req, res, 400, { ok: false, error: '两次输入的新密码不一致' });
        }
        const invalid = store.validateNewPassword(body.newPassword || '');
        if (invalid) return sendJson(req, res, 400, { ok: false, error: invalid });
        if (body.newPassword === body.currentPassword) {
          return sendJson(req, res, 400, { ok: false, error: '新密码不能与当前密码相同' });
        }
        store.setAdminPassword(body.newPassword);
        // 失效其他会话，保留当前会话
        const myToken = getCookie(req, 'zx_admin_token');
        for (const token of [...SESSIONS.keys()]) {
          if (token !== myToken) SESSIONS.delete(token);
        }
        return sendJson(req, res, 200, { ok: true });
      }

      if (pathname === '/api/admin/settings' && req.method === 'GET') {
        const safe = { ...settings };
        delete safe.adminPassHash;
        delete safe.adminSalt;
        // 百度推送 Token 不明文回显：只回已设置状态与尾号，后台留空保存不修改
        const savedToken = String(safe.baiduPushToken || '');
        delete safe.baiduPushToken;
        safe.baiduPushTokenSet = Boolean(savedToken);
        safe.baiduPushTokenTail = savedToken ? savedToken.slice(-4) : '';
        safe.baiduLastPush = baiduAutoPush.lastPush();
        return sendJson(req, res, 200, safe);
      }
      if (pathname === '/api/admin/settings' && req.method === 'POST') {
        const body = await parseBody(req);
        // 百度站长验证码：未传则保留原值，传了必须通过字符集校验（空串=清除）
        let baiduSiteVerification = settings.baiduSiteVerification || '';
        if (body.baiduSiteVerification !== undefined) {
          const check = store.validateBaiduSiteVerification(body.baiduSiteVerification);
          if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
          baiduSiteVerification = check.value;
        }
        // 百度推送 Token：未传则保留原值（后台留空不修改），传空串=清除，传值须为 16 位字母数字
        let baiduPushToken = settings.baiduPushToken || '';
        if (body.baiduPushToken !== undefined) {
          const check = store.validateBaiduPushToken(body.baiduPushToken);
          if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
          baiduPushToken = check.value;
        }
        // 百度文件验证：未传则保留原值，传了必须通过格式校验；文件名与内容须成对填写或同时留空
        let baiduVerifyFileName = settings.baiduVerifyFileName || '';
        if (body.baiduVerifyFileName !== undefined) {
          const check = store.validateBaiduVerifyFileName(body.baiduVerifyFileName);
          if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
          baiduVerifyFileName = check.value;
        }
        let baiduVerifyFileContent = settings.baiduVerifyFileContent || '';
        if (body.baiduVerifyFileContent !== undefined) {
          const check = store.validateBaiduVerifyFileContent(body.baiduVerifyFileContent);
          if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
          baiduVerifyFileContent = check.value;
        }
        if (Boolean(baiduVerifyFileName) !== Boolean(baiduVerifyFileContent)) {
          return sendJson(req, res, 400, { ok: false, error: '百度验证文件名和文件内容需同时填写或同时留空' });
        }
        const update = {
          baiduSiteVerification,
          baiduPushToken,
          baiduVerifyFileName,
          baiduVerifyFileContent,
          companyName: body.companyName || settings.companyName,
          siteTitle: body.siteTitle || settings.siteTitle,
          domain: (body.domain || settings.domain).replace(/^https?:\/\//, '').replace(/\/$/, ''),
          wechatId: body.wechatId || settings.wechatId,
          wechatName: body.wechatName || settings.wechatName,
          communityApp: body.communityApp || settings.communityApp,
          afternoonClass: body.afternoonClass || settings.afternoonClass,
          eveningClass: body.eveningClass || settings.eveningClass,
          heroScreenshotUrl: typeof body.heroScreenshotUrl === 'string' ? body.heroScreenshotUrl.trim().slice(0, 500) : (settings.heroScreenshotUrl || ''),
          cloudLiveShotUrl: typeof body.cloudLiveShotUrl === 'string' ? body.cloudLiveShotUrl.trim().slice(0, 500) : (settings.cloudLiveShotUrl || ''),
          founderPhotoUrl: typeof body.founderPhotoUrl === 'string' ? body.founderPhotoUrl.trim().slice(0, 500) : (settings.founderPhotoUrl || ''),
          founderStoryPhotoUrl: typeof body.founderStoryPhotoUrl === 'string' ? body.founderStoryPhotoUrl.trim().slice(0, 500) : (settings.founderStoryPhotoUrl || ''),
          productName: typeof body.productName === 'string' ? body.productName.trim().slice(0, 80) : (settings.productName || ''),
          productIntro: typeof body.productIntro === 'string' ? body.productIntro.trim().slice(0, 600) : (settings.productIntro || ''),
          productAudience: typeof body.productAudience === 'string' ? body.productAudience.trim().slice(0, 600) : (settings.productAudience || ''),
          productExperienceRules: typeof body.productExperienceRules === 'string' ? body.productExperienceRules.trim().slice(0, 600) : (settings.productExperienceRules || ''),
          productToolRelation: typeof body.productToolRelation === 'string' ? body.productToolRelation.trim().slice(0, 600) : (settings.productToolRelation || ''),
          companyAddress: typeof body.companyAddress === 'string' ? body.companyAddress.trim().slice(0, 200) : (settings.companyAddress || ''),
          icpNumber: typeof body.icpNumber === 'string' ? body.icpNumber.trim().slice(0, 80) : (settings.icpNumber || ''),
          publicSecurityNumber: typeof body.publicSecurityNumber === 'string' ? body.publicSecurityNumber.trim().slice(0, 80) : (settings.publicSecurityNumber || ''),
          contactPhone: typeof body.contactPhone === 'string' ? body.contactPhone.trim().slice(0, 40) : (settings.contactPhone || ''),
          contactEmail: typeof body.contactEmail === 'string' ? body.contactEmail.trim().slice(0, 120) : (settings.contactEmail || ''),
          apkSizeText: typeof body.apkSizeText === 'string' ? body.apkSizeText.trim().slice(0, 40) : (settings.apkSizeText || ''),
          apkUpdatedAt: typeof body.apkUpdatedAt === 'string' ? body.apkUpdatedAt.trim().slice(0, 40) : (settings.apkUpdatedAt || ''),
          apkMinAndroid: typeof body.apkMinAndroid === 'string' ? body.apkMinAndroid.trim().slice(0, 40) : (settings.apkMinAndroid || ''),
          customAnalyticsScript: body.customAnalyticsScript || ''
        };
        if (body.newPassword) {
          return sendJson(req, res, 400, { ok: false, error: '修改密码请使用「修改后台登录密码」功能（需验证当前密码）' });
        }
        store.saveSettings(update);
        return sendJson(req, res, 200, { ok: true });
      }

      if (pathname === '/api/admin/upload-qr' && req.method === 'POST') {
        const body = await parseBody(req, 5 * 1024 * 1024);
        const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) return sendJson(req, res, 400, { ok: false, error: '无效的图片格式' });
        const buf = Buffer.from(match[2], 'base64');
        // 验文件头，不信任声明的 MIME；扩展名以真实类型为准
        const ext = store.detectImageType(buf);
        if (!ext) return sendJson(req, res, 400, { ok: false, error: '图片内容不合法，请上传 PNG/JPG/WebP 图片' });
        const filename = `wechat-qr.${ext}`;
        const outPath = path.join(PUBLIC_DIR, 'uploads', filename);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, buf);
        const qrUrl = `/public/uploads/${filename}`;
        store.saveSettings({ qrUrl });
        return sendJson(req, res, 200, { ok: true, qrUrl });
      }

      // 团队成员专属二维码：成员各用自己的二维码/微信/电话，内容全站共用。
      // 专属链接形如 https://lky.zhixunsys.cn/?ref=<slug>。
      if (pathname === '/api/admin/members' && req.method === 'GET') {
        return sendJson(req, res, 200, store.getMembers());
      }
      if (pathname === '/api/admin/members' && req.method === 'POST') {
        const body = await parseBody(req);
        const members = store.getMembers();
        const check = store.validateMemberInput(body, members);
        if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
        const now = new Date().toISOString();
        let member;
        if (body.originalSlug) {
          member = members.find(m => m.slug === check.slug);
          Object.assign(member, check, { updatedAt: now });
        } else {
          member = { ...check, qrUrl: '', createdAt: now, updatedAt: now };
          members.push(member);
        }
        const saved = store.saveMembers(members);
        return sendJson(req, res, 200, { ok: true, member: saved.find(m => m.slug === check.slug), members: saved });
      }
      if (pathname === '/api/admin/members/toggle' && req.method === 'POST') {
        const body = await parseBody(req);
        const members = store.getMembers();
        const member = members.find(m => m.slug === String(body.slug || '').trim().toLowerCase());
        if (!member) return sendJson(req, res, 404, { ok: false, error: '成员不存在' });
        member.enabled = body.enabled !== false;
        member.updatedAt = new Date().toISOString();
        const saved = store.saveMembers(members);
        return sendJson(req, res, 200, { ok: true, member: saved.find(m => m.slug === member.slug), members: saved });
      }
      if (pathname === '/api/admin/members' && req.method === 'DELETE') {
        const slug = String(parsedUrl.searchParams.get('slug') || '').trim().toLowerCase();
        const members = store.getMembers();
        const member = members.find(m => m.slug === slug);
        if (!member) return sendJson(req, res, 404, { ok: false, error: '成员不存在' });
        const saved = store.saveMembers(members.filter(m => m.slug !== slug));
        deleteMemberQrFile(member.qrUrl);
        return sendJson(req, res, 200, { ok: true, members: saved });
      }
      if (pathname === '/api/admin/members/upload-qr' && req.method === 'POST') {
        const slug = String(parsedUrl.searchParams.get('slug') || '').trim().toLowerCase();
        const members = store.getMembers();
        const member = members.find(m => m.slug === slug);
        if (!member) return sendJson(req, res, 404, { ok: false, error: '成员不存在，请先保存成员再上传二维码' });
        const body = await parseBody(req, 5 * 1024 * 1024);
        const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) return sendJson(req, res, 400, { ok: false, error: '无效的图片格式' });
        const buf = Buffer.from(match[2], 'base64');
        // 与主二维码上传同一套校验：验文件头，不信任声明的 MIME
        const ext = store.detectImageType(buf);
        if (!ext) return sendJson(req, res, 400, { ok: false, error: '图片内容不合法，请上传 PNG/JPG/WebP 图片' });
        // 文件名带 slug 区分，不覆盖主二维码与其他成员二维码
        const filename = `member-${member.slug}-qr.${ext}`;
        const outPath = path.join(PUBLIC_DIR, 'uploads', filename);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, buf);
        const previous = member.qrUrl;
        member.qrUrl = `/public/uploads/${filename}`;
        member.updatedAt = new Date().toISOString();
        const saved = store.saveMembers(members);
        if (previous && previous !== member.qrUrl) deleteMemberQrFile(previous);
        return sendJson(req, res, 200, {
          ok: true, qrUrl: member.qrUrl,
          member: saved.find(m => m.slug === member.slug), members: saved
        });
      }

      // 音频课程库管理（后台持续上传多节课：音频/封面/PPT课件图/课件文件）
      // An unpublished working copy keeps the live media referenced during replacement.
      if (pathname === '/api/admin/courses/stage' && req.method === 'POST') {
        const { id } = await parseBody(req);
        const courses = store.getCourses(settings);
        const source = courses.find(c => c.id === id && c.published);
        if (!source) return sendJson(req,res,409,{ok:false,error:'课程状态已改变，请刷新'});
        const stage = { ...source, id: 'stage-'+crypto.randomBytes(10).toString('hex'),
          title: '未提交副本 · '+source.title, published:false, views:0,
          sort: (courses.at(-1)?.sort || 0)+1 };
        store.saveCourses([...courses,stage]);
        return sendJson(req,res,200,{ok:true,id:stage.id});
      }
      if (pathname === '/api/admin/courses' && req.method === 'GET') {
        return sendJson(req, res, 200, store.getCourses(settings));
      }
      if (pathname === '/api/admin/courses' && req.method === 'POST') {
        const body = await parseBody(req);
        const courses = store.getCourses(settings);
        const check = store.validateCourseInput(body, courses);
        if (check.error) return sendJson(req, res, 400, { ok: false, error: check.error });
        if (check.audioUrl && !safeAudioUrl(check.audioUrl)) {
          return sendJson(req, res, 400, { ok: false, error: '音频地址只支持站内 /media/ 路径或 https:// 直链' });
        }
        if (check.coverUrl && !safeMediaUrl(check.coverUrl)) {
          return sendJson(req, res, 400, { ok: false, error: '封面图地址只支持站内 /media/ 路径或 https:// 直链' });
        }
        if (check.coursewareUrl && !safeMediaUrl(check.coursewareUrl)) {
          return sendJson(req, res, 400, { ok: false, error: '课件地址只支持站内 /media/ 路径或 https:// 直链' });
        }
        const now = new Date().toISOString();
        let course;
        let wasPublic = false;
        const replacedUrls = [];
        if (body.id) {
          course = courses.find(c => c.id === body.id);
          wasPublic = course.published !== false;
          if (body.stageId) {
            const stage = courses.find(c => c.id === body.stageId && c.id.startsWith('stage-') && !c.published);
            if (!stage || !wasPublic || stage === course || body.baseTime !== course.updatedAt) {
              return sendJson(req,res,409,{ok:false,error:'课程已变化，未覆盖线上版本，请刷新核对'});
            }
            replacedUrls.push(...courseMediaUrls(course), ...courseMediaUrls(stage));
            course.slides = stage.slides;
            course.slidesManualTimes = stage.slidesManualTimes;
            course.coursewareName = stage.coursewareName;
            courses.splice(courses.indexOf(stage),1);
          }
          for (const key of ['audioUrl', 'coverUrl', 'coursewareUrl']) {
            if (course[key] && course[key] !== check[key]) replacedUrls.push(course[key]);
          }
          Object.assign(course, check, { updatedAt: now });
          if (!check.coursewareUrl && !/[.]html?$/i.test(course.coursewareName)) course.coursewareName = '';
          recalcAverageSlideTimes(course);
        } else {
          course = {
            id: 'course-' + Date.now().toString(36) + crypto.randomBytes(2).toString('hex'),
            ...check,
            slides: [],
            coursewareName: '',
            sort: courses.reduce((max, c) => Math.max(max, c.sort || 0), 0) + 1,
            createdAt: now,
            updatedAt: now
          };
          const position = body.position ?? courses.length + 1;
          if (!Number.isInteger(position) || position < 1 || position > courses.length + 1) {
            return sendJson(req, res, 400, { ok:false, error:'插入位置超出范围' });
          }
          courses.splice(position-1, 0, course);
          courses.forEach((item,i) => { item.sort = i+1; });
        }
        const saved = store.saveCourses(courses);
        for (const u of replacedUrls) deleteMediaUrlIfUnreferenced(u, saved);
        if (wasPublic || course.published !== false) notifyBaidu(settings, ['course', `course/${course.id}`]);
        return sendJson(req, res, 200, { ok: true, course: saved.find(c => c.id === course.id) });
      }
      if (pathname === '/api/admin/courses' && req.method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id');
        const courses = store.getCourses(settings);
        const course = courses.find(c => c.id === id);
        if (!course) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        const mediaUrls = courseMediaUrls(course);
        const saved = store.saveCourses(courses.filter(c => c.id !== id));
        for (const u of mediaUrls) deleteMediaUrlIfUnreferenced(u, saved);
        if (course.published !== false) notifyBaidu(settings, ['course', `course/${course.id}`]);
        return sendJson(req, res, 200, { ok: true });
      }
      if (pathname === '/api/admin/courses/reorder' && req.method === 'POST') {
        const { original, ids } = (await parseBody(req)) || {};
        const courses = store.getCourses(settings);
        if (!Array.isArray(original) || original.length !== courses.length || courses.some((c,i) => c.id !== original[i])) {
          return sendJson(req, res, 409, { ok:false, error:'课程顺序已变化，请刷新后重试' });
        }
        const byId = new Map(courses.map(c => [c.id,c]));
        if (!Array.isArray(ids) || ids.length !== courses.length || new Set(ids).size !== courses.length || ids.some(id => !byId.has(id))) {
          return sendJson(req, res, 400, { ok:false, error:'请提交完整且无重复的课程列表' });
        }
        const saved = store.saveCourses(ids.map((id,i) => ({ ...byId.get(id), sort:i+1 })));
        notifyBaidu(settings, ['course']);
        return sendJson(req, res, 200, { ok:true, courses:saved });
      }

      if (pathname === '/api/admin/courses/move' && req.method === 'POST') {
        const body = await parseBody(req);
        const courses = store.getCourses(settings);
        const idx = courses.findIndex(c => c.id === body.id);
        if (idx < 0) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        const target = body.direction === 'up' ? idx - 1 : body.direction === 'down' ? idx + 1 : -1;
        if (target < 0 || target >= courses.length) {
          return sendJson(req, res, 200, { ok: true, courses });
        }
        [courses[idx], courses[target]] = [courses[target], courses[idx]];
        courses.forEach((c, i) => { c.sort = i + 1; });
        const saved = store.saveCourses(courses);
        notifyBaidu(settings, ['course']);
        return sendJson(req, res, 200, { ok: true, courses: saved });
      }
      if (pathname === '/api/admin/courses/publish' && req.method === 'POST') {
        const body = await parseBody(req);
        const courses = store.getCourses(settings);
        const course = courses.find(c => c.id === body.id);
        if (!course) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        course.published = body.published !== false;
        course.updatedAt = new Date().toISOString();
        store.saveCourses(courses);
        notifyBaidu(settings, ['course', `course/${course.id}`]);
        return sendJson(req, res, 200, { ok: true, course });
      }
      if (pathname === '/api/admin/courses/html-deck' && req.method === 'POST') {
        const {courseId,pages,name} = await parseBody(req) || {};
        const courses = store.getCourses(settings);
        const course = courses.find(c=>c.id===courseId);
        const reject = error => sendJson(req,res,400,{ok:false,error});
        if (!course || course.published) return reject('请选择草稿或已上架课程的编辑副本');
        if (!Array.isArray(pages) || !pages.length || pages.length>200) return reject('课件应有 1–200 页');
        const manual = pages[0]?.start != null;
        const duration = parseDurationSec(course.duration);
        for (const [i,page] of pages.entries()) {
          if (!page || typeof page.title!=='string' || !page.title.trim() || page.title.length>120 ||
              !Array.isArray(page.bullets) || page.bullets.length>12 || page.bullets.some(b=>typeof b!=='string'||b.length>200)) {
            return reject(`第 ${i+1} 页内容不合规：标题最多 120 字，每页最多 12 段，每段最多 200 字`);
          }
          const t = page.start;
          if (manual ? (!Number.isSafeInteger(t) || (i===0 ? t!==0 : t<=pages[i-1].start) || (duration>0 && t>=duration)) : t!=null) {
            return reject(`第 ${i+1} 页时间无效，请全部省略或从 0 秒开始递增，且早于音频结束`);
          }
        }
        const old = courseMediaUrls(course);
        course.slides = pages.map(({title,bullets,start,markup})=>({markup:typeof markup==='string'?markup:undefined,id:'slide-'+crypto.randomBytes(10).toString('hex'),title,bullets,start:start??null,url:''}));
        course.coursewareUrl = '';
        course.coursewareName = typeof name==='string' && /[.]html?$/i.test(name) ? path.basename(name) : '课件.html';
        course.slidesManualTimes = manual;
        recalcAverageSlideTimes(course);
        course.updatedAt = new Date().toISOString();
        const saved = store.saveCourses(courses);
        for (const url of old) deleteMediaUrlIfUnreferenced(url,saved);
        return sendJson(req,res,200,{ok:true});
      }
      // 课件页时间点批量保存：times 为 [{slideId, start}]，start 支持秒数或 mm:ss；
      // 保存后按时间升序排列课件页（未设时间的保持原相对顺序排在已设之后由前台等分/手动处理）
      if (pathname === '/api/admin/courses/slide-times' && req.method === 'POST') {
        const body = await parseBody(req);
        const courses = store.getCourses(settings);
        const course = courses.find(c => c.id === body.courseId);
        if (!course) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        if (!Array.isArray(body.times)) return sendJson(req, res, 400, { ok: false, error: '时间列表格式不合法' });
        for (const item of body.times) {
          const slide = (course.slides || []).find(sl => sl.id === (item && item.slideId));
          if (!slide) return sendJson(req, res, 400, { ok: false, error: '课件页不存在，请刷新后台重试' });
          const start = parseSlideStart(item.start);
          if (start === undefined) {
            return sendJson(req, res, 400, { ok: false, error: '时间点格式不合法，请填 mm:ss（如 03:25）或秒数，且不能为负' });
          }
          slide.start = start;
        }
        // 已设时间的按升序排，未设时间的保持原序跟在后面
        const withStart = course.slides.filter(sl => sl.start !== null && sl.start !== undefined);
        const withoutStart = course.slides.filter(sl => sl.start === null || sl.start === undefined);
        withStart.sort((a, b) => a.start - b.start);
        course.slides = [...withStart, ...withoutStart];
        // 手动保存的时间点优先于自动平均；后台「平均分配」带 auto 标记，不锁死自动重算
        course.slidesManualTimes = body.auto ? false : withStart.some(sl => sl.start > 0);
        course.updatedAt = new Date().toISOString();
        const saved = store.saveCourses(courses);
        if (course.published !== false) notifyBaidu(settings, [`course/${course.id}`]);
        return sendJson(req, res, 200, { ok: true, course: saved.find(c => c.id === course.id) });
      }
      if (pathname === '/api/admin/courses/slide-move' && req.method === 'POST') {
        const body = await parseBody(req);
        const courses = store.getCourses(settings);
        const course = courses.find(c => c.id === body.courseId);
        if (!course) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        const idx = (course.slides || []).findIndex(sl => sl.id === body.slideId);
        if (idx < 0) return sendJson(req, res, 404, { ok: false, error: '课件页不存在' });
        const target = body.direction === 'up' ? idx - 1 : body.direction === 'down' ? idx + 1 : -1;
        if (target >= 0 && target < course.slides.length) {
          [course.slides[idx], course.slides[target]] = [course.slides[target], course.slides[idx]];
          course.updatedAt = new Date().toISOString();
          store.saveCourses(courses);
          if (course.published !== false) notifyBaidu(settings, [`course/${course.id}`]);
        }
        return sendJson(req, res, 200, { ok: true, course });
      }
      if (pathname === '/api/admin/courses/slide' && req.method === 'DELETE') {
        const courseId = parsedUrl.searchParams.get('courseId');
        const slideId = parsedUrl.searchParams.get('slideId');
        const courses = store.getCourses(settings);
        const course = courses.find(c => c.id === courseId);
        if (!course) return sendJson(req, res, 404, { ok: false, error: '课程不存在' });
        const slide = (course.slides || []).find(sl => sl.id === slideId);
        if (!slide) return sendJson(req, res, 404, { ok: false, error: '课件页不存在' });
        course.slides = course.slides.filter(sl => sl.id !== slideId);
        course.updatedAt = new Date().toISOString();
        const saved = store.saveCourses(courses);
        deleteMediaUrlIfUnreferenced(slide.url, saved);
        if (course.published !== false) notifyBaidu(settings, [`course/${course.id}`]);
        return sendJson(req, res, 200, { ok: true, course: saved.find(c => c.id === course.id) });
      }

      // 批量导入课程：兼容名片后端 MediaContent 导出数组与 lky 自身格式。
      // body 可为 {text: "<JSON字符串>", dryRun} / {items:[...], dryRun} / 直接数组（?dryRun=1 预览）。
      if (pathname === '/api/admin/courses/import' && req.method === 'POST') {
        let body;
        try {
          body = await parseBody(req, 2 * 1024 * 1024);
        } catch {
          return sendJson(req, res, 413, { ok: false, error: '导入内容过大（上限 2MB），请分批导入' });
        }
        let payload = body;
        let dryRun = parsedUrl.searchParams.get('dryRun') === '1';
        if (body && typeof body === 'object' && !Array.isArray(body)) {
          if (body.dryRun) dryRun = true;
          if (typeof body.text === 'string') {
            if (body.text.length > 2 * 1024 * 1024) {
              return sendJson(req, res, 413, { ok: false, error: '导入内容过大（上限 2MB），请分批导入' });
            }
            try {
              payload = JSON.parse(body.text);
            } catch {
              return sendJson(req, res, 400, { ok: false, error: 'JSON 格式不合法，请检查粘贴/上传的内容' });
            }
          } else if (body.payload !== undefined) {
            payload = body.payload;
          }
        }
        const courses = store.getCourses(settings);
        if (dryRun) {
          const plan = store.planCourseImport(payload, courses);
          if (plan.error) return sendJson(req, res, 400, { ok: false, error: plan.error });
          return sendJson(req, res, 200, { ok: true, dryRun: true, report: plan.report });
        }
        const result = store.applyCourseImport(payload, courses);
        if (result.error) return sendJson(req, res, 400, { ok: false, error: result.error });
        const saved = store.saveCourses(result.courses);
        notifyBaidu(settings, ['course', ...saved.filter(c => c.published !== false).map(c => `course/${c.id}`)]);
        return sendJson(req, res, 200, { ok: true, report: result.report, courses: saved });
      }

      if (pathname === '/api/admin/upload-audio' && req.method === 'POST') {
        return handleAudioUpload(req, res, settings, parsedUrl.searchParams.get('courseId') || '');
      }
      if (pathname === '/api/admin/upload-course-image' && req.method === 'POST') {
        return handleCourseImageUpload(req, res, settings,
          parsedUrl.searchParams.get('courseId') || '', parsedUrl.searchParams.get('kind') || '');
      }
      if (pathname === '/api/admin/upload-courseware' && req.method === 'POST') {
        return handleCoursewareUpload(req, res, settings, parsedUrl.searchParams.get('courseId') || '');
      }
    }

    return send(req, res, 404, 'text/html; charset=utf-8', renderNotFoundPage('页面未找到'));
  } catch (err) {
    console.error('[Server Error]', err);
    return sendJson(req, res, 500, { ok: false, error: 'Internal Server Error' });
  }
});

if (require.main === module) {
  // 退出前把防抖中的埋点刷盘，避免丢最近 2 秒数据
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.on(sig, () => { try { store.flushAnalytics(); } catch {} process.exit(0); });
  }
  // 排期文章到点后自动上线并推送百度；BAIDU_AUTO_PUSH=off 可关闭（更新脚本试运行时使用）
  if (process.env.BAIDU_AUTO_PUSH !== 'off') {
    const tick = () => baiduAutoPush.pushDueArticle({ token: resolveBaiduPushToken(store.getSettings()) })
      .catch(err => console.warn('[baidu-auto-push]', err && err.message));
    setTimeout(tick, 60 * 1000).unref();
    setInterval(tick, 5 * 60 * 1000).unref();
  }
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ 智讯网络科技｜链客云 GEO 官网与后台已启动: http://0.0.0.0:${PORT}`);
    console.log(`👉 后台管理地址: http://0.0.0.0:${PORT}/admin`);
  });
}

module.exports = { server, SESSIONS, LOGIN_FAILS, ASSET_VERSION, resolveBaiduPushToken };
