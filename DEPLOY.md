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
  - **管理员初始密码**：不再有写死的默认密码。两种方式二选一：
    - 推荐：启动前在宝塔 Node 项目的环境变量里设置 `ADMIN_INITIAL_PASSWORD`（至少 10 位、含字母和数字），首次启动即以此为初始密码；设置后请从环境变量中删除该值。
    - 或不设置：首次启动时系统随机生成初始密码并**仅在启动日志中显示一次**，请到宝塔 Node 项目日志里查看，登录后立即在「站点与二维码配置 → 修改后台登录密码」中改掉。
  - **从旧版本升级注意**：`data/settings.json`（含密码哈希）已移出代码仓库并加入 `.gitignore`。更新代码前请先备份服务器上的 `data/` 目录；若拉取新代码后该文件被删除，把备份的 `settings.json` 放回 `data/` 即可沿用原密码与站点配置。旧版密码哈希会在首次成功登录后自动升级为 scrypt 强哈希。
  - 登录连续失败 5 次将锁定该 IP 15 分钟；后台 Cookie 默认带 `Secure`（需 HTTPS，本地局域网 HTTP 调试可设环境变量 `COOKIE_SECURE=0`）。
  - 默认不信任 `X-Forwarded-For` / `X-Forwarded-Proto`，避免客户端伪造来源 IP 或 HTTPS 状态。只有确认宝塔/Nginx 反向代理会覆盖并清洗这些转发头（不透传客户端自带的值）时，才在 Node 项目环境变量中设置 `TRUST_PROXY=1`；否则不要开启——开启后若代理未清洗转发头，登录限流的 IP 判断可被伪造绕过。反过来，若站点在反向代理后且代理已清洗转发头却不开 `TRUST_PROXY=1`，登录限流会把所有访客看成同一个代理 IP，一人连续输错可能连带锁定其他人登录。
  - 登录、退出及后台写入接口会校验浏览器 `Origin` / `Sec-Fetch-Site`，明确跨站的请求会被拒绝（403）；同源正常登录与后台操作不受影响。
  - **百度新链接自动推送（可选）**：先在百度搜索资源平台验证 `lky.zhixunsys.cn`，进入「资源提交 → 普通收录 → API 推送」获取该站点的 16 位 Token；将其设为宝塔 Node 项目的 `BAIDU_PUSH_TOKEN` 环境变量并重启。文章/课程发布、编辑、下架、删除及课件更新时，程序会异步向百度普通收录 API 推送对应网址；未配置 Token 时不会向外部提交。百度官方说明推送有助于缩短发现时间，但不保证收录。Token 仅保存在服务器环境变量中，请勿贴到聊天或提交到代码仓库。
  - **国内平台提交**：百度平台提交 Sitemap：`https://lky.zhixunsys.cn/sitemap.xml`；头条搜索、神马、搜狗和 360 需分别登录其站长平台验证站点后提交 Sitemap/网址，并查看各自抓取与索引反馈。平台收录与大模型引用均不保证。
  - **日常发文**：点击「新建 / 编辑文章」，填写标题、摘要、正文和 FAQ，保存后即生成独立页面并动态更新 `/llms.txt` 与 `sitemap.xml`；若配置了百度 Token，也会触发百度 API 推送。
  - **每日排期文章**：`lib/content-articles.js` 里可以提前写好后续文章，`createdAt` 就是发布时间（每天一篇，北京时间 08:00）。更新代码并重启一次后，到点会自动上线，不用每天重启。后台只显示已上线的文章；后台填好「百度推送 Token」后，每篇会在上线几分钟内自动推送百度，结果显示在 Token 输入框下方；没有推送成功每小时重试一次，最多 7 天。
  - **查看浏览数据**：在「全端浏览数据」中实时查看电脑/手机端访问量、来源渠道、扫码转化次数，支持一键导出 CSV。

---

## 四、数据备份与升级（重要，防覆盖丢数据）

运行时数据都在 `data/`（`settings.json` 含密码哈希、`articles.json` 文章、`analytics.json` 统计）和 `public/uploads/`（微信二维码）。代码仓库不保存 `settings.json`，**升级/覆盖部署前必须先备份**：

1. **备份**：宝塔「文件」里把整个 `data/` 目录和 `public/uploads/` 复制一份到站点目录外（如 `/www/backup/lky-日期/`），或打包下载。建议宝塔「计划任务」每天自动备份站点目录。
2. **升级**：只覆盖代码文件（`server.js`、`lib/`、`views/`、`DEPLOY.md` 等），**不要删除或覆盖服务器上的 `data/` 和 `public/uploads/`**。用压缩包解压覆盖时，若提示同名文件，`data/articles.json`、`data/analytics.json` 选择保留服务器版本。
   - 官网服务器（systemd 部署）用 `scripts/update-site.sh`：下载某个提交的压缩包并解压后运行，会自动核对、试运行、备份、替换、重启，启动失败自动恢复。它只认 `scripts/known-versions.txt` 里登记过的旧文件，**每次发布新版前要先把当前线上版本的 `server.js`、`lib/*.js`、`views/*.js` 的 sha256 追加进去**：`sha256sum server.js lib/*.js views/*.js | sed 's/  / /' >> scripts/known-versions.txt`。
   - 客户专员二维码传错时订正（一次性，通用更新脚本不碰 `public/` 和 `data/`，不会自动带上）：在解压后的新版目录运行 `bash lky-<提交号>/scripts/fix-customer-specialist-qr.sh`，它把仓库 `public/uploads/customer-specialist-qr.png` 装到服务器并只改「客户专员」那位成员的 `qrUrl`，其他字段和成员不动；运行前备份成员数据和旧图到 `~/backups/customer-qr-before-<时间>/`。认不准是哪一位时脚本只打印成员名单、不改数据，把输出发回确认即可。不用重启网站。
3. **恢复**：若误覆盖，把备份的 `data/`、`public/uploads/` 拷回原位后重启 Node 项目即可，密码与文章不丢失。
4. **换服务器迁移**：新服务器先部署代码，再把旧服务器的 `data/`、`public/uploads/` 整体拷过去，启动即沿用原配置与密码。

---

## 五、Nginx 反向代理必备配置（大文件上传，必做）

后台上传上限：音频 **120MB**、课件文件 **50MB**、封面/课件图片 **10MB**。Nginx 默认 `client_max_body_size` 只有 **1MB**，不改的话几十 MB 的音频一上传就被 Nginx 拦截（返回 413 HTML 错误页），后台会提示「文件超过服务器上传上限」。代理上限必须大于 120MB。

在宝塔「网站」→ 本站「设置」→「配置文件」（或反向代理配置）的 `server { }` 段内加入：

```nginx
client_max_body_size 130m;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
```

- `client_max_body_size 130m;`：放行最大 120MB 音频（留余量）。
- `proxy_read_timeout` / `proxy_send_timeout 300s`：大文件慢网上传时避免代理提前超时断开。

改完执行 `nginx -t && nginx -s reload`（宝塔面板里保存配置后重载 Nginx 亦可），再回后台重新上传音频验证。

---

## 六、PPT 课件自动同步依赖（LibreOffice + Poppler，必装）

后台「上传 PPT 课件（自动同步）」传 pptx/ppt/pdf 后，服务器用 LibreOffice Impress 转 PDF、再用 Poppler 渲染逐页图，播放音频时同步自动翻页（与原小程序/H5 一致）。不装这两个系统包时，课件只会保存为前台下载文件（PPTX 会先降级为文字同步页），后台会明确提示。

Ubuntu/Debian 服务器 SSH 执行（只安装系统包，不改其它站点配置，与服务器上其它项目共存）：

```bash
sudo apt-get update
sudo apt-get install -y libreoffice-impress poppler-utils
which soffice pdftoppm
```

- `which` 两行都输出路径（如 `/usr/bin/soffice`、`/usr/bin/pdftoppm`）即安装成功。
- 装好后不用改代码，重新在后台上传 PPT 即可自动转换同步；转换页图存 `data/uploads/`，部署升级时备份且不覆盖 `data/`。
- 限制：课件文件 ≤50MB、≤100 页、页图总大小 ≤80MB、单次转换超时 120 秒。
