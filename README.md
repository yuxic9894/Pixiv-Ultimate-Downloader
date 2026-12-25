# Pixiv Ultimate Downloader / Pixiv 原图下载器

**A bilingual Tampermonkey userscript for Safari, Chrome, Edge and Firefox.**  
**面向 Safari、Chrome、Edge 和 Firefox 的双语 Tampermonkey 用户脚本。**

- **Version / 版本:** 0.2.7
- **Status / 状态:** Early development / 早期开发阶段
- **Primary target / 首要目标:** macOS Safari + Tampermonkey

## Features / 功能

- 简体中文界面。 / Simplified Chinese interface.
- Download all original pages of the currently opened illustration or manga. / 下载当前插画或漫画作品的全部原图页面。
- Scan artwork links already loaded in the current page, such as search results or user profile pages. / 扫描当前页面已加载的作品链接，例如搜索结果或用户主页。
- Retrieve each work's own title and artist name for filenames. / 读取每个作品自己的标题和作者名，用于文件命名。
- Queue, pause/resume, duplicate URL suppression, two concurrent downloads, and progress counters. / 下载队列、暂停/继续、重复 URL 过滤、双任务并发和进度统计。
- Pixiv image requests include the required Pixiv Referer and are downloaded as a Blob. / 图片请求附带 Pixiv 所需 Referer，并通过 Blob 下载。
- Downloads use Pixiv's original image URLs returned for works accessible to your account. / 使用 Pixiv 为当前账号可访问作品返回的原图地址。
- Safari uses a native Blob URL save queue: image retrieval is automatic, while each file is saved by clicking **保存下一张**. / Safari 使用原生 Blob URL 保存队列：图片自动获取，每个文件通过点击“保存下一张”触发保存。
- Adds Safari download diagnostics and a user-click native-save fallback for images whose GM_download callback stalls. / 增加 Safari 下载诊断，以及 GM_download 回调停滞时通过用户点击触发的原生保存备用方式。

## Install / 安装

1. Install Tampermonkey in Safari and allow it to run on pixiv.net. / 在 Safari 中安装 Tampermonkey，并允许其在 pixiv.net 运行。
2. Open the userscript: [pixiv-ultimate-downloader.user.js](./pixiv-ultimate-downloader.user.js). / 打开用户脚本文件。
3. Follow Tampermonkey's installation prompt. / 按照 Tampermonkey 提示安装。
4. Sign in to Pixiv and open an artwork, search, or profile page. / 登录 Pixiv，打开作品、搜索或用户主页。
5. The control panel appears at the bottom-right. / 控制面板会出现在页面右下角。

**Raw install URL / 脚本安装地址:**  
https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js

## Usage / 使用方法

| English | 简体中文 |
|---|---|
| Download current work: queues all pages of the opened artwork. | 下载当前作品：将当前作品的所有页面加入队列。 |
| Scan loaded works: scans artwork links currently present in the page DOM. | 扫描已加载作品：扫描当前 DOM 中已经出现的作品链接。 |
| Pause / Resume: stops starting new tasks; active downloads may finish. | 暂停 / 继续：暂停启动新任务，已经开始的下载可能继续完成。 |
| 界面目前仅提供简体中文。 |
| Hide: removes the panel until the next page load. | 隐藏：移除面板，重新加载页面后恢复。 |

Scroll the page first to load more results before using **Scan loaded works**. This version does not automatically scroll or paginate the site.  
使用“扫描已加载作品”前，请先滚动页面加载更多内容。本版本不会自动滚动或翻页。

- Pixiv metadata requests have a 20-second timeout and up to two retries, with separate progress logs. / Pixiv 作品信息请求增加 20 秒超时、最多两次重试和分阶段日志。
- Version 0.2.7 logs the Tampermonkey download mode/version and GM_download return type. If GM_download does not call back within 60 seconds, the original Blob is retained and can be saved by clicking **手动保存待测图片**. This fallback uses a temporary Blob URL and a page-initiated download link; Safari may still apply its own download restrictions. / 0.2.7 记录 Tampermonkey 下载模式、版本及 GM_download 返回值类型。如果 60 秒内没有回调，脚本会暂存原图，用户可点击“手动保存待测图片”触发 Safari 原生保存。此备用方式使用临时 Blob URL 和页面下载链接，仍可能受到 Safari 自身下载限制。

## Roadmap / 开发路线

- [x] 0.1.0: basic artwork and currently-loaded-page download queue. / 基础作品下载与当前页面扫描。
- [x] 0.2.0: bilingual interface and per-artwork filename metadata. / 双语界面与逐作品文件命名。
- [ ] 0.3.x: user profile pagination and automatic loading workflow. / 用户主页分页与自动加载流程。
- [ ] 0.4.x: bookmarks/favorites pagination. / 收藏分页下载。
- [ ] 0.5.x: rankings and search pagination. / 排行榜与搜索分页。
- [ ] 0.6.x: ugoira original ZIP support, persistent history, retry controls. / 动图原始 ZIP、持久化历史和重试控制。

## Safari compatibility / Safari 兼容性

The script avoids Chrome-only APIs and uses standard browser APIs plus Tampermonkey's `GM_xmlhttpRequest` and `GM_download`. Version 0.2.6 requires Tampermonkey v5.4.6226 or newer for Blob downloads and adds diagnostic logging around the image request and save callbacks. However, actual download prompts, filename handling, permission behavior, and large-file handling vary by Safari and Tampermonkey versions. These must be tested on the target Mac before declaring Safari compatibility complete.

本脚本避免使用 Chrome 专属 API，使用标准浏览器 API 和 Tampermonkey 的 `GM_xmlhttpRequest`、`GM_download`。0.2.6 需要 Tampermonkey v5.4.6226 或更新版本以支持 Blob 下载，并增加图片请求与保存回调的诊断日志。但下载提示、文件名处理、权限行为和大文件处理会因 Safari 与 Tampermonkey 版本而异。必须在目标 Mac 上完成实测后，才能确认 Safari 兼容性。

## Privacy / 隐私

- No cookies, access tokens, or account data are sent to a third-party server. / 不会向第三方服务器发送 Cookie、访问令牌或账号数据。
- Pixiv requests use the browser's existing signed-in session. / Pixiv 请求使用浏览器当前已登录会话。
- No account, paywall, or access-control restrictions are bypassed. / 不绕过账号、付费墙或访问控制限制。
- Keep download concurrency conservative and comply with Pixiv's terms. / 请保持较低并发，并遵守 Pixiv 使用条款。

## Known limitations / 已知限制

This is an early MVP. Bookmark pagination, rankings pagination, search pagination, ugoira, novels, persistent download history, automatic infinite-scroll collection, and full retry management are not implemented yet.

当前仍是早期版本。收藏分页、排行榜分页、搜索分页、动图、小说、持久化下载历史、自动无限滚动采集和完整重试管理尚未实现。


### 0.2.2

- Added the missing `GM_xmlhttpRequest` userscript grant and support for both legacy and namespaced Tampermonkey GM XHR APIs.
- On an artwork detail page, “Scan loaded works” now targets only that artwork, excluding recommendation links.

### 0.2.2

- 补充缺失的 `GM_xmlhttpRequest` 脚本授权，并兼容 Tampermonkey 旧式及命名空间 GM XHR API。
- 在作品详情页点击“扫描已加载作品”时，仅扫描当前作品，不再把推荐作品链接混入扫描结果。
