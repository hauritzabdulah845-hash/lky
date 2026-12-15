const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '链客云光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  founderName: '链客云光哥', founderBio: '简介', customAnalyticsScript: ''
};
const articles = ['39-boxes-lesson-private-domain', 'private-domain-1-0-2-0', 'four-dimensions-good-business']
  .map(slug => ({ slug, title: '标题 ' + slug, category: '私域增长', status: 'published' }));

test('首页首屏有真实证据：创始人照片、新人课程入口、知识库入口，不编造数字背书', () => {
  const h = renderHomePage(settings, articles);
  const hero = h.slice(h.indexOf('hero-clean'), h.indexOf('id="method"'));
  assert.ok(hero.includes('hero-evidence'));
  assert.ok(hero.includes('/public/founder.svg') && hero.includes('链客云光哥'));
  assert.ok(hero.includes('href="/course"') && hero.includes('新人课程'));
  assert.ok(hero.includes('href="/insights"'));
  for (const fake of ['学员', '收入', '月入', '年入', '好评率', '成功率']) assert.ok(!hero.includes(fake), fake);
});

test('首页文案调和：保留卖爆主张，后文讲边界而非否定式口号打脸', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('把产品卖爆的方法'));
  assert.ok(!h.includes('不靠夸张承诺'));
  assert.ok(h.includes('把边界也讲在前面'));
  assert.ok(h.includes('不是结果承诺'));
  assert.ok(h.includes('text-wrap:pretty'), '副文案断行优化，避免孤行');
});

test('首页卡片留白收紧：内容驱动高度、FAQ 双列、知识卡浅色封面、创始人图居中展示', () => {
  const h = renderHomePage(settings, articles);
  assert.ok(h.includes('.method-card { min-height:0;'));
  assert.ok(h.includes('.journey-step { min-height:0;'));
  assert.ok(h.includes('.faq-list { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start;'));
  assert.ok(h.includes('.insight-card .article-cover-text { background:linear-gradient(135deg,#EAF2FF'));
  assert.equal((h.match(/article-cover/g) || []).length >= 3, true);
  assert.ok(h.includes('.founder-photo { width:240px; }'));
  assert.ok(h.includes('object-position:center top'));
  // 核心转化路径保留
  for (const k of ['添加老师微信', '老师一对一沟通', '自愿邀请进入享脉学习群']) assert.ok(h.includes(k), k);
});

test('下载页截图：统一手机框取景避开模糊背景，图外大字标注', () => {
  const d = renderDownloadPage(settings, null);
  for (const crop of ['shot-crop-top', 'shot-crop-bottom', 'shot-crop-sheet']) assert.ok(d.includes(crop), crop);
  assert.ok(d.includes('shot-points'));
  for (const k of ['贴直播间链接接弹幕', '录制或上传 10–15 秒人声', '粘贴直播间链接或分享口令']) assert.ok(d.includes(k), k);
  assert.ok(d.includes('不用放大看小字'));
});

test('下载页 CTA 层级：试用开通路径前置且为主按钮，下载为次按钮', () => {
  const d = renderDownloadPage(settings, null);
  const pathAt = d.indexOf('开通路径');
  const trialAt = d.indexOf('btn btn-primary btn-lg" data-track="trial_click" data-track-label="下载页首屏添加老师微信"');
  const dlAt = d.indexOf('btn btn-ghost btn-lg" data-track="download_click" data-track-label="下载安卓版"');
  assert.ok(pathAt > -1 && trialAt > pathAt && dlAt > trialAt);
  assert.ok(d.includes('备注「免费试用」→ 光哥开通 14 天试用账号'));
});

test('下载页三端卡密度平衡与二维码样式统一', () => {
  const d = renderDownloadPage(settings, null);
  assert.equal((d.match(/class="dl-points"/g) || []).length, 3);
  assert.ok(d.includes('.dl-card .btn { margin-top:auto;'));
  assert.equal((d.match(/class="qr-frame"/g) || []).length, 2, '下载码与微信码同框同尺寸');
  assert.ok(d.includes('手机扫码下载') && d.includes('扫码加光哥微信'));
  assert.ok(!d.includes('dl-qr'), '旧二维码样式移除');
});

test('首页优先展示有音频的已发布新人课程，不暴露草稿与其他系列',()=>{
  const course={series:'新人课程',id:'one',audioUrl:'/media/lesson.mp3',title:'课程一',published:true};
  const html=renderHomePage(settings,articles,[{...course,published:false,title:'未发布测试'}, {...course,series:'进阶',title:'进阶测试'},course]);
  assert.ok(html.includes('免费听新人第一课') && html.includes('id="lessonAudio"'));
  assert.ok(html.indexOf('id="newLessons"') < html.indexOf('id="method"'));
  assert.ok(!html.includes('未发布测试') && !html.includes('进阶测试'));
  assert.ok(!renderHomePage(settings,articles,[{...course,audioUrl:''}]).includes('id="lessonAudio"'));
});
