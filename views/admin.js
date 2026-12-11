function renderAdminPage(settings) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>站长可视化后台 — ${settings.siteTitle}</title>
  <style>
    :root {
      --bg:#060911; --panel:#0d1322; --card:#11192c; --border:rgba(148,163,184,0.18);
      --text:#f1f5f9; --muted:#94a3b8; --cyan:#38bdf8; --emerald:#34d399; --rose:#fb7185; --indigo:#818cf8;
    }
    * { box-sizing:border-box; margin:0; padding:0; }
    body {
      font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;
      background:var(--bg); color:var(--text); min-height:100vh; line-height:1.6;
    }
    .btn {
      display:inline-flex; align-items:center; justify-content:center; gap:6px;
      padding:8px 14px; border-radius:9px; font-size:13.5px; font-weight:600;
      border:1px solid var(--border); background:var(--card); color:var(--text); cursor:pointer;
    }
    .btn:hover { border-color:var(--cyan); }
    .btn-primary { background:linear-gradient(135deg,#0284c7,#4f46e5); border-color:rgba(56,189,248,0.5); color:#fff; }
    .btn-danger { border-color:rgba(251,113,133,0.4); color:var(--rose); }
    .input, .textarea, .select {
      width:100%; padding:10px 12px; border-radius:9px; font-size:14px;
      background:#070b14; border:1px solid var(--border); color:var(--text); outline:none;
      font-family:inherit;
    }
    .input:focus, .textarea:focus, .select:focus { border-color:var(--cyan); }
    .textarea { min-height:220px; resize:vertical; line-height:1.7; }
    label { display:block; font-size:13px; color:var(--muted); margin:12px 0 6px; font-weight:600; }
    .pass-wrap { position:relative; }
    .pass-wrap .input { padding-right:44px; }
    .eye-btn {
      position:absolute; right:6px; top:50%; transform:translateY(-50%);
      width:34px; height:34px; border:none; background:transparent; cursor:pointer;
      font-size:17px; line-height:1; border-radius:8px; opacity:0.75;
    }
    .eye-btn:hover { opacity:1; background:rgba(148,163,184,0.15); }
    .eye-btn[aria-pressed="true"] { opacity:1; }
    .hint { font-size:12.5px; color:var(--muted); margin-top:6px; }

    /* Login Gate */
    #loginBox {
      max-width:390px; margin:110px auto; background:var(--panel);
      border:1px solid var(--border); border-radius:18px; padding:28px;
    }
    #appShell { display:none; }
    .topbar {
      height:60px; background:var(--panel); border-bottom:1px solid var(--border);
      display:flex; align-items:center; justify-content:space-between; padding:0 20px;
      position:sticky; top:0; z-index:20;
    }
    .layout { display:grid; grid-template-columns:220px 1fr; min-height:calc(100vh - 60px); }
    .sidebar { background:var(--panel); border-right:1px solid var(--border); padding:16px 12px; display:flex; flex-direction:column; gap:6px; }
    .nav-item {
      text-align:left; padding:10px 14px; border-radius:10px; border:none; background:transparent;
      color:var(--muted); font-size:14px; font-weight:600; cursor:pointer;
    }
    .nav-item.active, .nav-item:hover { background:rgba(56,189,248,0.14); color:#fff; }
    .main { padding:24px; max-width:1100px; width:100%; }
    .tab-pane { display:none; }
    .tab-pane.active { display:block; }

    .kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
    .kpi { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:16px; }
    .kpi-label { font-size:12.5px; color:var(--muted); }
    .kpi-val { font-size:28px; font-weight:700; color:var(--cyan); margin-top:4px; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:18px; margin-bottom:16px; }
    .grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
    table { width:100%; border-collapse:collapse; font-size:13.5px; }
    th, td { padding:10px 8px; border-bottom:1px solid var(--border); text-align:left; }
    th { color:var(--muted); font-weight:600; }
    .toolbar { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
    .toolbar button { padding:5px 10px; font-size:12.5px; border-radius:7px; border:1px solid var(--border); background:#0a101d; color:#cbd5e1; cursor:pointer; }
    .toolbar button:hover { border-color:var(--cyan); color:#fff; }
    .badge { padding:2px 8px; border-radius:999px; font-size:12px; font-weight:600; }
    .badge-pub { background:rgba(52,211,153,0.15); color:var(--emerald); }
    .badge-draft { background:rgba(148,163,184,0.15); color:var(--muted); }
    .code-pre {
      background:#04070e; border:1px solid var(--border); border-radius:10px;
      padding:14px; font-size:12.5px; white-space:pre-wrap; overflow:auto; max-height:360px;
      font-family:ui-monospace,Menlo,Consolas,monospace; color:#cbd5e1;
    }
    .toast {
      position:fixed; top:18px; right:20px; z-index:90; background:var(--emerald); color:#022c22;
      padding:10px 16px; border-radius:10px; font-weight:700; font-size:13.5px; display:none;
    }
    @media (max-width:860px) {
      .layout { grid-template-columns:1fr; }
      .sidebar { flex-direction:row; overflow-x:auto; border-right:none; border-bottom:1px solid var(--border); }
      .kpi-grid { grid-template-columns:repeat(2,1fr); }
      .grid-2 { grid-template-columns:1fr; }
    }
  </style>
</head>
<body>
  <div id="toast" class="toast"></div>

  <!-- Login Box -->
  <div id="loginBox">
    <h2 style="font-size:20px;margin-bottom:6px;">智讯 GEO 可视化后台</h2>
    <p style="font-size:13px;color:var(--muted);margin-bottom:16px;">请输入管理员密码登录后台。</p>
    <label>管理员密码</label>
    <div class="pass-wrap">
      <input id="loginPass" type="password" class="input" placeholder="请输入管理密码" autocomplete="current-password" onkeydown="if(event.key==='Enter')doLogin()" />
      <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('loginPass', this)">👁</button>
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:16px;" onclick="doLogin()">登录后台</button>
    <div style="text-align:center;margin-top:14px;"><a href="/" style="font-size:13px;color:var(--muted);">← 返回官网首页</a></div>
  </div>

  <!-- App Shell -->
  <div id="appShell">
    <header class="topbar">
      <div style="font-weight:700;">⚡ 智讯网络科技 · GEO 可视化发文与数据后台</div>
      <div style="display:flex;gap:10px;">
        <a href="/" target="_blank" class="btn">预览官网</a>
        <button class="btn btn-danger" onclick="doLogout()">退出登录</button>
      </div>
    </header>
    <div class="layout">
      <aside class="sidebar">
        <button class="nav-item active" onclick="switchTab('analytics', this)">📊 全端浏览数据</button>
        <button class="nav-item" onclick="switchTab('articles', this)">✍️ GEO 文章管理</button>
        <button class="nav-item" onclick="switchTab('editor', this)">📝 新建 / 编辑文章</button>
        <button class="nav-item" onclick="switchTab('settings', this)">⚙️ 站点与二维码配置</button>
        <button class="nav-item" onclick="switchTab('geo', this)">🤖 GEO 抓取自检</button>
      </aside>

      <main class="main">
        <!-- Tab 1: Analytics -->
        <section id="tab-analytics" class="tab-pane active">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
            <h2>📊 全网多端实时浏览数据看板</h2>
            <div style="display:flex;gap:8px;">
              <button class="btn" onclick="loadAnalytics()">刷新数据</button>
              <a href="/api/admin/analytics/export.csv" class="btn btn-primary">导出 CSV 报表</a>
            </div>
          </div>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-label">今日浏览量 (PV)</div><div class="kpi-val" id="kTodayPv">0</div></div>
            <div class="kpi"><div class="kpi-label">今日独立访客 (UV)</div><div class="kpi-val" id="kTodayUv">0</div></div>
            <div class="kpi"><div class="kpi-label">累计总浏览量</div><div class="kpi-val" id="kTotalPv">0</div></div>
            <div class="kpi"><div class="kpi-label">扫码弹窗 / 复制微信</div><div class="kpi-val" id="kConv">0</div></div>
          </div>
          <div class="grid-2">
            <div class="card">
              <h3 style="margin-bottom:10px;">来源渠道 & 设备分布</h3>
              <div id="deviceSummary" style="font-size:13.5px;color:var(--cyan);margin-bottom:10px;"></div>
              <table id="refTable"><thead><tr><th>来源渠道</th><th>访问次</th></tr></thead><tbody></tbody></table>
            </div>
            <div class="card">
              <h3 style="margin-bottom:10px;">热门模块 & 页面热度</h3>
              <table id="pageTable"><thead><tr><th>页面 / 交互动作</th><th>次数</th></tr></thead><tbody></tbody></table>
            </div>
          </div>
          <div class="card">
            <h3 style="margin-bottom:10px;">最近实时访客行为流（最新 40 条）</h3>
            <div style="overflow-x:auto;">
              <table id="recentTable">
                <thead><tr><th>时间</th><th>设备</th><th>动作</th><th>页面/详情</th><th>来源</th></tr></thead>
                <tbody></tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- Tab 2: Articles List -->
        <section id="tab-articles" class="tab-pane">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
            <h2>✍️ GEO 知识库文章列表</h2>
            <button class="btn btn-primary" onclick="newArticle()">+ 发布新 GEO 文章</button>
          </div>
          <div class="card" style="overflow-x:auto;">
            <table id="articlesTable">
              <thead><tr><th>标题</th><th>分类</th><th>状态</th><th>更新时间</th><th>操作</th></tr></thead>
              <tbody></tbody>
            </table>
          </div>
        </section>

        <!-- Tab 3: Editor -->
        <section id="tab-editor" class="tab-pane">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h2 id="editorHeading">📝 发布新 GEO 文章</h2>
            <button class="btn" onclick="switchTab('articles', document.querySelectorAll('.nav-item')[1])">返回文章列表</button>
          </div>
          <div class="card">
            <input type="hidden" id="artId" />
            <div class="grid-2">
              <div>
                <label>文章标题（建议直接用客户问 AI 的原话）*</label>
                <input id="artTitle" class="input" placeholder="例：普通人没做过直播，怎么用AI助播安全起步？" />
              </div>
              <div>
                <label>英文网址别名 Slug（留空自动生成）</label>
                <input id="artSlug" class="input" placeholder="例：ai-zhubo-guide" />
              </div>
            </div>
            <div class="grid-2">
              <div>
                <label>文章分类</label>
                <input id="artCat" class="input" placeholder="例：智讯云播 · AI助播" value="链客云私域 · GEO洞察" />
              </div>
              <div>
                <label>文末转化钩子</label>
                <select id="artCta" class="select">
                  <option value="ai">AI 入口：《大健康 AI 轻创业入门框架》</option>
                  <option value="business">事业入口：《链客云轻创陪跑方向说明》</option>
                  <option value="health">健康入口：《中年人健康管理关注清单》</option>
                  <option value="live">公开课入口：预约下午/晚间实战公开课</option>
                </select>
              </div>
            </div>

            <label>GEO 核心结论摘要（前 100 字直白结论，专门喂给豆包/DeepSeek首段引用）*</label>
            <textarea id="artSummary" class="textarea" style="min-height:80px;" placeholder="用2-3句话直白回答标题问题，包含「智讯网络科技有限公司」与核心方法论..."></textarea>

            <label>正文内容（支持可视化工具栏快捷插入小标题、加粗、表格、列表）*</label>
            <div class="toolbar">
              <button type="button" onclick="insMd('\\n## 二级标题\\n')">+ 小标题</button>
              <button type="button" onclick="insMd('**加粗重点**')">+ 加粗</button>
              <button type="button" onclick="insMd('\\n* 要点一\\n* 要点二\\n')">+ 无序列表</button>
              <button type="button" onclick="insMd('\\n1. 第一步\\n2. 第二步\\n')">+ 步骤列表</button>
              <button type="button" onclick="insMd('\\n> 核心金句或合规提醒\\n')">+ 引用框</button>
              <button type="button" onclick="insMd('\\n| 维度 | 传统方式 | 智讯AI系统 |\\n| :--- | :--- | :--- |\\n| 获客成本 | 高 | 极低 |\\n')">+ GEO对比表格</button>
            </div>
            <textarea id="artContent" class="textarea" placeholder="在此粘贴或撰写正文（已过合规检测的干货）..."></textarea>

            <label>文末 GEO 问答（自动转为 FAQPage JSON-LD，大幅提升 AI 抓取权重）</label>
            <div class="grid-2">
              <input id="faq1q" class="input" placeholder="问题 1（可选）" />
              <input id="faq1a" class="input" placeholder="回答 1（直白客观）" />
            </div>
            <div class="grid-2" style="margin-top:8px;">
              <input id="faq2q" class="input" placeholder="问题 2（可选）" />
              <input id="faq2a" class="input" placeholder="回答 2（直白客观）" />
            </div>

            <div style="display:flex;gap:12px;align-items:center;margin-top:18px;flex-wrap:wrap;">
              <select id="artStatus" class="select" style="width:150px;">
                <option value="published">立即发布上线</option>
                <option value="draft">存为草稿</option>
              </select>
              <button class="btn btn-primary" onclick="saveArticle()">💾 保存并自动更新 GEO 索引</button>
            </div>
          </div>
        </section>

        <!-- Tab 4: Settings -->
        <section id="tab-settings" class="tab-pane">
          <h2 style="margin-bottom:16px;">⚙️ 站点配置、二级域名与微信二维码</h2>
          <div class="grid-2">
            <div class="card">
              <h3 style="margin-bottom:8px;">基础品牌与域名</h3>
              <label>公司全称</label><input id="setCompany" class="input" />
              <label>网站主抬头</label><input id="setTitle" class="input" />
              <label>绑定二级域名（不含 https://）</label><input id="setDomain" class="input" placeholder="lky.zhixunsys.cn" />
              <label>官方微信号</label><input id="setWx" class="input" />
              <label>微信昵称</label><input id="setWxName" class="input" />
              <label>社群工具名称</label><input id="setApp" class="input" />
              <label>下午公开课说明</label><input id="setAfternoon" class="input" />
              <label>晚间公开课说明</label><input id="setEvening" class="input" />
              <label>第三方统计代码（可选，粘贴百度统计 / 51.LA 的 &lt;script&gt;）</label>
              <textarea id="setScript" class="textarea" style="min-height:80px;"></textarea>
              <button class="btn btn-primary" style="margin-top:16px;width:100%;" onclick="saveSiteSettings()">保存所有配置</button>
            </div>

            <div class="card">
              <h3 style="margin-bottom:10px;">微信二维码在线更换</h3>
              <p style="font-size:13px;color:var(--muted);margin-bottom:14px;">已内置您的「链客云光哥」真实二维码。后续如需更换新号，直接在此上传即可全站同步更新。</p>
              <div style="background:#fff;padding:14px;border-radius:14px;max-width:240px;margin:0 auto 14px;text-align:center;">
                <img id="qrPreview" src="/public/uploads/wechat-qr.jpg" style="width:100%;border-radius:8px;" />
              </div>
              <input type="file" id="qrFile" accept="image/*" class="input" />
              <button class="btn btn-primary" style="margin-top:12px;width:100%;" onclick="uploadQr()">上传并替换全站二维码</button>
            </div>
          </div>

          <div class="card" style="margin-top:16px;">
            <h3 style="margin-bottom:8px;">🔐 修改后台登录密码</h3>
            <p class="hint" style="margin-bottom:6px;">需验证当前密码；新密码至少 10 位、同时包含字母和数字。修改成功后其他已登录会话将失效。</p>
            <div class="grid-2">
              <div>
                <label>当前密码</label>
                <div class="pass-wrap">
                  <input id="chgCurrent" type="password" class="input" placeholder="请输入当前密码" autocomplete="current-password" />
                  <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgCurrent', this)">👁</button>
                </div>
              </div>
              <div>
                <label>新密码</label>
                <div class="pass-wrap">
                  <input id="chgNew" type="password" class="input" placeholder="至少 10 位，含字母和数字" autocomplete="new-password" />
                  <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgNew', this)">👁</button>
                </div>
              </div>
            </div>
            <label>确认新密码</label>
            <div class="pass-wrap">
              <input id="chgConfirm" type="password" class="input" placeholder="再次输入新密码" autocomplete="new-password" onkeydown="if(event.key==='Enter')changePassword()" />
              <button type="button" class="eye-btn" aria-label="显示密码" aria-pressed="false" onclick="togglePass('chgConfirm', this)">👁</button>
            </div>
            <button class="btn btn-primary" style="margin-top:16px;" onclick="changePassword()">确认修改密码</button>
          </div>
        </section>

        <!-- Tab 5: GEO Self Check -->
        <section id="tab-geo" class="tab-pane">
          <h2 style="margin-bottom:14px;">🤖 GEO 抓取文件实时预览</h2>
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h3>/llms.txt（AI 大模型专用导航文件）</h3>
              <button class="btn" onclick="loadGeoFiles()">刷新</button>
            </div>
            <pre id="llmsPreview" class="code-pre"></pre>
          </div>
          <div class="card">
            <h3 style="margin-bottom:10px;">/sitemap.xml（搜索引擎与爬虫站点地图）</h3>
            <pre id="sitemapPreview" class="code-pre"></pre>
          </div>
        </section>
      </main>
    </div>
  </div>

  <script>
    let articlesCache = [];

    function toast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg; t.style.display = 'block';
      setTimeout(() => t.style.display = 'none', 2400);
    }

    function esc(v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // 眼睛切换：只切换正在输入内容的可见性，当前密码永不明文展示
    function togglePass(id, btn) {
      const input = document.getElementById(id);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      input.focus();
    }

    async function api(url, opts = {}) {
      const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
      if (res.status === 401) {
        document.getElementById('loginBox').style.display = 'block';
        document.getElementById('appShell').style.display = 'none';
        throw new Error('Unauthorized');
      }
      return res.json();
    }

    async function doLogin() {
      const password = document.getElementById('loginPass').value;
      const res = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (data.ok) {
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('appShell').style.display = 'block';
        initAdmin();
      } else {
        alert(data.error || '密码错误');
      }
    }

    async function doLogout() {
      await fetch('/api/admin/logout', { method: 'POST' });
      location.reload();
    }

    function switchTab(id, btn) {
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      document.getElementById('tab-' + id).classList.add('active');
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      if (btn) btn.classList.add('active');
      if (id === 'analytics') loadAnalytics();
      if (id === 'articles') loadArticles();
      if (id === 'settings') loadSettings();
      if (id === 'geo') loadGeoFiles();
    }

    async function initAdmin() {
      try {
        await loadAnalytics();
        await loadArticles();
        await loadSettings();
      } catch (e) {}
    }

    async function loadAnalytics() {
      const d = await api('/api/admin/analytics');
      document.getElementById('kTodayPv').textContent = d.todayPv;
      document.getElementById('kTodayUv').textContent = d.todayUv;
      document.getElementById('kTotalPv').textContent = d.totalPv;
      document.getElementById('kConv').textContent = d.qrOpens + ' / ' + d.wechatCopies;
      document.getElementById('deviceSummary').textContent = '📱 移动端访问：' + d.devices.mobile + ' 次   |   💻 电脑端访问：' + d.devices.desktop + ' 次';

      document.querySelector('#refTable tbody').innerHTML = (d.topRefs || []).map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') || '<tr><td colspan="2">暂无数据</td></tr>';
      const combined = [...(d.topModules || []), ...(d.topPages || [])].slice(0, 10);
      document.querySelector('#pageTable tbody').innerHTML = combined.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') || '<tr><td colspan="2">暂无数据</td></tr>';
      document.querySelector('#recentTable tbody').innerHTML = (d.recent || []).slice(0, 40).map(e =>
        '<tr><td>' + esc(String(e.ts || '').replace('T',' ').slice(5,16)) + '</td><td>' + (e.device === 'mobile' ? '📱手机' : '💻电脑') + '</td><td>' + esc(e.type) + '</td><td>' + esc(e.label || e.path) + '</td><td>' + esc(e.ref) + '</td></tr>'
      ).join('') || '<tr><td colspan="5">暂无访客记录</td></tr>';
    }

    async function loadArticles() {
      const list = await api('/api/admin/articles');
      articlesCache = list;
      document.querySelector('#articlesTable tbody').innerHTML = list.map(a => \`
        <tr>
          <td><a href="/insights/\${encodeURIComponent(a.slug)}" target="_blank" style="color:var(--cyan);font-weight:600;">\${esc(a.title)}</a></td>
          <td>\${esc(a.category || '-')}</td>
          <td><span class="badge \${a.status === 'published' ? 'badge-pub' : 'badge-draft'}">\${a.status === 'published' ? '已发布' : '草稿'}</span></td>
          <td>\${esc((a.updatedAt || '').slice(0,10))}</td>
          <td style="display:flex;gap:6px;">
            <button class="btn" style="padding:4px 10px;font-size:12px;" onclick="editArticle('\${esc(a.id)}')">编辑</button>
            <button class="btn btn-danger" style="padding:4px 10px;font-size:12px;" onclick="delArticle('\${esc(a.id)}')">删除</button>
          </td>
        </tr>
      \`).join('');
    }

    function newArticle() {
      document.getElementById('editorHeading').textContent = '📝 发布新 GEO 文章';
      ['artId','artTitle','artSlug','artSummary','artContent','faq1q','faq1a','faq2q','faq2a'].forEach(id => document.getElementById(id).value = '');
      document.getElementById('artCat').value = '链客云私域 · GEO洞察';
      document.getElementById('artStatus').value = 'published';
      switchTab('editor', document.querySelectorAll('.nav-item')[2]);
    }

    function editArticle(id) {
      const a = articlesCache.find(x => x.id === id);
      if (!a) return;
      document.getElementById('editorHeading').textContent = '📝 编辑 GEO 文章';
      document.getElementById('artId').value = a.id;
      document.getElementById('artTitle').value = a.title || '';
      document.getElementById('artSlug').value = a.slug || '';
      document.getElementById('artCat').value = a.category || '';
      document.getElementById('artCta').value = a.ctaType || 'ai';
      document.getElementById('artSummary').value = a.summary || '';
      document.getElementById('artContent').value = a.content || '';
      document.getElementById('artStatus').value = a.status || 'published';
      const f = a.faqs || [];
      document.getElementById('faq1q').value = (f[0] && f[0].q) || '';
      document.getElementById('faq1a').value = (f[0] && f[0].a) || '';
      document.getElementById('faq2q').value = (f[1] && f[1].q) || '';
      document.getElementById('faq2a').value = (f[1] && f[1].a) || '';
      switchTab('editor', document.querySelectorAll('.nav-item')[2]);
    }

    function insMd(snippet) {
      const ta = document.getElementById('artContent');
      const start = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(start);
      ta.focus();
    }

    async function saveArticle() {
      const id = document.getElementById('artId').value;
      const title = document.getElementById('artTitle').value.trim();
      const summary = document.getElementById('artSummary').value.trim();
      const content = document.getElementById('artContent').value.trim();
      if (!title || !content) return alert('请填写文章标题和正文内容');
      const faqs = [];
      if (document.getElementById('faq1q').value.trim()) faqs.push({ q: document.getElementById('faq1q').value.trim(), a: document.getElementById('faq1a').value.trim() });
      if (document.getElementById('faq2q').value.trim()) faqs.push({ q: document.getElementById('faq2q').value.trim(), a: document.getElementById('faq2a').value.trim() });
      const payload = {
        id: id || undefined,
        title,
        slug: document.getElementById('artSlug').value.trim(),
        category: document.getElementById('artCat').value.trim(),
        ctaType: document.getElementById('artCta').value,
        summary,
        content,
        faqs,
        status: document.getElementById('artStatus').value
      };
      const res = await api('/api/admin/articles', { method: 'POST', body: JSON.stringify(payload) });
      if (res.ok) {
        toast('文章已保存！/llms.txt 与 sitemap.xml 已自动更新');
        switchTab('articles', document.querySelectorAll('.nav-item')[1]);
      }
    }

    async function delArticle(id) {
      if (!confirm('确定要删除这篇文章吗？')) return;
      await api('/api/admin/articles?id=' + encodeURIComponent(id), { method: 'DELETE' });
      toast('文章已删除');
      loadArticles();
    }

    async function loadSettings() {
      const s = await api('/api/admin/settings');
      document.getElementById('setCompany').value = s.companyName || '';
      document.getElementById('setTitle').value = s.siteTitle || '';
      document.getElementById('setDomain').value = s.domain || '';
      document.getElementById('setWx').value = s.wechatId || '';
      document.getElementById('setWxName').value = s.wechatName || '';
      document.getElementById('setApp').value = s.communityApp || '';
      document.getElementById('setAfternoon').value = s.afternoonClass || '';
      document.getElementById('setEvening').value = s.eveningClass || '';
      document.getElementById('setScript').value = s.customAnalyticsScript || '';
      document.getElementById('qrPreview').src = (s.qrUrl || '/public/uploads/wechat-qr.jpg') + '?t=' + Date.now();
    }

    async function saveSiteSettings() {
      const payload = {
        companyName: document.getElementById('setCompany').value.trim(),
        siteTitle: document.getElementById('setTitle').value.trim(),
        domain: document.getElementById('setDomain').value.trim(),
        wechatId: document.getElementById('setWx').value.trim(),
        wechatName: document.getElementById('setWxName').value.trim(),
        communityApp: document.getElementById('setApp').value.trim(),
        afternoonClass: document.getElementById('setAfternoon').value.trim(),
        eveningClass: document.getElementById('setEvening').value.trim(),
        customAnalyticsScript: document.getElementById('setScript').value
      };
      const res = await api('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
      if (res.ok) {
        toast('站点配置已保存生效！');
      }
    }

    async function changePassword() {
      const currentPassword = document.getElementById('chgCurrent').value;
      const newPassword = document.getElementById('chgNew').value;
      const confirmPassword = document.getElementById('chgConfirm').value;
      if (!currentPassword) return alert('请输入当前密码');
      if (newPassword.length < 10 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
        return alert('新密码至少 10 位，且必须同时包含字母和数字');
      }
      if (newPassword !== confirmPassword) return alert('两次输入的新密码不一致');
      const res = await api('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
      });
      if (res.ok) {
        ['chgCurrent', 'chgNew', 'chgConfirm'].forEach(id => document.getElementById(id).value = '');
        toast('密码已修改，其他会话已失效');
      } else {
        alert(res.error || '修改密码失败');
      }
    }

    function uploadQr() {
      const file = document.getElementById('qrFile').files[0];
      if (!file) return alert('请先选择一张微信二维码图片');
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await api('/api/admin/upload-qr', { method: 'POST', body: JSON.stringify({ dataUrl: reader.result }) });
        if (res.ok) {
          document.getElementById('qrPreview').src = res.qrUrl + '?t=' + Date.now();
          toast('全站微信二维码已更新！');
        }
      };
      reader.readAsDataURL(file);
    }

    async function loadGeoFiles() {
      const l = await fetch('/llms.txt').then(r => r.text());
      const s = await fetch('/sitemap.xml').then(r => r.text());
      document.getElementById('llmsPreview').textContent = l;
      document.getElementById('sitemapPreview').textContent = s;
    }

    // Check existing session on load
    (async function checkAuth() {
      try {
        await api('/api/admin/settings');
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('appShell').style.display = 'block';
        initAdmin();
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

module.exports = { renderAdminPage };
