// 全站统一页眉/页脚：首页、下载、知识库、文章、隐私页共用，避免导航与主体信息各写一份。
const { escapeHtml } = require('../lib/markdown');
const { BASE_CSS } = require('./design');
const { baseUrl, ogImageMeta } = require('../lib/geo');

const NAV_ITEMS = [
  { key: 'method', label: '方法介绍', anchor: '#method' },
  { key: 'learning', label: '免费学习', anchor: '#learning' },
  { key: 'journey', label: '学习流程', anchor: '#journey' },
  { key: 'course', label: '新人课程', href: '/course' },
  { key: 'insights', label: '实操知识库', href: '/insights' },
  { key: 'download', label: '下载', href: '/download' }
];

function clean(value) {
  return String(value || '').trim();
}

// 百度搜索资源平台 HTML 标签验证：后台填了验证码才输出 meta，留空不输出。
// 渲染层再做一次字符集校验 + 转义，双保险防注入（保存时 store 已校验）。
function baiduSiteVerificationMeta(settings) {
  const code = clean(settings && settings.baiduSiteVerification);
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(code)) return '';
  return `<meta name="baidu-site-verification" content="${escapeHtml(code)}" />`;
}

function navHref(item, current) {
  if (item.href) return item.href;
  return current === 'home' ? item.anchor : `/${item.anchor}`;
}

// 品牌标识：纯内联 SVG 图形标记（链环）+ 链客云字标，页眉页脚共用，不引入外部图片。
function renderBrandMark() {
  return '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1.5 1.5"/><path d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.5-1.5"/></svg></span><span class="brand-text"><span class="brand-word">链客云</span><span class="brand-sub">私域增长系统</span></span>';
}

function renderSiteHeader(settings, options = {}) {
  const current = options.current || '';
  const actionHtml = options.actionHtml || '<a class="btn btn-primary" data-track="cta_click" data-track-label="顶栏添加老师微信" href="/#learning">添加老师微信</a>';
  const links = NAV_ITEMS.map(item => {
    const currentAttr = item.key === current ? ' aria-current="page"' : '';
    return `<a href="${navHref(item, current)}"${currentAttr}>${item.label}</a>`;
  }).join('');
  const mobileLinks = [
    ...NAV_ITEMS.map(item => {
      const label = item.key === 'download' ? '下载智讯云播' : item.label;
      const currentAttr = item.key === current ? ' aria-current="page"' : '';
      return `<a href="${navHref(item, current)}"${currentAttr}>${label}</a>`;
    }),
    `<a href="${current === 'home' ? '#faq' : '/#faq'}">常见问题</a>`,
    `<a class="mobile-nav-cta" data-track="cta_click" data-track-label="移动菜单添加老师微信" href="${current === 'home' ? '#learning' : '/#learning'}">添加老师微信</a>`
  ].join('');

  return `<a class="skip-link" href="#main-content">跳转到主要内容</a>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand" aria-label="${escapeHtml(settings.siteTitle)} 首页">${renderBrandMark()}</a>
      <nav class="nav-links" aria-label="主导航">${links}</nav>
      <div class="nav-actions">
        ${actionHtml}
        <button class="menu-btn" id="menuBtn" type="button" aria-label="打开导航菜单" aria-expanded="false" aria-controls="mobileNav" onclick="toggleMenu()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>
        </button>
      </div>
    </div>
    <nav class="mobile-nav" id="mobileNav" aria-label="移动端导航">${mobileLinks}</nav>
  </header>`;
}

const SITE_CHROME_SCRIPT = `<script>
    function toggleMenu() {
      const nav = document.getElementById('mobileNav');
      const btn = document.getElementById('menuBtn');
      if (!nav || !btn) return;
      const open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    document.querySelectorAll('#mobileNav a').forEach(a => a.addEventListener('click', () => {
      const nav = document.getElementById('mobileNav');
      const btn = document.getElementById('menuBtn');
      if (nav) nav.classList.remove('open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }));
  </script>`;

// 全站统一转化统计：随机会话标识 + UTM/ref 来源（非个人标识），关键按钮用 data-track 声明。
const SITE_ANALYTICS_SCRIPT = `<script>
  (function () {
    var SID_KEY = 'zhixun_sid_v1';
    var SOURCE_KEY = 'zhixun_source_v1';
    function storageGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function storageSet(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
    var sid = storageGet(SID_KEY);
    if (!sid) {
      sid = 's_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      storageSet(SID_KEY, sid);
    }
    function cleanSource(value) { return String(value || '').trim().slice(0, 120); }
    var params = new URLSearchParams(location.search);
    var source = {
      source: cleanSource(params.get('utm_source') || params.get('ref') || params.get('from') || params.get('channel')),
      medium: cleanSource(params.get('utm_medium')),
      campaign: cleanSource(params.get('utm_campaign'))
    };
    if (source.source || source.medium || source.campaign) {
      storageSet(SOURCE_KEY, JSON.stringify(source));
    } else {
      try { source = JSON.parse(storageGet(SOURCE_KEY) || '{}') || {}; } catch (e) { source = {}; }
    }
    if (!source.source) {
      var refHost = '';
      try { refHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      source.source = refHost || (navigator.userAgent.includes('MicroMessenger') ? '微信内打开' : '直接访问');
    }
    var isMobile = /Android|iPhone|iPad|Mobile|MicroMessenger/i.test(navigator.userAgent);
    window.lkyTrack = function (type, label) {
      try {
        var payload = JSON.stringify({
          sid: sid,
          type: type,
          path: location.pathname,
          label: label || '',
          ref: source.source || '直接访问',
          source: source.source || '直接访问',
          medium: source.medium || '',
          campaign: source.campaign || '',
          device: isMobile ? 'mobile' : 'desktop'
        });
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
        } else {
          fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true });
        }
      } catch (e) {}
    };
    window.lkyPageview = function (label) { window.lkyTrack('pageview', label || document.title); };
    document.addEventListener('click', function (event) {
      var el = event.target && event.target.closest ? event.target.closest('[data-track]') : null;
      if (!el) return;
      window.lkyTrack(el.getAttribute('data-track'), el.getAttribute('data-track-label') || (el.textContent || '').trim().slice(0, 80));
    });
  })();
</script>`;

// 成员联系电话：仅当访客归属某位填了电话的团队成员时，在二维码旁展示（移动端可点拨）。
// 无归属/成员未填电话时返回空串，主站页面与原来完全一致。
function memberPhoneHtml(settings) {
  const phone = clean(settings && settings.memberPhone);
  if (!phone) return '';
  const href = phone.replace(/[^\d+]/g, '');
  if (!href) return '';
  return `<div class="qr-phone" style="margin-top:6px;font-size:14px;">联系电话：<a href="tel:${escapeHtml(href)}" data-track="phone_click" data-track-label="二维码旁联系电话" style="color:inherit;font-weight:700;text-decoration:underline;">${escapeHtml(phone)}</a></div>`;
}

// 二维码卡第二行：名字单独一行，下面这一行并排显示微信号和电话（电话仅成员填了时显示，手机可点拨）。
// 两项都没有时返回空串；只有微信号时只显示微信号，不再让电话单独掉到下一行。
function memberContactHtml(settings) {
  const phone = clean(settings && settings.memberPhone);
  const href = phone ? phone.replace(/[^\d+]/g, '') : '';
  const wechatId = clean(settings && settings.wechatId);
  const parts = [];
  if (wechatId) parts.push(`微信：${escapeHtml(wechatId)}`);
  if (phone && href) parts.push(`电话：<a href="tel:${escapeHtml(href)}" data-track="phone_click" data-track-label="二维码旁联系电话">${escapeHtml(phone)}</a>`);
  if (!parts.length) return '';
  return `<div class="qr-contact-row">${parts.join('<span class="qr-contact-sep">·</span>')}</div>`;
}

function renderSiteFooter(settings, options = {}) {
  const current = options.current || '';
  const companyAddress = clean(settings.companyAddress);
  const icpNumber = clean(settings.icpNumber);
  const publicSecurityNumber = clean(settings.publicSecurityNumber);
  const contactPhone = clean(settings.contactPhone);
  const contactEmail = clean(settings.contactEmail);
  const phoneHref = contactPhone.replace(/[^\d+]/g, '');
  const emailIsValid = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(contactEmail);
  const beianLink = 'https://beian.miit.gov.cn/';
  // 页脚主体信息始终展示官方微信，不随成员归属变化
  const wechatId = settings.officialWechatId || settings.wechatId;
  const contactItems = [
    wechatId ? `<li>官方微信：${escapeHtml(settings.officialWechatName || settings.wechatName || '链客云光哥')}（${escapeHtml(wechatId)}）</li>` : '',
    contactPhone ? `<li>联系电话：${phoneHref ? `<a href="tel:${escapeHtml(phoneHref)}">${escapeHtml(contactPhone)}</a>` : escapeHtml(contactPhone)}</li>` : '',
    contactEmail ? `<li>联系邮箱：${emailIsValid ? `<a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>` : escapeHtml(contactEmail)}</li>` : '',
    companyAddress ? `<li>地址：${escapeHtml(companyAddress)}</li>` : ''
  ].filter(Boolean).join('');
  const legalItems = [
    `<span>© 2026 ${escapeHtml(settings.companyName)}</span>`,
    icpNumber ? `<a href="${beianLink}" target="_blank" rel="noopener nofollow">${escapeHtml(icpNumber)}</a>` : '',
    publicSecurityNumber ? `<span>${escapeHtml(publicSecurityNumber)}</span>` : ''
  ].filter(Boolean).join('');
  const footerLinks = [
    ['home', '/', '首页'],
    ['course', '/course', '新人课程'],
    ['insights', '/insights', '实操知识库'],
    ['download', '/download', '下载智讯云播'],
    ['privacy', '/privacy', '隐私政策']
  ].map(([key, href, label]) => `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');

  const disclaimer = options.disclaimer || '说明：本站内容用于学习与了解，不代表销量或收入保证，不作医疗疗效或固定收益承诺；产品、课程与工具的具体规则以正式资料、平台规则和开通时说明为准，健康问题请咨询专业医疗人员。';
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-main">
        <div class="footer-about">
          <div class="footer-brand">${renderBrandMark()}</div>
          <p>运营主体：${escapeHtml(settings.companyName)}</p>
        </div>
        <nav class="footer-nav" aria-label="页脚导航">
          <p class="footer-title">网站栏目</p>
          <div class="footer-links">${footerLinks}</div>
        </nav>
        ${contactItems ? `<div class="footer-contact">
          <p class="footer-title">联系我们</p>
          <ul>${contactItems}</ul>
        </div>` : ''}
      </div>
      <div class="footer-bottom">
        <p class="disclaimer">${disclaimer}</p>
        <div class="footer-legal">${legalItems}</div>
      </div>
    </div>
  </footer>`;
}

function renderPrivacyPage(settings) {
  const contactPhone = clean(settings.contactPhone);
  const contactEmail = clean(settings.contactEmail);
  const contactParts = [
    (settings.officialWechatId || settings.wechatId) ? `官方微信 ${escapeHtml(settings.officialWechatName || settings.wechatName || '链客云光哥')}（${escapeHtml(settings.officialWechatId || settings.wechatId)}）` : '',
    contactPhone ? `联系电话 ${escapeHtml(contactPhone)}` : '',
    contactEmail ? `联系邮箱 ${escapeHtml(contactEmail)}` : ''
  ].filter(Boolean);
  const contactText = contactParts.length ? contactParts.join('；') : '本站页脚公布的官方联系方式';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${baiduSiteVerificationMeta(settings)}
  <title>隐私政策 — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(settings.companyName)}隐私政策：说明本站浏览统计、微信联系、安卓包下载与后台登录的实际处理方式。" />
  <link rel="canonical" href="${baseUrl(settings)}/privacy" />
  <meta property="og:title" content="隐私政策 — ${escapeHtml(settings.siteTitle)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${baseUrl(settings)}/privacy" />
  ${ogImageMeta(settings)}
  <style>${BASE_CSS}
    .privacy-main{max-width:860px;padding-top:44px;padding-bottom:56px}
    .privacy-main h1{font-size:clamp(28px,4vw,40px);line-height:1.25;margin-bottom:12px}
    .privacy-main h2{font-size:21px;margin:30px 0 10px;color:var(--text)}
    .privacy-main p,.privacy-main li{color:var(--text-3);font-size:16px;line-height:1.85}
    .privacy-main ul{margin:8px 0 8px 22px}
    .privacy-lead{color:var(--muted);margin-bottom:24px}
    .privacy-card{padding:clamp(20px,4vw,36px)}
    .privacy-card a{color:var(--cyan);font-weight:600}
  </style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  ${renderSiteHeader(settings, { current: 'privacy' })}
  <main id="main-content" tabindex="-1" class="container privacy-main">
    <div class="tag-pill mb-3">隐私政策</div>
    <h1>我们如何处理你的信息</h1>
    <p class="privacy-lead">运营主体：${escapeHtml(settings.companyName)}。生效日期：2026-12-12；最近更新：2026-12-12。本页按本站当前实际功能说明，不把没有发生的数据处理写进来。</p>
    <article class="card privacy-card">
      <h2>1. 浏览统计</h2>
      <p>你浏览首页、知识库和文章时，本站会在你的浏览器里保存一个随机编号，用来把同一次访问中的页面浏览和按钮点击对应起来；它不包含你的姓名、手机号等个人信息。</p>
      <p>我们会记录访问时间、看过哪些页面、点了哪些入口、使用的是手机还是电脑，以及你是从哪个推广链接或渠道进来的。点击添加老师微信（备注免费学习或免费试用）、下载安卓版、打开文章、打开微信二维码和复制微信号等动作也会被记录，目的是了解哪些内容和入口真正有人使用，方便改进页面；我们不通过这些统计收集姓名、手机号。</p>
      <p>你可以在浏览器设置中清除本站保存的数据；清除后，下次访问会重新生成随机编号。</p>

      <h2>2. 你主动联系我们时</h2>
      <p>本站不通过网页表单收集姓名、手机号或身份证信息。页面提供官方微信二维码和微信号，只有你主动扫码、添加或复制后联系我们时，我们才会收到你在微信中发送的信息，并按免费学习、学习群邀请或智讯云播试用的沟通需要处理。</p>

      <h2>3. 安卓包与官方下载域名</h2>
      <p>智讯云播安卓安装包由官方下载域名 <strong>live.bfjzs.com</strong> 提供。点击下载、打开网页版或 PC 管理端后，你将进入该域名；安装 APP 后，APP 内的账号、权限和数据处理以产品内说明及开通时告知为准。下载前请确认浏览器地址属于该官方域名。</p>

      <h2>4. 后台登录</h2>
      <p>普通访客浏览本站不需要登录。只有网站管理员登录后台时，浏览器才会保存登录状态，方便管理员继续操作；退出登录后，该状态会被清除。</p>

      <h2>5. 第三方统计代码</h2>
      <p>本站管理员可以在后台配置第三方统计代码；如已启用，相关服务可能按其自身规则处理浏览信息。未配置时，本站只使用上述自有浏览统计。</p>

      <h2>6. 查询、更正与删除</h2>
      <p>如需查询、更正或删除你主动提供的信息，或对本政策有疑问，请通过${contactText}联系我们。我们会结合你提供的信息核对处理。</p>

      <h2>7. 政策更新</h2>
      <p>本站功能或数据处理方式变化时，我们会更新本页内容，并同步修改页面上方的最近更新日期。下载、试用和产品体验的具体规则，仍以开通或申请时说明为准。</p>
    </article>
  </main>
  ${renderSiteFooter(settings, { current: 'privacy' })}
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
</body>
</html>`;
}

module.exports = { renderSiteHeader, renderSiteFooter, renderPrivacyPage, renderBrandMark, memberPhoneHtml, memberContactHtml, baiduSiteVerificationMeta, SITE_CHROME_SCRIPT, SITE_ANALYTICS_SCRIPT, NAV_ITEMS };
