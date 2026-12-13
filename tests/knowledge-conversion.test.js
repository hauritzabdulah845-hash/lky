const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { ARTICLE_CATEGORIES, canonicalCategory, getArticleCover, renderArticleCover } = require('../lib/article-meta');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');
const { renderAdminPage } = require('../views/admin');
const { renderPrivacyPage } = require('../views/chrome');
const geo = require('../lib/geo');
const store = require('../lib/store');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg', founderPhotoUrl: '/public/founder.svg',
  heroScreenshotUrl: '/public/shots/script-rewrite.svg', cloudLiveShotUrl: '/public/shots/live-control.svg',
  productName: '链客云产品体验', productIntro: 'i', productAudience: 'a', productExperienceRules: 'r', productToolRelation: 't'
};
const article = (slug, category, extra = {}) => ({
  id: slug, slug, title: '标题 ' + slug, category, summary: '摘要'.repeat(30),
  content: '## 小节\n正文', faqs: [], status: 'published', ctaType: 'ai',
  createdAt: '2026-12-11', updatedAt: '2026-12-12', ...extra
});

test('分类收敛为四类，旧种子分类映射正确', () => {
  assert.deepEqual(ARTICLE_CATEGORIES, ['创始人与方法论', '私域增长', '工具实操', '产品使用']);
  assert.equal(canonicalCategory(article('ai-zhubo-low-barrier-live-guide', '智讯云播 · AI助播')), '工具实操');
  assert.equal(canonicalCategory(article('founder-story-ai-private-domain', '品牌故事 · 创始人专栏')), '创始人与方法论');
  assert.equal(canonicalCategory(article('product-usage-faq', '产品使用 · 常见问题')), '产品使用');
  assert.equal(canonicalCategory(article('custom', '我的专栏')), '我的专栏');
});

test('知识库筛选带数量、桌面多列、卡片有封面与点击埋点', () => {
  const articles = [
    article('ai-zhubo-low-barrier-live-guide', '工具实操'),
    article('founder-story-ai-private-domain', '创始人与方法论'),
    article('product-usage-faq', '产品使用'),
    article('private-domain-1-0-2-0', '私域增长')
  ];
  const html = renderInsightsListPage(settings, articles);
  for (const c of ARTICLE_CATEGORIES) assert.ok(html.includes(`${c}（1）`), c);
  assert.ok(html.includes('全部（4）'));
  assert.ok(html.includes('grid-template-columns:repeat(3,minmax(0,1fr))'));
  assert.ok(html.includes('@media (max-width:640px){.article-grid{grid-template-columns:minmax(0,1fr)}}'));
  assert.ok(html.includes('/public/shots/live-control.svg'));
  assert.ok(html.includes('/public/founder.svg'));
  assert.ok(html.includes('article-cover-text'));
  assert.ok(html.includes('data-track="article_click"'));
  assert.ok(html.includes('utm_source') && html.includes('zhixun_source_v1'));
});

test('封面映射不误导，后台自定义封面可覆盖且校验地址', () => {
  const geoCover = getArticleCover(article('ai-employees-geo-public-traffic', '工具实操'), settings);
  assert.equal(geoCover.kind, 'text');
  assert.ok(geoCover.title.includes('让 AI 先读懂'));
  assert.ok(!renderArticleCover(article('ai-employees-geo-public-traffic', '工具实操'), settings).includes('script-rewrite.svg'));
  assert.notEqual(
    getArticleCover(article('founder-story-ai-private-domain', '创始人与方法论'), settings).position,
    getArticleCover(article('value-marketing-talent-system', '创始人与方法论'), settings).position
  );
  const textCover = renderArticleCover(article('private-domain-1-0-2-0', '私域增长'), settings);
  for (const k of ['cover-topline', 'cover-brand', 'cover-footline', 'cover-mark', '普通人的私域经营路径']) assert.ok(textCover.includes(k), k);
  assert.equal(getArticleCover(article('product-usage-faq', '产品使用'), settings).kind, 'text');
  const custom = article('custom', '私域增长', { coverUrl: 'https://example.com/cover.jpg', coverAlt: '自定义封面' });
  assert.deepEqual(getArticleCover(custom, settings), { kind: 'image', src: 'https://example.com/cover.jpg', alt: '自定义封面' });
  assert.ok(renderArticleCover(custom, settings).includes('loading="lazy"'));
  const bad = store.validateArticleInput({ title: 't', summary: 's', content: 'c', category: '私域增长', coverUrl: 'javascript:alert(1)' }, []);
  assert.ok(bad.error.includes('封面图地址'));
  const ok = store.validateArticleInput({ title: 't', summary: 's', content: 'c', category: '产品使用 · 常见问题', coverUrl: '/public/founder.svg', coverAlt: '光哥' }, []);
  assert.equal(ok.category, '产品使用');
  assert.equal(ok.coverUrl, '/public/founder.svg');
});

test('首页、下载页、文章页关键转化事件齐全', () => {
  const articles = [article('39-boxes-lesson-private-domain', '创始人与方法论')];
  const home = renderHomePage(settings, articles);
  assert.ok(home.includes("track('cta_click', topic)"));
  assert.ok(home.includes('data-track-label="Hero添加老师微信"'));
  assert.ok(home.includes('data-track="article_click"'));
  assert.ok(home.includes('article-cover'));
  const download = renderDownloadPage(settings, { ok: true, versionName: '1.0.0', apkUrl: 'https://live.bfjzs.com/download/a.apk', officialUrl: 'https://live.bfjzs.com/download' });
  assert.ok((download.match(/data-track="download_click"/g) || []).length >= 3);
  assert.ok(download.includes('data-track="trial_click"'));
  assert.ok(download.includes("lkyTrack('copy_wechat'"));
  assert.ok(download.includes("lkyPageview('智讯云播下载页')"));
  const detail = renderArticleDetailPage(settings, articles[0], articles);
  assert.ok(detail.includes('data-track="article_cta"'));
  assert.ok(detail.includes("lkyTrack('copy_wechat'"));
});

test('统计汇总包含漏斗、来源与转化率', () => {
  const now = new Date('2026-12-12T04:00:00Z');
  const events = [
    { ts: '2026-12-12T01:00:00Z', sid: 'a', type: 'pageview', path: '/', source: 'wechat', medium: 'post', campaign: 'launch', device: 'mobile' },
    { ts: '2026-12-12T01:01:00Z', sid: 'b', type: 'pageview', path: '/download', source: 'wechat', medium: 'post', campaign: 'launch', device: 'desktop' },
    { ts: '2026-12-12T01:02:00Z', sid: 'a', type: 'cta_click', path: '/', label: '免费学习', source: 'wechat', medium: 'post', campaign: 'launch' },
    { ts: '2026-12-12T01:03:00Z', sid: 'a', type: 'copy_wechat', path: '/', label: '复制', source: 'wechat', medium: 'post', campaign: 'launch' },
    { ts: '2026-12-12T01:04:00Z', sid: 'b', type: 'download_click', path: '/download', label: '下载安卓版', source: 'wechat', medium: 'post', campaign: 'launch' }
  ];
  const summary = store.summarizeEvents(events, now);
  assert.equal(summary.eventCounts.download_click, 1);
  assert.equal(summary.funnel.find(f => f.type === 'cta_click').conversionRate, 50);
  assert.equal(summary.funnel.find(f => f.type === 'copy_wechat').sessions, 1);
  assert.ok(summary.topRefs.some(([name]) => name === 'wechat / post / launch'));
});

test('后台有四分类、封面字段和漏斗表；隐私页同步来源统计', () => {
  const admin = renderAdminPage(settings);
  for (const c of ARTICLE_CATEGORIES) assert.ok(admin.includes(`<option value="${c}">`), c);
  assert.ok(admin.includes('id="artCoverUrl"') && admin.includes('id="artCoverAlt"'));
  assert.ok(admin.includes('id="funnelTable"') && admin.includes('转化漏斗'));
  const privacy = renderPrivacyPage(settings);
  const privacyBody = privacy.match(/<article class="card privacy-card">([\s\S]*?)<\/article>/)[1];
  assert.ok(privacy.includes('生效日期：2026-12-12') && privacy.includes('最近更新：2026-12-12'));
  assert.ok(privacyBody.includes('从哪个推广链接或渠道进来'));
  for (const gone of ['zhixun_sid_v1', 'zhixun_source_v1', 'zx_admin_token', 'localStorage', 'utm_source']) assert.ok(!privacyBody.includes(gone), gone);
  assert.ok(privacy.includes('下载安卓版') && privacy.includes('不通过这些统计收集姓名、手机号'));
});

test('GEO 按四分类分组，文章 JSON-LD 带分类与真实封面', () => {
  const articles = [
    article('ai-zhubo-low-barrier-live-guide', '智讯云播 · AI助播'),
    article('product-usage-faq', '产品使用 · 常见问题')
  ];
  const llms = geo.generateLlmsTxt(settings, articles);
  assert.ok(llms.includes('### 工具实操') && llms.includes('### 产品使用'));
  const jsonLd = geo.buildArticleJsonLd(settings, articles[0]);
  assert.ok(jsonLd.includes('"articleSection":"工具实操"'));
  assert.ok(jsonLd.includes('https://example.com/public/shots/live-control.svg'));
});

test('旧站分类迁移只改已知种子旧分类，不覆盖管理员分类和新文章', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-category-'));
  const oldEnv = process.env.LKY_DATA_DIR;
  process.env.LKY_DATA_DIR = dir;
  delete require.cache[require.resolve('../lib/store')];
  try {
    const seed = [
      article('ai-zhubo-low-barrier-live-guide', '智讯云播 · AI助播'),
      article('founder-story-ai-private-domain', '管理员改的分类'),
      article('my-new-post', '随笔')
    ];
    fs.writeFileSync(path.join(dir, 'articles.json'), JSON.stringify(seed));
    fs.writeFileSync(path.join(dir, 'seed-state.json'), JSON.stringify({
      appliedSeedSlugs: ['founder-story-ai-private-domain', '39-boxes-lesson-private-domain', 'private-domain-1-0-2-0', 'four-dimensions-good-business', 'trust-first-sampling-logic', 'value-marketing-talent-system', 'product-usage-faq'],
      claimsAlignmentVersion: 1
    }));
    const freshStore = require('../lib/store');
    const migrated = freshStore.getArticles();
    assert.equal(migrated.find(a => a.slug === 'ai-zhubo-low-barrier-live-guide').category, '工具实操');
    assert.equal(migrated.find(a => a.slug === 'founder-story-ai-private-domain').category, '管理员改的分类');
    assert.equal(migrated.find(a => a.slug === 'my-new-post').category, '随笔');
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'articles.json'), 'utf8'));
    assert.equal(saved.find(a => a.slug === 'ai-zhubo-low-barrier-live-guide').category, '工具实操');
  } finally {
    if (oldEnv === undefined) delete process.env.LKY_DATA_DIR;
    else process.env.LKY_DATA_DIR = oldEnv;
    delete require.cache[require.resolve('../lib/store')];
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
