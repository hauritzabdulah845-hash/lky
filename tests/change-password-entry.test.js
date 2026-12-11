const { test } = require('node:test');
const assert = require('node:assert');
const { renderAdminPage } = require('../views/admin');

test('修改密码入口显眼：侧边栏独立菜单 + 顶栏按钮', () => {
  const html = renderAdminPage({ siteTitle: '测试站' });
  // 侧边栏「站点」分组下独立菜单项，带锁图标，点击切到改密标签页
  assert.match(html, /id="navPassword" onclick="switchTab\('password', this\)"/);
  const siteGroup = html.indexOf('>站点</div>');
  const navPassword = html.indexOf('id="navPassword"');
  assert.ok(siteGroup !== -1 && navPassword > siteGroup, '修改密码菜单应在站点分组下');
  // 顶栏按钮同样直达，并同步高亮侧边栏菜单
  assert.match(html, /onclick="switchTab\('password', document\.getElementById\('navPassword'\)\)"/);
  assert.ok((html.match(/修改密码/g) || []).length >= 3, '侧边栏、顶栏、页面标题都应出现修改密码');
});

test('改密区是独立标签页，不再埋在站点配置页底部', () => {
  const html = renderAdminPage({ siteTitle: '测试站' });
  const settingsStart = html.indexOf('id="tab-settings"');
  const settingsEnd = html.indexOf('id="tab-geo"');
  const passwordStart = html.indexOf('id="tab-password"');
  assert.ok(passwordStart !== -1, '应有独立改密标签页');
  const settingsHtml = html.slice(settingsStart, settingsEnd);
  assert.ok(!settingsHtml.includes('chgCurrent'), '站点配置页不应再含改密表单');
  const passwordHtml = html.slice(passwordStart);
  for (const id of ['chgCurrent', 'chgNew', 'chgConfirm']) {
    assert.ok(passwordHtml.includes(`id="${id}"`), `改密页应含 ${id}`);
    assert.ok(passwordHtml.includes(`togglePass('${id}'`), `${id} 应有眼睛切换`);
  }
  assert.ok(passwordHtml.includes('确认修改密码'));
  // 切到改密页自动聚焦当前密码框
  assert.match(html, /id === 'password'\) document\.getElementById\('chgCurrent'\)\.focus\(\)/);
});

test('改密口径不变：验旧+确认、当前密码不明文展示', () => {
  const html = renderAdminPage({ siteTitle: '测试站' });
  assert.ok(html.includes('需验证当前密码'));
  assert.ok(html.includes("fetch('/api/admin/change-password'") || html.includes('/api/admin/change-password'));
  assert.ok(!html.includes('默认初始密码'));
  // 三个改密框均为 password 类型且无预填值
  for (const id of ['chgCurrent', 'chgNew', 'chgConfirm']) {
    const m = html.match(new RegExp(`<input id="${id}"[^>]*>`));
    assert.ok(m, id);
    assert.match(m[0], /type="password"/);
    assert.ok(!/value=/.test(m[0]), `${id} 不应预填明文`);
  }
});
