const test = require('node:test');
const assert = require('node:assert/strict');
const { renderSiteFooter } = require('../views/chrome');

const settings = { siteTitle: '链客云', companyName: '智讯网络科技有限公司', wechatId: 'WX1', wechatName: '链客云光哥' };

test('页脚顺序：品牌 → 栏目 → 联系方式 → 说明 → 备案', () => {
  const html = renderSiteFooter({ ...settings, companyAddress: '示例路1号', icpNumber: '示例ICP备00000000号-1', contactPhone: '123 456', contactEmail: 'a@example.com' }, { current: 'course' });
  const order = ['class="brand-mark"', '运营主体：', '网站栏目', '联系我们', '官方微信：', '联系电话：', '联系邮箱：', '地址：', '说明：', '© 2026', '示例ICP备'].map(t => html.indexOf(t));
  assert.ok(order.every(i => i >= 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.deepEqual([...html.matchAll(/<a href="(\/[a-z]*)"/g)].map(m => m[1]), ['/', '/course', '/insights', '/download', '/privacy']);
  assert.ok(html.includes('href="/course" aria-current="page"'));
  assert.ok(html.includes('href="https://beian.miit.gov.cn/"'), '备案号链接到工信部备案系统');
});

test('没填的联系方式和备案号不占位', () => {
  const html = renderSiteFooter(settings);
  for (const text of ['联系电话', '联系邮箱', '地址：', 'beian.miit.gov.cn']) assert.ok(!html.includes(text), text);
  const bare = renderSiteFooter({ ...settings, wechatId: '' });
  assert.ok(!bare.includes('联系我们'), '没有任何联系方式时不显示空栏');
});
