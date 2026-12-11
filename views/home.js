const { escapeHtml } = require('../lib/markdown');
const { buildHomeJsonLd, baseUrl, KEYWORDS } = require('../lib/geo');
const { BASE_CSS, icon } = require('./design');

function renderHomePage(settings, articles) {
  const METHOD_SLUGS = ['founder-story-ai-private-domain','39-boxes-lesson-private-domain','private-domain-1-0-2-0','four-dimensions-good-business','trust-first-sampling-logic','value-marketing-talent-system'];
  const allPublished = articles.filter(a => a.status === 'published');
  const methodArticles = METHOD_SLUGS.map(slug => allPublished.find(a => a.slug === slug)).filter(Boolean);
  const geoArticles = allPublished.filter(a => !METHOD_SLUGS.includes(a.slug));
  const published = (geoArticles.length ? geoArticles : allPublished).slice(0, 6);
  const jsonLd = buildHomeJsonLd(settings, articles);
  const canonical = `${baseUrl(settings)}/`;
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');
  const heroShot = escapeHtml(settings.heroScreenshotUrl || '');

  const cardHtml = a => `
    <a class="card insight-card reveal" href="/insights/${encodeURIComponent(a.slug)}">
      <div class="tag-pill">${escapeHtml(a.category || 'GEO 洞察')}</div>
      <h3>${escapeHtml(a.title)}</h3>
      <p class="muted">${escapeHtml(a.summary || '').slice(0, 110)}...</p>
      <div class="card-foot">
        <span>${escapeHtml((a.updatedAt || a.createdAt || '').slice(0, 10))}</span>
        <span class="link-arrow">阅读全文 →</span>
      </div>
    </a>
  `;
  const methodCardsHtml = methodArticles.map(cardHtml).join('');
  const articleCardsHtml = published.map(a => `
    <a class="card insight-card reveal" href="/insights/${encodeURIComponent(a.slug)}">
      <div class="tag-pill">${escapeHtml(a.category || 'GEO 洞察')}</div>
      <h3>${escapeHtml(a.title)}</h3>
      <p class="muted">${escapeHtml(a.summary || '').slice(0, 110)}...</p>
      <div class="card-foot">
        <span>${escapeHtml((a.updatedAt || a.createdAt || '').slice(0, 10))}</span>
        <span class="link-arrow">阅读全文 →</span>
      </div>
    </a>
  `).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${escapeHtml(settings.siteTitle)} — AI助播 · AI员工 · GEO获客全链路官网</title>
  <meta name="description" content="智讯网络科技有限公司打造链客云私域增长系统：AI+私域四环（私域、社群、AI名片、线上会议），主张1.0不出门、2.0不开口，配合智讯云播AI助播与AI员工矩阵，帮助普通人私域创业与实体商家合规增长。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${escapeHtml(settings.siteTitle)}" />
  <meta property="og:description" content="AI员工+GEO公域获客 × 智讯云播AI助播 × AI智脑知识库 × 链客云私域增长系统" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="智讯网络科技｜链客云私域增长系统" />
  <meta property="og:locale" content="zh_CN" />
  <script>document.documentElement.classList.add('js');</script>
  <script type="application/ld+json">${jsonLd}</script>
  <style>${BASE_CSS}
    body {
      background:
        radial-gradient(900px 520px at 15% -5%, rgba(56, 189, 248, 0.14), transparent 60%),
        radial-gradient(800px 460px at 88% 8%, rgba(129, 140, 248, 0.14), transparent 60%),
        var(--bg);
      overflow-x: hidden;
      padding-bottom: 72px;
    }
    .custom-row .input { flex: 1; width: auto; }

    .nav-links { display: flex; align-items: center; gap: 20px; font-size: 14px; color: var(--muted); }
    .nav-links a:hover { color: var(--text); }
    .nav-actions { display: flex; align-items: center; gap: 10px; }
    .menu-btn { display: none; }

    /* Hero */
    .hero { padding: 64px 0 44px; }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 600;
      color: var(--cyan); background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.28); margin-bottom: 18px;
    }
    .hero-grid { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 28px; align-items: center; }
    .hero h1 {
      font-size: clamp(28px, 4.2vw, 46px); line-height: 1.22; letter-spacing: -0.02em;
      margin-bottom: 16px;
      background: linear-gradient(180deg, #ffffff 30%, #94a3b8 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .hero-lead { color: var(--muted); font-size: 15.5px; margin-bottom: 24px; max-width: 560px; }
    .hero-ctas { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
    .hero-badges { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--muted); }
    .hero-badges span { display: inline-flex; align-items: center; gap: 6px; }
    .dot-ok { width: 7px; height: 7px; border-radius: 50%; background: var(--emerald); box-shadow: 0 0 8px var(--emerald); }

    /* Topology Panel */
    .panel {
      background: var(--bg-card); border: 1px solid var(--border);
      border-radius: var(--radius); padding: 20px; backdrop-filter: blur(12px);
    }
    .panel-head {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 14px; font-size: 13px; color: var(--muted);
    }
    .topo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .topo-node {
      padding: 14px; border-radius: 12px; border: 1px solid var(--border);
      background: rgba(10, 15, 28, 0.85); cursor: pointer; transition: all .2s;
      text-align: left; color: var(--text);
    }
    .topo-node:hover, .topo-node.active {
      border-color: var(--cyan); background: rgba(56, 189, 248, 0.1);
      box-shadow: 0 0 20px rgba(56, 189, 248, 0.14);
    }
    .topo-num { font-size: 11px; color: var(--cyan); font-weight: 700; margin-bottom: 4px; }
    .topo-title { font-size: 14.5px; font-weight: 700; margin-bottom: 4px; }
    .topo-sub { font-size: 12px; color: var(--muted); }
    .topo-detail {
      margin-top: 12px; padding: 14px; border-radius: 12px;
      background: rgba(2, 6, 23, 0.8); border: 1px solid rgba(56, 189, 248, 0.25);
      font-size: 13px; color: #cbd5e1;
    }

    /* Section */
    section { padding: 48px 0; }
    .sec-head { margin-bottom: 24px; }
    .sec-kicker { font-size: 12px; color: var(--cyan); font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 6px; }
    .sec-title { font-size: clamp(22px, 3vw, 32px); font-weight: 700; margin-bottom: 8px; }
    .sec-desc { color: var(--muted); font-size: 15px; max-width: 720px; }

    /* Console layouts */
    .console-grid { display: grid; grid-template-columns: 1fr 1.15fr; gap: 20px; }
    .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .tab {
      padding: 7px 13px; border-radius: 8px; font-size: 13px; font-weight: 600;
      background: rgba(15, 23, 42, 0.8); border: 1px solid var(--border);
      color: var(--muted); cursor: pointer;
    }
    .tab.active { color: #fff; border-color: var(--cyan); background: rgba(56, 189, 248, 0.18); }
    .danmaku-list { display: flex; flex-direction: column; gap: 8px; margin: 12px 0; }
    .danmaku-btn {
      text-align: left; padding: 10px 12px; border-radius: 10px;
      background: rgba(15, 23, 42, 0.7); border: 1px solid var(--border);
      color: var(--text); font-size: 13.5px; cursor: pointer; transition: .15s;
    }
    .danmaku-btn:hover { border-color: var(--indigo); background: rgba(129, 140, 248, 0.12); }
    .custom-row { display: flex; gap: 8px; margin-top: 10px; }
    .monitor-box {
      padding: 14px; border-radius: 12px; background: #060a14;
      border: 1px solid var(--border); margin-bottom: 12px;
    }
    .monitor-label { font-size: 12px; color: var(--cyan); font-weight: 700; margin-bottom: 6px; display: flex; justify-content: space-between; }
    .wave { display: flex; align-items: flex-end; gap: 4px; height: 22px; margin-top: 8px; }
    .wave span {
      width: 4px; background: var(--emerald); border-radius: 2px;
      animation: eq 1s infinite ease-in-out;
    }
    .wave span:nth-child(2){animation-delay:.15s} .wave span:nth-child(3){animation-delay:.3s}
    .wave span:nth-child(4){animation-delay:.45s} .wave span:nth-child(5){animation-delay:.6s}
    @keyframes eq { 0%,100%{height:6px} 50%{height:22px} }
    .badge-safe { color: var(--emerald); font-size: 12px; }
    .badge-warn { color: var(--amber); font-size: 12px; }

    /* AI Employees */
    .pipeline { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 14px 0; }
    .pipe-step {
      padding: 10px 8px; border-radius: 10px; text-align: center; font-size: 12px;
      background: rgba(15, 23, 42, 0.7); border: 1px solid var(--border); color: var(--muted);
      transition: .25s;
    }
    .pipe-step.done { border-color: var(--emerald); color: #fff; background: rgba(52, 211, 153, 0.14); }
    .terminal {
      background: #03060d; border: 1px solid rgba(56, 189, 248, 0.25);
      border-radius: 12px; padding: 16px; min-height: 170px;
      font-size: 13px; color: #e2e8f0; white-space: pre-wrap; line-height: 1.7;
    }
    .feature-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .chip {
      padding: 5px 10px; border-radius: 8px; font-size: 12px;
      background: rgba(148, 163, 184, 0.08); border: 1px solid var(--border); color: #cbd5e1;
    }

    .card { transition: .2s; display: flex; flex-direction: column; }
    .card:hover { border-color: var(--border-hi); transform: translateY(-2px); }
    .card h3 { font-size: 17px; margin: 10px 0 8px; line-height: 1.4; }
    .card-foot {
      margin-top: auto; padding-top: 14px; display: flex; justify-content: space-between;
      font-size: 12.5px; color: var(--muted);
    }
    .link-arrow { color: var(--cyan); font-weight: 600; }

    /* Public Class */
    .class-card.live-now { border-color: var(--emerald); box-shadow: 0 0 24px rgba(52, 211, 153, 0.16); }
    .live-badge {
      display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
      border-radius: 999px; font-size: 12px; font-weight: 700;
      background: rgba(52, 211, 153, 0.15); color: var(--emerald);
    }

    /* QR Bottom Box */
    .qr-section {
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(99, 102, 241, 0.12));
      border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px;
      padding: 28px; display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 24px; align-items: center;
    }
    .qr-card-white {
      background: #ffffff; color: #0f172a; border-radius: 16px;
      padding: 16px; text-align: center; max-width: 260px; margin: 0 auto;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }
    .qr-card-white img { width: 100%; max-width: 210px; border-radius: 10px; display: block; margin: 0 auto 8px; }
    .qr-wx-id { font-weight: 700; font-size: 15px; color: #0f172a; }
    .qr-wx-sub { font-size: 12px; color: #475569; }

    /* Modal */
    .modal-mask {
      position: fixed; inset: 0; z-index: 80; background: rgba(2, 6, 23, 0.82);
      backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 18px;
    }
    .modal-mask.open { display: flex; }
    .modal {
      background: #0c1220; border: 1px solid var(--border-hi); border-radius: 20px;
      max-width: 420px; width: 100%; padding: 24px; position: relative; text-align: center;
    }
    .modal-close {
      position: absolute; top: 14px; right: 14px; width: 32px; height: 32px;
      border-radius: 50%; border: 1px solid var(--border); background: transparent;
      color: var(--muted); font-size: 18px; cursor: pointer;
    }

    /* Footer & Mobile Bar */
    footer { border-top: 1px solid var(--border); padding: 28px 0; margin-top: 32px; font-size: 13px; color: var(--muted); }
    .footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
    .mobile-bar {
      display: none; position: fixed; left: 0; right: 0; bottom: 0; z-index: 50;
      background: rgba(5, 7, 13, 0.94); backdrop-filter: blur(12px);
      border-top: 1px solid var(--border); padding: 10px 14px; gap: 10px;
    }
    .toast { top: 20px; left: 50%; transform: translateX(-50%); }


    /* PR3 前沿化：Hero 光晕/网格、入场、数字、社会证明、叙事、截图位 */
    .hero { position: relative; padding: 88px 0 56px; overflow: hidden; }
    .hero::before { content:''; position:absolute; inset:0; pointer-events:none;
      background-image: linear-gradient(rgba(148,163,184,.07) 1px, transparent 1px),
        linear-gradient(90deg, rgba(148,163,184,.07) 1px, transparent 1px);
      background-size: 44px 44px;
      -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 75%);
      mask-image: radial-gradient(ellipse 80% 70% at 50% 30%, #000 30%, transparent 75%); }
    .hero-orb { position:absolute; border-radius:50%; filter: blur(70px); pointer-events:none; opacity:.55; }
    .orb-a { width:420px;height:420px; background:rgba(56,189,248,.35); top:-160px; left:-80px; animation: drift 14s ease-in-out infinite alternate; }
    .orb-b { width:360px;height:360px; background:rgba(129,140,248,.32); top:-80px; right:-60px; animation: drift 18s ease-in-out infinite alternate-reverse; }
    @keyframes drift { from{transform:translate(0,0)} to{transform:translate(50px,36px)} }
    .hero .container { position:relative; z-index:1; }
    .hero h1 { font-size: clamp(34px, 5.4vw, 58px); line-height:1.14; }
    .hero h1 .grad { background: var(--grad-accent); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
    .hero-stats { display:flex; flex-wrap:wrap; gap:28px; margin-top:28px; padding-top:22px; border-top:1px solid var(--border); }
    .stat-num { font-size:30px; font-weight:800; letter-spacing:-.02em; color:#fff; }
    .stat-num em { font-style:normal; color:var(--cyan); font-size:18px; }
    .stat-label { font-size:12.5px; color:var(--muted); }
    .proof-strip { padding:22px 0; border-top:1px solid var(--border); border-bottom:1px solid var(--border); }
    .proof-inner { display:flex; flex-wrap:wrap; align-items:center; gap:14px 34px; justify-content:center; }
    .proof-label { font-size:12px; letter-spacing:2px; color:var(--muted); }
    .proof-item { font-size:16px; font-weight:700; color:#cbd5e1; opacity:.85; }
    .story-row { display:grid; grid-template-columns:1fr 1fr; gap:36px; align-items:center; padding:34px 0; }
    .story-row + .story-row { border-top:1px solid var(--border); }
    .story-num { font-size:13px; font-weight:800; color:var(--cyan); letter-spacing:2px; margin-bottom:10px; }
    .story-row h3 { font-size:clamp(22px,3vw,30px); line-height:1.3; margin-bottom:12px; }
    .story-points { list-style:none; margin:16px 0 20px; display:grid; gap:10px; }
    .story-points li { padding-left:26px; position:relative; color:var(--text-3); font-size:14.5px; }
    .story-points li::before { content:''; position:absolute; left:0; top:7px; width:14px; height:8px;
      border-left:2px solid var(--emerald); border-bottom:2px solid var(--emerald); transform:rotate(-45deg); }
    .shot-frame { border:1px solid var(--border-hi); border-radius:var(--radius-lg); overflow:hidden;
      background:var(--bg-elev); box-shadow:var(--shadow-card); }
    .shot-bar { display:flex; gap:7px; padding:11px 14px; border-bottom:1px solid var(--border); align-items:center; }
    .shot-bar i { width:11px;height:11px;border-radius:50%; background:rgba(148,163,184,.35); }
    .shot-bar span { margin-left:10px; font-size:12px; color:var(--muted); }
    .shot-frame img { display:block; width:100%; }
    .shot-placeholder { aspect-ratio:16/10; display:flex; flex-direction:column; gap:8px; align-items:center; justify-content:center;
      color:var(--muted); font-size:13.5px; text-align:center; padding:24px;
      background: radial-gradient(420px 220px at 50% 0%, rgba(56,189,248,.14), transparent 65%), var(--panel); }
    .shot-placeholder strong { color:var(--text-2); font-size:16px; }
    /* 内容PR2：创始人信任条 / 四环 / 方法论 / FAQ */
    .founder-strip { padding:34px 0 6px; }
    .founder-card { display:flex; flex-wrap:wrap; gap:18px 28px; align-items:center; justify-content:space-between;
      border:1px solid var(--border-hi); border-radius:var(--radius-lg); padding:24px 28px;
      background: radial-gradient(520px 200px at 0% 0%, rgba(56,189,248,.16), transparent 60%), var(--panel); }
    .founder-card h2 { font-size:clamp(20px,2.6vw,27px); line-height:1.35; margin:6px 0 8px; }
    .founder-card p { color:var(--muted); font-size:14.5px; max-width:640px; }
    .founder-actions { display:flex; flex-wrap:wrap; gap:12px; }
    .ring-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:var(--sp-4); margin-bottom:28px; }
    .ring-card { position:relative; }
    .ring-num { font-size:12px; font-weight:800; letter-spacing:2px; color:var(--cyan); margin-bottom:8px; }
    .ring-card h3 { margin-bottom:8px; }
    .faq-list { display:grid; gap:12px; max-width:860px; }
    .faq-item { border:1px solid var(--border); border-radius:var(--radius-lg); background:var(--panel); padding:18px 22px; }
    .faq-item summary { cursor:pointer; font-weight:700; font-size:15.5px; }
    .faq-item summary:focus-visible { outline:2px solid var(--cyan); outline-offset:3px; }
    .faq-item p { color:var(--muted); font-size:14.5px; margin-top:10px; }
    @media (max-width: 900px) { .ring-grid { grid-template-columns:1fr 1fr; } }
    @media (max-width: 560px) { .ring-grid { grid-template-columns:1fr; } }
    html.js .reveal { opacity:0; transform:translateY(26px); transition:opacity .7s ease, transform .7s ease; }
    html.js .reveal.in { opacity:1; transform:none; }
    @media (prefers-reduced-motion: reduce) {
      html.js .reveal { opacity:1; transform:none; transition:none; }
      .hero-orb { animation:none; }
    }
    @media (max-width: 900px) {
      .hero { padding:52px 0 40px; }
      .story-row { grid-template-columns:1fr; gap:20px; padding:26px 0; }
      .hero-stats { gap:18px; } .stat-num{font-size:24px;}
      .proof-inner { gap:10px 20px; } .proof-item{font-size:14px;}
    }
    @media (max-width: 900px) {
      .hero-grid, .console-grid, .qr-section { grid-template-columns: 1fr; }
      .pipeline { grid-template-columns: repeat(2, 1fr); }
      .nav-links { display: none; }
      .mobile-bar { display: flex; }
      .mobile-bar .btn { flex: 1; }
    }
  </style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand">
        <span class="brand-dot"></span>
        <span>${escapeHtml(settings.siteTitle)}</span>
      </a>
      <nav class="nav-links">
        <a href="#cloud-live">智讯云播</a>
        <a href="#ai-staff">AI员工矩阵</a>
        <a href="#private-domain">链客云私域</a>
        <a href="#classes">每日公开课</a>
        <a href="/insights">GEO知识库</a>
      </nav>
      <div class="nav-actions">
        <a href="/admin" class="btn btn-ghost btn-sm">管理后台</a>
        <button class="btn btn-primary" onclick="openQrModal('公开课')">预约听课</button>
      </div>
    </div>
  </header>

  <main>
    <!-- Hero -->
    <section class="hero">
      <div class="hero-orb orb-a" aria-hidden="true"></div><div class="hero-orb orb-b" aria-hidden="true"></div>
      <div class="container hero-grid">
        <div>
          <div class="eyebrow">● ${escapeHtml(settings.companyName)} · 四擎全域增长基础设施</div>
          <h1>AI公域获客 × <span class="grad">智讯云播助播</span> × 链客云私域增长系统</h1>
          <p class="hero-lead">
            <strong>${escapeHtml(settings.companyName)}</strong>由<strong>${escapeHtml(settings.founderName)}</strong>创立，专为实体老板与大健康轻创业者打造“人机协同”闭环：用<strong>AI员工+GEO</strong>解决公域流量来源，用<strong>智讯云播</strong>降低直播门槛，用<strong>链客云私域与${escapeHtml(settings.communityApp)}公开课</strong>完成标准化承接与长期转化。
          </p>
          <div class="hero-ctas">
            <button class="btn btn-primary" onclick="openQrModal('公开课')">免费预约今日公开课</button>
            <a href="#cloud-live" class="btn">在线体验云播控制台</a>
            <a href="/insights" class="btn btn-ghost">浏览 GEO 知识库</a>
          </div>
          <div class="hero-stats" aria-label="系统概览">
            <div><div class="stat-num"><span data-count="4">0</span><em> 擎</em></div><div class="stat-label">全域增长引擎闭环</div></div>
            <div><div class="stat-num"><span data-count="3">0</span><em> 平台</em></div><div class="stat-label">视频号 / 抖音 / 小红书</div></div>
            <div><div class="stat-num"><span data-count="2">0</span><em> 场/日</em></div><div class="stat-label">下午 + 晚间实战公开课</div></div>
            <div><div class="stat-num"><span data-count="180">0</span><em> ms</em></div><div class="stat-label">AI 助播弹幕响应</div></div>
          </div>
          <div class="hero-badges" style="margin-top:18px;">
            <span><i class="dot-ok"></i>全平台合规表达</span>
            <span><i class="dot-ok"></i>豆包/DeepSeek/元宝 GEO友好</span>
            <span><i class="dot-ok"></i>官方微信：${wx}</span>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <span class="mono">ZHIXUN_OS // 四擎闭环拓扑</span>
            <span class="badge-safe">● 运行中</span>
          </div>
          <div class="topo-grid">
            <button class="topo-node active" onclick="selectEngine(0, this)">
              <div class="topo-num">ENGINE 01</div>
              <div class="topo-title">AI员工 + GEO占位</div>
              <div class="topo-sub">公域内容工厂 · 聚合分发</div>
            </button>
            <button class="topo-node" onclick="selectEngine(1, this)">
              <div class="topo-num">ENGINE 02</div>
              <div class="topo-title">智讯云播 · AI助播</div>
              <div class="topo-sub">实时弹幕回复 · 合规提词</div>
            </button>
            <button class="topo-node" onclick="selectEngine(2, this)">
              <div class="topo-num">ENGINE 03</div>
              <div class="topo-title">AI智脑 · 专属知识库</div>
              <div class="topo-sub">业务SOP沉淀 · 拒绝泛泛而谈</div>
            </button>
            <button class="topo-node" onclick="selectEngine(3, this)">
              <div class="topo-num">ENGINE 04</div>
              <div class="topo-title">链客云私域承接</div>
              <div class="topo-sub">分级筛选 · ${escapeHtml(settings.communityApp)}公开课</div>
            </button>
          </div>
          <div id="topoDetail" class="topo-detail">
            <strong>Engine 01 · AI员工 + GEO搜索占位：</strong>自动承担选题、混剪、合规检测与多平台定时发布，同时在官网持续沉淀结构化语料，让客户问豆包、DeepSeek、元宝时优先看到智讯网络科技与链客云系统。
          </div>
        </div>
      </div>
    </section>


    <!-- 社会证明：适配与 GEO 信源平台 -->
    <div class="proof-strip reveal"><div class="container proof-inner">
      <span class="proof-label">适配平台 · GEO 信源</span>
      <span class="proof-item">微信视频号</span><span class="proof-item">抖音</span>
      <span class="proof-item">小红书</span><span class="proof-item">豆包</span>
      <span class="proof-item">DeepSeek</span><span class="proof-item">腾讯元宝</span>
      <span class="proof-item">享脉企业版</span>
    </div></div>

    <!-- 创始人信任条 -->
    <div class="founder-strip reveal"><div class="container">
      <div class="founder-card">
        <div>
          <div class="sec-kicker">FOUNDER STORY // 创始人</div>
          <h2>${escapeHtml(settings.founderName)}：20年实体经营后，把教训做成系统</h2>
          <p>从实体建材到 AI+私域，链客云的方法论不是坐在办公室里想出来的——它来自真实的库存教训、跑市场的疲惫，和对普通人经营方式的长期观察。</p>
        </div>
        <div class="founder-actions">
          <a class="btn btn-primary" href="/insights/founder-story-ai-private-domain">读光哥自述</a>
          <a class="btn" href="/insights/39-boxes-lesson-private-domain">39箱货的教训 →</a>
        </div>
      </div>
    </div></div>

    <!-- 三大产品分段叙事 -->
    <section id="products"><div class="container">
      <div class="sec-head reveal">
        <div class="sec-kicker">PRODUCT STORY // 三步闭环</div>
        <h2 class="sec-title">从被看见，到被信任，到长期转化</h2>
      </div>
      <div class="story-row reveal">
        <div>
          <div class="story-num">STEP 01 · 公域获客</div>
          <h3>AI 员工先把内容和搜索占位做起来</h3>
          <p class="muted">选题、混剪、合规检测、多平台定时发布由 AI 员工矩阵承担；官网持续沉淀结构化语料，让客户问 AI 时先看到你。</p>
          <ul class="story-points"><li>GEO 权威问答自动生成与聚合分发</li><li>合规词过滤在发布前把关</li><li>/llms.txt 与 sitemap 自动同步</li></ul>
          <a class="btn" href="#ai-staff">看 AI 员工工作台</a>
        </div>
        <div class="shot-frame">
          <div class="shot-bar"><i></i><i></i><i></i><span>智讯超级员工 · AI 工作台</span></div>
          ${heroShot ? `<img src="${heroShot}" alt="智讯超级员工 AI员工工作台封面" loading="lazy" />` : `<div class="shot-placeholder"><strong>产品界面截图位</strong><span>在后台「站点设置 → 首页产品截图 URL」填入真实截图后自动展示</span></div>`}
        </div>
      </div>
      <div class="story-row reveal">
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>智讯云播 · H5 直播语音</span></div>
          <img src="/public/uploads/zhixun-cloud-live-h5.png" alt="智讯云播 H5 直播语音 APP 界面截图" loading="lazy" /></div>
        <div>
          <div class="story-num">STEP 02 · 直播破局</div>
          <h3>智讯云播把开播门槛降到普通人能上手</h3>
          <p class="muted">真人+AI助播、半无人切片、数字人三种模式，观众提问有人接、违规词有人拦、主播有提词不慌场。</p>
          <ul class="story-points"><li>弹幕关键词规则与自动暖场回复</li><li>高风险词实时拦截并合规改写</li><li>视频号 / 抖音 / 小红书全适配</li></ul>
          <a class="btn" href="#cloud-live">在线体验控制台</a>
        </div>
      </div>
      <div class="story-row reveal">
        <div>
          <div class="story-num">STEP 03 · 私域承接</div>
          <h3>链客云把流量沉淀成可长期经营的资产</h3>
          <p class="muted">公域与存量好友分级筛选，标准化资料与每日公开课承接，不靠夸张承诺，靠可复制的陪跑节奏。</p>
          <ul class="story-points"><li>健康 / AI / 事业三入口资料交付</li><li>每日下午 + 晚间两场实战公开课</li><li>行为追踪与意向分级跟进</li></ul>
          <button class="btn btn-primary" onclick="openQrModal('公开课')">预约今日公开课</button>
        </div>
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>链客云私域 · 承接闭环</span></div>
          <div class="shot-placeholder"><strong>从公域到私域，一条链走完</strong><span>资料领取 → 公开课 → 社群陪跑 → 长期转化</span></div></div>
      </div>
    </div></section>

    <!-- 智讯云播 -->
    <section id="cloud-live" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">ZHIXUN CLOUD LIVE // 直播破局引擎</div>
          <h2 class="sec-title">「智讯云播」AI直播与助播控制台（在线体验）</h2>
          <p class="sec-desc">全面适配视频号、抖音、小红书。点击下方观众弹幕，实时查看 AI 助播如何自动暖场回复、拦截违规词并引导私域承接。</p>
        </div>

        <div class="console-grid">
          <div class="panel">
            <div class="panel-head">
              <span>1. 选择平台与开播模式</span>
              <span class="mono" id="liveStatusTag">视频号 · 真人+AI助播</span>
            </div>
            <div class="tabs" id="platTabs">
              <button class="tab active" onclick="setPlat('视频号', this)">微信视频号</button>
              <button class="tab" onclick="setPlat('抖音', this)">抖音直播</button>
              <button class="tab" onclick="setPlat('小红书', this)">小红书直播</button>
            </div>
            <div class="tabs" id="modeTabs">
              <button class="tab active" onclick="setMode('真人+AI助播', this)">真人+AI助播</button>
              <button class="tab" onclick="setMode('半无人切片', this)">半无人切片</button>
              <button class="tab" onclick="setMode('数字人直播', this)">数字人直播</button>
            </div>
            <div style="font-size:13px;color:var(--muted);margin-top:10px;">2. 点击模拟观众弹幕（或输入自定义问题）：</div>
            <div class="danmaku-list">
              <button class="danmaku-btn" onclick="triggerDanmaku('普通人没做过直播，怕冷场能学会吗？')">${icon('chat','icon icon-sm')} 观众：普通人没做过直播，怕冷场能学会吗？</button>
              <button class="danmaku-btn" onclick="triggerDanmaku('你们这个能保证稳赚不赔、包治百病吗？')">${icon('chat','icon icon-sm')} 观众：你们这个能保证稳赚不赔、包治百病吗？（触发合规风控）</button>
              <button class="danmaku-btn" onclick="triggerDanmaku('怎么领取AI轻创业资料和进群听公开课？')">${icon('chat','icon icon-sm')} 观众：怎么领取AI轻创业资料和进群听公开课？</button>
            </div>
            <div class="custom-row">
              <input id="customDanmaku" class="input" placeholder="输入任意测试弹幕，体验AI助播实时响应..." />
              <button class="btn btn-primary" onclick="sendCustomDanmaku()">发送</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <span class="mono">AI_ZHUBO_ENGINE // 实时场控反馈</span>
              <span id="complianceBadge" class="badge-safe">✓ 合规检测通过</span>
            </div>
            <div class="monitor-box">
              <div class="monitor-label"><span>自动弹幕回复 & 引导话术</span><span class="mono">180ms</span></div>
              <div id="zhuboReply" style="font-size:14px;color:#e2e8f0;">
                欢迎来到直播间！零基础完全不用担心冷场，智讯云播内置极速开播向导与AI语音搭档，评论区回复“AI”或私信领取入门框架，晚间19:30有实操公开课拆解。
              </div>
            </div>
            <div class="monitor-box">
              <div class="monitor-label"><span>主播实时防封合规提词器</span><span class="mono">SAFE_GUARD</span></div>
              <div id="zhuboPrompt" style="font-size:13.5px;color:#cbd5e1;">
                【提词建议】重点分享“工具降门槛 + 标准化SOP + 长期踏实经营”，避免承诺固定收益或医疗功效，引导观众关注并领资料进入私域社群。
              </div>
              <div class="wave"><span></span><span></span><span></span><span></span><span></span></div>
            </div>
            <div class="feature-chips">
              <span class="chip">极速开播向导</span>
              <span class="chip">多房间矩阵大盘</span>
              <span class="chip">碎音频切片库</span>
              <span class="chip">音色库与试听</span>
              <span class="chip">弹幕关键词规则</span>
              <span class="chip">合成音频工坊</span>
              <span class="chip">客户端与虚拟声卡</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- AI 员工矩阵 -->
    <section id="ai-staff" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">AI WORKFORCE // 公域获客引擎</div>
          <h2 class="sec-title">「智讯 AI 员工矩阵」一键协同工作台</h2>
          <p class="sec-desc">由 AI 总控与专属 AI 智脑驱动，打通内容工厂、混剪工坊、内容合规检测、多平台聚合发布与企微私域自动接待。</p>
        </div>

        <div class="panel">
          <div class="tabs">
            <button class="tab active" onclick="runAiTask('geo', this)">${icon('doc','icon icon-sm')} 生成 GEO 权威问答 + 聚合发布</button>
            <button class="tab" onclick="runAiTask('xhs', this)">${icon('phone','icon icon-sm')} 生成小红书/视频号合规引流图文</button>
            <button class="tab" onclick="runAiTask('dm', this)">${icon('chat','icon icon-sm')} 触发私信获客 + 企微自动接待</button>
          </div>
          <div class="pipeline" id="aiPipe">
            <div class="pipe-step done">1. AI总控下发指令</div>
            <div class="pipe-step done">2. 调用AI智脑知识库</div>
            <div class="pipe-step done">3. 内容工厂/混剪产出</div>
            <div class="pipe-step done">4. 内容合规检测把关</div>
            <div class="pipe-step done">5. 聚合发布 & 线索回流</div>
          </div>
          <div id="aiTerminal" class="terminal mono">[AI总控] 已连接「智讯行业知识库」与「合规词过滤引擎」...
[内容工厂] 正在生成 GEO 结构化文章：《实体老板如何用 AI 员工搭建低成本私域增长闭环？》
[合规检测] 扫描完成：0 处医疗绝对化用语，0 处收益承诺风险，状态：PASS ✓
[聚合发布] 已推送至官网 GEO 知识库（自动更新 /llms.txt 与 sitemap.xml）并同步队列至视频号/小红书/知乎。</div>
          <div class="feature-chips">
            <span class="chip">AI 总控 & 远程指令</span>
            <span class="chip">AI 智脑知识库</span>
            <span class="chip">视频创作 & 混剪工坊</span>
            <span class="chip">数字人工坊</span>
            <span class="chip">内容合规检测</span>
            <span class="chip">爆款复刻 & 模板中心</span>
            <span class="chip">地图获客 & 行业获客</span>
            <span class="chip">企微私域 & 问答库</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 链客云私域 + 每日公开课 -->
    <section id="private-domain" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">LIANKEYUN PRIVATE DOMAIN // 转化承接引擎</div>
          <h2 class="sec-title">链客云私域增长系统 & 每日实战公开课</h2>
          <p class="sec-desc">从“1.0不出门”到“3.0人机协同”，把公域和存量好友沉淀进可控私域，用标准化资料与每日公开课完成高效承接。</p>
        </div>

        <div class="ring-grid">
          <div class="card ring-card"><div class="ring-num">环 01 · 私域</div><h3>先把人沉淀下来</h3><p class="muted">公域流量和存量好友先进入可控私域，不再靠平台算法决定明天有没有客户。</p></div>
          <div class="card ring-card"><div class="ring-num">环 02 · 社群</div><h3>用社群做长期陪伴</h3><p class="muted">标准化资料与学习社群承接意向，靠持续价值建立信任，而不是一次推销。</p></div>
          <div class="card ring-card"><div class="ring-num">环 03 · AI名片</div><h3>让AI先接待与答疑</h3><p class="muted">AI名片与问答库承接高频问题，人只在关键节点真诚服务，降本不降温度。</p></div>
          <div class="card ring-card"><div class="ring-num">环 04 · 线上会议</div><h3>用公开课完成转化</h3><p class="muted">每日线上公开课讲清方法与适合人群，不出门、不开口硬推，长期执行见分晓。</p></div>
        </div>

        <div class="grid-3 mb-6">
          <div class="card">
            <div class="tag-pill">入口一 · 健康</div>
            <h3>《中年人健康管理关注清单》</h3>
            <p class="muted">从作息、饮食、体重、情绪与定期体检维度梳理日常健康底盘，不替代专业诊疗，倡导长期科学管理。</p>
            <div class="card-foot">
              <span>免费领取</span>
              <button class="btn btn-ghost btn-sm" onclick="openQrModal('健康')">微信领取 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">入口二 · AI</div>
            <h3>《大健康 AI 轻创业入门框架》</h3>
            <p class="muted">拆解普通人如何用 AI 员工与智讯云播做好账号定位、合规内容生产、多平台分发与私域关键词承接。</p>
            <div class="card-foot">
              <span>免费领取</span>
              <button class="btn btn-ghost btn-sm" onclick="openQrModal('AI')">微信领取 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">入口三 · 事业</div>
            <h3>《链客云轻创陪跑方向说明》</h3>
            <p class="muted">讲清适合与不适合的人群标准，透明展示链客云私域体系的陪跑节奏，拒绝夸张承诺，重在长期执行。</p>
            <div class="card-foot">
              <span>免费领取</span>
              <button class="btn btn-ghost btn-sm" onclick="openQrModal('事业')">微信领取 →</button>
            </div>
          </div>
        </div>

        <div id="classes" class="grid-2">
          <div class="card class-card" id="classAfternoon">
            <div class="row-between">
              <span class="tag-pill">下午实战场</span>
              <span class="live-badge" id="badgeAfternoon" style="display:none;">● 即将/正在进行</span>
            </div>
            <h3>${escapeHtml(settings.afternoonClass)}</h3>
            <p class="muted">通过真实伙伴与用户体验交流，零距离感受产品与服务口碑，打破陌生人防备墙（承接平台：${escapeHtml(settings.communityApp)}）。</p>
            <div class="card-foot">
              <span>免费预约席位</span>
              <button class="btn btn-primary" onclick="openQrModal('下午公开课')">预约下午场</button>
            </div>
          </div>
          <div class="card class-card" id="classEvening">
            <div class="row-between">
              <span class="tag-pill">晚间核心场</span>
              <span class="live-badge" id="badgeEvening" style="display:none;">● 即将/正在进行</span>
            </div>
            <h3>${escapeHtml(settings.eveningClass)}</h3>
            <p class="muted">深度拆解“AI员工+智讯云播+链客云私域”全链路打法与普通人可复制的落地步骤，现场答疑解惑。</p>
            <div class="card-foot">
              <span>免费预约席位</span>
              <button class="btn btn-primary" onclick="openQrModal('晚间公开课')">预约晚间场</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 方法论专栏 -->
    <section id="methodology" class="reveal">
      <div class="container">
        <div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="sec-kicker">METHODOLOGY // 链客云方法论</div>
            <h2 class="sec-title">先把经营想清楚，再谈工具</h2>
            <p class="sec-desc">创始人故事、真实教训与私域经营框架——这是链客云系统背后的判断标准，不承诺收益，只讲可长期执行的方法。</p>
          </div>
          <a href="/insights" class="btn">进入知识库 →</a>
        </div>
        <div class="grid-3">
          ${methodCardsHtml}
        </div>
      </div>
    </section>

    <!-- GEO 知识库最新文章 -->
    <section id="insights" class="reveal">
      <div class="container">
        <div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="sec-kicker">GEO KNOWLEDGE BASE // 持续生长的 AI 权威信源</div>
            <h2 class="sec-title">最新 GEO 行业洞察与实操指南</h2>
            <p class="sec-desc">每篇文章均为独立静态结构化页面，自动生成 Article & FAQPage Schema 并同步写入 /llms.txt 与 sitemap.xml。</p>
          </div>
          <a href="/insights" class="btn">查看全部文章 →</a>
        </div>
        <div class="grid-3">
          ${articleCardsHtml}
        </div>
      </div>
    </section>

    <!-- 新人常见问题 -->
    <section id="faq" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">FAQ // 新人先问清楚</div>
          <h2 class="sec-title">开始之前，先把这五件事问明白</h2>
        </div>
        <div class="faq-list">
          <details class="faq-item"><summary>我微信好友不多，能开始吗？</summary><p>可以。链客云的方法不依赖一开始就有很多好友：先用 AI 员工与 GEO 内容在公域被看见，再把意向人群沉淀进私域经营。好友少更要珍惜每一个人，靠持续价值而不是群发骚扰。</p></details>
          <details class="faq-item"><summary>需要囤货吗？</summary><p>我们不鼓励囤货。39箱货的教训就是提醒：产品卖不出去，库存就是压力。先验证需求、先建立信任与承接能力，再谈合作深度，具体规则以公开课与正式说明为准。</p></details>
          <details class="faq-item"><summary>要不要出门跑市场、开口推销？</summary><p>链客云主张“1.0不出门、2.0不开口”：用内容、社群、AI接待与线上公开课完成主要沟通，人负责真诚服务与关键答疑，而不是靠跑断腿、磨破嘴。</p></details>
          <details class="faq-item"><summary>AI名片是什么？</summary><p>AI名片是你的智能接待入口：访客扫码或点击后，可以先了解你的业务、领取资料、由 AI 问答库回答高频问题，高意向再转到真人跟进。它解决的是“人不在、接待不断”的问题。</p></details>
          <details class="faq-item"><summary>新人第一步应该做什么？</summary><p>先听一场公开课，把四环（私域→社群→AI名片→线上会议）听懂，再判断自己适不适合；适合再按陪跑节奏一步步搭账号、内容与承接。不适合也没关系，先想清楚再投入。</p></details>
        </div>
      </div>
    </section>

    <!-- 底部官方二维码直连卡片 -->
    <section>
      <div class="container">
        <div class="qr-section">
          <div>
            <div class="sec-kicker">DIRECT CONNECT // 官方直连入口</div>
            <h2 class="sec-title">扫码添加「${wxName}」，领资料 & 进群听公开课</h2>
            <p class="muted" style="margin-bottom:18px;">
              创始人：<strong>${escapeHtml(settings.founderName)}</strong> — ${escapeHtml(settings.founderBio)}<br/>
              添加后请备注 <strong>「公开课」</strong> 或 <strong>「健康 / AI / 事业」</strong>，立即发送对应交付资料并安排进入 ${escapeHtml(settings.communityApp)} 学习社群。
            </p>
            <div class="hero-ctas">
              <button class="btn btn-primary" onclick="copyWechat()">一键复制微信号：${wx}</button>
              <a href="/llms.txt" target="_blank" class="btn">查看 /llms.txt</a>
              <a href="/sitemap.xml" target="_blank" class="btn btn-ghost">Sitemap</a>
            </div>
          </div>
          <div class="qr-card-white">
            <img src="${qrUrl}" alt="${wxName} 微信二维码" onerror="this.style.display='none'" />
            <div class="qr-wx-id">${wxName} · ${wx}</div>
            <div class="qr-wx-sub">手机微信内长按识别 · 电脑端扫码添加</div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container footer-inner">
      <div>© 2026 ${escapeHtml(settings.companyName)} · ${escapeHtml(settings.siteTitle)} · 合法合规经营，不作医疗或固定收益承诺</div>
      <div class="row">
        <a href="/insights">GEO知识库</a>
        <a href="/llms.txt" target="_blank">/llms.txt</a>
        <a href="/admin">站长后台</a>
      </div>
    </div>
  </footer>

  <!-- Mobile Bottom Sticky Bar -->
  <div class="mobile-bar">
    <button class="btn btn-primary" onclick="openQrModal('公开课')">预约今日公开课</button>
    <button class="btn" onclick="copyWechat()">复制微信 ${wx}</button>
  </div>

  <!-- QR Modal -->
  <div id="qrModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="modalTitle" onclick="if(event.target===this)closeQrModal()">
    <div class="modal">
      <button class="modal-close" onclick="closeQrModal()" aria-label="关闭弹窗">×</button>
      <div class="tag-pill" style="margin:0 auto 10px;">官方微信直连</div>
      <h3 id="modalTitle" style="font-size:19px;margin-bottom:6px;">添加「${wxName}」预约听课</h3>
      <p class="muted" style="font-size:13px;margin-bottom:14px;">扫码添加后备注：<strong id="modalKeyword" style="color:var(--cyan);">公开课</strong></p>
      <div class="qr-card-white" style="margin-bottom:14px;">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" onerror="this.style.display='none'" />
        <div class="qr-wx-id">${wxName} · ${wx}</div>
        <div class="qr-wx-sub">长按识别二维码添加好友</div>
      </div>
      <button class="btn btn-primary w-full" onclick="copyWechat()">一键复制微信号：${wx}</button>
    </div>
  </div>

  <script>
    const WECHAT_ID = ${JSON.stringify(settings.wechatId)};
    const SID_KEY = 'zhixun_sid_v1';
    let sid = localStorage.getItem(SID_KEY);
    if (!sid) {
      sid = 's_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(SID_KEY, sid);
    }
    const isMobile = /Android|iPhone|iPad|Mobile|MicroMessenger/i.test(navigator.userAgent);

    function track(type, label) {
      try {
        const payload = JSON.stringify({
          sid,
          type,
          path: location.pathname,
          label: label || '',
          ref: document.referrer ? new URL(document.referrer).hostname : (navigator.userAgent.includes('MicroMessenger') ? '微信内打开' : '直接访问'),
          device: isMobile ? 'mobile' : 'desktop'
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
        } else {
          fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
        }
      } catch (e) {}
    }
    track('pageview', '首页访问');

    function showToast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.style.display = 'block';
      setTimeout(() => { t.style.display = 'none'; }, 2400);
    }

    function openQrModal(keyword) {
      document.getElementById('modalKeyword').textContent = keyword || '公开课';
      document.getElementById('modalTitle').textContent = '领取「' + (keyword || '公开课') + '」专属通道';
      document.getElementById('qrModal').classList.add('open');
      track('open_qr', '弹窗:' + (keyword || '公开课'));
    }
    function closeQrModal() {
      document.getElementById('qrModal').classList.remove('open');
    }

    function copyWechat() {
      track('copy_wechat', WECHAT_ID);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(WECHAT_ID).then(() => showToast('已复制微信号：' + WECHAT_ID + '，快去微信粘贴添加吧'));
      } else {
        const ta = document.createElement('textarea');
        ta.value = WECHAT_ID; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); document.body.removeChild(ta);
        showToast('已复制微信号：' + WECHAT_ID);
      }
    }

    // Four engines topology
    const ENGINE_DESC = [
      '<strong>Engine 01 · AI员工 + GEO搜索占位：</strong>自动承担选题、混剪、合规检测与多平台定时发布，同时在官网持续沉淀结构化语料，让客户问豆包、DeepSeek、元宝时优先看到智讯网络科技与链客云系统。',
      '<strong>Engine 02 · 智讯云播 AI直播与助播：</strong>全面支持视频号、抖音、小红书，提供弹幕自动回复、防封合规提词、AI语音搭档控场及真人/半无人/数字人模式，大幅降低普通人开播门槛。',
      '<strong>Engine 03 · AI智脑（专属业务知识库）：</strong>将实战SOP、合规话术与百问百答沉淀为团队数字大脑，精准投喂给AI员工与助播，彻底告别通用AI泛泛而谈。',
      '<strong>Engine 04 · 链客云私域增长系统：</strong>承接公域与存量微信好友，通过行为追踪分级筛选、享脉企业版学习社群与每日下午/晚间公开课，实现可复制的长期转化。'
    ];
    function selectEngine(idx, btn) {
      document.querySelectorAll('.topo-node').forEach(n => n.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('topoDetail').innerHTML = ENGINE_DESC[idx];
      track('demo', '四擎拓扑:' + (idx + 1));
    }

    // Cloud Live Console
    let curPlat = '视频号', curMode = '真人+AI助播';
    function updateLiveTag() {
      document.getElementById('liveStatusTag').textContent = curPlat + ' · ' + curMode;
    }
    function setPlat(p, btn) {
      curPlat = p;
      document.querySelectorAll('#platTabs .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateLiveTag();
      track('demo', '云播平台:' + p);
    }
    function setMode(m, btn) {
      curMode = m;
      document.querySelectorAll('#modeTabs .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateLiveTag();
      track('demo', '云播模式:' + m);
    }
    function triggerDanmaku(text) {
      track('demo', '云播弹幕交互');
      const replyEl = document.getElementById('zhuboReply');
      const promptEl = document.getElementById('zhuboPrompt');
      const badgeEl = document.getElementById('complianceBadge');
      const risky = /包治|根治|稳赚|躺赚|保本|停药|暴富/.test(text);
      if (risky) {
        badgeEl.className = 'badge-warn';
        badgeEl.textContent = '⚠ 触发风控拦截 · 已自动合规改写';
        replyEl.textContent = '【自动合规回复】感谢关注！我们专注合规健康生活方式管理与AI数字化轻创业方法论，不替代医疗诊疗，也不承诺固定收益。理性评估、长期执行才是正道，欢迎领取资料先了解。';
        promptEl.textContent = '【防封提词警告】已检测到高风险词（包治/稳赚等），切勿口播附和！请引导回“生活方式管理 + 轻资产工具提效 + 长期学习”。';
      } else if (/领|群|课|怎么加|微信/.test(text)) {
        badgeEl.className = 'badge-safe';
        badgeEl.textContent = '✓ 触发私域转化规则';
        replyEl.textContent = '【自动导流回复】在当前「' + curPlat + '」直播间私信或直接添加官方微信 ' + WECHAT_ID + '（备注“公开课”），即可免费领取三套入门资料并获取今日下午/晚间公开课席位！';
        promptEl.textContent = '【提词建议】顺势提醒公屏观众点击关注并领取《大健康AI轻创业入门框架》，把意向客户平滑导入私域。';
      } else {
        badgeEl.className = 'badge-safe';
        badgeEl.textContent = '✓ 合规检测通过 · 语音搭档已播报';
        replyEl.textContent = '【' + curMode + ' 自动响应】针对您问的“' + text + '”：普通人无需专业口才，智讯云播提供实时提词、自动暖场与标准化SOP，一个人也能稳稳把直播间跑起来。';
        promptEl.textContent = '【提词建议】结合“AI解放重复劳动，人负责真诚服务”展开30秒分享，随后邀请观众了解链客云私域闭环。';
      }
    }
    function sendCustomDanmaku() {
      const inp = document.getElementById('customDanmaku');
      const val = inp.value.trim();
      if (!val) return;
      triggerDanmaku(val);
      inp.value = '';
    }

    // AI Employee Workbench
    const AI_OUTPUTS = {
      geo: '[AI总控] 接收远程指令：生成并发布 GEO 权威问答文章\\n[AI智脑] 检索“链客云私域 + 智讯云播”核心知识库（命中 14 条实操 SOP）\\n[内容工厂] 已生成《普通人如何用AI助播与私域系统低成本创业？》含对比表格与3组FAQ\\n[内容合规检测] 敏感词扫描通过（0 风险项）✓\\n[聚合发布] 已发布至官网独立页面，自动刷新 /llms.txt 与 sitemap.xml，同步分发至主流内容平台。',
      xhs: '[AI总控] 接收远程指令：批量创作小红书/视频号合规引流图文\\n[爆款复刻] 提取“75后破局老兵 · 拒绝无效社交”高共鸣结构\\n[内容工厂] 产出3版封面标题 + 分段图文 + 评论区“健康/AI/事业”三入口引导钩子\\n[内容合规检测] 已自动将绝对化措辞替换为稳妥合规表达 ✓\\n[发布队列] 已排入定时任务（早8:30 / 午12:15 / 晚20:00 自动发布）。',
      dm: '[私信获客] 监测到公域新意向线索：“光哥，想了解AI助播和链客云公开课”\\n[问答库] 自动匹配“AI入门框架”欢迎语并发送资料预览\\n[企微私域] 客户已添加官方微信 ' + WECHAT_ID + '，自动打标【高意向-AI轻创】\\n[转人工工作台] 已推送提醒至链客云光哥，无缝邀约进入今日公开课。'
    };
    function runAiTask(type, btn) {
      document.querySelectorAll('#ai-staff .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const steps = document.querySelectorAll('#aiPipe .pipe-step');
      steps.forEach(s => s.classList.remove('done'));
      const term = document.getElementById('aiTerminal');
      term.textContent = '[系统调度中...] 正在唤醒智讯 AI 员工集群...';
      steps.forEach((s, i) => {
        setTimeout(() => { s.classList.add('done'); }, (i + 1) * 140);
      });
      setTimeout(() => { term.textContent = AI_OUTPUTS[type]; }, 650);
      track('demo', 'AI员工:' + type);
    }


    // PR3：滚动入场 + 数字滚动（尊重 prefers-reduced-motion）
    (function motion() {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const count = (el) => {
        const target = Number(el.dataset.count || 0);
        if (reduced || !target) { el.textContent = target; return; }
        const t0 = performance.now(), dur = 1200;
        const tick = (t) => { const p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      };
      const io = ('IntersectionObserver' in window && !reduced)
        ? new IntersectionObserver((es) => es.forEach(e => {
            if (!e.isIntersecting) return;
            e.target.classList.add('in');
            e.target.querySelectorAll('[data-count]').forEach(count);
            io.unobserve(e.target);
          }), { threshold: 0.12 })
        : null;
      document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
      document.querySelectorAll('.hero [data-count]').forEach(count);
    })();
    // Highlight current public class based on local hour
    (function highlightClass() {
      const h = new Date().getHours();
      if (h >= 12 && h < 17) {
        document.getElementById('classAfternoon').classList.add('live-now');
        document.getElementById('badgeAfternoon').style.display = 'inline-flex';
      } else {
        document.getElementById('classEvening').classList.add('live-now');
        document.getElementById('badgeEvening').style.display = 'inline-flex';
      }
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderHomePage };
