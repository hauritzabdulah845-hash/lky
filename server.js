const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { URL } = require('url');

const store = require('./lib/store');
const geo = require('./lib/geo');
const { renderHomePage } = require('./views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('./views/insights');
const { renderAdminPage } = require('./views/admin');
const { renderDownloadPage } = require('./views/download');
const { renderPrivacyPage } = require('./views/chrome');
const { renderCoursePage, safeAudioUrl } = require('./views/course');
const { getAppVersion } = require('./lib/app-version');
const { renderNotFoundPage } = require('./views/design');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
// 后台上传的音频放 data/uploads（部署保留 data/，不随代码覆盖丢失）
const MEDIA_DIR = path.join(store.DATA_DIR, 'uploads');
const AUDIO_MAX_BYTES = 120 * 1024 * 1024;
const AUDIO_EXTS = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };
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
      "script-src 'self' 'unsafe-inline' https:",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "media-src 'self' https:",
      "connect-src 'self' https:",
      "font-src 'self' data:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join('; ')
  };
  if (isHttps(req)) headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  return headers;
}

function isHttps(req) {
  if (req.socket && req.socket.encrypted) return true;
  return String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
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
function send(req, res, status, contentType, body) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  const compressible = /^(text\/|application\/(json|xml|javascript)|image\/svg)/.test(contentType);
  if (compressible && buf.length >= 1024 && acceptsGzip(req)) {
    const gz = zlib.gzipSync(buf, { level: 6 });
    res.writeHead(status, {
      'Content-Type': contentType,
      'Content-Encoding': 'gzip',
      'Content-Length': gz.length,
      'Vary': 'Accept-Encoding',
      ...securityHeaders(req)
    });
    return res.end(gz);
  }
  res.writeHead(status, { 'Content-Type': contentType, 'Content-Length': buf.length, 'Vary': 'Accept-Encoding', ...securityHeaders(req) });
  res.end(buf);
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

// 登录失败限流：同一 IP 15 分钟内失败 5 次锁定 15 分钟
const LOGIN_FAILS = new Map(); // ip -> { count, firstAt, lockedUntil }
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function clientIp(req) {
  if (process.env.TRUST_PROXY !== '0') {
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

// /media/* 只服务 data/uploads 下的音频文件，realpath 防目录穿越与符号链接外逃
function resolveMediaFile(rel) {
  try {
    if (!AUDIO_EXTS[path.extname(rel).toLowerCase()]) return null;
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
  const contentType = AUDIO_EXTS[path.extname(full).toLowerCase()];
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

// 后台上传音频：原始文件流落盘 data/uploads，验扩展名+文件头+大小，成功后写入 settings
function handleAudioUpload(req, res, settings) {
  const rawName = safeDecode(String(req.headers['x-filename'] || ''));
  const ext = path.extname(rawName).toLowerCase();
  if (!AUDIO_EXTS[ext]) {
    req.resume();
    return sendJson(req, res, 400, { ok: false, error: '只支持 mp3 / m4a / aac / wav / ogg 音频文件' });
  }
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > AUDIO_MAX_BYTES) {
    req.resume();
    return sendJson(req, res, 413, { ok: false, error: '音频文件不能超过 120MB' });
  }
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  const tmpPath = path.join(MEDIA_DIR, `.tmp-audio-${crypto.randomBytes(8).toString('hex')}`);
  const out = fs.createWriteStream(tmpPath);
  let size = 0;
  let head = Buffer.alloc(0);
  let failed = false;
  const cleanup = () => { try { fs.unlinkSync(tmpPath); } catch {} };
  req.on('data', chunk => {
    if (failed) return;
    size += chunk.length;
    if (head.length < 16) head = Buffer.concat([head, chunk]).subarray(0, 16);
    if (size > AUDIO_MAX_BYTES) {
      failed = true;
      out.destroy();
      cleanup();
      sendJson(req, res, 413, { ok: false, error: '音频文件不能超过 120MB' });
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
        return sendJson(req, res, 400, { ok: false, error: '音频文件为空，请重新选择文件上传' });
      }
      const detected = store.detectAudioType(head);
      const allowed = { mp3: ['.mp3'], m4a: ['.m4a', '.aac'], aac: ['.aac'], wav: ['.wav'], ogg: ['.ogg'] };
      if (!detected || !allowed[detected].includes(ext)) {
        cleanup();
        return sendJson(req, res, 400, { ok: false, error: '音频内容与扩展名不一致，请上传真实的 mp3/m4a/aac/wav/ogg 文件' });
      }
      const filename = `audio-course-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}${ext}`;
      const finalPath = path.join(MEDIA_DIR, filename);
      try {
        fs.renameSync(tmpPath, finalPath);
      } catch {
        cleanup();
        return sendJson(req, res, 500, { ok: false, error: '音频保存失败，请稍后重试' });
      }
      const url = `/media/${filename}`;
      const previous = String(settings.audioCourseUrl || '');
      store.saveSettings({ audioCourseUrl: url });
      // 清理上一份站内上传的旧音频，避免 data/uploads 越积越大
      if (previous.startsWith('/media/') && previous !== url) {
        const oldFile = resolveMediaFile(previous.replace(/^\/media\//, ''));
        if (oldFile) { try { fs.unlinkSync(oldFile); } catch {} }
      }
      return sendJson(req, res, 200, { ok: true, url, size });
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = safeDecode(parsedUrl.pathname);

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
        return res.end(gz);
      }
      res.writeHead(200, {
        'Content-Type': contentType, 'Content-Length': stat.size,
        'Cache-Control': cacheControl, 'ETag': etag, ...securityHeaders(req)
      });
      return fs.createReadStream(full).pipe(res);
    }

    // 1.5 上传音频文件 (/media/*，支持 Range)
    if (pathname.startsWith('/media/') && (req.method === 'GET' || req.method === 'HEAD')) {
      return serveMedia(req, res, pathname);
    }

    const settings = store.getSettings();
    const articles = store.getArticles();

    // 2. GEO Crawler Files
    if (pathname === '/robots.txt' && req.method === 'GET') {
      return send(req, res, 200, 'text/plain; charset=utf-8', geo.generateRobotsTxt(settings));
    }
    if (pathname === '/sitemap.xml' && req.method === 'GET') {
      return send(req, res, 200, 'application/xml; charset=utf-8', geo.generateSitemapXml(settings, articles));
    }
    if (pathname === '/llms.txt' && req.method === 'GET') {
      return send(req, res, 200, 'text/plain; charset=utf-8', geo.generateLlmsTxt(settings, articles));
    }

    // 3. Public SSR Pages
    if (pathname === '/' && req.method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderHomePage(settings, articles));
    }
    if ((pathname === '/download' || pathname === '/download/') && req.method === 'GET') {
      const version = await getAppVersion();
      return send(req, res, 200, 'text/html; charset=utf-8', renderDownloadPage(settings, version));
    }
    if ((pathname === '/course' || pathname === '/course/') && req.method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderCoursePage(settings));
    }
    if ((pathname === '/privacy' || pathname === '/privacy/') && req.method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderPrivacyPage(settings));
    }
    if (pathname === '/insights' && req.method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderInsightsListPage(settings, articles));
    }
    if (pathname.startsWith('/insights/') && req.method === 'GET') {
      const slug = pathname.replace(/^\/insights\//, '').replace(/\/$/, '');
      const art = articles.find(a => a.slug === slug && (a.status === 'published' || isAuthed(req)));
      if (!art) return send(req, res, 404, 'text/html; charset=utf-8', renderNotFoundPage('文章不存在'));
      return send(req, res, 200, 'text/html; charset=utf-8', renderArticleDetailPage(settings, art, articles));
    }

    // 4. Public Analytics Beacon
    if (pathname === '/api/track' && req.method === 'POST') {
      if (!trackAllowed(clientIp(req))) {
        return sendJson(req, res, 429, { ok: false, error: 'Too Many Requests' });
      }
      const body = await parseBody(req, 64 * 1024);
      store.recordAnalyticsEvent(body);
      return sendJson(req, res, 200, { ok: true });
    }

    // 5. Admin Page & Auth APIs
    if (pathname === '/admin' && req.method === 'GET') {
      return send(req, res, 200, 'text/html; charset=utf-8', renderAdminPage(settings));
    }
    if (pathname === '/api/admin/login' && req.method === 'POST') {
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

      if (pathname === '/api/admin/analytics' && req.method === 'GET') {
        return sendJson(req, res, 200, store.getAnalyticsSummary());
      }
      if (pathname === '/api/admin/analytics/export.csv' && req.method === 'GET') {
        const { events } = store.getAnalytics();
        const header = '时间,访客ID,设备,动作,页面,详情,来源,媒介,活动,原始来源\n';
        const rows = events.map(e =>
          [e.ts, e.sid, e.device, e.type, e.path, e.label, e.source || e.ref, e.medium, e.campaign, e.ref]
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
        if (body.id) {
          const idx = list.findIndex(x => x.id === body.id);
          list[idx] = { ...list[idx], ...fields };
        } else {
          list.unshift({ id: 'art-' + Date.now().toString(36), ...fields, createdAt: now });
        }
        store.saveArticles(list);
        return sendJson(req, res, 200, { ok: true, slug: check.slug });
      }
      if (pathname === '/api/admin/articles' && req.method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id');
        if (!articles.some(a => a.id === id)) {
          return sendJson(req, res, 404, { ok: false, error: '文章不存在' });
        }
        const list = articles.filter(a => a.id !== id);
        store.saveArticles(list);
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
        return sendJson(req, res, 200, safe);
      }
      if (pathname === '/api/admin/settings' && req.method === 'POST') {
        const body = await parseBody(req);
        const update = {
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
          audioCourseTitle: typeof body.audioCourseTitle === 'string' ? body.audioCourseTitle.trim().slice(0, 120) : (settings.audioCourseTitle || ''),
          audioCourseSubtitle: typeof body.audioCourseSubtitle === 'string' ? body.audioCourseSubtitle.trim().slice(0, 200) : (settings.audioCourseSubtitle || ''),
          audioCourseDuration: typeof body.audioCourseDuration === 'string' ? body.audioCourseDuration.trim().slice(0, 20) : (settings.audioCourseDuration || ''),
          audioCourseIntro: typeof body.audioCourseIntro === 'string' ? body.audioCourseIntro.trim().slice(0, 1000) : (settings.audioCourseIntro || ''),
          audioCourseUrl: typeof body.audioCourseUrl === 'string' ? body.audioCourseUrl.trim().slice(0, 500) : (settings.audioCourseUrl || ''),
          customAnalyticsScript: body.customAnalyticsScript || ''
        };
        if (update.audioCourseUrl && !safeAudioUrl(update.audioCourseUrl)) {
          return sendJson(req, res, 400, { ok: false, error: '音频地址只支持站内 /media/ 路径或 https:// 直链' });
        }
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

      if (pathname === '/api/admin/upload-audio' && req.method === 'POST') {
        return handleAudioUpload(req, res, settings);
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
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ 智讯网络科技｜链客云 GEO 官网与后台已启动: http://0.0.0.0:${PORT}`);
    console.log(`👉 后台管理地址: http://0.0.0.0:${PORT}/admin`);
  });
}

module.exports = { server, SESSIONS, LOGIN_FAILS, ASSET_VERSION };
