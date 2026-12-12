const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { renderMarkdown } = require('../lib/markdown');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('栅格使用 minmax(0,1fr) 防撑破', () => {
  for (const f of ['views/design.js','views/home.js','views/insights.js','views/admin.js']) {
    assert.ok(!/grid-template-columns:[^;}]*\b1fr 1fr\b/.test(read(f)), f);
  }
  assert.match(read('views/insights.js'), /minmax\(min\(240px,100%\),1fr\)/);
});

test('知识库统一顶栏小屏收进菜单、nav 用 min-height', () => {
  const s = read('views/insights.js');
  assert.match(s, /\.nav-inner \{ min-height:60px/);
  assert.match(s, /renderSiteHeader\(settings, \{ current: 'insights' \}\)/);
  assert.match(s, /renderSiteFooter\(settings, \{ current: 'insights' \}\)/);
});

test('后台 main min-width:0、表格 scroll-x、登录框边距', () => {
  const s = read('views/admin.js');
  assert.match(s, /\.main \{[^}]*min-width:0/);
  assert.match(s, /<div class="scroll-x"><table id="refTable">/);
  assert.match(s, /<div class="scroll-x"><table id="pageTable">/);
  assert.match(s, /#loginBox \{\s*\n?\s*width:calc\(100% - 32px\)/);
});

test('Markdown 文章图片渲染且仅允许 https/站内路径', () => {
  assert.match(renderMarkdown('![示意图](/uploads/a.png)'), /<img class="md-img" src="\/uploads\/a\.png" alt="示意图" loading="lazy" \/>/);
  assert.match(renderMarkdown('![x](https://example.com/a.jpg)'), /<img class="md-img" src="https:\/\/example\.com\/a\.jpg"/);
  assert.ok(!renderMarkdown('![x](javascript:alert(1))').includes('<img'));
});
