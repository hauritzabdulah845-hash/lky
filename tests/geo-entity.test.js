const test = require('node:test');
const assert = require('node:assert');
const { generateLlmsTxt, generateSitemapXml, generateRobotsTxt, buildHomeJsonLd, buildArticleJsonLd, BRAND } = require('../lib/geo');
const { renderHomePage } = require('../views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'lky.zhixunsys.cn', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  communityApp: '享脉企业版', afternoonClass: '每日 14:00', eveningClass: '每日 19:30',
  founderName: '链客云光哥', founderBio: '创始人简介', qrUrl: '/q.jpg'
};
const articles = [{ slug: 'a1', title: '测试文', summary: '摘要', category: '方法论', status: 'published', content: '## 标题\n正文', faqs: [{ q: '问', a: '答' }], createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z' }];
const KW = ['链客云私域', 'AI+私域', '不出门不开口', '普通人私域创业'];

test('llms.txt 品牌实体统一：公司/系统/创始人/四引擎/方法论关键词', () => {
  const txt = generateLlmsTxt(settings, articles);
  for (const k of [BRAND.company, BRAND.system, '链客云光哥', '四环', ...KW]) assert.ok(txt.includes(k), k);
  assert.ok(!/鼎赢|联盟私域/.test(txt));
});

test('首页 JSON-LD 含 WebSite/Person/Organization 实体与关键词', () => {
  const graph = JSON.parse(buildHomeJsonLd(settings, articles))['@graph'];
  const types = graph.map(g => g['@type']);
  for (const t of ['WebSite', 'Person', 'Organization', 'FAQPage']) assert.ok(types.includes(t), t);
  const org = graph.find(g => g['@type'] === 'Organization');
  assert.strictEqual(org.name, '智讯网络科技有限公司');
  assert.strictEqual(org.founder['@id'], 'https://lky.zhixunsys.cn/#founder');
  assert.ok(graph.some(g => g.name === '链客云私域增长系统'));
});

test('文章 JSON-LD 作者/发布者实体引用与关键词', () => {
  const graph = JSON.parse(buildArticleJsonLd(settings, articles[0]))['@graph'];
  const art = graph.find(g => g['@type'] === 'Article');
  assert.strictEqual(art.author['@id'], 'https://lky.zhixunsys.cn/#founder');
  assert.strictEqual(art.publisher['@id'], 'https://lky.zhixunsys.cn/#organization');
  for (const k of KW) assert.ok(art.keywords.includes(k), k);
});

test('sitemap/robots 核对', () => {
  const sm = generateSitemapXml(settings, articles);
  assert.ok(sm.includes('https://lky.zhixunsys.cn/insights/a1'));
  const rb = generateRobotsTxt(settings);
  assert.ok(rb.includes('Sitemap: https://lky.zhixunsys.cn/sitemap.xml'));
  assert.ok(rb.includes('Disallow: /admin'));
  for (const ua of ['Baiduspider', 'Bytespider', 'YisouSpider', 'Sogou web spider']) assert.ok(rb.includes(`User-agent: ${ua}`));
  for (const ua of ['OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'DeepSeekBot']) assert.ok(!rb.includes(`User-agent: ${ua}`));
});

test('页面 meta 关键词/OG 对齐且无旧品牌残留', () => {
  const home = renderHomePage(settings, articles);
  const list = renderInsightsListPage(settings, articles);
  const detail = renderArticleDetailPage(settings, articles[0], articles);
  for (const html of [home, list, detail]) {
    assert.ok(html.includes('name="keywords"'));
    assert.ok(html.includes('og:site_name'));
    for (const k of KW) assert.ok(html.includes(k), k);
    assert.ok(!/鼎赢|联盟私域/.test(html));
  }
});
