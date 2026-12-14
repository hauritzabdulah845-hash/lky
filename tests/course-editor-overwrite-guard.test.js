const { test } = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');

const { renderAdminPage } = require('../views/admin');
const html = renderAdminPage({ siteTitle: '测试站' });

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

// 用假 DOM 真实执行课程编辑器函数，验证防误覆盖行为
function makeEditor(courses) {
  const elements = {};
  const el = id => elements[id] || (elements[id] = {
    id, value: '', textContent: '', innerHTML: '', className: '', style: {},
    pause() {}, load() {}, removeAttribute() {}, focus() {}, scrollIntoView() {}
  });
  const calls = [];
  const ctx = {
    console,
    field: el,
    document: {
      getElementById: el,
      querySelector: () => el('coursesTbody')
    },
    esc: v => String(v == null ? '' : v),
    toast: () => {},
    alert: msg => calls.push(['alert', msg]),
    confirm: () => ctx.confirmResult,
    confirmResult: true,
    switchTab: () => {},
    renderSlideAdmin: () => {},
    api: async (url, opts) => {
      calls.push(['api', url, opts]);
      if (url === '/api/admin/courses' && (!opts || !opts.method)) return courses;
      if (url === '/api/admin/courses' && opts.method === 'POST') {
        const payload = JSON.parse(opts.body);
        return { ok: true, course: { id: payload.id || 'new-id', title: payload.title, series: payload.series, published: true, slides: [] } };
      }
      return { ok: true };
    }
  };
  vm.createContext(ctx);
  const code = [
    'let coursesCache = [];',
    'let courseEditorOriginalTitle = "";',
    'let courseEditorInitialized = false;',
    extractFn('loadCourses'),
    extractFn('stopPreview'),
    extractFn('configurePreview'),
    extractFn('renderCourses'),
    extractFn('fillCourseEditor'),
    extractFn('resetCourseEditor'),
    extractFn('newCourse'),
    extractFn('editCourse'),
    extractFn('saveCourse')
  ].join('\n');
  vm.runInContext(code, ctx);
  return { ctx, el, calls };
}

const seed = [
  { id: 'c1', title: '新人第一课', series: '新人课程', published: true, slides: [] },
  { id: 'c2', title: '新人第二课', series: '新人课程', published: true, slides: [] }
];

test('首次进入课程管理是空白新增状态，不自动装入第一课', async () => {
  const { ctx, el } = makeEditor(seed);
  await ctx.loadCourses();
  assert.strictEqual(el('courseId').value, '');
  assert.strictEqual(el('courseTitle').value, '');
  assert.strictEqual(el('courseEditorHeading').textContent, '新增课程');
  assert.strictEqual(el('courseSaveBtn').textContent, '保存新课程');
  assert.ok(el('courseEditorState').textContent.includes('不会覆盖已有课程'));
});

test('点编辑才进入编辑状态，按钮与状态条明确在改哪一节', async () => {
  const { ctx, el } = makeEditor(seed);
  await ctx.loadCourses();
  ctx.editCourse('c1');
  assert.strictEqual(el('courseId').value, 'c1');
  assert.strictEqual(el('courseSaveBtn').textContent, '保存修改（新人第一课）');
  assert.ok(el('courseEditorState').textContent.includes('正在修改已有课程《新人第一课》'));
});

test('编辑已有课程改了标题，保存前确认，取消则不保存', async () => {
  const { ctx, el, calls } = makeEditor(seed);
  await ctx.loadCourses();
  ctx.editCourse('c1');
  el('courseTitle').value = '新人第三课';
  ctx.confirmResult = false;
  calls.length = 0;
  await ctx.saveCourse();
  assert.strictEqual(calls.filter(c => c[0] === 'api').length, 0, '取消确认后不应调用保存接口');

  ctx.confirmResult = true;
  await ctx.saveCourse();
  const post = calls.find(c => c[0] === 'api' && c[2] && c[2].method === 'POST');
  assert.ok(post, '确认后应保存');
  assert.strictEqual(JSON.parse(post[2].body).id, 'c1');
});

test('确认文案明确提示覆盖与新增一节入口', () => {
  assert.ok(html.includes('保存会覆盖它的内容；如果想新增一节，请先点「+ 新增一节」。确定覆盖吗？'));
  assert.ok(!html.includes('fillCourseEditor(coursesCache[0])'), '不得再自动装入第一课');
});

test('新增模式保存不带 id，保存后提示已保存并强化新增一节按钮', async () => {
  const { ctx, el, calls } = makeEditor(seed);
  await ctx.loadCourses();
  el('courseTitle').value = '新人第三课';
  await ctx.saveCourse();
  const post = calls.find(c => c[0] === 'api' && c[2] && c[2].method === 'POST');
  assert.ok(post);
  assert.strictEqual(JSON.parse(post[2].body).id, undefined, '新增保存不应带已有课程 id');
  assert.ok(el('courseSaveState').textContent.includes('已保存《新人第三课》'));
  assert.ok(el('courseSaveState').textContent.includes('请点「+ 新增一节」'));
  assert.ok(el('courseNewBtn').className.includes('btn-primary'), '保存后新增一节按钮应醒目');
});

test('保存后点新增一节回到空白新增状态', async () => {
  const { ctx, el } = makeEditor(seed);
  await ctx.loadCourses();
  ctx.editCourse('c2');
  ctx.newCourse();
  assert.strictEqual(el('courseId').value, '');
  assert.strictEqual(el('courseTitle').value, '');
  assert.strictEqual(el('courseSaveBtn').textContent, '保存新课程');
});

test('新增课程默认保存草稿并传递指定位置', async () => {
  const { ctx, el, calls } = makeEditor(seed);
  await ctx.loadCourses();
  el('courseTitle').value = '插入课程';
  el('insertAt').value = '2';
  await ctx.saveCourse();
  const payload = JSON.parse(calls.find(c => c[2]?.method === 'POST')[2].body);
  assert.equal(payload.published, false);
  assert.equal(payload.position, 2);
});
