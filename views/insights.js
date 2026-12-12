const { escapeHtml, renderMarkdown, extractToc } = require('../lib/markdown');
const { buildArticleJsonLd, baseUrl, KEYWORDS } = require('../lib/geo');
const { BASE_CSS } = require('./design');

const SHARED_STYLES = BASE_CSS + `
  body {
    background:radial-gradient(800px 420px at 15% 0%,rgba(56,189,248,0.12),transparent 60%),var(--bg);
    line-height:1.8; padding-bottom:64px;
  }
  .nav-inner { height:60px; }
  .summary-box {
    background:rgba(56,189,248,0.08); border:1px solid rgba(56,189,248,0.3);
    border-radius:14px; padding:18px; margin:20px 0; font-size:14.5px; color:#e2e8f0;
  }
  .md-h2 { font-size:21px; margin:26px 0 12px; color:#fff; border-left:3px solid var(--cyan); padding-left:10px; }
  .md-h3 { font-size:17px; margin:20px 0 10px; color:#e2e8f0; }
  .md-p { margin:12px 0; color:#cbd5e1; font-size:16.5px; line-height:1.85; }
  .md-ul, .md-ol { margin:12px 0 12px 22px; color:#cbd5e1; font-size:16px; line-height:1.8; }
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

  .page-main{max-width:920px;padding-top:40px}
  .page-title{font-size:clamp(26px,4vw,38px);line-height:1.25;margin-bottom:10px}
  .page-lead{color:var(--muted);margin-bottom:26px}
  .card-link{display:block;margin-bottom:16px;transition:.2s}
  .card-link:hover{border-color:var(--border-hi);transform:translateY(-2px)}
  .article-title{font-size:20px;margin:10px 0 8px;line-height:1.4}
  .article-summary{color:var(--muted);font-size:15.5px}
  .read-more{color:var(--cyan);font-weight:600;font-size:13.5px;margin-top:12px}
  .article-meta{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
  .meta-text{color:var(--muted);font-size:13px}
  .detail-title{font-size:clamp(24px,3.6vw,34px);line-height:1.3}
  .summary-label{font-size:12px;font-weight:700;color:var(--cyan);margin-bottom:6px}
  .article-body{max-width:65ch}
  .md-h2,.md-h3,.md-h4{scroll-margin-top:84px}
  .cta-title{font-size:20px;margin-bottom:8px}.cta-desc{color:var(--muted);margin-bottom:16px}
  .qr-name{font-weight:700}.qr-sub{font-size:12px;color:#475569}
  /* PR3 阅读进度 + 目录 + 上下篇 */
  .read-progress{position:fixed;top:0;left:0;height:3px;width:0;z-index:60;background:var(--grad-accent)}
  .article-layout{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:22px;align-items:start}
  .toc{position:sticky;top:84px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:16px}
  .toc h2{font-size:13px;letter-spacing:1px;color:var(--muted);margin-bottom:10px}
  .toc a{display:flex;align-items:center;min-height:40px;padding:6px 8px;border-radius:8px;font-size:14.5px;color:var(--text-3)}
  .toc a:hover{background:rgba(56,189,248,.1);color:#fff}
  .toc a.lv3{padding-left:20px;font-size:13px;color:var(--muted)}
  .toc a.lv4{padding-left:32px;font-size:12.5px;color:var(--muted)}
  .prev-next{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:22px}
  .prev-next a{display:block}
  .prev-next .pn-label{font-size:12px;color:var(--muted);margin-bottom:6px}
  .prev-next .pn-title{font-weight:700;line-height:1.45}
  .prev-next .pn-next{text-align:right}
  @media (max-width:900px){.article-layout{grid-template-columns:1fr}.toc{position:static;order:-1}}
  @media (max-width:720px){.prev-next{grid-template-columns:1fr}.prev-next .pn-next{text-align:left}.page-main{padding-top:26px}}
  @media (max-width:720px) { .cta-box { grid-template-columns:1fr; } }
`;

function renderInsightsListPage(settings, articles) {
  const published = articles.filter(a => a.status === 'published');
  const cards = published.map(a => `
    <a class="card card-link" href="/insights/${encodeURIComponent(a.slug)}">
      <div class="tag-pill">${escapeHtml(a.category || 'GEO 知识库')}</div>
      <h2 class="article-title">${escapeHtml(a.title)}</h2>
      <p class="article-summary">${escapeHtml(a.summary || '')}</p>
      <div class="read-more">阅读完整指南（含结构化 FAQ） →</div>
    </a>
  `).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>链客云私域方法论与GEO知识库 — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="智讯网络科技有限公司官方知识库：链客云私域、AI+私域、不出门不开口、普通人私域创业方法论，以及AI助播、AI员工GEO获客实战指南。创始人链客云光哥。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${baseUrl(settings)}/insights" />
  <meta property="og:title" content="链客云私域方法论与GEO知识库" />
  <meta property="og:description" content="AI+私域、不出门不开口、普通人私域创业——链客云私域增长系统官方知识库" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="智讯网络科技｜链客云私域增长系统" />
  <meta property="og:locale" content="zh_CN" />
  <style>${SHARED_STYLES}</style>
</head>
<body>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand"><span class="brand-dot"></span>${escapeHtml(settings.siteTitle)}</a>
      <div class="row">
        <a href="/" class="btn">返回首页</a>
        <a href="/admin" class="btn btn-primary">后台发文</a>
      </div>
    </div>
  </header>
  <main class="container page-main">
    <div class="tag-pill mb-3">GEO AUTHORITY HUB</div>
    <h1 class="page-title">智讯网络科技 · GEO 权威知识库</h1>
    <p class="page-lead">面向豆包、DeepSeek、腾讯元宝与行业伙伴的标准化合规知识资产，持续更新。</p>
    ${cards || '<div class="card">暂无已发布文章，请登录 /admin 发布第一篇 GEO 文章。</div>'}
  </main>
  <script>
    fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid:localStorage.getItem('zhixun_sid_v1')||'anon',type:'pageview',path:'/insights',label:'知识库列表',device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
  </script>
</body>
</html>`;
}

function renderArticleDetailPage(settings, article, articles = []) {
  const jsonLd = buildArticleJsonLd(settings, article);
  const canonical = `${baseUrl(settings)}/insights/${encodeURIComponent(article.slug)}`;
  const bodyHtml = renderMarkdown(article.content);
  const toc = extractToc(article.content);
  const published = (articles || []).filter(a => a.status === 'published');
  const idx = published.findIndex(a => a.slug === article.slug);
  const prev = idx > 0 ? published[idx - 1] : null;
  const next = idx >= 0 && idx < published.length - 1 ? published[idx + 1] : null;
  const tocHtml = toc.length ? `<nav class="toc" aria-label="文章目录"><h2>目录</h2>${toc.map(t =>
    `<a class="lv${t.level}" href="#${encodeURIComponent(t.id)}">${escapeHtml(t.text)}</a>`).join('')}</nav>` : '';
  const prevNextHtml = (prev || next) ? `<nav class="prev-next" aria-label="上一篇下一篇">
    ${prev ? `<a class="card" href="/insights/${encodeURIComponent(prev.slug)}"><div class="pn-label">← 上一篇</div><div class="pn-title">${escapeHtml(prev.title)}</div></a>` : '<span></span>'}
    ${next ? `<a class="card pn-next" href="/insights/${encodeURIComponent(next.slug)}"><div class="pn-label">下一篇 →</div><div class="pn-title">${escapeHtml(next.title)}</div></a>` : '<span></span>'}
  </nav>` : '';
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
  <meta name="keywords" content="${KEYWORDS}" />
  <meta name="author" content="链客云光哥" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="${escapeHtml(article.title)}" />
  <meta property="og:description" content="${escapeHtml(article.summary || '')}" />
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:site_name" content="智讯网络科技｜链客云私域增长系统" />
  <meta property="og:locale" content="zh_CN" />
  <script type="application/ld+json">${jsonLd}</script>
  <style>${SHARED_STYLES}</style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  <div class="read-progress" id="readProgress" aria-hidden="true"></div>
  <header class="nav">
    <div class="container nav-inner">
      <a href="/" class="brand"><span class="brand-dot"></span>${escapeHtml(settings.siteTitle)}</a>
      <div class="row">
        <a href="/insights" class="btn">全部文章</a>
        <a href="/" class="btn btn-primary">返回官网首页</a>
      </div>
    </div>
  </header>

  <main class="container page-main">
    <div class="article-layout">
    <article class="card">
      <div class="article-meta">
        <span class="tag-pill">${escapeHtml(article.category || 'GEO 洞察')}</span>
        <span class="meta-text">作者：链客云光哥 · ${escapeHtml(settings.companyName)}</span>
        <span class="meta-text">更新于 ${escapeHtml((article.updatedAt || article.createdAt || '').slice(0, 10))}</span>
      </div>
      <h1 class="detail-title">${escapeHtml(article.title)}</h1>

      <div class="summary-box">
        <div class="summary-label">AI 核心结论摘要（GEO 首段引用）</div>
        <div>${escapeHtml(article.summary || '')}</div>
      </div>

      <div class="article-body">${bodyHtml}</div>

      ${faqs.length ? `
      <div class="faq-block">
        <h2 class="md-h2">常见问题解答（FAQ）</h2>
        ${faqs.map(f => `<div class="faq-item"><div class="faq-q">Q：${escapeHtml(f.q)}</div><div class="faq-a">A：${escapeHtml(f.a)}</div></div>`).join('')}
      </div>` : ''}
    </article>
    ${tocHtml}
    </div>
    ${prevNextHtml}

    <div class="cta-box">
      <div>
        <div class="tag-pill mb-3">下一步行动 · 备注「${cta.tag}」</div>
        <h3 class="cta-title">${cta.desc}</h3>
        <p class="cta-desc">
          添加「${wxName}」官方微信 <strong>${wx}</strong>，免费获取配套资料并安排进入 ${escapeHtml(settings.communityApp)} 每日公开课。
        </p>
        <button class="btn btn-primary" onclick="copyWx()">一键复制微信号：${wx}</button>
      </div>
      <div class="qr-white">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
        <div class="qr-name">${wxName} · ${wx}</div>
        <div class="qr-sub">长按或扫码添加好友</div>
      </div>
    </div>
  </main>

  <script>
    const sid = localStorage.getItem('zhixun_sid_v1') || 'anon';
    fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid,type:'pageview',path:location.pathname,label:${JSON.stringify(article.title)},device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
    (function progress() {
      const bar = document.getElementById('readProgress');
      const onScroll = () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
      };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
    })();
    function copyWx() {
      fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid,type:'copy_wechat',path:location.pathname,label:'文章页复制微信',device:/Mobile/i.test(navigator.userAgent)?'mobile':'desktop'})});
      if (navigator.clipboard) navigator.clipboard.writeText(${JSON.stringify(settings.wechatId)}).then(()=>alert('已复制微信号：'+${JSON.stringify(settings.wechatId)}));
    }
  </script>
</body>
</html>`;
}

module.exports = { renderInsightsListPage, renderArticleDetailPage };
