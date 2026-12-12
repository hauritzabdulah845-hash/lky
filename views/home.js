const { escapeHtml } = require('../lib/markdown');
const { buildHomeJsonLd, baseUrl, KEYWORDS } = require('../lib/geo');
const { BASE_CSS } = require('./design');

function renderHomePage(settings, articles) {
  const HOME_ARTICLE_SLUGS = ['39-boxes-lesson-private-domain','private-domain-1-0-2-0','product-usage-faq'];
  const allPublished = articles.filter(a => a.status === 'published');
  const preferredArticles = HOME_ARTICLE_SLUGS.map(slug => allPublished.find(a => a.slug === slug)).filter(Boolean);
  const homeArticles = [...preferredArticles, ...allPublished.filter(a => !HOME_ARTICLE_SLUGS.includes(a.slug))].slice(0, 3);
  const jsonLd = buildHomeJsonLd(settings, articles);
  const canonical = `${baseUrl(settings)}/`;
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');
  const heroShot = escapeHtml(settings.heroScreenshotUrl || '/public/shots/script-rewrite.svg');
  const cloudShot = escapeHtml(settings.cloudLiveShotUrl || '/public/shots/live-control.svg');
  const founderPhoto = escapeHtml(settings.founderPhotoUrl || '/public/founder.svg');
  const product = {
    name: escapeHtml(settings.productName || '链客云产品体验'),
    intro: escapeHtml(settings.productIntro || '先了解产品资料与使用说明，再按规则申请体验；体验后有问题有人答疑、有反馈有记录。产品具体信息以正式产品资料为准。'),
    audience: escapeHtml(settings.productAudience || '适合想先了解再决定的人：没有销售经验、时间有限，或想先验证需求再投入的普通人与实体经营者。'),
    rules: escapeHtml(settings.productExperienceRules || '先免费学习，再咨询体验范围、资格、数量与配送安排；确认规则后再申请。体验与后续合作分别说明，不要求先购买。'),
    tools: escapeHtml(settings.productToolRelation || '产品体验是核心，工具只做辅助：AI 内容辅助准备，智讯云播辅助直播答疑，链客云支持问题承接与服务跟进。')
  };
  const companyAddress = escapeHtml((settings.companyAddress || '').trim());
  const icpNumber = escapeHtml((settings.icpNumber || '').trim());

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
  const homeArticleCardsHtml = homeArticles.map(cardHtml).join('');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${escapeHtml(settings.siteTitle)} — 免费学习 · 产品体验 · 销售闭环</title>
  <meta name="description" content="${escapeHtml(settings.companyName)}围绕免费学习、产品体验和持续服务，提供 AI 内容辅助、智讯云播与私域运营工具，帮助用户减少外出奔波与重复讲解。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${escapeHtml(settings.siteTitle)} — 不出门，不开口，把产品卖爆" />
  <meta property="og:description" content="免费学习、申请产品体验，用 AI 内容辅助、智讯云播与私域服务工具，跑通从学习到服务的产品销售闭环。" />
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

    .nav-links { display: flex; align-items: center; gap: 20px; font-size: 15px; color: var(--muted); }
    .nav-links a { display:inline-flex; align-items:center; min-height:44px; padding:0 2px; }
    .nav-links a:hover { color: var(--text); }
    .nav-actions { display: flex; align-items: center; gap: 10px; }
    .menu-btn { display:none; width:44px; height:44px; border:1px solid var(--border); border-radius:var(--radius-md);
      background:transparent; color:var(--text); cursor:pointer; align-items:center; justify-content:center; }
    .menu-btn svg { width:22px; height:22px; }
    .mobile-nav { display:none; }
    @media (max-width: 900px) {
      .menu-btn { display:inline-flex; }
      .nav-actions .btn { display:none; }
      .mobile-nav { display:block; max-height:0; overflow:hidden; transition:max-height .25s ease;
        border-top:1px solid transparent; background:rgba(5,7,13,.96); }
      .mobile-nav.open { max-height:420px; border-top-color:var(--border); }
      .mobile-nav a { display:flex; align-items:center; min-height:52px; padding:0 var(--sp-5);
        font-size:16.5px; font-weight:600; color:var(--text-2); border-bottom:1px solid var(--border); }
      .mobile-nav a:last-child { border-bottom:none; }
    }

    /* Hero */
    .hero { padding: 64px 0 44px; }
    .eyebrow {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 600;
      color: var(--cyan); background: rgba(56, 189, 248, 0.1);
      border: 1px solid rgba(56, 189, 248, 0.28); margin-bottom: 18px;
    }
    .hero-grid { display: grid; grid-template-columns: minmax(0,1.05fr) minmax(0,0.95fr); gap: 28px; align-items: center; }
    .hero h1 {
      font-size: clamp(28px, 4.2vw, 46px); line-height: 1.22; letter-spacing: -0.02em;
      margin-bottom: 16px;
      background: linear-gradient(180deg, #ffffff 30%, #94a3b8 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .hero-lead { color: var(--muted); font-size: 17px; margin-bottom: 24px; max-width: 560px; }
    .hero-ctas { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
    .hero-badges { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--muted); }
    .hero-badges span { display: inline-flex; align-items: center; gap: 6px; }
    .dot-ok { width: 7px; height: 7px; border-radius: 50%; background: var(--emerald); box-shadow: 0 0 8px var(--emerald); }
    .journey-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .journey-step { min-height: 210px; display: flex; flex-direction: column; }
    .journey-step .step-index { color: var(--cyan); font-size: 12px; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 12px; }
    .journey-step h3 { font-size: 18px; margin-bottom: 8px; }
    .journey-step p { color: var(--muted); font-size: 15px; flex: 1; }
    .journey-step .text-link { align-self: flex-start; margin-top: 14px; }
    .text-link { background:none; border:0; padding:10px 2px; min-height:44px; display:inline-flex; align-items:center; font:inherit; font-weight:600; color:var(--cyan); cursor:pointer; text-align:left; }
    .text-link:hover { text-decoration:underline; }
    .hero-shot img { width:100%; height:auto; aspect-ratio:16/10; object-fit:contain; background:var(--bg-elev); }
    .disclaimer { max-width:860px; margin:0 auto 18px; color:var(--muted); font-size:13px; line-height:1.7; text-align:center; }
    .story-row.single { grid-template-columns:minmax(0,720px); }

    /* Section */
    section { padding: clamp(64px, 9vw, 110px) 0; }
    .sec-head { margin-bottom: 36px; }
    .sec-kicker { font-size: 13.5px; color: var(--cyan); font-weight: 700; letter-spacing: .5px; margin-bottom: 10px; }
    .sec-title { font-size: clamp(28px, 4vw, 40px); line-height:1.25; letter-spacing:-0.01em; font-weight: 750; margin-bottom: 12px; }
    .sec-desc { color: var(--muted); font-size: 16px; max-width: 720px; }

    .card { transition: .2s; display: flex; flex-direction: column; }
    .card:hover { border-color: var(--border-hi); transform: translateY(-2px); }
    .card h3 { font-size: 20px; margin: 10px 0 8px; line-height: 1.4; }
    .card-foot {
      margin-top: auto; padding-top: 14px; display: flex; justify-content: space-between;
      font-size: 12.5px; color: var(--muted);
    }
    .link-arrow { color: var(--cyan); font-weight: 600; }


    .product-prices { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin:16px 0; }
    .product-price { border:1px solid var(--border); border-radius:var(--radius-md); padding:14px; background:rgba(148,163,184,.06); }
    .product-price strong { display:block; font-size:22px; color:var(--text); }
    .product-price span { color:var(--muted); font-size:13px; }
    .anchor-offset { display:block; height:0; scroll-margin-top:90px; }
    @media (max-width:700px){ .product-prices{grid-template-columns:repeat(2,minmax(0,1fr));} }

    /* QR Bottom Box */
    .qr-section {
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(99, 102, 241, 0.12));
      border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px;
      padding: 28px; display: grid; grid-template-columns: minmax(0,1.2fr) minmax(0,0.8fr); gap: 24px; align-items: center;
    }
    .qr-card-white {
      background: #ffffff; color: #0f172a; border-radius: 16px;
      padding: 16px; text-align: center; max-width: 260px; margin: 0 auto;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }
    .qr-card-white img { width: 100%; height: auto; max-width: 210px; object-fit: contain; border-radius: 10px; display: block; margin: 0 auto 8px; }
    .qr-wx-id { font-weight: 700; font-size: 15px; color: #0f172a; }
    .qr-wx-sub { font-size: 12px; color: #475569; }

    /* Modal */
    .modal-mask {
      position: fixed; inset: 0; z-index: 80; background: rgba(2, 6, 23, 0.82);
      display: none; align-items: center; justify-content: center; padding: 18px;
    }
    .modal-mask.open { display: flex; }
    .modal {
      background: #0c1220; border: 1px solid var(--border-hi); border-radius: 20px;
      max-width: 420px; width: 100%; padding: 24px; position: relative; text-align: center;
    }
    .modal-close {
      position: absolute; top: 10px; right: 10px; width: 44px; height: 44px;
      border-radius: 50%; border: 1px solid var(--border); background: transparent;
      color: var(--muted); font-size: 18px; cursor: pointer;
    }

    /* Footer & Mobile Bar */
    footer { border-top: 1px solid var(--border); padding: 28px 0; margin-top: 32px; font-size: 14px; color: var(--muted); }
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
    /* 光晕改为静态径向渐变：无大 blur、无持续动画，低端安卓不掉帧 */
    .hero-orb { position:absolute; border-radius:50%; pointer-events:none; }
    .orb-a { width:520px;height:520px; top:-220px; left:-120px;
      background:radial-gradient(circle, rgba(56,189,248,.20), transparent 65%); }
    .orb-b { width:460px;height:460px; top:-160px; right:-100px;
      background:radial-gradient(circle, rgba(56,189,248,.14), transparent 65%); }
    .hero .container { position:relative; z-index:1; }
    .hero h1 { font-size: clamp(34px, 5.4vw, 58px); line-height:1.14; }
    .hero h1 .grad { background: var(--grad-accent); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
    .story-row { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:36px; align-items:center; padding:34px 0; }
    .story-row + .story-row { border-top:1px solid var(--border); }
    .story-num { font-size:13px; font-weight:800; color:var(--cyan); letter-spacing:2px; margin-bottom:10px; }
    .story-row h3 { font-size:clamp(24px,3vw,28px); line-height:1.3; margin-bottom:12px; }
    .story-points { list-style:none; margin:16px 0 20px; display:grid; gap:10px; }
    .story-points li { padding-left:26px; position:relative; color:var(--text-3); font-size:16px; }
    .story-points li::before { content:''; position:absolute; left:0; top:7px; width:14px; height:8px;
      border-left:2px solid var(--emerald); border-bottom:2px solid var(--emerald); transform:rotate(-45deg); }
    .shot-frame { border:1px solid var(--border-hi); border-radius:var(--radius-lg); overflow:hidden;
      background:var(--bg-elev); box-shadow:var(--shadow-card); }
    .shot-bar { display:flex; gap:7px; padding:11px 14px; border-bottom:1px solid var(--border); align-items:center; }
    .shot-bar i { width:11px;height:11px;border-radius:50%; background:rgba(148,163,184,.35); }
    .shot-bar span { margin-left:10px; font-size:12px; color:var(--muted); }
    .shot-frame img { display:block; width:100%; height:auto; aspect-ratio:16/10; object-fit:contain; background:var(--bg-elev); }
    /* PR1 Hero 舞台：新版中控手机框 + 青蓝极光 + 波形/弹幕微元素（克制科炫） */
    .hero-stage { position:relative; display:flex; justify-content:center; padding:26px 0 10px; }
    .hero-aurora { position:absolute; inset:-8% -12%; pointer-events:none; border-radius:50%;
      background:conic-gradient(from 210deg at 50% 50%, rgba(45,212,191,.28), rgba(56,189,248,.10) 30%, rgba(34,197,94,.22) 55%, rgba(56,189,248,.08) 78%, rgba(45,212,191,.28));
      filter:blur(46px); animation:aurora-drift 16s ease-in-out infinite alternate; }
    @keyframes aurora-drift { from { transform:rotate(-4deg) scale(1); } to { transform:rotate(5deg) scale(1.08); } }
    .phone-frame { position:relative; width:min(300px,78vw); border-radius:42px; padding:11px;
      background:linear-gradient(160deg,#2b3a46,#0b141c 55%,#1d2c38);
      box-shadow:0 34px 70px rgba(2,12,20,.55), 0 0 0 1px rgba(148,197,255,.22), inset 0 0 0 2px rgba(255,255,255,.06);
      transform:perspective(1100px) rotateY(-7deg) rotateX(2deg); }
    .phone-frame::before { content:''; position:absolute; top:11px; left:50%; transform:translateX(-50%);
      width:96px; height:22px; border-radius:12px; background:#0b141c; z-index:2; }
    .phone-frame img { display:block; width:100%; height:auto; aspect-ratio:390/780; object-fit:cover; object-position:top; border-radius:32px; background:#f3f7f5; }
    .stage-chip { position:absolute; z-index:3; display:flex; align-items:center; gap:8px; padding:9px 13px;
      border-radius:999px; font-size:12.5px; font-weight:700; color:#e6fff6;
      background:rgba(8,32,34,.72); border:1px solid rgba(94,234,212,.35); backdrop-filter:blur(10px);
      box-shadow:0 14px 34px rgba(2,12,20,.4); animation:chip-float 6s ease-in-out infinite alternate; }
    .chip-wave { left:-6px; top:16%; } .chip-danmaku { right:-10px; bottom:20%; animation-delay:-3s; }
    @keyframes chip-float { from { transform:translateY(-5px); } to { transform:translateY(6px); } }
    .chip-wave .bars { display:inline-flex; align-items:center; gap:2.5px; height:16px; }
    .chip-wave .bars i { width:3px; border-radius:2px; background:#2dd4bf; animation:bar-dance 1.1s ease-in-out infinite alternate; }
    .chip-wave .bars i:nth-child(1){height:7px}.chip-wave .bars i:nth-child(2){height:14px;animation-delay:-.2s}
    .chip-wave .bars i:nth-child(3){height:10px;animation-delay:-.4s}.chip-wave .bars i:nth-child(4){height:16px;animation-delay:-.6s}
    .chip-wave .bars i:nth-child(5){height:8px;animation-delay:-.8s}
    @keyframes bar-dance { from { transform:scaleY(.45); } to { transform:scaleY(1); } }
    .shot-phone { display:flex; justify-content:center; padding:22px 0 0; background:radial-gradient(420px 240px at 50% 0%, rgba(45,212,191,.16), transparent 65%), var(--bg-elev); }
    .shot-phone img { width:min(250px,72vw); aspect-ratio:390/700; object-fit:cover; object-position:top; border-radius:26px 26px 0 0;
      box-shadow:0 22px 44px rgba(2,12,20,.45); background:#f3f7f5; }
    .phone-back { position:absolute; width:min(240px,62vw); right:-4%; top:7%; opacity:.92; transform:perspective(1100px) rotateY(10deg) rotate(4deg); }
    @media (max-width:900px){ .phone-back{display:none;} .phone-frame{transform:none;} .chip-wave{left:0;} .chip-danmaku{right:0;} }
    @media (prefers-reduced-motion: reduce) {
      .hero-aurora, .stage-chip, .chip-wave .bars i { animation:none !important; }
      .phone-frame { transform:none; }
    }
    /* 创始人信任条 / 方法论 / FAQ */
    .founder-strip { padding:clamp(40px,6vw,64px) 0; }
    .founder-card { display:flex; flex-wrap:wrap; gap:24px 36px; align-items:center; justify-content:space-between;
      border:1px solid var(--border-hi); border-radius:var(--radius-lg); padding:32px 36px;
      background: radial-gradient(520px 200px at 0% 0%, rgba(56,189,248,.16), transparent 60%), var(--panel); }
    .founder-card h2 { font-size:clamp(28px,3.4vw,34px); line-height:1.3; margin:6px 0 10px; }
    .founder-card p { color:var(--muted); font-size:16.5px; line-height:1.75; max-width:720px; }
    .founder-actions { display:flex; flex-wrap:wrap; gap:12px; }
    .founder-photo { width:190px; flex:0 0 auto; border-radius:var(--radius-lg); overflow:hidden; border:1px solid var(--border-hi); }
    .founder-photo img { display:block; width:100%; height:auto; aspect-ratio:4/5; object-fit:cover; object-position:top; }
    .founder-main { flex:1 1 320px; }
    .footer-company { display:flex; flex-wrap:wrap; gap:6px 18px; margin-bottom:10px; }
    @media (max-width: 760px) { .founder-card { padding:24px; } .founder-photo { width:140px; } }
    .faq-list { display:grid; gap:12px; max-width:860px; }
    .faq-item { border:1px solid var(--border); border-radius:var(--radius-lg); background:var(--panel); padding:18px 22px; }
    .faq-item summary { cursor:pointer; font-weight:700; font-size:16.5px; min-height:44px; display:flex; align-items:center; }
    .faq-item summary:focus-visible { outline:2px solid var(--cyan); outline-offset:3px; }
    .faq-item p { color:var(--muted); font-size:16px; margin-top:10px; }

    /* 明暗交替：创始人/方法论浅色段，浅色中控与长文阅读更舒服 */
    .section-light { background:linear-gradient(180deg,#f6faf8,#eef5f2); color:#0f172a; }
    /* 浅色段与相邻深色段叠加时不再双倍留白，节奏与全站一致 */
    section.section-light, .founder-strip.section-light { padding:clamp(40px,6vw,64px) 0; }
    .section-light .sec-head { margin-bottom:28px; }
    .section-light .sec-kicker { color:#0369a1; }
    .section-light .sec-desc, .section-light .muted, .section-light .card-foot { color:#475569; }
    .section-light .card { background:linear-gradient(160deg,rgba(255,255,255,.92),rgba(255,255,255,.72));
      border-color:rgba(15,23,42,.10); box-shadow:inset 0 1px 0 #fff, 0 18px 40px rgba(15,23,42,.08); color:#0f172a; }
    .section-light .card:hover { border-color:rgba(3,105,161,.35); }
    .section-light .tag-pill { color:#0369a1; background:rgba(3,105,161,.10); }
    .section-light .text-link, .section-light .link-arrow { color:#0369a1; }
    .section-light .founder-card { background:linear-gradient(160deg,#ffffff,rgba(255,255,255,.78));
      border-color:rgba(15,23,42,.10); box-shadow:inset 0 1px 0 #fff, 0 24px 50px rgba(15,23,42,.10); }
    .section-light .founder-card p { color:#475569; }
    .section-light .btn { background:#fff; color:#0f172a; border-color:rgba(15,23,42,.16); }
    /* 克制视差：仅桌面、仅 transform，JS 用 rAF 节流，reduced-motion 关闭 */
    [data-parallax] { will-change: transform; }
    @media (max-width:900px) { [data-parallax] { transform:none !important; } }
    html.js .reveal { opacity:0; transform:translateY(26px); transition:opacity .7s ease, transform .7s ease; }
    html.js .reveal.in { opacity:1; transform:none; }
    @media (prefers-reduced-motion: reduce) {
  
    html.js .reveal { opacity:1; transform:none; transition:none; }
    }
    @media (max-width: 900px) {
      .hero { padding:52px 0 40px; }
      .story-row { grid-template-columns:1fr; gap:20px; padding:26px 0; }
      .journey-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width: 600px) {
      .journey-grid { grid-template-columns:1fr; }
      .journey-step { min-height:0; }
    }
    @media (max-width: 900px) {
      .hero-grid, .qr-section { grid-template-columns: 1fr; }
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
      <nav class="nav-links" aria-label="主导航">
        <a href="#journey">闭环怎么跑</a>
        <a href="#classes">免费学习</a>
        <a href="#product">产品体验</a>
        <a href="#tools">工具支持</a>
        <a href="/download">下载</a>
        <a href="/insights">实操知识库</a>
      </nav>
      <div class="nav-actions">
        <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
        <button class="menu-btn" id="menuBtn" type="button" aria-label="打开导航菜单" aria-expanded="false" aria-controls="mobileNav" onclick="toggleMenu()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>
        </button>
      </div>
    </div>
    <nav class="mobile-nav" id="mobileNav" aria-label="移动端导航">
      <a href="#journey">闭环怎么跑</a>
      <a href="#classes">免费学习</a>
      <a href="#product">产品体验</a>
      <a href="#tools">工具支持</a>
      <a href="/download">下载智讯云播</a>
      <a href="/insights">实操知识库</a>
      <a href="#faq">常见问题</a>
    </nav>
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
            把销售拆成可以跟着学的步骤：先免费学习、申请产品体验，再用 AI 内容辅助、智讯云播辅助直播答疑、链客云支持服务跟进。<strong>少跑腿、少重复讲解，把时间留给真正需要的人。</strong>
          </p>
          <div class="hero-ctas">
            <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
            <button class="btn" onclick="openQrModal('产品体验')">申请产品体验</button>
            <a href="#journey" class="text-link">先看闭环怎么跑 →</a>
          </div>
          <div class="hero-badges" style="margin-top:18px;">
            <span><i class="dot-ok"></i>先学方法，再申请体验</span>
            <span><i class="dot-ok"></i>AI协助重复流程，人工做好服务</span>
            <span><i class="dot-ok"></i>按自己的节奏了解与选择</span>
          </div>
        </div>

        <div class="hero-stage" data-parallax="6">
          <div class="hero-aurora" aria-hidden="true"></div>
          <div class="stage-chip chip-wave" aria-hidden="true"><span class="bars"><i></i><i></i><i></i><i></i><i></i></span>AI 语音播报中</div>
          <div class="phone-frame phone-back" aria-hidden="true">
            <img src="/public/shots/voice-clone.svg" alt="" width="390" height="780" loading="lazy" />
          </div>
          <div class="phone-frame">
            <img src="${cloudShot}" alt="智讯云播新版直播中控界面" width="390" height="780" fetchpriority="high" />
          </div>
          <div class="stage-chip chip-danmaku" aria-hidden="true">弹幕辅助回复中</div>
        </div>
      </div>
    </section>


    <!-- 产品提前：先讲清卖什么，再讲怎么学、怎么卖 -->
    <section id="product" class="reveal"><div class="container">
      <div class="sec-head">
        <div class="sec-kicker">产品先讲清楚 · ${product.name}</div>
        <h2 class="sec-title">先认识产品：四籽油与极睡</h2>
        <p class="sec-desc">链客云当前围绕四籽油、极睡做产品体验与服务跟进。先看清产品、价格和规则，再决定是否申请体验；不要求先购买，也不建议未验证需求前大量备货。</p>
      </div>
      <div class="grid-2">
        <article class="card">
          <div class="tag-pill">四籽油</div>
          <h3>先体验，再按实际需求决定买多少</h3>
          <div class="product-prices" aria-label="四籽油零售价">
            <div class="product-price"><strong>286 元/瓶</strong><span>单瓶</span></div>
            <div class="product-price"><strong>220 元/瓶</strong><span>3 瓶装</span></div>
            <div class="product-price"><strong>190 元/瓶</strong><span>24 瓶装</span></div>
            <div class="product-price"><strong>160 元/瓶</strong><span>48 瓶装</span></div>
          </div>
          <p class="muted">具体规格与活动以正式产品资料为准。用量、禁忌与储存以瓶身标签为准。</p>
        </article>
        <article class="card">
          <div class="tag-pill">极睡</div>
          <h3>成分与吃法，只按正式标签说明</h3>
          <p class="muted">极睡与四籽油都是食品，食品不能代替药品。成分、建议用量、禁忌和注意事项以瓶身标签为准；身体不适持续或加重，请停用并及时就医，不要自行停药或改药。</p>
          <p class="muted" style="margin-top:12px;">${product.intro}</p>
        </article>
      </div>
      <div class="grid-3" style="margin-top:14px;">
        <article class="card"><div class="tag-pill">适合谁</div><h3>先验证，再投入</h3><p class="muted">${product.audience}</p></article>
        <article class="card"><div class="tag-pill">体验规则</div><h3>规则确认后再申请</h3><p class="muted">${product.rules}</p><div class="card-foot"><span>先咨询，再申请</span><button class="text-link" onclick="openQrModal('产品体验')">申请产品体验 →</button></div></article>
        <article class="card"><div class="tag-pill">退货规则</div><h3>购买后一个月内可申请退货</h3><p class="muted">具体流程、产品状态要求与运费承担以实际售后政策为准。购买前请先确认规格、价格与售后规则。</p></article>
      </div>
    </div></section>

    <!-- 闭环路径与免费学习合并：四步讲清，不再单独堆课程卡 -->
    <section id="journey" class="reveal">
      <span id="classes" class="anchor-offset" aria-hidden="true"></span>
      <span id="private-domain" class="anchor-offset" aria-hidden="true"></span>
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">学习 · 体验 · 服务</div>
          <h2 class="sec-title">不用先成为销售高手，跟着四步慢慢跑</h2>
          <p class="sec-desc">免费学习、产品体验、工具协同、持续服务，一条路径讲清。公开课与答疑安排在免费学习时确认，不在这里重复堆课程。</p>
        </div>
        <div class="journey-grid">
          <article class="card journey-step" id="learning">
            <div class="step-index">第 1 步 · 免费学习</div>
            <h3>先把方法学明白</h3>
            <p>按产品基础、销售流程、工具实操三个主题学习，公开课和实操答疑一起安排。</p>
          </article>
          <article class="card journey-step" id="experience">
            <div class="step-index">第 2 步 · 产品体验</div>
            <h3>了解后再申请体验</h3>
            <p>先看四籽油与极睡的资料、价格和规则，再咨询体验范围、资格、数量与配送。</p>
          </article>
          <article class="card journey-step">
            <div class="step-index">第 3 步 · 工具协同</div>
            <h3>减少重复劳动</h3>
            <p>AI 内容辅助准备，智讯云播辅助直播答疑，重要信息仍由人工核实。</p>
          </article>
          <article class="card journey-step" id="service">
            <div class="step-index">第 4 步 · 持续服务</div>
            <h3>把问题和反馈接住</h3>
            <p>私域、社群、AI名片和线上会议用于自愿了解、答疑与售后跟进；需要专业帮助时及时转人工。</p>
          </article>
        </div>
      </div>
    </section>

    <!-- 创始人信任条 -->
    <div class="founder-strip section-light reveal" id="trust"><div class="container">
      <div class="founder-card">
        <div class="founder-photo"><img src="${founderPhoto}" alt="链客云光哥" width="640" height="800" loading="lazy" /></div>
        <div class="founder-main">
          <div class="sec-kicker">创始人故事</div>
          <h2>链客云光哥：20年实体经营后，把教训做成系统</h2>
          <p>从实体建材到 AI+私域，链客云的方法论不是坐在办公室里想出来的——它来自真实的库存教训、跑市场的疲惫，和对普通人经营方式的长期观察。这是脱敏复盘，只记录过程与改法，不代表任何人的经营结果。</p>
          <div class="founder-actions" style="margin-top:16px;">
            <a class="btn" href="/insights/founder-story-ai-private-domain">读链客云光哥自述</a>
            <a class="text-link" href="/insights/39-boxes-lesson-private-domain">39箱货的教训 →</a>
          </div>
        </div>
      </div>
    </div></div>

    <!-- 工具只保留一个主展示：智讯云播真实界面 + 两个辅助能力 -->
    <section id="tools"><div class="container">
      <div class="sec-head reveal">
        <div class="sec-kicker">工具支持</div>
        <h2 class="sec-title">把重复工作交给工具，把重要服务留给人</h2>
        <p class="sec-desc">产品是核心，工具是辅助。先看清每个工具实际做什么，再决定是否适合自己。</p>
      </div>
      <div class="story-row reveal">
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>话术改写 · 逐段生成</span></div>
          <div class="shot-phone"><img src="${heroShot}" alt="智讯云播话术改写界面" width="390" height="780" loading="lazy" /></div></div>
        <div>
          <div class="story-num">智讯云播 · AI 直播助播</div>
          <h3>让直播答疑更有准备</h3>
          <p class="muted">提前整理常见问题和产品资料，直播时按标准流程回应；涉及个人健康或具体效果的问题，不替代专业诊疗，转由合适人员处理。</p>
          <ul class="story-points"><li>话术按排期播报，常见问题提前准备</li><li>抖音填直播链接、B站贴链接、快手用电脑伴侣；实际能力以平台规则和实测为准</li><li>未配置大模型时，话术改写走本地规则；敏感问题转人工确认</li></ul>
          <p style="margin-top:16px;"><a class="btn btn-primary" href="/download">下载智讯云播</a> <a class="text-link" href="/download#trial">联系光哥免费试用 →</a></p>
        </div>
      </div>
      <div class="grid-2">
        <article class="card"><div class="tag-pill">AI 内容辅助</div><h3>让内容准备更有章法</h3><p class="muted">围绕产品资料和经过确认的业务知识整理内容草稿，发布前由负责人核对事实和表达。</p></article>
        <article class="card"><div class="tag-pill">链客云服务跟进</div><h3>把客户问题接起来</h3><p class="muted">在用户主动咨询或同意联系后提供资料、答疑和售后跟进，不以无差别群发或强迫购买代替服务。</p></article>
      </div>
    </div></section>

    <!-- 方法论与知识库合并：首页只放3篇，其余进知识库 -->
    <section id="methodology" class="section-light reveal">
      <span id="insights" class="anchor-offset" aria-hidden="true"></span>
      <div class="container">
        <div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="sec-kicker">链客云方法论</div>
            <h2 class="sec-title">先把经营想清楚，再谈工具</h2>
            <p class="sec-desc">首页只放三篇代表作：真实教训、经营方法、产品使用问题。完整文章都在实操知识库。</p>
          </div>
          <a href="/insights" class="text-link">进入知识库 →</a>
        </div>
        <div class="grid-3">
          ${homeArticleCardsHtml}
        </div>
      </div>
    </section>

    <!-- 新人常见问题 -->
    <section id="faq" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">新人先问清楚</div>
          <h2 class="sec-title">开始之前，先把这九件事问明白</h2>
        </div>
        <div class="faq-list">
          <details class="faq-item"><summary>我微信好友不多，能开始吗？</summary><p>可以先从免费学习开始，了解产品资料、申请规则和工具流程。是否适合继续经营，可按自己的时间、预算和意愿评估。</p></details>
          <details class="faq-item"><summary>需要囤货吗？</summary><p>先了解产品供应、体验活动和合作规则，再按实际需求决定；不建议未验证需求前大量备货。产品体验与后续合作分别说明，申请前确认正式规则。</p></details>
          <details class="faq-item"><summary>要不要出门跑市场、开口推销？</summary><p>经营方向是减少线下奔波和重复介绍：可用内容、社群、线上答疑与 AI 工具辅助流程。但这不代表完全不用沟通，产品说明、实际答疑和售后仍需要人工负责。</p></details>
          <details class="faq-item"><summary>AI名片是什么？</summary><p>AI名片是链客云四环中的线上介绍与咨询入口，可用于让用户了解资料或提交问题。具体功能和接待方式见产品说明。</p></details>
          <details class="faq-item"><summary>新人第一步应该做什么？</summary><p>先免费学习，了解产品信息、体验申请规则和服务流程；再结合自己的情况判断是否申请体验或继续合作。AI 内容辅助、智讯云播与链客云都是辅助环节。</p></details>
          <details class="faq-item"><summary>我不会讲产品，能学吗？</summary><p>能。链客云不要求人人当讲师：先跟着公开课把产品资料和服务流程听懂，专业介绍由标准化素材、社群和线上会议承接，你负责真诚连接、陪听和跟进。学不会硬讲没关系，先把一套动作做熟。</p></details>
          <details class="faq-item"><summary>每天具体做什么？</summary><p>日常动作很朴素：给好友打标签分类、用统一素材做有针对性的触达、邀请感兴趣的人参加线上会议、陪听答疑、跟进体验反馈。遵守微信规则，不无差别群发、不骚扰，客户自愿了解再往下走。</p></details>
          <details class="faq-item"><summary>为什么要给好友打标签？</summary><p>打标签是为了精准分类、避免无差别打扰：不同的人关心的问题不一样，分好类才能把合适的资料发给合适的人。标签经营得越细，沟通越省力，客户也越不反感。</p></details>
          <details class="faq-item"><summary>为什么先送体验、再谈合作？</summary><p>食品不能夸大宣传，讲得再好不如自己先体验。先按规则申请体验、了解产品资料和服务流程，再自主决定是否购买或合作；体验范围与申请条件以具体活动说明为准。</p></details>
        </div>
      </div>
    </section>

    <!-- 底部官方二维码直连卡片 -->
    <section>
      <div class="container">
        <div class="qr-section">
          <div>
            <div class="sec-kicker">从这里开始</div>
            <h2 class="sec-title">先免费学习，再申请产品体验</h2>
            <p class="muted" style="margin-bottom:18px;">
              添加「${wxName}」后，请备注 <strong>「免费学习」</strong> 或 <strong>「产品体验」</strong>。我们会按你的选择回复相应资料、产品体验申请方式与服务安排；不要求先购买。
            </p>
            <div class="hero-ctas">
              <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
              <button class="btn" onclick="openQrModal('产品体验')">申请产品体验</button>
              <button class="text-link" onclick="copyWechat()">复制微信号：${wx}</button>
            </div>
          </div>
          <div class="qr-card-white">
            <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
            <div class="qr-wx-id">${wxName} · ${wx}</div>
            <div class="qr-wx-sub">手机微信内长按识别 · 电脑端扫码添加</div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container">
      <p class="disclaimer">说明：“把产品卖爆”是经营目标，不代表销量或收入保证；AI 工具用于辅助内容、直播答疑与服务跟进，实际结果受产品、市场与执行等因素影响。产品体验的范围、资格、数量与配送，以及课程场次与报名方式，以具体活动说明和正式产品资料为准。本站不作医疗疗效或固定收益承诺，健康问题请咨询专业医疗人员。</p>
    </div>
    <div class="container">
      <div class="footer-company">
        <span>运营主体：${escapeHtml(settings.companyName)}</span>
        ${companyAddress ? `<span>地址：${companyAddress}</span>` : ''}
        ${icpNumber ? `<span>${icpNumber}</span>` : ''}
      </div>
    </div>
    <div class="container footer-inner">
      <div>© 2026 ${escapeHtml(settings.companyName)} · ${escapeHtml(settings.siteTitle)}</div>
      <div class="row">
        <a href="/download">下载智讯云播</a>
        <a href="/insights">实操知识库</a>
        <a href="/llms.txt" target="_blank">/llms.txt</a>
        <a href="/admin">站长后台</a>
      </div>
    </div>
  </footer>

  <!-- Mobile Bottom Sticky Bar -->
  <div class="mobile-bar">
    <button class="btn btn-primary" onclick="openQrModal('免费学习')">免费学习</button>
    <button class="btn" onclick="openQrModal('产品体验')">申请产品体验</button>
  </div>

  <!-- QR Modal -->
  <div id="qrModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="modalTitle" onclick="if(event.target===this)closeQrModal()">
    <div class="modal">
      <button class="modal-close" onclick="closeQrModal()" aria-label="关闭弹窗">×</button>
      <div class="tag-pill" style="margin:0 auto 10px;">免费学习 · 产品体验咨询</div>
      <h3 id="modalTitle" style="font-size:19px;margin-bottom:6px;">添加「${wxName}」了解学习与体验</h3>
      <p class="muted" style="font-size:13px;margin-bottom:14px;">扫码添加后备注：<strong id="modalKeyword" style="color:var(--cyan);">免费学习</strong>。</p>
      <div class="qr-card-white" style="margin-bottom:14px;">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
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

    let lastFocused = null;
    function openQrModal(keyword) {
      const topic = keyword || '免费学习';
      document.getElementById('modalKeyword').textContent = topic;
      document.getElementById('modalTitle').textContent = '扫码添加微信，了解「' + topic + '」';
      lastFocused = document.activeElement;
      document.getElementById('qrModal').classList.add('open');
      document.body.style.overflow = 'hidden';
      const first = document.querySelector('#qrModal .modal-close');
      if (first) first.focus();
      track('open_qr', '弹窗:' + topic);
    }
    function closeQrModal() {
      document.getElementById('qrModal').classList.remove('open');
      document.body.style.overflow = '';
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    }
    document.addEventListener('keydown', function (e) {
      const mask = document.getElementById('qrModal');
      if (!mask.classList.contains('open')) {
        if (e.key === 'Escape') closeMenu();
        return;
      }
      if (e.key === 'Escape') { closeQrModal(); return; }
      if (e.key !== 'Tab') return;
      const focusables = mask.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    function toggleMenu() {
      const nav = document.getElementById('mobileNav');
      const btn = document.getElementById('menuBtn');
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    }
    function closeMenu() {
      const nav = document.getElementById('mobileNav');
      if (!nav || !nav.classList.contains('open')) return;
      nav.classList.remove('open');
      const btn = document.getElementById('menuBtn');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', '打开导航菜单');
    }
    document.querySelectorAll('#mobileNav a').forEach(a => a.addEventListener('click', closeMenu));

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
      // 克制滚动视差：桌面端小幅位移，rAF 节流；小屏/减动效直接跳过
      if (reduced || window.innerWidth <= 900) return;
      const layers = document.querySelectorAll('[data-parallax]');
      if (!layers.length) return;
      let ticking = false;
      const update = () => {
        ticking = false;
        const y = Math.min(window.scrollY, 720);
        layers.forEach(el => {
          const depth = parseFloat(el.getAttribute('data-parallax')) || 0;
          el.style.transform = 'translateY(' + (y * depth / 720).toFixed(1) + 'px)';
        });
      };
      window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });
      update();
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderHomePage };
