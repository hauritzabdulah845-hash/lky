const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const store = require('./lib/store');
const geo = require('./lib/geo');
const { renderHomePage } = require('./views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('./views/insights');
const { renderAdminPage } = require('./views/admin');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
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

function send(res, status, contentType, body) {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

function sendJson(res, status, obj) {
  send(res, status, 'application/json; charset=utf-8', JSON.stringify(obj));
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

function getCookie(req, name) {
  const header = req.headers.cookie || '';
  const parts = header.split(';').map(v => v.trim());
  for (const p of parts) {
    if (p.startsWith(name + '=')) return decodeURIComponent(p.slice(name.length + 1));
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

function makeSlug(input) {
  const cleaned = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || ('geo-' + Date.now().toString(36));
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    // 1. Static files (/public/*)
    if (pathname.startsWith('/public/')) {
      const rel = pathname.replace(/^\/public\//, '');
      const full = path.normalize(path.join(PUBLIC_DIR, rel));
      if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        return send(res, 404, 'text/plain; charset=utf-8', 'Not Found');
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' });
      return fs.createReadStream(full).pipe(res);
    }

    const settings = store.getSettings();
    const articles = store.getArticles();

    // 2. GEO Crawler Files
    if (pathname === '/robots.txt' && req.method === 'GET') {
      return send(res, 200, 'text/plain; charset=utf-8', geo.generateRobotsTxt(settings));
    }
    if (pathname === '/sitemap.xml' && req.method === 'GET') {
      return send(res, 200, 'application/xml; charset=utf-8', geo.generateSitemapXml(settings, articles));
    }
    if (pathname === '/llms.txt' && req.method === 'GET') {
      return send(res, 200, 'text/plain; charset=utf-8', geo.generateLlmsTxt(settings, articles));
    }

    // 3. Public SSR Pages
    if (pathname === '/' && req.method === 'GET') {
      return send(res, 200, 'text/html; charset=utf-8', renderHomePage(settings, articles));
    }
    if (pathname === '/insights' && req.method === 'GET') {
      return send(res, 200, 'text/html; charset=utf-8', renderInsightsListPage(settings, articles));
    }
    if (pathname.startsWith('/insights/') && req.method === 'GET') {
      const slug = pathname.replace(/^\/insights\//, '').replace(/\/$/, '');
      const art = articles.find(a => a.slug === slug && (a.status === 'published' || isAuthed(req)));
      if (!art) return send(res, 404, 'text/html; charset=utf-8', '<h1>404 文章不存在</h1><p><a href="/">返回首页</a></p>');
      return send(res, 200, 'text/html; charset=utf-8', renderArticleDetailPage(settings, art));
    }

    // 4. Public Analytics Beacon
    if (pathname === '/api/track' && req.method === 'POST') {
      const body = await parseBody(req, 64 * 1024);
      store.recordAnalyticsEvent(body);
      return sendJson(res, 200, { ok: true });
    }

    // 5. Admin Page & Auth APIs
    if (pathname === '/admin' && req.method === 'GET') {
      return send(res, 200, 'text/html; charset=utf-8', renderAdminPage(settings));
    }
    if (pathname === '/api/admin/login' && req.method === 'POST') {
      const body = await parseBody(req);
      const hash = store.hashPassword(body.password || '', settings.adminSalt);
      if (hash !== settings.adminPassHash) {
        return sendJson(res, 401, { ok: false, error: '管理密码不正确' });
      }
      const token = crypto.randomBytes(24).toString('hex');
      SESSIONS.set(token, Date.now() + 7 * 24 * 3600 * 1000);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': `zx_admin_token=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`
      });
      return res.end(JSON.stringify({ ok: true }));
    }
    if (pathname === '/api/admin/logout' && req.method === 'POST') {
      const token = getCookie(req, 'zx_admin_token');
      if (token) SESSIONS.delete(token);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': 'zx_admin_token=; HttpOnly; Path=/; Max-Age=0'
      });
      return res.end(JSON.stringify({ ok: true }));
    }

    // 6. Protected Admin APIs
    if (pathname.startsWith('/api/admin/')) {
      if (!isAuthed(req)) return sendJson(res, 401, { ok: false, error: 'Unauthorized' });

      if (pathname === '/api/admin/analytics' && req.method === 'GET') {
        return sendJson(res, 200, store.getAnalyticsSummary());
      }
      if (pathname === '/api/admin/analytics/export.csv' && req.method === 'GET') {
        const { events } = store.getAnalytics();
        const header = '时间,访客ID,设备,动作,页面,详情,来源\n';
        const rows = events.map(e =>
          [e.ts, e.sid, e.device, e.type, e.path, e.label, e.ref]
            .map(v => '"' + String(v || '').replace(/"/g, '""') + '"').join(',')
        ).join('\n');
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="zhixun-analytics.csv"'
        });
        return res.end('\uFEFF' + header + rows);
      }

      if (pathname === '/api/admin/articles' && req.method === 'GET') {
        return sendJson(res, 200, articles);
      }
      if (pathname === '/api/admin/articles' && req.method === 'POST') {
        const body = await parseBody(req);
        const now = new Date().toISOString();
        let list = [...articles];
        if (body.id) {
          const idx = list.findIndex(x => x.id === body.id);
          if (idx >= 0) {
            list[idx] = {
              ...list[idx],
              title: body.title,
              slug: makeSlug(body.slug || list[idx].slug),
              category: body.category || 'GEO 洞察',
              ctaType: body.ctaType || 'ai',
              summary: body.summary || '',
              content: body.content || '',
              faqs: Array.isArray(body.faqs) ? body.faqs : [],
              status: body.status === 'draft' ? 'draft' : 'published',
              updatedAt: now
            };
          }
        } else {
          list.unshift({
            id: 'art-' + Date.now().toString(36),
            slug: makeSlug(body.slug),
            title: body.title,
            category: body.category || 'GEO 洞察',
            ctaType: body.ctaType || 'ai',
            summary: body.summary || '',
            content: body.content || '',
            faqs: Array.isArray(body.faqs) ? body.faqs : [],
            status: body.status === 'draft' ? 'draft' : 'published',
            createdAt: now,
            updatedAt: now
          });
        }
        store.saveArticles(list);
        return sendJson(res, 200, { ok: true });
      }
      if (pathname === '/api/admin/articles' && req.method === 'DELETE') {
        const id = parsedUrl.searchParams.get('id');
        const list = articles.filter(a => a.id !== id);
        store.saveArticles(list);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/settings' && req.method === 'GET') {
        const safe = { ...settings };
        delete safe.adminPassHash;
        delete safe.adminSalt;
        return sendJson(res, 200, safe);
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
          customAnalyticsScript: body.customAnalyticsScript || ''
        };
        if (body.newPassword && body.newPassword.length >= 6) {
          update.adminPassHash = store.hashPassword(body.newPassword, settings.adminSalt);
        }
        store.saveSettings(update);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/upload-qr' && req.method === 'POST') {
        const body = await parseBody(req, 5 * 1024 * 1024);
        const match = String(body.dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!match) return sendJson(res, 400, { ok: false, error: '无效的图片格式' });
        const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
        const filename = `wechat-qr.${ext}`;
        const outPath = path.join(PUBLIC_DIR, 'uploads', filename);
        fs.writeFileSync(outPath, Buffer.from(match[2], 'base64'));
        const qrUrl = `/public/uploads/${filename}`;
        store.saveSettings({ qrUrl });
        return sendJson(res, 200, { ok: true, qrUrl });
      }
    }

    return send(res, 404, 'text/html; charset=utf-8', '<h1>404 页面未找到</h1><p><a href="/">返回首页</a></p>');
  } catch (err) {
    console.error('[Server Error]', err);
    return sendJson(res, 500, { ok: false, error: 'Internal Server Error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 智讯网络科技｜链客云 GEO 官网与后台已启动: http://0.0.0.0:${PORT}`);
  console.log(`👉 后台管理地址: http://0.0.0.0:${PORT}/admin (默认密码: zhixun2026)`);
});
