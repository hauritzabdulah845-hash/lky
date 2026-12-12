// 智讯云播最新版本信息：服务端动态拉 live.bfjzs.com/api/app/version
// 缓存 10 分钟 + 超时回退，页面不写死版本号，APK 按钮直链最新包。
const VERSION_API = 'https://live.bfjzs.com/api/app/version';
const OFFICIAL_DOWNLOAD_URL = 'https://live.bfjzs.com/download';
const CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 2500;

// 拉不到最新包时回退官方下载页（永远指向最新版），不写死某个 APK 地址
const FALLBACK = {
  ok: false,
  versionName: '',
  versionCode: 0,
  apkUrl: OFFICIAL_DOWNLOAD_URL,
  officialUrl: OFFICIAL_DOWNLOAD_URL
};

let cache = { at: 0, value: null };

function parseAppVersion(payload) {
  const data = payload && typeof payload === 'object' ? payload.data : null;
  if (!data || data.enabled === false) return null;
  const apkUrl = String(data.apkUrl || '');
  // 只接受官方域名 HTTPS 直链，防止接口被篡改后把下载按钮指到别处
  if (!/^https:\/\/live\.bfjzs\.com\/[^\s"'<>]+$/.test(apkUrl)) return null;
  return {
    ok: true,
    versionName: String(data.versionName || '').slice(0, 32),
    versionCode: Number(data.versionCode) || 0,
    apkUrl,
    officialUrl: OFFICIAL_DOWNLOAD_URL
  };
}

async function getAppVersion(fetchImpl) {
  const now = Date.now();
  if (cache.value && now - cache.at < CACHE_TTL_MS) return cache.value;
  const doFetch = fetchImpl || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) return cache.value || FALLBACK;
  try {
    const res = await doFetch(VERSION_API, {
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
        ? AbortSignal.timeout(FETCH_TIMEOUT_MS)
        : undefined,
      headers: { accept: 'application/json' }
    });
    if (!res || !res.ok) throw new Error('version api not ok');
    const parsed = parseAppVersion(await res.json());
    if (!parsed) throw new Error('version api payload invalid');
    cache = { at: now, value: parsed };
    return parsed;
  } catch {
    // 失败回退：有旧缓存用旧缓存（仍是直链），没有就回官方下载页；
    // 不更新缓存时间，下次请求会重试
    return cache.value || FALLBACK;
  }
}

function _resetCacheForTest() {
  cache = { at: 0, value: null };
}

module.exports = { getAppVersion, parseAppVersion, FALLBACK, VERSION_API, OFFICIAL_DOWNLOAD_URL, _resetCacheForTest };
