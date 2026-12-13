const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const VIEWS = ['views/design.js','views/home.js','views/insights.js','views/course.js','views/download.js','views/admin.js','views/chrome.js'];

test('全浅色 UI：主要页面无深色舞台/极光/光晕/玻璃模糊残留', () => {
  for (const f of VIEWS) {
    const css = read(f);
    assert.doesNotMatch(css, /hero-aurora|hero-orb|conic-gradient|backdrop-filter/i, f);
    assert.doesNotMatch(css, /#0b1120|#0b141c|#0a101d|#0F1D33|rgba\(16,23,38/i, f);
  }
});

test('全浅色 UI：令牌一致（底色/深海蓝/品牌蓝/浅蓝/次级蓝）', () => {
  const css = read('views/design.js');
  for (const t of ['--bg: #F8FAFC','--text: #14233B','--brand: #2563EB','--brand-soft: #EAF2FF','--brand-2: #3B82F6'])
    assert.ok(css.includes(t), t);
  assert.match(read('views/home.js'), /\.hero-clean \{[^}]*#F8FAFC/);
  assert.match(read('views/home.js'), /\.hero-clean h1 \.grad \{ color:#2563EB; \}/);
});

test('全浅色 UI：方法漏斗结构（弱化产品/创始人/下载入口/课程三段式）', () => {
  const home = read('views/home.js');
  for (const k of ['链客云光哥','链客云学习群','添加老师微信','href="/course"']) assert.ok(home.includes(k), k);
  assert.ok(read('views/chrome.js').includes("'/download'"), '导航保留下载入口');
  for (const gone of ['四籽油','极睡','申请产品体验','享脉学习群']) assert.ok(!home.includes(gone), gone);
  const course = read('views/course.js');
  for (const k of ['ppt-card','cover-player-card','页面随音频自动翻页']) assert.ok(course.includes(k), k);
  // 媒体灯箱保留深色属媒体画面，不算页面主题
  assert.match(course, /\.lightbox\{[^}]*background:rgba\(2,6,16,\.94\)/);
});
