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

test('四张新版界面图入仓且为浅色新版文案', () => {
  for (const [file, kw] of [['live-control.svg','直播中控'],['script-rewrite.svg','话术改写'],['voice-clone.svg','克隆我的声音'],['danmaku.svg','弹幕采集']]) {
    const s = fs.readFileSync(path.join(__dirname, '..', 'public', 'shots', file), 'utf8');
    assert.ok(s.includes(kw), file);
    assert.ok(!s.includes('demo') && !s.includes('admin'), file);
  }
});
