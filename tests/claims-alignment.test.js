const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const geo = require('../lib/geo');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'lky.zhixunsys.cn', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  communityApp: '享脉企业版', afternoonClass: '每日 14:00', eveningClass: '每日 19:30',
  founderName: '链客云光哥', founderBio: '创始人简介', qrUrl: '/q.jpg'
};
const { CONTENT_ARTICLES } = require('../lib/content-articles');
const articles = [...JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'articles.json'), 'utf8')), ...CONTENT_ARTICLES];
const BANNED = [
  '防封', '毫秒级', '虚拟声卡', '多房间矩阵', '全面适配', '三平台适配', '聚合发布', '地图获客',
  '内容工厂', '混剪工坊', '数字人工坊', '爆款复刻', '私域自动接待', 'AI员工矩阵', '无人值守',
  '弹幕已自动回复', '自动弹出引导', '无缝导入', '7×24小时基础应答', '自动识别高意向',
  '拒绝违规限流', '彻底打通', '行为追踪', '半无人', '数字人模式', 'AI智脑', '精准新客',
  '搜索占位', '全域引流', 'AI 员工', 'AI员工'
];

test('PR2 公开文案无绝对化能力说法（首页/下载/知识库/文章/GEO）', () => {
  const pages = [
    renderHomePage(settings, articles),
    renderDownloadPage(settings, { ok: true, versionName: '9.9.9', versionCode: 999, apkUrl: 'https://live.bfjzs.com/download/a.apk', officialUrl: 'https://live.bfjzs.com/download' }),
    renderInsightsListPage(settings, articles),
    ...articles.map(a => renderArticleDetailPage(settings, a, articles)),
    geo.generateLlmsTxt(settings, articles),
    geo.buildHomeJsonLd(settings, articles),
    JSON.stringify(articles)
  ];
  for (const page of pages) {
    for (const banned of BANNED) assert.ok(!page.includes(banned), `不应出现：${banned}`);
  }
});

test('PR2 谨慎口径齐全：平台接入方式、本地规则改写、人工审核', () => {
  const home = renderHomePage(settings, articles);
  const download = renderDownloadPage(settings, null);
  const llms = geo.generateLlmsTxt(settings, articles);
  for (const text of [download, llms]) {
    assert.ok(text.includes('抖音填直播链接'), '抖音接入方式');
    assert.ok(text.includes('B站贴'), 'B站接入方式');
    assert.ok(text.includes('快手') && text.includes('电脑伴侣'), '快手接入方式');
    assert.ok(text.includes('本地规则'), '本地规则改写');
  }
  assert.ok(download.includes('不承诺所有平台都自动接通'));
  assert.ok(download.includes('不把本地规则冒充云端语义改写'));
  assert.ok(home.includes('AI 辅助分析与内容'));
  assert.ok(home.includes('事实核验、沟通判断和服务责任仍由人承担'));
  assert.ok(llms.includes('事实、表达和发布由负责人核对'));
});

test('PR2 图文一致：话术改写截图不再标成 AI 员工界面', () => {
  const admin = fs.readFileSync(path.join(__dirname, '..', 'views', 'admin.js'), 'utf8');
  assert.ok(admin.includes('智讯云播话术改写界面图 URL'));
  assert.ok(!admin.includes('AI 员工界面图'));
  const home = renderHomePage(settings, articles);
  assert.ok(home.includes('智讯云播话术改写界面'), '首页用准确的工具界面名称支撑方法');
  assert.ok(!home.includes('AI 员工界面'), '工具截图不得冒称 AI 员工界面');
  const visible = home.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
  assert.ok(!visible.includes('四籽油') && !visible.includes('极睡'), '首页可见内容不展示具体产品');
});

test('PR2 旧站文章定向迁移：种子过头口径修正，后台新文章与种子其他编辑保留', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-claims-'));
  const oldSeed = {
    id: 'art-1', slug: 'ai-zhubo-low-barrier-live-guide', title: '普通人没做过直播，如何用「智讯云播」AI助播系统低门槛安全开播？',
    category: '智讯云播 · AI助播', summary: '系统支持视频号、抖音、小红书三平台适配，通过实时弹幕关键词自动回复、防封合规提词器与AI语音搭档控场，大幅降低开播门槛并实现公域流量向链客云私域的顺滑承接。',
    content: '管理员补充的一句话。\n\n全面适配视频号、抖音和小红书等国内主流公域内容平台，支持虚拟声卡接入与多房间矩阵大盘管理。',
    faqs: [{ q: '支持哪些平台？', a: '全面适配视频号、抖音和小红书等国内主流公域内容平台，支持虚拟声卡接入与多房间矩阵大盘管理。' }],
    status: 'published', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-11T00:00:00.000Z'
  };
  const custom = {
    id: 'custom-1', slug: 'my-own-article', title: '管理员自己的文章', category: '随笔',
    summary: '保留原文', content: '这里写防封两个字是管理员自己的表达，迁移不应改动。',
    faqs: [], status: 'published', createdAt: '2026-12-10T00:00:00.000Z', updatedAt: '2026-12-10T00:00:00.000Z'
  };
  fs.writeFileSync(path.join(dir, 'articles.json'), JSON.stringify([oldSeed, custom]));
  fs.writeFileSync(path.join(dir, 'seed-state.json'), JSON.stringify({ appliedSeedSlugs: [] }));
  const script = `const store=require(${JSON.stringify(path.join(__dirname, '..', 'lib', 'store'))}); console.log(JSON.stringify(store.getArticles()));`;
  const out = execFileSync(process.execPath, ['-e', script], {
    env: { ...process.env, LKY_DATA_DIR: dir }, encoding: 'utf8'
  });
  const migrated = JSON.parse(out.trim().split('\n').pop());
  const seed = migrated.find(a => a.slug === oldSeed.slug);
  const mine = migrated.find(a => a.slug === custom.slug);
  assert.ok(seed.title.includes('低门槛准备开播'));
  assert.ok(seed.summary.includes('抖音填直播链接'));
  assert.ok(seed.content.includes('管理员补充的一句话。'), '保留种子文章的其他编辑');
  for (const banned of ['防封', '虚拟声卡', '多房间矩阵', '全面适配']) {
    assert.ok(!JSON.stringify(seed).includes(banned), banned);
  }
  assert.strictEqual(mine.content, custom.content, '后台新文章不触碰');
  const state = JSON.parse(fs.readFileSync(path.join(dir, 'seed-state.json'), 'utf8'));
  assert.strictEqual(state.claimsAlignmentVersion, 1);
  const persisted = JSON.parse(fs.readFileSync(path.join(dir, 'articles.json'), 'utf8'));
  assert.ok(JSON.stringify(persisted.find(a => a.slug === oldSeed.slug)).includes('抖音填直播链接'), '迁移落盘');
});
