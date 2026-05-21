# 吃了多少：公网 PWA 部署说明

这个项目是纯前端 PWA，构建后会生成 `dist` 静态目录。部署到 HTTPS 后，手机可以直接访问并“添加到主屏幕”。

## 推荐方式：GitHub Pages

这个仓库已经配置了 GitHub Actions。推送到 `main` 后会自动构建并发布到 GitHub Pages。

首次启用：

1. 打开 GitHub 仓库 `MoonEscaper/chileduoshao`。
2. 进入 `Settings` -> `Pages`。
3. 在 `Build and deployment` 中选择：
   - Source: `GitHub Actions`
4. 回到 `Actions` 页面，等待 `Deploy to GitHub Pages` 工作流完成。
5. 发布地址通常是：

```text
https://moonescaper.github.io/chileduoshao/
```

手机打开这个 HTTPS 地址后，添加到主屏幕即可。

## 备选方式：Vercel

1. 把项目上传到 GitHub。
2. 登录 Vercel，选择 `Add New Project`。
3. 导入这个仓库。
4. 保持默认配置即可：
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. 部署完成后，用手机打开 Vercel 给出的 HTTPS 地址。
6. 在手机浏览器中添加到主屏幕：
   - iPhone Safari：分享按钮 -> 添加到主屏幕
   - Android Chrome：菜单 -> 添加到主屏幕 / 安装应用

## 备选方式：Netlify

1. 把项目上传到 GitHub。
2. 登录 Netlify，选择 `Add new site` -> `Import an existing project`。
3. 导入仓库。
4. 使用默认配置：
   - Build command: `npm run build`
   - Publish directory: `dist`
5. 部署完成后，用手机打开 Netlify 给出的 HTTPS 地址并添加到主屏幕。

## 备选方式：Cloudflare Pages

1. 把项目上传到 GitHub。
2. 登录 Cloudflare Pages，创建项目并连接仓库。
3. 配置：
   - Framework preset: `Vite`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. 部署完成后，用手机打开 Pages 给出的 HTTPS 地址并添加到主屏幕。

## 数据说明

- 油耗数据保存在当前设备浏览器的 IndexedDB 中。
- 手机上安装后的数据只存在手机本地，不会自动同步到电脑。
- 清除浏览器站点数据、卸载 PWA 或更换浏览器，可能会丢失本地数据。

## 本地预览

电脑本地开发：

```powershell
npm run dev
```

局域网手机预览：

```powershell
npm run serve:phone
```

然后用手机访问电脑显示的局域网地址。
