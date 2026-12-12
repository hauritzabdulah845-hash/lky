const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');

const settings = {
  companyName: '智讯网络科技', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间', founderName: '光哥', founderBio: '简介',
  customAnalyticsScript: ''
};

test('PR A 首页瘦身：删 STEP 面板、proof-strip、占位与示意控制台', () => {
  const h = renderHomePage(settings, []);
  for (const gone of ['proof-strip', 'topo-node', 'shot-placeholder', '示意', '占位',
    '可在后台设置', 'id="cloud-live"', 'id="ai-staff"', 'flow-note', 'hero-note',
    "openQrModal('服务答疑')"]) {
    assert.ok(!h.includes(gone), gone);
  }
  // 四步只在 journey 出现一次
  assert.equal((h.match(/STEP 01/g) || []).length, 1);
  assert.ok(h.includes('id="journey"'));
});

test('PR A Hero 用真实界面大图，CTA 收敛为两个动作', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('hero-shot'));
  assert.ok(h.includes('/public/uploads/zhixun-cloud-live-h5.png'));
  const primary = (h.match(/btn btn-primary" onclick="openQrModal\('免费学习'\)">免费学习</g) || []).length;
  const secondary = (h.match(/class="btn" onclick="openQrModal\('产品体验'\)">申请产品体验</g) || []).length;
  assert.ok(primary >= 2 && primary <= 4, `主 CTA ${primary} 处（导航/Hero/底部/移动栏）`);
  assert.ok(secondary >= 2 && secondary <= 3, `次 CTA ${secondary} 处`);
  for (const old of ['免费开始学习', '申请免费领产品', '咨询学习安排', '免费领取学习资料', '申请体验产品']) {
    assert.ok(!h.includes(old), old);
  }
});

test('PR A 免责集中页脚一处', () => {
  const h = renderHomePage(settings, []);
  assert.equal((h.match(/class="disclaimer"/g) || []).length, 1);
  assert.ok(h.includes('不代表销量或收入保证'));
  assert.ok(h.includes('不作医疗疗效或固定收益承诺'));
});
