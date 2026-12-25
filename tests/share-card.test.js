const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { shareImageUrl, ogImageMeta, SHARE_IMAGE_PATH } = require('../lib/geo');
const { renderHomePage } = require('../views/home');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderPrivacyPage } = require('../views/chrome');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'lky.zhixunsys.cn', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/q.jpg'
};
const OG_IMAGE = '<meta property="og:image" content="https://lky.zhixunsys.cn/public/share-cover.jpg" />';

test('转发封面是站点内 JPG 文件，微信可抓取', () => {
  const file = path.join(__dirname, '..', 'public', 'share-cover.jpg');
  const buf = fs.readFileSync(file);
  assert.ok(buf.length > 10000, '封面图不应是空文件');
  assert.strictEqual(buf[0], 0xff);
  assert.strictEqual(buf[1], 0xd8, '应为 JPEG');
  assert.strictEqual(SHARE_IMAGE_PATH, '/public/share-cover.jpg');
  assert.strictEqual(shareImageUrl(settings), 'https://lky.zhixunsys.cn/public/share-cover.jpg');
  assert.ok(ogImageMeta(settings).includes(OG_IMAGE));
});

test('首页/知识库/隐私页都带 og:image，团队 ?ref= 链接共用首页卡片', () => {
  assert.ok(renderHomePage(settings, []).includes(OG_IMAGE), '首页缺 og:image');
  assert.ok(renderInsightsListPage(settings, []).includes(OG_IMAGE), '知识库缺 og:image');
  assert.ok(renderPrivacyPage(settings).includes(OG_IMAGE), '隐私页缺 og:image');
});

test('文章无 JPG/PNG 封面时 og:image 兜底站点转发封面', () => {
  const article = {
    slug: 'share-card-test', title: '测试文', summary: '摘要', category: '方法论',
    status: 'published', content: '## 标题\n正文', coverUrl: '/public/founder-livingroom.webp',
    createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z'
  };
  const html = renderArticleDetailPage(settings, article, [article]);
  assert.ok(html.includes(OG_IMAGE), 'webp 封面应兜底转发封面');
  assert.ok(!html.includes('og:image" content="https://lky.zhixunsys.cn/public/founder-livingroom.webp"'));
});
