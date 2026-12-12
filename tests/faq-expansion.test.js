const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const geo = require('../lib/geo');
const { CONTENT_ARTICLES } = require('../lib/content-articles');

const home = fs.readFileSync(path.join(__dirname, '..', 'views', 'home.js'), 'utf8');

test('首页新人 FAQ 新增 4 问，标题口径同步为九件事', () => {
  for (const q of ['我不会讲产品，能学吗？', '每天具体做什么？', '为什么要给好友打标签？', '为什么先送体验、再谈合作？']) {
    assert.ok(home.includes(q), q);
  }
  assert.ok(home.includes('先把这九件事问明白'));
  assert.ok(!home.includes('先把这五件事问明白'));
});

test('产品区价格 2 问：四档价与退货以售后政策为准', () => {
  for (const t of ['286 元/瓶', '220 元/瓶', '190 元/瓶', '160 元/瓶', '一个月内可申请退货', '以实际售后政策为准']) {
    assert.ok(home.includes(t), t);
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

test('GEO 同步：llms/sitemap 含产品 FAQ，首页 JSON-LD 含新增 4 问', () => {
  const settings = { domain: 'lky.example.cn', protocol: 'https', companyName: '智讯网络科技有限公司', siteTitle: '链客云', founderName: '链客云光哥', wechatId: 'LKYSYS001', wechatName: '链客云光哥', communityApp: '社群' };
  assert.ok(geo.generateLlmsTxt(settings, CONTENT_ARTICLES).includes('/insights/product-usage-faq'));
  assert.ok(geo.generateSitemapXml(settings, CONTENT_ARTICLES).includes('/insights/product-usage-faq'));
  const ld = geo.buildHomeJsonLd(settings);
  for (const q of ['不会讲产品', '每天具体做什么', '打标签', '先送体验']) assert.ok(ld.includes(q), q);
});
