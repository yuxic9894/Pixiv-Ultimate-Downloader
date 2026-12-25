# Pixiv Ultimate Downloader / Pixiv 原图下载器

**A bilingual Tampermonkey userscript for Safari, Chrome, Edge and Firefox.**  
**面向 Safari、Chrome、Edge 和 Firefox 的双语 Tampermonkey 用户脚本。**

- **Version / 版本:** 0.8.1
- **Status / 状态:** Early development / 早期开发阶段
- **Primary target / 首要目标:** macOS Safari + Tampermonkey

## Features / 功能

- The image manager includes Pixiv-style advanced filters for AND/OR/NOT keywords, searchable fields (title, artist, artwork ID, tags, filename), artwork type, width/height ranges, and landscape/portrait/square orientation. Filters apply only to items already in the manager and do not trigger Pixiv searches or original-image requests. / 图片管理器新增类似 Pixiv 的高级筛选：支持关键词 AND/OR/NOT、检索范围（标题、作者、作品 ID、标签、文件名）、作品类型、宽高范围及横版/竖版/正方形筛选。筛选仅作用于管理器现有图片，不会触发 Pixiv 搜索或原图请求。
- Per-image byte progress from Tampermonkey XHR progress events; a 90-second no-progress watchdog and a 5-minute hard timeout abort stalled requests. / 通过 Tampermonkey XHR 进度事件显示每张图片的字节传输进度；连续 90 秒没有新数据或总时长达到 5 分钟时，应用层看门狗会主动中止请求。

- 简体中文界面。 / Simplified Chinese interface.
- Add works with one context-aware button; only artwork metadata and thumbnails are collected. Original images are requested only after you click Save Selected Images. / 使用一个上下文感知按钮加入作品；此阶段只读取作品信息和缩略图，点击“保存所选图片”后才请求原图。
- The visual review list shows thumbnails, work metadata, filenames, keep checkboxes, per-image removal, and an individual transfer progress bar while an original is being fetched. Progress events update the existing card without rebuilding the whole review grid. / 原图下载前即可在可视化审核列表查看缩略图、作品信息和文件名，并支持勾选保留或逐张删除；获取原图时每张图片单独显示传输进度条；进度事件只更新对应图片，不再反复重建整个审核列表。
- The image manager displays original image dimensions (width × height in pixels) and file size. Dimensions come from Pixiv metadata when available, with image decoding as a fallback; file size appears after the original image has been fetched. / 图片管理器显示原图宽高（像素）和文件大小。优先读取 Pixiv 元数据，缺失时尝试解码原图获取尺寸；文件大小在原图获取完成后显示。\n- The image manager supports sorting, select all, invert selection, clear selection, category counts, and confirmed bulk deletion. Deleting a record removes it from the manager and releases its cached Blob; it does not delete files already saved to disk. / 图片管理器支持排序、全选、反选、清空选择、分类数量统计和二次确认的批量删除。删除记录只会从管理器移除并释放缓存 Blob，不会删除已经保存到磁盘的文件。\n- Click **保存所选图片** to fetch selected originals and trigger browser saves; automatically bookmark each artwork after the save is triggered. / 点击“保存所选图片”后才获取所选原图并触发浏览器保存；保存触发后自动收藏对应作品。
- Retrieve each work's own title and artist name for filenames. / 读取每个作品自己的标题和作者名，用于文件命名。
- Queue, pause/resume, duplicate URL suppression, Safari runs at no more than two concurrent original-image requests (four by default in other browsers), configurable from 1 to 12; Safari's effective cap remains two for stability, and progress counters. / 下载队列、暂停/继续、重复 URL 过滤、Safari 原图请求最多同时 2 路（其他浏览器默认 4 路），并提供队列统计；Safari 会限制实际并发上限以提高稳定性。
- Pixiv image requests include the required Pixiv Referer and are downloaded as a Blob. / 图片请求附带 Pixiv 所需 Referer，并通过 Blob 下载。
- Downloads use Pixiv's original image URLs returned for works accessible to your account. / 使用 Pixiv 为当前账号可访问作品返回的原图地址。
- Safari uses a native Blob URL review queue: image retrieval is automatic, and selected images can be batch-triggered with **保存所选图片**. / Safari 使用原生 Blob URL 保存队列：图片自动获取，每个文件通过点击“保存下一张”触发保存。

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
| Add works: on an artwork page, adds that work; on other Pixiv pages, collects artwork links currently in the page DOM. Only metadata and thumbnails are collected; no original-image request starts yet. | 加入作品：作品详情页加入当前作品，其他 Pixiv 页面收集当前 DOM 中的作品链接；加入后只读取作品信息和缩略图，不会请求原图。 |
| Review images: inspect thumbnails, keep selected files, or remove unwanted files. Click Close or the dark backdrop outside the manager to dismiss it; clicks inside the manager do not close it. | 审核图片：查看缩略图，勾选需要保留的图片，删除不需要的图片。点击“关闭”或图片管理窗口外的暗色空白区域即可关闭；点击窗口内部不会关闭。 |
| Save selected images: batch-triggers browser saves for selected images. Saved items remain selectable and can be triggered again; the script logs when an item has been saved before. | 保存所选图片：批量触发已选图片保存。已触发保存的图片仍保留勾选框，可以再次或多次保存；重复保存时会在日志中提示。 |
| Pause / Resume: stops starting new tasks; active downloads may finish. | 暂停 / 继续：暂停启动新任务，已经开始的下载可能继续完成。 |
| 界面目前仅提供简体中文。 |
| Hide: collapses the panel and shows a reopen control. | 隐藏：收起面板并显示重新打开入口。 |

On search/profile pages, scroll first to load more results, then click **加入下载清单**. The button only collects works already present in the page; it does not automatically scroll or paginate. After adding works, inspect the thumbnail list and select the images you want. Click **保存所选图片** to start original-image retrieval and trigger saving. In Safari, automatic save triggering after the asynchronous image request must be tested in the target environment. The **保存成功后自动收藏作品** option is enabled by default and can be turned off. Automatic bookmarks are private by default; this can be changed in the panel.  
加入作品后只获取作品信息和缩略图，不请求原图。用户可先在预览列表审核并勾选图片，再点击“保存所选图片”；此时才开始请求原图，并在获取完成后尝试自动触发浏览器保存。“保存成功后自动收藏作品”默认开启，可手动关闭。自动收藏默认设为私密，也可在面板中切换为公开收藏。

- Pixiv metadata requests have a 20-second timeout and up to two retries, with separate progress logs. / Pixiv 作品信息请求增加 20 秒超时、最多两次重试和分阶段日志。
- Version 0.3.0 detects Safari and uses a visual Blob preview/review queue. Only thumbnail URLs are collected initially. Clicking **保存所选图片** starts original-image retrieval, then attempts to trigger the browser save and bookmark request when enabled. Other browsers continue using GM_download. / 0.3.0 自动识别 Safari 并使用原生 Blob 可视化审核队列。图片自动获取，用户逐张点击保存；保存触发后自动收藏（可关闭）。其他浏览器继续使用 GM_download。

## Filename template / 文件命名模板

The filename template is saved locally and evaluated when you click **保存所选图片**. You can edit it at any time while images are queued or under review; the latest template is used at the actual save trigger. Already-triggered items keep their previous filename until saved again. / 文件命名模板保存在当前浏览器本地。加入清单和获取原图时不会锁定最终文件名；你可以随时修改模板，点击“保存所选图片”时才按最新模板生成文件名。已触发保存的图片保留上次文件名，再次保存时会使用当时最新模板。支持变量：`{artist}` 作者、`{title}` 标题、`{id}` 作品 ID、`{page}` 页码、`{pageCount}` 总页数、`{pageSuffix}` 多页后缀。默认模板为 `{artist}_{id}_p{page}`。

## Roadmap / 开发路线

- [x] 0.1.0: basic artwork and currently-loaded-page download queue. / 基础作品下载与当前页面扫描。
- [x] 0.2.0: bilingual interface and per-artwork filename metadata. / 双语界面与逐作品文件命名。
- [x] 0.4.0: editable filename template, configurable concurrency, visual review manager, batch save trigger, collapsible logs. / 自定义文件名模板、可调并发、可视化审核管理、批量触发保存和日志折叠。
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
