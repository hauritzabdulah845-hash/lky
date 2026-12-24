// 共享设计系统：设计令牌 + 基础组件 + SVG 图标
// home / insights / admin 三页共用，避免各写一份 CSS 导致不一致。
// 页面专属样式仍写在各 view 里，只引用这里的令牌与组件类。

const BASE_CSS = `
  :root {
    /* 颜色 */
    --bg: #F8FAFC;
    --bg-elev: #FFFFFF;
    --panel: #FFFFFF;
    --bg-card: #FFFFFF;
    --card: #FFFFFF;
    --input-bg: #FFFFFF;
    --border: rgba(20, 35, 59, 0.12);
    --border-hi: rgba(37, 99, 235, 0.34);
    --text: #14233B;
    --text-2: #233754;
    --text-3: #334155;
    --muted: #475569;
    --eyebrow: #1D4ED8;
    /* 品牌令牌：深海蓝/品牌蓝/浅蓝/次级蓝；--cyan/--indigo 为旧名兼容别名，值已对齐品牌蓝 */
    --ink: #14233B;
    --brand: #2563EB;
    --brand-2: #3B82F6;
    --brand-soft: #EAF2FF;
    --cyan: #2563EB;
    /* 强调色收敛为单一品牌蓝；绿/琥珀/红仅用于状态反馈 */
    --indigo: #3B82F6;
    --emerald: #16A34A;
    --amber: #D97706;
    --rose: #E11D48;
    --accent: var(--cyan);
    --grad-primary: linear-gradient(135deg, #2563EB, #1D4ED8);
    --grad-accent: linear-gradient(135deg, var(--cyan), var(--indigo));
    /* 间距 */
    --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px;
    --sp-5: 20px; --sp-6: 24px; --sp-8: 32px;
    /* 圆角 */
    --radius-sm: 8px; --radius-md: 10px; --radius: 16px; --radius-lg: 16px; --radius-pill: 999px;
    /* 阴影 */
    --shadow-card: 0 12px 32px rgba(20, 35, 59, 0.07);
    --shadow-primary: none;
    --font: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
    --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body {
    font-family: var(--font);
    background: var(--bg);
    color: var(--text);
    font-size: 16.5px;
    line-height: 1.7;
  }
  a { color: inherit; text-decoration: none; }
  img { max-width: 100%; height: auto; display: block; }
  .mono { font-family: var(--font-mono); }
  .muted { color: var(--muted); }
  .skip-link {
    position: fixed; left: 16px; top: 12px; z-index: 1000;
    transform: translateY(-160%); padding: 10px 16px; border-radius: 10px;
    color: var(--text); background: var(--bg-elev); border: 1px solid var(--cyan);
    box-shadow: 0 8px 24px rgba(0,0,0,.35);
    font-weight: 700; text-decoration: none;
  }
  .skip-link:focus { transform: translateY(0); outline: 3px solid var(--cyan); outline-offset: 3px; }
  #main-content { scroll-margin-top: 88px; }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }
  /* 键盘焦点环：鼠标点击不显示，Tab 导航时清晰可见 */
  :focus-visible {
    outline: 2px solid var(--cyan);
    outline-offset: 2px;
    border-radius: var(--radius-sm);
  }
  @media (prefers-reduced-motion: reduce) {
    html { scroll-behavior: auto; }
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
  }

  /* 布局工具 */
  .container { max-width: 1160px; margin: 0 auto; padding: 0 var(--sp-5); }
  .row { display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap; }
  .row-between { display: flex; align-items: center; justify-content: space-between; gap: var(--sp-3); flex-wrap: wrap; }
  .grid-2 { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: var(--sp-4); }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: var(--sp-4); }
  .mt-2 { margin-top: var(--sp-2); } .mt-3 { margin-top: var(--sp-3); }
  .mt-4 { margin-top: var(--sp-4); } .mt-5 { margin-top: var(--sp-5); }
  .mb-2 { margin-bottom: var(--sp-2); } .mb-3 { margin-bottom: var(--sp-3); }
  .mb-4 { margin-bottom: var(--sp-4); } .mb-5 { margin-bottom: var(--sp-5); } .mb-6 { margin-bottom: var(--sp-6); }
  .w-full { width: 100%; }
  .text-sm { font-size: 14px; } .text-xs { font-size: 13px; }
  .scroll-x { overflow-x: auto; }

  /* 导航 */
  .nav {
    position: sticky; top: 0; z-index: 40;
    background: #FFFFFF;
    border-bottom: 1px solid #E2E8F0;
    box-shadow: 0 1px 0 rgba(20, 35, 59, 0.02);
  }
  .nav-inner { display: flex; align-items: center; justify-content: space-between; min-height: 64px; gap: var(--sp-3); }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 44px; white-space: nowrap; color: var(--text); }
  .brand-mark { width: 34px; height: 34px; flex: none; display: inline-flex; align-items: center; justify-content: center;
    border-radius: 9px; background: var(--brand); color: #FFFFFF; }
  .brand-mark svg { width: 21px; height: 21px; display: block; }
  .brand-text { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
  .brand-word { font-size: 17px; font-weight: 800; letter-spacing: .08em; color: var(--text); }
  .brand-sub { font-size: 11px; font-weight: 600; letter-spacing: .14em; color: var(--muted); }
  @media (max-width: 560px) { .brand-sub { display: none; } .brand-mark { width: 32px; height: 32px; } }

  .nav-links { display:flex; align-items:center; gap:20px; font-size:15px; color:var(--text-3); }
  .nav-links a { display:inline-flex; align-items:center; min-height:44px; padding:0 2px; }
  .nav-links a:hover { color:var(--text); }
  .nav-links a[aria-current="page"] { color:var(--brand); font-weight:700; box-shadow:inset 0 -2px 0 var(--brand); }
  .nav-actions { display:flex; align-items:center; gap:10px; flex:none; }
  .menu-btn { display:none; width:44px; height:44px; align-items:center; justify-content:center; border:1px solid var(--border); border-radius:var(--radius-sm); background:var(--bg-elev); color:var(--text); cursor:pointer; }
  .menu-btn svg { width:22px; height:22px; }
  .mobile-nav { display:none; border-top:1px solid #E2E8F0; padding:8px 20px 14px; background:#FFFFFF; }
  .mobile-nav.open { display:grid; }
  .mobile-nav a { display:flex; align-items:center; min-height:48px; border-bottom:1px solid rgba(20,35,59,.08); color:var(--text-3); }
  .mobile-nav a:last-child { border-bottom:0; }
  .mobile-nav a[aria-current="page"] { color:var(--eyebrow); font-weight:700; background:var(--brand-soft); }
  .mobile-nav a.mobile-nav-cta { color:var(--eyebrow); font-weight:800; }
  /* 页脚：品牌 / 栏目 / 联系方式三块，说明与备案在最下面；全站只在这里定义 */
  .site-footer { border-top:1px solid #E2E8F0; padding:36px 0 28px; margin-top:32px; font-size:14px; color:var(--muted); background:#FFFFFF; }
  .footer-main { display:grid; grid-template-columns:minmax(0,1.2fr) minmax(0,1.2fr) minmax(0,1.3fr); gap:28px 40px; }
  .footer-brand { display:flex; align-items:center; gap:10px; margin-bottom:12px; }
  .site-footer .brand-sub { display:block; }
  .footer-title { font-size:15px; font-weight:700; color:var(--text); margin-bottom:6px; }
  .footer-links { display:grid; grid-template-columns:repeat(3,max-content); column-gap:28px; }
  .footer-links a { display:inline-flex; align-items:center; min-height:44px; }
  .footer-contact ul { list-style:none; }
  .footer-contact li { padding:6px 0; overflow-wrap:anywhere; }
  .footer-contact a { color:var(--cyan); }
  .footer-links a:hover, .footer-legal a:hover { color:var(--cyan); }
  .footer-links a[aria-current="page"] { color:var(--brand); font-weight:700; }
  .footer-bottom { border-top:1px solid #E2E8F0; margin-top:24px; padding-top:18px; font-size:13px; line-height:1.7; }
  .footer-legal { display:flex; flex-wrap:wrap; align-items:center; gap:4px 20px; margin-top:10px; }
  .footer-legal a { display:inline-flex; align-items:center; min-height:44px; }
  @media (max-width: 900px) {
    .footer-main { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .footer-about { grid-column:1 / -1; }
  }
  @media (max-width: 560px) {
    .site-footer { padding-top:28px; }
    .footer-main { grid-template-columns:minmax(0,1fr); gap:22px; }
    .footer-links { grid-template-columns:repeat(3,minmax(0,1fr)); column-gap:8px; }
  }
  @media (max-width:900px){ .nav-links{display:none;} .menu-btn{display:inline-flex;} }
  @media (max-width:560px){ .nav-actions .btn{padding:9px 12px;font-size:14px;} }
  @media (max-width:380px){
    .nav-inner { gap:8px; }
    .nav-actions > .btn { display:none !important; }
    .brand-word { font-size:16px; }
  }

  /* 按钮 */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    min-height: 44px; padding: 10px 18px; border-radius: var(--radius-md); font-size: 15px; font-weight: 600;
    font-family: inherit; cursor: pointer;
    border: 1px solid var(--border); background: var(--bg-elev); color: var(--text);
    transition: border-color .2s ease, transform .2s ease, filter .2s ease;
  }
  .btn:hover { border-color: var(--border-hi); transform: translateY(-1px); }
  .btn-primary {
    background: var(--brand);
    border-color: var(--brand); color: #fff;
    box-shadow: none;
  }
  .btn-primary:hover { background: #1D4ED8; border-color: #1D4ED8; }
  .btn-ghost { background: transparent; }
  .btn-danger { border-color: rgba(251, 113, 133, 0.4); color: var(--rose); }
  .btn-sm { min-height: 38px; padding: 7px 13px; font-size: 13.5px; border-radius: var(--radius-sm); }

  /* 表单 */
  .input, .textarea, .select {
    width: 100%; min-height: 44px; padding: 10px 12px; border-radius: var(--radius-md); font-size: 16px;
    background: var(--input-bg); border: 1px solid var(--border); color: var(--text);
    outline: none; font-family: inherit;
  }
  .input:focus, .textarea:focus, .select:focus { border-color: var(--cyan); }
  .textarea { min-height: 220px; resize: vertical; line-height: 1.7; }
  label.field-label { display: block; font-size: 14px; color: var(--muted); margin: var(--sp-3) 0 6px; font-weight: 600; }
  .hint { font-size: 13.5px; color: var(--muted); margin-top: 6px; }
  .pass-wrap { position: relative; }
  .pass-wrap .input { padding-right: 44px; }
  .eye-btn {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
    width: 40px; height: 40px; border: none; background: transparent; cursor: pointer;
    border-radius: var(--radius-sm); opacity: 0.75; color: var(--muted);
    display: inline-flex; align-items: center; justify-content: center;
  }
  .eye-btn:hover { opacity: 1; background: rgba(148, 163, 184, 0.15); }
  .eye-btn[aria-pressed="true"] { opacity: 1; color: var(--cyan); }

  /* 卡片 / 徽章 / 表格 */
  /* 全浅色卡片：白色底 + 浅描边 + 克制阴影 */
  .card {
    background: #FFFFFF;
    border: 1px solid #E2E8F0;
    border-radius: var(--radius); padding: var(--sp-5);
    box-shadow: 0 8px 24px rgba(20,35,59,0.05);
  }
  .tag-pill {
    display: inline-block; align-self: flex-start;
    padding: 4px 10px; border-radius: var(--radius-pill); font-size: 12.5px; font-weight: 700;
    color: var(--eyebrow); background: #EAF2FF;
  }
  .badge { padding: 2px 8px; border-radius: var(--radius-pill); font-size: 12px; font-weight: 600; }
  .badge-pub { background: rgba(22, 163, 74, 0.12); color: var(--emerald); }
  .badge-draft { background: rgba(148, 163, 184, 0.15); color: var(--muted); }
  table { width: 100%; border-collapse: collapse; font-size: 14.5px; }
  th, td { padding: 10px 8px; border-bottom: 1px solid var(--border); text-align: left; }
  th { color: var(--muted); font-weight: 600; }
  .toast {
    position: fixed; top: 18px; z-index: 100;
    background: #2563EB; color: #FFFFFF; font-weight: 700; font-size: 13.5px;
    padding: 10px 18px; border-radius: var(--radius-pill); display: none;
    box-shadow: 0 8px 24px rgba(20, 35, 59, 0.22);
  }
  .icon { width: 18px; height: 18px; flex: none; vertical-align: -3px; }
  .icon-sm { width: 15px; height: 15px; }

  @media (max-width: 900px) {
    .grid-3 { grid-template-columns: minmax(0,1fr); }
    .grid-2 { grid-template-columns: minmax(0,1fr); }
  }
`;

// 内联 SVG 图标（stroke=currentColor），替代 emoji 图标，跨平台一致。
const ICON_PATHS = {
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  pen: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 13h6"/><path d="M9 17h6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="m4.9 4.9 2.1 2.1"/><path d="m17 17 2.1 2.1"/><path d="M2 12h3"/><path d="M19 12h3"/><path d="m4.9 19.1 2.1-2.1"/><path d="m17 7 2.1-2.1"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/><path d="M9 17h6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M9.9 4.24A9.5 9.5 0 0 1 12 4c6.5 0 10 8 10 8a13.2 13.2 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>',
  bolt: '<path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5Z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="14" width="4" height="7" rx="2"/><rect x="18" y="14" width="4" height="7" rx="2"/><path d="M20 21a3 3 0 0 1-3 3h-3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
};

function icon(name, cls = 'icon') {
  const paths = ICON_PATHS[name] || '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}

// 404 页：与全站全浅色令牌对齐
function renderNotFoundPage(message = '页面未找到') {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>404 ${message}</title>
  <style>${BASE_CSS}
    body { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: var(--sp-5);
      background: var(--bg); }
    .not-found { text-align: center; max-width: 440px; }
    .not-found .code { font-size: 72px; font-weight: 800; letter-spacing: -0.03em; color:#2563EB; }
    .not-found h1 { font-size: 22px; margin: var(--sp-2) 0; }
    .not-found p { color: var(--muted); margin-bottom: var(--sp-5); }
  </style>
</head>
<body>
  <main id="main-content" tabindex="-1" class="not-found">
    <div class="code" aria-hidden="true">404</div>
    <h1>${message}</h1>
    <p>你访问的页面不存在或已被移动。</p>
    <div class="row" style="justify-content:center;">
      <a href="/" class="btn btn-primary">返回首页</a>
      <a href="/insights" class="btn btn-ghost">GEO 知识库</a>
    </div>
  </main>
</body>
</html>`;
}

module.exports = { BASE_CSS, icon, renderNotFoundPage };
