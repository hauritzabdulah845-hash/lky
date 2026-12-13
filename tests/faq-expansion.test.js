const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const geo = require('../lib/geo');
const { CONTENT_ARTICLES } = require('../lib/content-articles');

const home = fs.readFileSync(path.join(__dirname, '..', 'views', 'home.js'), 'utf8');

test('首页方法型 FAQ 六问与转化流程', () => {
  for (const q of ['免费学习真的免费吗？', '添加微信后会直接进群吗？', '我没有销售经验，可以学吗？', '加入学习群后要做什么？', '是否必须参与后续商业合作？']) {
    assert.ok(home.includes(q), q);
  }
  assert.ok(home.includes('你可能还想了解这些'));
  assert.ok(home.includes('不会自动进群'));
});

test('首页弱化产品：无产品名、价格与体验入口', () => {
  for (const t of ['四籽油', '极睡', '286 元/瓶', '220 元/瓶', '申请产品体验', 'id="product"']) {
    assert.ok(!home.includes(t), t);
  }
});

test('产品使用 FAQ 文章：10 问、合规口径、无疗效停药宣称', () => {
  const a = CONTENT_ARTICLES.find(x => x.slug === 'product-usage-faq');
  assert.ok(a, 'product-usage-faq 应存在');
  assert.strictEqual(a.faqs.length, 10);
  const all = a.title + a.summary + a.content + JSON.stringify(a.faqs);
  for (const t of ['链客云光哥', '以瓶身标签', '食品不能代替药品', '停用并', '就医', '286', '160']) {
    assert.ok(all.includes(t), t);
  }
  for (const banned of ['降血压', '降血糖', '好转反应', '排毒', '保证', '治愈', '鼎赢', '联盟私域']) {
    assert.ok(!all.includes(banned), `不应出现：${banned}`);
  }
});

test('GEO 同步：llms/sitemap 含产品 FAQ 文章，首页 JSON-LD 同步方法型 FAQ', () => {
  const settings = { domain: 'lky.example.cn', protocol: 'https', companyName: '智讯网络科技有限公司', siteTitle: '链客云', founderName: '链客云光哥', wechatId: 'LKYSYS001', wechatName: '链客云光哥', communityApp: '社群' };
  assert.ok(geo.generateLlmsTxt(settings, CONTENT_ARTICLES).includes('/insights/product-usage-faq'));
  assert.ok(geo.generateSitemapXml(settings, CONTENT_ARTICLES).includes('/insights/product-usage-faq'));
  const ld = geo.buildHomeJsonLd(settings);
  for (const q of ['免费学习真的免费吗', '添加微信后会直接进群吗', '链客云学习群', '是否必须参与后续商业合作']) assert.ok(ld.includes(q), q);
});
