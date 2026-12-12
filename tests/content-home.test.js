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

test('私域四环合并进四步路径，不再单独堆卡', () => {
  const h = renderHomePage(settings, articles);
  for (const k of ['私域、社群、AI名片和线上会议', 'id="private-domain"']) {
    assert.ok(h.includes(k), k);
  }
});

test('方法论与知识库合并，首页最多展示3篇', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('id="methodology"') && h.includes('先把经营想清楚'));
  assert.ok(h.includes('id="insights"'));
  assert.equal((h.match(/insight-card/g) || []).length, 3);
  for (const slug of ['39-boxes-lesson-private-domain', 'private-domain-1-0-2-0', 'product-usage-faq']) {
    assert.ok(h.includes(`/insights/${slug}`), slug);
  }
  assert.ok(h.includes('href="/insights"'));
});

test('新人FAQ五问可见且同步FAQ Schema，口径合规', () => {
  const h = renderHomePage(settings, articles);
  for (const q of ['我微信好友不多，能开始吗？', '需要囤货吗？', '要不要出门跑市场、开口推销？', 'AI名片是什么？', '新人第一步应该做什么？']) {
    assert.ok(h.includes(q), q);
  }
  assert.ok(h.includes('微信好友不多，能开始做链客云私域吗？')); // JSON-LD
  for (const banned of ['鼎赢', '联盟私域', '85%', '420元', '保证赚钱']) {
    assert.ok(!h.includes(banned), banned);
  }
});
