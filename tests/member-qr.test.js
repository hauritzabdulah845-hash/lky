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
const { memberContactHtml } = require('../views/chrome');
const { server } = require('../server');

let base;
let adminCookie = '';
const MEMBER_QR_FILE = path.join(__dirname, '..', 'public', 'uploads', 'member-test-member-qr.png');
const PNG_1PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';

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
  try { fs.unlinkSync(MEMBER_QR_FILE); } catch {}
  await new Promise(r => server.close(r));
});

function adminFetch(url, opts = {}) {
  return fetch(base + url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie, ...(opts.headers || {}) }
  });
}

test('成员校验：slug 格式/查重/不可改、显示名必填、电话选填但须合法', () => {
  assert.ok(store.validateMemberInput({ slug: 'Bad Slug!', name: '张三' }, []).error);
  assert.ok(store.validateMemberInput({ slug: 'zhangsan', name: ' ' }, []).error.includes('显示名'));
  assert.ok(store.validateMemberInput({ slug: 'zhangsan', name: '张三' }, [{ slug: 'zhangsan' }]).error.includes('占用'));
  assert.ok(store.validateMemberInput(
    { slug: 'lisi', originalSlug: 'zhangsan', name: '张三' }, [{ slug: 'zhangsan' }]
  ).error.includes('不能修改'));
  assert.ok(store.validateMemberInput({ slug: 'zhangsan', name: '张三', phone: 'abc' }, []).error.includes('电话'));
  const ok = store.validateMemberInput({ slug: 'ZhangSan', name: '张三', phone: '138 0000 0000' }, []);
  assert.strictEqual(ok.error, undefined);
  assert.strictEqual(ok.slug, 'zhangsan');
  assert.strictEqual(ok.enabled, true);
});

test('成员覆盖：成员字段优先、空字段回退主站、官方微信保留', () => {
  const settings = { wechatId: 'MAIN001', wechatName: '链客云光哥', qrUrl: '/public/uploads/wechat-qr.jpg' };
  const full = store.applyMemberContact(settings, {
    slug: 'zhangsan', name: '张三', wechatId: 'zs-wx', wechatName: '张三老师',
    qrUrl: '/public/uploads/member-zhangsan-qr.png', phone: '13800000000', enabled: true
  });
  assert.strictEqual(full.wechatId, 'zs-wx');
  assert.strictEqual(full.qrUrl, '/public/uploads/member-zhangsan-qr.png');
  assert.strictEqual(full.memberPhone, '13800000000');
  assert.strictEqual(full.officialWechatId, 'MAIN001');

  const sparse = store.applyMemberContact(settings, {
    slug: 'lisi', name: '李四', wechatId: '', wechatName: '', qrUrl: '', phone: '', enabled: true
  });
  assert.strictEqual(sparse.wechatId, 'MAIN001');
  assert.strictEqual(sparse.wechatName, '李四');
  assert.strictEqual(sparse.qrUrl, settings.qrUrl);
  assert.strictEqual(sparse.memberPhone, '');
  assert.strictEqual(store.applyMemberContact(settings, null), settings);
});

test('后台成员增删改与上传二维码（未登录拒绝、文件名带 slug、不覆盖主二维码）', async () => {
  const unauth = await fetch(base + '/api/admin/members');
  assert.strictEqual(unauth.status, 401);

  const created = await adminFetch('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({
      slug: 'test-member', name: '测试成员', wechatId: 'test-member-wx',
      wechatName: '测试老师', phone: '13800000000'
    })
  }).then(r => r.json());
  assert.strictEqual(created.ok, true);
  assert.strictEqual(created.member.qrUrl, '');

  const dup = await adminFetch('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({ slug: 'test-member', name: '另一个人' })
  });
  assert.strictEqual(dup.status, 400);

  const uploaded = await adminFetch('/api/admin/members/upload-qr?slug=test-member', {
    method: 'POST',
    body: JSON.stringify({ dataUrl: PNG_1PX })
  }).then(r => r.json());
  assert.strictEqual(uploaded.ok, true);
  assert.strictEqual(uploaded.qrUrl, '/public/uploads/member-test-member-qr.png');
  assert.ok(fs.existsSync(MEMBER_QR_FILE), '成员二维码应落盘到 public/uploads');
  assert.strictEqual(store.getSettings().qrUrl, '/public/uploads/wechat-qr.jpg', '主二维码不应被覆盖');

  const badUpload = await adminFetch('/api/admin/members/upload-qr?slug=test-member', {
    method: 'POST',
    body: JSON.stringify({ dataUrl: 'data:image/png;base64,aGVsbG8=' })
  });
  assert.strictEqual(badUpload.status, 400);

  const edited = await adminFetch('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({
      slug: 'test-member', originalSlug: 'test-member', name: '测试成员',
      wechatId: 'test-member-wx', wechatName: '测试老师', phone: ''
    })
  }).then(r => r.json());
  assert.strictEqual(edited.ok, true);
  assert.strictEqual(edited.member.phone, '');
  assert.strictEqual(edited.member.qrUrl, '/public/uploads/member-test-member-qr.png', '编辑不应丢二维码');
});

test('二维码卡第二行：微信号和电话并排，名字单独一行，无电话只显示微信号', () => {
  const both = memberContactHtml({ wechatId: 'wx-1', memberPhone: '13800000000' });
  assert.ok(both.includes('qr-contact-row'));
  assert.ok(both.includes('微信：wx-1'));
  assert.ok(both.includes('电话：<a href="tel:13800000000"'));
  assert.ok(both.indexOf('微信：') < both.indexOf('电话：'), '微信在前电话在后，同一行');
  const onlyWx = memberContactHtml({ wechatId: 'wx-1', memberPhone: '' });
  assert.ok(onlyWx.includes('微信：wx-1') && !onlyWx.includes('电话：'));
  assert.strictEqual(memberContactHtml({ wechatId: '', memberPhone: '' }), '');
});

test('前台归属：ref 显示成员信息并写 Cookie，后续无参数继续归属，canonical 不变', async () => {
  // 恢复电话便于断言展示
  await adminFetch('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({
      slug: 'test-member', originalSlug: 'test-member', name: '测试成员',
      wechatId: 'test-member-wx', wechatName: '测试老师', phone: '13800000000'
    })
  });

  const first = await fetch(base + '/?ref=test-member');
  const firstHtml = await first.text();
  assert.ok(firstHtml.includes('/public/uploads/member-test-member-qr.png'), '应显示成员二维码');
  assert.ok(firstHtml.includes('test-member-wx'), '应显示成员微信号');
  assert.ok(firstHtml.includes('href="tel:13800000000"'), '电话应可点拨');
  assert.ok(firstHtml.includes('qr-contact-row'), '第二行应并排显示微信号和电话');
  assert.ok(firstHtml.includes('微信：test-member-wx'), '第二行应显示成员微信号');
  assert.ok(!firstHtml.includes('测试老师 · test-member-wx'), '名字行不应再拼接微信号');
  const canonicalHref = (firstHtml.match(/rel="canonical" href="([^"]*)"/) || [])[1] || '';
  assert.ok(canonicalHref, '应有 canonical');
  assert.ok(!canonicalHref.includes('?ref='), 'canonical 不应带 ref 参数');
  const setCookie = first.headers.get('set-cookie') || '';
  assert.ok(setCookie.includes('lky_ref=test-member'), '应写归属 Cookie');

  const cookie = setCookie.split(';')[0];
  const second = await fetch(base + '/course', { headers: { Cookie: cookie } });
  const secondHtml = await second.text();
  assert.ok(secondHtml.includes('/public/uploads/member-test-member-qr.png'), '无参数访问应继续显示成员二维码');
  assert.ok(secondHtml.includes('href="tel:13800000000"'), '课程页应显示成员电话');

  const article = await fetch(base + '/insights/liankeyun-private-domain-growth-system', {
    headers: { Cookie: cookie }
  });
  const articleHtml = await article.text();
  assert.ok(articleHtml.includes('/public/uploads/member-test-member-qr.png'), '文章页应显示成员二维码');
});

test('回退主站：无归属、ref 不存在、成员停用、成员无电话时不显示电话', async () => {
  const plain = await fetch(base + '/').then(r => r.text());
  assert.ok(plain.includes('/public/uploads/wechat-qr.jpg'), '无归属应显示主二维码');
  assert.ok(!plain.includes('tel:13800000000'), '无归属不应显示成员电话');

  const unknown = await fetch(base + '/?ref=no-such-member').then(r => r.text());
  assert.ok(unknown.includes('/public/uploads/wechat-qr.jpg'), 'ref 不存在应回退主二维码');
  assert.ok(!unknown.includes('member-test-member-qr'), 'ref 不存在不应显示成员二维码');

  const toggled = await adminFetch('/api/admin/members/toggle', {
    method: 'POST',
    body: JSON.stringify({ slug: 'test-member', enabled: false })
  }).then(r => r.json());
  assert.strictEqual(toggled.member.enabled, false);

  const disabled = await fetch(base + '/?ref=test-member', {
    headers: { Cookie: 'lky_ref=test-member' }
  }).then(r => r.text());
  assert.ok(disabled.includes('/public/uploads/wechat-qr.jpg'), '成员停用应回退主二维码');
  assert.ok(!disabled.includes('tel:13800000000'), '成员停用不应显示电话');

  // 重新启用但清空电话：显示成员二维码、不显示电话
  await adminFetch('/api/admin/members/toggle', {
    method: 'POST',
    body: JSON.stringify({ slug: 'test-member', enabled: true })
  });
  await adminFetch('/api/admin/members', {
    method: 'POST',
    body: JSON.stringify({
      slug: 'test-member', originalSlug: 'test-member', name: '测试成员',
      wechatId: 'test-member-wx', wechatName: '测试老师', phone: ''
    })
  });
  const noPhone = await fetch(base + '/?ref=test-member').then(r => r.text());
  assert.ok(noPhone.includes('/public/uploads/member-test-member-qr.png'));
  assert.ok(!noPhone.includes('联系电话：'), '成员未填电话不应显示电话行');
  assert.ok(!noPhone.includes('电话：<a href="tel:'), '成员未填电话第二行不应出现电话');
  assert.ok(noPhone.includes('微信：test-member-wx'), '成员未填电话第二行只显示微信号');
});

test('统计归属：埋点按 Cookie 打成员标，后台汇总含成员维度，伪造归属被拒', async () => {
  const track = (body, cookie) => fetch(base + '/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body)
  });
  await track({ sid: 'm1', type: 'pageview', path: '/', label: '首页' }, 'lky_ref=test-member');
  await track({ sid: 'm1', type: 'open_qr', path: '/', label: '弹窗' }, 'lky_ref=test-member');
  await track({ sid: 'm1', type: 'copy_wechat', path: '/', label: '复制' }, 'lky_ref=test-member');
  await track({ sid: 'm2', type: 'pageview', path: '/', label: '首页' });
  await track({ sid: 'm3', type: 'pageview', path: '/', label: '首页', member: 'no-such-member', ref: 'no-such-member' });

  const summary = await adminFetch('/api/admin/analytics').then(r => r.json());
  const member = (summary.memberStats || []).find(m => m.slug === 'test-member');
  assert.ok(member, '汇总应含成员维度');
  assert.strictEqual(member.name, '测试成员');
  assert.strictEqual(member.pv, 1);
  assert.strictEqual(member.uv, 1);
  assert.strictEqual(member.qrOpens, 1);
  assert.strictEqual(member.wechatCopies, 1);
  const main = (summary.memberStats || []).find(m => m.slug === '');
  assert.ok(main && main.pv >= 2, '无归属与伪造归属都应记主站');
  assert.ok(!(summary.memberStats || []).some(m => m.slug === 'no-such-member'), '伪造归属不应入账');
});

test('删除成员：专属链接失效且二维码文件清理', async () => {
  const deleted = await adminFetch('/api/admin/members?slug=test-member', { method: 'DELETE' })
    .then(r => r.json());
  assert.strictEqual(deleted.ok, true);
  assert.ok(!fs.existsSync(MEMBER_QR_FILE), '删除成员应清理其二维码文件');

  const afterDelete = await fetch(base + '/?ref=test-member').then(r => r.text());
  assert.ok(afterDelete.includes('/public/uploads/wechat-qr.jpg'), '删除后应回退主二维码');

  const missing = await adminFetch('/api/admin/members?slug=test-member', { method: 'DELETE' });
  assert.strictEqual(missing.status, 404);
});
