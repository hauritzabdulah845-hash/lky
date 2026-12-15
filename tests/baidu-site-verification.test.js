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

const store = require('../lib/store');
const { baiduSiteVerificationMeta } = require('../views/chrome');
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

test('验证码校验：空值合法、字母数字连字符下划线合法、非法字符与超长被拒', () => {
  assert.strictEqual(store.validateBaiduSiteVerification('').value, '');
  assert.strictEqual(store.validateBaiduSiteVerification('  ').value, '');
  assert.strictEqual(store.validateBaiduSiteVerification(undefined).value, '');
  assert.strictEqual(store.validateBaiduSiteVerification('codeva-AbC_123-xyz').value, 'codeva-AbC_123-xyz');
  assert.ok(store.validateBaiduSiteVerification('"><script>alert(1)</script>').error);
  assert.ok(store.validateBaiduSiteVerification('abc def').error);
  assert.ok(store.validateBaiduSiteVerification('a'.repeat(65)).error);
});

test('meta 渲染：有验证码输出标签、无/非法验证码不输出', () => {
  assert.strictEqual(
    baiduSiteVerificationMeta({ baiduSiteVerification: 'codeva-AbC123' }),
    '<meta name="baidu-site-verification" content="codeva-AbC123" />'
  );
  assert.strictEqual(baiduSiteVerificationMeta({ baiduSiteVerification: '' }), '');
  assert.strictEqual(baiduSiteVerificationMeta({}), '');
  assert.strictEqual(baiduSiteVerificationMeta(null), '');
  assert.strictEqual(baiduSiteVerificationMeta({ baiduSiteVerification: '"><script>x</script>' }), '');
});

test('后台保存验证码后全站前台页面 head 含验证标签，清除后消失', async () => {
  // 未配置时首页不含验证标签
  let home = await (await fetch(base + '/')).text();
  assert.ok(!home.includes('baidu-site-verification'));

  const saved = await saveSettings({ baiduSiteVerification: 'codeva-Test123' });
  assert.strictEqual(saved.status, 200);

  for (const p of ['/', '/insights', '/course', '/download', '/privacy']) {
    const html = await (await fetch(base + p)).text();
    assert.ok(
      html.includes('<meta name="baidu-site-verification" content="codeva-Test123" />'),
      `${p} 应含百度验证标签`
    );
  }

  // 后台回读能拿到已保存的验证码
  const settings = await (await adminFetch('/api/admin/settings')).json();
  assert.strictEqual(settings.baiduSiteVerification, 'codeva-Test123');

  // 清除后不再输出
  const cleared = await saveSettings({ baiduSiteVerification: '' });
  assert.strictEqual(cleared.status, 200);
  home = await (await fetch(base + '/')).text();
  assert.ok(!home.includes('baidu-site-verification'));
});

test('非法验证码保存被拒且不注入页面，未传字段保留原值', async () => {
  const ok = await saveSettings({ baiduSiteVerification: 'codeva-KeepMe1' });
  assert.strictEqual(ok.status, 200);

  const bad = await saveSettings({ baiduSiteVerification: '"><script>alert(1)</script>' });
  assert.strictEqual(bad.status, 400);
  const badBody = await bad.json();
  assert.ok(badBody.error.includes('百度站长验证码'));

  // 保存其他设置（不带验证码字段）不应清掉已保存的验证码
  const other = await saveSettings({ contactPhone: '13800000000' });
  assert.strictEqual(other.status, 200);

  const home = await (await fetch(base + '/')).text();
  assert.ok(home.includes('<meta name="baidu-site-verification" content="codeva-KeepMe1" />'));
  assert.ok(!home.includes('alert(1)'));
});
