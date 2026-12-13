const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

// 临时数据目录 + 旧版 SHA-256 哈希种子，验证兼容登录与自动升级
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-test-'));
process.env.LKY_DATA_DIR = tmpDir;
// 本文件用 X-Forwarded-For 模拟不同来源 IP 验证限流，按受信任反向代理部署开启
process.env.TRUST_PROXY = '1';

const store = require('../lib/store');
const LEGACY_PASSWORD = 'LegacyPass123';
fs.writeFileSync(path.join(tmpDir, 'settings.json'), JSON.stringify({
  companyName: '测试公司',
  siteTitle: '测试站',
  domain: 'example.com',
  adminSalt: 'test-salt',
  adminPassHash: store.legacyHashPassword(LEGACY_PASSWORD, 'test-salt')
}));

const { server } = require('../server');
let base;

before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function req(method, url, { body, cookie, ip } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...(ip ? { 'X-Forwarded-For': ip } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: res.headers, json, text };
}

function cookieOf(r) {
  const raw = r.headers.get('set-cookie') || '';
  return raw.split(';')[0];
}

test('scrypt 哈希校验与随机盐', () => {
  const a = store.hashPasswordScrypt('SomePass1234');
  const b = store.hashPasswordScrypt('SomePass1234');
  assert.ok(a.adminPassHash.startsWith('scrypt$'));
  assert.notStrictEqual(a.adminPassHash, b.adminPassHash);
  assert.strictEqual(store.verifyPassword('SomePass1234', a).ok, true);
  assert.strictEqual(store.verifyPassword('WrongPass123', a).ok, false);
});

test('新密码强度校验真实报错', () => {
  assert.ok(store.validateNewPassword('short1'));
  assert.ok(store.validateNewPassword('onlyletters'));
  assert.ok(store.validateNewPassword('12345678901'));
  assert.strictEqual(store.validateNewPassword('GoodPass123'), null);
});

test('旧哈希登录成功后自动升级 scrypt，Cookie 带 Secure，安全响应头齐全', async () => {
  const r = await req('POST', '/api/admin/login', { body: { password: LEGACY_PASSWORD }, ip: '10.0.0.1' });
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('set-cookie'), /Secure/);
  assert.match(r.headers.get('set-cookie'), /HttpOnly/);
  assert.strictEqual(r.headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual(r.headers.get('x-frame-options'), 'DENY');
  assert.ok(r.headers.get('content-security-policy'));
  const saved = JSON.parse(fs.readFileSync(path.join(tmpDir, 'settings.json'), 'utf-8'));
  assert.ok(saved.adminPassHash.startsWith('scrypt$'), '应已升级为 scrypt');
});

test('改密：验旧密码、确认一致、强度校验、其他会话失效', async () => {
  const login1 = await req('POST', '/api/admin/login', { body: { password: LEGACY_PASSWORD }, ip: '10.0.0.2' });
  const login2 = await req('POST', '/api/admin/login', { body: { password: LEGACY_PASSWORD }, ip: '10.0.0.3' });
  const c1 = cookieOf(login1);
  const c2 = cookieOf(login2);

  let r = await req('POST', '/api/admin/change-password', {
    cookie: c1, body: { currentPassword: 'wrong', newPassword: 'NewPass12345', confirmPassword: 'NewPass12345' }
  });
  assert.strictEqual(r.status, 400);
  assert.match(r.json.error, /当前密码不正确/);

  r = await req('POST', '/api/admin/change-password', {
    cookie: c1, body: { currentPassword: LEGACY_PASSWORD, newPassword: 'NewPass12345', confirmPassword: 'NewPass99999' }
  });
  assert.strictEqual(r.status, 400);
  assert.match(r.json.error, /不一致/);

  r = await req('POST', '/api/admin/change-password', {
    cookie: c1, body: { currentPassword: LEGACY_PASSWORD, newPassword: 'short1', confirmPassword: 'short1' }
  });
  assert.strictEqual(r.status, 400);
  assert.match(r.json.error, /至少 10 位/);

  r = await req('POST', '/api/admin/change-password', {
    cookie: c1, body: { currentPassword: LEGACY_PASSWORD, newPassword: 'NewPass12345', confirmPassword: 'NewPass12345' }
  });
  assert.strictEqual(r.status, 200);

  // 其他会话失效，当前会话保留
  assert.strictEqual((await req('GET', '/api/admin/settings', { cookie: c2 })).status, 401);
  assert.strictEqual((await req('GET', '/api/admin/settings', { cookie: c1 })).status, 200);

  // 旧密码不能再登录，新密码可以
  assert.strictEqual((await req('POST', '/api/admin/login', { body: { password: LEGACY_PASSWORD }, ip: '10.0.0.4' })).status, 401);
  assert.strictEqual((await req('POST', '/api/admin/login', { body: { password: 'NewPass12345' }, ip: '10.0.0.5' })).status, 200);
});

test('设置接口不再静默改密', async () => {
  const login = await req('POST', '/api/admin/login', { body: { password: 'NewPass12345' }, ip: '10.0.0.6' });
  const r = await req('POST', '/api/admin/settings', {
    cookie: cookieOf(login), body: { companyName: '测试公司', newPassword: 'Sneaky12345' }
  });
  assert.strictEqual(r.status, 400);
});

test('登录失败限流锁定', async () => {
  for (let i = 0; i < 5; i++) {
    assert.strictEqual((await req('POST', '/api/admin/login', { body: { password: 'bad' }, ip: '10.0.0.99' })).status, 401);
  }
  const locked = await req('POST', '/api/admin/login', { body: { password: 'NewPass12345' }, ip: '10.0.0.99' });
  assert.strictEqual(locked.status, 429);
});

test('后台页面：有眼睛切换、无明文默认密码、innerHTML 转义', async () => {
  const r = await req('GET', '/admin');
  assert.strictEqual(r.status, 200);
  assert.ok(r.text.includes('togglePass('), '应有眼睛切换');
  assert.ok((r.text.match(/eye-btn/g) || []).length >= 4, '登录+改密三框都应有眼睛');
  assert.ok(!r.text.includes('默认初始密码'));
  assert.ok(r.text.includes('function esc('));
  assert.ok(r.text.includes('esc(a.title)'));
  assert.ok(r.text.includes('esc(e.label || e.path)'));
});

test('JSON-LD 转义 </script>', () => {
  const geo = require('../lib/geo');
  const out = geo.buildArticleJsonLd(
    { domain: 'example.com', protocol: 'https', founderName: 'x', companyName: 'y' },
    { slug: 'a', title: '</script><script>alert(1)</script>', summary: 's', faqs: [] }
  );
  assert.ok(!out.includes('</script'));
  assert.ok(out.includes('\\u003c/script\\u003e'));
});

test('首次初始化：环境变量初始密码只存 scrypt 哈希', () => {
  const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-init-'));
  const script = `const s=require(${JSON.stringify(path.join(__dirname, '..', 'lib', 'store'))}); s.getSettings();`;
  execFileSync(process.execPath, ['-e', script], {
    env: { ...process.env, LKY_DATA_DIR: dir2, ADMIN_INITIAL_PASSWORD: 'InitPass12345' }
  });
  const saved = fs.readFileSync(path.join(dir2, 'settings.json'), 'utf-8');
  assert.ok(!saved.includes('InitPass12345'), '明文密码不应落盘');
  assert.ok(JSON.parse(saved).adminPassHash.startsWith('scrypt$'));
});
