# 智讯网络科技｜链客云私域增长系统 — 二级域名上线部署指南

本程序采用 **零第三方依赖原生 Node.js 架构**（无需 `npm install`，彻底避免国内服务器依赖安装超时或 C++ 编译报错），已内置您的真实微信二维码（`public/uploads/wechat-qr.jpg`）、微信号 `LKYSYS001`、3 篇首发合规 GEO 文章及全端浏览统计看板。

---

## 一、域名解析（2 分钟）

1. 登录您的域名服务商控制台（管理 `zhixunsys.cn`）。
2. 添加一条 **A 记录**：
   - **主机记录**：`lky`（或 `ai`，最终网址即为 `https://lky.zhixunsys.cn`）
   - **记录类型**：`A`
   - **记录值**：填写您国内云服务器的公网 IP 地址
   - **TTL**：默认 `600`

---

## 二、宝塔面板一键上线（5 分钟）

1. **上传代码**：在宝塔面板进入「文件」，在 `/www/wwwroot/` 下新建文件夹 `lky.zhixunsys.cn`，上传 `zhixun-lky-geo-cms.zip` 并解压到该目录。
2. **安装 Node 环境**（若已安装可跳过）：进入宝塔「网站」→「Node项目」→「Node版本管理器」，安装 **Node.js v18** 或 **v20**。
3. **添加 Node 项目**：
   - 点击「添加 Node 项目」
   - **项目目录**：选择解压后的 `/www/wwwroot/lky.zhixunsys.cn`（确保里面能直接看到 `server.js`）
   - **启动选项**：选择 `自定义启动命令`，填写 `node server.js`
   - **项目端口**：`3000`
   - **绑定域名**：填写 `lky.zhixunsys.cn`
   - 点击「提交」启动，状态变为「运行中」即可。
4. **开启 HTTPS（必须做，确保微信不报红 & GEO 高权重）**：
   - 在该项目右侧点击「设置」→「SSL」→「Let's Encrypt」，勾选 `lky.zhixunsys.cn` 申请免费证书。
   - 申请成功后，打开右上角 **「强制 HTTPS」** 开关。

---

## 三、登录可视化后台日常运营

- **官网首页**：`https://lky.zhixunsys.cn/`
- **GEO 知识库**：`https://lky.zhixunsys.cn/insights`
- **AI 抓取导航**：`https://lky.zhixunsys.cn/llms.txt` 与 `/sitemap.xml`
- **站长可视化后台**：`https://lky.zhixunsys.cn/admin`
  - **默认初始密码**：`zhixun2026`（首次登录后请立即在「站点与二维码配置」中修改密码）
  - **日常发文**：点击「新建 / 编辑文章」，填写标题、GEO 摘要、正文和文末 FAQ，点保存即自动生成独立网页并刷新 `/llms.txt` 与 `sitemap.xml`。
  - **查看浏览数据**：在「全端浏览数据」中实时查看电脑/手机端访问量、来源渠道、扫码转化次数，支持一键导出 CSV。
