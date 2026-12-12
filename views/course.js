// 音频课程库（/course 列表 + /course/<id> 详情）：承接原小程序音频课，
// 版式对齐小程序（标题介绍 → 封面/当前课件大图 → 播放器 → 课件页码），
// PPT 课件图带起始时间点，播放时同步自动翻页。后台「音频课程管理」持续上传。
const { escapeHtml } = require('../lib/markdown');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, SITE_CHROME_SCRIPT, SITE_ANALYTICS_SCRIPT } = require('./chrome');
const { baseUrl, safeJsonLd } = require('../lib/geo');

const DEFAULT_TITLE = '新人第一课：双赛道、双金矿';
const DEFAULT_DURATION = '37:10';

const OUTLINE = [
  ['双赛道', '为什么把人工智能与大健康看作普通人值得长期关注的两个方向，以及如何结合自己的时间与预算判断。'],
  ['双金矿', '创业者市场与微信私域：先把身边联系人关系和服务流程做清楚，再逐步拓展了解入口。'],
  ['借力 AI 提效', '用 AI 辅助整理资料、准备内容和常见问题，减少重复讲解；重要信息仍由人工核实。'],
  ['私域建立信任', '先免费学习、再了解产品资料与体验规则，用持续服务代替硬推。'],
  ['持续创造价值', '不要只追逐单个产品和短期机会，要沉淀一套能长期复用的方法与服务能力。']
];

function clean(value, fallback = '') {
  const v = String(value == null ? '' : value).trim();
  return v || fallback;
}

// 只接受站内 /media/ 路径或 https 直链，避免 javascript: 等危险协议进入 src/href
function safeAudioUrl(value) {
  const url = clean(value);
  if (!url) return '';
  if (url.startsWith('/media/') && !url.includes('..') && !/[\s"'<>]/.test(url)) return url;
  if (/^https:\/\/[^\s"'<>]+$/i.test(url)) return url;
  return '';
}
const safeMediaUrl = safeAudioUrl;

function parseDurationSec(duration) {
  const m = clean(duration).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function durationIso(duration) {
  const sec = parseDurationSec(duration);
  if (!sec) return '';
  const h = Math.floor(sec / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `PT${h ? h + 'H' : ''}${min}M${s}S`;
}

function fmtTime(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = h > 0 && m < 10 ? '0' + m : String(m);
  const ss = s < 10 ? '0' + s : String(s);
  return (h > 0 ? h + ':' : '') + mm + ':' + ss;
}

// 课件有效起始时间：设了时间点就按时间点（缺失的沿用上一页，乱序按升序生效由排序保证）；
// 一页都没设且知道总时长时按页序等分；否则全部 0（只手动翻页）。
function effectiveSlideStarts(slides, durationSec) {
  const list = Array.isArray(slides) ? slides : [];
  if (!list.length) return [];
  const hasStart = list.some(sl => sl && sl.start !== null && sl.start !== undefined && Number(sl.start) > 0);
  if (!hasStart) {
    if (durationSec > 0 && list.length > 1) {
      return list.map((_, i) => Math.floor(durationSec * i / list.length));
    }
    return list.map(() => 0);
  }
  let last = 0;
  return list.map(sl => {
    const v = sl && sl.start !== null && sl.start !== undefined ? Math.max(0, Math.floor(Number(sl.start) || 0)) : last;
    last = Math.max(last, v);
    return last;
  });
}

// 给定播放时间返回当前课件页索引（starts 需为升序有效时间）
function slideIndexAtTime(starts, currentTime) {
  if (!Array.isArray(starts) || !starts.length) return -1;
  const t = Number(currentTime) || 0;
  let idx = 0;
  for (let i = 0; i < starts.length; i++) {
    if (t >= starts[i]) idx = i;
    else break;
  }
  return idx;
}

function publishedCourses(courses) {
  return (Array.isArray(courses) ? courses : []).filter(c => c && c.published !== false);
}

function contactCta(settings, label) {
  const wechatId = clean(settings.wechatId);
  const wechatName = clean(settings.wechatName, '链客云光哥');
  const qrUrl = clean(settings.qrUrl, '/public/uploads/wechat-qr.jpg');
  return `
        <div class="coming-cta">
          <img src="${escapeHtml(qrUrl)}" alt="${escapeHtml(wechatName)}微信二维码" width="160" height="160" loading="lazy" />
          <div>
            <p>官方微信：<strong>${escapeHtml(wechatName)}</strong>${wechatId ? `（${escapeHtml(wechatId)}）` : ''}</p>
            <p class="muted text-sm">添加时备注「免费学习」。</p>
            ${wechatId ? `<button class="btn btn-primary mt-3" type="button" data-track="copy_wechat" data-track-label="${escapeHtml(label)}" onclick="copyWechatId()">复制微信号</button>` : ''}
          </div>
        </div>`;
}

const COURSE_CSS = `
    .course-main{max-width:880px;padding-top:36px;padding-bottom:56px}
    .course-hero{padding:clamp(22px,4vw,40px);background:linear-gradient(150deg,rgba(2,132,199,.28),rgba(16,23,38,.9) 55%);border:1px solid var(--border-hi)}
    .course-hero h1{font-size:clamp(26px,4.6vw,40px);line-height:1.3;margin:12px 0 10px}
    .course-subtitle{color:var(--text-3);font-size:17px;line-height:1.75}
    .course-meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px;color:var(--muted);font-size:14px}
    .course-list{display:grid;gap:16px;margin-top:20px}
    .course-card{display:flex;gap:18px;padding:18px;text-decoration:none;color:inherit;align-items:stretch}
    .course-card:hover{border-color:var(--border-hi)}
    .course-thumb{flex:none;width:200px;aspect-ratio:16/9;border-radius:12px;object-fit:cover;background:linear-gradient(150deg,rgba(2,132,199,.5),rgba(16,23,38,.95));display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;padding:12px;text-align:center;line-height:1.5}
    img.course-thumb{padding:0}
    .course-card-body{flex:1;min-width:0}
    .course-card-body h2{font-size:19px;line-height:1.45;margin:2px 0 6px}
    .course-card-body .sub{color:var(--text-3);line-height:1.65}
    .course-card-meta{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;color:var(--muted);font-size:13.5px}
    .status-pill{display:inline-block;padding:2px 10px;border-radius:var(--radius-pill);font-size:12.5px;font-weight:700}
    .status-live{background:rgba(34,197,94,.16);color:#4ade80}
    .status-soon{background:rgba(251,191,36,.16);color:#fbbf24}
    .stage-card{margin-top:20px;padding:clamp(14px,3vw,22px)}
    .stage-wrap{position:relative;border-radius:14px;overflow:hidden;background:#0a101d;border:1px solid var(--border)}
    .stage-img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;background:#0a101d;cursor:zoom-in}
    .stage-placeholder{aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:linear-gradient(150deg,rgba(2,132,199,.45),rgba(16,23,38,.95));color:#fff;font-size:clamp(20px,4vw,30px);font-weight:800;line-height:1.5}
    .stage-badge{position:absolute;right:12px;bottom:12px;background:rgba(2,8,20,.78);color:#fff;padding:4px 12px;border-radius:var(--radius-pill);font-size:13px;font-family:var(--font-mono)}
    .stage-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
    .player-card{margin-top:16px;padding:clamp(18px,3.4vw,28px)}
    .player-main{display:flex;gap:18px;align-items:flex-start}
    .play-btn{flex:none;width:64px;height:64px;border-radius:50%;border:1px solid rgba(56,189,248,.55);background:var(--grad-primary);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:var(--shadow-primary)}
    .play-btn svg{width:30px;height:30px}
    .player-body{flex:1;min-width:0}
    .player-title{font-weight:700;font-size:17px;line-height:1.45}
    .player-meta{color:var(--muted);font-size:13.5px;margin:4px 0 12px}
    .progress-row{display:flex;align-items:center;gap:10px}
    .time-label{font-family:var(--font-mono);font-size:13px;color:var(--muted);min-width:38px;text-align:center}
    .progress{flex:1;min-width:0;accent-color:var(--cyan);height:28px;cursor:pointer}
    .player-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
    .tool-btn{min-height:38px;padding:6px 12px;border-radius:var(--radius-pill);border:1px solid var(--border);background:var(--bg-elev);color:var(--text-3);font-size:13.5px;font-family:inherit;cursor:pointer}
    .tool-btn:hover{border-color:var(--border-hi)}
    .tool-btn.active{background:rgba(56,189,248,.16);color:var(--cyan);border-color:var(--border-hi);font-weight:700}
    .speed-group{display:inline-flex;gap:6px;flex-wrap:wrap}
    .resume-hint{color:var(--cyan);font-size:13.5px;margin-top:8px;min-height:20px}
    .coming-card h2{font-size:21px;margin-bottom:10px}
    .coming-cta{display:flex;gap:20px;align-items:center;margin-top:18px;flex-wrap:wrap}
    .coming-cta img{width:160px;height:auto;border-radius:12px;background:#fff;padding:8px}
    .course-intro{margin-top:28px}
    .course-intro h2,.outline-head{font-size:22px;margin-bottom:12px}
    .course-intro p{color:var(--text-3);line-height:1.9}
    .outline-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-top:14px}
    .outline-item h3{font-size:16.5px;margin:6px 0}
    .outline-index{color:var(--cyan);font-size:12.5px;font-weight:700;letter-spacing:.04em}
    .slides-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:28px 0 12px}
    .slides-head h2{font-size:22px}
    .slide-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
    .slide-item{padding:0;overflow:hidden;text-align:left;cursor:pointer;font-family:inherit;color:inherit;background:var(--card);border:1px solid var(--border);border-radius:14px}
    .slide-item img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0a101d}
    .slide-item .slide-cap{display:flex;justify-content:space-between;padding:8px 10px;font-size:12.5px;color:var(--muted);font-family:var(--font-mono)}
    .slide-item.current{border-color:var(--cyan);box-shadow:0 0 0 1px var(--cyan)}
    .slide-item.current .slide-cap{color:var(--cyan);font-weight:700}
    .course-next{margin-top:28px;padding:clamp(18px,3.4vw,28px)}
    .back-link{display:inline-block;margin-bottom:14px;color:var(--cyan);text-decoration:none;font-weight:600}
    .lightbox{position:fixed;inset:0;background:rgba(2,6,16,.94);display:none;align-items:center;justify-content:center;z-index:90;padding:16px;cursor:zoom-out}
    .lightbox.open{display:flex}
    .lightbox img{max-width:100%;max-height:100%;border-radius:10px}
    @media (max-width:640px){
      .course-card{flex-direction:column}
      .course-thumb{width:100%}
      .player-main{gap:14px}
      .play-btn{width:56px;height:56px}
      .outline-grid{grid-template-columns:minmax(0,1fr)}
      .coming-cta{justify-content:center;text-align:center}
      .slide-grid{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}
    }
`;

function pageShell(settings, { title, description, canonicalPath, jsonLd, bodyHtml, pageviewLabel }) {
  const base = baseUrl(settings);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(String(description || '').slice(0, 150))}" />
  <link rel="canonical" href="${base}${canonicalPath}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(String(description || '').slice(0, 150))}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${base}${canonicalPath}" />
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
  <style>${BASE_CSS}${COURSE_CSS}</style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  ${renderSiteHeader(settings, { current: 'course', actionHtml: '<a class="btn btn-primary" href="/#classes">免费学习</a>' })}
  <main class="container course-main">
${bodyHtml}
  </main>
  ${renderSiteFooter(settings, { current: 'course' })}
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    if (window.lkyPageview) window.lkyPageview(${JSON.stringify(pageviewLabel || title)});
    function copyWechatId() {
      var id = ${JSON.stringify(clean(settings.wechatId))};
      if (!id) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(id).then(function () { alert('微信号已复制：' + id); });
      } else {
        prompt('长按复制微信号', id);
      }
    }
  </script>
</body>
</html>`;
}

function renderCoursePage(settings, courses) {
  const list = publishedCourses(courses);
  const base = baseUrl(settings);
  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '链客云音频课程',
    url: `${base}/course`,
    itemListElement: list.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.title,
      url: `${base}/course/${encodeURIComponent(c.id)}`
    }))
  });

  const cards = list.map(c => {
    const cover = safeMediaUrl(c.coverUrl);
    const hasAudio = Boolean(safeAudioUrl(c.audioUrl));
    const slideCount = Array.isArray(c.slides) ? c.slides.length : 0;
    return `
      <a class="card course-card" href="/course/${encodeURIComponent(c.id)}" data-track="article_click" data-track-label="音频课程：${escapeHtml(c.title)}">
        ${cover
          ? `<img class="course-thumb" src="${escapeHtml(cover)}" alt="${escapeHtml(c.title)}封面" loading="lazy" />`
          : `<span class="course-thumb">${escapeHtml(c.title)}</span>`}
        <span class="course-card-body">
          <h2>${escapeHtml(c.title)}</h2>
          ${c.subtitle ? `<span class="sub">${escapeHtml(c.subtitle)}</span>` : ''}
          <span class="course-card-meta">
            <span>讲师：链客云光哥</span>
            ${c.duration ? `<span>时长约 ${escapeHtml(c.duration)}</span>` : ''}
            ${slideCount ? `<span>PPT 课件 ${slideCount} 页 · 同步翻页</span>` : ''}
            <span class="status-pill ${hasAudio ? 'status-live' : 'status-soon'}">${hasAudio ? '可收听' : '音频即将上线'}</span>
          </span>
        </span>
      </a>`;
  }).join('');

  const bodyHtml = `
    <section class="card course-hero">
      <span class="tag-pill">音频课程 · 免费收听</span>
      <h1>链客云音频课程</h1>
      <p class="course-subtitle">链客云光哥的系统课音频版，配 PPT 课件同步翻页，手机上直接听、直接看，不用下载 APP。</p>
      <div class="course-meta">
        <span>讲师：链客云光哥</span>
        <span>大健康AI+私域</span>
        <span>共 ${list.length} 节</span>
      </div>
    </section>
    ${list.length ? `<div class="course-list">${cards}</div>` : `
    <section class="card player-card coming-card">
      <div class="tag-pill mb-3">课程整理中</div>
      <h2>音频课程正在整理中，先加光哥微信领取学习资料</h2>
      <p class="muted">课程上线后会在本页直接播放。想先了解方法，或咨询免费学习与产品体验安排，可以添加官方微信。</p>
      ${contactCta(settings, '音频课程页复制微信号')}
    </section>`}
    <section class="card course-next">
      <h2 class="outline-head">听完之后，下一步怎么走</h2>
      <p class="muted">先免费学习，再了解产品资料与体验规则，结合自己的时间与预算判断是否适合继续。</p>
      <div class="row mt-4">
        <a class="btn btn-primary" href="/#classes" data-track="cta_click" data-track-label="音频课程页免费学习">免费学习</a>
        <a class="btn" href="/insights" data-track="article_click" data-track-label="音频课程页知识库">看实操知识库</a>
      </div>
    </section>`;

  return pageShell(settings, {
    title: '音频课程',
    description: '链客云光哥音频课程：新人第一课双赛道双金矿等系统课，配 PPT 课件同步翻页，免费收听。',
    canonicalPath: '/course',
    jsonLd,
    bodyHtml,
    pageviewLabel: '音频课程列表'
  });
}

function renderCourseDetailPage(settings, course, courses) {
  const list = publishedCourses(courses);
  const idx = list.findIndex(c => c.id === course.id);
  const next = idx >= 0 ? list.slice(idx + 1).find(c => safeAudioUrl(c.audioUrl)) : null;
  const title = clean(course.title, DEFAULT_TITLE);
  const subtitle = clean(course.subtitle);
  const duration = clean(course.duration);
  const intro = clean(course.intro);
  const audioUrl = safeAudioUrl(course.audioUrl);
  const coverUrl = safeMediaUrl(course.coverUrl);
  const coursewareUrl = safeMediaUrl(course.coursewareUrl);
  const slides = (Array.isArray(course.slides) ? course.slides : [])
    .map(sl => ({ id: sl.id, url: safeMediaUrl(sl.url), start: sl.start }))
    .filter(sl => sl.url);
  const starts = effectiveSlideStarts(slides, parseDurationSec(duration));
  const base = baseUrl(settings);

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: title,
    description: intro || subtitle,
    url: `${base}/course/${encodeURIComponent(course.id)}`,
    inLanguage: 'zh-CN',
    provider: { '@type': 'Organization', name: settings.companyName, url: base },
    author: { '@type': 'Person', name: '链客云光哥' },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: durationIso(duration) || undefined },
    ...(audioUrl ? {
      associatedMedia: {
        '@type': 'AudioObject',
        name: title,
        contentUrl: audioUrl.startsWith('http') ? audioUrl : base + audioUrl,
        duration: durationIso(duration) || undefined,
        encodingFormat: 'audio/mpeg'
      }
    } : {})
  });

  const stageHtml = slides.length ? `
    <section class="card stage-card" aria-label="PPT 课件同步展示">
      <div class="stage-wrap">
        <img class="stage-img" id="slideImg" src="${escapeHtml(slides[0].url)}" alt="${escapeHtml(title)}课件第 1 页" />
        <span class="stage-badge" id="slideBadge">1/${slides.length} · ${fmtTime(starts[0])}</span>
      </div>
      <div class="stage-tools">
        <button class="tool-btn" type="button" id="slidePrev">上一页</button>
        <button class="tool-btn" type="button" id="slideNext">下一页</button>
        <button class="tool-btn active" type="button" id="followBtn" aria-pressed="true">同步跟随：开</button>
        <button class="tool-btn" type="button" id="backCurrentBtn" style="display:none">回到当前页</button>
        <span class="muted text-sm">播放时课件自动翻页，点下方页码可跳到对应时间点；点大图放大查看。</span>
      </div>
    </section>` : (coverUrl ? `
    <section class="card stage-card" aria-label="课程封面">
      <div class="stage-wrap">
        <img class="stage-img" id="slideImg" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(title)}封面" />
      </div>
    </section>` : `
    <section class="card stage-card" aria-label="课程封面">
      <div class="stage-wrap"><div class="stage-placeholder">${escapeHtml(title)}</div></div>
    </section>`);

  const playerHtml = audioUrl ? `
    <div class="player-card card" id="playerCard">
      <audio id="courseAudio" preload="metadata" src="${escapeHtml(audioUrl)}"></audio>
      <div class="player-main">
        <button class="play-btn" id="playBtn" type="button" aria-label="播放音频课">
          <svg id="playIcon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          <svg id="pauseIcon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:none"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
        </button>
        <div class="player-body">
          <div class="player-title">${escapeHtml(title)}</div>
          <div class="player-meta">链客云光哥 · 大健康AI+私域${duration ? ` · 约 ${escapeHtml(duration)}` : ''}${slides.length ? ' · PPT 同步翻页' : ''}</div>
          <div class="progress-row">
            <span class="time-label" id="currentTime">0:00</span>
            <input class="progress" id="progress" type="range" min="0" max="1000" value="0" step="1" aria-label="播放进度" />
            <span class="time-label" id="totalTime">${escapeHtml(duration || '0:00')}</span>
          </div>
          <div class="player-tools">
            <button class="tool-btn" type="button" id="backBtn" aria-label="后退15秒">-15秒</button>
            <button class="tool-btn" type="button" id="fwdBtn" aria-label="前进15秒">+15秒</button>
            <span class="speed-group" role="group" aria-label="播放倍速">
              <button class="tool-btn speed-btn active" type="button" data-rate="1">1x</button>
              <button class="tool-btn speed-btn" type="button" data-rate="1.25">1.25x</button>
              <button class="tool-btn speed-btn" type="button" data-rate="1.5">1.5x</button>
              <button class="tool-btn speed-btn" type="button" data-rate="2">2x</button>
            </span>
          </div>
          <p class="resume-hint" id="resumeHint" role="status" aria-live="polite"></p>
        </div>
      </div>
    </div>` : `
    <div class="player-card card coming-card">
      <div class="tag-pill mb-3">音频即将上线</div>
      <h2>这一节音频正在整理中，先加光哥微信领取学习资料</h2>
      <p class="muted">音频整理完成后会在本页直接播放${slides.length ? '，课件可先翻看' : ''}。想先了解方法，或咨询免费学习与产品体验安排，可以添加官方微信。</p>
      ${contactCta(settings, '音频课详情页复制微信号')}
    </div>`;

  const slidesHtml = slides.length ? `
    <section aria-label="PPT 课件页码">
      <div class="slides-head">
        <h2>PPT 课件（${slides.length} 页）</h2>
        ${coursewareUrl ? `<a class="btn" href="${escapeHtml(coursewareUrl)}" target="_blank" rel="noopener" download data-track="download_click" data-track-label="课件下载：${escapeHtml(title)}">下载课件文件${course.coursewareName ? `（${escapeHtml(course.coursewareName)}）` : ''}</a>` : ''}
      </div>
      <div class="slide-grid" id="slideGrid">
        ${slides.map((sl, i) => `
        <button class="slide-item${i === 0 ? ' current' : ''}" type="button" data-index="${i}" data-start="${starts[i]}" aria-label="跳到第 ${i + 1} 页，${fmtTime(starts[i])} 开始">
          <img src="${escapeHtml(sl.url)}" alt="课件第 ${i + 1} 页" loading="lazy" />
          <span class="slide-cap"><span>第 ${i + 1} 页</span><span>${fmtTime(starts[i])}</span></span>
        </button>`).join('')}
      </div>
    </section>` : (coursewareUrl ? `
    <section aria-label="课件下载">
      <div class="slides-head">
        <h2>课件文件</h2>
        <a class="btn" href="${escapeHtml(coursewareUrl)}" target="_blank" rel="noopener" download data-track="download_click" data-track-label="课件下载：${escapeHtml(title)}">下载课件文件${course.coursewareName ? `（${escapeHtml(course.coursewareName)}）` : ''}</a>
      </div>
    </section>` : '');

  const outlineHtml = course.id === 'course-xinren-diyi-ke' ? `
      <div class="outline-grid">${OUTLINE.map(([head, body], i) => `
        <article class="card outline-item">
          <div class="outline-index">要点 ${i + 1}</div>
          <h3>${escapeHtml(head)}</h3>
          <p class="muted">${escapeHtml(body)}</p>
        </article>`).join('')}
      </div>` : '';

  const clientData = JSON.stringify({
    courseId: course.id,
    title,
    slides: slides.map((sl, i) => ({ url: sl.url, start: starts[i] })),
    nextUrl: next ? `/course/${encodeURIComponent(next.id)}` : '',
    nextTitle: next ? next.title : ''
  }).replace(/</g, '\\u003c');

  const bodyHtml = `
    <a class="back-link" href="/course">← 返回音频课程列表</a>
    <section class="card course-hero">
      <span class="tag-pill">音频课${slides.length ? ' · PPT 同步' : ''}</span>
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="course-subtitle">${escapeHtml(subtitle)}</p>` : ''}
      ${intro ? `<p class="course-subtitle" style="margin-top:10px;font-size:15.5px">${escapeHtml(intro)}</p>` : ''}
      <div class="course-meta">
        <span>讲师：链客云光哥</span>
        <span>大健康AI+私域</span>
        ${duration ? `<span>时长约 ${escapeHtml(duration)}</span>` : ''}
        <span>免费收听</span>
      </div>
    </section>

    ${stageHtml}
    ${playerHtml}
    ${slidesHtml}
    ${outlineHtml ? `<section class="course-intro"><h2>这一课讲什么</h2>${outlineHtml}</section>` : ''}

    <section class="card course-next">
      <h2 class="outline-head">${next ? '下一节' : '听完之后，下一步怎么走'}</h2>
      ${next
        ? `<p class="muted">本节播完会自动进入下一节：${escapeHtml(next.title)}。</p>
           <div class="row mt-4"><a class="btn btn-primary" href="/course/${encodeURIComponent(next.id)}">直接听下一节 →</a>
           <a class="btn" href="/course">课程列表</a></div>`
        : `<p class="muted">先免费学习，再了解产品资料与体验规则，结合自己的时间与预算判断是否适合继续。</p>
           <div class="row mt-4">
             <a class="btn btn-primary" href="/#classes" data-track="cta_click" data-track-label="音频课详情页免费学习">免费学习</a>
             <a class="btn" href="/course">课程列表</a>
           </div>`}
    </section>
    <div class="lightbox" id="lightbox" role="dialog" aria-label="课件大图"><img id="lightboxImg" alt="课件大图" /></div>
  <script>
    (function () {
      var DATA = ${clientData};
      var slides = DATA.slides || [];
      var starts = slides.map(function (s) { return s.start; });
      var audio = document.getElementById('courseAudio');
      var slideImg = document.getElementById('slideImg');
      var slideBadge = document.getElementById('slideBadge');
      var followBtn = document.getElementById('followBtn');
      var backCurrentBtn = document.getElementById('backCurrentBtn');
      var lightbox = document.getElementById('lightbox');
      var lightboxImg = document.getElementById('lightboxImg');
      var currentSlide = 0;
      var follow = true;

      function fmt(sec) {
        if (!isFinite(sec) || sec < 0) sec = 0;
        sec = Math.floor(sec);
        var h = Math.floor(sec / 3600);
        var m = Math.floor((sec % 3600) / 60);
        var s = sec % 60;
        var mm = h > 0 && m < 10 ? '0' + m : String(m);
        var ss = s < 10 ? '0' + s : String(s);
        return (h > 0 ? h + ':' : '') + mm + ':' + ss;
      }
      function slideIndexAtTime(t) {
        var idx = 0;
        for (var i = 0; i < starts.length; i++) {
          if (t >= starts[i]) idx = i; else break;
        }
        return idx;
      }
      function showSlide(i) {
        if (!slides.length || i < 0 || i >= slides.length) return;
        currentSlide = i;
        if (slideImg && slideImg.getAttribute('src') !== slides[i].url) slideImg.src = slides[i].url;
        if (slideBadge) slideBadge.textContent = (i + 1) + '/' + slides.length + ' · ' + fmt(starts[i]);
        document.querySelectorAll('.slide-item').forEach(function (el) {
          el.classList.toggle('current', Number(el.getAttribute('data-index')) === i);
        });
        // 预加载下一页，切页不闪烁
        if (slides[i + 1]) { var pre = new Image(); pre.src = slides[i + 1].url; }
      }
      function setFollow(on) {
        follow = on;
        if (followBtn) {
          followBtn.textContent = '同步跟随：' + (on ? '开' : '关');
          followBtn.classList.toggle('active', on);
          followBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        }
        if (backCurrentBtn) backCurrentBtn.style.display = on ? 'none' : '';
      }
      function syncSlideToAudio() {
        if (!audio || !slides.length || !follow) return;
        showSlide(slideIndexAtTime(audio.currentTime));
      }

      if (slideImg && lightbox) {
        slideImg.addEventListener('click', function () {
          lightboxImg.src = slideImg.src;
          lightbox.classList.add('open');
        });
        lightbox.addEventListener('click', function () { lightbox.classList.remove('open'); });
        document.addEventListener('keydown', function (e) {
          if (e.key === 'Escape') lightbox.classList.remove('open');
        });
      }
      var prevBtn = document.getElementById('slidePrev');
      var nextBtn = document.getElementById('slideNext');
      if (prevBtn) prevBtn.addEventListener('click', function () { setFollow(false); showSlide(Math.max(0, currentSlide - 1)); });
      if (nextBtn) nextBtn.addEventListener('click', function () { setFollow(false); showSlide(Math.min(slides.length - 1, currentSlide + 1)); });
      if (followBtn) followBtn.addEventListener('click', function () {
        setFollow(!follow);
        if (follow) syncSlideToAudio();
      });
      if (backCurrentBtn) backCurrentBtn.addEventListener('click', function () {
        setFollow(true);
        syncSlideToAudio();
      });
      document.querySelectorAll('.slide-item').forEach(function (el) {
        el.addEventListener('click', function () {
          var i = Number(el.getAttribute('data-index'));
          setFollow(true);
          showSlide(i);
          if (audio) {
            audio.currentTime = starts[i] || 0;
            audio.play();
          }
          var stage = document.querySelector('.stage-card');
          if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
      showSlide(0);

      if (!audio) return;
      var playBtn = document.getElementById('playBtn');
      var playIcon = document.getElementById('playIcon');
      var pauseIcon = document.getElementById('pauseIcon');
      var progress = document.getElementById('progress');
      var currentTimeEl = document.getElementById('currentTime');
      var totalTimeEl = document.getElementById('totalTime');
      var resumeHint = document.getElementById('resumeHint');
      var POS_KEY = 'zhixun_course_pos_' + DATA.courseId;
      var dragging = false;
      var trackedPlay = false;
      var lastSaved = 0;

      function savePos(force) {
        var now = Date.now();
        if (!force && now - lastSaved < 5000) return;
        lastSaved = now;
        try {
          if (audio.duration && audio.currentTime > 5 && audio.currentTime < audio.duration - 10) {
            localStorage.setItem(POS_KEY, String(Math.floor(audio.currentTime)));
          } else if (audio.duration && audio.currentTime >= audio.duration - 10) {
            localStorage.removeItem(POS_KEY);
          }
        } catch (e) {}
      }
      function syncUi() {
        var playing = !audio.paused && !audio.ended;
        playIcon.style.display = playing ? 'none' : '';
        pauseIcon.style.display = playing ? '' : 'none';
        playBtn.setAttribute('aria-label', playing ? '暂停音频课' : '播放音频课');
        currentTimeEl.textContent = fmt(audio.currentTime);
        if (audio.duration) totalTimeEl.textContent = fmt(audio.duration);
        if (!dragging && audio.duration) {
          progress.value = String(Math.round(audio.currentTime / audio.duration * 1000));
        }
        if ('mediaSession' in navigator) {
          try { navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; } catch (e) {}
        }
      }

      playBtn.addEventListener('click', function () {
        if (audio.paused || audio.ended) { audio.play(); } else { audio.pause(); }
      });
      audio.addEventListener('play', function () {
        syncUi(); syncSlideToAudio();
        if (!trackedPlay) {
          trackedPlay = true;
          if (window.lkyTrack) window.lkyTrack('audio_play', DATA.title);
        }
      });
      audio.addEventListener('pause', function () { syncUi(); savePos(true); });
      audio.addEventListener('ended', function () {
        syncUi(); savePos(true);
        try { localStorage.removeItem(POS_KEY); } catch (e) {}
        if (window.lkyTrack) window.lkyTrack('audio_ended', DATA.title);
        if (DATA.nextUrl) {
          resumeHint.textContent = '本节听完，正在进入下一节：' + DATA.nextTitle;
          setTimeout(function () { location.href = DATA.nextUrl + '?autoplay=1'; }, 1200);
        }
      });
      audio.addEventListener('timeupdate', function () { syncUi(); syncSlideToAudio(); savePos(false); });
      audio.addEventListener('seeked', function () { syncUi(); syncSlideToAudio(); });
      audio.addEventListener('loadedmetadata', function () {
        syncUi();
        var saved = 0;
        try {
          saved = Number(localStorage.getItem(POS_KEY) || 0);
          if (!saved && DATA.courseId === 'course-xinren-diyi-ke') {
            saved = Number(localStorage.getItem('zhixun_course_pos_v1') || 0);
          }
        } catch (e) {}
        var autoplay = /[?&]autoplay=1/.test(location.search);
        if (!autoplay && saved > 5 && audio.duration && saved < audio.duration - 10) {
          audio.currentTime = saved;
          resumeHint.textContent = '上次听到 ' + fmt(saved) + '，已为你续播到这里，课件已同步到对应页。';
          syncUi(); syncSlideToAudio();
        }
        if (autoplay) {
          var p = audio.play();
          if (p && p.catch) p.catch(function () {
            resumeHint.textContent = '已进入下一节，点播放按钮开始收听。';
          });
        }
      });
      progress.addEventListener('pointerdown', function () { dragging = true; });
      progress.addEventListener('input', function () {
        if (audio.duration) currentTimeEl.textContent = fmt(Number(progress.value) / 1000 * audio.duration);
      });
      progress.addEventListener('change', function () {
        dragging = false;
        if (audio.duration) audio.currentTime = Number(progress.value) / 1000 * audio.duration;
        savePos(true);
        syncUi(); syncSlideToAudio();
      });
      document.getElementById('backBtn').addEventListener('click', function () {
        audio.currentTime = Math.max(0, audio.currentTime - 15); syncUi(); syncSlideToAudio();
      });
      document.getElementById('fwdBtn').addEventListener('click', function () {
        if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);
        syncUi(); syncSlideToAudio();
      });
      document.querySelectorAll('.speed-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          audio.playbackRate = Number(btn.getAttribute('data-rate')) || 1;
          document.querySelectorAll('.speed-btn').forEach(function (b) { b.classList.toggle('active', b === btn); });
        });
      });
      window.addEventListener('pagehide', function () { savePos(true); });

      if ('mediaSession' in navigator && window.MediaMetadata) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: DATA.title,
            artist: '链客云光哥',
            album: '大健康AI+私域 · 音频课程'
          });
          navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
          navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
          navigator.mediaSession.setActionHandler('seekbackward', function () {
            audio.currentTime = Math.max(0, audio.currentTime - 15); syncSlideToAudio();
          });
          navigator.mediaSession.setActionHandler('seekforward', function () {
            if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);
            syncSlideToAudio();
          });
          navigator.mediaSession.setActionHandler('seekto', function (details) {
            if (details && typeof details.seekTime === 'number') {
              audio.currentTime = details.seekTime; syncSlideToAudio();
            }
          });
        } catch (e) {}
      }
      syncUi();
    })();
  </script>`;

  return pageShell(settings, {
    title,
    description: intro || subtitle,
    canonicalPath: `/course/${encodeURIComponent(course.id)}`,
    jsonLd,
    bodyHtml,
    pageviewLabel: `音频课：${title}`
  });
}

module.exports = {
  renderCoursePage,
  renderCourseDetailPage,
  safeAudioUrl,
  safeMediaUrl,
  slideIndexAtTime,
  effectiveSlideStarts,
  parseDurationSec,
  fmtTime,
  DEFAULT_TITLE,
  DEFAULT_DURATION
};
