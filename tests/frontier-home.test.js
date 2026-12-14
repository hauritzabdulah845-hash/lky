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

test('首页围绕方法型获客漏斗展开，产品弱化', () => {
  const h = renderHomePage(settings, articles);
  for (const k of [
    '不出门，不开口，', '把产品卖爆的方法', '添加老师微信', '领取免费学习指引', 'hero-visual',
    'AI 辅助分析与内容', '内容连接客户', '私域沟通与学习', '持续服务与复盘',
    'id="method"', 'id="learning"', 'id="journey"', 'id="methodology"', 'id="faq"',
    '不会自动进群', '不代表销量或收入保证', 'class="disclaimer"',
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

test('首页首屏保留流程卡，正文用真实界面支撑方法展示', () => {
  const d = renderHomePage(settings, articles);
  assert.ok(!d.includes('shot-placeholder'));
  assert.ok(d.includes('hero-visual') && d.includes('visual-flow'));
  assert.ok(d.includes('/public/shots/script-rewrite.svg'));
  assert.ok(d.includes('/public/shots/live-control.svg'));
  assert.ok(d.includes('alt="智讯云播话术改写界面'));
  assert.ok(d.includes('alt="智讯云播新版直播中控界面'));
  assert.ok(!d.includes('四籽油') && !d.includes('申请产品体验'));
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
