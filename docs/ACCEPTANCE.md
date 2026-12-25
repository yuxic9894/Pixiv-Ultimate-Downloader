# Acceptance Test Plan / 验收测试计划

Target environment / 目标环境: macOS Safari + Tampermonkey, signed-in Pixiv account / macOS Safari + Tampermonkey，已登录 Pixiv。

Record the Safari version, Tampermonkey version, macOS version, and test date with any issue report. / 提交问题时，请附上 Safari、Tampermonkey、macOS 版本和测试日期。

## A. Installation / 安装

- [ ] Install the userscript from the raw GitHub URL. / 通过 GitHub Raw 地址安装脚本。
- [ ] Confirm the script is enabled for `www.pixiv.net`. / 确认脚本已对 `www.pixiv.net` 启用。
- [ ] Open Pixiv and confirm the panel appears at the bottom-right. / 打开 Pixiv，确认右下角出现控制面板。
- [ ] Confirm the UI follows the browser language on first run. / 首次运行时确认界面语言跟随浏览器语言。
- [ ] Switch English / Simplified Chinese and reload; confirm the choice persists. / 切换英文/简体中文并刷新，确认选择得到保留。

## B. Single work / 单个作品

- [ ] Open an accessible single-page illustration and click Download current work. / 打开有权访问的单页插画，点击“下载当前作品”。
- [ ] Confirm one original image is downloaded. / 确认下载一张原图。
- [ ] Confirm filename includes artist, title, and artwork ID. / 确认文件名包含作者、标题和作品 ID。
- [ ] Open an accessible multi-page manga/illustration and confirm all pages are queued. / 打开有权访问的多页漫画/插画，确认所有页面进入队列。
- [ ] Confirm page suffixes are ordered and distinct. / 确认页码后缀顺序正确且不重复。

## C. Current-page scan / 当前页面扫描

- [ ] Open a search results or user profile page with several loaded artwork cards. / 打开包含多个已加载作品卡片的搜索结果或用户主页。
- [ ] Click Scan loaded works. / 点击“扫描已加载作品”。
- [ ] Confirm each visible work is queued once and uses its own artist/title in filenames. / 确认每个可见作品只加入一次，且文件名使用各自作者和标题。
- [ ] Scroll to load more results and scan again; confirm previously queued image URLs are not duplicated. / 滚动加载更多结果后再次扫描，确认已加入队列的图片 URL 不会重复加入。

## D. Queue behavior / 队列行为

- [ ] Confirm no more than two downloads are active at once. / 确认同时下载任务不超过两个。
- [ ] Pause while items remain queued; confirm no new task starts. / 队列仍有任务时暂停，确认不会启动新任务。
- [ ] Resume; confirm queued work continues. / 继续下载，确认剩余任务恢复。
- [ ] Confirm success/failure counters and log messages update. / 确认成功/失败计数和日志更新。

## E. Safari-specific checks / Safari 专项

- [ ] Confirm Tampermonkey permission allows downloads. / 确认 Tampermonkey 下载权限已允许。
- [ ] Confirm non-ASCII (Chinese/Japanese) filename characters are preserved. / 确认中文、日文等非 ASCII 文件名字符正常保留。
- [ ] Confirm large original images complete without tab crash or excessive memory use. / 确认大尺寸原图下载完成，页面不崩溃且内存占用可接受。
- [ ] Confirm Safari does not silently block multiple downloads. / 确认 Safari 不会静默阻止连续下载。
- [ ] Navigate between Pixiv SPA pages and confirm the panel remains available. / 在 Pixiv 单页应用页面间切换，确认面板仍可用。

## Current release limitations / 当前版本限制

Version 0.2.0 scans only artwork links already present in the page DOM. It does not automatically scroll, paginate user profiles, fetch all bookmarks, paginate rankings/search, download novels, or handle ugoira ZIP files. Persistent download history and per-item retry/cancel controls are also not included.

0.2.0 版本只扫描当前 DOM 中已经存在的作品链接，不会自动滚动或翻页，也尚不支持完整用户主页分页、全部收藏、排行榜/搜索分页、小说、动图 ZIP、持久化下载历史和单项重试/取消。
