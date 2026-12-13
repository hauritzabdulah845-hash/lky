const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { renderHomePage } = require('../views/home');
const settings = { companyName:'智讯网络科技有限公司', siteTitle:'链客云', domain:'example.com', protocol:'https', wechatId:'WX1', wechatName:'链客云光哥', qrUrl:'/q.jpg', communityApp:'享脉', afternoonClass:'下午', eveningClass:'晚间', founderName:'链客云光哥', founderBio:'简介', customAnalyticsScript:'' };

test('Hero 全浅色流程卡：四步流程，无极光、无产品手机框', () => {
  const h = renderHomePage(settings, []);
  for (const k of ['hero-clean','hero-visual','visual-flow','AI 辅助分析与内容','内容连接客户','私域沟通与学习','持续服务与复盘']) assert.ok(h.includes(k), k);
  for (const gone of ['hero-stage','phone-frame','chip-wave','zhixun-cloud-live-h5','ai-employee-cover','demo/admin','hero-aurora','hero-orb']) assert.ok(!h.includes(gone), gone);
  assert.ok(h.includes('prefers-reduced-motion'));
});

test('四张界面图为智讯云播 H5 真实截图（内嵌 JPEG，非示意图）', () => {
  for (const file of ['live-control.svg','script-rewrite.svg','voice-clone.svg','danmaku.svg']) {
    const s = fs.readFileSync(path.join(__dirname, '..', 'public', 'shots', file), 'utf8');
    assert.ok(s.includes('智讯云播 H5 新版界面真实截图'), file);
    assert.ok(s.includes('data:image/jpeg;base64,/9j/'), file);
  }
});
