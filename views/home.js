const { escapeHtml } = require('../lib/markdown');
const { buildHomeJsonLd, baseUrl, KEYWORDS } = require('../lib/geo');
const { BASE_CSS } = require('./design');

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
  const heroShot = escapeHtml(settings.heroScreenshotUrl || '/public/shots/script-rewrite.svg');
  const cloudShot = escapeHtml(settings.cloudLiveShotUrl || '/public/shots/live-control.svg');
  const founderPhoto = escapeHtml(settings.founderPhotoUrl || '/public/founder.svg');
  const product = {
    name: escapeHtml(settings.productName || '链客云产品体验'),
    intro: escapeHtml(settings.productIntro || '先了解产品资料与使用说明，再按规则申请体验；体验后有问题有人答疑、有反馈有记录。产品具体信息以正式产品资料为准。'),
    audience: escapeHtml(settings.productAudience || '适合想先了解再决定的人：没有销售经验、时间有限，或想先验证需求再投入的普通人与实体经营者。'),
    rules: escapeHtml(settings.productExperienceRules || '先免费学习，再咨询体验范围、资格、数量与配送安排；确认规则后再申请。体验与后续合作分别说明，不要求先购买。'),
    tools: escapeHtml(settings.productToolRelation || '产品体验是核心，工具只做辅助：AI 员工辅助内容准备，智讯云播辅助直播答疑，链客云支持问题承接与服务跟进。')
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
    /* 内容PR2：创始人信任条 / 四环 / 方法论 / FAQ */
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
    .product-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:var(--sp-4); }
    .case-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:var(--sp-4); }
    .case-steps { list-style:none; margin:12px 0 0; display:grid; gap:8px; color:var(--muted); font-size:15.5px; }
    .case-steps li { padding-left:22px; position:relative; }
    .case-steps li::before { content:''; position:absolute; left:0; top:8px; width:12px; height:7px;
      border-left:2px solid var(--emerald); border-bottom:2px solid var(--emerald); transform:rotate(-45deg); }
    .footer-company { display:flex; flex-wrap:wrap; gap:6px 18px; margin-bottom:10px; }
    @media (max-width: 760px) { .product-grid, .case-grid { grid-template-columns:1fr; } .founder-card { padding:24px; } .founder-photo { width:140px; } }
    .ring-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:var(--sp-4); margin-bottom:28px; }
    .ring-card { position:relative; }
    .ring-num { font-size:12px; font-weight:800; letter-spacing:2px; color:var(--cyan); margin-bottom:8px; }
    .ring-card h3 { margin-bottom:8px; }
    .faq-list { display:grid; gap:12px; max-width:860px; }
    .faq-item { border:1px solid var(--border); border-radius:var(--radius-lg); background:var(--panel); padding:18px 22px; }
    .faq-item summary { cursor:pointer; font-weight:700; font-size:16.5px; min-height:44px; display:flex; align-items:center; }
    .faq-item summary:focus-visible { outline:2px solid var(--cyan); outline-offset:3px; }
    .faq-item p { color:var(--muted); font-size:16px; margin-top:10px; }
    @media (max-width: 900px) { .ring-grid { grid-template-columns:minmax(0,1fr) minmax(0,1fr); } }
    @media (max-width: 560px) { .ring-grid { grid-template-columns:1fr; } }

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
        <a href="#experience">产品体验</a>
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
            把销售拆成可以跟着学的步骤：先免费学习、申请产品体验，再用 AI 员工辅助内容、智讯云播辅助直播答疑、链客云支持服务跟进。<strong>少跑腿、少重复讲解，把时间留给真正需要的人。</strong>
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
          <div class="stage-chip chip-danmaku" aria-hidden="true">弹幕已自动回复</div>
        </div>
      </div>
    </section>


    <!-- 闭环路径：免费学习 → 产品体验 → 工具协同 → 持续服务 -->
    <section id="journey" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">学习 · 体验 · 服务</div>
          <h2 class="sec-title">不用先成为销售高手，跟着四步慢慢跑</h2>
          <p class="sec-desc">先学会方法，再了解产品和工具；每一步都讲清楚怎么做、有哪些条件、下一步是什么。</p>
        </div>
        <div class="journey-grid">
          <article class="card journey-step" id="learning">
            <div class="step-index">第 1 步 · 免费学习</div>
            <h3>先把方法学明白</h3>
            <p>从产品信息、客户常见问题到内容和跟进流程，按主题参加公开课或领取入门资料。</p>
            <button class="text-link" onclick="openQrModal('免费学习')">免费学习 →</button>
          </article>
          <article class="card journey-step" id="experience">
            <div class="step-index">第 2 步 · 产品体验</div>
            <h3>了解后再申请体验</h3>
            <p>先查看产品介绍与使用说明，再咨询体验产品、申领条件、名额和配送方式。</p>
            <button class="text-link" onclick="openQrModal('产品体验')">申请产品体验 →</button>
          </article>
          <article class="card journey-step">
            <div class="step-index">第 3 步 · 工具协同</div>
            <h3>减少重复劳动</h3>
            <p>用 AI 员工辅助内容准备、智讯云播辅助直播答疑、链客云支持客户服务跟进。</p>
            <a class="text-link" href="#tools">看看工具怎么配合 →</a>
          </article>
          <article class="card journey-step" id="service">
            <div class="step-index">第 4 步 · 持续服务</div>
            <h3>重视反馈与售后</h3>
            <p>记录客户问题和体验反馈，按实际产品说明提供服务；需要专业帮助时及时转人工。</p>
            <a class="text-link" href="#faq">先看常见问题 →</a>
          </article>
        </div>
      </div>
    </section>

    <!-- 免费学习与体验入口 -->
    <section id="classes" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">免费学习 · 闭环的第一步</div>
          <h2 class="sec-title">先免费学，再了解产品和工具</h2>
          <p class="sec-desc">从产品信息、销售流程到 AI 工具实操，先把方法和规则弄清楚。学习、产品体验与后续合作分别说明，不要求先购买。</p>
        </div>

        <div class="grid-3 mb-6">
          <div class="card">
            <div class="tag-pill">免费学习 · 产品基础</div>
            <h3>《产品信息与体验申请说明》</h3>
            <p class="muted">了解产品资料、使用说明和常见问题；申请前确认具体内容、条件与配送安排。</p>
            <div class="card-foot">
              <span>先了解，再申请</span>
              <button class="text-link" onclick="openQrModal('产品体验')">申请产品体验 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">免费学习 · 销售流程</div>
            <h3>《从学习到服务的四步流程》</h3>
            <p class="muted">梳理免费学习、申请体验、工具协同和持续服务，了解每一步要准备什么、如何回应客户问题。</p>
            <div class="card-foot">
              <span>按步骤入门</span>
              <button class="text-link" onclick="openQrModal('免费学习')">免费学习 →</button>
            </div>
          </div>
          <div class="card">
            <div class="tag-pill">免费学习 · 工具实操</div>
            <h3>《AI 员工与智讯云播入门》</h3>
            <p class="muted">看看 AI 如何辅助内容准备、直播答疑和服务跟进；了解工具能力边界，再选择适合自己的用法。</p>
            <div class="card-foot">
              <span>工具为流程服务</span>
              <a class="text-link" href="#tools">查看工具 →</a>
            </div>
          </div>
        </div>

        <div class="row-between" style="margin:18px 0 14px;">
          <div>
            <div class="sec-kicker">免费学习安排</div>
            <h3 style="font-size:21px;margin:0;">公开课与实操答疑</h3>
          </div>
        </div>
        <div class="grid-2">
          <div class="card class-card">
            <div class="row-between">
              <span class="tag-pill">免费学习 · 产品答疑</span>
            </div>
            <h3>产品信息与体验答疑</h3>
            <p class="muted">围绕产品信息、体验方式与实际问题交流。</p>
            <div class="card-foot">
              <span>先咨询课程安排</span>
              <button class="text-link" onclick="openQrModal('免费学习')">免费学习 →</button>
            </div>
          </div>
          <div class="card class-card">
            <div class="row-between">
              <span class="tag-pill">免费学习 · 闭环实操</span>
            </div>
            <h3>从学习到服务的闭环实操</h3>
            <p class="muted">了解产品销售闭环与工具协同的实操步骤，并可就学习和体验流程提出问题。</p>
            <div class="card-foot">
              <span>先咨询课程安排</span>
              <button class="text-link" onclick="openQrModal('免费学习')">免费学习 →</button>
            </div>
          </div>
        </div>
      </div>
    </section>


    <!-- 创始人信任条 -->
    <div class="founder-strip section-light reveal"><div class="container">
      <div class="founder-card">
        <div class="founder-photo"><img src="${founderPhoto}" alt="链客云光哥" width="640" height="800" loading="lazy" /></div>
        <div class="founder-main">
          <div class="sec-kicker">创始人故事</div>
          <h2>链客云光哥：20年实体经营后，把教训做成系统</h2>
          <p>从实体建材到 AI+私域，链客云的方法论不是坐在办公室里想出来的——它来自真实的库存教训、跑市场的疲惫，和对普通人经营方式的长期观察。</p>
          <div class="founder-actions" style="margin-top:16px;">
            <a class="btn" href="/insights/founder-story-ai-private-domain">读链客云光哥自述</a>
            <a class="text-link" href="/insights/39-boxes-lesson-private-domain">39箱货的教训 →</a>
          </div>
        </div>
      </div>
    </div></div>

    <!-- 产品板块：是什么 / 适合谁 / 体验规则 / 与工具的关系 -->
    <section id="product" class="reveal"><div class="container">
      <div class="sec-head">
        <div class="sec-kicker">产品先讲清楚</div>
        <h2 class="sec-title">${product.name}：先了解，再决定</h2>
        <p class="sec-desc">不绕弯子：产品是什么、适合谁、怎么体验、工具在其中做什么，一次说清。</p>
      </div>
      <div class="product-grid">
        <article class="card"><div class="tag-pill">产品是什么</div><h3>学习、体验与服务跟进</h3><p class="muted">${product.intro}</p></article>
        <article class="card"><div class="tag-pill">适合谁</div><h3>先验证，再投入</h3><p class="muted">${product.audience}</p></article>
        <article class="card"><div class="tag-pill">体验规则</div><h3>规则确认后再申请</h3><p class="muted">${product.rules}</p><div class="card-foot"><span>先咨询，再申请</span><button class="text-link" onclick="openQrModal('产品体验')">申请产品体验 →</button></div></article>
        <article class="card"><div class="tag-pill">与工具的关系</div><h3>产品是核心，工具是辅助</h3><p class="muted">${product.tools}</p><div class="card-foot"><span>工具为流程服务</span><a class="text-link" href="#tools">看看工具怎么配合 →</a></div></article>
      </div>
      <div class="faq-list" style="margin-top:18px;">
        <details class="faq-item"><summary>四籽油多少钱一瓶？买多有优惠吗？</summary><p>零售价四档：单瓶 286 元/瓶，3 瓶装 220 元/瓶，24 瓶装 190 元/瓶，48 瓶装 160 元/瓶。先体验、再按实际需求决定买多少，不建议未验证需求前大量备货；具体规格与活动以正式产品资料为准。</p></details>
        <details class="faq-item"><summary>买了能退货吗？</summary><p>购买后一个月内可申请退货，具体流程、产品状态要求与运费承担以实际售后政策为准。购买前请先确认规格、价格与售后规则，有疑问添加官方微信咨询链客云光哥。</p></details>
      </div>
    </div></section>

    <!-- 信任信号：脱敏经历复盘，只写过程 -->
    <section id="trust" class="reveal"><div class="container">
      <div class="sec-head">
        <div class="sec-kicker">经历复盘</div>
        <h2 class="sec-title">不讲神话，只讲走过的弯路</h2>
        <p class="sec-desc">以下为创始人经历的脱敏复盘，只记录过程与改法，不涉及他人隐私，也不代表任何人的经营结果。</p>
      </div>
      <div class="case-grid">
        <article class="card">
          <div class="tag-pill">复盘一 · 39箱货的教训</div>
          <h3>先验证需求，再决定备多少货</h3>
          <ul class="case-steps">
            <li>冲动进货后销量跟不上，库存压在家里，团队信心也受影响。</li>
            <li>复盘发现问题不在努力程度，而在没先验证真实需求就投入。</li>
            <li>改法写进链客云流程：先学习、先小范围体验与记录反馈，再按实际需求决定。</li>
          </ul>
          <div class="card-foot"><span>过程复盘</span><a class="text-link" href="/insights/39-boxes-lesson-private-domain">读完整复盘 →</a></div>
        </article>
        <article class="card">
          <div class="tag-pill">复盘二 · 从跑市场到线上承接</div>
          <h3>把重复讲解，搬到线上流程里</h3>
          <ul class="case-steps">
            <li>多年实体经营靠线下奔波与反复口头介绍，时间被路途和重复沟通占满。</li>
            <li>把产品资料、常见问题与答疑整理成内容和线上流程，先让用户自愿了解。</li>
            <li>AI 工具辅助内容与答疑准备，人工负责核实信息与后续服务。</li>
          </ul>
          <div class="card-foot"><span>过程复盘</span><a class="text-link" href="/insights/founder-story-ai-private-domain">读创始人故事 →</a></div>
        </article>
      </div>
    </div></section>

    <!-- 为闭环提供支持的工具 -->
    <section id="tools"><div class="container">
      <div class="sec-head reveal">
        <div class="sec-kicker">工具支持</div>
        <h2 class="sec-title">把重复工作交给工具，把重要服务留给人</h2>
        <p class="sec-desc">先看清楚每个工具实际做什么，再决定是否适合自己。</p>
      </div>
      <div class="story-row reveal">
        <div>
          <div class="story-num">工具 01 · AI 员工</div>
          <h3>让内容准备更有章法</h3>
          <p class="muted">围绕产品资料和经过确认的业务知识整理内容草稿，帮助团队减少重复准备；发布前仍应由负责人核对事实和表达。</p>
          <ul class="story-points"><li>把常见问题整理成可复用的内容</li><li>按流程准备图文或视频脚本</li><li>重要信息由人工审核确认</li></ul>
        </div>
        <div class="shot-frame">
          <div class="shot-bar"><i></i><i></i><i></i><span>话术改写 · 逐段生成</span></div>
          <div class="shot-phone"><img src="${heroShot}" alt="智讯云播话术改写界面" width="390" height="780" loading="lazy" /></div>
        </div>
      </div>
      <div class="story-row reveal">
        <div class="shot-frame"><div class="shot-bar"><i></i><i></i><i></i><span>弹幕采集 · 只填链接</span></div>
          <div class="shot-phone"><img src="/public/shots/danmaku.svg" alt="智讯云播弹幕采集界面" width="390" height="780" loading="lazy" /></div></div>
        <div>
          <div class="story-num">工具 02 · 智讯云播</div>
          <h3>让直播答疑更有准备</h3>
          <p class="muted">提前整理常见问题和产品资料，直播时按标准流程回应；涉及个人健康或具体效果的问题，不替代专业诊疗，转由合适人员处理。</p>
          <ul class="story-points"><li>预先准备常见问题与回答</li><li>提示需要人工确认的敏感问题</li><li>按实际产品能力选择使用方式</li></ul>
          <p style="margin-top:16px;"><a class="btn btn-primary" href="/download">下载智讯云播</a> <a class="text-link" href="/download#trial">联系光哥免费试用 →</a></p>
        </div>
      </div>
      <div class="story-row single reveal">
        <div>
          <div class="story-num">工具 03 · 链客云服务跟进</div>
          <h3>把客户问题和后续服务接起来</h3>
          <p class="muted">在用户主动咨询或同意联系后，按需求提供资料、答疑和售后跟进；不以无差别群发或强迫购买代替服务。</p>
          <ul class="story-points"><li>按用户主动选择的主题提供资料</li><li>记录问题，必要时转人工处理</li><li>尊重用户意愿和联系偏好</li></ul>
        </div>
      </div>
    </div></section>

    <!-- 私域承接：把体验、答疑与售后服务接起来 -->
    <section id="private-domain" class="reveal">
      <div class="container">
        <div class="sec-head">
          <div class="sec-kicker">链客云 · 线上承接</div>
          <h2 class="sec-title">从产品了解，到体验反馈与持续服务</h2>
          <p class="sec-desc">私域、社群、AI名片和线上会议都服务于同一件事：让用户自愿了解、申请体验、提问并获得后续支持。工具用于辅助流程，不替代人工判断。</p>
        </div>
        <div class="ring-grid">
          <div class="card ring-card"><div class="ring-num">环 01 · 私域</div><h3>让学习与产品信息有入口</h3><p class="muted">用户可以主动了解免费学习安排、产品资料和体验申请方式，减少线下逐一介绍。</p></div>
          <div class="card ring-card"><div class="ring-num">环 02 · 社群</div><h3>用学习社群持续答疑</h3><p class="muted">按主题分享学习内容、产品说明与实际活动规则；不把进群或购买设为学习前提。</p></div>
          <div class="card ring-card"><div class="ring-num">环 03 · AI名片</div><h3>让工具辅助接待与整理</h3><p class="muted">AI员工和知识库可辅助整理高频问题与内容草稿；重要产品信息由负责人核实后再回复。</p></div>
          <div class="card ring-card"><div class="ring-num">环 04 · 线上会议</div><h3>用线上交流说明流程</h3><p class="muted">公开课或线上答疑用于讲清学习、产品体验和服务方式；场次与报名</p></div>
        </div>
      </div>
    </section>

    <!-- 方法论专栏 -->
    <section id="methodology" class="section-light reveal">
      <div class="container">
        <div class="sec-head" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;">
          <div>
            <div class="sec-kicker">链客云方法论</div>
            <h2 class="sec-title">先把经营想清楚，再谈工具</h2>
            <p class="sec-desc">创始人故事、真实教训与私域经营框架——这是链客云系统背后的判断标准，只讲可长期执行的方法。</p>
          </div>
          <a href="/insights" class="text-link">进入知识库 →</a>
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
            <div class="sec-kicker">学习与经营参考</div>
            <h2 class="sec-title">从产品了解，到内容和服务实操</h2>
            <p class="sec-desc">这里整理产品、直播答疑与私域服务的实操内容，帮助你在学习、体验和后续跟进时快速查找资料。</p>
          </div>
          <a href="/insights" class="text-link">查看全部文章 →</a>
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
          <div class="sec-kicker">新人先问清楚</div>
          <h2 class="sec-title">开始之前，先把这九件事问明白</h2>
        </div>
        <div class="faq-list">
          <details class="faq-item"><summary>我微信好友不多，能开始吗？</summary><p>可以先从免费学习开始，了解产品资料、申请规则和工具流程。是否适合继续经营，可按自己的时间、预算和意愿评估。</p></details>
          <details class="faq-item"><summary>需要囤货吗？</summary><p>先了解产品供应、体验活动和合作规则，再按实际需求决定；不建议未验证需求前大量备货。产品体验与后续合作分别说明，申请前确认正式规则。</p></details>
          <details class="faq-item"><summary>要不要出门跑市场、开口推销？</summary><p>经营方向是减少线下奔波和重复介绍：可用内容、社群、线上答疑与 AI 工具辅助流程。但这不代表完全不用沟通，产品说明、实际答疑和售后仍需要人工负责。</p></details>
          <details class="faq-item"><summary>AI名片是什么？</summary><p>AI名片是链客云四环中的线上介绍与咨询入口，可用于让用户了解资料或提交问题。具体功能和接待方式见产品说明。</p></details>
          <details class="faq-item"><summary>新人第一步应该做什么？</summary><p>先免费学习，了解产品信息、体验申请规则和服务流程；再结合自己的情况判断是否申请体验或继续合作。AI员工、智讯云播与链客云都是辅助环节。</p></details>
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
