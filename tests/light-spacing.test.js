const test = require('node:test');
const assert = require('node:assert');
const { renderHomePage } = require('../views/home');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'链客云', domain:'example.com', protocol:'https', wechatId:'WX1', wechatName:'链客云光哥', qrUrl:'/q.jpg', communityApp:'享脉', afternoonClass:'下午', eveningClass:'晚间', founderName:'链客云光哥', founderBio:'简介', customAnalyticsScript:'' };

test('浅色段留白收紧：创始人与方法论同口径，不再上下各 110px', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('section.section-light, .founder-strip.section-light { padding:clamp(40px,6vw,64px) 0; }'));
  assert.ok(!h.includes('.founder-strip { padding:clamp(64px,9vw,110px) 0; }'));
  assert.ok(h.includes('.section-light .sec-head { margin-bottom:28px; }'));
});

test('创始人卡片放大：照片 190px、内边距与标题同步放大，小屏收回', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('.founder-photo { width:190px;'));
  assert.ok(h.includes('padding:32px 36px;'));
  assert.ok(h.includes('font-size:clamp(28px,3.4vw,34px)'));
  assert.ok(h.includes('.founder-card { padding:24px; } .founder-photo { width:140px; }'));
});
