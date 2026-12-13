const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const { BASE_CSS } = require('../views/design');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'链客云', domain:'example.com', protocol:'https', wechatId:'WX1', wechatName:'链客云光哥', qrUrl:'/q.jpg', communityApp:'享脉', afternoonClass:'下午', eveningClass:'晚间', founderName:'链客云光哥', founderBio:'简介', customAnalyticsScript:'' };

test('全浅色卡片：白色底+浅描边+克制阴影，无玻璃模糊', () => {
  assert.ok(BASE_CSS.includes('background: #FFFFFF;'));
  assert.ok(BASE_CSS.includes('box-shadow: 0 8px 24px rgba(20,35,59,0.05)'));
  assert.ok(!BASE_CSS.includes('backdrop-filter'));
});

test('全浅色段落：创始人与方法论为浅色段，署名链客云光哥', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('founder-strip section-light'));
  assert.ok(h.includes('id="methodology" class="section-light"'));
  assert.ok(h.includes('链客云光哥'));
});

test('字阶间距与中文 kicker：58/40/28/20、英文 kicker 清零', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('clamp(40px,5.2vw,62px)'));
  assert.ok(h.includes('clamp(28px, 4vw, 40px)'));
  assert.ok(h.includes('clamp(58px,7vw,88px)'));
  for (const gone of ['LEARN · EXPERIENCE','FREE LEARNING','FOUNDER STORY','METHODOLOGY //','PRACTICAL KNOWLEDGE','START HERE']) assert.ok(!h.includes(gone), gone);
  for (const k of ['免费学习内容','带你学习的人','持续更新的实操知识']) assert.ok(h.includes(k), k);
});

test('不堆动画：无视差，reveal 尊重减动效', () => {
  const h = renderHomePage(settings, []);
  assert.ok(!h.includes('data-parallax'));
  assert.ok(h.includes('prefers-reduced-motion'));
  assert.ok(h.includes('IntersectionObserver'));
});
