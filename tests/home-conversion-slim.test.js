const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { CONTENT_ARTICLES } = require('../lib/content-articles');
const seedArticles = require('../data/articles.json');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '链客云光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间', founderName: '链客云光哥', founderBio: '简介',
  customAnalyticsScript: ''
};
const articles = [...seedArticles, ...CONTENT_ARTICLES];

test('PR1 首页收敛：7个 section、最多3篇文章、重复板块删除', () => {
  const h = renderHomePage(settings, articles);
  assert.equal((h.match(/<section\b/g) || []).length, 7);
  assert.equal((h.match(/insight-card/g) || []).length, 3);
  for (const gone of ['公开课与实操答疑', '产品信息与体验答疑', '环 01 · 私域', '学习与经营参考', '经历复盘</div>']) {
    assert.ok(!h.includes(gone), gone);
  }
});

test('PR1 产品靠前且价格/退货/食品口径齐全', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.indexOf('先认识产品：四籽油与极睡') > h.indexOf('把产品卖爆'));
  assert.ok(h.indexOf('id="product"') < h.indexOf('id="journey"'));
  for (const k of ['286 元/瓶', '220 元/瓶', '190 元/瓶', '160 元/瓶', '购买后一个月内可申请退货', '食品不能代替药品', '以瓶身标签为准']) {
    assert.ok(h.includes(k), k);
  }
});

test('PR1 CTA层级与导航锚点保留', () => {
  const h = renderHomePage(settings, articles);
  for (const id of ['journey', 'classes', 'product', 'experience', 'tools', 'private-domain', 'methodology', 'insights', 'faq']) {
    assert.ok(h.includes(`id="${id}"`), id);
  }
  const primary = (h.match(/btn btn-primary" onclick="openQrModal\('免费学习'\)">免费学习/g) || []).length;
  const secondary = (h.match(/class="btn" onclick="openQrModal\('产品体验'\)">申请产品体验/g) || []).length;
  assert.ok(primary >= 2 && primary <= 4, `主 CTA ${primary}`);
  assert.ok(secondary >= 2 && secondary <= 3, `次 CTA ${secondary}`);
  assert.ok(h.includes('href="/download"') && h.includes('href="/download#trial"'));
});
