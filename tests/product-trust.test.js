const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { renderHomePage } = require('../views/home');
const { generateLlmsTxt, buildHomeJsonLd, buildArticleJsonLd, BRAND } = require('../lib/geo');
const { CONTENT_ARTICLES } = require('../lib/content-articles');
const { scrubFounderName } = require('../lib/store');

// 全名以码点构造，避免测试文件出现全名表述
const FULL_NAME = String.fromCharCode(0x66fe, 0x5efa, 0x5149);

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '链客云', domain: 'example.com', protocol: 'https',
  wechatId: 'WX1', wechatName: '链客云光哥', qrUrl: '/q.jpg', communityApp: '享脉',
  afternoonClass: '下午', eveningClass: '晚间',
  founderName: FULL_NAME, founderBio: '简介', customAnalyticsScript: ''
};

test('PR B 署名统一链客云光哥，全站不出现全名', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('链客云光哥'));
  assert.ok(!h.includes(FULL_NAME));
  assert.strictEqual(BRAND.founder, '链客云光哥');
  const llms = generateLlmsTxt(settings, []);
  assert.ok(llms.includes('创始人：链客云光哥'));
  assert.ok(!llms.includes(FULL_NAME));
  const homeLd = JSON.parse(buildHomeJsonLd(settings, []));
  const person = homeLd['@graph'].find(x => x['@type'] === 'Person');
  assert.strictEqual(person.name, '链客云光哥');
  const artLd = JSON.parse(buildArticleJsonLd(settings, { slug: 'a', title: 't', summary: 's', createdAt: '2026-01-01' }));
  assert.strictEqual(artLd['@graph'][0].author.name, '链客云光哥');
  for (const a of CONTENT_ARTICLES) {
    assert.ok(!JSON.stringify(a).includes(FULL_NAME), a.slug);
  }
  // 存量数据读出时归一
  assert.strictEqual(scrubFounderName(`我是${FULL_NAME}，大家叫我光哥`), '我是链客云光哥');
  assert.strictEqual(scrubFounderName(`${FULL_NAME}（光哥）`), '链客云光哥');
});

test('PR1 创始人信任条用选定客厅站立照（4:5、宽高防 CLS、后台可覆盖）', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('src="/public/founder.svg"'));
  assert.ok(h.includes('alt="链客云光哥" width="640" height="800"'));
  const svg = fs.readFileSync(path.join(__dirname, '..', 'public', 'founder.svg'), 'utf8');
  assert.ok(svg.includes('width="640" height="800"'));
  assert.ok(svg.length < 120 * 1024, `创始人图体积 ${svg.length}`);
  const custom = renderHomePage({ ...settings, founderPhotoUrl: '/custom-founder.jpg' }, []);
  assert.ok(custom.includes('src="/custom-founder.jpg"'));
});

test('PR1 产品提前讲清四籽油/极睡与信任复盘', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('id="product"'));
  for (const k of ['四籽油', '极睡', '286 元/瓶', '220 元/瓶', '190 元/瓶', '160 元/瓶', '适合谁', '体验规则', '购买后一个月内可申请退货', '食品不能代替药品']) assert.ok(h.includes(k), k);
  assert.ok(h.indexOf('id="product"') < h.indexOf('id="journey"'), '产品应在四步路径之前');
  assert.ok(h.includes('id="trust"'));
  assert.ok(h.includes('39箱货的教训'));
  assert.ok(h.includes('脱敏复盘'));
  const custom = renderHomePage({ ...settings, productName: '示例产品', productIntro: '示例介绍' }, []);
  assert.ok(custom.includes('示例产品') && custom.includes('示例介绍'));
});

test('PR B 页脚主体信息：公司常显，地址/备案配置后才显', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('运营主体：智讯网络科技有限公司'));
  assert.ok(!h.includes('地址：'));
  const filled = renderHomePage({ ...settings, companyAddress: '示例市示例路1号', icpNumber: '示例ICP备00000000号' }, []);
  assert.ok(filled.includes('地址：示例市示例路1号'));
  assert.ok(filled.includes('示例ICP备00000000号'));
});
