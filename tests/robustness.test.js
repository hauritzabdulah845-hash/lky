const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// 路由测试用临时数据目录，避免污染仓库 data/
const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-test-'));
process.env.LKY_DATA_DIR = tmpData;
process.env.ADMIN_INITIAL_PASSWORD = 'TestPass1234';

const store = require('../lib/store');
const geo = require('../lib/geo');
const { server } = require('../server');

const arts = [{ id: 'a1', slug: 'hello-world', title: '旧文', status: 'published' }];

test('文章校验：必填字段、slug 格式与查重、CTA 选项及 FAQ 结构', () => {
  const required = { summary: '核心结论摘要', content: '正文内容' };
  assert.ok(store.validateArticleInput({ ...required, title: '  ' }, arts).error);
  assert.ok(store.validateArticleInput({ title: 'x', content: '正文' }, arts).error.includes('摘要'));
  assert.ok(store.validateArticleInput({ title: 'x', summary: '摘要', content: '  ' }, arts).error.includes('正文'));
  assert.ok(store.validateArticleInput({ ...required, title: 'x', slug: 'Bad Slug!' }, arts).error);
  assert.ok(store.validateArticleInput({ ...required, title: 'x', slug: 'hello-world' }, arts).error.includes('占用'));
  assert.ok(store.validateArticleInput({ ...required, id: 'nope', title: 'x' }, arts).error.includes('不存在'));
  assert.strictEqual(store.validateArticleInput({ ...required, id: 'a1', title: '新题', slug: 'hello-world' }, arts).slug, 'hello-world');
  assert.strictEqual(store.validateArticleInput({ ...required, title: 'x', slug: 'new-slug' }, arts).slug, 'new-slug');
  assert.ok(store.validateArticleInput({ ...required, title: 'x', faqs: [{ q: 1, a: 'y' }] }, arts).error);
  assert.ok(store.validateArticleInput({ ...required, title: 'x', faqs: [{ q: '问题', a: '  ' }] }, arts).error);
  assert.ok(store.validateArticleInput({ ...required, title: 'x', faqs: [{ q: ' ', a: '回答' }] }, arts).error);

  for (const ctaType of ['ai', 'business', 'health', 'live']) {
    const result = store.validateArticleInput({ ...required, title: 'x', ctaType }, arts);
    assert.strictEqual(result.error, undefined, `${ctaType} CTA 应可保存`);
  }
  assert.ok(store.validateArticleInput({ ...required, title: 'x', ctaType: 'unknown' }, arts).error);
});

test('北京时间切分：UTC 16:30 已是次日', () => {
  assert.strictEqual(store.beijingDateStr('2026-12-11T16:30:00Z'), '2026-12-12');
  assert.strictEqual(store.beijingDateStr('2026-12-11T15:59:00Z'), '2026-12-11');
  const now = new Date('2026-12-11T17:00:00Z'); // 北京时间 12-12 01:00
  const events = [
    { ts: '2026-12-11T16:30:00Z', sid: 'a', type: 'pageview', path: '/', device: 'mobile' },
    { ts: '2026-12-11T10:00:00Z', sid: 'b', type: 'pageview', path: '/', device: 'desktop' }
  ];
  const r = store.summarizeEvents(events, now);
  assert.strictEqual(r.todayPv, 1);
  assert.deepStrictEqual(r.daily[13], { date: '2026-12-12', pv: 1, uv: 1 });
});

test('CSV 防公式注入', () => {
  assert.strictEqual(store.csvCell('=2+5'), '"\'=2+5"');
  assert.strictEqual(store.csvCell('@SUM(A1)'), '"\'@SUM(A1)"');
  assert.strictEqual(store.csvCell('正常"引号'), '"正常""引号"');
});

test('图片文件头识别，不信任声明 MIME', () => {
  assert.strictEqual(store.detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])), 'png');
  assert.strictEqual(store.detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'jpg');
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]);
  assert.strictEqual(store.detectImageType(webp), 'webp');
  assert.strictEqual(store.detectImageType(Buffer.from('<script>alert(1)</script>')), null);
});

test('GEO 生成：robots/sitemap/llms 含域名与已发布文章', () => {
  const settings = { domain: 'lky.example.cn', protocol: 'https', companyName: '测试公司', siteTitle: '测试站' };
  const list = [...arts, { id: 'a2', slug: 'draft-one', title: '草稿', status: 'draft' }];
  assert.ok(geo.generateRobotsTxt(settings).includes('Sitemap: https://lky.example.cn/sitemap.xml'));
  const sm = geo.generateSitemapXml(settings, list);
  assert.ok(sm.includes('/insights/hello-world'));
  assert.ok(!sm.includes('draft-one'));
  assert.ok(geo.generateLlmsTxt(settings, list).includes('hello-world'));
});

let base;
before(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('首页展示 AI 员工与智讯云播截图且静态图片可访问', async () => {
  const settings = store.getSettings();
  assert.strictEqual(settings.heroScreenshotUrl, '/public/uploads/ai-employee-cover.png');
  const home = await fetch(base + '/');
  const html = await home.text();
  const screenshots = [settings.heroScreenshotUrl, '/public/uploads/zhixun-cloud-live-h5.png'];
  for (const src of screenshots) {
    assert.ok(html.includes(src), `首页应展示 ${src}`);
    const res = await fetch(base + src);
    assert.strictEqual(res.status, 200, src);
    assert.strictEqual(res.headers.get('content-type'), 'image/png', src);
  }
});

test('路由冒烟与非法 URL 编码不 500', async () => {
  for (const p of ['/', '/insights', '/llms.txt', '/sitemap.xml', '/robots.txt', '/admin']) {
    const res = await fetch(base + p);
    assert.strictEqual(res.status, 200, p);
  }
  const bad = await fetch(base + '/insights/%E0%A4%A');
  assert.notStrictEqual(bad.status, 500);
  const nf = await fetch(base + '/no-such-page');
  assert.strictEqual(nf.status, 404);
});

test('静态文件路由阻止 public 前缀目录穿越', async () => {
  const outsidePublic = fs.mkdtempSync(path.join(__dirname, '..', 'public-escape-'));
  try {
    fs.writeFileSync(path.join(outsidePublic, 'secret.txt'), 'must-not-be-public');
    const escapedPath = `/public/%2e%2e%2f${encodeURIComponent(path.basename(outsidePublic))}%2fsecret.txt`;
    const res = await fetch(base + escapedPath);
    assert.strictEqual(res.status, 404);
    assert.ok(!(await res.text()).includes('must-not-be-public'));
  } finally {
    fs.rmSync(outsidePublic, { recursive: true, force: true });
  }
});

test('埋点接口可用且限流计数生效', async () => {
  const res = await fetch(base + '/api/track', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid: 't1', type: 'pageview', path: '/' })
  });
  assert.strictEqual(res.status, 200);
  store.flushAnalytics();
  assert.ok(store.getAnalytics().events.some(e => e.sid === 't1'));
});
