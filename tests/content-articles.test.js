const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 种子注入测试用临时数据目录，避免污染仓库 data/
const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-content-'));
process.env.LKY_DATA_DIR = tmpData;
process.env.ADMIN_INITIAL_PASSWORD = 'Test-Pass-1234';

const store = require('../lib/store');
const geo = require('../lib/geo');
const { renderMarkdown } = require('../lib/markdown');
const { CONTENT_ARTICLES } = require('../lib/content-articles');

const EXPECTED_SLUGS = [
  'founder-story-ai-private-domain',
  '39-boxes-lesson-private-domain',
  'private-domain-1-0-2-0',
  'four-dimensions-good-business',
  'trust-first-sampling-logic',
  'value-marketing-talent-system',
  'product-usage-faq',
  'siyu-zenme-zuo-cong-ling-kaishi',
  'weixin-haoyou-jihuo-cunliang',
  'weixin-biaoqian-zenme-da'
];

test('内容矩阵：10 篇 slug 齐全、字段完整、GEO 结构（结论+对比表+FAQ）', () => {
  assert.deepStrictEqual(CONTENT_ARTICLES.map(a => a.slug), EXPECTED_SLUGS);
  for (const a of CONTENT_ARTICLES) {
    assert.ok(a.title && a.category && a.summary.length >= 60, a.slug);
    assert.ok(a.content.includes('核心结论'), `${a.slug} 应有核心结论`);
    assert.ok(a.content.includes('| :---'), `${a.slug} 应有对比表`);
    assert.ok(Array.isArray(a.faqs) && a.faqs.length >= 2, `${a.slug} FAQ`);
    assert.strictEqual(a.status, 'published', a.slug);
    // 服务端校验口径下也能保存（slug/标题/摘要/FAQ 合法）
    assert.strictEqual(store.validateArticleInput({ ...a, id: undefined }, []).error, undefined, a.slug);
  }
});

test('内容口径：统一链客云品牌，不写敏感数据与旧品牌名', () => {
  const all = JSON.stringify(CONTENT_ARTICLES);
  assert.ok(all.includes('智讯网络科技') && all.includes('链客云'));
  for (const banned of ['鼎赢', '联盟私域', '小麦', '聚源康', '高康泰', '高血压', '85%', '420元', '500万', '9800', '躺赚', '保证赚钱']) {
    assert.ok(!all.includes(banned), `不应出现：${banned}`);
  }
});

test('文章内链：站内链接渲染且目标 slug 存在', () => {
  const html = renderMarkdown('见[方法论](/insights/private-domain-1-0-2-0)与[外链](https://example.com)');
  assert.ok(html.includes('<a href="/insights/private-domain-1-0-2-0">方法论</a>'));
  assert.ok(html.includes('target="_blank"'));
  const known = new Set([...EXPECTED_SLUGS,
    'ai-zhubo-low-barrier-live-guide', 'ai-employees-geo-public-traffic', 'liankeyun-private-domain-growth-system']);
  for (const a of CONTENT_ARTICLES) {
    for (const m of a.content.matchAll(/\]\(\/insights\/([a-z0-9-]+)\)/g)) {
      assert.ok(known.has(m[1]), `${a.slug} 内链目标不存在：${m[1]}`);
    }
  }
});

test('种子幂等注入：已有站点补齐 10 篇，编辑/删除不被覆盖或复活', () => {
  // 模拟已部署站点：只有管理员自己的文章
  const mine = { id: 'mine', slug: 'my-post', title: '我的文章', category: 'x', summary: 's', content: 'c', faqs: [], status: 'published' };
  fs.writeFileSync(path.join(tmpData, 'articles.json'), JSON.stringify([mine]));
  const first = store.getArticles();
  assert.strictEqual(first.length, 11);
  assert.ok(first.some(a => a.slug === 'my-post'));
  for (const slug of EXPECTED_SLUGS) assert.ok(first.some(a => a.slug === slug), slug);
  // 重复调用不重复注入
  assert.strictEqual(store.getArticles().length, 11);
  // 管理员改标题后不被种子覆盖
  const edited = store.getArticles().map(a => a.slug === EXPECTED_SLUGS[0] ? { ...a, title: '我改的标题' } : a);
  store.saveArticles(edited);
  assert.strictEqual(store.getArticles().find(a => a.slug === EXPECTED_SLUGS[0]).title, '我改的标题');
  // 管理员删除种子文章后不复活
  store.saveArticles(store.getArticles().filter(a => a.slug !== EXPECTED_SLUGS[1]));
  assert.ok(!store.getArticles().some(a => a.slug === EXPECTED_SLUGS[1]));
});

test('GEO 同步：llms.txt 与 sitemap 含新文章', () => {
  const settings = { domain: 'lky.example.cn', protocol: 'https', companyName: '智讯网络科技有限公司', siteTitle: '链客云', founderName: '链客云光哥', wechatId: 'LKYSYS001', wechatName: '链客云光哥', communityApp: '社群', afternoonClass: 'a', eveningClass: 'b' };
  const llms = geo.generateLlmsTxt(settings, CONTENT_ARTICLES);
  const sm = geo.generateSitemapXml(settings, CONTENT_ARTICLES);
  for (const slug of EXPECTED_SLUGS) {
    assert.ok(llms.includes(`/insights/${slug}`), `llms 缺 ${slug}`);
    assert.ok(sm.includes(`/insights/${slug}`), `sitemap 缺 ${slug}`);
  }
});
