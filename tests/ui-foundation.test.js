const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');
const { renderInsightsListPage } = require('../views/insights');
const { renderCoursePage } = require('../views/course');
const { renderPrivacyPage } = require('../views/chrome');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'WX1', wechatName: '链客云光哥',
  qrUrl: '/q.jpg', communityApp: '享脉', founderPhotoUrl: '/public/founder.svg',
  customAnalyticsScript: ''
};
const pages = () => ({
  首页: renderHomePage(settings, []),
  下载: renderDownloadPage(settings, null),
  知识库: renderInsightsListPage(settings, []),
  课程: renderCoursePage(settings, []),
  隐私: renderPrivacyPage(settings)
});

test('顶栏实心白底+下边框，移动菜单同口径，滚动不透字', () => {
  for (const [name, html] of Object.entries(pages())) {
    assert.doesNotMatch(html, /\.nav \{[^}]*background:\s*rgba\(255/, name);
    assert.doesNotMatch(html, /\.mobile-nav \{[^}]*background:\s*rgba\(255/, name);
    assert.match(html, /\.nav \{\s*position: sticky;[^}]*background: #FFFFFF;[^}]*border-bottom: 1px solid #E2E8F0;/, name);
    assert.match(html, /\.mobile-nav \{[^}]*background:#FFFFFF;/, name);
  }
});

test('品牌标识：链环 SVG 标记+链客云字标，页眉页脚一致，无蓝圆点无外部图', () => {
  for (const [name, html] of Object.entries(pages())) {
    assert.ok((html.match(/class="brand-mark"/g) || []).length >= 2, `${name} 页眉页脚都有标记`);
    assert.ok((html.match(/class="brand-word">链客云</g) || []).length >= 2, `${name} 页眉页脚都有字标`);
    assert.ok(!html.includes('brand-dot'), `${name} 无蓝圆点`);
  }
});

test('CTA 全站主命名统一「添加老师微信」，下载页试用只作副文案', () => {
  for (const [name, html] of Object.entries(pages())) {
    assert.match(html, /class="btn btn-primary"[^>]*>添加老师微信<\/a>|class="btn btn-primary"[^>]*>添加老师微信<\/button>/, `${name} 顶栏主 CTA`);
    assert.doesNotMatch(html, /class="btn[^"]*"[^>]*>(免费学习|领取学习指引|添加老师微信，免费学习)</, `${name} 无旧主按钮名`);
    assert.ok(!html.includes('>联系光哥免费试用</a>'), `${name} 试用不作按钮名`);
  }
  const download = pages().下载;
  assert.ok(download.includes('添加老师微信，备注「免费试用」，由链客云光哥帮你开通试用'), '试用副文案保留');
  assert.ok(download.includes('>下载安卓版</a>'), '下载主按钮层级保留');
});

test('对比度令牌：灰字加深、眉题加强，主按钮无发光，卡片圆角令牌 16px', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'views', 'design.js'), 'utf8');
  assert.match(css, /--text-3: #334155;/);
  assert.match(css, /--muted: #475569;/);
  assert.match(css, /--eyebrow: #1D4ED8;/);
  assert.match(css, /--radius: 16px; --radius-lg: 16px;/);
  assert.match(css, /--shadow-primary: none;/);
  assert.match(css, /\.btn-primary \{[^}]*box-shadow: none;/);
  assert.doesNotMatch(css, /box-shadow: var\(--shadow-primary\)/);
  for (const [name, html] of Object.entries(pages())) {
    assert.doesNotMatch(html, /box-shadow:\s*0 8px 2[02]px rgba\(37, ?99, ?235/, `${name} 无蓝色发光阴影`);
    assert.doesNotMatch(html, /--muted:\s*#64748b/i, `${name} 无浅灰辅助字令牌`);
  }
});

test('主要页面内联脚本可编译（登录/菜单/弹窗回归不回退）', () => {
  for (const [name, html] of Object.entries(pages())) {
    const scripts = [...html.matchAll(/<script(?![^>]*application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/g)]
      .map(m => m[1]).filter(s => s.trim());
    assert.ok(scripts.length > 0, `${name} 有内联脚本`);
    for (const src of scripts) new vm.Script(src);
  }
});
