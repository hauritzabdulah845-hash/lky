const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('共享令牌：底色/深海蓝/品牌蓝/浅蓝/次级蓝统一，绿琥珀仅状态', () => {
  const css = read('views/design.js');
  assert.match(css, /--bg: #F8FAFC/);
  assert.match(css, /--text: #14233B/);
  assert.match(css, /--ink: #14233B/);
  assert.match(css, /--brand: #2563EB/);
  assert.match(css, /--brand-2: #3B82F6/);
  assert.match(css, /--brand-soft: #EAF2FF/);
  assert.match(css, /--cyan: #2563EB/);
  assert.match(css, /--indigo: #3B82F6/);
  assert.match(css, /--emerald: #16A34A/);
  assert.match(css, /--amber: #D97706/);
});

test('玻璃卡片与导航保留科炫材质，不压成全平浅色', () => {
  const css = read('views/design.js');
  assert.match(css, /\.card \{[^}]*linear-gradient\(160deg, rgba\(255,255,255,0\.92\)/);
  assert.match(css, /backdrop-filter: blur\(8px\) saturate\(140%\)/);
  assert.match(css, /\.nav \{[^}]*backdrop-filter: blur\(14px\)/);
  assert.match(css, /\.tag-pill \{[^}]*color: #2563EB; background: #EAF2FF/);
});

test('首页保留深海蓝 Hero 舞台与极光，内容段跟随浅色令牌', () => {
  const css = read('views/home.js');
  assert.match(css, /\.hero \{[^}]*linear-gradient\(180deg, #14233B, #0F1D33\)/);
  assert.match(css, /\.hero-aurora \{[^}]*conic-gradient\(from 210deg/);
  assert.match(css, /\.section-light \{ background:linear-gradient\(180deg,#F8FAFC,#EAF2FF\)/);
  assert.match(css, /\.modal \{\s*background: #FFFFFF; color: #14233B/);
});

test('课程页：容器/主视觉/卡片/状态标签与共享主题一致，媒体画面保留深色', () => {
  const css = read('views/course.js');
  assert.match(css, /\.course-main\{width:min\(100% - 40px, 1040px\)/);
  assert.match(css, /\.course-hero,\.detail-hero\{background:radial-gradient/);
  assert.match(css, /\.course-card,\.continue-card,\.stage-card,\.player-card/);
  assert.match(css, /\.status-live\{background:#E8F7EF;color:#167447\}/);
  assert.match(css, /\.status-soon\{background:#FFF5DB;color:#946200\}/);
  assert.match(css, /\.stage-wrap\{[^}]*background:#0a101d/);
  assert.match(css, /\.lightbox\{[^}]*background:rgba\(2,6,16,\.94\)/);
});

test('下载页：容器/标题/下载卡片/二维码区统一，手机舞台保留', () => {
  const css = read('views/download.js');
  assert.match(css, /\.container\{width:min\(100% - 40px,1160px\)\}/);
  assert.match(css, /\.dl-card\{background:linear-gradient/);
  assert.match(css, /\.qr-wx-id\{color:#14233B\}/);
  assert.match(css, /\.hero-aurora \{[^}]*rgba\(37,99,235,0\.20\)/);
  assert.match(css, /\.phone-frame \{[^}]*linear-gradient\(160deg,#1e293b,#0b1120\)/);
});

test('知识库与隐私页标题/正文对齐深海蓝，CTA 用浅蓝', () => {
  const insights = read('views/insights.js');
  assert.match(insights, /\.md-h2 \{[^}]*color:var\(--text\)/);
  assert.match(insights, /\.cta-box \{[^}]*background:linear-gradient\(135deg,#EAF2FF,#F8FAFC\)/);
  assert.match(insights, /\.filter-btn\[aria-pressed="true"\]\{background:#2563EB;color:#FFFFFF/);
  const chrome = read('views/chrome.js');
  assert.match(chrome, /\.privacy-main h2\{[^}]*color:var\(--text\)/);
});

test('后台登录框/顶栏/侧栏/KPI/工具栏/代码预览/课件区浅色化', () => {
  const css = read('views/admin.js');
  assert.match(css, /body \{ min-height:100vh; line-height:1\.6; background:#F8FAFC; color:#14233B; \}/);
  assert.match(css, /#loginBox, \.topbar, \.sidebar, \.kpi, \.preview-pane, \.slide-admin-item \{ background:#FFFFFF/);
  assert.match(css, /\.nav-item\.active, \.nav-item:hover \{ background:#EAF2FF; color:#1D4ED8; \}/);
  assert.match(css, /\.toolbar button \{[^}]*background:#FFFFFF; color:#233754/);
  assert.match(css, /\.code-pre \{[^}]*background:#F8FAFC/);
  assert.match(css, /\.slide-admin-item img \{[^}]*background:#F1F5F9/);
});

test('旧深色底与旧青色强调色无残留（媒体画面除外）', () => {
  const files = ['views/design.js', 'views/home.js', 'views/insights.js', 'views/course.js',
    'views/download.js', 'views/admin.js', 'views/chrome.js'];
  for (const f of files) {
    const css = read(f);
    assert.doesNotMatch(css, /#38bdf8|#7dd3fc|56,\s?189,\s?248|#0284c7|#0369a1|#05070d|#0c111d|#0d1322|#11192c|#070b14/i, f);
  }
});
