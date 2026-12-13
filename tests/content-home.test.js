const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { CONTENT_ARTICLES } = require('../lib/content-articles');

const settings = {
  companyName: '智讯网络科技', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间', founderName: '光哥', founderBio: '简介',
  customAnalyticsScript: ''
};
const geoArticle = { slug: 'ai-employees-geo-public-traffic', title: 'GEO系统文', summary: 's', category: 'GEO', status: 'published', content: '# x', faqs: [], updatedAt: '2026-12-11' };
const articles = [...CONTENT_ARTICLES, geoArticle];

test('首页创始人信任条：履历一句 + 自述/39箱入口', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('founder-card') && h.includes('20年实体经营'));
  assert.ok(h.includes('/insights/founder-story-ai-private-domain'));
  assert.ok(h.includes('/insights/39-boxes-lesson-private-domain'));
});

test('方法型漏斗：痛点→免费学习→学习流程四步', () => {
  const h = renderHomePage(settings, articles);
  for (const k of ['id="method"', 'id="learning"', 'id="journey"', '添加老师微信', '老师一对一沟通', '链客云学习群', '免费学习与持续带教']) {
    assert.ok(h.includes(k), k);
  }
  assert.ok(h.indexOf('id="method"') < h.indexOf('id="learning"'));
  assert.ok(h.indexOf('id="learning"') < h.indexOf('id="journey"'));
});

test('方法论与知识库合并，首页最多展示3篇', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('id="methodology"') && h.includes('先理解方法，再开始练习'));
  assert.equal((h.match(/class="card insight-card/g) || []).length, 3);
  for (const slug of ['39-boxes-lesson-private-domain', 'private-domain-1-0-2-0', 'four-dimensions-good-business']) {
    assert.ok(h.includes(`/insights/${slug}`), slug);
  }
  assert.ok(h.includes('href="/insights"'));
});

test('方法型FAQ可见且同步FAQ Schema，口径合规', () => {
  const h = renderHomePage(settings, articles);
  for (const q of ['免费学习真的免费吗？', '添加微信后会直接进群吗？', '我没有销售经验，可以学吗？', '加入学习群后要做什么？', '是否必须参与后续商业合作？']) {
    assert.ok(h.includes(q), q);
  }
  assert.ok(h.includes('链客云学习群')); // JSON-LD 同步
  assert.ok(!h.includes('享脉学习群') && !h.includes('享脉群'));
  for (const banned of ['鼎赢', '联盟私域', '85%', '420元', '保证赚钱']) {
    assert.ok(!h.includes(banned), banned);
  }
});
