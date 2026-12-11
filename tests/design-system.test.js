const test = require('node:test');
const assert = require('node:assert');
const { BASE_CSS, icon, renderNotFoundPage } = require('../views/design');
const { renderHomePage } = require('../views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderAdminPage } = require('../views/admin');

const settings = {
  siteTitle: '链客云', companyName: '智讯网络科技有限公司', founderName: '光哥',
  founderBio: '简介', wechatId: 'wx-test', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg', communityApp: '享脉', domain: 'lky.example.cn'
};
const article = {
  slug: 'test-article', title: '测试文章', category: 'GEO 洞察', summary: '摘要',
  content: '## 小标题\n正文', status: 'published', faqs: [], ctaType: 'ai',
  createdAt: '2026-12-11', updatedAt: '2026-12-11'
};

test('设计令牌与组件齐全', () => {
  for (const token of ['--bg:', '--cyan:', '--sp-4:', '--radius:', '--shadow-card:', '--grad-primary:']) {
    assert.ok(BASE_CSS.includes(token), `缺少令牌 ${token}`);
  }
  for (const cls of ['.btn-primary', '.card', '.input', '.tag-pill', '.badge-pub', ':focus-visible', '.sr-only']) {
    assert.ok(BASE_CSS.includes(cls), `缺少组件 ${cls}`);
  }
});

test('三页共用同一套 BASE_CSS，不再各自定义令牌', () => {
  const pages = [
    renderHomePage(settings, [article]),
    renderInsightsListPage(settings, [article]),
    renderArticleDetailPage(settings, article),
    renderAdminPage(settings)
  ];
  for (const html of pages) {
    assert.ok(html.includes('--grad-primary:'), '应包含共享令牌');
    assert.strictEqual((html.match(/--cyan:\s*#38bdf8/g) || []).length, 1, '令牌只应定义一次');
  }
});

test('SVG 图标替代 emoji 图标', () => {
  assert.ok(icon('chart').startsWith('<svg'));
  assert.ok(icon('eye').includes('aria-hidden="true"'));
  const admin = renderAdminPage(settings);
  assert.ok(admin.includes('<svg'), '后台应使用 SVG 图标');
  assert.ok(!/[📊✍📝⚙🤖👁💾🔐]/.test(admin), '后台不应再有 emoji 图标');
  const home = renderHomePage(settings, [article]);
  assert.ok(!/[💬📱]/.test(home), '首页不应再有 emoji 图标');
});

test('404 页与全站风格对齐', () => {
  const html = renderNotFoundPage('页面未找到');
  assert.ok(html.includes('--grad-primary:'), '404 应使用共享设计系统');
  assert.ok(html.includes('返回首页'));
  assert.ok(html.includes('GEO 知识库'));
});
