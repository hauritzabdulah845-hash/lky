const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { baseUrl, generateSitemapXml, generateRobotsTxt } = require('../lib/geo');
const { renderHomePage } = require('../views/home');
const { renderCoursePage, renderCourseDetailPage } = require('../views/course');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderDownloadPage } = require('../views/download');
const { renderPrivacyPage, renderSiteHeader } = require('../views/chrome');
const { renderAdminPage } = require('../views/admin');
const { renderNotFoundPage, BASE_CSS } = require('../views/design');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  founderName: '链客云光哥', founderBio: '创始人简介', qrUrl: '/q.jpg'
};
const article = { slug: 'a1', title: '测试文', summary: '摘要', category: '方法论', status: 'published', content: '## 标题\n正文', faqs: [], createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z' };
const course = { id: 'course-live', title: '测试课', published: true, createdAt: '2026-10-01T00:00:00.000Z' };

test('SEO：baseUrl 只接受 http/https 纯站点 origin', () => {
  assert.strictEqual(baseUrl({ protocol: 'https', domain: 'example.com' }), 'https://example.com');
  assert.strictEqual(baseUrl({ protocol: 'http', domain: 'example.com' }), 'http://example.com');
  assert.strictEqual(baseUrl({ protocol: 'https', domain: 'https://example.com/' }), 'https://example.com');
  assert.strictEqual(baseUrl({ protocol: 'https:', domain: 'example.com' }), 'https://example.com');
  // 危险协议降级为 https，不进入 canonical
  assert.strictEqual(baseUrl({ protocol: 'javascript', domain: 'example.com' }), 'https://example.com');
  assert.strictEqual(baseUrl({ protocol: 'data', domain: 'example.com' }), 'https://example.com');
  // 路径 / 凭据 / 查询 / 片段 / 空格一律回退默认域名
  for (const domain of ['example.com/admin', 'user@example.com', 'user:pass@example.com',
    'example.com?x=1', 'example.com#frag', 'exa mple.com', 'example.com\\admin', '//example.com']) {
    assert.strictEqual(baseUrl({ protocol: 'https', domain }), 'https://lky.zhixunsys.cn', domain);
  }
  assert.strictEqual(baseUrl({}), 'https://lky.zhixunsys.cn');
  assert.strictEqual(baseUrl(), 'https://lky.zhixunsys.cn');
  assert.strictEqual(baseUrl(null), 'https://lky.zhixunsys.cn');
  // robots 的 Sitemap 地址同样受校验保护
  assert.ok(generateRobotsTxt({ protocol: 'javascript', domain: 'example.com/admin' })
    .includes('Sitemap: https://lky.zhixunsys.cn/sitemap.xml'));
});

test('SEO：sitemap 不伪造静态页 lastmod，文章/课程只用真实时间', () => {
  const sm = generateSitemapXml(settings, [
    article,
    { slug: 'undated', status: 'published' },
    { slug: 'bad-date', status: 'published', updatedAt: '不是日期' },
    { slug: 'draft-article', status: 'draft', createdAt: '2026-12-02T08:00:00.000Z' },
    { slug: 'illegal/slug', status: 'published' },
    { slug: '', status: 'published' },
    null
  ], [
    course,
    { id: 'course-hidden', published: false },
    { id: 'illegal id', published: true },
    null
  ]);
  for (const loc of ['https://example.com/', 'https://example.com/course', 'https://example.com/insights',
    'https://example.com/download', 'https://example.com/privacy',
    'https://example.com/course/course-live', 'https://example.com/insights/a1',
    'https://example.com/insights/undated', 'https://example.com/insights/bad-date']) {
    assert.ok(sm.includes(`<loc>${loc}</loc>`), loc);
  }
  for (const absent of ['draft-article', 'course-hidden', 'illegal']) {
    assert.ok(!sm.includes(absent), absent);
  }
  // 只有带真实时间的文章与课程各输出一个 lastmod；静态页与无日期/坏日期条目不输出
  assert.deepStrictEqual(sm.match(/<lastmod>[^<]+<\/lastmod>/g),
    ['<lastmod>2026-10-01</lastmod>', '<lastmod>2026-12-11</lastmod>']);
  const today = new Date().toISOString().slice(0, 10);
  assert.ok(!sm.includes(`<lastmod>${today}</lastmod>`));
});

test('无障碍：共享页眉提供键盘可达的跳过导航链接，焦点时显示', () => {
  const header = renderSiteHeader(settings, { current: 'home' });
  assert.ok(header.startsWith('<a class="skip-link" href="#main-content">跳转到主要内容</a>'));
  assert.match(BASE_CSS, /\.skip-link\s*\{[^}]*transform:\s*translateY\(-160%\)/s);
  assert.match(BASE_CSS, /\.skip-link:focus\s*\{[^}]*transform:\s*translateY\(0\)/s);
  assert.match(BASE_CSS, /#main-content\s*\{\s*scroll-margin-top:/);
  assert.match(BASE_CSS, /:focus-visible\s*\{/);
  assert.match(BASE_CSS, /prefers-reduced-motion:\s*reduce/);
});

test('无障碍：访客主要页面单一 H1、main 锚点、跳过链接与图片 alt', () => {
  const pages = {
    home: renderHomePage(settings, [article]),
    course: renderCoursePage(settings, [course]),
    courseDetail: renderCourseDetailPage(settings, course, [course]),
    insights: renderInsightsListPage(settings, [article]),
    article: renderArticleDetailPage(settings, article, [article]),
    download: renderDownloadPage(settings, null),
    privacy: renderPrivacyPage(settings)
  };
  for (const [name, html] of Object.entries(pages)) {
    assert.strictEqual((html.match(/<h1[\s>]/g) || []).length, 1, `${name} 应只有一个 H1`);
    assert.strictEqual((html.match(/<main[\s>]/g) || []).length, 1, `${name} 应只有一个 main`);
    assert.ok(html.includes('<main id="main-content"'), `${name} 缺少 main-content 锚点`);
    assert.ok(html.includes('class="skip-link" href="#main-content"'), `${name} 缺少跳过链接`);
    for (const img of html.match(/<img\b[^>]*>/g) || []) {
      assert.match(img, /\balt="/, `${name} 图片缺 alt：${img.slice(0, 120)}`);
    }
  }
});

test('无障碍：后台与 404 主内容区提供 main-content 锚点', () => {
  assert.ok(renderAdminPage(settings).includes('<main id="main-content"'));
  const notFound = renderNotFoundPage();
  assert.ok(notFound.includes('<main id="main-content"'));
  assert.strictEqual((notFound.match(/<h1[\s>]/g) || []).length, 1);
  // 源码层兜底：每个 view 的 main 都带锚点，避免新增页面漏加
  const root = path.join(__dirname, '..');
  for (const file of ['views/home.js', 'views/course.js', 'views/insights.js',
    'views/download.js', 'views/chrome.js', 'views/admin.js', 'views/design.js']) {
    const src = fs.readFileSync(path.join(root, file), 'utf8');
    for (const main of src.match(/<main\b[^>]*>/g) || []) {
      assert.ok(main.includes('id="main-content"'), `${file} 的 main 缺锚点：${main}`);
    }
  }
});
