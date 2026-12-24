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

// 全部排期文章都已上线的时间点；随排期自动后移，新增文章不用改
const ALL_LIVE = Math.max(...CONTENT_ARTICLES.map(a => Date.parse(a.createdAt)));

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
  'weixin-biaoqian-zenme-da',
  'haojiu-meilianxi-zenme-kaikou',
  'pengyouquan-zenme-fa-buxiang-guanggao',
  'kehu-wenwan-jiage-bu-huifu',
  'shequn-zenme-yunying-bubian-guanggaoqun',
  'zenme-yaoqing-bieren-tingke',
  'shitidian-zenme-zuo-siyu',
  'yong-ai-xie-neirong-bukongdong',
  'nianzhong-huifang-lao-kehu',
  'xinnian-zhufu-zenme-fa',
  'siyu-jihua-zenme-ding',
  'siyu-he-gongyu-de-qubie',
  'jia-weixin-haoyou-yanzhengyu-zenme-xie',
  'xin-jia-kehu-bu-shuohua',
  'kehu-bu-manyi-zenme-chuli',
  'lao-kehu-zhuanjieshao-zenme-zuo',
  'weixin-zidai-gongneng-guanli-kehu',
  'yong-ai-zhengli-kehu-changjian-wenti',
  'xinshou-zhibo-zhunbei-qingdan',
  'shangbanzu-zuo-siyu-shijian-anpai',
  'chuangye-xiangmu-kaopu-panduan',
  'neixiang-neng-zuo-siyu-ma'
];

test('内容矩阵：slug 齐全、字段完整、GEO 结构（结论+对比表+FAQ）', () => {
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

test('种子幂等注入：已有站点补齐已到发布时间的文章，编辑/删除不被覆盖或复活', () => {
  const now = ALL_LIVE;
  const total = EXPECTED_SLUGS.length + 1;
  // 模拟已部署站点：只有管理员自己的文章
  const mine = { id: 'mine', slug: 'my-post', title: '我的文章', category: 'x', summary: 's', content: 'c', faqs: [], status: 'published' };
  fs.writeFileSync(path.join(tmpData, 'articles.json'), JSON.stringify([mine]));
  const first = store.getArticles(now);
  assert.strictEqual(first.length, total);
  assert.ok(first.some(a => a.slug === 'my-post'));
  for (const slug of EXPECTED_SLUGS) assert.ok(first.some(a => a.slug === slug), slug);
  // 重复调用不重复注入
  assert.strictEqual(store.getArticles(now).length, total);
  // 管理员改标题后不被种子覆盖
  const edited = store.getArticles(now).map(a => a.slug === EXPECTED_SLUGS[0] ? { ...a, title: '我改的标题' } : a);
  store.saveArticles(edited);
  assert.strictEqual(store.getArticles(now).find(a => a.slug === EXPECTED_SLUGS[0]).title, '我改的标题');
  // 管理员删除种子文章后不复活
  store.saveArticles(store.getArticles(now).filter(a => a.slug !== EXPECTED_SLUGS[1]));
  assert.ok(!store.getArticles(now).some(a => a.slug === EXPECTED_SLUGS[1]));
});

test('每日排期：到点才上线、每天一篇、内链不指向未发布文章', () => {
  const at = iso => Date.parse(iso);
  const slugs = now => store.getArticles(now).map(a => a.slug);
  const statePath = path.join(tmpData, 'seed-state.json');
  const target = 'haojiu-meilianxi-zenme-kaikou'; // 2026-12-24 08:00（北京时间）发布
  for (const fresh of [true, false]) {
    fs.rmSync(statePath, { force: true });
    if (fresh) fs.rmSync(path.join(tmpData, 'articles.json'), { force: true });
    else fs.writeFileSync(path.join(tmpData, 'articles.json'), '[]');
    const before = slugs(at('2026-12-23T23:59:59.000Z'));
    assert.ok(before.includes('weixin-biaoqian-zenme-da'));
    assert.ok(!before.includes(target), '未到时间不应上线');
    assert.ok(!JSON.parse(fs.readFileSync(statePath, 'utf8')).appliedSeedSlugs.includes(target), '未上线不应记为已注入');
    const after = slugs(at('2026-12-24T00:00:00.000Z'));
    assert.deepStrictEqual(after, [...before, target], '到点只新增当天这一篇');
    // 漏了几天没有访问，下次访问一次补齐
    assert.strictEqual(slugs(at('2026-12-30T00:00:00.000Z')).length, before.length + 7);
  }
  const daily = CONTENT_ARTICLES.slice(EXPECTED_SLUGS.indexOf(target));
  daily.forEach((a, i) => {
    assert.strictEqual(at(a.createdAt), at('2026-12-24T00:00:00.000Z') + i * 86400000, `${a.slug} 应按每天一篇排期`);
    for (const m of a.content.matchAll(/\]\(\/insights\/([a-z0-9-]+)\)/g)) {
      assert.ok(!daily.slice(i).some(x => x.slug === m[1]), `${a.slug} 链接了尚未发布的文章：${m[1]}`);
    }
  });
});

test('提前放出的排期文章：自动收回、到点再上线，编辑过和删除过的不动', () => {
  const at = iso => Date.parse(iso);
  const articlesPath = path.join(tmpData, 'articles.json');
  const statePath = path.join(tmpData, 'seed-state.json');
  const [first, edited, deleted, ...rest] = CONTENT_ARTICLES.slice(EXPECTED_SLUGS.indexOf('haojiu-meilianxi-zenme-kaikou'));
  const mine = { id: 'mine', slug: 'my-post', title: '我的文章', category: 'x', summary: 's', content: 'c', faqs: [], status: 'published' };
  // 模拟旧版 store.js 一次放出全部；其中一篇后台改过，一篇后台已删除
  const released = CONTENT_ARTICLES.filter(a => a !== deleted)
    .map(a => a === edited ? { ...a, title: '站长改过', updatedAt: '2026-12-23T10:00:00.000Z' } : a);
  fs.writeFileSync(articlesPath, JSON.stringify([mine, ...released]));
  fs.writeFileSync(statePath, JSON.stringify({ appliedSeedSlugs: CONTENT_ARTICLES.map(a => a.slug), claimsAlignmentVersion: 1 }));
  const slugs = iso => store.getArticles(at(iso)).map(a => a.slug);

  const today = slugs('2026-12-23T12:00:00.000Z');
  for (const a of [first, ...rest]) assert.ok(!today.includes(a.slug), `${a.slug} 应收回`);
  assert.ok(today.includes('my-post') && today.includes('weixin-biaoqian-zenme-da'), '已到时间和站长自己的文章不动');
  assert.ok(today.includes(edited.slug), '后台编辑过的保留');
  assert.strictEqual(JSON.parse(fs.readFileSync(statePath, 'utf8')).claimsAlignmentVersion, 1, '其他状态不丢');

  assert.deepStrictEqual(slugs('2026-12-24T00:00:00.000Z'), [...today, first.slug], '到点重新上线一篇');
  const end = slugs(new Date(ALL_LIVE).toISOString());
  assert.ok(rest.every(a => end.includes(a.slug)), '最终全部上线');
  assert.ok(!end.includes(deleted.slug), '后台删除的不复活');
  assert.strictEqual(new Set(end).size, end.length, '没有重复');
  assert.strictEqual(store.getArticles(ALL_LIVE).find(a => a.slug === edited.slug).title, '站长改过');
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
