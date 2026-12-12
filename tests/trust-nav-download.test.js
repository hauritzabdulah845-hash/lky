const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { renderHomePage } = require('../views/home');
const { renderDownloadPage } = require('../views/download');
const { renderInsightsListPage, renderArticleDetailPage } = require('../views/insights');
const { renderPrivacyPage } = require('../views/chrome');
const { renderAdminPage } = require('../views/admin');
const { parseAppVersion } = require('../lib/app-version');
const geo = require('../lib/geo');

const baseSettings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'WX1', wechatName: '链客云光哥',
  qrUrl: '/q.jpg', communityApp: '享脉', afternoonClass: '下午', eveningClass: '晚间',
  founderName: '链客云光哥', founderBio: '简介', customAnalyticsScript: ''
};
const version = { ok: true, versionName: '9.9.9', versionCode: 999, apkUrl: 'https://live.bfjzs.com/download/app.apk', officialUrl: 'https://live.bfjzs.com/download' };
const article = { slug: 'a', title: '文章', category: '方法论', summary: '摘要', content: '## 小节\n正文', status: 'published', updatedAt: '2026-12-12' };

function publicPages(settings) {
  return {
    home: renderHomePage(settings, []),
    download: renderDownloadPage(settings, version),
    insights: renderInsightsListPage(settings, [article]),
    article: renderArticleDetailPage(settings, article, [article]),
    privacy: renderPrivacyPage(settings)
  };
}

test('全站统一导航与页脚，访客页脚不露 llms 和后台', () => {
  for (const [name, html] of Object.entries(publicPages(baseSettings))) {
    for (const label of ['闭环怎么跑', '免费学习', '产品体验', '工具支持', '实操知识库', '运营主体：智讯网络科技有限公司', '官方微信：链客云光哥（WX1）', '隐私政策']) {
      assert.ok(html.includes(label), `${name}: ${label}`);
    }
    assert.ok(html.includes('href="/download"'), `${name}: download nav`);
    assert.ok(html.includes('id="mobileNav"'), `${name}: mobile nav`);
    assert.ok(!html.includes('href="/llms.txt"'), `${name}: footer llms hidden`);
    assert.ok(!html.includes('站长后台'), `${name}: footer admin hidden`);
    assert.equal((html.match(/class="disclaimer"/g) || []).length, 1, `${name}: one disclaimer`);
  }
  const disclaimers = Object.values(publicPages(baseSettings)).map(html => html.match(/<p class="disclaimer">([^<]+)<\/p>/)[1]);
  assert.ok(disclaimers.every(text => text === disclaimers[0]));
  assert.ok(disclaimers[0].length < 130);
});

test('主体信息有值才展示，电话邮箱可点击且转义', () => {
  const empty = publicPages(baseSettings).home;
  for (const gone of ['地址：', '联系电话：', '联系邮箱：', 'ICP备', '公安备']) assert.ok(!empty.includes(gone), gone);

  const filled = publicPages({
    ...baseSettings,
    companyAddress: '测试地址<script>', icpNumber: 'ICP备123号', publicSecurityNumber: '公安备456号',
    contactPhone: '400-123-4567', contactEmail: 'hello@example.com'
  }).insights;
  for (const k of ['地址：测试地址&lt;script&gt;', 'ICP备123号', '公安备456号', 'href="tel:4001234567"', 'href="mailto:hello@example.com"']) {
    assert.ok(filled.includes(k), k);
  }
});

test('隐私页按实际行为说明统计、微信、下载域名和后台 Cookie', () => {
  const html = renderPrivacyPage(baseSettings);
  for (const k of ['生效日期：2026-12-12', '最近更新：2026-12-12', '复制微信号', '主动扫码', 'live.bfjzs.com', '普通访客浏览本站不需要登录', '第三方统计代码']) {
    assert.ok(html.includes(k), k);
  }
  const privacyBody = html.match(/<article class="card privacy-card">([\s\S]*?)<\/article>/)[1];
  for (const gone of ['zhixun_sid_v1', 'zhixun_source_v1', 'zx_admin_token', 'localStorage', 'utm_source', 'Cookie']) assert.ok(!privacyBody.includes(gone), gone);
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.ok(server.includes("pathname === '/privacy'"));
  assert.ok(server.includes("pathname === '/llms.txt'"), 'llms 路由保留');
  assert.ok(geo.generateSitemapXml(baseSettings, []).includes('https://example.com/privacy'));
});

test('后台可配置主体与下载包补充信息，服务端保存字段', () => {
  const admin = renderAdminPage(baseSettings);
  for (const id of ['setCompanyAddress', 'setIcpNumber', 'setPublicSecurityNumber', 'setContactPhone', 'setContactEmail', 'setApkSizeText', 'setApkUpdatedAt', 'setApkMinAndroid']) {
    assert.ok(admin.includes(`id="${id}"`), id);
  }
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const field of ['publicSecurityNumber', 'contactPhone', 'contactEmail', 'apkSizeText', 'apkUpdatedAt', 'apkMinAndroid']) {
    assert.ok(server.includes(field), field);
  }
});

test('下载包信息优先版本接口，其次后台配置，缺失不编造', () => {
  const parsed = parseAppVersion({ data: {
    enabled: true, versionName: '3.0.0', apkUrl: 'https://live.bfjzs.com/download/a.apk',
    sizeBytes: 90 * 1024 * 1024, updatedAt: '2026-12-12T10:00:00+08:00', minAndroidVersion: 'Android 8.0'
  } });
  assert.equal(parsed.apkSizeText, '90 MB');
  assert.equal(parsed.apkUpdatedAt, '2026-12-12');
  assert.equal(parsed.apkMinAndroid, 'Android 8.0');

  const fromApi = renderDownloadPage({ ...baseSettings, apkSizeText: '1 MB' }, { ...version, ...parsed });
  assert.ok(fromApi.includes('安装包大小 90 MB'));
  assert.ok(fromApi.includes('更新日期 2026-12-12'));
  assert.ok(fromApi.includes('系统要求 Android 8.0 及以上'));

  const fromSettings = renderDownloadPage({ ...baseSettings, apkSizeText: '86 MB', apkUpdatedAt: '2026-12-11', apkMinAndroid: 'Android 7.0' }, version);
  assert.ok(fromSettings.includes('安装包大小 86 MB'));
  assert.ok(fromSettings.includes('更新日期 2026-12-11'));

  const missing = renderDownloadPage(baseSettings, version);
  assert.ok(!missing.includes('安装包大小'));
  assert.ok(!missing.includes('更新日期'));
  assert.ok(missing.includes('官方下载域名'));
  assert.ok(missing.includes('live.bfjzs.com'));
  assert.ok(missing.includes('APP 会要哪些权限'));
});
