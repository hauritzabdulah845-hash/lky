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

test('首页方法漏斗：8个 section、最多3篇文章、重复板块删除', () => {
  const h = renderHomePage(settings, articles);
  assert.equal((h.match(/<section\b/g) || []).length, 8);
  assert.equal((h.match(/class="card insight-card/g) || []).length, 3);
  for (const gone of ['公开课与实操答疑', '产品信息与体验答疑', '环 01 · 私域', '学习与经营参考', '经历复盘</div>']) {
    assert.ok(!h.includes(gone), gone);
  }
});

test('产品弱化：首页无产品板块/价格/体验入口，顺序为方法漏斗', () => {
  const h = renderHomePage(settings, articles);
  const visible = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  for (const k of ['四籽油', '极睡', '286 元/瓶', '申请产品体验', 'id="product"', 'id="tools"']) {
    assert.ok(!visible.includes(k), k);
  }
  const order = ['id="method"', 'id="learning"', 'id="journey"', 'id="trust"', 'id="methodology"', 'id="faq"'];
  for (let i = 1; i < order.length; i++) assert.ok(h.indexOf(order[i-1]) < h.indexOf(order[i]), order[i]);
});

test('PR1 CTA层级与导航锚点保留', () => {
  const h = renderHomePage(settings, articles);
  for (const id of ['method', 'learning', 'journey', 'trust', 'methodology', 'faq']) {
    assert.ok(h.includes(`id="${id}"`), id);
  }
  const primary = (h.match(/openQrModal\('免费学习'\)/g) || []).length;
  assert.ok(primary >= 4, `主 CTA ${primary}`);
  assert.ok(h.includes('添加老师微信') && !h.includes('>领取学习指引</button>') && !h.includes('>添加老师微信，免费学习</button>'));
  assert.ok(h.includes('href="/download"'), '导航保留下载入口');
});
