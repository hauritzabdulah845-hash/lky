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

test('https 站点按百度后台显示的地址提交，site 带 https://', () => {
  const urls = ['https://lky.zhixunsys.cn/insights/example'];
  const request = baidu.buildBaiduRequest('https://lky.zhixunsys.cn', token, urls);
  assert.equal(request.endpoint, `http://data.zz.baidu.com/urls?site=https://lky.zhixunsys.cn&token=${token}`);
  assert.equal(baidu.buildBaiduRequest('https://lky.zhixunsys.cn', token, ['https://elsewhere.example/']), null);
  assert.equal(baidu.buildBaiduRequest('https://lky.zhixunsys.cn&x=1', token, urls), null);
  const { baiduSite } = require('../lib/geo');
  assert.equal(baiduSite('https://lky.zhixunsys.cn'), 'https://lky.zhixunsys.cn');
  assert.equal(baiduSite('http://lky.zhixunsys.cn'), 'lky.zhixunsys.cn');
});

test('百度报站点错误时换一种 site 写法再试一次，其他错误不重试', async () => {
  const run = async messages => {
    const sites = [];
    const outcome = await baidu.submitUrls({
      site: 'https://lky.zhixunsys.cn', token, urls: ['https://lky.zhixunsys.cn/'], logger: { info() {}, warn() {} },
      fetchImpl: async url => {
        sites.push(new URL(url).searchParams.get('site'));
        const message = messages.shift();
        return message ? { ok: false, status: 400, json: async () => ({ error: 400, message }) } : { ok: true, status: 200, json: async () => ({ success: 1 }) };
      }
    });
    return { sites, ok: outcome.submitted };
  };
  assert.deepEqual(await run(['site init fail']), { sites: ['https://lky.zhixunsys.cn', 'lky.zhixunsys.cn'], ok: true });
  assert.deepEqual(await run(['over quota']), { sites: ['https://lky.zhixunsys.cn'], ok: false });
});
