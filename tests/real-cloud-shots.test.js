const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

// 四张界面图必须是智讯云播 H5 新版真实截图（内嵌 JPEG），不再是矢量示意图
for (const name of ['live-control', 'script-rewrite', 'voice-clone', 'danmaku']) {
  test(`真实截图 ${name}.svg 内嵌 JPEG 且体积合理`, () => {
    const svg = fs.readFileSync(path.join(__dirname, '..', 'public', 'shots', name + '.svg'), 'utf8');
    assert.ok(svg.includes('智讯云播 H5 新版界面真实截图'), name);
    assert.ok(svg.includes('data:image/jpeg;base64,/9j/'), name + ' 应内嵌真实 JPEG 截图');
    assert.ok(svg.length > 30000 && svg.length < 160000, name + ' 体积 ' + svg.length);
    assert.ok(!svg.includes('<text'), name + ' 不应再是矢量示意文字图');
  });
}
