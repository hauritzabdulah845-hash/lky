const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const zlib = require('zlib');
const { renderHomePage } = require('../views/home');
const { renderAdminPage } = require('../views/admin');
const { BASE_CSS } = require('../views/design');
const store = require('../lib/store');

function settings() { return { ...store.getSettings(), siteTitle: '链客云', companyName: '智讯网络科技有限公司', wechatId: 'wx', wechatName: '链客云光哥' }; }

test('PR C 移动端导航：汉堡菜单可达方法/学习/知识库/FAQ', () => {
  const h = renderHomePage(settings(), []);
  assert.ok(h.includes('id="menuBtn"'));
  assert.ok(h.includes('aria-expanded="false"'));
  assert.ok(h.includes('id="mobileNav"'));
  for (const href of ['href="/insights"', 'href="#method"', 'href="#learning"', 'href="#journey"', 'href="#faq"']) assert.ok(h.includes(href), href);
  assert.ok(h.includes('function toggleMenu()'));
});

test('PR C 弹窗 Esc 关闭与焦点陷阱', () => {
  const h = renderHomePage(settings(), []);
  assert.ok(h.includes("e.key === 'Escape'"));
  assert.ok(h.includes("e.key !== 'Tab'"));
  assert.ok(h.includes('lastFocused'));
  assert.ok(h.includes("document.body.style.overflow = 'hidden'"));
});

test('PR C 后台 tabs 语义与键盘导航', () => {
  const a = renderAdminPage(settings());
  assert.ok(a.includes('role="tablist"'));
  assert.strictEqual((a.match(/aria-controls="tab-/g) || []).length, 8); // 含音频课程管理、团队成员二维码 tab
  assert.strictEqual((a.match(/role="tabpanel"/g) || []).length, 8);
  assert.ok(a.includes('aria-selected="true"'));
  assert.ok(a.includes('ArrowDown'));
  assert.ok(!a.includes('id="navPassword" onclick="switchTab(\'password\', this)" role="tab" id='));
});

test('PR C 令牌：正文放大、点击区、强调色收敛、光晕无动画', () => {
  assert.ok(BASE_CSS.includes('font-size: 16.5px'));
  assert.ok(BASE_CSS.includes('min-height: 44px'));
  assert.ok(BASE_CSS.includes('--accent: var(--cyan)'));
  const h = renderHomePage(settings(), []);
  assert.ok(!h.includes('@keyframes drift'));
  assert.ok(!h.includes('blur(70px)'));
  assert.ok(h.includes('width="888" height="1131"'));
  assert.ok(h.includes('链客云光哥'));
});

test('PR C 服务端 gzip 与静态长缓存/ETag', async () => {
  const { server } = require('../server');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const get = (path, headers = {}) => new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ res, body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
  try {
    const home = await get('/', { 'Accept-Encoding': 'gzip' });
    assert.strictEqual(home.res.headers['content-encoding'], 'gzip');
    assert.ok(zlib.gunzipSync(home.body).toString().includes('链客云'));
    const plain = await get('/');
    assert.strictEqual(plain.res.headers['content-encoding'], undefined);
    const versioned = await get('/public/uploads/zhixun-cloud-live-h5.png?v=1');
    assert.ok(String(versioned.res.headers['cache-control']).includes('immutable'));
    const etag = versioned.res.headers.etag;
    assert.ok(etag);
    const cached = await get('/public/uploads/zhixun-cloud-live-h5.png?v=1', { 'If-None-Match': etag });
    assert.strictEqual(cached.res.statusCode, 304);
  } finally {
    await new Promise(r => server.close(r));
  }
});
