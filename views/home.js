const { escapeHtml } = require('../lib/markdown');
const { buildHomeJsonLd, baseUrl, KEYWORDS } = require('../lib/geo');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, memberPhoneHtml, SITE_ANALYTICS_SCRIPT } = require('./chrome');
const { canonicalCategory, renderArticleCover, ARTICLE_COVER_CSS } = require('../lib/article-meta');

function renderHomePage(settings, articles, courses = []) {
  const HOME_ARTICLE_SLUGS = ['39-boxes-lesson-private-domain','private-domain-1-0-2-0','four-dimensions-good-business'];
  const allPublished = articles.filter(a => a.status === 'published');
  const preferredArticles = HOME_ARTICLE_SLUGS.map(slug => allPublished.find(a => a.slug === slug)).filter(Boolean);
  const homeArticles = [...preferredArticles, ...allPublished.filter(a => !HOME_ARTICLE_SLUGS.includes(a.slug))].slice(0, 3);
  const storyPhoto = escapeHtml(settings.founderStoryPhotoUrl || '/public/founder-livingroom.webp');
  const founderPhoto = escapeHtml(settings.founderPhotoUrl || '/public/founder.svg');
  const player = require('./home-player')(courses, founderPhoto);
  const jsonLd = buildHomeJsonLd(settings, articles);
  const canonical = `${baseUrl(settings)}/`;
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');


  const HOME_ARTICLE_DESCRIPTIONS = {
    '39-boxes-lesson-private-domain': '从真实库存教训出发，复盘为什么先验证需求、再谈投入，普通人可以借鉴的经营顺序。',
    'private-domain-1-0-2-0': '从降低线下成本、整理客户关系，到借助标准内容与社群协作，拆解普通人可以逐步学习的线上经营路径。',
    'four-dimensions-good-business': '从真实需求、客户认可、持续服务和长期价值四个角度，建立判断经营方式是否可持续的基本框架。',
    'four-dimensions-good-business': '从真实需求、客户认可、持续服务和长期价值四个角度，建立判断经营方式是否可持续的基本框架。',
    'value-marketing-talent-system': '把个人经验整理成可学习、可练习、可复盘的流程，让普通人在持续学习中提升沟通、服务与协作能力。'
  };
  const cardHtml = (a, index) => `
    <a class="card insight-card reveal" data-track="article_click" data-track-label="${escapeHtml(a.slug)}" href="/insights/${encodeURIComponent(a.slug)}">
      ${renderArticleCover(a, settings)}
      <div class="tag-pill">${escapeHtml(canonicalCategory(a))}</div>
      <h3>${escapeHtml(a.title)}</h3>
      <p class="muted">${escapeHtml(HOME_ARTICLE_DESCRIPTIONS[a.slug] || '从实际问题出发，理解线上经营中的关键步骤与服务方法。')}</p>
      <div class="card-foot"><span>方法笔记 ${String(index + 1).padStart(2, '0')}</span><span class="link-arrow">阅读全文 →</span></div>
    </a>
  `;
  const homeArticleCardsHtml = homeArticles.map(cardHtml).join('');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>链客云｜不出门、不硬推销的线上经营方法</title>
  <meta name="description" content="链客云分享可学习、可实践的线上客户经营方法，帮助普通人理解客户连接、内容表达、社群学习与持续服务。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="链客云 — 不出门，不开口，把产品卖爆" />
  <meta property="og:description" content="免费学习线上客户经营方法，从内容吸引、一对一沟通到社群学习与持续服务，逐步建立清晰的经营流程。" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="链客云" />
  <meta property="og:locale" content="zh_CN" />
  <script>document.documentElement.classList.add('js');</script>
  <script type="application/ld+json">${jsonLd}</script>
  <style>${BASE_CSS}${ARTICLE_COVER_CSS}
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
        border-top:1px solid transparent; background:#FFFFFF; }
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
      color: var(--eyebrow); font-weight:700; background: rgba(37, 99, 235, 0.08);
      border: 1px solid rgba(37, 99, 235, 0.25); margin-bottom: 18px;
    }
    .hero-grid { display: grid; grid-template-columns: minmax(0,1.05fr) minmax(0,0.95fr); gap: 28px; align-items: center; }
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
    .disclaimer { max-width:860px; margin:0 auto 18px; color:var(--muted); font-size:13px; line-height:1.7; text-align:center; }

    /* Section */
    section { padding: clamp(64px, 9vw, 110px) 0; }
    .sec-head { margin-bottom: 36px; }
    .sec-kicker { font-size: 13.5px; color: var(--eyebrow); font-weight: 800; letter-spacing: .5px; margin-bottom: 10px; }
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


    .anchor-offset { display:block; height:0; scroll-margin-top:90px; }

    /* QR Bottom Box */
    .qr-section {
      background: linear-gradient(135deg, #EAF2FF, #F8FAFC);
      border: 1px solid rgba(37, 99, 235, 0.22); border-radius: var(--radius);
      padding: 28px; display: grid; grid-template-columns: minmax(0,1.2fr) minmax(0,0.8fr); gap: 24px; align-items: center;
    }
    .qr-card-white {
      background: #ffffff; color: #14233B; border-radius: 16px;
      padding: 16px; text-align: center; max-width: 260px; margin: 0 auto;
      box-shadow: 0 12px 32px rgba(20,35,59,.12); border:1px solid #E2E8F0;
    }
    .qr-card-white img { width: 100%; height: auto; max-width: 210px; object-fit: contain; border-radius: 10px; display: block; margin: 0 auto 8px; }
    .qr-wx-id { font-weight: 700; font-size: 15px; color: #14233B; }
    .qr-wx-sub { font-size: 12px; color: #475569; }

    /* Modal */
    .modal-mask {
      position: fixed; inset: 0; z-index: 80; background: rgba(20, 35, 59, 0.45);
      display: none; align-items: center; justify-content: center; padding: 18px;
    }
    .modal-mask.open { display: flex; }
    .modal {
      background: #FFFFFF; color: #14233B; box-shadow: 0 24px 80px rgba(20,35,59,.18); border: 1px solid var(--border-hi); border-radius: var(--radius);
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
      background: #FFFFFF; box-shadow: 0 -8px 24px rgba(20,35,59,.06);
      border-top: 1px solid var(--border); padding: 10px 14px calc(10px + env(safe-area-inset-bottom)); gap: 10px;
    }
    .toast { top: 20px; left: 50%; transform: translateX(-50%); }


    .faq-list { display:grid; gap:12px; max-width:860px; }
    .faq-item { border:1px solid var(--border); border-radius:var(--radius-lg); background:var(--panel); padding:18px 22px; }
    .faq-item summary { cursor:pointer; font-weight:700; font-size:16.5px; min-height:44px; display:flex; align-items:center; }
    .faq-item summary:focus-visible { outline:2px solid var(--cyan); outline-offset:3px; }
    .faq-item p { color:var(--muted); font-size:16px; margin-top:10px; }

    html.js .reveal { opacity:0; transform:translateY(26px); transition:opacity .7s ease, transform .7s ease; }
    html.js .reveal.in { opacity:1; transform:none; }
    @media (prefers-reduced-motion: reduce) {
  
    html.js .reveal { opacity:1; transform:none; transition:none; }
    }
    @media (max-width: 900px) {
      .hero { padding:52px 0 40px; }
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
      .mobile-bar .btn { flex: 1 1 0; min-width: 0; min-height: 48px; display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; } body { padding-bottom: calc(76px + env(safe-area-inset-bottom)); }
    }

    /* LKY A方案：高级简洁企业科技风（首页专属） */
    :root { --bg:#f8fafc; --bg-elev:#ffffff; --panel:#ffffff; --bg-card:#ffffff; --card:#ffffff; --input-bg:#ffffff;
      --border:rgba(20,35,59,.12); --border-hi:rgba(37,99,235,.34); --text:#14233b; --text-2:#233754; --text-3:#334155;
      --muted:#475569; --cyan:#2563eb; --indigo:#60a5fa; --accent:#2563eb; --grad-primary:linear-gradient(135deg,#2563eb,#1d4ed8);
      --grad-accent:linear-gradient(135deg,#2563eb,#60a5fa); --shadow-card:0 16px 40px rgba(20,35,59,.07); --shadow-primary:none; }
    body { background:#f8fafc; color:#14233b; padding-bottom:0; }
    @media (max-width: 900px) { body { padding-bottom: calc(76px + env(safe-area-inset-bottom)); } }
    .nav { background:#FFFFFF; border-bottom:1px solid rgba(20,35,59,.10); box-shadow:0 4px 18px rgba(20,35,59,.035); }
    .brand { color:#14233b; }
    .nav-links { color:#475569; } .nav-links a:hover { color:#1d4ed8; }
    .menu-btn { background:#fff; color:#14233b; }
    .mobile-nav { background:#fff; } .mobile-nav a { color:#334155; border-color:rgba(20,35,59,.08); }
    .btn { background:#fff; color:#14233b; border-color:rgba(20,35,59,.16); box-shadow:none; }
    .btn-primary { color:#fff; background:linear-gradient(135deg,#2563eb,#1d4ed8); border-color:#2563eb; box-shadow:none; }
    .btn-ghost { background:transparent; }
    .hero-clean { padding:clamp(62px,8vw,104px) 0 72px; background:linear-gradient(180deg,#f1f6ff 0%,#f8fafc 100%); }
    .hero-clean::before { display:none; } .hero-clean .hero-grid { grid-template-columns:minmax(0,1.08fr) minmax(340px,.92fr); gap:clamp(28px,5vw,68px); }
    .hero-clean .eyebrow { color:#1d4ed8; background:#eaf2ff; border:1px solid #d8e6ff; font-size:13px; padding:7px 14px; }
    .hero-clean h1 { color:#14233b; background:none; -webkit-text-fill-color:initial; font-size:clamp(40px,5.2vw,62px); line-height:1.18; letter-spacing:-.04em; }
    .hero-clean h1 .grad { color:#2563EB; }
    .hero-clean .hero-lead { color:#3d4f6b; font-size:18px; line-height:1.9; max-width:620px; }
    .hero-clean .hero-ctas { margin:28px 0 18px; }
    .hero-proofline { display:flex; flex-wrap:wrap; align-items:center; gap:10px; color:#475569; font-size:13px; }
    .hero-proofline i { width:4px;height:4px;border-radius:50%;background:#93a4bb; }
    .hero-note { margin-top:12px; color:#475569; font-size:13px; }
    .hero-visual { border:1px solid #e0e9f6; border-radius:var(--radius); padding:24px; background:#FFFFFF; box-shadow:0 24px 70px rgba(29,78,216,.09); }
    .visual-topline { display:flex; align-items:center; gap:9px; color:#475569; font-size:12px; font-weight:650; margin-bottom:18px; }
    .visual-dot { width:8px;height:8px;border-radius:50%;background:#2563eb;box-shadow:0 0 0 5px #eaf2ff; }
    .visual-flow { display:grid; gap:10px; }
    .visual-node { display:grid; grid-template-columns:42px 1fr 20px; gap:12px; align-items:center; padding:15px 14px; border:1px solid #e8eef7; border-radius:14px; background:#fff; }
    .visual-number { width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:#eff5ff;color:#2563eb;font-size:12px;font-weight:800; }
    .visual-node strong { display:block;color:#172b49;font-size:15px; }
    .visual-node small { display:block;color:#475569;font-size:12px;margin-top:2px; }
    .visual-node>b { color:#8aa4ce;font-size:16px;text-align:center; }
    .visual-foot { display:flex;justify-content:space-between;gap:10px;padding-top:18px;margin-top:16px;border-top:1px solid #edf1f7;color:#475569;font-size:12px; }
    section { padding:clamp(58px,7vw,88px) 0; }
    .section-white { background:#fff; } .section-soft { background:#f5f8fc; }
    .section-light { background:linear-gradient(180deg,#F8FAFC,#EAF2FF); color:#14233B; }
    section.section-light, .founder-strip.section-light { padding:clamp(40px,6vw,64px) 0; }
    .section-light .sec-head { margin-bottom:28px; }
    .sec-kicker { color:#1d4ed8; font-weight:800; } .sec-title { color:#14233b; letter-spacing:-.025em; }
    .sec-desc { color:#475569; line-height:1.85; }
    .centered-head { text-align:center; } .centered-head .sec-desc { margin-left:auto;margin-right:auto; }
    .card { background:#fff; border:1px solid #e6edf6; border-radius:var(--radius); box-shadow:0 10px 28px rgba(20,35,59,.045); }
    .card:hover { border-color:#c6d8f5; box-shadow:0 16px 36px rgba(20,35,59,.075); }
    .card h3 { color:#1b2f4d; } .muted { color:#475569; }
    .method-cards { gap:18px; } .method-card { padding:26px; min-height:255px; }
    .method-icon { display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:#eff5ff;color:#2563eb;font-size:13px;font-weight:800;margin-bottom:12px; }
    .method-card p { color:#475569;font-size:15px;line-height:1.85; }
    .method-result { margin-top:auto;padding-top:18px;color:#2458ad;font-size:13px;font-weight:650; }
    .learning-grid { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px; }
    .learning-item { display:grid;grid-template-columns:42px 1fr;gap:14px;padding:22px;border:1px solid #e3ebf5;border-radius:16px;background:#fff; }
    .learning-item>span { width:36px;height:36px;display:grid;place-items:center;border-radius:11px;background:#eff5ff;color:#2563eb;font-weight:800;font-size:12px; }
    .learning-item h3 { font-size:17px;color:#1b2f4d;margin:2px 0 6px; }
    .learning-item p { color:#475569;font-size:14px;line-height:1.8; }
    .learning-callout { display:flex;justify-content:space-between;align-items:center;gap:20px;margin-top:22px;padding:24px 26px;border-radius:var(--radius);background:#eaf2ff;border:1px solid #dbe8ff; }
    .learning-callout strong { color:#17345f;font-size:17px; }.learning-callout p { color:#475569;font-size:14px;margin-top:4px; }
    .journey-grid { gap:14px; }.journey-step { min-height:220px;padding:24px; }.journey-step .step-index { color:#2563eb;letter-spacing:1px; }.journey-step h3 { color:#1b2f4d; }.journey-step p { color:#475569;line-height:1.8; }
    .journey-assurance { text-align:center;color:#475569;font-size:14px;margin-top:22px; }
    .promise-layout { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;align-items:center; }
    .promise-list { display:grid;gap:12px; }.promise-list>div { display:flex;gap:14px;align-items:flex-start;padding:16px 18px;background:#fff;border:1px solid #e5edf7;border-radius:14px; }
    .promise-list b { color:#2563eb;font-size:18px; }.promise-list strong { display:block;color:#1b2f4d;font-size:15px; }.promise-list small { display:block;color:#475569;font-size:13px;margin-top:3px; }
    .insight-card { background:#fff; }.insight-card h3 { color:#1b2f4d; }.insight-card .muted { color:#475569; }.home-article-index { display:flex;align-items:center;justify-content:space-between;padding:15px 16px;margin:-1px -1px 18px;border-radius:13px;background:linear-gradient(120deg,#edf4ff,#f8fbff);color:#2563eb;font-size:12px;font-weight:700;letter-spacing:.5px; }.home-article-index strong { font-size:24px;color:#9bb8e7;font-weight:750; }
    .faq-item { border-bottom:1px solid #e5ebf3; }.faq-item summary { color:#1d304d; }.faq-item p { color:#475569; }
    .final-cta-section { background:#fff;padding-top:24px; }.qr-section-clean { background:linear-gradient(120deg,#eff5ff,#f8fbff);border:1px solid #dce8f8;border-radius:var(--radius);padding:clamp(24px,4vw,44px);grid-template-columns:minmax(0,1.2fr) minmax(220px,.8fr); }
    .qr-section-clean .sec-title { font-size:clamp(28px,4vw,40px); }.qr-section-clean .sec-desc { color:#475569; }.qr-section-clean .qr-card-white { box-shadow:0 14px 36px rgba(20,35,59,.10); }.qr-small-note { color:#475569;font-size:12px;margin-top:12px; }
    .founder-strip { padding:clamp(40px,6vw,64px) 0; }
    .founder-card { display:flex; flex-wrap:wrap; gap:24px 36px; align-items:center; justify-content:space-between; border:1px solid #e5edf7; border-radius:var(--radius); padding:32px 36px; background:#FFFFFF; box-shadow:0 10px 28px rgba(20,35,59,.045); }
    .founder-card h2 { font-size:clamp(28px,3.4vw,34px); line-height:1.3; margin:6px 0 10px; color:#14233B; }
    .founder-card p { color:#475569; font-size:16px; line-height:1.8; max-width:720px; }
    .founder-actions { display:flex; flex-wrap:wrap; gap:12px; align-items:center; }
    .founder-photo { width:190px; flex:0 0 auto; border-radius:16px; overflow:hidden; border:1px solid #e5edf7; }
    .founder-photo img { display:block; width:100%; height:auto; aspect-ratio:4/5; object-fit:cover; object-position:top; }
    .founder-main { flex:1 1 320px; }
    @media (max-width:760px) { .founder-card { padding:24px; } .founder-photo { width:140px; } }
    footer { background:#FFFFFF;border-top:1px solid #e2e8f0;color:#475569; }
    .toast { background:#14233b;color:#fff; }
    .modal-mask { background:rgba(15,28,48,.58); }.modal { background:#fff;color:#14233b;border:1px solid #dbe5f2;box-shadow:0 24px 80px rgba(20,35,59,.18); }.modal .muted { color:#475569; }.modal-close { color:#475569; }
    @media(max-width:900px){ .hero-clean .hero-grid,.promise-layout { grid-template-columns:1fr; }.hero-visual { max-width:620px; }.mobile-nav.open { background:#fff; }.nav-actions .btn { display:inline-flex; min-height:40px; padding:8px 12px; font-size:13px; } }
    @media(max-width:640px){ .hero-clean { padding:54px 0 48px; }.hero-clean h1 { font-size:clamp(38px,10vw,48px); }.hero-clean .hero-lead { font-size:16px; }.hero-clean .hero-ctas .btn { width:100%; }.hero-visual { padding:16px;border-radius:var(--radius); }.visual-node { padding:12px 10px; }.visual-foot { flex-direction:column; }.learning-grid,.method-cards { grid-template-columns:1fr; }.learning-callout { align-items:flex-start;flex-direction:column; }.journey-grid { grid-template-columns:1fr; }.journey-step { min-height:0; }.qr-section-clean { grid-template-columns:1fr; }.qr-card-white { max-width:240px; } }

    /* Final visual polish: match the approved LKY brand system. */
    body { background:#F8FAFC; color:#14233B; }
    .hero-clean { background:linear-gradient(180deg,#F8FAFC 0%,#F8FAFC 72%,#fff 100%); }
    .hero-clean .hero-grid { align-items:center; }
    .hero-clean h1 { max-width:680px; }
    .hero-clean .hero-lead { max-width:590px; }
    .hero-visual { border-color:#dce7f5; background:#fff; box-shadow:0 22px 64px rgba(20,35,59,.075); }
    .visual-node { min-height:70px; }
    .visual-node:hover { border-color:#bfd4f5; background:#fbfdff; }
    .nav { background:#FFFFFF; }
    .nav-links a[aria-current="page"] { color:#2563EB; }
    .btn-primary { background:#2563EB; border-color:#2563EB; }
    .btn-primary:hover { background:#1d4ed8; }
    .mobile-nav { background:#fff; }
    .mobile-nav.open { background:#fff; border-top-color:#e6edf6; }
    .mobile-nav a { color:#334155; border-bottom-color:#e8eef6; }
    .mobile-bar { background:#FFFFFF; border-top-color:#e2e8f0; box-shadow:0 -8px 24px rgba(20,35,59,.06); }
    .modal { background:#fff; color:#14233B; }
    .qr-card-white { box-shadow:0 12px 32px rgba(20,35,59,.12); }
    @media(max-width:900px) { .hero-clean .hero-grid { grid-template-columns:1fr; } .hero-copy { max-width:760px; } .hero-visual { width:100%; max-width:760px; margin:0 auto; } }
    @media(max-width:640px) { .hero-clean { padding-top:46px; } .hero-clean h1 { font-size:clamp(35px,9.6vw,46px); } .hero-proofline { gap:7px; font-size:12px; } .visual-node { grid-template-columns:38px 1fr 16px; gap:9px; } }

  
    /* Responsive QA pass: prevent compact headers and long mobile menus from clipping. */
    @media (max-width:900px){
      .mobile-nav{background:#fff!important;max-height:0;overflow-y:auto;overscroll-behavior:contain}
      .mobile-nav.open{max-height:min(76svh,560px);padding-bottom:calc(14px + env(safe-area-inset-bottom,0px))}
      .mobile-nav a{color:#334155!important}
      .hero-grid,.promise-layout,.qr-section-clean{grid-template-columns:minmax(0,1fr)}
      .hero-visual,.hero-copy{min-width:0;width:100%}
    }
    @media (max-width:640px){
      .nav-inner{min-height:60px;gap:8px}
      .brand{font-size:14px;max-width:calc(100% - 56px)}
      .nav-actions .btn{display:none!important}
      .hero-clean{padding:42px 0 36px}
      .hero-clean h1{font-size:clamp(30px,9vw,42px);overflow-wrap:anywhere}
      .hero-clean .hero-lead{font-size:15.5px;line-height:1.75}
      .hero-clean .hero-ctas{display:grid;grid-template-columns:minmax(0,1fr)}
      .hero-clean .hero-ctas .btn{width:100%;min-width:0}
      .container{padding-left:16px;padding-right:16px}
      .card,.learning-item,.method-card,.journey-step{min-width:0}
      .sec-title,.page-title{overflow-wrap:anywhere}
      .footer-inner{align-items:flex-start;flex-direction:column}
    }
    @media (max-width:360px){
      .container{padding-left:14px;padding-right:14px}
      .hero-clean h1{font-size:30px}
      .visual-node{grid-template-columns:32px minmax(0,1fr) 14px;gap:7px}
      .visual-node strong,.visual-node span{overflow-wrap:anywhere}
    }


    /* PR C：首屏证据 / 卡片留白 / 知识卡浅色封面（仅首页局部，不动共享令牌） */
    .hero-clean .hero-lead { max-width:32em; text-wrap:pretty; }
    .hero-clean h1 { text-wrap:balance; }
    .hero-visual { padding:20px; }
    .hero-evidence { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr); gap:10px; margin-bottom:16px; }
    .evidence-person, .evidence-course { display:flex; align-items:center; gap:12px; min-height:76px; padding:10px 12px;
      border:1px solid #e3ebf5; border-radius:14px; background:#f8fbff; }
    .evidence-person:hover, .evidence-course:hover { border-color:#bfd4f5; background:#fff; }
    .evidence-photo { flex:0 0 auto; width:52px; height:56px; border-radius:10px; overflow:hidden; border:1px solid #e5edf7; }
    .evidence-photo img { width:100%; height:100%; object-fit:cover; object-position:center 20%; transform:scale(1.45); transform-origin:45% 24%; }
    .evidence-play { flex:0 0 auto; width:44px; height:44px; border-radius:50%; display:grid; place-items:center;
      background:#2563EB; color:#fff; font-size:15px; padding-left:3px; }
    .evidence-text strong { display:block; color:#172b49; font-size:15px; line-height:1.35; }
    .evidence-text small { display:block; color:#718198; font-size:12.5px; line-height:1.5; margin-top:2px; }
    .visual-flow { gap:8px; }
    .visual-node { min-height:0; padding:11px 12px; }
    .visual-foot a { color:#2563EB; font-weight:650; }
    section { padding:clamp(48px,6vw,72px) 0; }
    .sec-head { margin-bottom:28px; }
    .method-card { min-height:0; padding:22px; }
    .learning-item { padding:18px 20px; }
    .learning-callout { padding:20px 22px; }
    .journey-step { min-height:0; padding:22px; }
    .promise-list>div { padding:14px 16px; }
    /* 创始人图：人物在画面左侧，放大占比并向左裁切，减少图库感留白 */
    .founder-card { padding:28px 32px; gap:20px 32px; }
    .founder-photo { width:240px; }
    .founder-photo img { aspect-ratio:3/4; object-position:center top; }
    /* 知识库卡：封面改全浅色品牌视觉，内容驱动高度 */
    .insight-card { padding:16px; }
    .insight-card .article-cover { aspect-ratio:16/8.4; margin-bottom:12px; border-color:#e3ebf5; }
    .insight-card .article-cover-text { background:linear-gradient(135deg,#EAF2FF,#F8FBFF 62%,#FFFFFF); }
    .insight-card .article-cover-text:before { background:linear-gradient(rgba(37,99,235,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(37,99,235,.06) 1px,transparent 1px); background-size:34px 34px; }
    .insight-card .article-cover-text:after { border-color:rgba(37,99,235,.16); box-shadow:0 0 0 26px rgba(37,99,235,.045),0 0 0 58px rgba(37,99,235,.03); }
    .insight-card .cover-topline>span:first-child { color:#2563EB; }
    .insight-card .cover-brand { color:#8296b3; }
    .insight-card .article-cover-text strong { color:#17345F; font-size:clamp(20px,2.4vw,25px); }
    .insight-card .cover-footline { border-top-color:#dbe7f6; color:#5d7190; }
    .insight-card .cover-mark { border-color:#bfd4f5; color:#2563EB; background:#fff; }
    .insight-card h3 { font-size:18.5px; margin:8px 0 6px; }
    .insight-card .muted { font-size:14.5px; line-height:1.75; }
    /* FAQ：双列内容驱动高度，不再等高留白 */
    .faq-list { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; max-width:none; }
    .faq-item { padding:6px 20px; }
    .faq-item p { padding-bottom:12px; }
    @media (max-width:900px){ .faq-list { grid-template-columns:minmax(0,1fr); } }
    @media (max-width:760px){
      .founder-card { padding:22px; }
      .founder-photo { width:168px; }
      .hero-evidence { grid-template-columns:minmax(0,1fr); }
      .evidence-person, .evidence-course { min-height:68px; }
    }

    /* UI review: complete hero, readable evidence, varied visual rhythm. */
    .hero-clean {
      min-height:calc(100svh - 65px);
      display:flex;
      align-items:flex-start;
      padding:clamp(48px,6vh,72px) 0 clamp(32px,5vh,48px);
    }
    .hero-clean > .container { width:100%; }
    .evidence-text small { color:#52637B; }
    .visual-node>b { color:#475569; }
    .visual-foot a { display:inline-flex; align-items:center; min-height:44px; }
    .text-link:focus-visible,
    .visual-foot a:focus-visible,
    .evidence-person:focus-visible,
    .evidence-course:focus-visible {
      outline:2px solid #2563EB;
      outline-offset:3px;
    }
    .insight-card .cover-brand { color:#52637B; }
    .method-card h3,
    .learning-item h3,
    .journey-step h3 { font-size:20px; }
    .founder-card h2 { font-size:clamp(30px,3.2vw,40px); }

    .method-layout {
      display:grid;
      grid-template-columns:minmax(0,1.25fr) minmax(280px,.75fr);
      gap:clamp(32px,4vw,56px);
      align-items:stretch;
    }
    .method-cards {
      grid-template-columns:minmax(0,1fr);
      gap:0;
      align-content:start;
      border-top:1px solid #DCE7F5;
    }
    .method-card {
      display:grid;
      grid-template-columns:48px minmax(0,1fr);
      column-gap:18px;
      padding:20px 0;
      border:0;
      border-bottom:1px solid #DCE7F5;
      border-radius:0;
      background:transparent;
      box-shadow:none;
    }
    .method-card:hover { transform:none; border-color:#DCE7F5; box-shadow:none; }
    .method-card .method-icon {
      grid-row:1 / span 3;
      width:44px;
      height:44px;
      margin:0;
      background:#EAF2FF;
    }
    .method-card h3,
    .method-card p,
    .method-card .method-result { grid-column:2; }
    .method-card h3 { margin:0 0 4px; }
    .method-card p { margin:0; }
    .method-card .method-result { padding-top:8px; }
    .product-proof {
      min-height:420px;
      margin:0;
      overflow:hidden;
      border:1px solid #DCE7F5;
      border-radius:20px;
      background:#EAF2FF;
      box-shadow:0 18px 42px rgba(20,35,59,.08);
    }
    .product-proof img {
      width:100%;
      height:100%;
      object-fit:cover;
      object-position:top center;
    }

    .learning-layout {
      display:grid;
      grid-template-columns:minmax(0,1.3fr) minmax(300px,.7fr);
      gap:clamp(32px,4vw,52px);
      align-items:stretch;
    }
    .learning-grid {
      grid-template-columns:repeat(2,minmax(0,1fr));
      column-gap:28px;
      row-gap:0;
      align-content:start;
    }
    .learning-item {
      display:block;
      padding:18px 0;
      border:0;
      border-top:1px solid #DCE7F5;
      border-radius:0;
      background:transparent;
    }
    .learning-item>span {
      width:auto;
      height:auto;
      display:block;
      margin:0 0 5px;
      background:transparent;
      font-size:13px;
      line-height:1.3;
    }
    .learning-item h3 { margin:0 0 6px; }
    .learning-item p { font-size:15.5px; line-height:1.72; }
    .learning-proof { min-height:500px; }

    .journey-grid {
      grid-template-columns:repeat(4,minmax(0,1fr));
      gap:0;
      border-top:1px solid #DCE7F5;
      border-bottom:1px solid #DCE7F5;
    }
    .journey-step {
      min-height:220px;
      padding:24px;
      border:0;
      border-right:1px solid #DCE7F5;
      border-radius:0;
      background:transparent;
      box-shadow:none;
    }
    .journey-step:last-child { border-right:0; }
    .journey-step:hover { transform:none; border-color:#DCE7F5; box-shadow:none; }

    .mobile-bar {
      display:none;
      opacity:0;
      visibility:hidden;
      transform:translateY(100%);
      pointer-events:none;
      transition:opacity .2s ease, transform .2s ease, visibility .2s ease;
    }

    @media (min-width:901px) and (max-width:1100px){
      .hero-clean { padding-top:62px; padding-bottom:54px; }
    }
    @media (min-width:721px) and (max-width:900px){
      .hero-clean {
        min-height:calc(100svh - 88px);
        align-items:center;
        padding:30px 0 24px;
      }
      .hero-clean .hero-grid {
        grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);
        gap:24px;
      }
      .hero-clean .eyebrow { margin-bottom:12px; }
      .hero-clean .hero-lead { margin-bottom:16px; line-height:1.7; }
      .hero-clean .hero-ctas { margin:18px 0 12px; }
      .hero-clean .hero-visual { max-width:none; padding:12px; margin:0; }
      .hero-clean .hero-evidence { grid-template-columns:minmax(0,1fr); gap:6px; margin-bottom:10px; }
      .hero-clean .evidence-person,
      .hero-clean .evidence-course { min-height:58px; padding:7px 9px; gap:9px; }
      .hero-clean .evidence-photo { width:42px; height:46px; }
      .hero-clean .visual-topline { margin-bottom:10px; }
      .hero-clean .visual-flow { gap:6px; }
      .hero-clean .visual-node { min-height:44px; padding:7px 9px; }
      .hero-clean .visual-node strong { font-size:14px; }
      .hero-clean .visual-node small { font-size:11.5px; }
      .hero-clean .visual-foot { padding-top:10px; margin-top:8px; }
    }
    @media (max-width:900px){
      body { padding-bottom:0; }
      body.has-mobile-bar { padding-bottom:calc(76px + env(safe-area-inset-bottom)); }
      .mobile-bar.is-visible {
        display:flex;
        opacity:1;
        visibility:visible;
        transform:none;
        pointer-events:auto;
      }
      .journey-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .journey-step:nth-child(2n) { border-right:0; }
      .journey-step:nth-child(-n+2) { border-bottom:1px solid #DCE7F5; }
    }
    @media (max-width:760px){
      .method-layout,
      .learning-layout { grid-template-columns:minmax(0,1fr); }
      .method-proof { min-height:360px; }
      .learning-proof { min-height:420px; }
    }
    @media (max-width:720px){
      .hero-clean {
        display:block;
        min-height:calc(100svh - 84px);
        padding:28px 0 18px;
      }
      .hero-clean .hero-grid { gap:24px; }
      .hero-clean .hero-visual { max-width:none; padding:10px; margin:0; }
      .hero-clean .visual-topline,
      .hero-clean .visual-flow,
      .hero-clean .visual-foot { display:none; }
      .hero-clean .hero-evidence { margin:0; gap:8px; }
      .hero-clean .hero-lead { margin-bottom:16px; line-height:1.65; }
      .hero-clean .hero-ctas { gap:10px; margin:18px 0 14px; }
      .evidence-text small { font-size:12px; }
      .learning-grid { grid-template-columns:minmax(0,1fr); }
      .journey-grid { grid-template-columns:minmax(0,1fr); }
      .journey-step { border-right:0; border-bottom:1px solid #DCE7F5; }
      .journey-step:nth-child(2n) { border-right:0; }
      .journey-step:last-child { border-bottom:0; }
    }
    @media (max-width:640px){
      .learning-callout .btn,
      .founder-actions .btn,
      .learning-callout .text-link { width:100%; }
      footer nav a { padding:0 4px; }
    }
    .examples { margin-top:48px; border-top:1px solid #dce5ef; padding-top:32px; }
    .examples h3 { font-size:clamp(22px,3vw,30px); color:#14233b; }
    .examples details { border-bottom:1px solid #dce5ef; }
    .examples summary { padding:18px 0; cursor:pointer; color:#1d4ed8; font-weight:600; }
    .examples p { color:#334155; line-height:1.85; margin:0 0 16px; }
    .examples .sample { background:#f1f6ff; padding:16px 20px; border-radius:12px; }
    #trust .founder-card { display:grid; grid-template-columns:44% 1fr; gap:0; padding:0; overflow:hidden; border:none; background:white; }
    #trust .founder-photo { width:100%; height:100%; border:0; border-radius:0; }
    #trust .founder-photo img { height:100%; aspect-ratio:1; object-position:32% top; mask-image:linear-gradient(to right, black 68%, transparent); }
    #trust .founder-main { padding:clamp(24px,4vw,60px) 6% clamp(24px,4vw,60px) 2%; }
    #trust h2 { text-wrap:balance; margin:12px 0 20px; }
    @media(max-width:760px) {
      #trust .founder-card { grid-template-columns:100%; }
      #trust .founder-photo img { height:auto; aspect-ratio:4/3; mask-image:linear-gradient(black 78%,transparent); }
      #trust .founder-main { padding:8px 20px 28px; }
    }
    #lessonCard{background:white;border-radius:24px;box-shadow:0 18px 60px #133d821c;overflow:hidden;border:1px solid #dfebfc;min-width:0;width:100%}
    .lessonPoster{position:relative;aspect-ratio:16/9;background:#102957;overflow:hidden}
    #lessonArt{position:absolute;right:0;top:0;width:62%;height:100%;object-fit:cover;object-position:center 24%;mask-image:linear-gradient(90deg,transparent,black 42%)}
    .customArt #lessonArt{width:100%;mask-image:none}.customArt .lessonBrand{display:none}
    .lessonBrand{position:absolute;left:6%;top:18%;color:white;font-size:13px}
    .lessonBrand strong{display:block;font-size:clamp(26px,3vw,40px);margin-top:8px}
    #lessonToggle{position:absolute;left:6%;bottom:12%;border:none;background:white;border-radius:50%;width:54px;height:54px;color:#1d4ed8;font-size:21px;cursor:pointer;box-shadow:0 3px 18px #12264833}
    .lessonInfo{padding:20px 24px}.lessonInfo small,.lessonLine small{color:#526580;display:block;font-size:13px}
    #lessonTitle{display:block;color:#14233b;font-weight:700;font-size:19px;margin:5px 0}
    #lessonAudio{width:100%;height:42px;margin:8px 0}
    #newLessons .container{max-width:920px} #newLessons p{color:#526580;margin-bottom:20px}
    .lessonLine{display:flex;align-items:center;gap:20px;border-top:1px solid #dce5f3;padding:20px 0}.lessonLine b{color:#2563eb}.lessonLine a{flex:1;font-weight:600;color:#14233b}.lessonLine small{font-weight:400;margin-top:5px}
    #lessonMini:not([hidden]){display:flex;align-items:center;gap:12px;position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#112b53;color:white;border-radius:18px;width:min(92vw,530px);padding:10px;z-index:80}
    #lessonMini a{flex:1;color:white;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#lessonMini button{color:white;background:none;border:none;cursor:pointer;font-size:20px;width:44px;height:44px}
    body:has(#lessonMini:not([hidden])) .mobile-bar,body:has(#qrModal.open) #lessonMini:not([hidden]){display:none}
    @media(max-width:720px){.hero-clean:has(#lessonCard){padding:20px 0;min-height:0}.hero-clean:has(#lessonCard) .hero-grid{grid-template-columns:100%;gap:16px}.hero-clean:has(#lessonCard) .hero-ctas{display:flex;gap:8px;margin:12px 0}.hero-clean:has(#lessonCard) .hero-ctas .btn{width:auto;padding:12px;font-size:14px;flex:auto}.lessonInfo{padding:14px}.lessonLine{gap:10px}.lessonLine .btn{padding:10px}}
    .hero-clean .hero-copy { container-type:inline-size }
    .hero-clean .hero-copy h1 { font-size:clamp(30px,11.9cqw,66px); font-weight:800; line-height:1.18; color:#14233b }
    .hero-clean .hero-copy h1 .grad {color:#2563eb}
    .hero-lead span {display:block}
    #listenNow {min-height:56px;padding-inline:24px;font-size:17px}
    .hero-clean #listenNow + button {background:transparent;border-color:transparent;color:#445878;box-shadow:none}
    .hero-clean #listenNow + button:hover {color:#1d4ed8;text-decoration:underline}
    @media(max-width:720px){
      .hero-clean .hero-copy h1 {font-size:clamp(28px,9.6vw,42px);margin:8px 0 12px}
      .hero-clean:has(#lessonCard) .hero-copy {display:contents}
      .hero-clean:has(#lessonCard) .hero-grid {gap:0}
      .hero-clean:has(#lessonCard) .eyebrow {justify-self:start;margin:0}
      .hero-clean:has(#lessonCard) .hero-lead {font-size:16px;line-height:1.55;margin:0 0 14px;text-wrap:pretty}
      .hero-clean:has(#lessonCard) .hero-lead span {display:none}
      #lessonCard {grid-row:4;box-sizing:border-box}
      .hero-clean:has(#lessonCard) .hero-ctas {grid-row:5;flex-wrap:nowrap;align-items:center}
      .hero-clean:has(#lessonCard) .hero-proofline {grid-row:6;justify-content:center;font-size:12px}
      #listenNow {min-height:50px;padding-inline:8px;font-size:15px}
      #listenNow + button {padding-inline:3px;min-width:0}
      #lessonTitle {font-size:16px;margin:2px 0}
      #lessonAudio {height:36px;margin:3px 0}
      .lessonInfo {padding:10px 14px}
      .lessonInfo .text-link {font-size:13px}
      #lessonToggle {height:44px;width:44px;bottom:8%}
      .lessonBrand {top:11%}
    }
  </style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  ${renderSiteHeader(settings, { current: 'home', actionHtml: player ? `<a class="btn btn-primary" href="#newLessons">▶ 新人课程</a>` : `<button class="btn btn-primary" onclick="openQrModal('免费学习')">添加老师微信</button>` })}

  <main id="main-content" tabindex="-1">
    <section class="hero hero-clean">
      <div class="container hero-grid">
        <div class="hero-copy">
          <div class="eyebrow">${player ? "AI + 私域经营实战教学" : "一套普通人也能学习的线上经营方法"}</div>
          <h1>不出门，不开口，<br /><span class="grad">把产品卖爆的方法</span></h1>
          ${player ? `<p class="hero-lead">不会直播、不懂技术、不擅长销售，也能开始吗？<span>听听光哥的新人第一课，了解 AI 与私域经营的新方法。</span></p>
          <div class="hero-ctas"><button id="listenNow" class="btn btn-primary" data-track="cta_click" data-track-label="首页免费听课">▶ 免费听新人第一课</button><button class="btn btn-ghost" onclick="openQrModal('免费学习')">添加老师微信</button></div>
          <div class="hero-proofline">免费学习　·　无需下载　·　随时收听</div>` : `          <p class="hero-lead">用 AI 写朋友圈、介绍产品、跟进客户。老师带你用自己的生意做练习，从第一条文案开始。</p>
          <div class="hero-ctas">
            <button class="btn btn-primary" data-track="cta_click" data-track-label="Hero添加老师微信" onclick="openQrModal('免费学习')">添加老师微信</button>
            <a href="#method" class="btn btn-ghost">先了解这套方法</a>
          </div>
          <div class="hero-proofline">
            <span>免费了解方法</span><i></i><span>老师一对一沟通</span><i></i><span>不需要当场决定</span>
          </div>
`}
        </div>
        ${player?.card || `        <div class="hero-visual" aria-label="带你学习的人、新人课程与四步流程">
          <div class="hero-evidence">
            <a class="evidence-person" href="/insights/founder-story-ai-private-domain">
              <span class="evidence-photo"><img src="${founderPhoto}" alt="链客云光哥" width="640" height="800" /></span>
              <span class="evidence-text"><strong>链客云光哥</strong><small>20年实体经营后，把教训做成方法 · 读自述 →</small></span>
            </a>
            <a class="evidence-course" href="/course" data-track="cta_click" data-track-label="首屏新人课程">
              <span class="evidence-play" aria-hidden="true">▶</span>
              <span class="evidence-text"><strong>新人课程</strong><small>先听一节，再判断适不适合自己</small></span>
            </a>
          </div>
          <div class="visual-topline"><span class="visual-dot"></span>AI + 私域：一套可学习的客户经营流程</div>
          <div class="visual-flow">
            <div class="visual-node"><span class="visual-number">01</span><div><strong>AI 辅助分析与内容</strong><small>理解需求，整理表达素材</small></div><b>→</b></div>
            <div class="visual-node"><span class="visual-number">02</span><div><strong>内容连接客户</strong><small>让有兴趣的人主动了解</small></div><b>→</b></div>
            <div class="visual-node"><span class="visual-number">03</span><div><strong>私域沟通与学习</strong><small>一对一交流，社群答疑</small></div><b>→</b></div>
            <div class="visual-node"><span class="visual-number">04</span><div><strong>持续服务与复盘</strong><small>记录反馈，团队协作改进</small></div><b>✓</b></div>
          </div>
          <div class="visual-foot"><span>减少重复劳动</span><a href="/insights">实操知识库：先理解方法 →</a></div>
        </div>
`}
      </div>
    </section>

    ${player?.list || ''}
    <section id="method" class="section-white">
      <div class="container">
        <div class="sec-head centered-head">
          <div class="sec-kicker">为什么需要换一种方法</div>
          <h2 class="sec-title">不是你不够努力，可能是销售方式太依赖个人</h2>
          <p class="sec-desc">传统做法把太多工作压在一个人身上。我们想教的，是如何把这些动作拆开、整理，再借助线上内容与团队支持完成。</p>
        </div>
        <div class="method-layout">
          <div class="grid-3 method-cards">
            <article class="card method-card"><span class="method-icon">01</span><h3>获客靠跑、靠熟人</h3><p>每天忙着找人、约人、解释，时间花了不少，却很难形成持续、稳定的客户连接。</p><div class="method-result">需要改变：让内容先建立初步认知</div></article>
            <article class="card method-card"><span class="method-icon">02</span><h3>介绍靠嘴、靠个人能力</h3><p>每来一个新朋友，都从头讲一遍。有人表达能力强，有人不擅长开口，团队很难保持一致。</p><div class="method-result">需要改变：把经验整理成标准内容</div></article>
            <article class="card method-card"><span class="method-icon">03</span><h3>成交后缺少持续服务</h3><p>客户问题分散在聊天记录里，学习资料找不到，跟进容易中断，经验也难以沉淀。</p><div class="method-result">需要改变：建立学习、答疑与复盘流程</div></article>
          </div>
          <figure class="product-proof method-proof">
            <img src="/public/shots/script-rewrite.svg" alt="智讯云播话术改写界面，展示原文整理与分段改写功能" width="390" height="780" loading="lazy" />
          </figure>
        </div>
        <div class="examples">
          <h3>同一盒蓝莓，三个经营场景</h3>
          <p>展开看看怎么问 AI。以下为预设示例，发送前请核对商品信息。</p>
          <details name="shop-example" open>
            <summary>写朋友圈 · 新货到店</summary>
            <p>我问：今天新到云南蓝莓，想告诉附近的老顾客，别写得像广告。</p>
            <p class="sample">AI 示例：今天店里来了云南蓝莓。早上喜欢吃酸奶的朋友，可以加一小把试试。想看看这批果子的大小？我拍张近照发你。</p>
          </details>
          <details name="shop-example">
            <summary>跟进客户 · 问完价格没下单</summary>
            <p>我问：顾客昨天问过蓝莓价格，怎么补充信息又不催单？</p>
            <p class="sample">AI 示例：昨天您问的蓝莓，我可以把包装上的净含量和果子大小拍给您，方便您比较。需要的话跟我说一声就好。</p>
          </details>
          <details name="shop-example">
            <summary>直播介绍 · 展示商品</summary>
            <p>我问：开播时怎么介绍这盒蓝莓，不夸大甜度？</p>
            <p class="sample">AI 示例：我把镜头拉近，先给大家看看这一盒的果子大小。再翻到背面，看标签上的产地和净含量。喜欢酸甜口还是偏甜口？我现场尝一颗，说说这一颗的口感。</p>
          </details>
        </div>
      </div>
    </section>

    <section id="learning" class="section-soft">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">免费学习内容</div>
          <h2 class="sec-title">我们具体教什么？</h2>
          <p class="sec-desc">不先讲复杂理论，从普通人日常能用上的基础动作开始。先学会一件，再逐步练习下一件。</p>
        </div>
        <div class="learning-layout">
          <div class="learning-grid">
            <article class="learning-item"><span>01</span><div><h3>客户梳理与需求识别</h3><p>如何整理已有联系人，理解不同人的兴趣与需求；不盲目打扰，不把好友数量当成客户数量。</p></div></article>
            <article class="learning-item"><span>02</span><div><h3>内容准备与表达</h3><p>如何把复杂信息整理成容易理解的文字、图片与短内容，减少重复解释，表达更清楚。</p></div></article>
            <article class="learning-item"><span>03</span><div><h3>一对一沟通与资料承接</h3><p>如何先了解对方想解决的问题，再提供对应资料；不强推、不催促，尊重每个人的选择。</p></div></article>
            <article class="learning-item"><span>04</span><div><h3>社群学习与团队协作</h3><p>如何利用课程、集中答疑、实操练习和经验交流，让新人知道先做什么、遇到问题找谁。</p></div></article>
            <article class="learning-item"><span>05</span><div><h3>客户服务与持续跟进</h3><p>如何记录客户提出的问题、按约定提供帮助，并通过反馈复盘不断改进服务。</p></div></article>
            <article class="learning-item"><span>06</span><div><h3>AI与数字化工具辅助</h3><p>学习用工具提高资料整理和内容准备效率。工具是助手，事实核验、沟通判断和服务责任仍由人承担。</p></div></article>
          </div>
          <figure class="product-proof learning-proof">
            <img src="/public/shots/live-control.svg" alt="智讯云播新版直播中控界面，展示直播排期、弹幕和话术播报" width="390" height="780" loading="lazy" />
          </figure>
        </div>
        <div class="learning-callout"><div><strong>没有基础，也可以从第一课开始。</strong><p>免费学习的具体内容、安排与参与方式，由老师一对一沟通时向你说明。</p><a class="text-link" href="/course">先听一节新人课程 →</a></div><button class="btn btn-primary" onclick="openQrModal('免费学习')">添加老师微信</button></div>
      </div>
    </section>

    <section id="journey" class="section-white">
      <div class="container">
        <div class="sec-head centered-head">
          <div class="sec-kicker">清晰、尊重意愿的学习路径</div>
          <h2 class="sec-title">添加微信之后，会发生什么？</h2>
          <p class="sec-desc">不是扫码就自动进群，也不会未经沟通直接把你拉进群。整个过程由你决定是否继续。</p>
        </div>
        <div class="journey-grid journey-four">
          <article class="card journey-step"><div class="step-index">STEP 01</div><h3>添加老师微信</h3><p>扫码后添加老师，备注“免费学习”，领取入门学习指引。</p></article>
          <article class="card journey-step"><div class="step-index">STEP 02</div><h3>老师一对一沟通</h3><p>由链客云光哥先了解你的基础、关注点和想解决的问题，再说明适合的学习内容。</p></article>
          <article class="card journey-step"><div class="step-index">STEP 03</div><h3>自愿邀请进入享脉学习群</h3><p>如果你愿意继续系统学习，老师再介绍享脉学习群，并征得你的同意后邀请加入。</p></article>
          <article class="card journey-step"><div class="step-index">STEP 04</div><h3>免费学习与持续带教</h3><p>通过课程、实操练习、集中答疑和经验交流，逐步学习并解决实际问题。</p></article>
        </div>
        <p class="journey-assurance">你可以只了解方法，也可以按自己的节奏学习；是否加入社群、是否了解后续合作，均由你自主决定。</p>
      </div>
    </section>

    <section class="section-soft promise-section">
      <div class="container promise-layout">
        <div><div class="sec-kicker">我们希望做到的事</div><h2 class="sec-title">免费教方法，认真做服务<br />把边界也讲在前面</h2><p class="sec-desc">「把产品卖爆」是我们对这套方法的目标说法，不是结果承诺。学习内容、操作步骤和真实边界都讲清楚，你学完之后自己判断是否适合、是否继续。</p></div>
        <div class="promise-list"><div><b>✓</b><span><strong>先学习，再判断</strong><small>不要求刚认识就作决定。</small></span></div><div><b>✓</b><span><strong>先沟通，再邀请</strong><small>不会未经同意直接拉群。</small></span></div><div><b>✓</b><span><strong>免费教学，范围说清</strong><small>免费学习内容与后续可能涉及的合作、费用分别说明。</small></span></div><div><b>✓</b><span><strong>尊重隐私与选择</strong><small>不以无差别群发、强制转发或骚扰作为获客方式。</small></span></div></div>
      </div>
    </section>


    <div class="founder-strip section-light" id="trust"><div class="container">
      <div class="founder-card">
        <div class="founder-photo"><img src="${storyPhoto}" alt="链客云光哥" width="1040" height="1040" loading="lazy" /></div>
        <div class="founder-main">
          <div class="sec-kicker">带你学习的人</div>
          <h2>链客云光哥：20年实体经营后，把教训做成方法</h2>
          <p>从实体建材到 AI+私域，这套方法来自真实的库存教训、跑市场的疲惫，和对普通人经营方式的长期观察。这是脱敏复盘，只记录过程与改法，先免费学习、再自己判断，不代表任何人的经营结果。</p>
          <div class="founder-actions" style="margin-top:16px;">
            <button class="btn btn-primary" onclick="openQrModal('免费学习')">添加老师微信</button>
            <a class="text-link" href="/insights/founder-story-ai-private-domain">读链客云光哥自述</a><a class="text-link" href="/insights/39-boxes-lesson-private-domain">39箱货的教训 →</a>
          </div>
        </div>
      </div>
    </div></div>

    <section id="methodology" class="section-light">
      <div class="container">
        <div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div><div class="sec-kicker">持续更新的实操知识</div><h2 class="sec-title">先理解方法，再开始练习</h2><p class="sec-desc">从真实经营问题出发，逐步了解客户经营、内容表达和线上协作。</p></div>
          <a href="/insights" class="text-link">进入实操知识库 →</a>
        </div>
        <div class="grid-3">${homeArticleCardsHtml}</div>
      </div>
    </section>

    <section id="faq" class="section-soft">
      <div class="container">
        <div class="sec-head centered-head"><div class="sec-kicker">常见问题</div><h2 class="sec-title">你可能还想了解这些</h2></div>
        <div class="faq-list">
          <details class="faq-item"><summary>免费学习真的免费吗？</summary><p>入门方法学习与约定范围内的教学由团队免费提供。若后续涉及其他服务、工具或商业合作，会另行说明具体内容和可能产生的费用，由你自行判断。</p></details>
          <details class="faq-item"><summary>添加微信后会直接进群吗？</summary><p>不会。先由老师一对一了解你的情况，说明学习内容；只有在你愿意的情况下，老师才会邀请你加入享脉学习群。</p></details>
          <details class="faq-item"><summary>我没有销售经验，可以学吗？</summary><p>可以从基础内容开始。学习会从客户梳理、需求沟通、内容表达和服务流程等基础动作入手，不要求你一开始就能独立讲解。</p></details>
          <details class="faq-item"><summary>“不开口”是不是完全不用沟通？</summary><p>不是。它强调减少重复讲解和个人硬推销，通过标准内容、专业讲解与团队协作提高效率。真实需求沟通和客户服务仍然需要有人负责。</p></details>
          <details class="faq-item"><summary>加入学习群后要做什么？</summary><p>按照自己的时间参加课程、阅读资料、练习基础动作，有问题可以在约定的学习渠道提问。是否继续参与由你自主决定。</p></details>
          <details class="faq-item"><summary>是否必须参与后续商业合作？</summary><p>不必须。学习方法与后续商业合作是不同事项。若你主动希望了解合作，会向你完整说明相关主体、内容、条件、费用和风险，再由你决定。</p></details>
        </div>
      </div>
    </section>

    <section class="final-cta-section">
      <div class="container">
        <div class="qr-section qr-section-clean">
          <div><div class="sec-kicker">从一次真实沟通开始</div><h2 class="sec-title">想学这套方法？<br />先添加老师微信</h2><p class="sec-desc">添加后备注“免费学习”。老师会先与你一对一沟通，了解你的情况并发送学习指引；如果你愿意继续，再邀请你进入享脉学习群。</p><div class="hero-ctas"><button class="btn btn-primary" onclick="openQrModal('免费学习')">添加老师微信</button><button class="btn btn-ghost" onclick="copyWechat()">复制微信号：${wx}</button></div><p class="qr-small-note">不会自动进群，不需要立即作出合作决定。</p></div>
          <div class="qr-card-white"><img src="${qrUrl}" alt="${wxName} 微信个人二维码" width="888" height="1131" loading="lazy" /><div class="qr-wx-id">${wxName}</div><div class="qr-wx-sub">微信扫码添加老师</div>${memberPhoneHtml(settings)}</div>
        </div>
      </div>
    </section>
  </main>

  ${renderSiteFooter(settings, { current: 'home' })}

  <!-- Mobile Bottom Sticky Bar -->
  <div class="mobile-bar" aria-hidden="true" inert>
    <a class="btn" href="/course" data-track="cta_click" data-track-label="移动底栏新人课程">新人课程</a>
    <button class="btn btn-primary" onclick="openQrModal('免费学习')">添加老师微信</button>
  </div>

  <!-- QR Modal -->
  <div id="qrModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="modalTitle" onclick="if(event.target===this)closeQrModal()">
    <div class="modal">
      <button class="modal-close" onclick="closeQrModal()" aria-label="关闭弹窗">×</button>
      <div class="tag-pill" style="margin:0 auto 10px;">免费学习 · 一对一沟通</div>
      <h3 id="modalTitle" style="font-size:19px;margin-bottom:6px;">添加老师微信，领取免费学习指引</h3>
      <p class="muted" style="font-size:13px;margin-bottom:14px;">扫码添加后备注：<strong id="modalKeyword" style="color:var(--cyan);">免费学习</strong>。老师会先一对一沟通，征得你同意后再邀请进享脉学习群。</p>
      <div class="qr-card-white" style="margin-bottom:14px;">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
        <div class="qr-wx-id">${wxName} · ${wx}</div>
        <div class="qr-wx-sub">不会自动进群 · 由老师一对一沟通</div>${memberPhoneHtml(settings)}
      </div>
      <button class="btn btn-primary w-full" onclick="copyWechat()">一键复制微信号：${wx}</button>
    </div>
  </div>

  ${SITE_ANALYTICS_SCRIPT}
  <script>
    const WECHAT_ID = ${JSON.stringify(settings.wechatId)};
    const track = window.lkyTrack;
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
      document.getElementById('modalTitle').textContent = '添加老师微信，领取免费学习指引';
      lastFocused = document.activeElement;
      document.getElementById('qrModal').classList.add('open');
      document.body.style.overflow = 'hidden';
      const first = document.querySelector('#qrModal .modal-close');
      if (first) first.focus();
      track('cta_click', topic);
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

    (function mobileActionBar() {
      const bar = document.querySelector('.mobile-bar');
      const heroAction = document.querySelector('.hero-clean .hero-ctas .btn-primary');
      if (!bar || !heroAction) return;
      let scheduled = false;
      function sync() {
        scheduled = false;
        const visible = window.matchMedia('(max-width: 900px)').matches
          && heroAction.getBoundingClientRect().bottom < 0;
        bar.classList.toggle('is-visible', visible);
        bar.setAttribute('aria-hidden', visible ? 'false' : 'true');
        if (visible) bar.removeAttribute('inert');
        else bar.setAttribute('inert', '');
        document.body.classList.toggle('has-mobile-bar', visible);
      }
      function requestSync() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(sync);
      }
      window.addEventListener('scroll', requestSync, { passive: true });
      window.addEventListener('resize', requestSync);
      sync();
    })();

    async function copyWechat() {
      track('copy_wechat', WECHAT_ID);
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(WECHAT_ID);
        } else {
          const ta = document.createElement('textarea');
          ta.value = WECHAT_ID;
          document.body.appendChild(ta);
          try {
            ta.select();
            if (!document.execCommand('copy')) throw new Error('copy denied');
          } finally { ta.remove(); }
        }
        showToast('已复制微信号：' + WECHAT_ID + '，请打开微信添加好友');
      } catch {
        showToast('复制失败，请手动搜索微信号：' + WECHAT_ID);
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
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderHomePage };
