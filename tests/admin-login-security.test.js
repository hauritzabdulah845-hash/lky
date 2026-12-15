const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

// 路由测试用临时数据目录，避免污染仓库 data/
const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-test-'));
process.env.LKY_DATA_DIR = tmpData;
process.env.ADMIN_INITIAL_PASSWORD = 'TestPass12345';
delete process.env.TRUST_PROXY;

const { renderAdminPage } = require('../views/admin');
const { renderHomePage } = require('../views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderDownloadPage } = require('../views/download');
const { renderPrivacyPage } = require('../views/chrome');
const { renderCoursePage, renderCourseDetailPage } = require('../views/course');
const { renderNotFoundPage } = require('../views/design');
const { server, LOGIN_FAILS } = require('../server');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg', founderPhotoUrl: '/public/founder.svg',
  heroScreenshotUrl: '/public/shots/script-rewrite.svg', cloudLiveShotUrl: '/public/shots/live-control.svg'
};
const articles = [{
  id: 'a1', slug: 'hello-world', title: '测试文章', summary: '摘要',
  content: '# 标题\n\n![配图](https://example.com/a.png)\n\n正文 **加粗**。',
  status: 'published', category: '链客云方法论',
  faqs: [{ q: '问题', a: '回答' }],
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
}];
const course = {
  id: 'c1', title: '新人第一课', subtitle: '副标题', duration: '37:10',
  intro: '介绍', audioUrl: '/media/a.mp3', coverUrl: '', coursewareUrl: '',
  slides: [{ id: 's1', url: '/media/s1.png', title: '第 1 页', start: 0 }],
  published: true, sort: 1
};

// 提取可执行内联脚本（排除 JSON-LD 等非 JS 的 type 与外链 src）
function inlineScripts(html) {
  return [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs) && !/\btype\s*=/.test(attrs))
    .map(([, , code]) => code);
}

test('全站页面内联脚本可编译（模板字面量转义回归）', () => {
  const pages = {
    后台: renderAdminPage(settings),
    首页: renderHomePage(settings, articles),
    知识库: renderInsightsListPage(settings, articles),
    文章详情: renderArticleDetailPage(settings, articles[0], articles),
    下载: renderDownloadPage(settings, null),
    隐私: renderPrivacyPage(settings),
    课程列表: renderCoursePage(settings, [course]),
    课程详情: renderCourseDetailPage(settings, course, [course]),
    404: renderNotFoundPage('页面未找到')
  };
  for (const [name, html] of Object.entries(pages)) {
    const scripts = inlineScripts(html);
    if (name !== '404') assert.ok(scripts.length > 0, `${name} 应有内联脚本`);
    scripts.forEach((code, i) => {
      assert.doesNotThrow(
        () => new vm.Script(code, { filename: `${name}-inline-${i}.js` }),
        `${name} 第 ${i} 段内联脚本应可编译`
      );
    });
  }
});

test('后台登录与预览关键代码渲染正确（doLogin/Markdown 图片/时间解析/课程按钮）', () => {
  const html = renderAdminPage(settings);
  assert.ok(/function doLogin\s*\(/.test(html), 'doLogin 应定义');
  // Markdown 图片预览正则：渲染后必须是合法的单反斜杠转义
  assert.ok(html.includes(String.raw`/!\[([^\]]*)\]\((https:\/\/[^\s)]+|\/[^\s)]*)\)/g`), '图片预览正则渲染正确');
  // 时间解析正则不能被模板字面量吃掉反斜杠（\d 变 d）
  assert.ok(html.includes(String.raw`/^\d+$/`), 'parseTimeInput 秒数正则渲染正确');
  assert.ok(html.includes(String.raw`/^(?:(\d+):)?(\d{1,2}):(\d{2})$/`), 'parseTimeInput mm:ss 正则渲染正确');
  assert.ok(html.includes(String.raw`.split(/\r?\n/)`), '批量时间 split 正则渲染正确');
  // 课程/课件按钮 onclick 的单引号必须转义，否则整段脚本语法错误
  assert.ok(html.includes(`onclick="editCourse(coursesCache['+i+'].id)"`), "编辑按钮用行索引读取 ID，不拼接用户输入");
  assert.ok(html.includes(String.raw`onclick="moveSlide(\''`), 'moveSlide 引号转义正确');
});

let base;
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function req(method, url, { body, cookie, headers = {} } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, json, text };
}
const cookieOf = r => (r.headers.get('set-cookie') || '').split(';')[0];

test('同源登录成功并可读后台设置；未登录后台 API 401', async () => {
  LOGIN_FAILS.clear();
  assert.strictEqual((await req('GET', '/api/admin/settings')).status, 401);
  const host = new URL(base).host;
  const login = await req('POST', '/api/admin/login', {
    body: { password: 'TestPass12345' },
    headers: { Origin: `http://${host}`, 'Sec-Fetch-Site': 'same-origin' }
  });
  assert.strictEqual(login.status, 200);
  const cookie = cookieOf(login);
  assert.ok(cookie.startsWith('zx_admin_token='));
  assert.strictEqual((await req('GET', '/api/admin/settings', { cookie })).status, 200);
  // 反向代理后 HTTPS 对外、Node 只见 HTTP 时，https 同域名 Origin 不能误伤
  const loginHttps = await req('POST', '/api/admin/login', {
    body: { password: 'TestPass12345' },
    headers: { Origin: `https://${host}`, 'Sec-Fetch-Site': 'same-origin' }
  });
  assert.strictEqual(loginHttps.status, 200);
});

test('跨站登录/退出/后台写入被拒绝（403）', async () => {
  LOGIN_FAILS.clear();
  const evil = { Origin: 'https://evil.example.com', 'Sec-Fetch-Site': 'cross-site' };
  assert.strictEqual((await req('POST', '/api/admin/login', { body: { password: 'TestPass12345' }, headers: evil })).status, 403);
  assert.strictEqual((await req('POST', '/api/admin/login', {
    body: { password: 'TestPass12345' }, headers: { 'Sec-Fetch-Site': 'cross-site' }
  })).status, 403, '仅 Sec-Fetch-Site 跨站也拒绝');
  assert.strictEqual((await req('POST', '/api/admin/logout', { headers: evil })).status, 403);

  const login = await req('POST', '/api/admin/login', { body: { password: 'TestPass12345' } });
  assert.strictEqual(login.status, 200);
  const cookie = cookieOf(login);
  assert.strictEqual((await req('POST', '/api/admin/settings', { cookie, body: {}, headers: evil })).status, 403);
  assert.strictEqual((await req('DELETE', '/api/admin/articles', { cookie, body: { id: 'x' }, headers: evil })).status, 403);
  // 同源写入不受影响（空 body 保存设置应成功或至少不被来源校验拦截）
  const host = new URL(base).host;
  const okWrite = await req('POST', '/api/admin/settings', {
    cookie, body: {}, headers: { Origin: `http://${host}`, 'Sec-Fetch-Site': 'same-origin' }
  });
  assert.notStrictEqual(okWrite.status, 403);
});

test('默认不信任 X-Forwarded-For：轮换伪造 IP 仍触发登录限流', async () => {
  LOGIN_FAILS.clear();
  delete process.env.TRUST_PROXY;
  for (let i = 0; i < 5; i++) {
    const r = await req('POST', '/api/admin/login', {
      body: { password: 'bad' }, headers: { 'X-Forwarded-For': `10.9.9.${i}` }
    });
    assert.strictEqual(r.status, 401);
  }
  const locked = await req('POST', '/api/admin/login', {
    body: { password: 'TestPass12345' }, headers: { 'X-Forwarded-For': '10.9.9.250' }
  });
  assert.strictEqual(locked.status, 429, '伪造 XFF 不能绕过限流');
  LOGIN_FAILS.clear();
});

test('TRUST_PROXY=1 时才采信转发头区分来源 IP', async () => {
  LOGIN_FAILS.clear();
  process.env.TRUST_PROXY = '1';
  try {
    for (let i = 0; i < 5; i++) {
      const r = await req('POST', '/api/admin/login', {
        body: { password: 'bad' }, headers: { 'X-Forwarded-For': `10.8.8.${i}` }
      });
      assert.strictEqual(r.status, 401);
    }
    const ok = await req('POST', '/api/admin/login', {
      body: { password: 'TestPass12345' }, headers: { 'X-Forwarded-For': '10.8.8.250' }
    });
    assert.strictEqual(ok.status, 200, '不同转发 IP 不互相锁定');
  } finally {
    delete process.env.TRUST_PROXY;
    LOGIN_FAILS.clear();
  }
});

test('CSP 不放行任意 https 脚本且禁止 object', async () => {
  const r = await req('GET', '/admin');
  assert.strictEqual(r.status, 200);
  const csp = r.headers.get('content-security-policy') || '';
  assert.ok(csp.includes("script-src 'self' 'unsafe-inline'"), 'script-src 收紧');
  assert.ok(!/script-src[^;]*\bhttps:/.test(csp), 'script-src 不含任意 https:');
  assert.ok(csp.includes("object-src 'none'"), 'object-src none');
  // 默认不信任 X-Forwarded-Proto：伪造 https 不应下发 HSTS
  const spoof = await req('GET', '/admin', { headers: { 'X-Forwarded-Proto': 'https' } });
  assert.strictEqual(spoof.headers.get('strict-transport-security'), null);
});
