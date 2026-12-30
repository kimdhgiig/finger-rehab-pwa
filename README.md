# 左手中指术后 1 个月康复冲刺跟练 App（iPhone 免装签 PWA）

专为 **iPhone Safari 添加到主屏幕（PWA）** 设计的零依赖、纯离线康复跟练应用。**无需 Apple 开发者账号，无需装签，永久不会 7 天掉签**，所有打卡与指尖毫米数数据 100% 保存在手机本地。

## 核心功能

- **精确到秒的五步循环跟练播放器（1A–5B）**：
  - 支持单手大按钮控制（左手训练，右手单指操作）、防熄屏（Wake Lock）、iOS 兼容阶段提示音与中文语音口令播报。
  - **4A 四段精控**：自动按「补压稳住 15s → 松手自扛 7s → 匀速慢放离心 5s → 组间歇 10s」变色+语音切换。
  - **1C 揉疤**自动切分「横向 1 分 → 纵向 1 分」；**2B 软绷带**每 3 分钟提示检查甲床血色并置顶红旗警示条。
  - 根据当前周次自动提示手腕角度（第 1 周 15° → 第 2 周 0°）与抓握细杆尺寸（1.5cm → 1.0cm → 0.6cm）。
- **8 张解剖精准临床手势图解（矢量 SVG）**：
  - 严格区分**左手康复侧**与**右手辅助侧**，精准标注 PIP/DIP 关节、横纹下 2–3mm 阻挡点、1mm 轻外拽方向与全程露指甲规范。
- **28 天早/晚 56 轮打卡矩阵 + 指尖距远端掌横纹（mm）趋势曲线**：
  - 自动标记第 14 天检验节点与改善毫米数，支持一键导出 JSON 本地备份与 CSV 表格。

## 如何部署到 HTTPS 并添加到 iPhone 桌面（免费、1 分钟）

本应用为纯静态 HTML/CSS/JS，**无需编译或安装 Node.js**，把整个 `finger-rehab-pwa` 文件夹直接上传即可：

### 方式 A：Cloudflare Pages（推荐，国内访问较稳且免费）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Direct Upload（直接上传）**。
2. 给项目起个名字（如 `finger-rehab`），把整个 `finger-rehab-pwa` 文件夹拖进去点部署，几秒后获得 `https://xxx.pages.dev` 网址。

### 方式 B：Netlify Drop（最省事，直接拖拽）
1. 打开 [app.netlify.com/drop](https://app.netlify.com/drop)。
2. 把整个 `finger-rehab-pwa` 文件夹直接拖入页面即可生成 HTTPS 链接。

### 方式 C：GitHub Pages
将本文件夹推送到 GitHub 仓库，在 **Settings → Pages** 中开启从 `main` 分支根目录发布即可。

---

## iPhone 添加到桌面步骤
1. 用 iPhone 自带的 **Safari 浏览器**打开上面获得的 HTTPS 网址（不要在微信内打开）。
2. 点击底部中间的 **分享按钮**（方框带向上箭头）。
3. 向上滑动菜单，选择 **「添加到主屏幕」** → 点击右上角 **「添加」**。
4. 从桌面点开「中指康复」图标，即可全屏离线使用。
