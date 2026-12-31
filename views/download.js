// 智讯云播下载页 /download
// 主推联系光哥免费试用；安卓下载直链最新包（版本信息服务端动态拉取，不写死）。
const { escapeHtml } = require('../lib/markdown');
const { baseUrl, KEYWORDS, safeJsonLd, BRAND, ogImageMeta } = require('../lib/geo');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, memberContactHtml, baiduSiteVerificationMeta, SITE_ANALYTICS_SCRIPT, SITE_CHROME_SCRIPT } = require('./chrome');

// points 为图外大字标注：截图内小字在卡片尺寸下不可读，关键信息在这里说清。
// crop 决定取景：话术改写/弹幕两张素材上半部是弹窗模糊背景，取景下移避开，避免打码感。
const SHOTS = [
  { src: '/public/shots/live-control.svg', alt: '智讯云播新版直播中控界面', label: '直播中控', crop: 'top',
    points: ['贴直播间链接接弹幕', '话术按排期播报，可切下一品'] },
  { src: '/public/shots/script-rewrite.svg', alt: '智讯云播话术改写界面', label: '话术改写', crop: 'bottom',
    points: ['原文改成变量版，每轮换说法', '走本地规则时会标注来源'] },
  { src: '/public/shots/voice-clone.svg', alt: '智讯云播音色克隆界面', label: '音色克隆', crop: 'top',
    points: ['录制或上传 10–15 秒人声', '试用算力正好克隆一个音色'] },
  { src: '/public/shots/danmaku.svg', alt: '智讯云播弹幕采集界面', label: '弹幕采集', crop: 'sheet',
    points: ['粘贴直播间链接或分享口令', '各平台接入方式以说明与实测为准'] }
];

const FAQS = [
  {
    q: '下载智讯云播要不要钱？',
    a: '下载和安装免费。联系链客云光哥开通免费试用后即可使用：试用期 14 天，含 2 小时直播时长、3 万合成字数、50 算力（正好克隆一个音色）、100 点数和 1 个试用直播位。试用规则以开通时说明为准。'
  },
  {
    q: '免费试用怎么开通？',
    a: '加链客云光哥微信，备注「免费试用」，光哥会帮你开通试用账号并说明使用方式。先试用、再决定，不要求先购买。'
  },
  {
    q: '免费试用结束后怎么收费？',
    a: '正式使用时，月租 150 元/月，直播按 3 元/分钟收费，两项相加。具体开通、续费和计费规则以开通时说明为准。'
  },
  {
    q: 'iPhone 能不能用？',
    a: 'iOS 暂无安装包，可用浏览器打开网页版 https://live.bfjzs.com/h5 使用；安卓手机下载 APP 体验最完整。'
  },
  {
    q: '安装时提示未知应用或被拦截怎么办？',
    a: '安卓从浏览器下载 APK 时，系统可能提示未知来源应用，这是正常的安全提醒。确认下载来自本页或官方下载页后，按系统提示允许本次安装即可；微信内打开时请点右上角用浏览器打开再下载。'
  },
  {
    q: '话术改写是云端大模型改的吗？',
    a: '配置了大模型时可走云端改写；未配置时走本地规则改写（加过渡、换说法、调整顺序），页面和产品说明会按实际方式表述，不把本地规则冒充云端语义改写。'
  },
  {
    q: '声音克隆怎么开通？',
    a: '联系光哥开通试用后，按指引录制 10–15 秒并提交生成克隆音色；生成结果以开通时确认和实际试听为准。'
  },
  {
    q: 'APP 会要哪些权限？',
    a: '安装和首次打开时，安卓系统会按功能提示授权；例如录制声音克隆素材需要麦克风。只在你使用对应功能时允许即可，也可以在手机系统设置里随时撤销。下载前可先看本站隐私政策。'
  },
  {
    q: '弹幕互动支持哪些平台？',
    a: '抖音填直播链接、B站贴直播链接、快手使用电脑伴侣模式。采集到的弹幕可按关键词规则辅助回复；各平台实际能力以平台规则、产品说明和实测为准，不承诺所有平台都自动接通。'
  }
];

function renderDownloadPage(settings, version) {
  const v = version || {};
  const apkUrl = escapeHtml(v.apkUrl || 'https://live.bfjzs.com/download');
  const officialUrl = escapeHtml(v.officialUrl || 'https://live.bfjzs.com/download');
  const versionText = v.ok && v.versionName
    ? `当前版本 v${escapeHtml(v.versionName)}${v.versionCode ? `（${v.versionCode}）` : ''} · 安卓安装包`
    : '安卓安装包 · 点击下载最新版';
  const apkSizeText = escapeHtml(String(v.apkSizeText || settings.apkSizeText || '').trim());
  const apkUpdatedAt = escapeHtml(String(v.apkUpdatedAt || settings.apkUpdatedAt || '').trim());
  const apkMinAndroid = escapeHtml(String(v.apkMinAndroid || settings.apkMinAndroid || '').trim());
  const packageInfo = [
    apkSizeText ? `安装包大小 ${apkSizeText}` : '',
    apkUpdatedAt ? `更新日期 ${apkUpdatedAt}` : '',
    apkMinAndroid ? `系统要求 ${apkMinAndroid} 及以上` : ''
  ].filter(Boolean);
  const packageInfoHtml = packageInfo.length ? `<p class="version-line">${packageInfo.join(' · ')}</p>` : '';
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName || BRAND.founder);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');
  const cloudShot = escapeHtml(settings.cloudLiveShotUrl || '/public/shots/live-control.svg');
  const founderPhoto = escapeHtml(settings.founderPhotoUrl || '/public/founder.svg');
  const canonical = `${baseUrl(settings)}/download`;

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: '智讯云播',
        alternateName: '智讯云播 AI助播系统',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Android, Web',
        url: canonical,
        downloadUrl: v.apkUrl || officialUrl,
        ...(v.ok && v.versionName ? { softwareVersion: v.versionName } : {}),
        publisher: { '@type': 'Organization', name: BRAND.company, url: baseUrl(settings) },
        author: { '@type': 'Person', name: BRAND.founder },
        description: '智讯云播是 AI 直播助播系统：话术按排期播报、录制 10–15 秒申请克隆音色、弹幕按规则辅助回复与话术改写。下载免费，联系链客云光哥开通 14 天免费试用。'
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      }
    ]
  });

  const shotsHtml = SHOTS.map(s => `
          <figure class="shot-card">
            <div class="shot-phone shot-crop-${s.crop}"><img src="${s.src}" alt="${s.alt}" width="390" height="780" loading="lazy" /></div>
            <figcaption><strong>${s.label}</strong>
              <ul class="shot-points">${s.points.map(pt => `<li>${pt}</li>`).join('')}</ul>
            </figcaption>
          </figure>`).join('');

  const faqsHtml = FAQS.map(f => `
          <details class="faq-item"><summary>${escapeHtml(f.q)}</summary><p>${escapeHtml(f.a)}</p></details>`).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  ${baiduSiteVerificationMeta(settings)}
  <title>智讯云播下载 — 安卓 APP · 联系光哥免费试用 | ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="下载智讯云播安卓 APP：话术按排期播报、录制 10–15 秒申请克隆音色、弹幕辅助回复、话术改写。联系链客云光哥开通 14 天免费试用（2 小时直播、3 万字、50 算力）。iPhone 可用网页版。" />
  <meta name="keywords" content="智讯云播下载,智讯云播APP,AI助播,声音克隆,${KEYWORDS}" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="智讯云播下载 — 联系光哥免费试用" />
  <meta property="og:description" content="安卓 APP 直链最新版，联系链客云光哥开通 14 天免费试用。" />
  <meta property="og:url" content="${canonical}" />
  ${ogImageMeta(settings)}
  <script type="application/ld+json">${jsonLd}</script>
  <style>${BASE_CSS}
    .nav-links { display:flex; align-items:center; gap:20px; font-size:15px; color:var(--muted); }
    .nav-links a { display:inline-flex; align-items:center; min-height:44px; padding:0 2px; }
    .nav-links a:hover, .nav-links a[aria-current="page"] { color:var(--text); }
    .menu-btn { display:none; width:44px; height:44px; border:1px solid var(--border); border-radius:var(--radius-md);
      background:transparent; color:var(--text); cursor:pointer; align-items:center; justify-content:center; }
    .menu-btn svg { width:22px; height:22px; }
    .mobile-nav { display:none; flex-direction:column; padding:8px 20px 16px; border-top:1px solid var(--border); }
    .mobile-nav a { padding:12px 4px; min-height:44px; display:flex; align-items:center; color:var(--text-2); }
    .mobile-nav.open { display:flex; }
    @media (max-width:900px){ .nav-links{display:none;} .menu-btn{display:inline-flex;} }
    section { padding: clamp(48px, 8vw, 88px) 0; }
    .eyebrow { display:inline-block; padding:5px 12px; border-radius:var(--radius-pill); font-size:13px; font-weight:700;
      color:var(--eyebrow); background:rgba(37,99,235,0.08); margin-bottom:16px; }
    h1 { font-size:clamp(36px,6vw,58px); line-height:1.15; letter-spacing:-0.02em; font-weight:800; }
    .grad { background:var(--grad-accent); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; }
    .hero-lead { color:var(--muted); font-size:17px; margin:18px 0 26px; max-width:34em; }
    .hero-grid { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,0.95fr); gap:40px; align-items:center; }
    @media (max-width:900px){ .hero-grid{grid-template-columns:minmax(0,1fr);} }
    .logo-row { display:flex; align-items:center; gap:14px; margin-bottom:20px; }
    .logo-mark { width:56px; height:56px; border-radius:16px; flex:none; display:flex; align-items:center; justify-content:center;
      background:var(--grad-primary); box-shadow:var(--shadow-primary); }
    .logo-mark svg { width:32px; height:32px; }
    .logo-name { font-size:24px; font-weight:800; letter-spacing:.5px; }
    .logo-sub { color:var(--muted); font-size:14px; }
    .cta-row { display:flex; flex-wrap:wrap; gap:12px; align-items:center; }
    .btn-lg { min-height:54px; padding:14px 28px; font-size:17px; border-radius:14px; }
    .version-line { color:var(--muted); font-size:14px; margin-top:14px; }
    .hero-stage { position:relative; display:flex; justify-content:center; padding:20px 0 6px; }
    .phone-frame { position:relative; width:min(300px,78vw); border-radius:42px; padding:11px;
      background:#FFFFFF; border:1px solid #DCE7F5;
      box-shadow:0 24px 48px rgba(20,35,59,.14); }
    .phone-frame::before { content:''; position:absolute; top:11px; left:50%; transform:translateX(-50%);
      width:96px; height:22px; border-radius:0 0 14px 14px; background:#E2E8F0; z-index:2; }
    .phone-frame img { display:block; width:100%; height:auto; aspect-ratio:390/780; object-fit:cover; object-position:top; border-radius:32px; background:#f3f7f5; }
    .sec-kicker { color:var(--eyebrow); font-size:13px; font-weight:800; letter-spacing:.14em; margin-bottom:10px; }
    .sec-title { font-size:clamp(28px,4vw,40px); line-height:1.25; letter-spacing:-0.01em; font-weight:750; margin-bottom:12px; }
    .sec-desc { color:var(--muted); max-width:44em; }
    .grid-4 { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:var(--sp-4); margin-top:32px; }
    @media (max-width:900px){ .grid-4{grid-template-columns:repeat(2,minmax(0,1fr));} }
    @media (max-width:560px){ .grid-4{grid-template-columns:minmax(0,1fr);} }
    .card h3 { font-size:19px; margin:10px 0 8px; }
    .card p { color:var(--muted); font-size:15.5px; }
    .shots-scroll { display:flex; gap:20px; overflow-x:auto; padding:28px 4px 14px; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch; }
    .shot-card { flex:0 0 auto; width:min(230px,68vw); scroll-snap-align:center; text-align:center; }
    .shot-phone { border-radius:34px; padding:9px; background:#FFFFFF;
      border:1px solid #DCE7F5; box-shadow:0 16px 36px rgba(20,35,59,.12); }
    .shot-phone img { display:block; width:100%; height:auto; aspect-ratio:390/780; object-fit:cover; object-position:top; border-radius:26px; background:#f3f7f5; }
    .shot-card figcaption { color:var(--muted); font-size:14px; margin-top:12px; }
    .dl-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:var(--sp-4); margin-top:32px; }
    @media (max-width:900px){ .dl-grid{grid-template-columns:minmax(0,1fr);} }
    .dl-card { text-align:center; }
    .dl-card .btn { margin-top:16px; }
    .steps { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:var(--sp-4); margin-top:32px; }
    @media (max-width:900px){ .steps{grid-template-columns:minmax(0,1fr);} }
    .step-num { font-size:14px; font-weight:700; color:var(--cyan); }
    .trial-grid { display:grid; grid-template-columns:minmax(0,1.1fr) minmax(0,0.9fr); gap:36px; align-items:center; }
    @media (max-width:900px){ .trial-grid{grid-template-columns:minmax(0,1fr);} }
    .founder-row { display:flex; gap:20px; align-items:center; margin-bottom:20px; }
    .founder-photo { width:112px; height:140px; flex:none; border-radius:18px; overflow:hidden; border:1px solid var(--border); }
    .founder-photo img { width:100%; height:100%; object-fit:cover; object-position:top; }
    .trial-points { list-style:none; margin:18px 0 24px; }
    .trial-points li { padding:7px 0 7px 28px; position:relative; color:var(--text-2); }
    .trial-points li::before { content:'✓'; position:absolute; left:0; color:var(--emerald); font-weight:800; }
    .qr-card-white { background:#fff; color:#0f172a; border-radius:var(--radius-lg); padding:22px; text-align:center; max-width:320px; margin:0 auto; width:100%; }
    .qr-card-white img { width:100%; height:auto; max-width:230px; object-fit:contain; border-radius:10px; display:block; margin:0 auto 10px; }
    .qr-wx-id { font-weight:700; font-size:16px; }
    .qr-contact-row { font-size:13.5px; color:#475569; margin-top:4px; line-height:1.5; }
    .qr-contact-row a { color:#14233B; font-weight:700; text-decoration:underline; text-underline-offset:2px; }
    .qr-contact-sep { margin:0 4px; opacity:.7; }
    .qr-wx-sub { color:#475569; font-size:13.5px; margin-top:4px; }
    .faq-list { display:grid; gap:12px; margin-top:28px; }
    .faq-item { border:1px solid var(--border); border-radius:var(--radius-lg); background:var(--panel); padding:18px 22px; }
    .faq-item summary { cursor:pointer; font-weight:700; font-size:16.5px; min-height:44px; display:flex; align-items:center; }
    .faq-item summary:focus-visible { outline:2px solid var(--cyan); outline-offset:3px; }
    .faq-item p { color:var(--muted); font-size:16px; margin-top:10px; }
    .text-link { color:var(--cyan); font-weight:600; }
    /* 下载页版式对齐：全浅色统一容器、标题层级、白色卡片与间距 */
    body{background:#F8FAFC;color:#14233B}
    .container{width:min(100% - 40px,1160px)}
    section{padding:clamp(44px,6vw,76px) 0}
    .sec-title{color:#14233B;line-height:1.25}
    .sec-desc,.hero-lead,.version-line{color:#475569}
    .dl-card{background:#FFFFFF;color:#14233B;border:1px solid #E2E8F0;border-radius:var(--radius);box-shadow:0 8px 24px rgba(20,35,59,.05)}
    .qr-card-white{box-shadow:0 8px 24px rgba(20,35,59,.10);border:1px solid #E2E8F0}
    .qr-wx-id{color:#14233B}.qr-wx-sub{color:#475569}
    @media(max-width:600px){.container{width:min(100% - 32px,1160px)}section{padding:40px 0}}

    /* PR C：截图取景与标注 / CTA 层级 / 三端卡密度 / 二维码统一（仅下载页局部） */
    .trial-path { background:#EAF2FF; border:1px solid #D8E6FF; border-radius:12px; padding:12px 16px;
      color:#33507E; font-size:15px; line-height:1.7; margin:0 0 18px; max-width:34em; }
    .trial-path strong { color:#17345F; }
    .hero-lead { text-wrap:pretty; }
    .phone-frame img { aspect-ratio:390/660; }
    .shots-scroll { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); overflow:visible; padding:28px 0 6px; }
    .shot-card { width:auto; text-align:left; }
    .shot-phone { overflow:hidden; }
    .shot-phone img { aspect-ratio:390/660; height:auto; }
    .shot-crop-top img { object-position:50% 0; }
    .shot-crop-bottom img { object-position:50% 100%; transform:scale(1.15); transform-origin:50% 100%; }
    .shot-crop-sheet img { object-position:50% 100%; transform:scale(1.85); transform-origin:50% 100%; }
    .shot-card figcaption { margin-top:14px; }
    .shot-card figcaption strong { display:block; color:#17345F; font-size:16.5px; margin-bottom:6px; }
    .shot-points { list-style:none; }
    .shot-points li { position:relative; padding:3px 0 3px 18px; color:#52637B; font-size:14px; line-height:1.65; }
    .shot-points li::before { content:'✓'; position:absolute; left:0; color:#2563EB; font-weight:800; }
    @media (max-width:900px){
      .shots-scroll { display:flex; overflow-x:auto; padding:24px 4px 14px; }
      .shot-card { flex:0 0 auto; width:min(250px,72vw); }
    }
    .dl-card { display:flex; flex-direction:column; text-align:left; padding:24px; }
    .dl-card h3 { margin:12px 0 6px; }
    .dl-points { list-style:none; margin:10px 0 20px; }
    .dl-points li { position:relative; padding:4px 0 4px 20px; color:#52637B; font-size:14.5px; line-height:1.65; }
    .dl-points li::before { content:'✓'; position:absolute; left:0; color:#2563EB; font-weight:800; }
    .dl-card .btn { margin-top:auto; align-self:stretch; }
    .qr-strip { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:var(--sp-4); margin-top:20px; }
    .qr-strip-item { display:flex; gap:18px; align-items:center; background:#FFFFFF; border:1px solid #E2E8F0;
      border-radius:18px; box-shadow:0 8px 24px rgba(20,35,59,.05); padding:20px 22px; }
    .qr-frame { flex:0 0 auto; width:132px; height:132px; background:#fff; border:1px solid #E2E8F0;
      border-radius:14px; padding:8px; display:grid; place-items:center; }
    .qr-frame img { width:100%; height:100%; object-fit:contain; }
    .qr-strip-item strong { display:block; color:#17345F; font-size:16.5px; margin-bottom:4px; }
    .qr-strip-item p { color:#64748B; font-size:14.5px; line-height:1.7; }
    @media (max-width:900px){ .qr-strip { grid-template-columns:minmax(0,1fr); } }
    .qr-card-white { border-radius:18px; padding:20px; }
    .founder-photo img { object-position:26% 10%; transform:scale(1.3); transform-origin:28% 16%; }
    .faq-list { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; }
    .faq-item { padding:6px 20px; }
    .faq-item p { padding-bottom:12px; }
    @media (max-width:900px){ .faq-list { grid-template-columns:minmax(0,1fr); } }
    @media (max-width:640px){
      main > section:first-child { padding-top:32px; padding-bottom:36px; }
      .hero-grid { gap:0; }
      .hero-stage { display:none; }
      .logo-row { margin-bottom:14px; }
      .version-line--repeat,
      .version-line--domain { display:none; }
      .shots-scroll { scrollbar-color:#B8CCEB transparent; scrollbar-width:thin; }
    }
    @media (max-width:360px){
      main > section:first-child { padding-top:24px; padding-bottom:24px; }
      .eyebrow,
      .version-line--meta { display:none; }
      .logo-row { margin-bottom:10px; }
      .hero-lead { margin:14px 0 16px; line-height:1.65; }
      .trial-path { padding:10px 12px; margin-bottom:12px; }
    }
  </style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  ${renderSiteHeader(settings, { current: 'download', actionHtml: '<a class="btn btn-primary" data-track="trial_click" data-track-label="下载页顶栏添加老师微信" href="#trial">添加老师微信</a>' })}

  <main id="main-content" tabindex="-1">
    <section>
      <div class="container hero-grid">
        <div>
          <div class="logo-row">
            <span class="logo-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.5 1.5A4 4 0 0 0 6.5 19Z"/><path d="M12 12v7"/><path d="m9 16 3 3 3-3"/></svg></span>
            <span><span class="logo-name">智讯云播</span><br /><span class="logo-sub">AI 直播助播系统 · 链客云配套工具</span></span>
          </div>
          <div class="eyebrow">安卓 APP 免费下载 · 联系光哥开通免费试用</div>
          <h1>一个人，也能<span class="grad">稳稳开播</span></h1>
          <p class="hero-lead">话术按排期播报、录 10–15 秒申请克隆自己的音色、弹幕按规则辅助回复、话术逐段改写。下载免费，试用由链客云光哥帮你开通，试明白了再决定。</p>
          <p class="trial-path"><strong>开通路径：</strong>加光哥微信备注「免费试用」→ 光哥开通 14 天试用账号 → 下载登录即可开播</p>
          <div class="cta-row">
            <a class="btn btn-primary btn-lg" data-track="trial_click" data-track-label="下载页首屏添加老师微信" href="#trial">添加老师微信</a>
            <a class="btn btn-ghost btn-lg" data-track="download_click" data-track-label="下载安卓版" href="${apkUrl}">先下载安卓版</a>
          </div>
          <p class="version-line version-line--repeat">添加老师微信，备注「免费试用」，由链客云光哥帮你开通试用。</p>
          <p class="version-line version-line--meta">${versionText} · <a class="text-link" href="${officialUrl}" target="_blank" rel="noopener">官方下载页</a> · iPhone 请用<a class="text-link" href="https://live.bfjzs.com/h5" target="_blank" rel="noopener">网页版</a></p>
          ${packageInfoHtml}
          <p class="version-line version-line--domain">安卓包由官方下载域名 <strong>live.bfjzs.com</strong> 提供，下载前请核对浏览器地址。权限与数据处理见<a class="text-link" href="/privacy">隐私政策</a>。</p>
        </div>
        <div class="hero-stage">
          <div class="phone-frame">
            <img src="${cloudShot}" alt="智讯云播新版直播中控界面" width="390" height="780" fetchpriority="high" />
          </div>
        </div>
      </div>
    </section>

    <section>
      <div class="container">
        <div class="sec-kicker">核心功能</div>
        <h2 class="sec-title">把直播里最耗人的四件事，交给系统</h2>
        <div class="grid-4">
          <article class="card"><div class="tag-pill">话术播报</div><h3>按排期播</h3><p>提前排好话术顺序，系统按节奏播报和切品，减少全程重复讲解；关键互动仍建议真人参与。</p></article>
          <article class="card"><div class="tag-pill">声音克隆</div><h3>用自己的声音</h3><p>按指引录 10–15 秒，可提交生成克隆音色；开通试用时确认生成结果，试用算力正好够克隆一个音色。</p></article>
          <article class="card"><div class="tag-pill">弹幕互动</div><h3>问题有人接</h3><p>抖音填直播链接、B站贴直播链接、快手用电脑伴侣；采集到的弹幕按关键词规则辅助回复，实际能力以平台规则和实测为准，敏感问题转人工确认。</p></article>
          <article class="card"><div class="tag-pill">话术改写</div><h3>一段话变多版</h3><p>逐段改写、加变量，让同一套话术轮播不重样。未配置大模型时走本地规则改写，不冒充云端语义改写。</p></article>
        </div>
      </div>
    </section>

    <section>
      <div class="container">
        <div class="sec-kicker">界面一览</div>
        <h2 class="sec-title">新版浅色中控，手机上就能操作</h2>
        <p class="sec-desc">新版真实界面截图。每张图下方用大字标出关键功能，不用放大看小字。</p>
        <div class="shots-scroll">${shotsHtml}
        </div>
      </div>
    </section>

    <section id="get">
      <div class="container">
        <div class="sec-kicker">下载与入口</div>
        <h2 class="sec-title">选你的设备，直接开始</h2>
        <div class="dl-grid">
          <article class="card dl-card">
            <div class="tag-pill">安卓手机</div>
            <h3>下载 APP</h3>
            <p>${versionText}${packageInfo.length ? ` · ${packageInfo.join(' · ')}` : ''}</p>
            <ul class="dl-points"><li>直链最新版安装包</li><li>微信内打开请先用浏览器打开本页</li><li>官方域名 live.bfjzs.com · <a class="text-link" href="/privacy">隐私政策</a></li></ul>
            <a class="btn btn-primary btn-lg" data-track="download_click" data-track-label="下载安卓版" href="${apkUrl}">下载安卓版</a>
          </article>
          <article class="card dl-card">
            <div class="tag-pill">iPhone</div>
            <h3>用网页版</h3>
            <p>iOS 暂无安装包，浏览器打开即可使用。</p>
            <ul class="dl-points"><li>无需安装，Safari 或任意浏览器</li><li>功能与 APP 一致</li><li>建议添加到主屏幕，方便下次打开</li></ul>
            <a class="btn btn-lg" data-track="download_click" data-track-label="打开网页版" href="https://live.bfjzs.com/h5" target="_blank" rel="noopener">打开网页版</a>
          </article>
          <article class="card dl-card">
            <div class="tag-pill">电脑</div>
            <h3>PC 管理端</h3>
            <p>在电脑上集中准备，开播时手机操作。</p>
            <ul class="dl-points"><li>管理话术、音色与直播位</li><li>适合开播前集中排话术</li><li>备用入口：<a class="text-link" href="${officialUrl}" target="_blank" rel="noopener">官方下载页</a></li></ul>
            <a class="btn btn-lg" data-track="download_click" data-track-label="打开PC管理端" href="https://live.bfjzs.com/" target="_blank" rel="noopener">打开 PC 管理端</a>
          </article>
        </div>
        <div class="qr-strip">
          <div class="qr-strip-item"><div class="qr-frame"><img src="/public/download-qr.svg" alt="扫码打开智讯云播官方下载页" width="168" height="168" loading="lazy" /></div>
            <div><strong>手机扫码下载</strong><p>电脑上看本页时，扫码打开官方下载页，在手机上装 APP。</p></div></div>
          <div class="qr-strip-item"><div class="qr-frame"><img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" /></div>
            <div><strong>扫码加光哥微信</strong>${memberContactHtml(settings)}<p>备注「免费试用」，光哥帮你开通 14 天试用账号。</p></div></div>
        </div>
        <div class="steps">
          <article class="card"><div class="step-num">第 1 步</div><h3>下载安装</h3><p>点「下载安卓版」安装 APP；提示未知应用时，确认来源后允许本次安装。</p></article>
          <article class="card"><div class="step-num">第 2 步</div><h3>联系光哥开通试用</h3><p>加微信备注「免费试用」，光哥帮你开通 14 天试用账号，并说明试用额度。</p></article>
          <article class="card"><div class="step-num">第 3 步</div><h3>克隆声音开播</h3><p>按指引录 10–15 秒申请克隆音色，排好话术，再按所用平台方式准备直播。</p></article>
        </div>
      </div>
    </section>

    <section id="trial">
      <div class="container trial-grid">
        <div>
          <div class="founder-row">
            <div class="founder-photo"><img src="${founderPhoto}" alt="链客云光哥" width="640" height="800" loading="lazy" /></div>
            <div>
              <div class="sec-kicker">联系光哥</div>
              <h2 class="sec-title" style="margin-bottom:6px;">免费试用，找链客云光哥开通</h2>
              <p class="muted">不绕弯子：加微信备注「免费试用」，光哥亲自帮你开通和上手。</p>
            </div>
          </div>
          <ul class="trial-points">
            <li>试用期 14 天，含 1 个试用直播位</li>
            <li>2 小时直播时长 + 3 万合成字数</li>
            <li>50 算力，正好克隆一个自己的音色</li>
            <li>100 点数，常用功能先试个遍</li>
            <li>正式使用：月租 150 元/月 + 直播 3 元/分钟</li>
            <li>先试用再决定，不要求先购买</li>
          </ul>
          <div class="cta-row">
            <button class="btn btn-primary btn-lg" type="button" onclick="copyWechat()">添加老师微信（复制微信号：${wx}）</button>
            <a class="btn btn-lg" data-track="download_click" data-track-label="先下载安卓版" href="${apkUrl}">先下载安卓版</a>
          </div>
        </div>
        <div class="qr-card-white">
          <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
          <div class="qr-wx-id">${wxName}</div>
          ${memberContactHtml(settings)}
          <div class="qr-wx-sub">扫码添加，备注「免费试用」</div>
        </div>
      </div>
    </section>

    <section>
      <div class="container">
        <div class="sec-kicker">下载前先问清楚</div>
        <h2 class="sec-title">常见问题</h2>
        <div class="faq-list">${faqsHtml}
        </div>
      </div>
    </section>
  </main>

  ${renderSiteFooter(settings, { current: 'download' })}

  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    lkyPageview('智讯云播下载页');
    const WECHAT_ID = ${JSON.stringify(settings.wechatId)};
    async function copyWechat() {
      lkyTrack('trial_click', '复制微信号开通试用');
      lkyTrack('copy_wechat', '下载页复制微信');
      try { await navigator.clipboard.writeText(WECHAT_ID); alert('微信号已复制：' + WECHAT_ID + '，添加时备注「免费试用」'); }
      catch { prompt('复制微信号，添加时备注「免费试用」', WECHAT_ID); }
    }
  </script>
</body>
</html>`;
}

module.exports = { renderDownloadPage, FAQS };
