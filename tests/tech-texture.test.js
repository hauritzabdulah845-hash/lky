const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { BASE_CSS } = require('../views/design');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'链客云', domain:'example.com', protocol:'https', wechatId:'WX1', wechatName:'链客云光哥', qrUrl:'/q.jpg', communityApp:'享脉', afternoonClass:'下午', eveningClass:'晚间', founderName:'链客云光哥', founderBio:'简介', customAnalyticsScript:'' };

test('玻璃卡片：渐变描边+内高光，小屏关 backdrop 保流畅', () => {
  assert.ok(BASE_CSS.includes('backdrop-filter: blur(8px) saturate(140%)'));
  assert.ok(BASE_CSS.includes('inset 0 1px 0 rgba(255,255,255,0.09)'));
  assert.ok(BASE_CSS.includes('@media (max-width: 900px)') && BASE_CSS.includes('backdrop-filter: none'));
});

test('明暗交替：创始人与方法论为浅色段，署名链客云光哥', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('founder-strip section-light'));
  assert.ok(h.includes('id="methodology" class="section-light'));
  assert.ok(h.includes('链客云光哥'));
});

test('字阶间距与中文 kicker：58/40/28/20、英文 kicker 清零', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('clamp(34px, 5.4vw, 58px)'));
  assert.ok(h.includes('clamp(28px, 4vw, 40px)'));
  assert.ok(h.includes('clamp(64px, 9vw, 110px)'));
  for (const gone of ['LEARN · EXPERIENCE','FREE LEARNING','FOUNDER STORY','METHODOLOGY //','PRACTICAL KNOWLEDGE','START HERE']) assert.ok(!h.includes(gone), gone);
  for (const k of ['学习 · 体验 · 服务','创始人故事','链客云方法论']) assert.ok(h.includes(k), k);
});

test('克制视差：桌面 rAF 节流，减动效与小屏关闭', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('data-parallax'));
  assert.ok(h.includes('requestAnimationFrame(update)'));
  assert.ok(h.includes("if (reduced || window.innerWidth <= 900) return;"));
});
