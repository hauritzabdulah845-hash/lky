const BAIDU_PUSH_ENDPOINT = 'http://data.zz.baidu.com/urls';
const MAX_URLS_PER_REQUEST = 2000;

function isValidBaiduToken(token) {
  return typeof token === 'string' && /^[A-Za-z0-9]{16}$/.test(token);
}

function buildBaiduRequest(site, token, urls) {
  if (typeof site !== 'string' || !/^[A-Za-z0-9.-]+(?::\d+)?$/.test(site) || !isValidBaiduToken(token)) return null;
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > MAX_URLS_PER_REQUEST) return null;
  const clean = [...new Set(urls.filter(url => typeof url === 'string').map(url => url.trim()).filter(Boolean))];
  if (clean.length === 0 || clean.length > MAX_URLS_PER_REQUEST) return null;
  const expectedHost = site.toLowerCase();
  for (const value of clean) {
    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.host.toLowerCase() !== expectedHost) return null;
    } catch {
      return null;
    }
  }
  const endpoint = new URL(BAIDU_PUSH_ENDPOINT);
  endpoint.searchParams.set('site', site);
  endpoint.searchParams.set('token', token);
  return { endpoint: endpoint.toString(), body: clean.join('\n'), urls: clean };
}

async function submitUrls({ site, token, urls, fetchImpl = globalThis.fetch, logger = console } = {}) {
  const request = buildBaiduRequest(site, token, urls);
  if (!request) return { submitted: false, reason: 'invalid-request' };
  if (typeof fetchImpl !== 'function') return { submitted: false, reason: 'fetch-unavailable' };
  try {
    const response = await fetchImpl(request.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: request.body,
      signal: AbortSignal.timeout(5000)
    });
    let result = {};
    try { result = await response.json(); } catch {}
    if (!response.ok) {
      if (logger && typeof logger.warn === 'function') logger.warn(`[baidu-submit] 百度普通收录推送失败：HTTP ${response.status}`);
      return { submitted: false, status: response.status };
    }
    if (logger && typeof logger.info === 'function') {
      logger.info(`[baidu-submit] 百度已接收 ${Number(result.success) || 0}/${request.urls.length} 条链接；剩余配额 ${Number(result.remain) || 0}`);
    }
    return { submitted: true, status: response.status, result };
  } catch (error) {
    if (logger && typeof logger.warn === 'function') {
      logger.warn(`[baidu-submit] 百度推送暂不可用：${error && error.message ? error.message : '网络错误'}`);
    }
    return { submitted: false, reason: 'network-error' };
  }
}

module.exports = {
  BAIDU_PUSH_ENDPOINT,
  MAX_URLS_PER_REQUEST,
  isValidBaiduToken,
  buildBaiduRequest,
  submitUrls
};
