const test = require('node:test');
const assert = require('node:assert');
const { BASE_CSS } = require('../views/design');
const { renderHomePage } = require('../views/home');
const { renderAdminPage } = require('../views/admin');
const store = require('../lib/store');

const settings = { ...store.getSettings(), siteTitle: '链客云', companyName: '智讯网络科技有限公司', wechatId: 'wx', wechatName: '链客云光哥' };

test('图片防变形：全局 img 保持比例', () => {
  assert.ok(BASE_CSS.includes('img { max-width: 100%; height: auto; display: block; }'));
});

test('图片防变形：Hero 与工具截图 contain 不裁字不拉伸', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('.phone-frame img { display:block; width:100%; height:auto; aspect-ratio:390/780; object-fit:cover; object-position:top;'));
  assert.ok(h.includes('.shot-frame img { display:block; width:100%; height:auto; aspect-ratio:16/10; object-fit:contain;'));
  assert.ok(h.includes('width="390" height="780"'));
});

test('图片防变形：创始人照片顶部对齐、二维码原比例', () => {
  const h = renderHomePage(settings, []);
  assert.ok(h.includes('aspect-ratio:4/5; object-fit:cover; object-position:top;'));
  assert.ok(h.includes('.qr-card-white img { width: 100%; height: auto;'));
  assert.ok(h.includes('object-fit: contain; border-radius: 10px;'));
});

test('图片防变形：后台给出推荐比例提示', () => {
  const a = renderAdminPage(settings);
  assert.ok(a.includes('推荐竖屏 390×780'));
  assert.ok(a.includes('推荐 4:5 竖图，如 640×800'));
  assert.ok(a.includes('页面会按原比例显示、不拉伸'));
  assert.ok(a.includes('.qr-preview-box img { width:100%; height:auto; object-fit:contain;'));
});
