// 新人第一课音频课页：承接原小程序音频课，网站端播放（后台上传音频后自动上线）。
const { escapeHtml } = require('../lib/markdown');
const { BASE_CSS } = require('./design');
const { renderSiteHeader, renderSiteFooter, SITE_CHROME_SCRIPT, SITE_ANALYTICS_SCRIPT } = require('./chrome');
const { baseUrl, safeJsonLd } = require('../lib/geo');

const DEFAULT_TITLE = '新人第一课：双赛道、双金矿';
const DEFAULT_SUBTITLE = '普通人真正要抓住的，不只是一个产品，而是一套持续创造价值的方法';
const DEFAULT_DURATION = '37:10';
const DEFAULT_INTRO = '普通人如何抓住未来事业机会？这一课提出“双赛道、双金矿”的经营思路：以人工智能和大健康为两大赛道，以创业者市场和微信私域为两座金矿，探索低成本借力 AI 提效、线上推广和系统化服务的新模式。结合真实创业经历，分享如何借 AI 提升效率、通过私域建立信任、用方法创造价值。核心观点是：不要只寻找好产品和新机会，更要建立一套能够持续创造价值的能力。';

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

// 只接受站内 /media/ 路径或 https 直链，避免 javascript: 等危险协议进入 audio src
function safeAudioUrl(value) {
  const url = clean(value);
  if (!url) return '';
  if (url.startsWith('/media/') && !url.includes('..') && !/[\s"'<>]/.test(url)) return url;
  if (/^https:\/\/[^\s"'<>]+$/i.test(url)) return url;
  return '';
}

function durationIso(duration) {
  const m = clean(duration).match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const h = Number(m[1] || 0);
  const min = Number(m[2]);
  const sec = Number(m[3]);
  return `PT${h ? h + 'H' : ''}${min}M${sec}S`;
}

function renderCoursePage(settings) {
  const title = clean(settings.audioCourseTitle, DEFAULT_TITLE);
  const subtitle = clean(settings.audioCourseSubtitle, DEFAULT_SUBTITLE);
  const duration = clean(settings.audioCourseDuration, DEFAULT_DURATION);
  const intro = clean(settings.audioCourseIntro, DEFAULT_INTRO);
  const audioUrl = safeAudioUrl(settings.audioCourseUrl);
  const wechatId = clean(settings.wechatId);
  const wechatName = clean(settings.wechatName, '链客云光哥');
  const qrUrl = clean(settings.qrUrl, '/public/uploads/wechat-qr.jpg');
  const base = baseUrl(settings);

  const jsonLd = safeJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: title,
    description: intro,
    url: `${base}/course`,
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
            <div class="player-meta">链客云光哥 · 大健康AI+私域 · 约 ${escapeHtml(duration)}</div>
            <div class="progress-row">
              <span class="time-label" id="currentTime">0:00</span>
              <input class="progress" id="progress" type="range" min="0" max="1000" value="0" step="1" aria-label="播放进度" />
              <span class="time-label" id="totalTime">${escapeHtml(duration)}</span>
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
        <h2>音频正在整理中，先加光哥微信领取学习资料</h2>
        <p class="muted">这一课的音频整理完成后会在本页直接播放，不用下载 APP。想先了解双赛道、双金矿的方法，或咨询免费学习与产品体验安排，可以添加官方微信。</p>
        <div class="coming-cta">
          <img src="${escapeHtml(qrUrl)}" alt="${escapeHtml(wechatName)}微信二维码" width="160" height="160" loading="lazy" />
          <div>
            <p>官方微信：<strong>${escapeHtml(wechatName)}</strong>${wechatId ? `（${escapeHtml(wechatId)}）` : ''}</p>
            <p class="muted text-sm">添加时备注「新人第一课」或「免费学习」。</p>
            ${wechatId ? `<button class="btn btn-primary mt-3" type="button" data-track="copy_wechat" data-track-label="音频课页复制微信号" onclick="copyWechatId()">复制微信号</button>` : ''}
          </div>
        </div>
      </div>`;

  const outlineHtml = OUTLINE.map(([head, body], i) => `
        <article class="card outline-item">
          <div class="outline-index">要点 ${i + 1}</div>
          <h3>${escapeHtml(head)}</h3>
          <p class="muted">${escapeHtml(body)}</p>
        </article>`).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ${escapeHtml(settings.siteTitle)}</title>
  <meta name="description" content="${escapeHtml(intro.slice(0, 150))}" />
  <link rel="canonical" href="${base}/course" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(subtitle)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${base}/course" />
  <script type="application/ld+json">${jsonLd}</script>
  <style>${BASE_CSS}
    .course-main{max-width:880px;padding-top:36px;padding-bottom:56px}
    .course-hero{padding:clamp(22px,4vw,40px);background:linear-gradient(150deg,rgba(2,132,199,.28),rgba(16,23,38,.9) 55%);border:1px solid var(--border-hi)}
    .course-hero h1{font-size:clamp(26px,4.6vw,40px);line-height:1.3;margin:12px 0 10px}
    .course-subtitle{color:var(--text-3);font-size:17px;line-height:1.75}
    .course-meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:16px;color:var(--muted);font-size:14px}
    .player-card{margin-top:20px;padding:clamp(18px,3.4vw,28px)}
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
    .speed-group{display:inline-flex;gap:6px;flex-wrap:wrap}
    .speed-btn.active{background:rgba(56,189,248,.16);color:var(--cyan);border-color:var(--border-hi);font-weight:700}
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
    .course-next{margin-top:28px;padding:clamp(18px,3.4vw,28px)}
    @media (max-width:640px){
      .player-main{gap:14px}
      .play-btn{width:56px;height:56px}
      .outline-grid{grid-template-columns:minmax(0,1fr)}
      .coming-cta{justify-content:center;text-align:center}
    }
  </style>
  ${settings.customAnalyticsScript || ''}
</head>
<body>
  ${renderSiteHeader(settings, { current: 'course', actionHtml: '<a class="btn btn-primary" href="/#classes">免费学习</a>' })}
  <main class="container course-main">
    <section class="card course-hero">
      <span class="tag-pill">新人第一课 · 音频课</span>
      <h1>${escapeHtml(title)}</h1>
      <p class="course-subtitle">${escapeHtml(subtitle)}</p>
      <div class="course-meta">
        <span>讲师：链客云光哥</span>
        <span>大健康AI+私域</span>
        <span>时长约 ${escapeHtml(duration)}</span>
        <span>免费收听</span>
      </div>
    </section>

    ${playerHtml}

    <section class="course-intro">
      <h2>这一课讲什么</h2>
      <p>${escapeHtml(intro)}</p>
      <div class="outline-grid">${outlineHtml}
      </div>
    </section>

    <section class="card course-next">
      <h2 class="outline-head">听完之后，下一步怎么走</h2>
      <p class="muted">先免费学习，再了解产品资料与体验规则，结合自己的时间与预算判断是否适合继续。想参加线上公开课或咨询产品体验安排，可以添加官方微信${wechatId ? ` ${escapeHtml(wechatName)}（${escapeHtml(wechatId)}）` : ''}，备注「免费学习」。</p>
      <div class="row mt-4">
        <a class="btn btn-primary" href="/#classes" data-track="cta_click" data-track-label="音频课页免费学习">免费学习</a>
        <a class="btn" href="/insights" data-track="article_click" data-track-label="音频课页知识库">看实操知识库</a>
      </div>
    </section>
  </main>
  ${renderSiteFooter(settings, { current: 'course' })}
  ${SITE_ANALYTICS_SCRIPT}
  ${SITE_CHROME_SCRIPT}
  <script>
    if (window.lkyPageview) window.lkyPageview('新人第一课音频课');
    function copyWechatId() {
      var id = ${JSON.stringify(wechatId)};
      if (!id) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(id).then(function () { alert('微信号已复制：' + id); });
      } else {
        prompt('长按复制微信号', id);
      }
    }
    (function () {
      var audio = document.getElementById('courseAudio');
      if (!audio) return;
      var playBtn = document.getElementById('playBtn');
      var playIcon = document.getElementById('playIcon');
      var pauseIcon = document.getElementById('pauseIcon');
      var progress = document.getElementById('progress');
      var currentTimeEl = document.getElementById('currentTime');
      var totalTimeEl = document.getElementById('totalTime');
      var resumeHint = document.getElementById('resumeHint');
      var POS_KEY = 'zhixun_course_pos_v1';
      var dragging = false;
      var trackedPlay = false;
      var lastSaved = 0;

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
        syncUi();
        if (!trackedPlay) {
          trackedPlay = true;
          if (window.lkyTrack) window.lkyTrack('audio_play', document.title);
        }
      });
      audio.addEventListener('pause', function () { syncUi(); savePos(true); });
      audio.addEventListener('ended', function () {
        syncUi(); savePos(true);
        try { localStorage.removeItem(POS_KEY); } catch (e) {}
        if (window.lkyTrack) window.lkyTrack('audio_ended', document.title);
      });
      audio.addEventListener('timeupdate', function () { syncUi(); savePos(false); });
      audio.addEventListener('loadedmetadata', function () {
        syncUi();
        var saved = 0;
        try { saved = Number(localStorage.getItem(POS_KEY) || 0); } catch (e) {}
        if (saved > 5 && audio.duration && saved < audio.duration - 10) {
          audio.currentTime = saved;
          resumeHint.textContent = '上次听到 ' + fmt(saved) + '，已为你续播到这里。';
          syncUi();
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
        syncUi();
      });
      document.getElementById('backBtn').addEventListener('click', function () {
        audio.currentTime = Math.max(0, audio.currentTime - 15); syncUi();
      });
      document.getElementById('fwdBtn').addEventListener('click', function () {
        if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);
        syncUi();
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
            title: ${JSON.stringify(title)},
            artist: '链客云光哥',
            album: '大健康AI+私域 · 新人第一课'
          });
          navigator.mediaSession.setActionHandler('play', function () { audio.play(); });
          navigator.mediaSession.setActionHandler('pause', function () { audio.pause(); });
          navigator.mediaSession.setActionHandler('seekbackward', function () {
            audio.currentTime = Math.max(0, audio.currentTime - 15);
          });
          navigator.mediaSession.setActionHandler('seekforward', function () {
            if (audio.duration) audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);
          });
          navigator.mediaSession.setActionHandler('seekto', function (details) {
            if (details && typeof details.seekTime === 'number') audio.currentTime = details.seekTime;
          });
        } catch (e) {}
      }
      syncUi();
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderCoursePage, safeAudioUrl, DEFAULT_TITLE, DEFAULT_DURATION };
