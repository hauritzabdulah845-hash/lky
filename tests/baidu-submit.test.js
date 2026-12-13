const { test } = require('node:test');
const assert = require('node:assert/strict');
const baidu = require('../lib/baidu-submit');

const token = 'a1b2c3d4e5f6g7h8';

test('百度推送 Token 格式与请求网址校验', () => {
  assert.equal(baidu.isValidBaiduToken(token), true);
  assert.equal(baidu.isValidBaiduToken('too-short'), false);
  assert.equal(baidu.isValidBaiduToken('token-with-symbol!'), false);

  const request = baidu.buildBaiduRequest('lky.zhixunsys.cn', token, [
    'https://lky.zhixunsys.cn/insights/example',
    'https://lky.zhixunsys.cn/insights/example'
  ]);
  assert.ok(request);
  assert.equal(request.body, 'https://lky.zhixunsys.cn/insights/example');
  const endpoint = new URL(request.endpoint);
  assert.equal(endpoint.hostname, 'data.zz.baidu.com');
  assert.equal(endpoint.searchParams.get('site'), 'lky.zhixunsys.cn');
  assert.equal(endpoint.searchParams.get('token'), token);
  assert.equal(baidu.buildBaiduRequest('lky.zhixunsys.cn', token, ['https://elsewhere.example/']), null);
  assert.equal(baidu.buildBaiduRequest('lky.zhixunsys.cn', token, ['javascript:alert(1)']), null);
});

test('百度 API 通过 POST 逐行提交网址并解析配额响应', async () => {
  let sent;
  const result = await baidu.submitUrls({
    site: 'lky.zhixunsys.cn',
    token,
    urls: ['https://lky.zhixunsys.cn/', 'https://lky.zhixunsys.cn/insights/example'],
    fetchImpl: async (url, init) => {
      sent = { url, init };
      return { ok: true, status: 200, json: async () => ({ success: 2, remain: 99 }) };
    },
    logger: { info() {}, warn() {} }
  });
  assert.deepEqual(result, { submitted: true, status: 200, result: { success: 2, remain: 99 } });
  assert.equal(sent.init.method, 'POST');
  assert.equal(sent.init.headers['Content-Type'], 'text/plain; charset=utf-8');
  assert.equal(sent.init.body, 'https://lky.zhixunsys.cn/\nhttps://lky.zhixunsys.cn/insights/example');
});

test('百度 API 单次请求最多 2000 个不同网址', () => {
  const tooMany = Array.from({ length: 2001 }, (_, i) => `https://lky.zhixunsys.cn/p/${i}`);
  assert.equal(baidu.buildBaiduRequest('lky.zhixunsys.cn', token, tooMany), null);
});
