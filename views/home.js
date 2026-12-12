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
  <title>${escapeHtml(settings.siteTitle)} — 免费学习 · 产品体验 · 销售闭环</title>
  <meta name="description" content="${escapeHtml(settings.companyName)}围绕免费学习、产品体验和持续服务，提供 AI 员工、智讯云播与私域运营工具，帮助用户减少外出奔波与重复讲解。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${escapeHtml(settings.siteTitle)} — 不出门，不开口，把产品卖爆" />
  <meta property="og:description" content="免费学习、申请产品体验，用 AI 员工、智讯云播与私域服务工具，跑通从学习到服务的产品销售闭环。" />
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
    .hero-note { max-width: 600px; margin-top: 16px; color: var(--muted); font-size: 12px; line-height: 1.65; }
    .dot-ok { width: 7px; height: 7px; border-radius: 50%; background: var(--emerald); box-shadow: 0 0 8px var(--emerald); }
    .journey-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .journey-step { min-height: 210px; display: flex; flex-direction: column; }
    .journey-step .step-index { color: var(--cyan); font-size: 12px; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 12px; }
    .journey-step h3 { font-size: 18px; margin-bottom: 8px; }
    .journey-step p { color: var(--muted); font-size: 13.5px; flex: 1; }
    .journey-step .btn { align-self: flex-start; margin-top: 14px; }
    .flow-note { margin-top: 18px; padding: 14px 16px; border: 1px solid var(--border); border-radius: 12px; color: var(--muted); font-size: 13px; }

    /* Sales journey panel */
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
      display: block; text-decoration: none;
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


    /* 首页视觉样式：Hero 光晕、入场动画、闭环步骤与产品演示 */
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
      .journey-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .proof-inner { gap:10px 20px; } .proof-item{font-size:14px;}
    }
    @media (max-width: 600px) {
      .journey-grid { grid-template-columns:1fr; }
      .journey-step { min-height:0; }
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
        <a href="#journey">闭环怎么跑</a>
        <a href="#classes">免费学习</a>
        <a href="#experience">产品体验</a>
        <a href="#tools">工具支持</a>
        <a href="/insights">实操知识库</a>
      </nav>
      <div class="nav-actions">
        <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
      </div>
    </div>
  </header>

  <main>
    <!-- Hero -->
    <section class="hero">
      <div class="hero-orb orb-a" aria-hidden="true"></div><div class="hero-orb orb-b" aria-hidden="true"></div>
      <div class="container hero-grid">
        <div>
          <div class="eyebrow">免费学习 · 免费产品体验 · 工具协同</div>
          <h1>不出门，不开口，<br /><span class="grad">把产品卖爆</span></h1>
          <p class="hero-lead">
            把销售拆成可以跟着学的步骤：先免费学习、申请产品体验，再用 AI 员工辅助内容、智讯云播辅助直播答疑、链客云支持服务跟进。<strong>少跑腿、少重复讲解，把时间留给真正需要的人。</strong>
          </p>
          <div class="hero-ctas">
            <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费开始学习</button>
            <button class="btn" onclick="openQrModal('产品体验')">申请免费领产品</button>
            <a href="#journey" class="btn btn-ghost">先看闭环怎么跑</a>
          </div>
          <div class="hero-badges" style="margin-top:18px;">
            <span><i class="dot-ok"></i>先学方法，再申请体验</span>
            <span><i class="dot-ok"></i>AI协助重复流程，人工做好服务</span>
            <span><i class="dot-ok"></i>按自己的节奏了解与选择</span>
          </div>
          <p class="hero-note">“把产品卖爆”表达的是经营目标，不代表销量或收入保证。AI 工具用于辅助流程，实际结果受产品、市场与执行等因素影响；产品体验的具体规则以申请说明为准。</p>
        </div>

        <div class="panel">
          <div class="panel-head">
            <span class="mono">从学习到服务 // 四步示意</span>
            <span class="tag-pill">闭环流程</span>
          </div>
          <div class="topo-grid">
            <a class="topo-node" href="#learning">
              <div class="topo-num">STEP 01</div>
              <div class="topo-title">免费学习</div>
              <div class="topo-sub">先了解方法与产品信息</div>
            </a>
            <a class="topo-node" href="#experience">
              <div class="topo-num">STEP 02</div>
              <div class="topo-title">申请产品体验</div>
              <div class="topo-sub">查看产品与申领规则</div>
            </a>
            <a class="topo-node" href="#tools">
              <div class="topo-num">STEP 03</div>
              <div class="topo-title">工具协同</div>
              <div class="topo-sub">内容、直播、跟进有章可循</div>
            </a>
            <a class="topo-node" href="#service">
              <div class="topo-num">STEP 04</div>
              <div class="topo-title">持续服务</div>
              <div class="topo-sub">答疑、反馈与售后支持</div>
            </a>
          </div>
          <div class="topo-detail">
            <strong>不是保证结果的捷径，而是一套可学习、可实践的流程。</strong>先充分了解，再自行决定是否体验、购买或合作。
          </div>
        </div>
      </div>
    </section>


    <!-- 闭环路径：免费学习 → 产品体验 → 工具协同 → 持续服务 -->
    <section id="journey" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">LEARN · EXPERIENCE · SERVE</div>
          <h2 class="sec-title">不用先成为销售高手，跟着四步慢慢跑</h2>
          <p class="sec-desc">先学会方法，再了解产品和工具；每一步都讲清楚怎么做、有哪些条件、下一步是什么。</p>
        </div>
        <div class="journey-grid">
          <article class="card journey-step" id="learning">
            <div class="step-index">STEP 01 · 免费学习</div>
            <h3>先把方法学明白</h3>
            <p>从产品信息、客户常见问题到内容和跟进流程，按主题参加公开课或领取入门资料。</p>
            <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费开始学习</button>
          </article>
          <article class="card journey-step" id="experience">
            <div class="step-index">STEP 02 · 产品体验</div>
            <h3>了解后再申请体验</h3>
            <p>先查看产品介绍与使用说明，再咨询体验产品、申领条件、名额和配送方式。</p>
            <button class="btn" onclick="openQrModal('产品体验')">申请免费领产品</button>
          </article>
          <article class="card journey-step">
            <div class="step-index">STEP 03 · 工具协同</div>
            <h3>减少重复劳动</h3>
            <p>用 AI 员工辅助内容准备、智讯云播辅助直播答疑、链客云支持客户服务跟进。</p>
            <a class="btn" href="#tools">看看工具怎么配合</a>
          </article>
          <article class="card journey-step" id="service">
            <div class="step-index">STEP 04 · 持续服务</div>
            <h3>重视反馈与售后</h3>
            <p>记录客户问题和体验反馈，按实际产品说明提供服务；需要专业帮助时及时转人工。</p>
            <button class="btn btn-ghost" onclick="openQrModal('服务答疑')">咨询学习与服务</button>
          </article>
        </div>
        <div class="flow-note">产品体验是否可申请、具体产品和配送规则以实际活动说明为准。体验不构成疗效或销售结果承诺。</div>
      </div>
    </section>

    <!-- 免费学习与体验入口 -->
    <section id="classes" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">FREE LEARNING // 闭环的第一步</div>
          <h2 class="sec-title">先免费学，再了解产品和工具</h2>
          <p class="sec-desc">从产品信息、销售流程到 AI 工具实操，先把方法和规则弄清楚。学习、产品体验与后续合作分别说明，不要求先购买。</p>
        </div>

        <div class="grid-3 mb-6">
          <div class="card">
            <div class="tag-pill">免费学习 · 产品基础</div>
            <h3>《产品信息与体验申请说明》</h3>
            <p class="muted">了解产品资料、使用说明和常见问题；产品体验的具体内容、申请条件与配送安排，以官方回复为准。</p>
            <div class="card-foot">
              <span>先了解，再申请</span>
              <button class="btn btn-ghost btn-sm" onclick="openQrModal('产品体验')">了解产品体验 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">免费学习 · 销售流程</div>
            <h3>《从学习到服务的四步流程》</h3>
            <p class="muted">梳理免费学习、申请体验、工具协同和持续服务，了解每一步要准备什么、如何回应客户问题。</p>
            <div class="card-foot">
              <span>按步骤入门</span>
              <button class="btn btn-ghost btn-sm" onclick="openQrModal('免费学习')">领取入门资料 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">免费学习 · 工具实操</div>
            <h3>《AI 员工与智讯云播入门》</h3>
            <p class="muted">看看 AI 如何辅助内容准备、直播答疑和服务跟进；了解工具能力边界，再选择适合自己的用法。</p>
            <div class="card-foot">
              <span>工具为流程服务</span>
              <a class="btn btn-ghost btn-sm" href="#tools">查看工具示例 →</a>
            </div>
          </div>
        </div>

        <div class="row-between" style="margin:18px 0 14px;">
          <div>
            <div class="sec-kicker">FREE CLASS // 免费学习安排</div>
            <h3 style="font-size:21px;margin:0;">公开课与实操答疑</h3>
          </div>
          <span class="muted" style="font-size:12px;">开课时间与报名方式以实际通知为准</span>
        </div>
        <div class="grid-2">
          <div class="card class-card">
            <div class="row-between">
              <span class="tag-pill">免费学习 · 产品答疑</span>
            </div>
            <h3>产品信息与体验答疑</h3>
            <p class="muted">围绕产品信息、体验方式与实际问题交流。开课情况、具体内容和参加方式请先咨询确认。</p>
            <div class="card-foot">
              <span>先咨询课程安排</span>
              <button class="btn btn-primary" onclick="openQrModal('免费学习')">咨询学习安排</button>
            </div>
          </div>
          <div class="card class-card">
            <div class="row-between">
              <span class="tag-pill">免费学习 · 闭环实操</span>
            </div>
            <h3>从学习到服务的闭环实操</h3>
            <p class="muted">了解产品销售闭环与工具协同的实操步骤，并可就学习和体验流程提出问题。安排以实际通知为准。</p>
            <div class="card-foot">
              <span>先咨询课程安排</span>
              <button class="btn btn-primary" onclick="openQrModal('免费学习')">咨询学习安排</button>
            </div>
          </div>
        </div>
        <div class="flow-note">免费学习与产品体验申请是不同事项。产品领取的范围、资格、数量和配送等规则，以具体活动说明为准；不承诺疗效、销量或收入。</div>
      </div>
    </section>

    <div class="proof-strip reveal"><div class="container proof-inner">
      <span class="proof-label">一条容易理解的路径</span>
      <span class="proof-item">免费学习</span><span class="proof-item">了解产品</span>
      <span class="proof-item">工具协同</span><span class="proof-item">持续服务</span>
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

    <!-- 为闭环提供支持的工具 -->
    <section id="tools"><div class="container">
      <div class="sec-head reveal">
        <div class="sec-kicker">TOOLS THAT SUPPORT THE LOOP</div>
        <h2 class="sec-title">把重复工作交给工具，把重要服务留给人</h2>
        <p class="sec-desc">这些工具是学习和服务流程的辅助，不是销量保证；先看清楚实际功能，再决定是否适合自己。</p>
      </div>
      <div class="story-row reveal">
        <div>
          <div class="story-num">工具 01 · AI 员工</div>
          <h3>让内容准备更有章法</h3>
          <p class="muted">围绕产品资料和经过确认的业务知识整理内容草稿，帮助团队减少重复准备；发布前仍应由负责人核对事实和表达。</p>
          <ul class="story-points"><li>把常见问题整理成可复用的内容</li><li>按流程准备图文或视频脚本</li><li>重要信息由人工审核确认</li></ul>
          <a class="btn" href="#ai-staff">了解 AI 员工示例</a>
        </div>
        <div class="shot-frame">
          <div class="shot-bar"><i></i><i></i><i></i><span>智讯超级员工 · 产品封面示意</span></div>
          ${heroShot ? `<img src="${heroShot}" alt="智讯超级员工产品封面示意图" loading="lazy" />` : `<div class="shot-placeholder"><strong>AI 员工产品图</strong><span>可在后台设置真实产品界面或演示图</span></div>`}
        </div>
      </div>
      <div class="story-row reveal">
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>智讯云播 · H5 界面示意</span></div>
          <img src="/public/uploads/zhixun-cloud-live-h5.png" alt="智讯云播 H5 直播语音 APP 界面示意图" loading="lazy" /></div>
        <div>
          <div class="story-num">工具 02 · 智讯云播</div>
          <h3>让直播答疑更有准备</h3>
          <p class="muted">提前整理常见问题和产品资料，直播时按标准流程回应；涉及个人健康或具体效果的问题，不替代专业诊疗，转由合适人员处理。</p>
          <ul class="story-points"><li>预先准备常见问题与回答</li><li>提示需要人工确认的敏感问题</li><li>按实际产品能力选择使用方式</li></ul>
          <a class="btn" href="#cloud-live">看云播交互示例</a>
        </div>
      </div>
      <div class="story-row reveal">
        <div>
          <div class="story-num">工具 03 · 链客云服务跟进</div>
          <h3>把客户问题和后续服务接起来</h3>
          <p class="muted">在用户主动咨询或同意联系后，按需求提供资料、答疑和售后跟进；不以无差别群发或强迫购买代替服务。</p>
          <ul class="story-points"><li>按用户主动选择的主题提供资料</li><li>记录问题，必要时转人工处理</li><li>尊重用户意愿和联系偏好</li></ul>
          <button class="btn btn-primary" onclick="openQrModal('服务答疑')">了解服务支持</button>
        </div>
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>服务流程示意</span></div>
          <div class="shot-placeholder"><strong>从学习到售后，服务不断线</strong><span>咨询 → 体验 → 反馈 → 答疑与售后</span></div></div>
      </div>
    </div></section>

    <!-- 智讯云播 -->
    <section id="cloud-live" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">工具支持 · 直播答疑示例</div>
          <h2 class="sec-title">智讯云播：把产品问题讲清楚</h2>
          <p class="sec-desc">以下为页面内的交互示意，不是接入中的直播服务，也不代表实际响应速度、平台审核结果或销售表现。选一个常见问题，看看怎样给出清楚、克制并适时转人工的答复。</p>
        </div>

        <div class="console-grid">
          <div class="panel">
            <div class="panel-head">
              <span>1. 选择演示场景</span>
              <span class="mono" id="liveStatusTag">产品答疑示例</span>
            </div>
            <div class="tabs" id="platTabs">
              <button class="tab active" onclick="setPlat('视频号场景', this)">视频号场景</button>
              <button class="tab" onclick="setPlat('抖音场景', this)">抖音场景</button>
              <button class="tab" onclick="setPlat('小红书场景', this)">小红书场景</button>
            </div>
            <div class="tabs" id="modeTabs">
              <button class="tab active" onclick="setMode('真人主持示例', this)">真人主持示例</button>
              <button class="tab" onclick="setMode('问题答疑示例', this)">问题答疑示例</button>
              <button class="tab" onclick="setMode('人工跟进示例', this)">人工跟进示例</button>
            </div>
            <div style="font-size:13px;color:var(--muted);margin-top:10px;">2. 点击常见问题，或输入问题查看示例回复：</div>
            <div class="danmaku-list">
              <button class="danmaku-btn" onclick="triggerDanmaku('普通人没做过直播，怕冷场能学会吗？')">${icon('chat','icon icon-sm')} 观众：普通人没做过直播，怕冷场能学会吗？</button>
              <button class="danmaku-btn" onclick="triggerDanmaku('产品的具体功效或销售收入可以保证吗？')">${icon('chat','icon icon-sm')} 观众：产品效果或销售收入可以保证吗？</button>
              <button class="danmaku-btn" onclick="triggerDanmaku('怎么领取免费学习资料并申请产品体验？')">${icon('chat','icon icon-sm')} 观众：如何学习并申请产品体验？</button>
            </div>
            <div class="custom-row">
              <input id="customDanmaku" class="input" placeholder="输入问题，查看页面内的模拟回复..." />
              <button class="btn btn-primary" onclick="sendCustomDanmaku()">查看示例</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <span class="mono">直播答疑 // 前端交互示意</span>
              <span id="complianceBadge" class="badge-safe">示例回复</span>
            </div>
            <div class="monitor-box">
              <div class="monitor-label"><span>参考回复示例</span><span class="mono">非实时服务</span></div>
              <div id="zhuboReply" style="font-size:14px;color:#e2e8f0;">
                欢迎了解。可以先参加免费学习，看看产品资料与体验规则，再决定是否申请；每个人的实际情况不同，具体产品信息请以正式说明为准。
              </div>
            </div>
            <div class="monitor-box">
              <div class="monitor-label"><span>沟通提示示例</span><span class="mono">需人工核实</span></div>
              <div id="zhuboPrompt" style="font-size:13.5px;color:#cbd5e1;">
                【提示】说明清楚学习安排、产品信息和申请条件；不要承诺疗效或收入。超出已核实资料的问题，先记录并转交人工答复。
              </div>
              <div class="wave"><span></span><span></span><span></span><span></span><span></span></div>
            </div>
            <div class="feature-chips">
              <span class="chip">直播提纲</span>
              <span class="chip">常见问题整理</span>
              <span class="chip">产品资料核对</span>
              <span class="chip">体验申请说明</span>
              <span class="chip">问题转人工</span>
              <span class="chip">服务记录</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- AI 员工矩阵 -->
    <section id="ai-staff" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">工具支持 · 内容准备示例</div>
          <h2 class="sec-title">AI 员工：让产品知识更容易整理和复用</h2>
          <p class="sec-desc">这一块是页面内的流程示意，不代表已连接真实 AI 工作台。AI 可以协助整理产品资料与内容草稿；事实、合规表达和最终发布仍由负责人核对。</p>
        </div>

        <div class="panel">
          <div class="tabs">
            <button class="tab active" onclick="runAiTask('geo', this)">${icon('doc','icon icon-sm')} 整理产品常见问题</button>
            <button class="tab" onclick="runAiTask('xhs', this)">${icon('phone','icon icon-sm')} 准备内容草稿</button>
            <button class="tab" onclick="runAiTask('dm', this)">${icon('chat','icon icon-sm')} 设计客户服务跟进</button>
          </div>
          <div class="pipeline" id="aiPipe">
            <div class="pipe-step done">1. 整理已确认的产品资料</div>
            <div class="pipe-step done">2. 归纳用户常见问题</div>
            <div class="pipe-step done">3. 准备内容或答疑草稿</div>
            <div class="pipe-step done">4. 人工核对事实与表达</div>
            <div class="pipe-step done">5. 按用户意愿提供服务</div>
          </div>
          <div id="aiTerminal" class="terminal mono">[页面演示] 选择“整理产品常见问题”流程...
[资料准备] 汇总经确认的产品说明与常见咨询
[内容草稿] 按用户问题整理一份便于阅读的答复草稿
[人工核对] 核实事实、适用范围与表达后再使用
[服务跟进] 仅按用户主动选择和实际规则提供资料或答疑</div>
          <div class="feature-chips">
            <span class="chip">知识库整理</span>
            <span class="chip">常见问题归纳</span>
            <span class="chip">内容草稿准备</span>
            <span class="chip">事实与表达核对</span>
            <span class="chip">直播提纲</span>
            <span class="chip">人工发布确认</span>
            <span class="chip">客户服务记录</span>
            <span class="chip">尊重联系意愿</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 私域承接：把体验、答疑与售后服务接起来 -->
    <section id="private-domain" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">LIANKEYUN // 产品销售闭环的线上承接</div>
          <h2 class="sec-title">从产品了解，到体验反馈与持续服务</h2>
          <p class="sec-desc">私域、社群、AI名片和线上会议都服务于同一件事：让用户自愿了解、申请体验、提问并获得后续支持。工具用于辅助流程，不替代人工判断。</p>
        </div>
        <div class="ring-grid">
          <div class="card ring-card"><div class="ring-num">环 01 · 私域</div><h3>让学习与产品信息有入口</h3><p class="muted">用户可以主动了解免费学习安排、产品资料和体验申请方式，减少线下逐一介绍。</p></div>
          <div class="card ring-card"><div class="ring-num">环 02 · 社群</div><h3>用学习社群持续答疑</h3><p class="muted">按主题分享学习内容、产品说明与实际活动规则；不把进群或购买设为学习前提。</p></div>
          <div class="card ring-card"><div class="ring-num">环 03 · AI名片</div><h3>让工具辅助接待与整理</h3><p class="muted">AI员工和知识库可辅助整理高频问题与内容草稿；重要产品信息由负责人核实后再回复。</p></div>
          <div class="card ring-card"><div class="ring-num">环 04 · 线上会议</div><h3>用线上交流说明流程</h3><p class="muted">公开课或线上答疑用于讲清学习、产品体验和服务方式；场次与报名安排以实际通知为准。</p></div>
        </div>
        <div class="hero-ctas">
          <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
          <button class="btn" onclick="openQrModal('产品体验')">申请产品体验</button>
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
            <div class="sec-kicker">PRACTICAL KNOWLEDGE // 学习与经营参考</div>
            <h2 class="sec-title">从产品了解，到内容和服务实操</h2>
            <p class="sec-desc">这里整理产品、直播答疑与私域服务的实操内容，帮助你在学习、体验和后续跟进时快速查找资料。</p>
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
          <details class="faq-item"><summary>我微信好友不多，能开始吗？</summary><p>可以先从免费学习开始，了解产品资料、申请规则和工具流程。是否适合继续经营，可按自己的时间、预算和意愿评估；不保证客户数量或销售结果。</p></details>
          <details class="faq-item"><summary>需要囤货吗？</summary><p>先了解产品供应、体验活动和合作规则，再按实际需求决定；不建议未验证需求前大量备货。产品体验与后续合作分别说明，具体以正式规则为准。</p></details>
          <details class="faq-item"><summary>要不要出门跑市场、开口推销？</summary><p>经营方向是减少线下奔波和重复介绍：可用内容、社群、线上答疑与 AI 工具辅助流程。但这不代表完全不用沟通，产品说明、实际答疑和售后仍需要人工负责。</p></details>
          <details class="faq-item"><summary>AI名片是什么？</summary><p>AI名片是链客云四环中的线上介绍与咨询入口，可用于让用户了解资料或提交问题。页面中的互动只是示意，具体功能和接待方式以实际产品说明为准。</p></details>
          <details class="faq-item"><summary>新人第一步应该做什么？</summary><p>先免费学习，了解产品信息、体验申请规则和服务流程；再结合自己的情况判断是否申请体验或继续合作。AI员工、智讯云播与链客云都是辅助环节，实际安排以具体说明为准。</p></details>
        </div>
      </div>
    </section>

    <!-- 底部官方二维码直连卡片 -->
    <section>
      <div class="container">
        <div class="qr-section">
          <div>
            <div class="sec-kicker">START HERE // 免费学习与产品体验</div>
            <h2 class="sec-title">先免费学习，再申请体验产品</h2>
            <p class="muted" style="margin-bottom:18px;">
              添加「${wxName}」后，请备注 <strong>「免费学习」</strong> 或 <strong>「产品体验」</strong>。我们会按你的选择回复相应资料、产品体验申请方式与服务安排；产品领取条件以具体活动说明为准，不要求先购买。
            </p>
            <div class="hero-ctas">
              <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费领取学习资料</button>
              <button class="btn" onclick="openQrModal('产品体验')">申请产品体验</button>
              <button class="btn btn-ghost" onclick="copyWechat()">复制微信号：${wx}</button>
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
        <a href="/insights">实操知识库</a>
        <a href="/llms.txt" target="_blank">/llms.txt</a>
        <a href="/admin">站长后台</a>
      </div>
    </div>
  </footer>

  <!-- Mobile Bottom Sticky Bar -->
  <div class="mobile-bar">
    <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
    <button class="btn" onclick="openQrModal('产品体验')">申请体验产品</button>
  </div>

  <!-- QR Modal -->
  <div id="qrModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="modalTitle" onclick="if(event.target===this)closeQrModal()">
    <div class="modal">
      <button class="modal-close" onclick="closeQrModal()" aria-label="关闭弹窗">×</button>
      <div class="tag-pill" style="margin:0 auto 10px;">免费学习 · 产品体验咨询</div>
      <h3 id="modalTitle" style="font-size:19px;margin-bottom:6px;">添加「${wxName}」了解学习与体验</h3>
      <p class="muted" style="font-size:13px;margin-bottom:14px;">扫码添加后备注：<strong id="modalKeyword" style="color:var(--cyan);">免费学习</strong>。产品体验按具体活动规则申请。</p>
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
      const topic = keyword || '免费学习';
      document.getElementById('modalKeyword').textContent = topic;
      document.getElementById('modalTitle').textContent = '扫码添加微信，了解「' + topic + '」';
      document.getElementById('qrModal').classList.add('open');
      track('open_qr', '弹窗:' + topic);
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

    // The examples below are local UI demonstrations, not connected product services.
    // Cloud Live Console
    let curPlat = '视频号场景', curMode = '真人主持示例';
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
      track('demo', '直播答疑示例');
      const replyEl = document.getElementById('zhuboReply');
      const promptEl = document.getElementById('zhuboPrompt');
      const badgeEl = document.getElementById('complianceBadge');
      const asksForGuarantee = /保证|包治|根治|治愈|疗效|功效|收入|稳赚|躺赚|保本|停药|暴富/.test(text);
      if (asksForGuarantee) {
        badgeEl.className = 'badge-warn';
        badgeEl.textContent = '需查阅资料或转人工';
        replyEl.textContent = '不能对产品效果或销售收入作保证。产品信息请以已核实的正式资料为准；健康问题请咨询专业医疗人员，销售结果也会因实际情况不同而变化。';
        promptEl.textContent = '先区分产品说明、个人感受和经营结果；不确定时记录问题并转交人工，不夸大或保证。';
      } else if (/领|申请|产品|学习|资料|报名|课程|免费/.test(text)) {
        badgeEl.className = 'badge-safe';
        badgeEl.textContent = '信息提示示例';
        replyEl.textContent = '可以先参加免费学习，了解产品资料，再按活动说明申请产品体验。申请条件、名额及配送方式请先咨询确认。';
        promptEl.textContent = '说明免费学习与产品体验申请的区别，按用户选择提供具体规则；不要默认对方已同意继续联系。';
      } else {
        badgeEl.className = 'badge-safe';
        badgeEl.textContent = '沟通建议示例';
        replyEl.textContent = '可以先列出直播提纲和常见问题，按已确认的资料逐项说明。具体课程安排和产品信息，请以实际通知与正式说明为准。';
        promptEl.textContent = '先回答用户当前问题；遇到不确定的信息，记录下来并由负责人核实后再回复。';
      }
    }
    function sendCustomDanmaku() {
      const inp = document.getElementById('customDanmaku');
      const val = inp.value.trim();
      if (!val) return;
      triggerDanmaku(val);
      inp.value = '';
    }

    // AI Employee Workbench — static examples only.
    const AI_OUTPUTS = {
      geo: ['[流程示例] 整理产品常见问题', '[资料] 以已确认的产品说明为基础', '[草稿] 将用户常问内容整理成易读答复', '[核对] 由负责人确认事实与适用范围', '[服务] 按用户意愿发送资料或转人工'].join('\\n'),
      xhs: ['[流程示例] 准备一条产品信息内容草稿', '[选题] 选择一个常见问题进行说明', '[初稿] 用清晰、易懂的语言组织内容', '[核对] 删除未经确认的功效或结果表述', '[发布] 经负责人确认后再决定发布渠道'].join('\\n'),
      dm: ['[流程示例] 设计客户服务跟进步骤', '[了解] 记录用户主动咨询的主题', '[准备] 匹配已核实的资料与申请说明', '[确认] 尊重用户的联系偏好与选择', '[答疑] 复杂或敏感问题交由人工处理'].join('\\n')
    };
    function runAiTask(type, btn) {
      document.querySelectorAll('#ai-staff .tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const steps = document.querySelectorAll('#aiPipe .pipe-step');
      steps.forEach(s => s.classList.remove('done'));
      const term = document.getElementById('aiTerminal');
      term.textContent = '[页面示意] 正在切换一个本地流程示例...';
      steps.forEach((s, i) => {
        setTimeout(() => { s.classList.add('done'); }, (i + 1) * 140);
      });
      setTimeout(() => { term.textContent = AI_OUTPUTS[type]; }, 650);
      track('demo', 'AI员工:' + type);
    }


    // Scroll-in animation, disabled when the visitor prefers reduced motion.
    (function motion() {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const io = ('IntersectionObserver' in window && !reduced)
        ? new IntersectionObserver((entries) => entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }), { threshold: 0.12 })
        : null;
      document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderHomePage };
