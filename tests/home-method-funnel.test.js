const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { buildHomeJsonLd } = require('../lib/geo');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '链客云光哥', qrUrl: '/q.jpg', communityApp: '社群',
  founderName: '链客云光哥', founderBio: '简介', customAnalyticsScript: ''
};

test('首页方法型漏斗顺序：首屏→痛点→免费学习→流程→承诺→创始人→知识→FAQ→CTA', () => {
  const h = renderHomePage(settings, []);
  const order = ['把产品卖爆的方法', 'AI 辅助分析与内容', 'id="method"', 'id="learning"',
    'id="journey"', '免费教方法，认真做服务', 'id="trust"', 'id="methodology"', 'id="faq"',
    '想学这套方法？'];
  for (let i = 1; i < order.length; i++) {
    assert.ok(h.indexOf(order[i - 1]) > -1 && h.indexOf(order[i - 1]) < h.indexOf(order[i]), order[i]);
  }
  for (const step of ['AI 辅助分析与内容', '内容连接客户', '私域沟通与学习', '持续服务与复盘']) {
    assert.ok(h.includes(step), step);
  }
});

test('转化流程与 CTA 统一，弹窗说明不会自动进群', () => {
  const h = renderHomePage(settings, []);
  for (const k of ['添加老师微信', '老师一对一沟通', '自愿邀请进入享脉学习群', '免费学习与持续带教',
    '领取免费学习指引', '备注“免费学习”', '不会自动进群', '不需要立即作出合作决定',
    '征得你同意后再邀请进享脉学习群']) assert.ok(h.includes(k), k);
  assert.ok(h.includes('享脉学习群'), '享脉为用户确认的真实学习群名称');
  assert.ok(h.includes('链客云光哥'));
});

test('首页弱化产品且 FAQ 与结构化数据同步', () => {
  const h = renderHomePage(settings, []);
  const visible = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  for (const gone of ['四籽油', '极睡', '元/瓶', '申请产品体验', 'id="product"', 'id="tools"']) {
    assert.ok(!visible.includes(gone), gone);
  }
  const ld = buildHomeJsonLd(settings, []);
  for (const q of ['免费学习真的免费吗？', '添加微信后会直接进群吗？', '是否必须参与后续商业合作？']) {
    assert.ok(h.includes(q) && ld.includes(q), q);
  }
  assert.ok(h.includes('href="/course"') && h.includes('href="/insights"') && h.includes('href="/download"'));
});
