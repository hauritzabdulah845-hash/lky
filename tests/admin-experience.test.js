const { test } = require('node:test');
const assert = require('node:assert');
const { renderAdminPage } = require('../views/admin');
const { summarizeEvents } = require('../lib/store');

const html = renderAdminPage({ siteTitle: '测试站' });

test('侧边栏分组：数据/内容/站点', () => {
  for (const g of ['>数据<', '>内容<', '>站点<']) assert.ok(html.includes(g), g);
});

test('趋势图容器与 SVG 渲染函数存在', () => {
  assert.ok(html.includes('id="trendChart"'));
  assert.ok(html.includes('function renderTrend'));
  assert.ok(html.includes('<polyline'));
});

test('文章列表搜索/筛选/排序/分页控件齐全', () => {
  for (const id of ['artSearch', 'artStatusFilter', 'artSort', 'artPagerInfo', 'artPrev', 'artNext']) {
    assert.ok(html.includes('id="' + id + '"'), id);
  }
  assert.ok(html.includes('function renderArticles'));
});

test('编辑器实时预览分栏与本地草稿自动保存', () => {
  assert.ok(html.includes('id="artPreview"'));
  assert.ok(html.includes('function mdPreview'));
  assert.ok(html.includes('lky-draft-'));
  assert.ok(html.includes('id="saveState"'));
});

test('FAQ 动态增删，旧固定两组已移除', () => {
  assert.ok(html.includes('id="faqList"'));
  assert.ok(html.includes('function addFaqRow'));
  assert.ok(html.includes('function collectFaqs'));
  assert.ok(!html.includes('faq1q'));
});

test('summarizeEvents 输出近14天 daily 趋势', () => {
  const now = new Date('2026-12-11T12:00:00Z');
  const events = [
    { ts: '2026-12-11T01:00:00Z', sid: 'a', type: 'pageview', path: '/', device: 'mobile' },
    { ts: '2026-12-11T02:00:00Z', sid: 'b', type: 'pageview', path: '/', device: 'desktop' },
    { ts: '2026-12-10T02:00:00Z', sid: 'a', type: 'pageview', path: '/', device: 'mobile' }
  ];
  const r = summarizeEvents(events, now);
  assert.strictEqual(r.daily.length, 14);
  assert.deepStrictEqual(r.daily[13], { date: '2026-12-11', pv: 2, uv: 2 });
  assert.deepStrictEqual(r.daily[12], { date: '2026-12-10', pv: 1, uv: 1 });
  assert.strictEqual(r.todayPv, 2);
});
