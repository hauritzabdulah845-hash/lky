const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { renderHomePage } = require('../views/home');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'链客云', domain:'example.com', protocol:'https', wechatId:'WX1', wechatName:'链客云光哥', qrUrl:'/q.jpg', communityApp:'享脉', afternoonClass:'下午', eveningClass:'晚间', founderName:'链客云光哥', founderBio:'简介', customAnalyticsScript:'' };

test('Hero 舞台：新版中控手机框+极光+波形弹幕微元素，老演示图清零', () => {
  const h = renderHomePage(settings, []);
  for (const k of ['hero-stage','hero-aurora','phone-frame','chip-wave','chip-danmaku','/public/shots/live-control.svg','/public/shots/voice-clone.svg','/public/shots/script-rewrite.svg','/public/shots/danmaku.svg']) assert.ok(h.includes(k), k);
  for (const gone of ['zhixun-cloud-live-h5','ai-employee-cover','demo/admin']) assert.ok(!h.includes(gone), gone);
  assert.ok(h.includes('prefers-reduced-motion'));
});

test('云播图后台可配置，自定义 URL 生效', () => {
  const h = renderHomePage({ ...settings, cloudLiveShotUrl: '/public/uploads/custom.png' }, []);
  assert.ok(h.includes('/public/uploads/custom.png'));
});

test('四张界面图为智讯云播 H5 真实截图（内嵌 JPEG，非示意图）', () => {
  for (const file of ['live-control.svg','script-rewrite.svg','voice-clone.svg','danmaku.svg']) {
    const s = fs.readFileSync(path.join(__dirname, '..', 'public', 'shots', file), 'utf8');
    assert.ok(s.includes('智讯云播 H5 新版界面真实截图'), file);
    assert.ok(s.includes('data:image/jpeg;base64,/9j/'), file);
  }
});
