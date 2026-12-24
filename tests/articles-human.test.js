const test = require('node:test');
const assert = require('node:assert');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');

const settings = { siteTitle:'链客云', companyName:'智讯网络科技有限公司', wechatId:'testwx', wechatName:'链客云光哥', qrUrl:'/public/uploads/wechat-qr.jpg', communityApp:'享脉', domain:'https://example.com' };
const mk = (slug, category) => ({ slug, category, status:'published', title:'标题'+slug, summary:'摘要'.repeat(60), content:'## 一\n'+'正文'.repeat(500)+'\n## 二\n内容', faqs:[{q:'问',a:'答'}], ctaType:'live', updatedAt:'2026-12-12' });
const articles = [mk('a','方法论'), mk('b','案例'), mk('c','方法论'), mk('d','工具')];

test('列表页人话化：无爬虫表述、无后台发文、有筛选与阅读时长', () => {
  const html = renderInsightsListPage(settings, articles);
  assert.ok(html.includes('把私域做成生意'));
  assert.ok(!html.includes('GEO 权威'));
  assert.ok(!html.includes('后台发文'));
  assert.ok(!html.includes('豆包'));
  assert.ok(html.includes('data-filter="方法论"'));
  assert.ok(html.includes('分钟读完'));
  assert.ok(html.includes('链客云光哥'));
});

test('详情页：先说结论、相关文章、CTA统一口径', () => {
  const html = renderArticleDetailPage(settings, articles[0], articles);
  assert.ok(html.includes('先说结论'));
  assert.ok(!html.includes('AI 核心结论摘要'));
  assert.ok(html.includes('接着读'));
  assert.ok(html.includes('免费学习'));
  assert.ok(html.includes('添加老师微信（复制微信号：testwx）'));
  assert.ok(!html.includes('>添加老师微信，免费学习</a>'));
  assert.ok(!html.includes('14:00-16:00'));
  assert.ok(!html.includes('健康管理关注清单'));
});

test('移动端目录可折叠不挡正文', () => {
  const html = renderArticleDetailPage(settings, articles[0], articles);
  assert.ok(html.includes('<details class="toc"'));
  assert.ok(html.includes('本文目录'));
});

test('新文章有入口：列表最新在前，接着读先推同类最新，上一篇更早、下一篇更新', () => {
  const dated = ['old', 'mid', 'new', 'newest'].map((slug, i) => ({ ...mk(slug, '方法论'), createdAt: `2026-12-0${i + 1}T00:00:00.000Z` }));
  const list = renderInsightsListPage(settings, dated);
  const order = [...list.matchAll(/data-track-label="([a-z]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(order, ['newest', 'new', 'mid', 'old']);
  const html = renderArticleDetailPage(settings, dated[1], dated);
  const nav = html.slice(html.indexOf('class="prev-next"'));
  assert.ok(nav.indexOf('/insights/old') < nav.indexOf('/insights/new'));
  const related = html.slice(html.indexOf('接着读</h2>'));
  assert.deepStrictEqual([...related.matchAll(/data-track-label="([a-z]+)"/g)].map(m => m[1]).slice(0, 3), ['newest', 'new', 'old']);
});
