// 新人课程库（/course 列表 + /course/<id> 详情）：承接原小程序音频课，
// 版式对齐小程序（标题介绍 → 封面/当前课件大图 → 播放器 → 课件页码），
// PPT 课件图带起始时间点，播放时同步自动翻页。后台「新人课程管理」持续上传。
const { escapeHtml } = require('../lib/markdown');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, memberContactHtml, baiduSiteVerificationMeta, SITE_CHROME_SCRIPT, SITE_ANALYTICS_SCRIPT } = require('./chrome');
const { baseUrl, safeJsonLd, ogImageMeta } = require('../lib/geo');

const DEFAULT_TITLE = '新人第一课：双赛道、双金矿';
const DEFAULT_DURATION = '37:10';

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

// 平均分配（与原小程序 pagesToSlides 一致）：at = round(index * duration / pages)，
// 最后一页从其 at 一直保持到音频结束。不管音频多长、PPT 多少页，默认都这样同步。
function averageSlideStarts(pageCount, durationSec) {
  const n = Math.max(0, Math.floor(Number(pageCount) || 0));
  const d = Number(durationSec) || 0;
  if (!n) return [];
  if (!(d > 0)) return Array.from({ length: n }, () => 0);
  return Array.from({ length: n }, (_, i) => Math.round(i * d / n));
}

// 课件有效起始时间：手动设过时间点（任一页 >0）就按手动值（缺失的沿用上一页）；
// 没设或全为 0 时按音频总时长平均分配；时长未知时全部 0，前台拿到真实时长后运行时分配。
function effectiveSlideStarts(slides, durationSec) {
  const list = Array.isArray(slides) ? slides : [];
  if (!list.length) return [];
  const hasStart = list.some(sl => sl && sl.start !== null && sl.start !== undefined && Number(sl.start) > 0);
  if (!hasStart) {
    return averageSlideStarts(list.length, durationSec);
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

// 按系列分组（保持课程排序，系列顺序按首节课出现顺序）；每节带系列内序号（第N课）
function groupCoursesBySeries(courses) {
  const groups = [];
  const byName = new Map();
  for (const c of publishedCourses(courses)) {
    const name = clean(c.series, '新人课程');
    if (!byName.has(name)) {
      const g = { name, courses: [] };
      byName.set(name, g);
      groups.push(g);
    }
    const g = byName.get(name);
    g.courses.push({ ...c, lessonNo: g.courses.length + 1 });
  }
  return groups;
}

// 标题里写明的课次（如「新人第二课」「第 3 课」）优先于列表顺序，
// 避免只有第二课上架时序号标签写「第 1 课」与标题打架；解析不到且
// 系列里只有一节时不显示序号，不误导访客以为缺课。
const CN_NUM = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
function parseTitleLessonNo(title) {
  const t = clean(title);
  const digit = t.match(/第\s*(\d{1,2})\s*课/);
  if (digit) return Number(digit[1]) || 0;
  const cn = t.match(/第([一二三四五六七八九十])课/);
  if (cn) return CN_NUM[cn[1]] || 0;
  const cn2 = t.match(/新人([一二三四五六七八九十])课/);
  if (cn2) return CN_NUM[cn2[1]] || 0;
  return 0;
}
function displayLessonNo(course, groupSize) {
  const fromTitle = parseTitleLessonNo(course && course.title);
  if (fromTitle) return fromTitle;
  if ((Number(groupSize) || 0) > 1 && course && course.lessonNo) return course.lessonNo;
  return 0;
}

// 继续学习：取最近播放过、未听完且进度过半分钟的课程 id；progress 为
// {courseId: {pos, done, ts}}，courses 为 [{id, durationSec}]
function pickContinueCourse(courses, progress) {
  let best = null;
  for (const c of Array.isArray(courses) ? courses : []) {
    const rec = progress && progress[c.id];
    if (!rec || rec.done) continue;
    const pos = Number(rec.pos) || 0;
    if (pos <= 5) continue;
    if (c.durationSec && pos >= c.durationSec - 10) continue;
    if (!best || (Number(rec.ts) || 0) > best.ts) best = { id: c.id, ts: Number(rec.ts) || 0 };
  }
  return best ? best.id : '';
}

function contactCta(settings, label) {
  const wechatId = clean(settings.wechatId);
  const wechatName = clean(settings.wechatName, '链客云光哥');
  const qrUrl = clean(settings.qrUrl, '/public/uploads/wechat-qr.jpg');
  return `
        <div class="coming-cta">
          <img src="${escapeHtml(qrUrl)}" alt="${escapeHtml(wechatName)}微信二维码" width="160" height="160" loading="lazy" />
          <div>
            <p><strong>${escapeHtml(wechatName)}</strong></p>
            ${memberContactHtml(settings)}
            <p class="muted text-sm">添加时备注「免费学习」。</p>
            ${wechatId ? `<button class="btn btn-primary mt-3" type="button" data-track="copy_wechat" data-track-label="${escapeHtml(label)}" onclick="copyWechatId()">添加老师微信（复制微信号）</button>` : ''}
          </div>
        </div>`;
}

const COURSE_CSS = `
    .course-main{max-width:880px;padding-top:36px;padding-bottom:56px}
    .course-hero{padding:clamp(22px,4vw,40px);background:linear-gradient(180deg,#F8FAFC,#EAF2FF);border:1px solid #DCE7F5}
    .course-hero h1{font-size:clamp(26px,4.6vw,40px);line-height:1.3;margin:12px 0 10px}
    .course-subtitle{color:var(--text-3);font-size:17px;line-height:1.75}
    .course-meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px;color:var(--muted);font-size:14px}
    .course-list{display:grid;gap:16px;margin-top:20px}
    .course-card{display:flex;flex-direction:row;align-items:stretch;gap:20px;padding:18px;text-decoration:none;color:inherit}
    .course-card:hover{border-color:var(--border-hi)}
    .course-thumb{flex:none;width:200px;aspect-ratio:16/9;border-radius:12px;object-fit:cover;background:#EAF2FF;display:flex;align-items:center;justify-content:center;color:#1D4ED8;font-weight:700;padding:12px;text-align:center;line-height:1.5}
    img.course-thumb{padding:0}
    .course-card-body{flex:1;min-width:0}
    .course-card-body h2{font-size:19px;line-height:1.45;margin:2px 0 6px}
    .course-card-body .sub{color:var(--text-3);line-height:1.65}
    .course-card-meta{display:flex;flex-direction:column;gap:6px;margin-top:12px;color:#475569;font-size:13.5px}
    .course-meta-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
    .course-meta-row .dot{color:#94A3B8}
    .status-pill{display:inline-block;padding:2px 10px;border-radius:var(--radius-pill);font-size:12.5px;font-weight:700}
    .status-live{background:rgba(34,197,94,.16);color:#4ade80}
    .status-soon{background:rgba(251,191,36,.16);color:#fbbf24}
    .stage-card{margin-top:20px;padding:clamp(14px,3vw,22px)}
    .stage-wrap{position:relative;border-radius:14px;overflow:hidden;background:#FFFFFF;border:1px solid #E2E8F0}
    .stage-img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;background:#FFFFFF;cursor:zoom-in}
    .stage-placeholder{aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:#EAF2FF;color:#1D4ED8;font-size:clamp(20px,4vw,30px);font-weight:800;line-height:1.5}
    .stage-badge{position:absolute;right:12px;bottom:12px;background:rgba(2,8,20,.78);color:#fff;padding:4px 12px;border-radius:var(--radius-pill);font-size:13px;font-family:var(--font-mono)}
    .stage-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
    .player-card{margin-top:16px;padding:clamp(18px,3.4vw,28px)}
    .player-main{display:flex;gap:18px;align-items:flex-start}
    .play-btn{flex:none;width:64px;height:64px;border-radius:50%;border:1px solid rgba(37,99,235,.42);background:var(--grad-primary);color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:var(--shadow-primary)}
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
    .tool-btn.active{background:rgba(37,99,235,.10);color:var(--cyan);border-color:var(--border-hi);font-weight:700}
    .speed-group{display:inline-flex;gap:6px;flex-wrap:wrap}
    .resume-hint{color:var(--cyan);font-size:13.5px;margin-top:8px;min-height:20px}
    .coming-card h2{font-size:21px;margin-bottom:10px}
    .coming-cta{display:flex;gap:20px;align-items:center;margin-top:18px;flex-wrap:wrap}
    .coming-cta img{width:160px;height:auto;border-radius:12px;background:#fff;padding:8px}
    .course-intro{margin-top:28px}
    .course-intro h2,.outline-head{font-size:22px;margin-bottom:12px}
    .course-intro p{color:var(--text-3);line-height:1.9}
    .courseware-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-top:16px;padding:14px 18px}
    .course-next{margin-top:24px;padding:clamp(18px,3vw,24px)}
    .next-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
    .qr-modal-mask{position:fixed;inset:0;background:rgba(15,28,48,.58);display:none;align-items:center;justify-content:center;z-index:95;padding:16px}
    .qr-modal-mask.open{display:flex}
    .qr-modal{background:#fff;color:#14233B;border:1px solid #DCE7F5;border-radius:18px;box-shadow:0 24px 80px rgba(20,35,59,.18);max-width:360px;width:100%;padding:24px;text-align:center;position:relative}
    .qr-modal-close{position:absolute;right:12px;top:8px;border:0;background:none;font-size:24px;line-height:1;color:#64748B;cursor:pointer}
    .qr-modal img{width:min(240px,72vw);height:auto;border-radius:12px;background:#fff}
    .qr-modal .muted{color:#475569}
    .qr-contact-row{font-size:13.5px;color:#475569;margin-top:4px;line-height:1.5}.qr-contact-row a{color:#14233B;font-weight:700;text-decoration:underline;text-underline-offset:2px}.qr-contact-sep{margin:0 4px;opacity:.7}
    .back-link{display:inline-block;margin-bottom:14px;color:var(--cyan);text-decoration:none;font-weight:600}
    .lightbox{position:fixed;inset:0;background:rgba(2,6,16,.94);display:none;align-items:center;justify-content:center;z-index:90;padding:16px;cursor:zoom-out}
    .lightbox.open{display:flex}
    .lightbox img{max-width:100%;max-height:100%;border-radius:10px}

    .series-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
    .series-pill{padding:7px 16px;border-radius:var(--radius-pill);border:1px solid var(--border-hi);background:rgba(37,99,235,.10);color:var(--cyan);font-weight:700;font-size:14px;text-decoration:none}
    .series-head{font-size:21px;margin:28px 0 4px}
    .continue-card{display:none;margin-top:18px;padding:16px 20px;align-items:center;gap:16px;text-decoration:none;color:inherit}
    .continue-card.show{display:flex}
    .continue-card .grow{flex:1;min-width:0}
    .course-cover-wrap{position:relative;display:block;flex:0 0 320px;align-self:flex-start;border-radius:14px;overflow:hidden;background:linear-gradient(135deg,#EAF2FF,#DCEBFF);border:1px solid #D5E4FA}
    .course-cover-wrap::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(37,99,235,.04),rgba(20,35,59,.16));pointer-events:none}
    .cover-play{position:absolute;left:12px;bottom:12px;z-index:1;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.94);color:#2563EB;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 4px 14px rgba(20,35,59,.18)}
    .course-cover-img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;object-position:center 32%}
    .course-cover-fallback{aspect-ratio:16/10;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:linear-gradient(135deg,#EAF2FF,#D5E4FA);color:#1D4ED8;font-weight:800;font-size:clamp(17px,3vw,21px);padding:20px 20px 44px;text-align:center;line-height:1.5}
    .duration-badge{position:absolute;z-index:1;right:10px;bottom:10px;background:rgba(2,8,20,.8);color:#fff;padding:3px 10px;border-radius:8px;font-size:13px;font-family:var(--font-mono)}
    .lesson-badge{display:inline-block;padding:2px 10px;border-radius:var(--radius-pill);background:rgba(37,99,235,.10);color:var(--cyan);font-size:12.5px;font-weight:700;margin-bottom:6px}
    .progress-track{display:none;height:6px;border-radius:99px;background:rgba(148,163,184,.25);margin-top:10px;overflow:hidden}
    .progress-track.show{display:block}
    .progress-fill{height:100%;background:var(--cyan);border-radius:99px}
    .progress-text{display:none;color:var(--cyan);font-size:13px;margin-top:6px;font-weight:600}
    .progress-text.show{display:block}
    .detail-hero{position:relative;overflow:hidden;padding:clamp(22px,4vw,40px);border:1px solid #DCE7F5;background:linear-gradient(180deg,#F8FAFC,#EAF2FF)}
    /* 介绍区背景图只作淡淡纹理：低不透明度 + 浅色遮罩，文字保持深色可读 */
    .detail-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.10}
    .detail-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(248,250,252,.88),rgba(234,242,255,.92));pointer-events:none}
    .detail-hero-inner{position:relative;z-index:1}
    .detail-hero h1{font-size:clamp(25px,4.6vw,38px);line-height:1.32;margin:10px 0;color:#14233B}
    .detail-intro{color:#334155;line-height:1.85;font-size:15.5px}
    .detail-byline{margin-top:14px;color:#475569;font-size:14px}
    .ppt-card{margin-top:20px;padding:clamp(14px,3vw,22px);background:#f4f6fa;color:#14213a;border:1px solid #dbe3f0;border-radius:18px}
    .ppt-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
    .ppt-page-label{font-weight:800;font-size:16px;color:#14213a}
    .ppt-stage{position:relative;border-radius:12px;overflow:hidden;background:#fff;border:1px solid #e2e8f4}
    .ppt-stage .stage-img{background:#fff}
    .ppt-hint{margin-top:12px;color:#5b6b86;font-size:13.5px;line-height:1.7;text-align:center}
    .slide-text-card{aspect-ratio:16/9;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:clamp(18px,4vw,36px);background:#fff;color:#14213a;cursor:zoom-in}
    .slide-text-card h3{font-size:clamp(19px,3.6vw,27px);line-height:1.4}
    .slide-text-card ul{margin:0;padding-left:20px;color:#3d4c68;line-height:1.85;font-size:15.5px}
    .cover-player-card{margin-top:20px;padding:clamp(14px,3vw,22px)}
    .cover-player-img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px;background:#EAF2FF}
    .cover-player-fallback{aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;border-radius:14px;background:#EAF2FF;color:#1D4ED8;font-size:clamp(20px,4vw,30px);font-weight:800;line-height:1.5}
    .cover-player-title{font-size:19px;font-weight:800;line-height:1.5;margin-top:16px}
    .cover-player-byline{color:var(--muted);font-size:14px;margin:5px 0 14px}
    /* 全站版式对齐：统一容器宽度、标题层级、卡片描边/圆角/阴影与留白；主视觉保留舞台光晕 */
    .course-main{width:min(100% - 40px, 1040px);max-width:1040px;padding-top:40px;padding-bottom:64px}
    .course-hero,.detail-hero{background:linear-gradient(180deg,#F8FAFC,#EAF2FF);border:1px solid #DCE7F5;border-radius:var(--radius);color:#14233B;box-shadow:0 8px 24px rgba(20,35,59,.05)}
    .course-hero h1,.detail-hero h1{color:#14233B}
    .course-subtitle,.detail-intro{color:#334155}
    .course-card,.continue-card,.stage-card,.player-card,.cover-player-card,.course-next,.coming-card{background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;box-shadow:0 8px 24px rgba(20,35,59,.05)}
    .course-card:hover{border-color:#B8CEF0;box-shadow:0 12px 28px rgba(20,35,59,.075)}
    .course-thumb,.course-cover-wrap,.course-cover-fallback,.cover-player-fallback,.stage-placeholder{background:#EAF2FF;color:#1D4ED8}
    .status-live{background:#E8F7EF;color:#167447}
    .status-soon{background:#FFF5DB;color:#946200}
    .series-pill,.lesson-badge{background:#EAF2FF;border-color:#D5E4FA;color:#2563EB}
    .ppt-card{background:#F8FAFC;color:#14233B;border:1px solid #E2E8F0;border-radius:16px}
    .ppt-page-label{color:#14233B}.ppt-hint{color:#475569}
    .slide-text-card{background:#FFFFFF;color:#14233B}
    .slide-text-card ul{color:#475569}
    .series-head,.course-intro h2,.outline-head{color:#14233B;line-height:1.35}
    .course-main .back-link{color:#2563EB}
    .course-main .container{max-width:100%;padding-left:0;padding-right:0}
    @media(max-width:640px){.course-main{width:min(100% - 32px,1040px);padding-top:24px;padding-bottom:44px}.course-hero,.detail-hero{border-radius:16px}.course-card,.player-card,.stage-card{padding:16px}}
    @media (max-width:640px){
      .course-card{flex-direction:column;gap:14px}
      .course-cover-wrap{flex:none;width:100%}
      .course-cover-img,.course-cover-fallback{aspect-ratio:16/9}
      .course-thumb{width:100%}
      .player-main{gap:14px}
      .play-btn{width:56px;height:56px}
        .coming-cta{justify-content:center;text-align:center}
    }
`;

function pageShell(settings, { title, description, canonicalPath, jsonLd, bodyHtml, pageviewLabel }) {
  const base = baseUrl(settings);
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${baiduSiteVerificationMeta(settings)}
  <title>${escapeHtml(title)} — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(String(description || '').slice(0, 150))}" />
  <link rel="canonical" href="${base}${canonicalPath}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(String(description || '').slice(0, 150))}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${base}${canonicalPath}" />
  ${ogImageMeta(settings)}
  ${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
  <style>${BASE_CSS}${COURSE_CSS}</style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  ${renderSiteHeader(settings, { current: 'course', actionHtml: '<button class="btn btn-primary" type="button" onclick="openQrModal()">添加老师微信</button>' })}
  <main id="main-content" tabindex="-1" class="container course-main">
${bodyHtml}
  </main>
  ${renderSiteFooter(settings, { current: 'course' })}
  <div id="qrModal" class="qr-modal-mask" role="dialog" aria-modal="true" aria-labelledby="qrModalTitle" onclick="if(event.target===this)closeQrModal()">
    <div class="qr-modal">
      <button class="qr-modal-close" type="button" onclick="closeQrModal()" aria-label="关闭弹窗">×</button>
      <h3 id="qrModalTitle" style="font-size:19px;margin:0 0 6px;">添加老师微信，领取免费学习指引</h3>
      <p class="muted" style="font-size:13px;margin:0 0 14px;">扫码添加后备注：<strong style="color:#2563EB;">免费学习</strong>。老师会先一对一沟通，征得你同意后再邀请进享脉学习群，不会自动进群。</p>
      <img src="${escapeHtml(clean(settings.qrUrl, '/public/uploads/wechat-qr.jpg'))}" alt="${escapeHtml(clean(settings.wechatName, '链客云光哥'))}微信二维码" loading="lazy" onerror="this.style.display='none'" />
      <p style="margin:12px 0 0;font-weight:700;">${escapeHtml(clean(settings.wechatName, '链客云光哥'))}</p>
      ${memberContactHtml(settings)}
      ${clean(settings.wechatId) ? `<button class="btn btn-primary" type="button" style="width:100%;margin-top:14px;" data-track="copy_wechat" data-track-label="新人课程页复制微信号" onclick="copyWechatId()">复制微信号：${escapeHtml(clean(settings.wechatId))}</button>` : ''}
    </div>
  </div>
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    if (window.lkyPageview) window.lkyPageview(${JSON.stringify(pageviewLabel || title)});
    var qrLastFocused = null;
    function openQrModal() {
      qrLastFocused = document.activeElement;
      document.getElementById('qrModal').classList.add('open');
      document.body.style.overflow = 'hidden';
      var first = document.querySelector('#qrModal .qr-modal-close');
      if (first) first.focus();
      if (window.lkyTrack) { window.lkyTrack('cta_click', '新人课程页添加老师微信'); window.lkyTrack('open_qr', '弹窗:新人课程页'); }
    }
    function closeQrModal() {
      document.getElementById('qrModal').classList.remove('open');
      document.body.style.overflow = '';
      if (qrLastFocused && qrLastFocused.focus) qrLastFocused.focus();
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeQrModal();
    });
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
  const groups = groupCoursesBySeries(courses);
  const base = baseUrl(settings);
  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: '链客云新人课程',
    url: `${base}/course`,
    itemListElement: list.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.title,
      url: `${base}/course/${encodeURIComponent(c.id)}`
    }))
  });

  // 列表版式对齐原小程序：顶部系列筛选，卡片为封面大图（右下时长角标）+
  // 标题 + 介绍摘要 +「时长 · 播客音频 · 点击收听」；进度与继续学习由本地记录填充
  const cardHtml = (c, groupSize) => {
    const cover = safeMediaUrl(c.coverUrl);
    const hasAudio = Boolean(safeAudioUrl(c.audioUrl));
    const slideCount = Array.isArray(c.slides) ? c.slides.length : 0;
    const summary = clean(c.intro) || clean(c.subtitle);
    const shownLessonNo = displayLessonNo(c, groupSize);
    return `
      <a class="card course-card" href="/course/${encodeURIComponent(c.id)}"
         data-course-id="${escapeHtml(c.id)}" data-duration-sec="${parseDurationSec(c.duration)}"
         data-track="article_click" data-track-label="新人课程：${escapeHtml(c.title)}">
        <span class="course-cover-wrap">
          ${cover
            ? `<img class="course-cover-img" src="${escapeHtml(cover)}" alt="${escapeHtml(c.title)}封面" loading="lazy" />`
            : `<span class="course-cover-fallback"><span>${escapeHtml(c.title)}</span></span>`}
          <span class="cover-play" aria-hidden="true">▶</span>
          ${c.duration ? `<span class="duration-badge">${escapeHtml(c.duration)}</span>` : ''}
        </span>
        <span class="course-card-body">
          ${shownLessonNo ? `<span class="lesson-badge">第 ${shownLessonNo} 课</span>` : ''}
          <h2>${escapeHtml(c.title)}</h2>
          ${summary ? `<span class="sub">${escapeHtml(summary.slice(0, 110))}${summary.length > 110 ? '…' : ''}</span>` : ''}
          <span class="course-card-meta">
            <span class="course-meta-row">${c.duration ? `<span>时长 ${escapeHtml(c.duration)}</span><span class="dot">·</span>` : ''}<span>播客音频</span><span class="dot">·</span><span>${hasAudio ? '点击收听' : '音频即将上线'}</span></span>
            <span class="course-meta-row">${slideCount ? `<span>PPT 课件 ${slideCount} 页</span><span class="dot">·</span><span>同步翻页</span>` : '<span>配课件同步展示</span>'}<span class="status-pill ${hasAudio ? 'status-live' : 'status-soon'}">${hasAudio ? '可收听' : '音频即将上线'}</span></span>
          </span>
          <span class="progress-track"><span class="progress-fill" style="width:0%"></span></span>
          <span class="progress-text"></span>
        </span>
      </a>`;
  };

  const groupsHtml = groups.map((g, gi) => `
    <section aria-label="${escapeHtml(g.name)}">
      <h2 class="series-head" id="series-${gi}">${escapeHtml(g.name)}${g.courses.length > 1 ? ` · ${g.courses.length} 节` : ''}</h2>
      <div class="course-list">${g.courses.map(c => cardHtml(c, g.courses.length)).join('')}</div>
    </section>`).join('');

  const bodyHtml = `
    <section class="card course-hero">
      <span class="tag-pill">新人课程 · 免费收听</span>
      <h1>链客云新人课程</h1>
      <p class="course-subtitle">链客云光哥的系统课音频版，配 PPT 课件同步翻页，手机上直接听、直接看，不用下载 APP。</p>
      <div class="course-meta">
        <span>讲师：链客云光哥</span>
        <span>大健康AI+私域</span>
        ${list.length > 1 ? `<span>共 ${list.length} 节</span>` : ''}
      </div>
      ${groups.length > 1 ? `<nav class="series-pills" aria-label="课程系列筛选">
        ${groups.map((g, gi) => `<a class="series-pill" href="#series-${gi}">${escapeHtml(g.name)} · ${g.courses.length}</a>`).join('')}
      </nav>` : ''}
    </section>
    <a class="card continue-card" id="continueCard" href="/course">
      <span class="grow">
        <strong>继续学习</strong>
        <span class="muted" id="continueTitle" style="display:block;margin-top:4px"></span>
        <span class="progress-text show" id="continueProgress"></span>
      </span>
      <span class="btn btn-primary">接着听 →</span>
    </a>
    ${list.length ? groupsHtml : `
    <section class="card player-card coming-card">
      <div class="tag-pill mb-3">课程整理中</div>
      <h2>新人课程正在整理中，先加光哥微信领取学习资料</h2>
      <p class="muted">课程上线后会在本页直接播放。想先了解方法，或咨询免费学习与产品体验安排，可以添加官方微信。</p>
      ${contactCta(settings, '新人课程页复制微信号')}
    </section>`}
    <section class="card course-next">
      <h2 class="outline-head">听完之后，下一步怎么走</h2>
      <p class="muted">添加老师微信备注「免费学习」，先一对一沟通；征得你同意后，再邀请进享脉学习群免费学习与带教，不会自动进群。</p>
      <div class="next-cta">
        <button class="btn btn-primary" type="button" data-track="cta_click" data-track-label="新人课程页添加老师微信" onclick="openQrModal()">添加老师微信</button>
        <a class="btn" href="/insights" data-track="article_click" data-track-label="新人课程页知识库">看实操知识库</a>
      </div>
    </section>
  <script>
    (function () {
      // 本地学习进度：详情页写入 zhixun_course_progress（{courseId:{pos,done,ts,title}}）
      var progress = {};
      try { progress = JSON.parse(localStorage.getItem('zhixun_course_progress') || '{}') || {}; } catch (e) {}
      var best = null;
      document.querySelectorAll('.course-card[data-course-id]').forEach(function (card) {
        var id = card.getAttribute('data-course-id');
        var durationSec = Number(card.getAttribute('data-duration-sec')) || 0;
        var rec = progress[id];
        // 兼容旧版单节续播位置
        if (!rec && id === 'course-xinren-diyi-ke') {
          var legacy = 0;
          try { legacy = Number(localStorage.getItem('zhixun_course_pos_' + id) || localStorage.getItem('zhixun_course_pos_v1') || 0); } catch (e) {}
          if (legacy > 5) rec = { pos: legacy, done: false, ts: 0 };
        }
        if (!rec) return;
        var track = card.querySelector('.progress-track');
        var fill = card.querySelector('.progress-fill');
        var text = card.querySelector('.progress-text');
        if (rec.done) {
          if (track) track.classList.add('show');
          if (fill) fill.style.width = '100%';
          if (text) { text.textContent = '已听完'; text.classList.add('show'); }
          return;
        }
        var pos = Number(rec.pos) || 0;
        if (pos <= 5 || (durationSec && pos >= durationSec - 10)) return;
        var pct = durationSec ? Math.min(99, Math.round(pos / durationSec * 100)) : 0;
        if (track) track.classList.add('show');
        if (fill) fill.style.width = pct + '%';
        if (text) { text.textContent = '已听 ' + pct + '%，点开接着听'; text.classList.add('show'); }
        if (!best || (Number(rec.ts) || 0) > best.ts) {
          best = { id: id, ts: Number(rec.ts) || 0, title: rec.title || '', pct: pct };
        }
      });
      if (best) {
        var card = document.getElementById('continueCard');
        card.href = '/course/' + encodeURIComponent(best.id);
        document.getElementById('continueTitle').textContent = best.title || '上次未听完的课程';
        document.getElementById('continueProgress').textContent = '已听 ' + best.pct + '%';
        card.classList.add('show');
      }
    })();
  </script>`;

  return pageShell(settings, {
    title: '新人课程',
    description: '链客云光哥新人课程：新人第一课双赛道双金矿等系统课，配 PPT 课件同步翻页，免费收听。',
    canonicalPath: '/course',
    jsonLd,
    bodyHtml,
    pageviewLabel: '新人课程列表'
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
    .map(sl => ({
      id: sl.id,
      markup: sl.markup, url: safeMediaUrl(sl.url),
      start: sl.start,
      title: clean(sl.title),
      bullets: Array.isArray(sl.bullets) ? sl.bullets.filter(b => clean(b)) : []
    }))
    .filter(sl => sl.url || sl.title || sl.bullets.length);
  const seriesName = clean(course.series, '新人课程');
  const groups = groupCoursesBySeries(courses);
  const seriesGroup = groups.find(g => g.name === seriesName);
  const orderLessonNo = seriesGroup
    ? (seriesGroup.courses.findIndex(c => c.id === course.id) + 1) || 1
    : 1;
  const lessonNo = displayLessonNo({ ...course, lessonNo: orderLessonNo }, seriesGroup ? seriesGroup.courses.length : 1);
  const views = Math.max(0, Math.floor(Number(course.views) || 0));
  const manualStarts = course.slidesManualTimes === true ||
    slides.some(sl => sl.start !== null && sl.start !== undefined && Number(sl.start) > 0) &&
    course.slidesManualTimes !== false && parseDurationSec(duration) > 0 &&
    JSON.stringify(slides.map(sl => sl.start)) !== JSON.stringify(averageSlideStarts(slides.length, parseDurationSec(duration)));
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

  // 中部 PPT 同步卡（对齐原小程序：浅色卡片、左上页码、当前页大图、底部提示文案）
  const firstSlide = slides[0];
  const stageHtml = slides.length ? `
    <section class="ppt-card" aria-label="PPT 课件同步展示">
      <div class="ppt-head">
        <span class="ppt-page-label" id="slidePageLabel">第 1 / ${slides.length} 页</span>
        <span class="muted text-sm" id="slideBadge">${fmtTime(starts[0])} 开始</span>
      </div>
      <div class="ppt-stage"><div id="studentDeck" hidden></div>
        ${firstSlide.url ? `<img class="stage-img" id="slideImg" src="${escapeHtml(firstSlide.url)}" alt="${escapeHtml(title)}课件第 1 页" />` : ''}
        <div class="slide-text-card" id="slideTextCard" ${firstSlide.url ? 'style="display:none"' : ''}>
          <h3 id="slideTextTitle">${escapeHtml(firstSlide.title || title)}</h3>
          <ul id="slideTextBullets">${firstSlide.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        </div>
      </div>
      <p class="ppt-hint">页面随音频自动翻页，拖动进度条可回看；最后一页保持到音频结束</p>
    </section>` : '';

  // 下部封面播放卡（对齐原小程序：封面大图 → 课程全标题 → 可后台收听 → 进度条；
  // 倍速/±15秒/同步跟随等附加控件放在进度条下方次级位置）
  const coverHtml = coverUrl
    ? `<img class="cover-player-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(title)}封面" />`
    : `<div class="cover-player-fallback">${escapeHtml(title)}</div>`;
  const playerHtml = audioUrl ? `
    <div class="cover-player-card card" id="playerCard">
      <audio id="courseAudio" preload="metadata" src="${escapeHtml(audioUrl)}"></audio>
      ${coverHtml}
      <div class="cover-player-title">${escapeHtml(title)}</div>
      <div class="cover-player-byline">链客云光哥 · 可后台收听</div>
      <div class="progress-row">
        <span class="time-label" id="currentTime">0:00</span>
        <input class="progress" id="progress" type="range" min="0" max="1000" value="0" step="1" aria-label="播放进度" />
        <span class="time-label" id="totalTime">${escapeHtml(duration || '0:00')}</span>
        <button class="play-btn" id="playBtn" type="button" aria-label="播放音频课" style="width:52px;height:52px">
          <svg id="playIcon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          <svg id="pauseIcon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:none"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>
        </button>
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
        ${slides.length ? `
        <button class="tool-btn" type="button" id="slidePrev">上一页</button>
        <button class="tool-btn" type="button" id="slideNext">下一页</button>
        <button class="tool-btn active" type="button" id="followBtn" aria-pressed="true">同步跟随：开</button>
        <button class="tool-btn" type="button" id="backCurrentBtn" style="display:none">回到当前页</button>` : ''}
      </div>
      <p class="resume-hint" id="resumeHint" role="status" aria-live="polite"></p>
    </div>` : `
    <div class="cover-player-card card coming-card">
      ${coverHtml}
      <div class="cover-player-title">${escapeHtml(title)}</div>
      <div class="cover-player-byline">链客云光哥 · 可后台收听</div>
      <div class="tag-pill mb-3">音频即将上线</div>
      <h2>这一节音频正在整理中，先加光哥微信领取学习资料</h2>
      <p class="muted">音频整理完成后会在本页直接播放${slides.length ? '，课件会随音频同步展示' : ''}。想先了解方法，或咨询免费学习与产品体验安排，可以添加官方微信。</p>
      ${contactCta(settings, '新人课程详情页复制微信号')}
    </div>`;

  // 前台不展示全部 PPT 页面：页图只在后台管理，播放时按需向后端取当前页。
  // 这里仅保留原课件文件下载入口（可选），不渲染任何页图列表。
  const coursewareHtml = coursewareUrl ? `
    <section class="card courseware-row" aria-label="课件下载">
      <span class="muted">课件原文件${course.coursewareName ? `（${escapeHtml(course.coursewareName)}）` : ''}</span>
      <a class="btn" href="${escapeHtml(coursewareUrl)}" target="_blank" rel="noopener" download data-track="download_click" data-track-label="课件下载：${escapeHtml(title)}">下载课件文件</a>
    </section>` : '';

  const clientData = JSON.stringify({
    courseId: course.id,
    title,
    slideCount: slides.length,
    starts,
    firstSlide: slides.length
      ? { markup: slides[0].markup, url: slides[0].url, title: slides[0].title, bullets: slides[0].bullets }
      : null,
    manualStarts,
    nextUrl: next ? `/course/${encodeURIComponent(next.id)}` : '',
    nextTitle: next ? next.title : ''
  }).replace(/</g, '\\u003c');

  const bodyHtml = `
    <a class="back-link" href="/course">← 返回新人课程列表</a>
    <section class="card detail-hero">
      ${coverUrl ? `<img class="detail-hero-bg" src="${escapeHtml(coverUrl)}" alt="" aria-hidden="true" />` : ''}
      <div class="detail-hero-inner">
        <span class="tag-pill">${escapeHtml(seriesName)}${lessonNo ? ` · 第 ${lessonNo} 课` : ''}${slides.length ? ' · PPT 同步' : ''}</span>
        <h1>${escapeHtml(title)}</h1>
        ${subtitle ? `<p class="course-subtitle">${escapeHtml(subtitle)}</p>` : ''}
        ${intro ? `<p class="detail-intro" style="margin-top:10px">${escapeHtml(intro)}</p>` : ''}
        <p class="detail-byline">链客云光哥 · 创始人 · ${views} 次浏览${duration ? ` · 时长约 ${escapeHtml(duration)}` : ''} · 免费收听</p>
      </div>
    </section>

    ${stageHtml}
    ${playerHtml}
    ${coursewareHtml}

    <section class="card course-next">
      <h2 class="outline-head">${next ? '下一节' : '听完之后，下一步怎么走'}</h2>
      ${next
        ? `<p class="muted">本节播完会自动进入下一节：${escapeHtml(next.title)}。</p>
           <div class="next-cta"><a class="btn btn-primary" href="/course/${encodeURIComponent(next.id)}">直接听下一节 →</a>
           <button class="btn" type="button" onclick="openQrModal()">添加老师微信</button>
           <a class="btn" href="/course">课程列表</a></div>`
        : `<p class="muted">添加老师微信备注「免费学习」，先一对一沟通；征得你同意后，再邀请进享脉学习群免费学习与带教，不会自动进群。</p>
           <div class="next-cta">
             <button class="btn btn-primary" type="button" data-track="cta_click" data-track-label="新人课程详情页添加老师微信" onclick="openQrModal()">添加老师微信</button>
             <a class="btn" href="/course">课程列表</a>
           </div>`}
    </section>
    <div class="lightbox" id="lightbox" role="dialog" aria-label="课件大图"><img id="lightboxImg" alt="课件大图" /></div>
  <script>
    (function () {
      var DATA = ${clientData};
      // 前台只带页数与各页起始时间；页图留在后端，翻到哪页才请求哪页
      var slideCount = DATA.slideCount || 0;
      var starts = DATA.starts || [];
      var slideCache = {};
      if (DATA.firstSlide) slideCache[0] = DATA.firstSlide;
      var slideRequestSeq = 0;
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
      var slidePageLabel = document.getElementById('slidePageLabel');
      var slideTextCard = document.getElementById('slideTextCard');
      var slideTextTitle = document.getElementById('slideTextTitle');
      var slideTextBullets = document.getElementById('slideTextBullets');
      function showTextCard(slide) {
        // 页图缺失/加载失败时降级为文字卡片（标题+要点），与原小程序一致
        if (slideImg) slideImg.style.display = 'none';
        if (slideTextCard) {
          slideTextCard.style.display = '';
          if (slideTextTitle) slideTextTitle.textContent = (slide && slide.title) || DATA.title;
          if (slideTextBullets) {
            slideTextBullets.innerHTML = '';
            ((slide && slide.bullets) || []).forEach(function (b) {
              var li = document.createElement('li');
              li.textContent = b;
              slideTextBullets.appendChild(li);
            });
          }
        }
      }
      const paintDeck = ${require('./html-slide').toString()};
      function renderSlide(i, slide) {
        const deck = document.getElementById('studentDeck');
        if (deck) {
          deck.hidden = !(slide && slide.markup);
          if (!deck.hidden) {
            deck.style.display = "block";
            if (slideImg) slideImg.style.display='none';
            slideTextCard.style.display='none';
            paintDeck(deck,slide.markup);
            return;
          }
          deck.style.display='none';
        }
        if (slide && slide.url && slideImg) {
          slideImg.style.display = '';
          if (slideTextCard) slideTextCard.style.display = 'none';
          slideImg.onerror = function () { if (currentSlide === i) showTextCard(slide); };
          slideImg.alt = DATA.title + '课件第 ' + (i + 1) + ' 页';
          if (slideImg.getAttribute('src') !== slide.url) slideImg.src = slide.url;
        } else {
          showTextCard(slide);
        }
      }
      function fetchSlide(i) {
        if (slideCache[i]) return Promise.resolve(slideCache[i]);
        return fetch('/api/course-slide?courseId=' + encodeURIComponent(DATA.courseId) + '&index=' + i)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (data) {
            var slide = data && data.slide ? data.slide : null;
            if (slide) slideCache[i] = slide;
            return slide;
          })
          .catch(function () { return null; });
      }
      function showSlide(i) {
        if (!slideCount || i < 0 || i >= slideCount) return;
        currentSlide = i;
        if (slidePageLabel) slidePageLabel.textContent = '第 ' + (i + 1) + ' / ' + slideCount + ' 页';
        if (slideBadge) slideBadge.textContent = fmt(starts[i]) + ' 开始';
        var seq = ++slideRequestSeq;
        if (slideCache[i]) {
          renderSlide(i, slideCache[i]);
        } else {
          fetchSlide(i).then(function (slide) {
            // 快速拖动时只渲染最后一次请求对应的页，避免旧响应覆盖
            if (seq === slideRequestSeq && currentSlide === i) renderSlide(i, slide);
          });
        }
        // 只预取下一页（按需），切页不闪烁，也不一次拉全部页图
        if (i + 1 < slideCount && !slideCache[i + 1]) {
          fetchSlide(i + 1).then(function (slide) {
            if (slide && slide.url) { var pre = new Image(); pre.src = slide.url; }
          });
        }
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
        if (!audio || !slideCount || !follow) return;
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
      if (nextBtn) nextBtn.addEventListener('click', function () { setFollow(false); showSlide(Math.min(slideCount - 1, currentSlide + 1)); });
      if (followBtn) followBtn.addEventListener('click', function () {
        setFollow(!follow);
        if (follow) syncSlideToAudio();
      });
      if (backCurrentBtn) backCurrentBtn.addEventListener('click', function () {
        setFollow(true);
        syncSlideToAudio();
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

      function saveProgress(done) {
        try {
          var all = JSON.parse(localStorage.getItem('zhixun_course_progress') || '{}') || {};
          all[DATA.courseId] = {
            pos: Math.floor(audio.currentTime || 0),
            duration: Math.floor(audio.duration || 0),
            done: Boolean(done),
            ts: Date.now(),
            title: DATA.title
          };
          localStorage.setItem('zhixun_course_progress', JSON.stringify(all));
        } catch (e) {}
      }
      function savePos(force) {
        var now = Date.now();
        if (!force && now - lastSaved < 5000) return;
        lastSaved = now;
        try {
          if (audio.duration && audio.currentTime > 5 && audio.currentTime < audio.duration - 10) {
            localStorage.setItem(POS_KEY, String(Math.floor(audio.currentTime)));
            saveProgress(false);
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
        syncUi();
        try { localStorage.removeItem(POS_KEY); } catch (e) {}
        saveProgress(true);
        if (window.lkyTrack) window.lkyTrack('audio_ended', DATA.title);
        if (DATA.nextUrl) {
          resumeHint.textContent = '本节听完，正在进入下一节：' + DATA.nextTitle;
          setTimeout(function () { location.href = DATA.nextUrl + '?autoplay=1'; }, 1200);
        }
      });
      audio.addEventListener('timeupdate', function () { syncUi(); syncSlideToAudio(); savePos(false); });
      audio.addEventListener('seeked', function () { syncUi(); syncSlideToAudio(); });
      audio.addEventListener('loadedmetadata', function () {
        // 默认同步：按音频真实时长平均分配 PPT 翻页（手动时间点优先，不覆盖）
        if (slideCount && !DATA.manualStarts && audio.duration > 0) {
          starts = starts.map(function (_, i) { return Math.round(i * audio.duration / slideCount); });
          showSlide(slideIndexAtTime(audio.currentTime));
        }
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
            album: '大健康AI+私域 · 新人课程'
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
    pageviewLabel: `新人课程：${title}`
  });
}

module.exports = {
  renderCoursePage,
  renderCourseDetailPage,
  safeAudioUrl,
  safeMediaUrl,
  slideIndexAtTime,
  effectiveSlideStarts,
  groupCoursesBySeries,
  pickContinueCourse,
  averageSlideStarts,
  parseDurationSec,
  parseTitleLessonNo,
  displayLessonNo,
  fmtTime,
  DEFAULT_TITLE,
  DEFAULT_DURATION
};
