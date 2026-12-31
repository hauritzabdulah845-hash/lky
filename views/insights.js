const { escapeHtml, renderMarkdown, extractToc } = require('../lib/markdown');
const { buildArticleJsonLd, baseUrl, KEYWORDS, ogImageMeta, shareImageUrl } = require('../lib/geo');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, memberContactHtml, baiduSiteVerificationMeta, SITE_CHROME_SCRIPT, SITE_ANALYTICS_SCRIPT } = require('./chrome');
const { ARTICLE_CATEGORIES, canonicalCategory, newestFirst, getArticleCover, renderArticleCover, ARTICLE_COVER_CSS } = require('../lib/article-meta');

const SHARED_STYLES = BASE_CSS + ARTICLE_COVER_CSS + `
  body {
    background:var(--bg);
    line-height:1.8;
  }
  .nav-inner { min-height:60px; padding-top:8px; padding-bottom:8px; }
  .md-img{border-radius:12px;margin:16px 0}
  @media (max-width:640px){.nav-secondary{display:none}.brand{font-size:14px}}
  .summary-box {
    background:rgba(37,99,235,0.06); border:1px solid rgba(37,99,235,0.22);
    border-radius:14px; padding:18px; margin:20px 0; font-size:14.5px; color:var(--text-2);
  }
  .md-h2 { font-size:21px; margin:26px 0 12px; color:var(--text); border-left:3px solid var(--cyan); padding-left:10px; }
  .md-h3 { font-size:17px; margin:20px 0 10px; color:var(--text-2); }
  .md-p { margin:12px 0; color:var(--text-3); font-size:16.5px; line-height:1.85; }
  .md-ul, .md-ol { margin:12px 0 12px 22px; color:var(--text-3); font-size:16px; line-height:1.8; }
  .md-ul li, .md-ol li { margin:6px 0; }
  .md-quote {
    margin:16px 0; padding:14px 18px; border-left:3px solid var(--cyan);
    background:rgba(37,99,235,0.045); border-radius:0 10px 10px 0; color:var(--text-2);
  }
  .md-table-wrap { overflow-x:auto; margin:18px 0; }
  .md-table { width:100%; border-collapse:collapse; font-size:14px; }
  .md-table th, .md-table td { border:1px solid var(--border); padding:10px 12px; text-align:left; }
  .md-table th { background:rgba(37,99,235,0.07); color:var(--text); }
  .inline-code { background:rgba(148,163,184,0.16); padding:2px 6px; border-radius:5px; font-size:13px; }
  .faq-item { border-top:1px solid var(--border); padding:14px 0; }
  .faq-q { font-weight:700; color:var(--text); margin-bottom:6px; }
  .faq-a { color:var(--muted); font-size:14.5px; }
  .cta-box {
    margin-top:28px; background:linear-gradient(135deg,#EAF2FF,#F8FAFC);
    border:1px solid rgba(37,99,235,0.22); border-radius:var(--radius); padding:22px;
    display:grid; grid-template-columns:minmax(0,1.2fr) minmax(0,0.8fr); gap:18px; align-items:center;
  }
  .qr-white { background:#fff; color:#0f172a; border-radius:14px; padding:14px; text-align:center; max-width:220px; margin:0 auto; }
  .qr-white img { width:100%; height:auto; max-width:180px; object-fit:contain; border-radius:8px; display:block; margin:0 auto 6px; }

  .page-main{max-width:1160px;padding-top:40px}
  .article-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
  .article-grid .card-link{margin-bottom:0;height:100%}
  @media (max-width:980px){.article-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media (max-width:640px){.article-grid{grid-template-columns:minmax(0,1fr)}}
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
  .summary-label{font-size:12.5px;font-weight:800;color:var(--eyebrow);margin-bottom:6px}
  .article-body{max-width:65ch}
  .md-h2,.md-h3,.md-h4{scroll-margin-top:84px}
  .cta-title{font-size:20px;margin-bottom:8px}.cta-desc{color:var(--muted);margin-bottom:16px}
  .qr-name{font-weight:700}.qr-sub{font-size:12px;color:#475569}
  .qr-contact-row{font-size:13.5px;color:#475569;margin-top:4px;line-height:1.5}.qr-contact-row a{color:#14233B;font-weight:700;text-decoration:underline;text-underline-offset:2px}.qr-contact-sep{margin:0 4px;opacity:.7}
  /* PR3 阅读进度 + 目录 + 上下篇 */
  .read-progress{position:fixed;top:0;left:0;height:3px;width:0;z-index:60;background:var(--grad-accent)}
  .article-layout{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:22px;align-items:start}
  .toc{position:sticky;top:84px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius);padding:16px}
  .toc h2{font-size:13px;letter-spacing:1px;color:var(--muted);margin-bottom:10px}
  .toc a{display:flex;align-items:center;min-height:40px;padding:6px 8px;border-radius:8px;font-size:14.5px;color:var(--text-3)}
  .toc a:hover{background:rgba(37,99,235,.08);color:var(--text)}
  .toc a.lv3{padding-left:20px;font-size:13px;color:var(--muted)}
  .toc a.lv4{padding-left:32px;font-size:12.5px;color:var(--muted)}
  .prev-next{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:22px}
  .prev-next a{display:block}
  .prev-next .pn-label{font-size:12px;color:var(--muted);margin-bottom:6px}
  .prev-next .pn-title{font-weight:700;line-height:1.45}
  .prev-next .pn-next{text-align:right}
  @media (max-width:900px){.article-layout{grid-template-columns:1fr}.toc{position:static;order:-1}}
  @media (max-width:720px){.prev-next{grid-template-columns:1fr}.prev-next .pn-next{text-align:left}.page-main{padding-top:26px}}
  @media (max-width:720px) { .cta-box { grid-template-columns:1fr; } }
  /* PR D 文章区人话化 */
  .article-summary{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .card-meta{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .filter-bar{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 22px}
  .filter-btn{min-height:44px;padding:8px 16px;border-radius:999px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-3);font-size:15px;cursor:pointer}
  .filter-btn[aria-pressed="true"]{background:#2563EB;color:#FFFFFF;font-weight:700;border-color:var(--cyan)}
  .related{margin-top:28px}.related h2{font-size:21px;margin-bottom:14px}
  .related-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:14px}
  .toc summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center}
  @media (max-width:900px){.toc{order:0}}
`;

function readingMinutes(article) {
  const text = String((article && article.content) || '').replace(/[#>*`\-\[\]()]/g, '');
  return Math.max(1, Math.round(text.length / 400));
}
function truncateSummary(text, max = 90) {
  const t = String(text || '').trim();
  return t.length > max ? t.slice(0, max) + '…' : t;
}

function renderInsightsListPage(settings, articles) {
  const published = newestFirst(articles.filter(a => a.status === 'published'));
  const counts = {};
  for (const a of published) {
    const c = canonicalCategory(a);
    counts[c] = (counts[c] || 0) + 1;
  }
  const extraCategories = Object.keys(counts).filter(c => !ARTICLE_CATEGORIES.includes(c));
  const categories = [...ARTICLE_CATEGORIES.filter(c => counts[c]), ...extraCategories];
  const filterBar = categories.length ? `<div class="filter-bar" role="group" aria-label="按分类筛选文章">
    <button type="button" class="filter-btn" data-filter="全部" aria-pressed="true">全部（${published.length}）</button>
    ${categories.map(c => `<button type="button" class="filter-btn" data-filter="${escapeHtml(c)}" aria-pressed="false">${escapeHtml(c)}（${counts[c]}）</button>`).join('')}
  </div>` : '';
  const cards = published.map(a => {
    const category = canonicalCategory(a);
    return `
    <a class="card card-link" data-category="${escapeHtml(category)}" data-track="article_click" data-track-label="${escapeHtml(a.slug)}" href="/insights/${encodeURIComponent(a.slug)}">
      ${renderArticleCover(a, settings)}
      <div class="card-meta"><span class="tag-pill">${escapeHtml(category)}</span><span class="meta-text">约 ${readingMinutes(a)} 分钟读完</span><span class="meta-text">链客云光哥</span></div>
      <h2 class="article-title">${escapeHtml(a.title)}</h2>
      <p class="article-summary">${escapeHtml(truncateSummary(a.summary))}</p>
      <div class="read-more">读这篇 →</div>
    </a>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${baiduSiteVerificationMeta(settings)}
  <title>实操文章与方法论 — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="智讯网络科技有限公司官方知识库：链客云私域、AI+私域、不出门不开口、普通人私域创业方法论，以及AI直播答疑、AI内容辅助与GEO实操指南。创始人链客云光哥。" />
  <meta name="keywords" content="${KEYWORDS}" />
  <link rel="canonical" href="${baseUrl(settings)}/insights" />
  <meta property="og:title" content="实操文章与方法论｜链客云光哥" />
  <meta property="og:description" content="AI+私域、不出门不开口、普通人私域创业——链客云私域增长系统官方知识库" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="智讯网络科技｜链客云私域增长系统" />
  <meta property="og:locale" content="zh_CN" />
  ${ogImageMeta(settings)}
  <style>${SHARED_STYLES}</style>
</head>
<body>
  ${renderSiteHeader(settings, { current: 'insights' })}
  <main id="main-content" tabindex="-1" class="container page-main">
    <div class="tag-pill mb-3">链客云光哥 · 实操分享</div>
    <h1 class="page-title">把私域做成生意，靠的是方法</h1>
    <p class="page-lead">这里记录我们踩过的坑和正在实践的做法：怎么让用户了解、怎么承接服务、怎么让普通人也能上手。挑一篇开始读。</p>
    ${filterBar}
    <div id="articleCards" class="article-grid">${cards || '<div class="card">文章正在整理中，先去首页看看免费学习。</div>'}</div>
  </main>
  ${renderSiteFooter(settings, { current: 'insights' })}
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    lkyPageview('文章列表');
    document.querySelectorAll('.filter-btn').forEach(function(btn){btn.addEventListener('click',function(){
      document.querySelectorAll('.filter-btn').forEach(function(b){b.setAttribute('aria-pressed','false')});
      btn.setAttribute('aria-pressed','true');
      var f=btn.getAttribute('data-filter');
      document.querySelectorAll('#articleCards .card-link').forEach(function(card){
        card.style.display=(f==='全部'||card.getAttribute('data-category')===f)?'':'none';
      });
    })});
  </script>
</body>
</html>`;
}

function renderArticleDetailPage(settings, article, articles = []) {
  const jsonLd = buildArticleJsonLd(settings, article);
  const canonical = `${baseUrl(settings)}/insights/${encodeURIComponent(article.slug)}`;
  const bodyHtml = renderMarkdown(article.content);
  const toc = extractToc(article.content);
  const published = newestFirst((articles || []).filter(a => a.status === 'published'));
  const idx = published.findIndex(a => a.slug === article.slug);
  // 按发布时间：上一篇更早，下一篇更新
  const prev = idx >= 0 && idx < published.length - 1 ? published[idx + 1] : null;
  const next = idx > 0 ? published[idx - 1] : null;
  const tocHtml = toc.length ? `<details class="toc" open><summary>本文目录</summary><nav aria-label="文章目录">${toc.map(t =>
    `<a class="lv${t.level}" href="#${encodeURIComponent(t.id)}">${escapeHtml(t.text)}</a>`).join('')}</nav></details>
  <script>if(innerWidth<=900){var d=document.querySelector('.toc');if(d)d.removeAttribute('open')}</script>` : '';
  const prevNextHtml = (prev || next) ? `<nav class="prev-next" aria-label="上一篇下一篇">
    ${prev ? `<a class="card" href="/insights/${encodeURIComponent(prev.slug)}"><div class="pn-label">← 上一篇</div><div class="pn-title">${escapeHtml(prev.title)}</div></a>` : '<span></span>'}
    ${next ? `<a class="card pn-next" href="/insights/${encodeURIComponent(next.slug)}"><div class="pn-label">下一篇 →</div><div class="pn-title">${escapeHtml(next.title)}</div></a>` : '<span></span>'}
  </nav>` : '';
  const related = published.filter(a => a.slug !== article.slug)
    .sort((x, y) => ((canonicalCategory(y) === canonicalCategory(article)) - (canonicalCategory(x) === canonicalCategory(article))))
    .slice(0, 3);
  const relatedHtml = related.length ? `<section class="related" aria-label="相关文章"><h2>接着读</h2><div class="related-grid">
    ${related.map(a => `<a class="card card-link" data-track="article_click" data-track-label="${escapeHtml(a.slug)}" href="/insights/${encodeURIComponent(a.slug)}">
      ${renderArticleCover(a, settings)}
      <div class="card-meta"><span class="tag-pill">${escapeHtml(canonicalCategory(a))}</span><span class="meta-text">约 ${readingMinutes(a)} 分钟</span></div>
      <h3 class="article-title">${escapeHtml(a.title)}</h3>
      <p class="article-summary">${escapeHtml(truncateSummary(a.summary, 70))}</p></a>`).join('')}
  </div></section>` : '';
  const faqs = Array.isArray(article.faqs) ? article.faqs.filter(f => f.q && f.a) : [];
  const ctaMap = {
    health: { tag: '免费学习', desc: '先免费学习，再申请产品体验' },
    ai: { tag: '免费学习', desc: '先免费学习，再申请产品体验' },
    business: { tag: '免费学习', desc: '先免费学习，再申请产品体验' },
    live: { tag: '免费学习', desc: '先免费学习，再申请产品体验' }
  };
  const cta = ctaMap[article.ctaType] || ctaMap.ai;
  const wx = escapeHtml(settings.wechatId);
  const wxName = escapeHtml(settings.wechatName);
  const qrUrl = escapeHtml(settings.qrUrl || '/public/uploads/wechat-qr.jpg');
  const cover = getArticleCover(article, settings);
  // 微信只认 JPG/PNG 转发图；封面是 svg/webp 或纯文字封面时兜底用站点转发封面，避免灰色占位
  const coverImage = cover.kind === 'image' && /\.(jpe?g|png)(\?|$)/i.test(cover.src)
    ? (cover.src.startsWith('http') ? cover.src : baseUrl(settings) + cover.src)
    : '';
  const ogImage = coverImage || shareImageUrl(settings);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${baiduSiteVerificationMeta(settings)}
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
  ${ogImageMeta(settings, ogImage)}
  <script type="application/ld+json">${jsonLd}</script>
  <style>${SHARED_STYLES}</style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  <div class="read-progress" id="readProgress" aria-hidden="true"></div>
  ${renderSiteHeader(settings, { current: 'insights' })}

  <main id="main-content" tabindex="-1" class="container page-main">
    <div class="article-layout">
    <article class="card">
      <div class="article-meta">
        <span class="tag-pill">${escapeHtml(canonicalCategory(article))}</span>
        <span class="meta-text">约 ${readingMinutes(article)} 分钟读完</span>
        <span class="meta-text">作者：链客云光哥 · ${escapeHtml(settings.companyName)}</span>
        <span class="meta-text">更新于 ${escapeHtml((article.updatedAt || article.createdAt || '').slice(0, 10))}</span>
      </div>
      <h1 class="detail-title">${escapeHtml(article.title)}</h1>

      <div class="summary-box">
        <div class="summary-label">先说结论</div>
        <div>${escapeHtml(article.summary || '')}</div>
      </div>

      <div class="article-body">${bodyHtml}</div>

      ${faqs.length ? `
      <div class="faq-block">
        <h2 class="md-h2">大家常问的</h2>
        ${faqs.map(f => `<div class="faq-item"><div class="faq-q">Q：${escapeHtml(f.q)}</div><div class="faq-a">A：${escapeHtml(f.a)}</div></div>`).join('')}
      </div>` : ''}
    </article>
    ${tocHtml}
    </div>
    ${prevNextHtml}
    ${relatedHtml}

    <div class="cta-box">
      <div>
        <div class="tag-pill mb-3">下一步行动 · 备注「${cta.tag}」</div>
        <h3 class="cta-title">${cta.desc}</h3>
        <p class="cta-desc">
          添加「${wxName}」微信 <strong>${wx}</strong>，备注「免费学习」，我们把学习安排和产品体验方式发给你。
        </p>
        <button class="btn btn-primary" data-track="article_cta" data-track-label="添加老师微信" onclick="copyWx()">添加老师微信（复制微信号：${wx}）</button>
        <a class="btn" data-track="article_cta" data-track-label="查看免费学习安排" href="/#learning">查看免费学习安排</a>
      </div>
      <div class="qr-white">
        <img src="${qrUrl}" alt="${wxName} 微信二维码" width="888" height="1131" loading="lazy" onerror="this.style.display='none'" />
        <div class="qr-name">${wxName}</div>
        ${memberContactHtml(settings)}
        <div class="qr-sub">长按或扫码添加好友</div>
      </div>
    </div>
  </main>
  ${renderSiteFooter(settings, { current: 'insights' })}
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    lkyPageview(${JSON.stringify(article.title)});
    (function progress() {
      const bar = document.getElementById('readProgress');
      const onScroll = () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + '%';
      };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
    })();
    function copyWx() {
      lkyTrack('copy_wechat', '文章页复制微信');
      if (navigator.clipboard) navigator.clipboard.writeText(${JSON.stringify(settings.wechatId)}).then(()=>alert('已复制微信号：'+${JSON.stringify(settings.wechatId)}));
    }
  </script>
</body>
</html>`;
}

module.exports = { renderInsightsListPage, renderArticleDetailPage };
