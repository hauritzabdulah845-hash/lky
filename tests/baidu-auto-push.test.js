const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-autopush-'));
process.env.LKY_DATA_DIR = dir;
process.env.ADMIN_INITIAL_PASSWORD = 'Test-Pass-1234';
const store = require('../lib/store');
const { pushDueArticle, lastPush } = require('../lib/baidu-auto-push');

const token = 'a1b2c3d4e5f6g7h8';
const quiet = { info() {}, warn() {} };
const at = iso => Date.parse(iso);
let sent;
const reply = (status, body) => async (url, init) => {
  sent.push({ url, body: init.body });
  return { ok: status === 200, status, json: async () => body };
};
const ok = reply(200, { success: 1, remain: 9 });
const run = (iso, fetchImpl = ok, t = token) => pushDueArticle({ token: t, now: at(iso), fetchImpl, logger: quiet });

beforeEach(() => {
  sent = [];
  for (const f of fs.readdirSync(dir)) fs.rmSync(path.join(dir, f), { recursive: true, force: true });
});

test('没有访客也按时上线；首次只推最近一天的，之后每天一篇且不重复', async () => {
  assert.equal(await run('2026-12-25T01:00:00.000Z', ok, ''), null, '没有 Token 不推送');
  assert.equal(sent.length, 0);

  const first = await run('2026-12-25T01:00:00.000Z');
  assert.equal(first.ok, true);
  assert.equal(sent[0].body, 'https://lky.zhixunsys.cn/insights/pengyouquan-zenme-fa-buxiang-guanggao');
  assert.ok(sent[0].url.includes('site=https://lky.zhixunsys.cn&'));
  assert.equal(await run('2026-12-25T01:05:00.000Z'), null, '同一篇不重复推送');
  assert.equal(await run('2026-12-25T23:59:00.000Z'), null, '未到时间的不推送');

  await run('2026-12-26T00:03:00.000Z');
  assert.equal(sent.length, 2);
  assert.ok(sent[1].body.endsWith('/kehu-wenwan-jiage-bu-huifu'));
  assert.ok(store.getArticles(at('2026-12-26T00:03:00.000Z')).some(a => a.slug === 'kehu-wenwan-jiage-bu-huifu'));
  assert.ok(!JSON.stringify(lastPush()).includes(token.slice(-4)), '后台状态不含 Token');
});

test('失败后隔一小时重试，换了 Token 立即重试，提示能看懂', async () => {
  const bad = await run('2026-12-25T01:00:00.000Z', reply(401, { error: 401, message: 'token is not valid' }));
  assert.equal(bad.ok, false);
  assert.match(bad.message, /Token 不正确/);
  assert.equal(await run('2026-12-25T01:30:00.000Z'), null);
  assert.equal((await run('2026-12-25T01:31:00.000Z', ok, 'z9y8x7w6v5u4t3s2')).ok, true);

  assert.match((await run('2026-12-26T01:00:00.000Z', reply(400, { message: 'over quota' }), 'z9y8x7w6v5u4t3s2')).message, /额度/);
  const none = await run('2026-12-26T02:00:00.000Z', reply(200, { success: 0, not_same_site: ['x'] }), 'z9y8x7w6v5u4t3s2');
  assert.equal(none.ok, false, 'HTTP 200 但没有接收也算失败');
  assert.equal((await run('2026-12-26T03:00:00.000Z', async () => { throw new Error('offline'); }, 'z9y8x7w6v5u4t3s2')).ok, false);
  assert.equal((await run('2026-12-26T04:00:00.000Z', ok, 'z9y8x7w6v5u4t3s2')).ok, true);
});

test('后台删除的排期文章不推送', async () => {
  await run('2026-12-25T01:00:00.000Z');
  const now = at('2026-12-26T00:00:00.000Z');
  store.saveArticles(store.getArticles(now).filter(a => a.slug !== 'kehu-wenwan-jiage-bu-huifu'));
  assert.equal(await run('2026-12-26T00:01:00.000Z'), null);
});
