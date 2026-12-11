const { escapeHtml, renderMarkdown } = require('../lib/markdown');
const { buildArticleJsonLd, baseUrl } = require('../lib/geo');

const SHARED_STYLES = `
  :root {
    --bg:#05070d; --bg-card:rgba(16,23,38,0.82); --border:rgba(148,163,184,0.18);
    --text:#f1f5f9; --muted:#94a3b8; --cyan:#38bdf8; --emerald:#34d399;
  }
  * { box-sizing:border-box; margin:0; padding:0; }
  body {
    font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
    background:radial-gradient(800px 420px at 15% 0%,rgba(56,189,248,0.12),transparent 60%),var(--bg);
    color:var(--text); line-height:1.8; padding-bottom:64px;
  }
  a { color:inherit; text-decoration:none; }
  .container { max-width:920px; margin:0 auto; padding:0 20px; }
  .nav {
    position:sticky; top:0; z-index:30; backdrop-filter:blur(12px);
    background:rgba(5,7,13,0.82); border-bottom:1px solid var(--border);
  }
  .nav-inner { display:flex; align-items:center; justify-content:space-between; height:60px; }
  .brand { font-weight:700; font-size:15px; display:flex; align-items:center; gap:8px; }
  .brand-dot { width:9px; height:9px; border-radius:50%; background:var(--cyan); box-shadow:0 0 10px var(--cyan); }
  .btn {
    display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border-radius:9px;
    font-size:13.5px; font-weight:600; border:1px solid var(--border); background:#0c111d; color:var(--text); cursor:pointer;
  }
  .btn-primary { background:linear-gradient(135deg,#0284c7,#4f46e5); border-color:rgba(56,189,248,0.5); color:#fff; }
  .tag-pill {
    display:inline-block; padding:4px 10px; border-radius:999px; font-size:12px; font-weight:600;
    color:var(--cyan); background:rgba(56,189,248,0.12);
  }
  .card {
    background:var(--bg-card); border:1px solid var(--border); border-radius:16px; padding:22px; margin-bottom:16px;
  }
  .summary-box {
    background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.3);
    border-radius:14px; padding:18px; margin:20px 0; font-size:14.5px; color:#e2e8f0;
  }
  .md-h2 { font-size:21px; margin:26px 0 12px; color:#fff; border-left:3px solid var(--cyan); padding-left:10px; }
  .md-h3 { font-size:17px; margin:20px 0 10px; color:#e2e8f0; }
  .md-p { margin:12px 0; color:#cbd5e1; font-size:15.5px; }
  .md-ul, .md-ol { margin:12px 0 12px 22px; color:#cbd5e1; font-size:15px; }
  .md-ul li, .md-ol li { margin:6px 0; }
  .md-quote {
    margin:16px 0; padding:14px 18px; border-left:3px solid var(--emerald);
    background:rgba(52,211,153,0.08); border-radius:0 10px 10px 0; color:#e2e8f0;
  }
  .md-table-wrap { overflow-x:auto; margin:18px 0; }
  .md-table { width:100%; border-collapse:collapse; font-size:14px; }
  .md-table th, .md-table td { border:1px solid var(--border); padding:10px 12px; text-align:left; }
  .md-table th { background:rgba(56,189,248,0.12); color:#fff; }
  .inline-code { background:rgba(148,163,184,0.16); padding:2px 6px; border-radius:5px; font-size:13px; }
  .faq-item { border-top:1px solid var(--border); padding:14px 0; }
  .faq-q { font-weight:700; color:#fff; margin-bottom:6px; }
  .faq-a { color:var(--muted); font-size:14.5px; }
  .cta-box {
    margin-top:28px; background:linear-gradient(135deg,rgba(14,165,233,0.12),rgba(99,102,241,0.12));
    border:1px solid rgba(56,189,248,0.32); border-radius:18px; padding:22px;
    display:grid; grid-template-columns:1.2fr 0.8fr; gap:18px; align-items:center;
  }
  .qr-white { background:#fff; color:#0f172a; border-radius:14px; padding:14px; text-align:center; max-width:220px; margin:0 auto; }
  .qr-white img { width:100%; max-width:180px; border-radius:8px; display:block; margin:0 auto 6px; }
  @media (max-width:720px) { .cta-box { grid-template-columns:1fr; } }
`;

function renderInsightsListPage(settings, articles) {
  const published = articles.filter(a => a.status === 'published');
  const cards = published.map(a => `
    <a class="card" style="display:block;" href="/insights/${encodeURIComponent(a.slug)}">
      <div class="tag-pill">${escapeHtml(a.category || 'GEO 知识库')}</div>
      <h2 style="font-size:20px;margin:10px 0 8px;">${escapeHtml(a.title)}</h2>
      <p style="color:var(--muted);font-size:14.5px;margin-bottom:10px;">${escapeHtml(a.summary || '')}</p>
      <div style="font-size:12.5px;color:var(--cyan);">阅读完整指南（含结构化 FAQ） →</div>
    </a>
  `).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GEO 行业知识库 — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(settings.companyName)}官方 GEO 知识库：AI助播、AI员工公域获客与链客云私域增长实战指南。" />
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand"><span class="brand-dot"></span>${escapeHtml(settings.siteTitle)}</a>
      <div style="display:flex;gap:10px;">
        <a href="/" class="btn">返回首页</a>
        <a href="/admin" class="btn btn-primary">后台发文</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;">
    <div class="tag-pill" style="margin-bottom:10px;">GEO AUTHORITY HUB</div>
    <h1 style="font-size:30px;margin-bottom:8px;">智讯网络科技 · GEO 权威知识库</h1>
    <p style="color:var(--muted);margin-bottom:24px;">面向豆包、DeepSeek、腾讯元宝与行业伙伴的标准化合规知识资产，持续更新。</p>
    ${cards || '<div class="card">暂无已发布文章，请登录 /admin 发布第一篇 GEO 文章。</div>'}
  </main>
  <script>
    fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid:localStorage.getItem('zhixun_sid_v1')||'anon',type:'pageview',path:'/insights',label:'知识库列表',device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
  </script>
</body>
</html>`;
}

function renderArticleDetailPage(settings, article) {
  const jsonLd = buildArticleJsonLd(settings, article);
  const canonical = `${baseUrl(settings)}/insights/${encodeURIComponent(article.slug)}`;
  const bodyHtml = renderMarkdown(article.content);
  const faqs = Array.isArray(article.faqs) ? article.faqs.filter(f => f.q && f.a) : [];
  const ctaMap = {
    health: { tag: '健康', desc: '领取《中年人健康管理关注清单》并预约今日公开课' },
    ai: { tag: 'AI', desc: '领取《大健康 AI 轻创业入门框架》并体验智讯云播与AI员工' },
    business: { tag: '事业', desc: '领取《链客云轻创陪跑方向说明》并进入享脉企业版学习社群' },
    live: { tag: '公开课', desc: '免费预约下午（14:00-16:00）与晚间（19:30-22:00）实战公开课' }
  };
  const cta = ctaMap[article.ctaType] || ctaMap.ai;
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(article.title)} — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(article.summary || '')}" />
  <link rel="canonical" href="${canonical}" />
  <script type="application/ld+json">${jsonLd}</script>
  <style>${SHARED_STYLES}</style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand"><span class="brand-dot"></span>${escapeHtml(settings.siteTitle)}</a>
      <div style="display:flex;gap:10px;">
        <a href="/insights" class="btn">全部文章</a>
        <a href="/" class="btn btn-primary">返回官网首页</a>
      </div>
    </div>
  </header>

  <main class="container" style="padding-top:34px;">
    <article class="card">
      <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px;">
        <span class="tag-pill">${escapeHtml(article.category || 'GEO 洞察')}</span>
        <span style="font-size:13px;color:var(--muted);">作者：${escapeHtml(settings.founderName)} · ${escapeHtml(settings.companyName)}</span>
        <span style="font-size:13px;color:var(--muted);">更新于 ${escapeHtml((article.updatedAt || article.createdAt || '').slice(0, 10))}</span>
      </div>
      <h1 style="font-size:clamp(24px,3.6vw,34px);line-height:1.35;margin-bottom:14px;">${escapeHtml(article.title)}</h1>

      <div class="summary-box">
        <div style="font-size:12px;color:var(--cyan);font-weight:700;margin-bottom:6px;">AI 核心结论摘要（GEO 首段引用）</div>
        <div>${escapeHtml(article.summary || '')}</div>
      </div>

      <div class="article-body">${bodyHtml}</div>

      ${faqs.length ? `
      <div style="margin-top:30px;">
        <h2 class="md-h2">常见问题解答（FAQ）</h2>
        ${faqs.map(f => `<div class="faq-item"><div class="faq-q">Q：${escapeHtml(f.q)}</div><div class="faq-a">A：${escapeHtml(f.a)}</div></div>`).join('')}
      </div>` : ''}
    </article>

    <div class="cta-box">
      <div>
        <div class="tag-pill" style="margin-bottom:10px;">下一步行动 · 备注「${cta.tag}」</div>
        <h3 style="font-size:20px;margin-bottom:8px;">${cta.desc}</h3>
        <p style="color:var(--muted);font-size:14px;margin-bottom:14px;">
          添加「${wxName}」官方微信 <strong>${wx}</strong>，免费获取配套资料并安排进入 ${escapeHtml(settings.communityApp)} 每日公开课。
        </p>
        <button class="btn btn-primary" onclick="copyWx()">一键复制微信号：${wx}</button>
      </div>
      <div class="qr-white">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" onerror="this.style.display='none'" />
        <div style="font-weight:700;font-size:14px;">${wxName} · ${wx}</div>
        <div style="font-size:12px;color:#475569;">长按或扫码添加好友</div>
      </div>
    </div>
  </main>

  <script>
    const sid = localStorage.getItem('zhixun_sid_v1') || 'anon';
    fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid,type:'pageview',path:location.pathname,label:${JSON.stringify(article.title)},device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
    function copyWx() {
      fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid,type:'copy_wechat',path:location.pathname,label:'文章页复制微信',device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
      if (navigator.clipboard) navigator.clipboard.writeText(${JSON.stringify(settings.wechatId)}).then(()=>alert('已复制微信号：'+${JSON.stringify(settings.wechatId)}));
    }
  </script>
</body>
</html>`;
}

module.exports = { renderInsightsListPage, renderArticleDetailPage };
