const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { renderArticleDetailPage } = require('../views/insights');
const { extractToc, renderMarkdown } = require('../lib/markdown');
const { generateLlmsTxt, generateSitemapXml } = require('../lib/geo');

const settings = {
  companyName: '测试公司', siteTitle: '测试站', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间', founderName: '曾', founderBio: '简介',
  customAnalyticsScript: ''
};
const articles = [
  { slug: 'a', title: '甲文', summary: 's', category: 'GEO', status: 'published', content: '# 一级\n正文\n## 二级\n正文\n## 二级\n正文', faqs: [] },
  { slug: 'b', title: '乙文', summary: 's', category: 'GEO', status: 'published', content: '# 乙', faqs: [] },
  { slug: 'c', title: '丙文', summary: 's', category: 'GEO', status: 'draft', content: '# 丙', faqs: [] }
];

test('首页围绕免费学习、产品体验和销售服务闭环展开', () => {
  const h = renderHomePage(settings, articles);
  for (const k of [
    'hero-orb', '不出门，不开口，', '把产品卖爆', '免费学习', '申请产品体验', 'hero-shot', '/public/uploads/zhixun-cloud-live-h5.png',
    'id="journey"', 'id="learning"', 'id="experience"', 'id="tools"', 'id="classes"',
    '持续服务', '产品体验的范围、资格、数量与配送', 'class="disclaimer"',
    'STEP 01', 'STEP 02', 'STEP 03', 'STEP 04',
    'IntersectionObserver', 'prefers-reduced-motion', 'reveal'
  ]) assert.ok(h.includes(k), k);
  for (const outdatedClaim of ['AI公域获客 ×', '180ms', '稳赚不赔', '自动导流回复', '预约今日公开课']) {
    assert.ok(!h.includes(outdatedClaim), outdatedClaim);
  }
  const ids = [...h.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size, '首页 id 属性不重复');
  const targets = [...h.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  for (const target of targets) assert.ok(ids.includes(target), `锚点 #${target} 有对应内容`);
});

test('截图位可配置：留空用默认真实图、填入展示', () => {
  const d = renderHomePage(settings, articles);
  assert.ok(!d.includes('shot-placeholder'));
  assert.ok(d.includes('/public/uploads/ai-employee-cover.png'));
  const h = renderHomePage({ ...settings, heroScreenshotUrl: '/public/uploads/p.png' }, articles);
  assert.ok(h.includes('/public/uploads/p.png'));
});

test('文章页 TOC 锚点与标题 id 一致、进度条、上下篇跳过草稿', () => {
  const toc = extractToc(articles[0].content);
  assert.deepStrictEqual(toc.map(t => t.id), ['一级', '二级', '二级-2']);
  const body = renderMarkdown(articles[0].content);
  for (const t of toc) assert.ok(body.includes(`id="${t.id}"`), t.id);
  const h = renderArticleDetailPage(settings, articles[0], articles);
  assert.ok(h.includes('read-progress') && h.includes('class="toc"'));
  assert.ok(h.includes('/insights/b') && !h.includes('/insights/c'));
  const h2 = renderArticleDetailPage(settings, articles[1], articles);
  assert.ok(h2.includes('/insights/a'));
});

test('GEO 生成不破坏', () => {
  assert.ok(generateLlmsTxt(settings, articles).includes('甲文'));
  assert.ok(generateSitemapXml(settings, articles).includes('/insights/a'));
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('application/ld+json'));
});
