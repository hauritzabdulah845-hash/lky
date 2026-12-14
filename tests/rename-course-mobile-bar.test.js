const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home.js');
const { renderCoursePage } = require('../views/course.js');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'智讯网络科技｜链客云私域增长系统', domain:'example.com', protocol:'https', wechatId:'LKYSYS001', wechatName:'链客云光哥', qrUrl:'/public/uploads/wechat-qr.jpg', founderPhotoUrl:'/public/founder.svg', heroScreenshotUrl:'/public/shots/script-rewrite.svg', cloudLiveShotUrl:'/public/shots/live-control.svg', productName:'链客云产品体验', productIntro:'i', productAudience:'a', productExperienceRules:'r', productToolRelation:'t' };

test('前台文案为新人课程，移动底栏双按钮平齐', () => {
  const home = renderHomePage(settings, []);
  assert.ok(home.includes('>新人课程<'), '导航文案新人课程');
  assert.ok(!home.includes('>音频课程<'), '导航不再显示音频课程');
  const bar = home.match(/<div class="mobile-bar"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(bar, '存在移动底栏');
  assert.ok(bar[1].includes('href="/course"') && bar[1].includes('>新人课程</a>'), '底栏左新人课程跳 /course');
  assert.ok(bar[1].includes("openQrModal('免费学习')") && bar[1].includes('>添加老师微信</button>'), '底栏右添加老师微信开弹窗');
  assert.ok(bar[1].indexOf('新人课程') < bar[1].indexOf('添加老师微信'), '新人课程在左');
  assert.ok(home.includes('.mobile-bar .btn { flex: 1 1 0;'), '双按钮等宽');
  assert.ok(home.includes('min-height: 48px'), '双按钮等高触控面积');
  assert.ok(home.includes('env(safe-area-inset-bottom)'), '安全区适配');
  assert.ok(bar[0].includes('aria-hidden="true"') && bar[0].includes('inert'), '首屏默认隐藏且不可聚焦');
  assert.ok(home.includes('mobileActionBar'), '滚动后按首屏主按钮位置显示');
  assert.ok(home.includes('.mobile-bar.is-visible'), '仅在滚出首屏后显示');
});

test('课程列表页标题为新人课程', () => {
  const html = renderCoursePage(settings, []);
  assert.ok(html.includes('链客云新人课程'));
  assert.ok(!html.includes('链客云音频课程'));
});
