const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { renderAdminPage } = require('../views/admin');
const html = renderAdminPage({ siteTitle: '测试站' });

// 提取后台内联脚本中的错误处理函数，真实执行验证人话提示
function extractFn(name) {
  let start = html.indexOf('function ' + name);
  assert.ok(start >= 0, '后台脚本应包含 ' + name);
  if (html.slice(start - 6, start) === 'async ') start -= 6;
  let depth = 0;
  for (let i = html.indexOf('{', start); i < html.length; i++) {
    if (html[i] === '{') depth++;
    if (html[i] === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error('无法提取 ' + name);
}

const httpErrorMessage = eval('(' + extractFn('httpErrorMessage') + ')');
const readJsonResponse = eval('(' + extractFn('readJsonResponse') + ')');

test('413 非 JSON 响应给出 Nginx 上传上限人话提示', () => {
  const msg = httpErrorMessage(413);
  assert.ok(msg.includes('文件超过服务器上传上限'));
  assert.ok(msg.includes('client_max_body_size 130m'));
  assert.ok(!msg.includes('Unexpected token'));
});

test('其他状态码显示状态码与重试指引，不露原始解析错误', () => {
  const msg = httpErrorMessage(502);
  assert.ok(msg.includes('上传失败（状态码 502）'));
  assert.ok(msg.includes('请检查网络或服务器配置后重试'));
});

test('HTML 错误页响应被识别为非 JSON，不抛解析错误', async () => {
  const res = {
    headers: { get: () => 'text/html' },
    json: async () => { throw new SyntaxError("Unexpected token '<'"); }
  };
  assert.strictEqual(await readJsonResponse(res), null);
});

test('正常 JSON 响应照常解析', async () => {
  const res = {
    headers: { get: () => 'application/json; charset=utf-8' },
    json: async () => ({ ok: true })
  };
  assert.deepStrictEqual(await readJsonResponse(res), { ok: true });
});

test('后台脚本不再有绕过安全解析的直接 res.json()', () => {
  const occurrences = html.split('res.json()').length - 1;
  assert.strictEqual(occurrences, 1, '只允许 readJsonResponse 内部一处 res.json()');
  assert.ok(html.includes('if (res.status === 401)'), '401 跳登录逻辑保留');
});

test('DEPLOY.md 写明 Nginx 大文件上传必备配置', () => {
  const deploy = fs.readFileSync(path.join(__dirname, '..', 'DEPLOY.md'), 'utf8');
  assert.ok(deploy.includes('client_max_body_size 130m;'));
  assert.ok(deploy.includes('proxy_read_timeout'));
  assert.ok(deploy.includes('proxy_send_timeout'));
  assert.ok(deploy.includes('nginx -t && nginx -s reload'));
});
