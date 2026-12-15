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
const { server, resolveBaiduPushToken } = require('../server');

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

test('百度推送 Token 校验：空值合法、16 位字母数字合法、其他被拒', () => {
  assert.strictEqual(store.validateBaiduPushToken('').value, '');
  assert.strictEqual(store.validateBaiduPushToken(undefined).value, '');
  assert.strictEqual(store.validateBaiduPushToken('AbC123xYz7890QwE').value, 'AbC123xYz7890QwE');
  assert.ok(store.validateBaiduPushToken('short').error);
  assert.ok(store.validateBaiduPushToken('AbC123xYz7890QwE1').error);
  assert.ok(store.validateBaiduPushToken('AbC123xYz7890Q-').error);
});

test('Token 来源：settings 优先于环境变量，两者都无/非法则不推送', () => {
  const settingsToken = 'SettingsToken123';
  const envToken = 'EnvToken12345678';
  assert.strictEqual(settingsToken.length, 16);
  assert.strictEqual(envToken.length, 16);

  delete process.env.BAIDU_PUSH_TOKEN;
  assert.strictEqual(resolveBaiduPushToken({}), '');
  assert.strictEqual(resolveBaiduPushToken({ baiduPushToken: settingsToken }), settingsToken);

  process.env.BAIDU_PUSH_TOKEN = envToken;
  assert.strictEqual(resolveBaiduPushToken({}), envToken);
  assert.strictEqual(resolveBaiduPushToken({ baiduPushToken: settingsToken }), settingsToken);
  // settings 里是非法值时回退环境变量
  assert.strictEqual(resolveBaiduPushToken({ baiduPushToken: 'bad' }), envToken);

  process.env.BAIDU_PUSH_TOKEN = 'bad-env';
  assert.strictEqual(resolveBaiduPushToken({}), '');
  delete process.env.BAIDU_PUSH_TOKEN;
});

test('后台保存 Token：不明文回显、留空不修改、空串清除、非法被拒', async () => {
  const token = 'AbC123xYz7890QwE';

  let settings = await (await adminFetch('/api/admin/settings')).json();
  assert.strictEqual(settings.baiduPushToken, undefined);
  assert.strictEqual(settings.baiduPushTokenSet, false);

  const saved = await saveSettings({ baiduPushToken: token });
  assert.strictEqual(saved.status, 200);

  settings = await (await adminFetch('/api/admin/settings')).json();
  assert.strictEqual(settings.baiduPushToken, undefined, 'Token 不应明文回显');
  assert.strictEqual(settings.baiduPushTokenSet, true);
  assert.strictEqual(settings.baiduPushTokenTail, token.slice(-4));
  assert.strictEqual(store.getSettings().baiduPushToken, token);

  // 保存其他设置（不带 Token 字段）不应清掉已保存的 Token
  const other = await saveSettings({ contactPhone: '13800000000' });
  assert.strictEqual(other.status, 200);
  assert.strictEqual(store.getSettings().baiduPushToken, token);

  // 非法 Token 被拒且原值不变
  const bad = await saveSettings({ baiduPushToken: 'not-a-token' });
  assert.strictEqual(bad.status, 400);
  assert.ok((await bad.json()).error.includes('百度推送 Token'));
  assert.strictEqual(store.getSettings().baiduPushToken, token);

  // 传空串清除
  const cleared = await saveSettings({ baiduPushToken: '' });
  assert.strictEqual(cleared.status, 200);
  settings = await (await adminFetch('/api/admin/settings')).json();
  assert.strictEqual(settings.baiduPushTokenSet, false);
  assert.strictEqual(store.getSettings().baiduPushToken, '');
});

test('HEAD 与 GET 同状态码同响应头且无 body：首页/文章/sitemap/llms/robots/静态文件', async () => {
  const paths = [
    '/',
    '/insights',
    '/insights/siyu-zenme-zuo-cong-ling-kaishi',
    '/sitemap.xml',
    '/llms.txt',
    '/robots.txt',
    '/course',
    '/download',
    '/privacy',
    '/public/uploads/wechat-qr.jpg'
  ];
  for (const p of paths) {
    const get = await fetch(base + p);
    const getBody = await get.text();
    assert.strictEqual(get.status, 200, `GET ${p} 应为 200`);
    assert.ok(getBody.length > 0, `GET ${p} 应有 body`);

    const head = await fetch(base + p, { method: 'HEAD' });
    const headBody = await head.text();
    assert.strictEqual(head.status, 200, `HEAD ${p} 应为 200`);
    assert.strictEqual(headBody, '', `HEAD ${p} 不应有 body`);
    assert.strictEqual(
      head.headers.get('content-type'),
      get.headers.get('content-type'),
      `HEAD ${p} Content-Type 应与 GET 一致`
    );
    const headLen = head.headers.get('content-length');
    if (headLen !== null) {
      assert.ok(Number(headLen) > 0, `HEAD ${p} Content-Length 应为真实长度`);
    }
  }

  // 不存在的页面 HEAD 与 GET 一样 404 且无 body
  const head404 = await fetch(base + '/no-such-page-xyz', { method: 'HEAD' });
  assert.strictEqual(head404.status, 404);
  assert.strictEqual(await head404.text(), '');
});

test('HEAD 课程详情不计浏览量，GET 正常计数', async () => {
  const settings = store.getSettings();
  const course = store.getCourses(settings).find(c => c.published !== false);
  assert.ok(course, '应有已发布课程种子');
  const beforeViews = course.views || 0;

  const head = await fetch(`${base}/course/${course.id}`, { method: 'HEAD' });
  assert.strictEqual(head.status, 200);
  assert.strictEqual(await head.text(), '');
  const afterHead = store.getCourses(store.getSettings()).find(c => c.id === course.id);
  assert.strictEqual(afterHead.views || 0, beforeViews, 'HEAD 不应增加浏览量');

  const get = await fetch(`${base}/course/${course.id}`);
  assert.strictEqual(get.status, 200);
  await get.text();
  const afterGet = store.getCourses(store.getSettings()).find(c => c.id === course.id);
  assert.strictEqual(afterGet.views || 0, beforeViews + 1, 'GET 应增加浏览量');
});
