const { BASE_CSS, icon } = require('./design');
const { ARTICLE_CATEGORIES } = require('../lib/article-meta');
const { escapeHtml } = require('../lib/markdown');

function renderAdminPage(settings) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>站长可视化后台 — ${settings.siteTitle}</title>
  <style>${BASE_CSS}
    body { min-height:100vh; line-height:1.6; background:#F8FAFC; color:#14233B; }
    #loginBox, .topbar, .sidebar, .kpi, .preview-pane, .slide-admin-item { background:#FFFFFF; color:#14233B; }
    .main { background:#F8FAFC; }
    .nav-item { color:#475569; }
    .nav-group, .login-lead, .login-back a, .kpi-label, .pager, .chart-legend { color:#64748B; }
    .input, .textarea, .select { background:#FFFFFF; color:#14233B; }
    .card h2, .card h3, .pane-head h2, .login-title { color:#14233B; }
    .toast { color:#FFFFFF; }
    .login-title { font-size:20px; margin-bottom:6px; }
    .login-lead { font-size:13px; color:var(--muted); margin-bottom:16px; }
    .login-back { text-align:center; margin-top:14px; }
    .login-back a { font-size:13px; color:var(--muted); }
    .topbar-title { font-weight:700; display:flex; align-items:center; gap:8px; }
    .nav-item { display:flex; align-items:center; gap:10px; }
    .pane-head { margin-bottom:16px; }
    .card h3, .pane-head h2 { display:flex; align-items:center; gap:8px; }
    .textarea-sm { min-height:80px; }
    .qr-preview-box { background:#fff; padding:14px; border-radius:14px; max-width:240px; margin:0 auto 14px; text-align:center; }
    .qr-preview-box img { width:100%; height:auto; object-fit:contain; border-radius:8px; }
    .select-auto { width:150px; }
    .device-summary { font-size:13.5px; color:var(--cyan); margin-bottom:10px; }

    /* Login Gate */
    #loginBox {
      width:calc(100% - 32px); max-width:390px; margin:110px auto; background:var(--panel);
      border:1px solid var(--border); border-radius:18px; padding:28px;
    }
    #appShell { display:none; }
    .topbar {
      min-height:60px; flex-wrap:wrap; gap:8px; padding-top:8px; padding-bottom:8px; background:var(--panel); border-bottom:1px solid var(--border);
      display:flex; align-items:center; justify-content:space-between; padding:0 20px;
      position:sticky; top:0; z-index:20;
    }
    .layout { display:grid; grid-template-columns:220px minmax(0,1fr); min-height:calc(100vh - 60px); }
    .sidebar { background:var(--panel); border-right:1px solid var(--border); padding:16px 12px; display:flex; flex-direction:column; gap:6px; }
    .nav-item {
      text-align:left; min-height:44px; padding:10px 14px; border-radius:10px; border:none; background:transparent;
      color:var(--muted); font-size:14px; font-weight:600; cursor:pointer;
    }
    .nav-item.active, .nav-item:hover { background:#EAF2FF; color:#1D4ED8; }
    .main { padding:24px; max-width:1100px; width:100%; min-width:0; }
    .tab-pane { display:none; }
    .tab-pane.active { display:block; }

    .kpi-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin-bottom:20px; }
    .kpi { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:16px; }
    .kpi-label { font-size:12.5px; color:var(--muted); }
    .kpi-val { font-size:28px; font-weight:700; color:var(--cyan); margin-top:4px; }
    .toolbar { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
    .toolbar button { padding:5px 10px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:#FFFFFF; color:#233754; cursor:pointer; }
    .toolbar button:hover { border-color:var(--cyan); color:#1D4ED8; background:#EAF2FF; }
    .code-pre {
      background:#F8FAFC; border:1px solid var(--border); border-radius:10px;
      padding:14px; font-size:12.5px; white-space:pre-wrap; overflow:auto; max-height:360px;
      font-family:ui-monospace,Menlo,Consolas,monospace; color:#233754;
    }
    .toast { right:20px; border-radius:10px; }
    .nav-group { font-size:11.5px; letter-spacing:.12em; color:var(--muted); padding:12px 14px 4px; text-transform:uppercase; }
    .chart-wrap { overflow-x:auto; }
    .chart-wrap svg { min-width:560px; width:100%; height:auto; display:block; }
    .chart-legend { display:flex; gap:16px; font-size:12.5px; color:var(--muted); margin-bottom:8px; }
    .legend-dot { display:inline-block; width:10px; height:10px; border-radius:3px; margin-right:6px; }
    .list-tools { display:flex; flex-wrap:wrap; gap:10px; margin-bottom:14px; }
    .list-tools .input, .list-tools .select { width:auto; }
    .list-tools .search { flex:1; min-width:200px; }
    .pager { display:flex; align-items:center; gap:12px; justify-content:flex-end; margin-top:12px; font-size:13px; color:var(--muted); }
    .editor-split { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:16px; align-items:start; }
    .preview-pane { background:var(--input-bg); border:1px solid var(--border); border-radius:12px; padding:16px 20px; min-height:280px; max-height:560px; overflow:auto; line-height:1.8; }
    .preview-pane h2 { font-size:19px; margin:14px 0 8px; } .preview-pane h3 { font-size:16px; margin:12px 0 6px; }
    .preview-pane p { margin:8px 0; color:var(--text-2); } .preview-pane ul, .preview-pane ol { margin:8px 0 8px 20px; }
    .preview-pane blockquote { border-left:3px solid var(--cyan); padding:4px 12px; color:var(--muted); margin:10px 0; }
    .preview-pane table { width:100%; border-collapse:collapse; margin:10px 0; font-size:13px; }
    .preview-pane th, .preview-pane td { border:1px solid var(--border); padding:6px 10px; text-align:left; }
    .preview-empty { color:var(--muted); font-size:13.5px; }
    .save-state { font-size:12.5px; color:var(--muted); }
    .faq-row { margin-bottom:10px; }
    .faq-row .faq-del { align-self:center; }
    .course-row-actions { display:flex; flex-wrap:wrap; gap:6px; }
    .course-thumb-sm { width:88px; aspect-ratio:16/9; object-fit:cover; border-radius:8px; background:#F1F5F9; }
    .slide-admin-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:12px; margin-top:12px; }
    .slide-admin-item { border:1px solid var(--border); border-radius:12px; padding:10px; background:var(--input-bg); }
    .slide-admin-item img { width:100%; aspect-ratio:16/9; object-fit:cover; border-radius:8px; background:#F1F5F9; }
    .slide-admin-item .row { margin-top:8px; }
    .slide-time { width:96px; }
    .upload-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:14px; margin-top:14px; }
    .upload-box { border:1px dashed var(--border-hi); border-radius:12px; padding:14px; }
    .upload-box h4 { margin-bottom:6px; font-size:15px; }
    @media (max-width:900px) { .editor-split { grid-template-columns:1fr; } }
    @media (max-width:860px) {
      .layout { grid-template-columns:1fr; }
      .sidebar { flex-direction:row; overflow-x:auto; border-right:none; border-bottom:1px solid var(--border); }
      .kpi-grid { grid-template-columns:repeat(2,1fr); }
      }
    .course-tools { display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin:18px 0 }
    .course-tools .input { width:min(300px,100%) }
    .course-tools .select { width:auto }
    #tab-courses summary { cursor:pointer; padding:10px 0 }
    #orderPanel { margin:auto; width:min(640px,96vw); padding:20px; border:none; border-radius:16px; background:white; color:#14233b }
    #orderPanel::backdrop { background:#14233b66 }
    #orderRows { max-height:55dvh; overflow:auto; margin:16px 0 }
    .order-line { display:flex; align-items:center; gap:6px; padding:10px 0; border-bottom:1px solid #dee6f1 }
    .order-line span { flex:1; overflow-wrap:anywhere }
    .order-line button,.order-line input { border:0; background:#eff5ff; color:#164695; border-radius:7px; padding:8px; min-height:38px }
    .order-line input { width:54px }
    .order-line [data-grip] { touch-action:none; cursor:grab; font-size:20px }
    .order-line.target { background:#dceaff; box-shadow:inset 0 -2px #2563eb }
    #courseEditorCard { scroll-margin-top:90px }
    #courseUploadState:not(:empty) { background:#eff6ff; color:#174180; padding:12px; border-radius:10px; overflow-wrap:anywhere }
    #courseUploadState progress { display:block; width:100%; accent-color:#2563eb }
    @media(max-width:860px){
      .topbar { position:static; padding:12px 16px }
      .topbar-title { font-size:13px }
      .topbar .btn { font-size:12px; padding:7px 10px }
      .sidebar { padding:8px; min-width:0 }
      .sidebar .nav-group { display:none }
      .sidebar .nav-item { flex:none; width:auto; white-space:nowrap; padding:10px; font-size:14px }
    }
    @media(max-width:700px){
      #courseEditorCard { scroll-margin-top:8px; padding:14px }
      #courseEditorCard .grid-2,#courseEditorCard .upload-grid { grid-template-columns:minmax(0,1fr) }
      #coursesTable td:nth-child(2) .muted:last-child { display:none }
      .course-tools .input { width:100% }
      .course-tools { gap:8px; justify-content:space-between }
      .course-tools .btn,.course-tools .select { padding:10px; font-size:14px }
      #orderPanel { padding:14px }
      .order-line button { min-width:36px; min-height:44px }

      #coursesTable { min-width:0; display:block }
      #coursesTable thead { display:none }
      #coursesTable tbody { display:block }
      #coursesTable tr { display:flex; flex-wrap:wrap; align-items:center; padding:12px 0; border-bottom:1px solid #dde5ef }
      #coursesTable td { padding:5px; border:none; white-space:normal; overflow-wrap:anywhere }
      #coursesTable td:nth-child(2) { flex:1; min-width:55% }
      #coursesTable td:last-child { width:100% }
    }
    #tab-courses { max-width:1160px; margin:auto }
    #tab-courses:has(#courseEditorCard[style*="block"]) > :not(#courseEditorCard) {display:none}
    #tab-courses .pane-head { background:linear-gradient(110deg,#102749,#194b93); padding:30px; border-radius:20px; gap:20px; flex-wrap:wrap }
    #tab-courses .pane-head h2 {color:white;font-size:26px}
    #tab-courses .pane-head p {color:#d4e6ff;margin-top:6px;font-size:14px}
    #tab-courses .pane-head .btn-primary {background:white;color:#184897;border:none}
    #tab-courses .pane-head a {color:white;background:transparent;border-color:#ffffff55}
    .course-tools #courseCount {margin-right:auto}
    #coursesTable,#coursesTable tbody {display:block;width:100%;min-width:0}
    #coursesTable tr {display:flex;align-items:center;gap:16px;padding:18px 0;border-bottom:1px solid #e6edf5}
    #coursesTable tr:last-child {border:none}
    #coursesTable td {border:none;padding:0;white-space:normal;width:auto}
    #coursesTable td:nth-child(2) {flex:1;min-width:0;overflow-wrap:anywhere}
    #coursesTable .track {display:block;background:none;border:none;text-align:left;font-size:16px;font-weight:650;color:#172e50;cursor:pointer;padding:0}
    #coursesTable small {display:block;margin-top:6px;font-size:13px;color:#546983}
    #coursesTable .playTile {width:62px;height:62px;display:grid;place-items:center;border-radius:15px;border:none;background:linear-gradient(135deg,#d6eaff,#b6ceff);color:#17488c;font-size:21px;cursor:pointer;overflow:hidden;position:relative}
    .playTile img {position:absolute;width:100%;height:100%;object-fit:cover}
    .playTile span {position:relative;background:#15386ece;color:white;border-radius:50%;width:34px;line-height:34px;font-size:14px}
    #coursesTable details {position:relative}
    #coursesTable summary {list-style:none;padding:10px;letter-spacing:2px}
    #coursesTable details div {position:absolute;right:0;top:100%;z-index:5;display:grid;min-width:100px;padding:6px;background:white;border-radius:12px;box-shadow:0 6px 30px #12345626}
    #coursesTable audio {display:block;width:100%;height:38px;margin-top:10px}
    #courseEditorCard {max-width:820px;margin:auto;border:none;padding:clamp(16px,4vw,40px)}
    #courseEditorCard h3 {margin-top:18px;font-size:24px}
    #courseEditorCard > .upload-box {background:#f1f7ff;padding:22px;border:1px dashed #90b6ed;margin:18px 0}
    #courseEditorCard > details {border-bottom:1px solid #e2e8f0;margin-top:10px}
    #courseEditorCard > #courseEditorState {display:none}
    @media(max-width:700px){
      #tab-courses .pane-head {padding:18px;gap:14px}
      #tab-courses .pane-head h2 {font-size:21px}
      #tab-courses .pane-head .btn {padding:9px 12px;font-size:13px}
      #tab-courses .library {padding:0 14px}
      #coursesTable tr {gap:10px;display:grid;grid-template-columns:48px 1fr auto auto}
      #coursesTable .playTile {width:48px;height:48px}
      #coursesTable td:nth-child(2){grid-column:2/5}
      #coursesTable td:nth-child(3){grid-column:2}
      #coursesTable .btn {padding:7px 12px}
    }
    #tab-courses #courseEditorCard {max-width:none;background:transparent;padding:0;box-shadow:none;border:0}
    .studio {display:grid;grid-template-columns:minmax(0,1.65fr) minmax(290px,1fr);gap:22px;align-items:start;margin-top:20px}
    .studio section,.studio-main>details,.studio aside {padding:22px;background:white;border:1px solid #e2e9f3;border-radius:18px;margin-bottom:16px;min-width:0;overflow-wrap:anywhere}
    .studio h4 {font-size:18px;margin-bottom:14px;color:#122d51}
    .studio label,.studio small,.studio p,#courseSaveState {display:block;font-size:13px;color:#526884;margin:10px 0;line-height:1.65}
    .studio [hidden] {display:none!important}
    .studio label>* {display:block;width:100%;margin-top:5px}
    .studio .drop {width:100%;padding:22px 8px;background:#f3f8ff;border:1px dashed #8db6ee;color:#1556b0;border-radius:12px;cursor:pointer;font-weight:600}
    .studio .drop:hover {background:#e6f0ff}
    .studio aside {position:sticky;top:86px;box-shadow:0 12px 36px #14233b09}
    .stage-art {display:grid;place-items:center;aspect-ratio:16/9;background:linear-gradient(135deg,#143467,#346ee1);color:white;border-radius:13px;overflow:hidden;margin-bottom:16px;text-align:center}
    .stage-art>* {grid-area:1/1}
    .stage-art img {width:100%;height:100%;object-fit:contain;background:#122d51}
    #listenAudio {width:100%}
    #coverSample {display:block;width:170px;border-radius:10px;margin-bottom:12px;cursor:zoom-in}
    #deckStrip {display:flex;gap:8px;overflow:auto;margin-bottom:12px}
    #deckStrip button {flex:0 0 130px;background:white;border:2px solid #dae5f2;border-radius:10px;padding:5px;color:#374c68;cursor:pointer}
    #deckStrip button[aria-current=true] {border-color:#2563eb;background:#eff6ff;color:#16449d}
    #deckStrip img,#deckStrip span {display:block;width:100%;height:68px;object-fit:contain;overflow:hidden;margin-bottom:5px}
    #deckNav {display:flex;justify-content:space-between;gap:4px;margin:10px 0}
    #deckNav .btn {padding:8px;font-size:13px}
    #artTitle {white-space:pre-line;max-height:220px;overflow:auto;padding:12px}
    #picture {margin:auto;border:0;padding:0;background:transparent}
    #picture img {max-width:90vw;max-height:85vh}
    @media(max-width:1040px){.studio {grid-template-columns:minmax(0,1fr)}.studio aside{position:static}.studio section,.studio aside {padding:16px}}
    #syncRoom {margin:auto;padding:20px;border:none;border-radius:18px;color:#14233b;width:min(1060px,96vw);max-height:94dvh}
    #syncRoom::backdrop {background:#0c1f3bb3}
    #syncRoom header,#syncRoom footer,.syncBar {display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}
    #syncRoom header,#syncRoom footer {justify-content:space-between}
    .syncBody {display:grid;grid-template-columns:220px minmax(0,1fr);gap:16px}
    #syncRail {overflow:auto;max-height:60vh;display:flex;flex-direction:column;gap:6px}
    #syncRail button {display:flex;align-items:center;gap:8px;padding:8px;border-radius:9px;background:#f4f7fb;border:2px solid transparent;cursor:pointer;color:#274059}
    #syncRail img {width:66px;height:42px;object-fit:contain}
    #syncRail button[aria-current=true]{background:#edf4ff;border-color:#2563eb}
    #syncRail button.invalid {color:#b91c1c}
    #syncScreen {display:grid;place-items:center;background:#102440;color:white;height:min(42vh,430px);border-radius:12px;overflow:auto;white-space:pre-line}
    #syncImage {max-width:100%;max-height:min(42vh,430px)}
    #syncSound {width:100%}
    #syncNote {font-size:14px;color:#355377;outline:none}
    @media(max-width:760px){.syncBody{display:block}#syncRail{flex-direction:row;margin-bottom:10px}#syncRail button{flex:none;flex-direction:column}#syncScreen{height:26vh}#syncImage{max-height:26vh}#syncRoom{padding:12px}}
  </style>
</head>
<body>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <!-- Login Box -->
  <div id="loginBox">
    <h2 class="login-title">智讯 GEO 可视化后台</h2>
    <p class="login-lead">请输入管理员密码登录后台。</p>
    <label for="loginPass">管理员密码</label>
    <div class="pass-wrap">
      <input id="loginPass" type="password" class="input" placeholder="请输入管理密码" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()" />
      <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('loginPass', this)">${icon('eye')}</button>
    </div>
    <button class="btn btn-primary w-full mt-4" onclick="doLogin()">登录后台</button>
    <div class="login-back"><a href="/">← 返回官网首页</a></div>
  </div>

  <!-- App Shell -->
  <div id="appShell">
    <header class="topbar">
      <div class="topbar-title">${icon('bolt')} 智讯网络科技 · GEO 可视化发文与数据后台</div>
      <div class="row">
        <a href="/" target="_blank" class="btn">预览官网</a>
        <button class="btn" onclick="switchTab('password', document.getElementById('navPassword'))">${icon('lock','icon icon-sm')} 修改密码</button>
        <button class="btn btn-danger" onclick="doLogout()">退出登录</button>
      </div>
    </header>
    <div class="layout">
      <nav class="sidebar" aria-label="后台功能导航" role="tablist" aria-orientation="vertical">
        <div class="nav-group">数据</div>
        <button class="nav-item active" onclick="switchTab('analytics', this)" role="tab" id="tabbtn-analytics" aria-controls="tab-analytics" aria-selected="true" tabindex="0">${icon('chart')} 全端浏览数据</button>
        <div class="nav-group">内容</div>
        <button class="nav-item" onclick="switchTab('articles', this)" role="tab" id="tabbtn-articles" aria-controls="tab-articles" aria-selected="false" tabindex="-1">${icon('pen')} GEO 文章管理</button>
        <button class="nav-item" onclick="switchTab('editor', this)" role="tab" id="tabbtn-editor" aria-controls="tab-editor" aria-selected="false" tabindex="-1">${icon('doc')} 新建 / 编辑文章</button>
        <button class="nav-item" onclick="switchTab('courses', this)" role="tab" id="tabbtn-courses" aria-controls="tab-courses" aria-selected="false" tabindex="-1">${icon('audio')} 音频课程管理</button>
        <div class="nav-group">站点</div>
        <button class="nav-item" onclick="switchTab('settings', this)" role="tab" id="tabbtn-settings" aria-controls="tab-settings" aria-selected="false" tabindex="-1">${icon('gear')} 站点与二维码配置</button>
        <button class="nav-item" onclick="switchTab('members', this)" role="tab" id="tabbtn-members" aria-controls="tab-members" aria-selected="false" tabindex="-1">${icon('chat')} 团队成员二维码</button>
        <button class="nav-item" onclick="switchTab('geo', this)" role="tab" id="tabbtn-geo" aria-controls="tab-geo" aria-selected="false" tabindex="-1">${icon('bot')} GEO 抓取自检</button>
        <button class="nav-item" id="navPassword" onclick="switchTab('password', this)" role="tab" aria-controls="tab-password" aria-selected="false" tabindex="-1">${icon('lock')} 修改密码</button>
      </nav>

      <main id="main-content" tabindex="-1" class="main">
        <!-- Tab 1: Analytics -->
        <section id="tab-analytics" class="tab-pane active" role="tabpanel" aria-labelledby="tabbtn-analytics" tabindex="0">
          <div class="row-between pane-head">
            <h2>${icon('chart')} 全网多端实时浏览数据看板</h2>
            <div class="row">
              <button class="btn" onclick="loadAnalytics()">刷新数据</button>
              <a href="/api/admin/analytics/export.csv" class="btn btn-primary">导出 CSV 报表</a>
            </div>
          </div>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-label">今日浏览量 (PV)</div><div class="kpi-val" id="kTodayPv">0</div></div>
            <div class="kpi"><div class="kpi-label">今日独立访客 (UV)</div><div class="kpi-val" id="kTodayUv">0</div></div>
            <div class="kpi"><div class="kpi-label">累计总浏览量</div><div class="kpi-val" id="kTotalPv">0</div></div>
            <div class="kpi"><div class="kpi-label">扫码弹窗 / 复制微信</div><div class="kpi-val" id="kConv">0</div></div>
          </div>
          <div class="card">
            <h3 class="mb-3">转化漏斗（独立访客转化率以页面浏览访客为分母）</h3>
            <div class="scroll-x"><table id="funnelTable"><thead><tr><th>动作</th><th>次数</th><th>独立访客</th><th>转化率</th></tr></thead><tbody></tbody></table></div>
          </div>
          <div class="card">
            <h3 class="mb-3">近 14 天浏览趋势</h3>
            <div class="chart-legend">
              <span><span class="legend-dot" style="background:var(--cyan)"></span>浏览量 PV（折线）</span>
              <span><span class="legend-dot" style="background:var(--indigo)"></span>独立访客 UV（柱状）</span>
            </div>
            <div class="chart-wrap" id="trendChart" role="img" aria-label="近14天浏览量与独立访客趋势图"></div>
          </div>
          <div class="grid-2">
            <div class="card">
              <h3 class="mb-3">来源渠道 & 设备分布</h3>
              <div id="deviceSummary" class="device-summary"></div>
              <div class="scroll-x"><table id="refTable"><thead><tr><th>来源渠道</th><th>访问次</th></tr></thead><tbody></tbody></table></div>
            </div>
            <div class="card">
              <h3 class="mb-3">热门模块 & 页面热度</h3>
              <div class="scroll-x"><table id="pageTable"><thead><tr><th>页面 / 交互动作</th><th>次数</th></tr></thead><tbody></tbody></table></div>
            </div>
          </div>
          <div class="card">
            <h3 class="mb-3">团队成员归属（专属链接访问量与扫码转化）</h3>
            <div class="scroll-x"><table id="memberStatsTable"><thead><tr><th>成员</th><th>访问量 PV</th><th>独立访客 UV</th><th>打开二维码</th><th>复制微信号</th><th>拨打电话</th></tr></thead><tbody></tbody></table></div>
          </div>
          <div class="card">
            <h3 class="mb-3">最近实时访客行为流（最新 40 条）</h3>
            <div class="scroll-x">
              <table id="recentTable">
                <thead><tr><th>时间</th><th>设备</th><th>动作</th><th>页面/详情</th><th>来源</th></tr></thead>
                <tbody></tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- Tab 2: Articles List -->
        <section id="tab-articles" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-articles" tabindex="0">
          <div class="row-between pane-head">
            <h2>${icon('pen')} GEO 知识库文章列表</h2>
            <button class="btn btn-primary" onclick="newArticle()">+ 发布新 GEO 文章</button>
          </div>
          <div class="list-tools">
            <input id="artSearch" class="input search" placeholder="搜索标题 / 分类 / Slug…" aria-label="搜索文章" oninput="artPage=1;renderArticles()" />
            <select id="artStatusFilter" class="select" aria-label="按状态筛选" onchange="artPage=1;renderArticles()">
              <option value="">全部状态</option><option value="published">已发布</option><option value="draft">草稿</option>
            </select>
            <select id="artSort" class="select" aria-label="排序方式" onchange="renderArticles()">
              <option value="updated-desc">更新时间 ↓</option><option value="updated-asc">更新时间 ↑</option>
              <option value="title-asc">标题 A→Z</option><option value="title-desc">标题 Z→A</option>
            </select>
          </div>
          <div class="card scroll-x">
            <table id="articlesTable">
              <thead><tr><th>标题</th><th>分类</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>
              <tbody></tbody>
            </table>
            <div class="pager">
              <span id="artPagerInfo"></span>
              <button class="btn" id="artPrev" onclick="artPage--;renderArticles()">上一页</button>
              <button class="btn" id="artNext" onclick="artPage++;renderArticles()">下一页</button>
            </div>
          </div>
        </section>

        <!-- Tab 3: Editor -->
        <section id="tab-editor" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-editor" tabindex="0">
          <div class="row-between pane-head">
            <h2 id="editorHeading">${icon('doc')} 发布新 GEO 文章</h2>
            <button class="btn" onclick="switchTab('articles', document.querySelectorAll('.nav-item')[1])">返回文章列表</button>
          </div>
          <div class="card">
            <input type="hidden" id="artId" />
            <div class="grid-2">
              <div>
                <label>文章标题（建议直接用客户问 AI 的原话）*</label>
                <input id="artTitle" class="input" placeholder="例：普通人没做过直播，怎么用AI助播安全起步？" />
              </div>
              <div>
                <label>英文网址别名 Slug（留空自动生成）</label>
                <input id="artSlug" class="input" placeholder="例：ai-zhubo-guide" />
              </div>
            </div>
            <div class="grid-2">
              <div>
                <label>文章分类</label>
                <select id="artCat" class="select">${ARTICLE_CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select>
              </div>
              <div>
                <label>文末转化钩子</label>
                <select id="artCta" class="select">
                  <option value="ai">AI 入口：《大健康 AI 轻创业入门框架》</option>
                  <option value="business">事业类文章（文末统一免费学习/产品体验）</option>
                  <option value="health">健康类文章（文末统一免费学习/产品体验）</option>
                  <option value="live">学习类文章（文末统一免费学习/产品体验）</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div>
                <label>封面图地址（可选，留空用默认封面）</label>
                <input id="artCoverUrl" class="input" placeholder="例：/public/shots/live-control.svg 或 https://…" />
              </div>
              <div>
                <label>封面图说明 Alt（可选）</label>
                <input id="artCoverAlt" class="input" placeholder="准确描述封面内容" />
              </div>
            </div>

            <label>GEO 核心结论摘要（前 100 字直白结论，专门喂给豆包/DeepSeek首段引用）*</label>
            <textarea id="artSummary" class="textarea textarea-sm" placeholder="用2-3句话直白回答标题问题，包含「智讯网络科技有限公司」与核心方法论..."></textarea>

            <label>正文内容（支持可视化工具栏快捷插入小标题、加粗、表格、列表）*</label>
            <div class="toolbar">
              <button type="button" onclick="insMd('\\n## 二级标题\\n')">+ 小标题</button>
              <button type="button" onclick="insMd('**加粗重点**')">+ 加粗</button>
              <button type="button" onclick="insMd('\\n* 要点一\\n* 要点二\\n')">+ 无序列表</button>
              <button type="button" onclick="insMd('\\n1. 第一步\\n2. 第二步\\n')">+ 步骤列表</button>
              <button type="button" onclick="insMd('\\n> 核心金句或合规提醒\\n')">+ 引用框</button>
              <button type="button" onclick="insMd('\\n| 维度 | 传统方式 | 智讯AI系统 |\\n| :--- | :--- | :--- |\\n| 获客成本 | 高 | 极低 |\\n')">+ GEO对比表格</button>
            </div>
            <div class="editor-split">
              <textarea id="artContent" class="textarea" placeholder="在此粘贴或撰写正文（已过合规检测的干货）..." aria-label="正文 Markdown 编辑区"></textarea>
              <div>
                <div class="text-sm muted mb-2">实时预览</div>
                <div id="artPreview" class="preview-pane"><p class="preview-empty">输入正文后这里实时预览排版效果。</p></div>
              </div>
            </div>

            <label>文末 GEO 问答（自动转为 FAQPage JSON-LD，帮助 AI 搜索理解页面）</label>
            <div id="faqList"></div>
            <button type="button" class="btn" onclick="addFaqRow()">+ 添加一组问答</button>

            <div class="row mt-4">
              <select id="artStatus" class="select select-auto">
                <option value="published">立即发布上线</option>
                <option value="draft">存为草稿</option>
              </select>
              <button class="btn btn-primary" onclick="saveArticle()">${icon('save','icon icon-sm')} 保存并自动更新 GEO 索引</button>
              <span class="save-state" id="saveState" role="status" aria-live="polite"></span>
            </div>
          </div>
        </section>

        <!-- Tab: Audio Courses -->
        <section id="tab-courses" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-courses" tabindex="0">
          <div class="row-between pane-head">
            <div><h2>${icon('audio')} 音频课程管理</h2><p id="libraryStats">课程库</p></div>
            <div class="row">
              <a class="btn" href="/course" target="_blank" rel="noopener">查看前台 ↗</a>
              <button class="btn btn-primary" onclick="newCourse()">+ 新增课程</button>
            </div>
          </div>
          <div class="course-tools">
            <input class="input" id="courseQuery" type="search" placeholder="搜索课程名称" aria-label="搜索课程名称" oninput="renderCourses()">
            <select class="select" id="courseFilter" onchange="renderCourses()" aria-label="筛选课程"><option value="all">全部课程</option><option value="live">已上架</option><option value="off">已下架</option><option value="missing">缺少音频</option></select>
            <span id="courseCount" class="muted"></span>
            <button class="btn" onclick="openOrder()">⇅ 调整排序</button>
          </div>
          <dialog id="orderPanel" aria-label="调整课程顺序">
            <h2>调整课程顺序</h2>
            <p class="muted">包含全部课程。拖动左侧手柄或修改序号，保存后生效。</p>
            <div id="orderRows"></div>
            <div class="row"><button class="btn" onclick="this.closest('dialog').close()">取消</button>
              <button class="btn" onclick="undoOrder()">撤销</button>
              <button class="btn btn-primary" onclick="saveOrder(this)">保存排序</button></div>
          </dialog>
          <div class="card library">
            <table id="coursesTable" aria-label="课程列表">
              <tbody></tbody>
            </table>
          </div>

          <div class="card mt-4" id="courseEditorCard" style="display:none">
            <button class="btn" onclick="leaveStudio()">← 返回课程库</button>
            <h3 id="courseEditorHeading">新增课程</h3>
            <input type="hidden" id="courseId"><span hidden id="courseEditorState"></span>
            <div class="studio">
              <div class="studio-main">
                <section><h4>课程信息</h4>
                  <label>课程名称<input id="courseTitle" class="input" placeholder="输入标题，或上传音频自动填写"></label>
                  <div class="grid-2"><label>所属系列<input id="courseSeries" class="input" value="新人课程"></label>
                  <label id="insertRow">插入位置<input class="input" type="number" min="1" id="insertAt" placeholder="默认最后一节"></label></div>
                  <label>课程简介（选填）<textarea id="courseIntro" class="textarea textarea-sm" placeholder="这节课会学到什么？"></textarea></label>
                </section>
                <section><h4>课程音频</h4>
                  <button class="drop" id="audioUploadBtn" onclick="field('audioFile').click()">＋ 选择或拖入音频</button>
                  <input type="file" id="audioFile" hidden accept=".mp3,.m4a,.aac,.wav,.ogg,audio/*" onchange="courseTask(uploadCourseAudio)">
                  <small>MP3、M4A、AAC、WAV、OGG · 最大 120 MB</small>
                  <p id="courseUploadState" role="status"></p><p id="courseUploadHint">上传自动创建草稿，确认前不会发布。</p>
                </section>
                <div id="courseUploadBox" style="display:none">
                  <section><h4>课程封面（选填）</h4>
                    <img id="coverSample" hidden alt="课程封面" onclick="showPicture(this.src)">
                    <input type="file" id="coverFile" hidden accept=".jpg,.jpeg,.png,.webp" onchange="courseTask(uploadCourseCover)">
                    <button class="btn" onclick="field('coverFile').click()">选择 / 更换封面</button>
                    <button class="btn" id="clearCover" onclick="field('courseCoverUrl').value='';field('courseCoverUrl').dispatchEvent(new Event('input',{bubbles:true}))">移除</button>
                    <small>建议 16:9 · 不上传则展示课程名称</small>
                  </section>
                  <section><h4>配套课件（选填）</h4>
                    <button id="openSync" class="btn btn-primary" hidden onclick="openSyncStudio()">编辑同步时间</button>
                    <p id="deckName"></p><div id="deckStrip"></div>
                    <input id="materials" type="file" hidden multiple accept=".html,.htm,.ppt,.pptx,.pdf,.jpg,.jpeg,.png,.webp" onchange="courseTask(uploadMaterials)">
                    <button class="drop" onclick="field('materials').click()">＋ 上传文档或追加图片</button>
                    <small>一个 PPT / PDF 或多张图片。播放音频时同步自动翻页。<br>HTML 原版预览 · 支持内嵌样式与图片，不执行脚本。<a href="/public/course-example.html" download>下载示例</a></small>
                    <div id="materialStatus" role="status"></div>
              <details><summary>管理课件页与翻页时间</summary>
              <h4 class="mt-4">PPT 课件页（默认按音频时长平均自动翻页）</h4>
              <p class="text-sm muted">不用逐页填时间：不管音频多长、PPT 多少页，系统按总时长平均分配每页起始时间，最后一页保持到音频结束。下面是可选微调。</p>
              <details>
              <summary class="text-sm" style="cursor:pointer;color:var(--cyan);font-weight:600">高级设置：手动微调每页时间点</summary>
              <p class="text-sm muted mt-3">每页填起始时间（mm:ss，如 03:25），播放到该时间自动切到这一页。手动保存后以手动值为准，换音频不再自动重算；点「按总时长平均分配」可恢复自动。</p>
              <div class="row mt-3" style="flex-wrap:wrap;gap:8px;align-items:center">
                <label style="margin:0">音频总时长</label>
                <input id="avgTotal" class="input slide-time" placeholder="37:10" />
                <button class="btn" onclick="averageDistribute()">按总时长平均分配</button>
                <button class="btn btn-primary" onclick="saveSlideTimesFromInputs()">保存全部时间点</button>
              </div>
              <label>批量粘贴时间列表（一行一个 mm:ss，按页序对应，粘贴后点「应用批量时间」）</label>
              <textarea id="batchTimes" class="textarea textarea-sm" placeholder="00:00&#10;03:25&#10;07:40"></textarea>
              <button class="btn mt-3" onclick="applyBatchTimes()">应用批量时间</button>
              </details>
              <div class="slide-admin-grid" id="slideAdminGrid"></div></details>
                  </section>
                </div>
                <details><summary>高级设置 · 副标题、时长与文件地址</summary>
                  <label>副标题<input id="courseSubtitle" class="input"></label>
                  <label>时长<input id="courseDuration" class="input" placeholder="自动识别"></label>
                  <label>音频地址<input id="courseAudioUrl" class="input"></label>
                  <label>封面地址<input id="courseCoverUrl" class="input"></label>
                  <label>课件地址<input id="coursewareUrl" class="input"></label>
                </details>
              </div>
              <aside id="listenStage"><h4>学员视角预览</h4>
                <div id="adminDeck" hidden></div><div class="stage-art"><span id="artTitle"></span><img id="listenImage" alt="课程预览" hidden></div>
                <div id="deckNav" hidden><button class="btn" id="prevSlide">上一页</button><button class="btn" id="zoomSlide">放大查看</button><button class="btn" id="nextSlide">下一页</button></div>
                <strong id="sampleTitle"></strong><p id="listenCaption"></p>
                <audio controls preload="metadata" id="listenAudio"></audio>
                <p id="resources"></p>
                <label>发布状态<select id="coursePublished" class="select"><option value="draft">草稿 · 仅后台可见</option><option value="published">上架 · 学员可见</option></select></label>
                <button class="btn btn-primary w-full mt-4" id="courseSaveBtn" onclick="courseTask(saveCourse)">保存草稿</button>
                <span id="courseSaveState" role="status"></span>
              </aside>
            </div>
            <dialog id="syncRoom" aria-label="课件同步工作台">
              <header><h4>课件同步工作台</h4><button class="btn" id="syncExit">返回编辑</button></header>
              <div class="syncBody"><div id="syncRail"></div><div>
                <div id="roomDeck" hidden></div><div id="syncScreen"><img id="syncImage" alt="当前课件"><span id="syncText"></span></div>
                <div class="syncBar"><button class="btn" id="syncBefore">上一页</button><strong id="syncIndex"></strong><button class="btn" id="syncAfter">下一页</button>
                本页起点 <input id="syncStart" class="input" style="width:100px" aria-label="本页起点"></div>
                <audio controls id="syncSound"></audio>
                <div class="syncBar"><button class="btn" id="syncBack">−5 秒</button><button class="btn" id="syncForward">+5 秒</button><button class="btn" id="syncMode"></button><button class="btn btn-primary" id="syncMark">标记下一页</button></div>
                <p id="syncNote" tabindex="-1" role="status"></p>
              </div></div>
              <footer><button id="syncAverage" class="btn">恢复平均分配</button><button class="btn" id="syncUndo">撤销</button><button class="btn btn-primary" id="syncSave"></button></footer>
            </dialog>
            <dialog id="picture" onclick="this.close()"><img alt="放大预览"></dialog>
          </div>
        </section>

        <!-- Tab 4: Settings -->
        <section id="tab-settings" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-settings" tabindex="0">
          <h2 class="pane-head">${icon('gear')} 站点配置、二级域名与微信二维码</h2>
          <div class="grid-2">
            <div class="card">
              <h3 class="mb-2">基础品牌与域名</h3>
              <label>公司全称</label><input id="setCompany" class="input" />
              <label>网站主抬头</label><input id="setTitle" class="input" />
              <label>绑定二级域名（不含 https://）</label><input id="setDomain" class="input" placeholder="lky.zhixunsys.cn" />
              <label>百度站长验证码（选填；百度搜索资源平台 HTML 标签验证的 content 值，填后全站页面 head 自动输出验证标签，留空不输出）</label><input id="setBaiduSiteVerification" class="input" placeholder="如 codeva-xxxxxxxx" />
              <label>百度推送 Token（选填；百度搜索资源平台「普通收录-API 推送」的 16 位 Token，填后发文和每日排期文章都会自动推送百度；只存服务器、不明文回显）</label><input id="setBaiduPushToken" class="input" type="password" autocomplete="off" placeholder="16 位字母或数字，留空不推送" />
              <p class="hint" id="baiduPushTokenState">未设置（也可在服务器环境变量 BAIDU_PUSH_TOKEN 中配置，后台填写优先）</p>
              <p class="hint" id="baiduLastPush"></p>
              <label style="display:flex;align-items:center;gap:8px;font-weight:400"><input id="clearBaiduPushToken" type="checkbox" /> 清除已保存的百度推送 Token（保存后生效）</label>
              <label>百度验证文件名（选填；百度搜索资源平台「文件验证」下载文件的文件名，须与下一栏成对填写，保存后根目录自动提供该文件）</label><input id="setBaiduVerifyFileName" class="input" placeholder="如 baidu_verify_codeva-xxxxxxxx.html" />
              <label>百度验证文件内容（选填；打开百度下载的验证文件，复制文件里的那串字符填到这里；与上一栏同时留空则关闭文件验证）</label><input id="setBaiduVerifyFileContent" class="input" placeholder="如 codeva-xxxxxxxx" />
              <label>官方微信号</label><input id="setWx" class="input" />
              <label>微信昵称</label><input id="setWxName" class="input" />
              <label>智讯云播话术改写界面图 URL（推荐竖屏 390×780；默认 /public/shots/script-rewrite.svg）</label><input id="setHeroShot" class="input" placeholder="/public/shots/script-rewrite.svg" />
              <label>智讯云播界面图 URL（Hero 手机框与工具区共用；推荐竖屏 390×780，默认 /public/shots/live-control.svg）</label><input id="setCloudShot" class="input" placeholder="/public/shots/live-control.svg" />
              <label>社群工具名称</label><input id="setApp" class="input" />
              <label>下午公开课说明</label><input id="setAfternoon" class="input" />
              <label>晚间公开课说明</label><input id="setEvening" class="input" />
              <label>创始人照片 URL（推荐 4:5 竖图，如 640×800；默认 /public/founder.svg）</label><input id="setFounderPhoto" class="input" placeholder="/public/founder.svg" />
              <label>首页创始人介绍照片 URL（推荐 方图，如 1040×1040；默认 /public/founder-livingroom.webp）</label><input id="setFounderStoryPhoto" class="input" placeholder="/public/founder-livingroom.webp" />
              <label>产品名称（首页产品板块标题）</label><input id="setProductName" class="input" />
              <label>产品是什么</label><textarea id="setProductIntro" class="textarea textarea-sm"></textarea>
              <label>适合谁</label><textarea id="setProductAudience" class="textarea textarea-sm"></textarea>
              <label>体验规则</label><textarea id="setProductRules" class="textarea textarea-sm"></textarea>
              <label>与工具的关系</label><textarea id="setProductTools" class="textarea textarea-sm"></textarea>
              <label>公司地址（页脚展示，填真实地址后生效）</label><input id="setCompanyAddress" class="input" />
              <label>ICP备案号（页脚展示，填真实备案号后生效）</label><input id="setIcpNumber" class="input" />
              <label>公安备案号（页脚展示，填真实备案号后生效）</label><input id="setPublicSecurityNumber" class="input" />
              <label>联系电话（页脚展示，留空不展示）</label><input id="setContactPhone" class="input" />
              <label>联系邮箱（页脚展示，留空不展示）</label><input id="setContactEmail" class="input" />
              <label>安卓安装包大小（下载页展示，如 86 MB；不确定就留空）</label><input id="setApkSizeText" class="input" />
              <label>安卓包更新日期（下载页展示；版本接口提供时自动优先）</label><input id="setApkUpdatedAt" class="input" />
              <label>最低安卓版本（下载页展示，如 Android 8.0；不确定就留空）</label><input id="setApkMinAndroid" class="input" />
              <label>第三方统计代码（可选，粘贴百度统计 / 51.LA 的 &lt;script&gt;）</label>
              <textarea id="setScript" class="textarea textarea-sm"></textarea>
              <button class="btn btn-primary w-full mt-4" onclick="saveSiteSettings()">保存所有配置</button>
            </div>

            <div class="card">
              <h3 class="mb-3">微信二维码在线更换</h3>
              <p class="text-sm muted mb-3">已内置您的「链客云光哥」真实二维码。后续如需更换新号，直接在此上传即可全站同步更新；请上传未裁切的原图，页面会按原比例显示、不拉伸。</p>
              <div class="qr-preview-box">
                <img id="qrPreview" src="/public/uploads/wechat-qr.jpg" alt="当前微信二维码预览" width="888" height="1131" loading="lazy" />
              </div>
              <input type="file" id="qrFile" accept="image/*" class="input" />
              <button class="btn btn-primary w-full mt-3" onclick="uploadQr()">上传并替换全站二维码</button>
            </div>

          </div>
        </section>

        <!-- Tab: Team Members -->
        <section id="tab-members" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-members" tabindex="0">
          <div class="row-between pane-head">
            <h2>${icon('chat')} 团队成员专属二维码</h2>
            <button class="btn btn-primary" onclick="newMember()">+ 新增成员</button>
          </div>
          <p class="hint mb-3">文章、课程等内容全站共用；访客从成员专属链接（首页网址后加 <code>?ref=链接标识</code>）进入后，全站二维码、微信号与联系电话显示该成员的，并记住归属 30 天。无归属访客显示站点主二维码。链接标识创建后不能修改。</p>
          <div class="card scroll-x">
            <table id="membersTable">
              <thead><tr><th>成员</th><th>专属链接</th><th>微信号</th><th>联系电话</th><th>二维码</th><th>状态</th><th>操作</th></tr></thead>
              <tbody></tbody>
            </table>
          </div>
          <div class="card" id="memberEditorCard" style="display:none;">
            <h3 class="mb-3" id="memberEditorTitle">新增成员</h3>
            <input type="hidden" id="memberOriginalSlug" />
            <div class="grid-2">
              <div>
                <label>链接标识（英文/数字/连字符，创建后不可改）*</label>
                <input id="memberSlug" class="input" placeholder="例：zhangsan" />
              </div>
              <div>
                <label>成员显示名 *</label>
                <input id="memberName" class="input" placeholder="例：张三" />
              </div>
              <div>
                <label>成员微信号（留空显示主站微信号）</label>
                <input id="memberWechatId" class="input" placeholder="例：zhangsan-wechat" />
              </div>
              <div>
                <label>成员微信昵称（留空显示成员显示名）</label>
                <input id="memberWechatName" class="input" placeholder="例：张三老师" />
              </div>
              <div>
                <label>联系电话（选填，填了会在二维码旁展示，手机可点拨）</label>
                <input id="memberPhone" class="input" placeholder="例：13800000000" />
              </div>
              <div>
                <label>状态</label>
                <select id="memberEnabled" class="select">
                  <option value="1">启用（专属链接生效）</option>
                  <option value="0">停用（回退主站二维码）</option>
                </select>
              </div>
            </div>
            <div class="row mt-4">
              <button class="btn btn-primary" onclick="saveMember()">保存成员</button>
              <button class="btn" onclick="cancelMemberEdit()">取消</button>
            </div>
            <div id="memberQrBox" style="display:none;margin-top:20px;">
              <h3 class="mb-3">成员微信二维码</h3>
              <div class="qr-preview-box">
                <img id="memberQrPreview" alt="成员微信二维码预览" width="888" height="1131" loading="lazy" style="display:none;" />
                <p class="text-sm muted" id="memberQrEmpty">尚未上传，访客将看到主站二维码。保存成员后在此上传专属二维码。</p>
              </div>
              <input type="file" id="memberQrFile" accept="image/*" class="input" />
              <button class="btn btn-primary w-full mt-3" onclick="uploadMemberQr()">上传并替换该成员二维码</button>
            </div>
          </div>
        </section>

        <!-- Tab 5: GEO Self Check -->
        <section id="tab-geo" class="tab-pane" role="tabpanel" aria-labelledby="tabbtn-geo" tabindex="0">
          <h2 class="pane-head">${icon('bot')} GEO 抓取文件实时预览</h2>
          <div class="card">
            <div class="row-between mb-3">
              <h3>/llms.txt（AI 大模型专用导航文件）</h3>
              <button class="btn" onclick="loadGeoFiles()">刷新</button>
            </div>
            <pre id="llmsPreview" class="code-pre"></pre>
          </div>
          <div class="card">
            <h3 class="mb-3">/sitemap.xml（搜索引擎与爬虫站点地图）</h3>
            <pre id="sitemapPreview" class="code-pre"></pre>
          </div>
        </section>

        <!-- Tab 6: Change Password -->
        <section id="tab-password" class="tab-pane" role="tabpanel" aria-labelledby="navPassword" tabindex="0">
          <h2 class="pane-head">${icon('lock')} 修改密码</h2>
          <div class="card mt-4">
            <h3 class="mb-2">${icon('lock','icon icon-sm')} 修改后台登录密码</h3>
            <p class="hint mb-2">需验证当前密码；新密码至少 10 位、同时包含字母和数字。修改成功后其他已登录会话将失效。</p>
            <div class="grid-2">
              <div>
                <label for="chgCurrent">当前密码</label>
                <div class="pass-wrap">
                  <input id="chgCurrent" type="password" class="input" placeholder="请输入当前密码" autocomplete="current-password" />
                  <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgCurrent', this)">${icon('eye')}</button>
                </div>
              </div>
              <div>
                <label for="chgNew">新密码</label>
                <div class="pass-wrap">
                  <input id="chgNew" type="password" class="input" placeholder="至少 10 位，含字母和数字" autocomplete="new-password" />
                  <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgNew', this)">${icon('eye')}</button>
                </div>
              </div>
            </div>
            <label for="chgConfirm">确认新密码</label>
            <div class="pass-wrap">
              <input id="chgConfirm" type="password" class="input" placeholder="再次输入新密码" autocomplete="new-password" onkeydown="if(event.key==='Enter')changePassword()" />
              <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgConfirm', this)">${icon('eye')}</button>
            </div>
            <button class="btn btn-primary mt-4" onclick="changePassword()">确认修改密码</button>
          </div>
        </section>
      </main>
    </div>
  </div>

  <script>
    let articlesCache = [];
    let coursesCache = [];
    let membersCache = [];
    let courseEditorOriginalTitle = '';
    let courseEditorInitialized = false;
    let artPage = 1;
    const ART_PAGE_SIZE = 10;

    function toast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg; t.style.display = 'block';
      setTimeout(() => t.style.display = 'none', 2400);
    }

    function esc(v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // 眼睛切换：只切换正在输入内容的可见性，当前密码永不明文展示
    function togglePass(id, btn) {
      const input = document.getElementById(id);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      input.focus();
    }

    // 非 JSON 响应（多为反向代理拦截大文件返回的 HTML 错误页）转成人话提示，
    // 绝不把 Unexpected token 这类原始解析错误弹给用户。
    function httpErrorMessage(status) {
      if (status === 413) return '文件超过服务器上传上限，请在 Nginx 配置 client_max_body_size 130m 后重载再试';
      return '上传失败（状态码 ' + status + '），请检查网络或服务器配置后重试';
    }

    async function readJsonResponse(res) {
      const ct = (res.headers && res.headers.get('content-type')) || '';
      if (!ct.includes('application/json')) return null;
      try { return await res.json(); } catch (e) { return null; }
    }

    async function api(url, opts = {}) {
      const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
      if (res.status === 401) {
        document.getElementById('loginBox').style.display = 'block';
        document.getElementById('appShell').style.display = 'none';
        throw new Error('Unauthorized');
      }
      const data = await readJsonResponse(res);
      if (data === null) throw new Error(httpErrorMessage(res.status));
      return data;
    }

    async function doLogin() {
      const password = document.getElementById('loginPass').value;
      const res = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await readJsonResponse(res);
      if (!data) return alert(httpErrorMessage(res.status));
      if (data.ok) {
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('appShell').style.display = 'block';
        initAdmin();
      } else {
        alert(data.error || '密码错误');
      }
    }

    async function doLogout() {
      await fetch('/api/admin/logout', { method: 'POST' });
      location.reload();
    }

    function switchTab(id, btn) {
      if (document.getElementById('courseEditorCard').style.display==='block') {
        if (id !== 'courses') alert('请先保存修改或返回课程库');
        return;
      }
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + id).classList.add('active');
      document.querySelectorAll('.nav-item').forEach(n => {
        n.classList.remove('active');
        n.setAttribute('aria-selected', 'false');
        n.setAttribute('tabindex', '-1');
      });
      const target = btn || document.getElementById('tabbtn-' + id) || document.getElementById('navPassword');
      if (target) {
        target.classList.add('active');
        target.setAttribute('aria-selected', 'true');
        target.setAttribute('tabindex', '0');
      }
      if (id === 'analytics') loadAnalytics();
      if (id === 'articles') loadArticles();
      if (id === 'courses') loadCourses();
      if (id === 'settings') loadSettings();
      if (id === 'members') loadMembers();
      if (id === 'geo') loadGeoFiles();
      if (id === 'password') document.getElementById('chgCurrent').focus();
    }

    document.querySelector('.sidebar').addEventListener('keydown', function (e) {
      if (!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return;
      const tabs = [...document.querySelectorAll('.nav-item[role="tab"]')];
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      let j = i;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = tabs.length - 1;
      tabs[j].focus();
      tabs[j].click();
    });

    async function initAdmin() {
      try {
        await loadAnalytics();
        await loadArticles();
        await loadCourses();
        await loadSettings();
        await loadMembers();
      } catch (e) {}
    }

    async function loadAnalytics() {
      const d = await api('/api/admin/analytics');
      document.getElementById('kTodayPv').textContent = d.todayPv;
      document.getElementById('kTodayUv').textContent = d.todayUv;
      document.getElementById('kTotalPv').textContent = d.totalPv;
      document.getElementById('kConv').textContent = d.qrOpens + ' / ' + d.wechatCopies;
      document.querySelector('#funnelTable tbody').innerHTML = (d.funnel || []).map(f =>
        '<tr><td>' + esc(f.label) + '</td><td>' + esc(f.count) + '</td><td>' + esc(f.sessions) + '</td><td>' + esc(f.conversionRate) + '%</td></tr>'
      ).join('') || '<tr><td colspan="4">暂无数据</td></tr>';
      renderTrend(d.daily || []);
      document.getElementById('deviceSummary').textContent = '移动端访问：' + d.devices.mobile + ' 次   |   电脑端访问：' + d.devices.desktop + ' 次';

      document.querySelector('#refTable tbody').innerHTML = (d.topRefs || []).map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') || '<tr><td colspan="2">暂无数据</td></tr>';
      const combined = [...(d.topModules || []), ...(d.topPages || [])].slice(0, 10);
      document.querySelector('#pageTable tbody').innerHTML = combined.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') || '<tr><td colspan="2">暂无数据</td></tr>';
      document.querySelector('#memberStatsTable tbody').innerHTML = (d.memberStats || []).map(m =>
        '<tr><td>' + esc(m.name || m.slug || '主站（无成员归属）') + (m.slug ? '（' + esc(m.slug) + '）' : '') + '</td><td>' + esc(m.pv) + '</td><td>' + esc(m.uv) + '</td><td>' + esc(m.qrOpens) + '</td><td>' + esc(m.wechatCopies) + '</td><td>' + esc(m.phoneClicks) + '</td></tr>'
      ).join('') || '<tr><td colspan="6">暂无数据</td></tr>';
      document.querySelector('#recentTable tbody').innerHTML = (d.recent || []).slice(0, 40).map(e =>
        '<tr><td>' + esc(String(e.ts || '').replace('T',' ').slice(5,16)) + '</td><td>' + (e.device === 'mobile' ? '手机' : '电脑') + '</td><td>' + esc(e.type) + '</td><td>' + esc(e.label || e.path) + '</td><td>' + esc([e.source || e.ref, e.medium, e.campaign].filter(Boolean).join(' / ')) + '</td></tr>'
      ).join('') || '<tr><td colspan="5">暂无访客记录</td></tr>';
    }


    // 近 14 天趋势：UV 柱状 + PV 折线，零依赖 SVG；数值均经 Number 净化
    function renderTrend(daily) {
      const box = document.getElementById('trendChart');
      if (!daily.length) { box.innerHTML = '<p class="preview-empty">暂无趋势数据</p>'; return; }
      const W = 720, H = 220, padL = 36, padR = 12, padT = 14, padB = 28;
      const iw = W - padL - padR, ih = H - padT - padB;
      const max = Math.max(1, ...daily.map(d => Math.max(Number(d.pv) || 0, Number(d.uv) || 0)));
      const step = iw / daily.length, bw = Math.min(22, step * 0.5);
      const y = v => padT + ih - (v / max) * ih;
      let bars = '', labels = '', pts = [];
      daily.forEach((d, i) => {
        const cx = padL + step * i + step / 2;
        const uv = Number(d.uv) || 0, pv = Number(d.pv) || 0;
        bars += '<rect x="' + (cx - bw / 2) + '" y="' + y(uv) + '" width="' + bw + '" height="' + (padT + ih - y(uv)) + '" rx="3" fill="var(--indigo)" opacity="0.75"><title>' + esc(d.date) + ' UV ' + uv + '</title></rect>';
        pts.push(cx + ',' + y(pv));
        if (i % 2 === 0 || i === daily.length - 1) labels += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" fill="var(--muted)">' + esc(String(d.date).slice(5)) + '</text>';
      });
      const dots = daily.map((d, i) => {
        const cx = padL + step * i + step / 2, pv = Number(d.pv) || 0;
        return '<circle cx="' + cx + '" cy="' + y(pv) + '" r="3" fill="var(--cyan)"><title>' + esc(d.date) + ' PV ' + pv + '</title></circle>';
      }).join('');
      box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">'
        + '<line x1="' + padL + '" y1="' + (padT + ih) + '" x2="' + (W - padR) + '" y2="' + (padT + ih) + '" stroke="var(--border)" />'
        + '<text x="4" y="' + (padT + 4) + '" font-size="10.5" fill="var(--muted)">' + max + '</text>'
        + bars
        + '<polyline points="' + pts.join(' ') + '" fill="none" stroke="var(--cyan)" stroke-width="2.5" stroke-linejoin="round" />'
        + dots + labels + '</svg>';
    }

    async function loadArticles() {
      articlesCache = await api('/api/admin/articles');
      renderArticles();
    }

    function renderArticles() {
      const q = (document.getElementById('artSearch').value || '').trim().toLowerCase();
      const st = document.getElementById('artStatusFilter').value;
      const sort = document.getElementById('artSort').value;
      let list = articlesCache.filter(a =>
        (!st || a.status === st) &&
        (!q || [a.title, a.category, a.slug].join(' ').toLowerCase().includes(q)));
      list.sort((a, b) => {
        if (sort === 'title-asc') return String(a.title).localeCompare(String(b.title), 'zh');
        if (sort === 'title-desc') return String(b.title).localeCompare(String(a.title), 'zh');
        if (sort === 'updated-asc') return String(a.updatedAt || '').localeCompare(String(b.updatedAt || ''));
        return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
      });
      const pages = Math.max(1, Math.ceil(list.length / ART_PAGE_SIZE));
      artPage = Math.min(Math.max(1, artPage), pages);
      const pageItems = list.slice((artPage - 1) * ART_PAGE_SIZE, artPage * ART_PAGE_SIZE);
      document.querySelector('#articlesTable tbody').innerHTML = pageItems.map(a => \`
        <tr>
          <td><a href="/insights/\${encodeURIComponent(a.slug)}" target="_blank" style="color:var(--cyan);font-weight:600;">\${esc(a.title)}</a></td>
          <td>\${esc(a.category || '-')}</td>
          <td><span class="badge \${a.status === 'published' ? 'badge-pub' : 'badge-draft'}">\${a.status === 'published' ? '已发布' : '草稿'}</span></td>
          <td>\${esc((a.updatedAt || '').slice(0,10))}</td>
          <td style="display:flex;gap:6px;">
            <button class="btn" style="padding:4px 10px;font-size:12px;" onclick="editArticle('\${esc(a.id)}')">编辑</button>
            <button class="btn btn-danger" style="padding:4px 10px;font-size:12px;" onclick="delArticle('\${esc(a.id)}')">删除</button>
          </td>
        </tr>
      \`).join('') || '<tr><td colspan="5">没有符合条件的文章</td></tr>';
      document.getElementById('artPagerInfo').textContent = '共 ' + list.length + ' 篇 · 第 ' + artPage + ' / ' + pages + ' 页';
      document.getElementById('artPrev').disabled = artPage <= 1;
      document.getElementById('artNext').disabled = artPage >= pages;
    }

    function setCategoryValue(value) {
      const select = document.getElementById('artCat');
      if (value && ![...select.options].some(o => o.value === value)) {
        const option = document.createElement('option');
        option.value = value; option.textContent = value + '（旧分类）';
        select.appendChild(option);
      }
      select.value = value || '私域增长';
    }

    function newArticle() {
      document.getElementById('editorHeading').textContent = '发布新 GEO 文章';
      ['artId','artTitle','artSlug','artSummary','artContent','artCoverUrl','artCoverAlt'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('artCat').value = '私域增长';
      document.getElementById('artCta').value = 'ai';
      document.getElementById('artStatus').value = 'published';
      setFaqs([]); setSaveState('');
      if (!restoreDraft()) setSaveState('');
      updatePreview();
      switchTab('editor', document.querySelectorAll('.nav-item')[2]);
    }

    function editArticle(id) {
      const a = articlesCache.find(x => x.id === id);
      if (!a) return;
      document.getElementById('editorHeading').textContent = '编辑 GEO 文章';
      document.getElementById('artId').value = a.id;
      document.getElementById('artTitle').value = a.title || '';
      document.getElementById('artSlug').value = a.slug || '';
      setCategoryValue(a.category || '私域增长');
      document.getElementById('artCoverUrl').value = a.coverUrl || '';
      document.getElementById('artCoverAlt').value = a.coverAlt || '';
      document.getElementById('artCta').value = a.ctaType || 'ai';
      document.getElementById('artSummary').value = a.summary || '';
      document.getElementById('artContent').value = a.content || '';
      document.getElementById('artStatus').value = a.status || 'published';
      setFaqs(a.faqs || []);
      setSaveState('');
      restoreDraft();
      updatePreview();
      switchTab('editor', document.querySelectorAll('.nav-item')[2]);
    }


    function addFaqRow(q = '', a = '') {
      const row = document.createElement('div');
      row.className = 'grid-2 faq-row';
      row.innerHTML = '<input class="input faq-q" placeholder="问题（可选）" aria-label="FAQ 问题" />'
        + '<div class="row"><input class="input faq-a" placeholder="回答（直白客观）" aria-label="FAQ 回答" />'
        + '<button type="button" class="btn btn-danger faq-del" aria-label="删除这组问答">删除</button></div>';
      row.querySelector('.faq-q').value = q;
      row.querySelector('.faq-a').value = a;
      row.querySelector('.faq-del').onclick = () => { row.remove(); markDirty(); };
      document.getElementById('faqList').appendChild(row);
    }
    function setFaqs(faqs) {
      document.getElementById('faqList').innerHTML = '';
      (faqs && faqs.length ? faqs : [{}, {}]).forEach(f => addFaqRow(f.q || '', f.a || ''));
    }
    function collectFaqs() {
      return [...document.querySelectorAll('#faqList .faq-row')]
        .map(r => ({ q: r.querySelector('.faq-q').value.trim(), a: r.querySelector('.faq-a').value.trim() }))
        .filter(f => f.q);
    }

    // 实时预览：先转义再做轻量 Markdown，与服务端渲染口径接近
    function mdPreview(md) {
      const lines = String(md || '').replace(/\\r\\n/g, '\\n').split('\\n');
      let html = '', inList = false, table = [];
      const flushTable = () => {
        if (!table.length) return;
        const rows = table.filter(r => !/^\\|[\\s:|-]+\\|$/.test(r.trim()));
        html += '<table>' + rows.map((r, i) => '<tr>' + r.trim().replace(/^\\||\\|$/g, '').split('|')
          .map(c => '<' + (i === 0 ? 'th' : 'td') + '>' + inline(c.trim()) + '</' + (i === 0 ? 'th' : 'td') + '>').join('') + '</tr>').join('') + '</table>';
        table = [];
      };
      const inline = t => esc(t).replace(/!\\[([^\\]]*)\\]\\((https:\\/\\/[^\\s)]+|\\/[^\\s)]*)\\)/g, '<img src=\"$2\" alt=\"$1\" loading=\"lazy\" />').replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>').replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
      for (const line of lines) {
        const t = line.trim();
        if (t.startsWith('|')) { table.push(t); continue; }
        flushTable();
        if (/^#{1,4}\\s/.test(t)) { if (inList) { html += '</ul>'; inList = false; } const lv = Math.min(t.match(/^#+/)[0].length + 1, 4); html += '<h' + lv + '>' + inline(t.replace(/^#+\\s*/, '')) + '</h' + lv + '>'; }
        else if (/^[-*]\\s/.test(t)) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + inline(t.replace(/^[-*]\\s*/, '')) + '</li>'; }
        else if (/^\\d+\\.\\s/.test(t)) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + inline(t.replace(/^\\d+\\.\\s*/, '')) + '</li>'; }
        else if (t.startsWith('>')) { if (inList) { html += '</ul>'; inList = false; } html += '<blockquote>' + inline(t.replace(/^>\\s*/, '')) + '</blockquote>'; }
        else if (t) { if (inList) { html += '</ul>'; inList = false; } html += '<p>' + inline(t) + '</p>'; }
      }
      flushTable();
      if (inList) html += '</ul>';
      return html || '<p class="preview-empty">输入正文后这里实时预览排版效果。</p>';
    }
    function updatePreview() {
      document.getElementById('artPreview').innerHTML = mdPreview(document.getElementById('artContent').value);
    }

    // 本地草稿自动保存（localStorage，按文章 id 分开；保存成功后清除）
    let autosaveTimer = null;
    function draftKey() { return 'lky-draft-' + (document.getElementById('artId').value || 'new'); }
    function setSaveState(text) { document.getElementById('saveState').textContent = text; }
    function markDirty() {
      setSaveState('有未保存修改…');
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(() => {
        try {
          localStorage.setItem(draftKey(), JSON.stringify({
            title: document.getElementById('artTitle').value,
            slug: document.getElementById('artSlug').value,
            category: document.getElementById('artCat').value,
            coverUrl: document.getElementById('artCoverUrl').value,
            coverAlt: document.getElementById('artCoverAlt').value,
            summary: document.getElementById('artSummary').value,
            content: document.getElementById('artContent').value,
            ctaType: document.getElementById('artCta').value,
            status: document.getElementById('artStatus').value,
            faqs: collectFaqs(),
            savedAt: Date.now()
          }));
          setSaveState('草稿已自动保存到本地 ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }));
        } catch (e) { setSaveState('本地草稿保存失败'); }
      }, 800);
    }
    function restoreDraft() {
      try {
        const raw = localStorage.getItem(draftKey());
        if (!raw) return false;
        const d = JSON.parse(raw);
        if (!d || (!d.title && !d.summary && !d.content)) return false;
        document.getElementById('artTitle').value = d.title || '';
        document.getElementById('artSlug').value = d.slug || '';
        setCategoryValue(d.category || '私域增长');
        document.getElementById('artCoverUrl').value = d.coverUrl || '';
        document.getElementById('artCoverAlt').value = d.coverAlt || '';
        document.getElementById('artSummary').value = d.summary || '';
        document.getElementById('artContent').value = d.content || '';
        if (['ai', 'business', 'health', 'live'].includes(d.ctaType)) document.getElementById('artCta').value = d.ctaType;
        if (['draft', 'published'].includes(d.status)) document.getElementById('artStatus').value = d.status;
        setFaqs(d.faqs);
        setSaveState('已恢复本地草稿（' + new Date(d.savedAt).toLocaleString('zh-CN', { hour12: false }) + '）');
        return true;
      } catch (e) { return false; }
    }

    function insMd(snippet) {
      const ta = document.getElementById('artContent');
      const start = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(start);
      ta.focus();
      updatePreview(); markDirty();
    }

    async function saveArticle() {
      const id = document.getElementById('artId').value;
      const title = document.getElementById('artTitle').value.trim();
      const summary = document.getElementById('artSummary').value.trim();
      const content = document.getElementById('artContent').value.trim();
      if (!title || !summary || !content) return alert('请填写文章标题、GEO 摘要和正文内容');
      const faqs = collectFaqs();
      const payload = {
        id: id || undefined,
        title,
        slug: document.getElementById('artSlug').value.trim(),
        category: document.getElementById('artCat').value.trim(),
        coverUrl: document.getElementById('artCoverUrl').value.trim(),
        coverAlt: document.getElementById('artCoverAlt').value.trim(),
        ctaType: document.getElementById('artCta').value,
        summary,
        content,
        faqs,
        status: document.getElementById('artStatus').value
      };
      const res = await api('/api/admin/articles', { method: 'POST', body: JSON.stringify(payload) });
      if (!res.ok) return alert(res.error || '文章保存失败，请稍后重试');
      try { localStorage.removeItem(draftKey()); } catch (e) {}
      setSaveState('已保存 ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }));
      toast('文章已保存！/llms.txt 与 sitemap.xml 已自动更新');
      switchTab('articles', document.querySelectorAll('.nav-item')[1]);
    }

    async function delArticle(id) {
      if (!confirm('确定要删除这篇文章吗？')) return;
      await api('/api/admin/articles?id=' + encodeURIComponent(id), { method: 'DELETE' });
      toast('文章已删除');
      loadArticles();
    }

    async function loadSettings() {
      const s = await api('/api/admin/settings');
      document.getElementById('setCompany').value = s.companyName || '';
      document.getElementById('setTitle').value = s.siteTitle || '';
      document.getElementById('setDomain').value = s.domain || '';
      document.getElementById('setBaiduSiteVerification').value = s.baiduSiteVerification || '';
      // 百度推送 Token 不明文回显：只显示已设置状态与尾号，输入框留空保存不修改
      document.getElementById('setBaiduPushToken').value = '';
      document.getElementById('clearBaiduPushToken').checked = false;
      document.getElementById('baiduLastPush').textContent = s.baiduLastPush
        ? '最近一次自动推送：' + new Date(s.baiduLastPush.at).toLocaleString('zh-CN') + '，' + (s.baiduLastPush.ok ? '成功' : '没有成功（' + s.baiduLastPush.message + '），稍后会自动重试') + '，《' + s.baiduLastPush.title + '》'
        : '每日排期文章还没有自动推送过；填好 Token 后，最近一天内上线的文章会在几分钟内推送';
      document.getElementById('baiduPushTokenState').textContent = s.baiduPushTokenSet
        ? '已设置（尾号 ' + (s.baiduPushTokenTail || '****') + '）；留空保存不修改，填新值则替换'
        : '未设置（也可在服务器环境变量 BAIDU_PUSH_TOKEN 中配置，后台填写优先）';
      document.getElementById('setBaiduVerifyFileName').value = s.baiduVerifyFileName || '';
      document.getElementById('setBaiduVerifyFileContent').value = s.baiduVerifyFileContent || '';
      document.getElementById('setWx').value = s.wechatId || '';
      document.getElementById('setWxName').value = s.wechatName || '';
      document.getElementById('setHeroShot').value = s.heroScreenshotUrl || '';
      document.getElementById('setCloudShot').value = s.cloudLiveShotUrl || '';
      document.getElementById('setApp').value = s.communityApp || '';
      document.getElementById('setAfternoon').value = s.afternoonClass || '';
      document.getElementById('setEvening').value = s.eveningClass || '';
      document.getElementById('setFounderPhoto').value = s.founderPhotoUrl || '';
      document.getElementById('setFounderStoryPhoto').value = s.founderStoryPhotoUrl || '';
      document.getElementById('setProductName').value = s.productName || '';
      document.getElementById('setProductIntro').value = s.productIntro || '';
      document.getElementById('setProductAudience').value = s.productAudience || '';
      document.getElementById('setProductRules').value = s.productExperienceRules || '';
      document.getElementById('setProductTools').value = s.productToolRelation || '';
      document.getElementById('setCompanyAddress').value = s.companyAddress || '';
      document.getElementById('setIcpNumber').value = s.icpNumber || '';
      document.getElementById('setPublicSecurityNumber').value = s.publicSecurityNumber || '';
      document.getElementById('setContactPhone').value = s.contactPhone || '';
      document.getElementById('setContactEmail').value = s.contactEmail || '';
      document.getElementById('setApkSizeText').value = s.apkSizeText || '';
      document.getElementById('setApkUpdatedAt').value = s.apkUpdatedAt || '';
      document.getElementById('setApkMinAndroid').value = s.apkMinAndroid || '';
      document.getElementById('setScript').value = s.customAnalyticsScript || '';
      document.getElementById('qrPreview').src = (s.qrUrl || '/public/uploads/wechat-qr.jpg') + '?t=' + Date.now();
    }

    async function saveSiteSettings() {
      const payload = {
        companyName: document.getElementById('setCompany').value.trim(),
        siteTitle: document.getElementById('setTitle').value.trim(),
        domain: document.getElementById('setDomain').value.trim(),
        baiduSiteVerification: document.getElementById('setBaiduSiteVerification').value.trim(),
        baiduVerifyFileName: document.getElementById('setBaiduVerifyFileName').value.trim(),
        baiduVerifyFileContent: document.getElementById('setBaiduVerifyFileContent').value.trim(),
        wechatId: document.getElementById('setWx').value.trim(),
        wechatName: document.getElementById('setWxName').value.trim(),
        heroScreenshotUrl: document.getElementById('setHeroShot').value.trim(),
        cloudLiveShotUrl: document.getElementById('setCloudShot').value.trim(),
        communityApp: document.getElementById('setApp').value.trim(),
        afternoonClass: document.getElementById('setAfternoon').value.trim(),
        eveningClass: document.getElementById('setEvening').value.trim(),
        founderPhotoUrl: document.getElementById('setFounderPhoto').value.trim(),
        founderStoryPhotoUrl: document.getElementById('setFounderStoryPhoto').value.trim(),
        productName: document.getElementById('setProductName').value.trim(),
        productIntro: document.getElementById('setProductIntro').value.trim(),
        productAudience: document.getElementById('setProductAudience').value.trim(),
        productExperienceRules: document.getElementById('setProductRules').value.trim(),
        productToolRelation: document.getElementById('setProductTools').value.trim(),
        companyAddress: document.getElementById('setCompanyAddress').value.trim(),
        icpNumber: document.getElementById('setIcpNumber').value.trim(),
        publicSecurityNumber: document.getElementById('setPublicSecurityNumber').value.trim(),
        contactPhone: document.getElementById('setContactPhone').value.trim(),
        contactEmail: document.getElementById('setContactEmail').value.trim(),
        apkSizeText: document.getElementById('setApkSizeText').value.trim(),
        apkUpdatedAt: document.getElementById('setApkUpdatedAt').value.trim(),
        apkMinAndroid: document.getElementById('setApkMinAndroid').value.trim(),
        customAnalyticsScript: document.getElementById('setScript').value
      };
      // 百度推送 Token：勾选清除时传空串；填了新值才传；留空不传（保留原值）
      const baiduTokenInput = document.getElementById('setBaiduPushToken').value.trim();
      if (document.getElementById('clearBaiduPushToken').checked) payload.baiduPushToken = '';
      else if (baiduTokenInput) payload.baiduPushToken = baiduTokenInput;
      const res = await api('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
      if (res.ok) {
        toast('站点配置已保存生效！');
        loadSettings();
      } else {
        alert(res.error || '保存失败，请稍后重试');
      }
    }

    // ---- 音频课程管理：持续上传多节课（音频/封面/PPT课件图/课件文件） ----
    function fmtSec(sec) {
      sec = Math.max(0, Math.floor(Number(sec) || 0));
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      const mm = h > 0 && m < 10 ? '0' + m : String(m);
      const ss = s < 10 ? '0' + s : String(s);
      return (h > 0 ? h + ':' : '') + mm + ':' + ss;
    }
    // mm:ss / h:mm:ss / 秒数 -> 秒，非法返回 null
    function parseTimeInput(v) {
      const s = String(v == null ? '' : v).trim();
      if (!s) return null;
      if (/^\\d+$/.test(s)) return Number(s);
      const m = s.match(/^(?:(\\d+):)?(\\d{1,2}):(\\d{2})$/);
      if (!m) return null;
      return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    }

    async function loadCourses() {
      coursesCache = await api('/api/admin/courses');
      renderCourses();
      const currentId = document.getElementById('courseId').value;
      if (currentId && coursesCache.some(c => c.id === currentId)) {
        fillCourseEditor(coursesCache.find(c => c.id === currentId));
      } else if (currentId || !courseEditorInitialized) {
        // 首次进入或正在编辑的课已不存在：空白新增状态，绝不自动装入第一课，避免误覆盖
        resetCourseEditor();
      }
      // 已初始化且无 currentId（新增模式）：保留用户已输入内容，不动编辑框
    }

    const orderPanel = document.getElementById('orderPanel');
    const orderRows = document.getElementById('orderRows');
    let ordered, originalOrder, orderHistory, savingOrder = false;
    function openOrder() {
      ordered = coursesCache.slice();
      originalOrder = ordered.map(c => c.id);
      orderHistory = [];
      drawOrder();
      orderPanel.showModal();
    }
    function drawOrder() {
      orderRows.innerHTML = ordered.map((c,i) =>
        '<div class="order-line" data-index="'+i+'"><button data-grip aria-label="拖动排序">⠿</button>' +
        '<input type="number" aria-label="目标位置" min="1" max="'+ordered.length+'" value="'+(i+1)+'" onchange="shiftOrder('+i+',this.valueAsNumber-1)">' +
        '<span>'+esc(c.title)+'</span><button aria-label="上移" onclick="shiftOrder('+i+','+(i-1)+')">↑</button>' +
        '<button aria-label="下移" onclick="shiftOrder('+i+','+(i+1)+')">↓</button></div>').join('');
    }
    function shiftOrder(from,to) {
      if (Number.isInteger(to) && to>=0 && to<ordered.length && from!==to) {
        orderHistory.push(ordered.slice());
        ordered.splice(to,0,ordered.splice(from,1)[0]);
      }
      drawOrder();
    }
    function undoOrder() {
      if (orderHistory.length) ordered = orderHistory.pop();
      drawOrder();
    }
    orderRows.onpointerdown = e => {
      if (!e.target.hasAttribute('data-grip') || !e.isPrimary) return;
      const from = Number(e.target.parentElement.dataset.index);
      orderRows.setPointerCapture(e.pointerId);
      let target;
      orderRows.onpointermove = ev => {
        const box = orderRows.getBoundingClientRect();
        if (ev.clientY < box.top+24) orderRows.scrollTop -= 15;
        if (ev.clientY > box.bottom-24) orderRows.scrollTop += 15;
        target?.classList.remove('target');
        target = document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.order-line');
        target?.classList.add('target');
      };
      orderRows.onpointerup = orderRows.onpointercancel = ev => {
        orderRows.onpointermove = orderRows.onpointerup = orderRows.onpointercancel = null;
        target?.classList.remove('target');
        if (target && ev.type==='pointerup') shiftOrder(from,Number(target.dataset.index));
      };
    };
    orderPanel.oncancel = e => { if (savingOrder) e.preventDefault(); };
    async function saveOrder() {
      if (savingOrder) return;
      savingOrder = orderPanel.inert = true;
      try {
        const res = await api('/api/admin/courses/reorder', {method:'POST',body:JSON.stringify({original:originalOrder,ids:ordered.map(c=>c.id)})});
        if (!res.ok) return alert(res.error || '排序失败');
        coursesCache = res.courses;
        renderCourses();
        orderPanel.close();
        toast('课程顺序已保存');
      } catch (err) { alert(err.message); }
      finally { savingOrder = orderPanel.inert = false; }
    }

    function renderCourses() {
      const query = document.getElementById('courseQuery').value.trim().toLowerCase();
      const filter = document.getElementById('courseFilter').value;
      let count = 0;
      document.querySelector('#coursesTable tbody').innerHTML = coursesCache.map((c, i) => {
        if (!c.title.toLowerCase().includes(query) || (filter==='missing' && c.audioUrl) ||
            (filter==='live' && c.published===false) || (filter==='off' && c.published!==false)) return '';
        count++;
        const slideCount = Array.isArray(c.slides) ? c.slides.length : 0;
        const cover = c.coverUrl ? '<img alt="" src="'+esc(c.coverUrl)+'">' : '';
        return '<tr><td><button class="playTile" aria-label="'+(c.audioUrl?'试听':'添加音频')+'" onclick="previewTrack(this,'+i+')">'+cover+'<span>'+(c.audioUrl?'▶':'＋')+'</span></button></td>'
          + '<td><button class="track" onclick="editCourse(coursesCache['+i+'].id)">'+String(i+1).padStart(2,'0')+'　'+esc(c.title)+'</button>'
          + '<small>'+esc(c.series || '新人课程')+' · '+esc(c.duration || '待识别')+' · '+(slideCount ? slideCount+' 页课件' : c.coursewareUrl?'附课件':c.audioUrl?'纯音频':'待上传')+'</small></td>'
          + '<td><span class="badge '+(c.published!==false?'badge-pub':'badge-draft')+'">'+(c.published!==false?'已上架':'已下架')+'</span></td>'
          + '<td><button class="btn" onclick="editCourse(coursesCache['+i+'].id)">编辑</button></td>'
          + '<td><details><summary aria-label="更多操作">•••</summary><div><button class="btn" onclick="toggleCoursePublish(coursesCache['+i+'].id)">'+(c.published!==false?'下架':'上架')+'</button>'
          + '<button class="btn btn-danger" onclick="delCourse(coursesCache['+i+'].id)">删除</button></div></details></td></tr>';
      }).join('') || '<tr><td colspan="7">暂无符合条件的课程</td></tr>';
      document.getElementById('libraryStats').textContent = '共 '+coursesCache.length+' 节　·　已上架 '+coursesCache.filter(c=>c.published!==false).length+'　·　缺少音频 '+coursesCache.filter(c=>!c.audioUrl).length;
      document.getElementById('courseCount').textContent = count + ' / ' + coursesCache.length + ' 节';
    }

    function previewTrack(btn,i) {
      const c = coursesCache[i];
      if (!c.audioUrl) return editCourse(c.id);
      const cell = btn.closest('td').nextElementSibling;
      const prior = document.querySelector('#coursesTable audio');
      const closing = prior && prior.parentElement === cell;
      if (prior) { prior.pause(); prior.remove(); }
      if (closing) return;
      const audio = new Audio(c.audioUrl);
      audio.controls = true;
      cell.appendChild(audio);
      audio.play().catch(()=>toast('请使用播放器重试'));
    }
    function fillCourseEditor(c) {
      courseEditorInitialized = true;
      courseEditorOriginalTitle = c.title || '';
      document.getElementById('courseEditorHeading').textContent = '编辑课程';
      document.getElementById('courseEditorState').textContent = '正在修改已有课程《' + c.title + '》，保存会覆盖这一节的内容；想新增一节请返回课程库后点「新增课程」。';
      document.getElementById('courseSaveBtn').textContent = '保存修改';
      document.getElementById('courseSaveBtn').className = 'btn btn-primary';
      document.getElementById('courseId').value = c.id;
      document.getElementById('courseTitle').value = c.title || '';
      document.getElementById('courseSeries').value = c.series || '新人课程';
      document.getElementById('courseSubtitle').value = c.subtitle || '';
      document.getElementById('courseDuration').value = c.duration || '';
      document.getElementById('courseIntro').value = c.intro || '';
      document.getElementById('courseAudioUrl').value = c.audioUrl || '';
      document.getElementById('courseCoverUrl').value = c.coverUrl || '';
      document.getElementById('coursewareUrl').value = c.coursewareUrl || '';
      document.getElementById('coursePublished').value = c.published !== false ? 'published' : 'draft';
      document.getElementById('avgTotal').value = c.duration || '';
      document.getElementById('courseUploadBox').style.display = 'block';
      document.getElementById('courseUploadHint').style.display = 'none';
      renderSlideAdmin(c);
      configurePreview(c);
    }

    function resetCourseEditor() {
      courseEditorInitialized = true;
      courseEditorOriginalTitle = '';
      stopPreview();
      field('materialStatus').textContent = '';
      field('courseUploadState').textContent = '';
      field('insertAt').value = '';
      field('insertRow').hidden = false;
      field('listenCaption').textContent = '';
      field('courseEditorCard').preview = {};
      document.getElementById('courseEditorHeading').textContent = '新增课程';
      document.getElementById('courseEditorState').textContent = '新增模式：保存后会新建一节，不会覆盖已有课程。修改已有课程请点列表里的「编辑/上传」。';
      document.getElementById('courseSaveBtn').textContent = '保存草稿';
      document.getElementById('courseSaveBtn').className = 'btn btn-primary';
      ['courseId','courseTitle','courseSubtitle','courseDuration','courseIntro','courseAudioUrl','courseCoverUrl','coursewareUrl','avgTotal','batchTimes']
        .forEach(id => document.getElementById(id).value = '');
      document.getElementById('courseSeries').value = '新人课程';
      document.getElementById('coursePublished').value = 'draft';
      document.getElementById('courseUploadBox').style.display = 'none';
      document.getElementById('courseUploadHint').style.display = '';
      document.getElementById('courseSaveState').textContent = '';
      document.getElementById('slideAdminGrid').innerHTML = '';
    }

    function newCourse() {
      document.getElementById('courseEditorCard').style.display = 'block';
      resetCourseEditor();
      paintStudio({});
      field('courseEditorCard').scrollIntoView();
    }

    function editCourse(id) {
      const c = coursesCache.find(x => x.id === id);
      if (!c) return;
      field('materialStatus').textContent = '';
      field('courseUploadState').textContent = '';
      fillCourseEditor(c);
      document.getElementById('courseEditorCard').style.display = 'block';
      document.getElementById('courseEditorCard').scrollIntoView({ behavior: 'smooth' });
    }

    const field = id => document.getElementById(id);
    const paintDeck = ${require('./html-slide').toString()};
    function stopPreview() {
      document.querySelector('#coursesTable audio')?.pause?.();
      const player = field('listenAudio');
      player.ontimeupdate = player.onloadedmetadata = player.onseeked = null;
      field('adminDeck').hidden = true;
      if (field('listenImage').parentElement) field('listenImage').parentElement.hidden=false;
      field('deckNav').hidden = true;
      field('deckStrip').innerHTML = '';
      player.pause();
      player.removeAttribute('src');
      player.load();
      for (const name of ['materials','audioFile','coverFile']) field(name).value = '';
    }
    function configurePreview(c) {
      stopPreview();
      field('insertRow').hidden = true;
      const player = field('listenAudio');
      const image = field('listenImage');
      const slides = c.slides || [];
      field('courseEditorCard').preview = c;
      paintStudio(c);
      if (c.audioUrl) player.src = c.audioUrl;
      const strip = field('deckStrip');
      field('deckNav').hidden = !slides.length;
      let active = -1;
      const start = i => slides[i].start ?? (i * (Number.isFinite(player.duration) ? player.duration : parseTimeInput(c.duration) || 0) / slides.length);
      strip.innerHTML = slides.map((sl,i) => '<button data-page="'+i+'" title="跳转试听">'+
        (sl.url ? '<img loading="lazy" alt="第 '+(i+1)+' 页" src="'+esc(sl.url)+'">' : '<span>'+esc(sl.title || '文字页')+'</span>')+
        '第 '+(i+1)+' 页 · <time>'+fmtSec(start(i))+'</time></button>').join('');
      function display(index) {
        if (active === index) return;
        const slide = slides[index];
        const src = slide ? slide.url : c.coverUrl;
        field('adminDeck').hidden = !slide?.markup;
        if (image.parentElement) image.parentElement.hidden = !!slide?.markup;
        if (slide?.markup) paintDeck(field('adminDeck'),slide.markup);
        image.hidden = !src;
        if (src && image.getAttribute('src') !== src) image.src = src;
        field('listenCaption').textContent = slide ? (index+1)+' / '+slides.length+' · '+(slide.title || '课件预览') : '♫ '+c.title;
        if (slide) {
          field('artTitle').textContent = src ? '' : [slide.title,...(slide.bullets || [])].filter(Boolean).join('\\n');
          field('prevSlide').disabled = index===0;
          field('nextSlide').disabled = index===slides.length-1;
          field('zoomSlide').hidden = !src;
          strip.children[active]?.removeAttribute('aria-current');
          const tile = strip.children[index];
          tile.setAttribute('aria-current','true');
          strip.scrollLeft = tile.offsetLeft-strip.children[0].offsetLeft-(strip.clientWidth-tile.offsetWidth)/2;
        }
        active = index;
      }
      function jump(i) {
        if (!slides[i]) return;
        if (c.audioUrl) player.currentTime = start(i);
        display(i);
      }
      strip.onclick = event => {
        const tile = event.target.closest('[data-page]');
        if (tile) jump(Number(tile.dataset.page));
      };
      field('prevSlide').onclick = () => jump(active-1);
      field('nextSlide').onclick = () => jump(active+1);
      field('zoomSlide').onclick = () => showPicture(image.src);
      function sync() {
        let index = 0;
        slides.forEach((_,i) => { if (start(i) <= player.currentTime) index = i; });
        display(index);
      }
      player.ontimeupdate = player.onseeked = sync;
      player.onloadedmetadata = () => {
        slides.forEach((_,i) => strip.children[i].querySelector('time').textContent = fmtSec(start(i)));
        sync();
      };
      sync();
    }
    function showPicture(src) {
      field('picture').querySelector('img').src=src;
      field('picture').showModal();
    }
    const studio = field('courseEditorCard');
    ${require('./sync-studio').toString()}
    function paintStudio(c) {
      field('openSync').hidden = !c.slides?.length;
      const slides = c.slides || [];
      const title = field('courseTitle').value || '课程名称';
      const cover = field('courseCoverUrl').value;
      field('coverSample').hidden = field('clearCover').hidden = !cover;
      if (cover) field('coverSample').src = cover;
      field('sampleTitle').textContent = title;
      if (!slides.length) field('artTitle').textContent = title;
      field('audioUploadBtn').textContent = c.audioUrl ? '♫　'+(c.duration || '已上传')+'　·　更换音频' : '＋ 选择或拖入音频';
      field('resources').textContent = [c.audioUrl?'✓ 音频':'缺少音频',cover?'✓ 封面':'默认封面',slides.length?slides.length+' 页课件':'无同步页'].join('　·　');
      field('deckName').textContent = [c.coursewareName,slides.length ? slides.length+' 页 · '+(c.slidesManualTimes?'手动同步':'自动同步'):''].filter(Boolean).join(' · ');
      if (!slides.length) {
        field('listenImage').hidden = !cover;
        if (cover) field('listenImage').src = cover;
      }
    }
    studio.oninput = e => {
      studio.dirty = true;
      field('courseSaveState').textContent = '有未保存的修改';
      if (e.target.id==='coursePublished') field('courseSaveBtn').textContent = e.target.value==='published'?'保存并上架':'保存草稿';
      paintStudio(studio.preview || {});
    };
    const dropAudio = field('audioUploadBtn');
    dropAudio.ondragover = e => e.preventDefault();
    dropAudio.ondrop = e => {
      e.preventDefault();
      field('audioFile').files = e.dataTransfer.files;
      courseTask(uploadCourseAudio);
    };
    window.addEventListener('beforeunload',e=>{if(studio.dirty){e.preventDefault();e.returnValue='';}});
    async function leaveStudio() {
      if (studio.dirty && !confirm('放弃未保存的修改？已创建的草稿会保留。')) return;
      if (studio.stageId) {
        const result = await api('/api/admin/courses?id='+encodeURIComponent(studio.stageId),{method:'DELETE'});
        if (!result.ok) return alert(result.error);
      }
      studio.stageId = null;
      studio.dirty = false;
      stopPreview();
      studio.style.display='none';
      field('courseId').value='';
      field('tab-courses').scrollIntoView();
      await loadCourses();
    }
    async function stageMedia(id) {
      if (studio.stageId) return studio.stageId;
      const source = coursesCache.find(c=>c.id===id);
      if (!source?.published) return id;
      const result = await api('/api/admin/courses/stage',{method:'POST',body:JSON.stringify({id})});
      if (!result.ok) throw new Error(result.error);
      studio.stageId = result.id;
      studio.baseTime = source.updatedAt;
      studio.dirty = true;
      return result.id;
    }
    async function saveCourse(release = false) {
      const payload = {
        id: document.getElementById('courseId').value || undefined,
        position: !field('courseId').value && field('insertAt').value ? Number(field('insertAt').value) : undefined,
        title: document.getElementById('courseTitle').value.trim(),
        series: document.getElementById('courseSeries').value.trim() || '新人课程',
        subtitle: document.getElementById('courseSubtitle').value.trim(),
        duration: document.getElementById('courseDuration').value.trim(),
        intro: document.getElementById('courseIntro').value.trim(),
        audioUrl: document.getElementById('courseAudioUrl').value.trim(),
        coverUrl: document.getElementById('courseCoverUrl').value.trim(),
        coursewareUrl: document.getElementById('coursewareUrl').value.trim(),
        published: release || document.getElementById('coursePublished').value !== 'draft'
      };
      if (payload.published && !payload.audioUrl) return alert('请先上传音频，再上架课程');
      const editor = field('courseEditorCard');
      payload.stageId = editor.stageId;
      payload.baseTime = editor.baseTime;
      if (!payload.title) return alert('课程标题不能为空');
      if (payload.id && courseEditorOriginalTitle && payload.title !== courseEditorOriginalTitle) {
        const ok = confirm('你正在修改已有课程《' + courseEditorOriginalTitle + '》，保存会覆盖它的内容；如果想新增一节，请返回课程库后点「新增课程」。确定覆盖吗？');
        if (!ok) return;
      }
      const res = await api('/api/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
      if (!res.ok) return alert(res.error || '课程保存失败，请稍后重试');
      editor.stageId = null;
      editor.dirty = false;
      toast(release ? '课程已发布' : '课程已保存');
      await loadCourses();
      if (res.course) fillCourseEditor(res.course);
      document.getElementById('courseSaveState').textContent = '已保存 · ' + new Date().toLocaleTimeString('zh-CN', { hour12: false }) + '';
      return res.course;
    }

    async function delCourse(id) {
      const c = coursesCache.find(x => x.id === id);
      if (!confirm('确定删除课程「' + (c ? c.title : id) + '」吗？它的音频、封面、课件图和课件文件会一起删除，不能恢复。')) return;
      const res = await api('/api/admin/courses?id=' + encodeURIComponent(id), { method: 'DELETE' });
      if (!res.ok) return alert(res.error || '删除失败');
      toast('课程已删除');
      if (document.getElementById('courseId').value === id) document.getElementById('courseId').value = '';
      await loadCourses();
    }

    async function moveCourse(id, direction) {
      const res = await api('/api/admin/courses/move', { method: 'POST', body: JSON.stringify({ id, direction }) });
      if (!res.ok) return alert(res.error || '排序失败');
      coursesCache = res.courses || coursesCache;
      renderCourses();
    }

    async function toggleCoursePublish(id) {
      const c = coursesCache.find(x => x.id === id);
      if (!c) return;
      const res = await api('/api/admin/courses/publish', {
        method: 'POST',
        body: JSON.stringify({ id, published: c.published === false })
      });
      if (!res.ok) return alert(res.error || '操作失败');
      toast(res.course.published ? '课程已上架' : '课程已下架，前台不再展示');
      await loadCourses();
    }

    function currentCourseId() {
      const id = document.getElementById('courseId').value;
      if (!id) alert('请先保存课程，再上传文件');
      return id;
    }

    async function uploadCourseFile(url, file, stateText, extra = {}) {
      const state = field(url.includes('upload-audio') ? 'courseUploadState' : 'materialStatus');
      state.textContent = stateText;
      const bar = document.createElement('progress');
      bar.max = file.size;
      bar.value = 0;
      state.appendChild(bar);
      return new Promise((resolve,reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST',url);
        xhr.responseType = 'json';
        xhr.setRequestHeader('Content-Type',file.type || 'application/octet-stream');
        xhr.setRequestHeader('X-Filename',encodeURIComponent(file.name));
        for (const [name,value] of Object.entries(extra)) xhr.setRequestHeader(name,value);
        xhr.upload.onprogress = event => { bar.value = event.loaded; };
        xhr.upload.onload = () => { state.textContent = '文件已传输，服务器处理中…'; };
        function fail() {
          state.textContent = xhr.response?.error || '上传失败，请检查网络后重试';
          reject(new Error(state.textContent));
        }
        xhr.onerror = xhr.onabort = fail;
        xhr.onload = () => {
          if (!xhr.response?.ok) return fail();
          state.textContent = xhr.response.message || '上传成功';
          resolve(xhr.response);
        };
        xhr.send(file);
      });
    }

    async function courseTask(action) {
      const pane = field('tab-courses');
      if (pane.inert) return;
      pane.inert = true;
      try { await action(); }
      catch (err) { alert(err.message); }
      finally { pane.inert = false; }
    }
    async function refreshMedia(id) {
      if (studio.stageId) {
        const list = await api('/api/admin/courses');
        const staged = list.find(c=>c.id===studio.stageId);
        if (!staged) throw new Error('副本已失效');
        field('courseDuration').value = staged.duration;
        field('courseAudioUrl').value = staged.audioUrl;
        field('courseCoverUrl').value = staged.coverUrl;
        field('coursewareUrl').value = staged.coursewareUrl;
        renderSlideAdmin(staged);
        configurePreview(staged);
        field('courseSaveState').textContent = '素材待保存 · 线上版本未变';
        return;
      }
      const edits = ['courseTitle','courseSeries','courseIntro','courseSubtitle','coursePublished'].map(key => [key,field(key).value]);
      await loadCourses();
      if (field('courseId').value === id) {
        for (const [key,value] of edits) field(key).value = value;
        paintStudio(studio.preview);
      }
    }
    function readDuration(file) {
      return new Promise(resolve => {
        const audio = new Audio();
        const url = URL.createObjectURL(file);
        const timer = setTimeout(done, 6000);
        function done() {
          clearTimeout(timer);
          URL.revokeObjectURL(url);
          resolve(Number.isFinite(audio.duration) && audio.duration>0 ? fmtSec(Math.ceil(audio.duration)) : '');
        }
        audio.onloadedmetadata = audio.onerror = done;
        audio.preload = 'metadata';
        audio.src = url;
      });
    }
    async function uploadCourseAudio() {
      let id = field('courseId').value;
      const file = document.getElementById('audioFile').files[0];
      if (!file) return alert('请先选择音频文件（mp3 / m4a / aac / wav / ogg）');
      if (file.size > 120 * 1024 * 1024) return alert('音频文件不能超过 120MB');
      const btn = document.getElementById('audioUploadBtn');
      btn.disabled = true;
      try {
        const duration = await readDuration(file);
        if (!id) {
          if (!field('courseTitle').value.trim()) field('courseTitle').value = file.name.slice(0,file.name.lastIndexOf('.')) || file.name;
          field('coursePublished').value = 'draft';
          const draft = await saveCourse();
          if (!draft) return;
          id = draft.id;
          const retryFiles = new DataTransfer();
          retryFiles.items.add(file);
          field("audioFile").files = retryFiles.files;
        }
        id = await stageMedia(id);
        const res = await uploadCourseFile('/api/admin/upload-audio?courseId=' + encodeURIComponent(id), file,
          '正在上传音频 ' + file.name + '（' + (file.size / 1024 / 1024).toFixed(1) + ' MB），请不要关闭页面…', duration ? {'X-Audio-Duration': duration} : {});
        field('courseUploadState').textContent = duration ? '音频已上传 · '+duration : '音频已上传，请手动核对时长';
        await refreshMedia(id);
      } catch (e) {
        alert(e.message || '上传失败，请检查网络后重试');
      } finally { btn.disabled = false; }
    }

    async function uploadCourseCover() {
      const id = await stageMedia(currentCourseId()); if (!id) return;
      const file = document.getElementById('coverFile').files[0];
      if (!file) return alert('请先选择封面图（jpg / png / webp）');
      if (file.size > 10 * 1024 * 1024) return alert('封面图不能超过 10MB');
      try {
        await uploadCourseFile('/api/admin/upload-course-image?kind=cover&courseId=' + encodeURIComponent(id), file,
          '正在上传封面图 ' + file.name + '…');
        document.getElementById('materialStatus').textContent = '封面图上传成功';
        toast('封面图已更新');
        await refreshMedia(id);
      } catch (e) {
        alert(e.message || '上传失败，请检查网络后重试');
      }
    }

    async function importHtmlDeck(file) {
      if (file.size > 5*1024*1024) throw new Error('HTML 不能超过 5 MB');
      // Keep imported markup inert. Only plain text and timestamps leave the template.
      const template = document.createElement('template');
      template.innerHTML = await file.text();
      const root = template.content;
      const css = Array.from(root.querySelectorAll('style'),el=>el.outerHTML).join('');
      root.querySelectorAll('script,style,iframe,object,embed,template,noscript').forEach(el=>el.remove());
      const selector = root.querySelector('.slide,[data-slide]') ? '.slide,[data-slide]' : 'section';
      const nodes = Array.from(root.querySelectorAll(selector)).filter(el=>!el.querySelector(selector));
      if (!nodes.length || nodes.length>200) throw new Error('需要 1–200 页，请用 section 或 .slide 标记每一页');
      const pages = nodes.map((el,i)=>{
        el.removeAttribute('hidden');
        el.classList.add('active','present');
        el.style.setProperty('visibility','visible','important');
        el.style.setProperty('opacity','1','important');
        if (el.style.display==='none') el.style.removeProperty('display');
        let page = el.cloneNode(true);
        for(let parent=el.parentElement;parent;parent=parent.parentElement){
          const wrapper=parent.cloneNode(false);
          wrapper.append(page);
          page=wrapper;
        }
        const markup='<style>.slide.active{display:block}</style>'+css+'<style>body{counter-reset:pageNo '+i+'}</style>'+page.outerHTML;
        const heading = el.querySelector('h1,h2,h3,h4');
        const title = heading?.textContent.trim() || '第 '+(i+1)+' 页';
        heading?.remove();
        const bullets = Array.from(el.querySelectorAll('li,p')).filter(n=>!n.querySelector('li,p')).map(n=>n.textContent.trim()).filter(Boolean);
        if (!bullets.length && el.textContent.trim()) bullets.push(el.textContent.trim());

        const raw = el.getAttribute('data-start');
        const start = raw===null ? null : parseTimeInput(raw);
        if (raw!==null && start===null) throw new Error('第 '+(i+1)+' 页起点无效');
        return {markup,title:title.slice(0,120),bullets:bullets.slice(0,12).map(b=>b.slice(0,200)),start};
      });
      if(new Blob([JSON.stringify(pages)]).size>5*1024*1024) throw new Error('拆页后超过 5 MB，请精简图片或样式');
      if (!confirm('导入 '+pages.length+' 页 HTML 画面，替换原有课件。支持内嵌 CSS、SVG 和数据图片，不加载外部资源或脚本。继续吗？')) return;
      const id = await stageMedia(currentCourseId());
      const result = await api('/api/admin/courses/html-deck',{method:'POST',body:JSON.stringify({courseId:id,pages,name:file.name})});
      if (!result.ok) throw new Error(result.error);
      await refreshMedia(id);
      field('materialStatus').textContent = '已导入 '+pages.length+' 页 · '+(pages[0].start===null?'平均翻页':'按指定时间翻页');
    }
    function uploadMaterials() {
      const files = Array.from(field('materials').files);
      if (files.length===1 && /[.]html?$/i.test(files[0].name)) return importHtmlDeck(files[0]).finally(()=>{field('materials').value='';});
      if (files.length===1 && /[.](pptx?|pdf)$/i.test(files[0].name)) return uploadCourseware(files[0]);
      if (!files.length || !files.every(f => /[.](jpe?g|png|webp)$/i.test(f.name))) return alert('请选择单个文档或一组图片');
      return uploadCourseSlides(files);
    }
    async function uploadCourseSlides(files) {
      const id = await stageMedia(currentCourseId()); if (!id) return;

      if (!files.length) return alert('请先选择课件图片（可多选，jpg / png / webp）');
      const state = document.getElementById('materialStatus');
      try {
        for (let i = 0; i < files.length; i++) {
          if (files[i].size > 10 * 1024 * 1024) throw new Error('「' + files[i].name + '」超过 10MB，已停止上传');
          await uploadCourseFile('/api/admin/upload-course-image?kind=slide&courseId=' + encodeURIComponent(id), files[i],
            '正在上传课件图 ' + (i + 1) + '/' + files.length + '：' + files[i].name + '…');
        }
        state.textContent = '课件图上传完成，共 ' + files.length + ' 页。默认自动同步。';
        toast('课件图已上传');
        await refreshMedia(id);
      } catch (e) {
        state.textContent = '';
        alert(e.message || '上传失败，请检查网络后重试');
        await refreshMedia(id);
      }
    }

    async function uploadCourseware(file) {
      const id = await stageMedia(currentCourseId()); if (!id) return;

      if (!file) return alert('请先选择 PPT 课件（pptx / ppt / pdf）');
      if (file.size > 50 * 1024 * 1024) return alert('课件文件不能超过 50MB');
      try {
        const res = await uploadCourseFile('/api/admin/upload-courseware?courseId=' + encodeURIComponent(id), file,
          '正在上传并转换课件 ' + file.name + '，页数多时需要等一会儿，请不要关闭页面…');
        document.getElementById('materialStatus').textContent = res.message || '课件上传成功';
        toast(res.converted ? 'PPT 已同步，播放音频时自动翻页' : '课件文件已上传');
        await refreshMedia(id);
      } catch (e) {
        alert(e.message || '上传失败，请检查网络后重试');
      }
    }

    function renderSlideAdmin(course) {
      const slides = Array.isArray(course.slides) ? course.slides : [];
      document.getElementById('slideAdminGrid').innerHTML = slides.map((sl, i) =>
        '<div class="slide-admin-item">'
        + (sl.url
          ? '<img src="' + esc(sl.url) + '" alt="课件第 ' + (i + 1) + ' 页" loading="lazy" />'
          : '<div class="preview-empty" style="aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px">' + esc(sl.title || '文字页') + '</div>')
        + '<div class="row" style="align-items:center;gap:6px">'
        + '<span class="text-sm muted">第 ' + (i + 1) + ' 页</span>'
        + '<input class="input slide-time" data-slide-id="' + esc(sl.id) + '" value="' + (sl.start === null || sl.start === undefined ? '' : fmtSec(sl.start)) + '" placeholder="mm:ss" aria-label="第 ' + (i + 1) + ' 页起始时间" />'
        + '</div>'
        + '<div class="row" style="gap:6px">'
        + '<button class="btn" style="padding:4px 10px;font-size:12px;" ' + (i === 0 ? 'disabled ' : '') + 'onclick="moveSlide(\\'' + esc(sl.id) + '\\', \\'up\\')">上移</button>'
        + '<button class="btn" style="padding:4px 10px;font-size:12px;" ' + (i === slides.length - 1 ? 'disabled ' : '') + 'onclick="moveSlide(\\'' + esc(sl.id) + '\\', \\'down\\')">下移</button>'
        + '<button class="btn btn-danger" style="padding:4px 10px;font-size:12px;" onclick="delSlide(\\'' + esc(sl.id) + '\\')">删除本页</button>'
        + '</div></div>'
      ).join('') || '<p class="preview-empty">还没有课件页。直接在上方「上传 PPT 课件（自动同步）」传 pptx/pdf，系统会自动转页同步；或批量上传课件图片。</p>';
    }

    async function saveSlideTimes(times, auto) {
      const id = await stageMedia(currentCourseId()); if (!id) return;
      const res = await api('/api/admin/courses/slide-times', {
        method: 'POST',
        body: JSON.stringify({ courseId: id, times, auto: Boolean(auto) })
      });
      if (!res.ok) return alert(res.error || '时间点保存失败');
      toast('课件时间点已保存，播放时将同步翻页');
      await refreshMedia(id);
      return true;
    }

    function saveSlideTimesFromInputs() {
      const inputs = [...document.querySelectorAll('.slide-time[data-slide-id]')];
      if (!inputs.length) return alert('还没有课件图，先上传课件图再设时间点');
      const times = [];
      for (const input of inputs) {
        const v = input.value.trim();
        if (!v) { times.push({ slideId: input.getAttribute('data-slide-id'), start: null }); continue; }
        const sec = parseTimeInput(v);
        if (sec === null) return alert('时间格式不对：「' + v + '」，请填 mm:ss（如 03:25）或秒数');
        times.push({ slideId: input.getAttribute('data-slide-id'), start: sec });
      }
      saveSlideTimes(times);
    }

    // 按音频总时长平均分配：第 i 页起始 = 总时长 × i / 页数，先粗对齐再逐页微调
    function averageDistribute() {
      const inputs = [...document.querySelectorAll('.slide-time[data-slide-id]')];
      if (!inputs.length) return alert('还没有课件图，先上传课件图');
      const total = parseTimeInput(document.getElementById('avgTotal').value || document.getElementById('courseDuration').value);
      if (!total) return alert('请先填音频总时长（如 37:10）');
      const times = inputs.map((input, i) => ({
        slideId: input.getAttribute('data-slide-id'),
        start: Math.floor(total * i / inputs.length)
      }));
      saveSlideTimes(times, true);
    }

    // 批量粘贴：一行一个 mm:ss，按页序对应（适合从原小程序/讲稿导入每页时间点）
    function applyBatchTimes() {
      const inputs = [...document.querySelectorAll('.slide-time[data-slide-id]')];
      if (!inputs.length) return alert('还没有课件图，先上传课件图');
      const lines = document.getElementById('batchTimes').value.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
      if (!lines.length) return alert('请先粘贴时间列表，一行一个 mm:ss');
      const times = [];
      for (let i = 0; i < Math.min(lines.length, inputs.length); i++) {
        const sec = parseTimeInput(lines[i]);
        if (sec === null) return alert('第 ' + (i + 1) + ' 行时间格式不对：「' + lines[i] + '」，请填 mm:ss（如 03:25）');
        times.push({ slideId: inputs[i].getAttribute('data-slide-id'), start: sec });
      }
      if (lines.length !== inputs.length) {
        toast('时间共 ' + lines.length + ' 行，课件共 ' + inputs.length + ' 页，已按页序对应前 ' + times.length + ' 页');
      }
      saveSlideTimes(times);
    }

    async function moveSlide(slideId, direction) {
      const id = await stageMedia(currentCourseId()); if (!id) return;
      const res = await api('/api/admin/courses/slide-move', {
        method: 'POST',
        body: JSON.stringify({ courseId: id, slideId, direction })
      });
      if (!res.ok) return alert(res.error || '排序失败');
      await refreshMedia(id);
    }

    async function delSlide(slideId) {
      const id = await stageMedia(currentCourseId()); if (!id) return;
      if (!confirm('确定删除这一页课件图吗？')) return;
      const res = await api('/api/admin/courses/slide?courseId=' + encodeURIComponent(id) + '&slideId=' + encodeURIComponent(slideId), { method: 'DELETE' });
      if (!res.ok) return alert(res.error || '删除失败');
      toast('课件页已删除');
      await refreshMedia(id);
    }

    async function changePassword() {
      const currentPassword = document.getElementById('chgCurrent').value;
      const newPassword = document.getElementById('chgNew').value;
      const confirmPassword = document.getElementById('chgConfirm').value;
      if (!currentPassword) return alert('请输入当前密码');
      if (newPassword.length < 10 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
        return alert('新密码至少 10 位，且必须同时包含字母和数字');
      }
      if (newPassword !== confirmPassword) return alert('两次输入的新密码不一致');
      const res = await api('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      if (res.ok) {
        ['chgCurrent', 'chgNew', 'chgConfirm'].forEach(id => document.getElementById(id).value = '');
        toast('密码已修改，其他会话已失效');
      } else {
        alert(res.error || '修改密码失败');
      }
    }

    function uploadQr() {
      const file = document.getElementById('qrFile').files[0];
      if (!file) return alert('请先选择一张微信二维码图片');
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await api('/api/admin/upload-qr', { method: 'POST', body: JSON.stringify({ dataUrl: reader.result }) });
        if (res.ok) {
          document.getElementById('qrPreview').src = res.qrUrl + '?t=' + Date.now();
          toast('全站微信二维码已更新！');
        }
      };
      reader.readAsDataURL(file);
    }

    async function loadMembers() {
      membersCache = await api('/api/admin/members');
      renderMembers();
    }

    function memberLink(slug) {
      return location.origin + '/?ref=' + encodeURIComponent(slug);
    }

    function renderMembers() {
      document.querySelector('#membersTable tbody').innerHTML = membersCache.map(m => \`
        <tr>
          <td>\${esc(m.name)}</td>
          <td><code>?ref=\${esc(m.slug)}</code> <button class="btn" onclick="copyMemberLink('\${esc(m.slug)}')">复制链接</button></td>
          <td>\${esc(m.wechatId || '（主站）')}</td>
          <td>\${esc(m.phone || '—')}</td>
          <td>\${m.qrUrl ? '已上传' : '未上传（主站）'}</td>
          <td>\${m.enabled ? '启用' : '停用'}</td>
          <td>
            <button class="btn" onclick="editMember('\${esc(m.slug)}')">编辑</button>
            <button class="btn" onclick="toggleMember('\${esc(m.slug)}', \${m.enabled ? 'false' : 'true'})">\${m.enabled ? '停用' : '启用'}</button>
            <button class="btn btn-danger" onclick="deleteMember('\${esc(m.slug)}')">删除</button>
          </td>
        </tr>\`
      ).join('') || '<tr><td colspan="7">暂无成员，点击「新增成员」为团队成员开通专属二维码</td></tr>';
    }

    function copyMemberLink(slug) {
      const link = memberLink(slug);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(link).then(() => toast('专属链接已复制：' + link));
      } else {
        prompt('复制成员专属链接', link);
      }
    }

    function showMemberEditor(member) {
      document.getElementById('memberEditorCard').style.display = 'block';
      document.getElementById('memberEditorTitle').textContent = member ? '编辑成员：' + member.name : '新增成员';
      document.getElementById('memberOriginalSlug').value = member ? member.slug : '';
      const slugInput = document.getElementById('memberSlug');
      slugInput.value = member ? member.slug : '';
      slugInput.disabled = Boolean(member);
      document.getElementById('memberName').value = member ? member.name : '';
      document.getElementById('memberWechatId').value = member ? (member.wechatId || '') : '';
      document.getElementById('memberWechatName').value = member ? (member.wechatName || '') : '';
      document.getElementById('memberPhone').value = member ? (member.phone || '') : '';
      document.getElementById('memberEnabled').value = member && !member.enabled ? '0' : '1';
      const qrBox = document.getElementById('memberQrBox');
      qrBox.style.display = member ? 'block' : 'none';
      if (member) {
        const preview = document.getElementById('memberQrPreview');
        const empty = document.getElementById('memberQrEmpty');
        if (member.qrUrl) {
          preview.src = member.qrUrl + '?t=' + Date.now();
          preview.style.display = 'block';
          empty.style.display = 'none';
        } else {
          preview.style.display = 'none';
          empty.style.display = 'block';
        }
      }
      document.getElementById('memberEditorCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function newMember() { showMemberEditor(null); }

    function editMember(slug) {
      const member = membersCache.find(m => m.slug === slug);
      if (member) showMemberEditor(member);
    }

    function cancelMemberEdit() {
      document.getElementById('memberEditorCard').style.display = 'none';
    }

    async function saveMember() {
      const originalSlug = document.getElementById('memberOriginalSlug').value;
      const body = {
        slug: document.getElementById('memberSlug').value.trim().toLowerCase(),
        name: document.getElementById('memberName').value.trim(),
        wechatId: document.getElementById('memberWechatId').value.trim(),
        wechatName: document.getElementById('memberWechatName').value.trim(),
        phone: document.getElementById('memberPhone').value.trim(),
        enabled: document.getElementById('memberEnabled').value === '1'
      };
      if (originalSlug) body.originalSlug = originalSlug;
      const res = await api('/api/admin/members', { method: 'POST', body: JSON.stringify(body) });
      if (!res.ok) return alert(res.error || '保存失败');
      membersCache = res.members || membersCache;
      renderMembers();
      toast(originalSlug ? '成员已更新' : '成员已创建，接着上传他的专属二维码');
      showMemberEditor(res.member);
    }

    async function toggleMember(slug, enabled) {
      const res = await api('/api/admin/members/toggle', {
        method: 'POST', body: JSON.stringify({ slug, enabled })
      });
      if (!res.ok) return alert(res.error || '操作失败');
      membersCache = res.members || membersCache;
      renderMembers();
      toast(enabled ? '成员已启用，专属链接生效' : '成员已停用，专属链接回退主站二维码');
    }

    async function deleteMember(slug) {
      const member = membersCache.find(m => m.slug === slug);
      if (!confirm('确定删除成员「' + (member ? member.name : slug) + '」吗？其专属链接将失效，访客回退主站二维码。')) return;
      const res = await api('/api/admin/members?slug=' + encodeURIComponent(slug), { method: 'DELETE' });
      if (!res.ok) return alert(res.error || '删除失败');
      membersCache = res.members || membersCache;
      renderMembers();
      cancelMemberEdit();
      toast('成员已删除');
    }

    function uploadMemberQr() {
      const slug = document.getElementById('memberOriginalSlug').value;
      if (!slug) return alert('请先保存成员，再上传二维码');
      const file = document.getElementById('memberQrFile').files[0];
      if (!file) return alert('请先选择一张微信二维码图片');
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await api('/api/admin/members/upload-qr?slug=' + encodeURIComponent(slug), {
          method: 'POST', body: JSON.stringify({ dataUrl: reader.result })
        });
        if (!res.ok) return alert(res.error || '上传失败');
        membersCache = res.members || membersCache;
        renderMembers();
        showMemberEditor(res.member);
        toast('该成员专属二维码已更新');
      };
      reader.readAsDataURL(file);
    }

    async function loadGeoFiles() {
      const l = await fetch('/llms.txt').then(r => r.text());
      const s = await fetch('/sitemap.xml').then(r => r.text());
      document.getElementById('llmsPreview').textContent = l;
      document.getElementById('sitemapPreview').textContent = s;
    }

    // 编辑器输入：实时预览 + 草稿自动保存
    ['artTitle','artSlug','artCat','artSummary','artContent'].forEach(id =>
      document.getElementById(id).addEventListener('input', () => { updatePreview(); markDirty(); }));
    ['artCta','artStatus'].forEach(id => document.getElementById(id).addEventListener('change', markDirty));
    document.getElementById('faqList').addEventListener('input', markDirty);
    setFaqs([]);

    // Check existing session on load
    (async function checkAuth() {
      try {
        await api('/api/admin/settings');
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('appShell').style.display = 'block';
        initAdmin();
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderAdminPage };
