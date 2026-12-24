// 排期文章到点上线后，自动推送给百度「普通收录」。
// 后台手动保存的文章由 server.js 的 notifyBaidu 推送，这里只管 content-articles 里的排期文章。
const path = require('path');
const fs = require('fs');
const store = require('./store');
const geo = require('./geo');
const { submitUrls } = require('./baidu-submit');
const { CONTENT_ARTICLES } = require('./content-articles');

const STATE_FILE = path.join(store.DATA_DIR, 'baidu-auto-push.json');
const DAY = 24 * 60 * 60 * 1000;
const RETRY_AFTER = 60 * 60 * 1000; // 失败后隔 1 小时再试，避免消耗配额
const MAX_AGE = 7 * DAY;            // 超过 7 天仍失败就放弃，靠 sitemap 发现

function readState() {
  try {
    const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    return state && typeof state === 'object' && state.pushed ? state : null;
  } catch { return null; }
}

function writeState(state) {
  const tmp = `${STATE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}

function failureText(outcome) {
  const raw = String(outcome.error || '');
  if (/over quota/i.test(raw)) return '今天的提交额度已用完';
  if (/token/i.test(raw)) return 'Token 不正确，请重新复制';
  if (/site/i.test(raw)) return '百度不认可这个站点，请确认已验证 https 站点';
  if (outcome.submitted) return '百度没有接收这个网址';
  if (outcome.status) return `百度返回错误 ${outcome.status}`;
  return '暂时连不上百度';
}

let running = false;

// 每次最多推送一篇，返回本次结果；没有要推送的返回 null。
async function pushDueArticle({ token, now = Date.now(), fetchImpl, logger = console } = {}) {
  if (!token || running) return null;
  running = true;
  try {
    const articles = store.getArticles(now); // 没有访客时也会按时上线
    const live = new Map(articles.filter(a => a.status === 'published').map(a => [a.slug, a]));
    const due = CONTENT_ARTICLES.filter(a => Date.parse(a.createdAt) <= now);
    let state = readState();
    if (!state) {
      // 首次启用：旧文章不补推（多数已手动提交过，重复提交会被下调配额），只推最近一天内的
      state = { pushed: {} };
      for (const a of due) if (now - Date.parse(a.createdAt) >= DAY) state.pushed[a.slug] = 'skipped';
      writeState(state);
    }
    const last = state.last;
    const tokenTail = token.slice(-4);
    if (last && !last.ok && last.tokenTail === tokenTail && now - Date.parse(last.at) < RETRY_AFTER) return null;
    const next = due.find(a => !state.pushed[a.slug] && live.has(a.slug) && now - Date.parse(a.createdAt) < MAX_AGE);
    if (!next) return null;

    const base = geo.baseUrl(store.getSettings());
    const outcome = await submitUrls({ site: geo.baiduSite(base), token, urls: [`${base}/insights/${next.slug}`], fetchImpl, logger });
    const ok = Boolean(outcome.submitted && outcome.result && Number(outcome.result.success) > 0);
    const at = new Date(now).toISOString();
    if (ok) state.pushed[next.slug] = at;
    state.last = { at, slug: next.slug, title: live.get(next.slug).title, ok, message: ok ? '成功' : failureText(outcome), tokenTail };
    writeState(state);
    return state.last;
  } finally {
    running = false;
  }
}

// 给后台显示用，不含 Token 信息
function lastPush() {
  const state = readState();
  if (!state || !state.last) return null;
  const { at, title, ok, message } = state.last;
  return { at, title, ok, message };
}

module.exports = { pushDueArticle, lastPush, STATE_FILE };
