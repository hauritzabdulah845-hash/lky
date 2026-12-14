const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');
const { BASE_CSS } = require('../views/design');

const settings = {
  companyName: '智讯网络科技有限公司',
  siteTitle: '链客云',
  domain: 'example.com',
  protocol: 'https',
  wechatId: 'WX1',
  wechatName: '链客云光哥',
  qrUrl: '/q.jpg',
  communityApp: '享脉',
  founderName: '链客云光哥',
  founderBio: '简介',
  customAnalyticsScript: ''
};

test('UI review: 320 导航不再让主按钮挤压品牌', () => {
  assert.ok(BASE_CSS.includes('@media (max-width:380px){'));
  assert.ok(BASE_CSS.includes('.nav-actions > .btn { display:none !important; }'));
  assert.match(BASE_CSS, /\.brand \{[^}]*min-height: 44px/s);
});

test('UI review: 首页首屏填满视口，移动底栏默认隐藏', () => {
  const html = renderHomePage(settings, []);
  assert.ok(html.includes('min-height:calc(100svh - 65px)'));
  assert.ok(html.includes('min-height:calc(100svh - 88px)'));
  assert.ok(html.includes('min-height:calc(100svh - 84px)'));
  assert.ok(html.includes('<div class="mobile-bar" aria-hidden="true" inert>'));
  assert.ok(html.includes('heroAction.getBoundingClientRect().bottom < 0'));
});

test('UI review: 文字卡片使用开放的列表节奏并补充真实界面', () => {
  const html = renderHomePage(settings, []);
  assert.ok(html.includes('class="method-layout"'));
  assert.ok(html.includes('class="learning-layout"'));
  assert.ok(html.includes('script-rewrite.svg'));
  assert.ok(html.includes('live-control.svg'));
  assert.ok(html.includes('.journey-step:last-child { border-right:0; }'));
  assert.ok(html.includes('.journey-grid { grid-template-columns:minmax(0,1fr); }'));
});

test('UI review: 小字对比度、点击区和手机按钮尺寸', () => {
  const html = renderHomePage(settings, []);
  assert.ok(html.includes('.evidence-text small { color:#52637B; }'));
  assert.ok(html.includes('.visual-node>b { color:#475569; }'));
  assert.ok(html.includes('.insight-card .cover-brand { color:#52637B; }'));
  assert.ok(html.includes('.visual-foot a { display:inline-flex; align-items:center; min-height:44px; }'));
  assert.ok(html.includes('.learning-callout .btn,'));
});

test('UI review: 下载页手机首屏隐藏重复的产品手机框', () => {
  const html = renderDownloadPage(settings, null);
  assert.match(html, /@media \(max-width:640px\)\{[\s\S]*?\.hero-stage \{ display:none; \}/);
  assert.ok(html.includes('.shots-scroll { scrollbar-color:#B8CCEB transparent;'));
  assert.ok(html.includes('.version-line--repeat,'));
  assert.ok(html.includes('.version-line--domain { display:none; }'));
  assert.ok(html.includes('version-line version-line--repeat'));
});
