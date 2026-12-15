const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 路由测试用临时数据目录，避免污染仓库 data/
const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-test-'));
process.env.LKY_DATA_DIR = tmpData;
process.env.ADMIN_INITIAL_PASSWORD = 'TestPass1234';
process.env.COOKIE_SECURE = '0';
delete process.env.TRUST_PROXY;
delete process.env.BAIDU_PUSH_TOKEN;

const store = require('../lib/store');
const { server } = require('../server');

let base;
let adminCookie = '';

before(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  const res = await fetch(base + '/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'TestPass1234' })
  });
  assert.strictEqual(res.status, 200);
  adminCookie = (res.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(adminCookie.startsWith('zx_admin_token='));
});

after(async () => {
  await new Promise(r => server.close(r));
});

function adminFetch(url, opts = {}) {
  return fetch(base + url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie, ...(opts.headers || {}) }
  });
}

async function saveSettings(payload) {
  return adminFetch('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
}

test('百度验证文件名与内容校验：合法/空值通过，路径穿越与非法字符被拒', () => {
  assert.strictEqual(store.validateBaiduVerifyFileName('').value, '');
  assert.strictEqual(store.validateBaiduVerifyFileName(undefined).value, '');
  assert.strictEqual(
    store.validateBaiduVerifyFileName('baidu_verify_codeva-D6OKxLeU2r.html').value,
    'baidu_verify_codeva-D6OKxLeU2r.html'
  );
  assert.ok(store.validateBaiduVerifyFileName('verify_codeva-D6OKxLeU2r.html').error);
  assert.ok(store.validateBaiduVerifyFileName('baidu_verify_codeva-D6OKxLeU2r.htm').error);
  assert.ok(store.validateBaiduVerifyFileName('../baidu_verify_codeva-D6OKxLeU2r.html').error);
  assert.ok(store.validateBaiduVerifyFileName('baidu_verify_../settings.html').error);
  assert.ok(store.validateBaiduVerifyFileName('baidu_verify_codeva/D6OKxLeU2r.html').error);
  assert.ok(store.validateBaiduVerifyFileName('baidu_verify_' + 'a'.repeat(65) + '.html').error);

  assert.strictEqual(store.validateBaiduVerifyFileContent('').value, '');
  assert.strictEqual(store.validateBaiduVerifyFileContent(undefined).value, '');
  assert.strictEqual(store.validateBaiduVerifyFileContent('codeva-D6OKxLeU2r').value, 'codeva-D6OKxLeU2r');
  assert.ok(store.validateBaiduVerifyFileContent('<script>alert(1)</script>').error);
  assert.ok(store.validateBaiduVerifyFileContent('../settings').error);
  assert.ok(store.validateBaiduVerifyFileContent('a'.repeat(129)).error);
});

test('百度文件验证路由：未配置 404，配置后 GET/HEAD 精确路径 200，清除后恢复 404', async () => {
  const fileName = 'baidu_verify_codeva-Test123.html';
  const content = 'codeva-Test123';

  const beforeConfig = await fetch(`${base}/${fileName}`);
  assert.strictEqual(beforeConfig.status, 404);
  await beforeConfig.text();

  const saved = await saveSettings({
    baiduVerifyFileName: fileName,
    baiduVerifyFileContent: content
  });
  assert.strictEqual(saved.status, 200);

  const settings = await (await adminFetch('/api/admin/settings')).json();
  assert.strictEqual(settings.baiduVerifyFileName, fileName);
  assert.strictEqual(settings.baiduVerifyFileContent, content);

  const get = await fetch(`${base}/${fileName}`);
  assert.strictEqual(get.status, 200);
  assert.match(get.headers.get('content-type') || '', /^text\/html/);
  assert.strictEqual(await get.text(), content);

  const head = await fetch(`${base}/${fileName}`, { method: 'HEAD' });
  assert.strictEqual(head.status, 200);
  assert.match(head.headers.get('content-type') || '', /^text\/html/);
  assert.strictEqual(head.headers.get('content-length'), String(Buffer.byteLength(content)));
  assert.strictEqual(await head.text(), '');

  // 只认这一条精确路径：相近文件名、子路径与编码路径穿越都不能读到验证内容
  for (const p of [
    '/baidu_verify_codeva-Other123.html',
    `/${fileName}/extra`,
    '/%2e%2e/data/settings.json',
    '/baidu_verify_%2e%2e%2fsettings.html'
  ]) {
    const res = await fetch(base + p);
    assert.strictEqual(res.status, 404, `${p} 应为 404`);
    assert.notStrictEqual(await res.text(), content);
  }

  // 保存其他设置（不带验证文件字段）不应清掉已保存配置
  const other = await saveSettings({ contactPhone: '13800000000' });
  assert.strictEqual(other.status, 200);
  assert.strictEqual(store.getSettings().baiduVerifyFileName, fileName);
  assert.strictEqual(store.getSettings().baiduVerifyFileContent, content);

  const cleared = await saveSettings({ baiduVerifyFileName: '', baiduVerifyFileContent: '' });
  assert.strictEqual(cleared.status, 200);
  const afterClear = await fetch(`${base}/${fileName}`);
  assert.strictEqual(afterClear.status, 404);
  await afterClear.text();
});

test('后台保存百度文件验证：非法文件名/内容与不成对填写被拒且原值不变', async () => {
  const fileName = 'baidu_verify_codeva-Keep123.html';
  const content = 'codeva-Keep123';
  const saved = await saveSettings({
    baiduVerifyFileName: fileName,
    baiduVerifyFileContent: content
  });
  assert.strictEqual(saved.status, 200);

  const badName = await saveSettings({
    baiduVerifyFileName: '../baidu_verify_codeva-Keep123.html',
    baiduVerifyFileContent: content
  });
  assert.strictEqual(badName.status, 400);
  assert.ok((await badName.json()).error.includes('百度验证文件名'));
  assert.strictEqual(store.getSettings().baiduVerifyFileName, fileName);

  const badContent = await saveSettings({
    baiduVerifyFileName: fileName,
    baiduVerifyFileContent: '<script>alert(1)</script>'
  });
  assert.strictEqual(badContent.status, 400);
  assert.ok((await badContent.json()).error.includes('百度验证文件内容'));
  assert.strictEqual(store.getSettings().baiduVerifyFileContent, content);

  const incomplete = await saveSettings({
    baiduVerifyFileName: '',
    baiduVerifyFileContent: content
  });
  assert.strictEqual(incomplete.status, 400);
  assert.ok((await incomplete.json()).error.includes('同时填写'));
  assert.strictEqual(store.getSettings().baiduVerifyFileName, fileName);
  assert.strictEqual(store.getSettings().baiduVerifyFileContent, content);
});
