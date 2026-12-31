const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { renderDownloadPage } = require('../views/download');
const { renderHomePage } = require('../views/home');
const { parseAppVersion, getAppVersion, _resetCacheForTest } = require('../lib/app-version');
const geo = require('../lib/geo');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '链客云私域增长系统', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '链客云光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间', founderName: '链客云光哥', founderBio: '简介', customAnalyticsScript: ''
};
const version = { ok: true, versionName: '9.9.9', versionCode: 999, apkUrl: 'https://live.bfjzs.com/download/app-9.9.9.apk', officialUrl: 'https://live.bfjzs.com/download' };

test('下载页：直链最新包+动态版本+四卡+四图+安装三步', () => {
  const h = renderDownloadPage(settings, version);
  for (const k of ['智讯云播', '下载安卓版', 'https://live.bfjzs.com/download/app-9.9.9.apk', 'v9.9.9', '话术播报', '声音克隆', '弹幕互动', '话术改写',
    '/public/shots/live-control.svg', '/public/shots/script-rewrite.svg', '/public/shots/voice-clone.svg', '/public/shots/danmaku.svg',
    '/public/download-qr.svg', 'https://live.bfjzs.com/h5', 'PC 管理端', '第 1 步', '第 3 步', '官方下载页']) {
    assert.ok(h.includes(k), k);
  }
  assert.ok(!h.includes('2.4.1'), '不写死旧版本号');
});

test('下载页：主推联系光哥免费试用，试用额度如实写、无自助注册主推', () => {
  const h = renderDownloadPage(settings, version);
  for (const k of ['联系光哥免费试用', '链客云光哥', '备注「免费试用」', '14 天', '2 小时', '3 万', '50 算力', '100 点数', '/public/founder.svg', 'WX1']) {
    assert.ok(h.includes(k), k);
  }
  for (const gone of ['免费开通', '自助注册', '立即注册']) assert.ok(!h.includes(gone), gone);
});

test('下载页：正式价格写明月租150元+直播3元/分钟，两项相加', () => {
  const h = renderDownloadPage(settings, version);
  for (const k of ['月租 150 元/月', '直播 3 元/分钟', '两项相加', '免费试用结束后怎么收费？']) {
    assert.ok(h.includes(k), k);
  }
  assert.ok(geo.generateLlmsTxt(settings, []).includes('月租150元/月 + 直播3元/分钟'), 'llms 同步正式价格');
});

test('版本解析：只接受官方域名直链，异常回退官方下载页', async () => {
  assert.equal(parseAppVersion({ data: { enabled: true, versionName: '1.0', apkUrl: 'https://evil.example.com/a.apk' } }), null);
  assert.equal(parseAppVersion({ data: { enabled: false, apkUrl: 'https://live.bfjzs.com/a.apk' } }), null);
  assert.equal(parseAppVersion(null), null);
  _resetCacheForTest();
  const fallback = await getAppVersion(async () => { throw new Error('net down'); });
  assert.equal(fallback.ok, false);
  assert.equal(fallback.apkUrl, 'https://live.bfjzs.com/download');
  _resetCacheForTest();
  const ok = await getAppVersion(async () => ({ ok: true, json: async () => ({ data: { enabled: true, versionName: '3.0.0', versionCode: 300, apkUrl: 'https://live.bfjzs.com/download/a.apk' } }) }));
  assert.equal(ok.versionName, '3.0.0');
  const cached = await getAppVersion(async () => { throw new Error('should use cache'); });
  assert.equal(cached.versionName, '3.0.0');
  _resetCacheForTest();
});

test('首页导航/页脚保留下载入口，sitemap/llms 同步下载页', () => {
  const home = renderHomePage(settings, []);
  assert.ok((home.match(/href="\/download"/g) || []).length >= 3, '导航+移动+页脚入口');
  assert.ok(home.includes('下载智讯云播'));
  assert.ok(geo.generateSitemapXml(settings, []).includes('https://example.com/download'));
  const llms = geo.generateLlmsTxt(settings, []);
  assert.ok(llms.includes('/download') && llms.includes('免费试用') && llms.includes('链客云光哥'));
});

test('下载二维码入仓且服务端有 /download 路由', () => {
  const qr = fs.readFileSync(path.join(__dirname, '..', 'public', 'download-qr.svg'), 'utf8');
  assert.ok(qr.includes('<svg') && qr.length > 500);
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(server.includes("pathname === '/download'") && server.includes('getAppVersion'));
});
