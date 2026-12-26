# Pixiv Ultimate Downloader

**Tampermonkey userscript for Safari, Chrome, Edge and Firefox.**

- **Version:** 0.9.2
- **Primary target:** macOS Safari + Tampermonkey

## v0.9.2 visual-only card status

Image-manager cards now represent every status visually: the status icon retains its state color, queueing and fetching use the progress bar, and no “Fetching”, “Waiting” or “Failed” text labels remain in the card details or over the thumbnail. Image dimensions and file size remain on the same row as the status icon. Each status icon still keeps an accessible label and tooltip, and bookmark failure is shown as an icon-only warning with details on hover.

图片管理器卡片的状态改为纯视觉表达：状态图标保留对应的颜色，等待与获取中通过底部进度条表示，不再在卡片详情或缩略图上显示“正在获取原图”“等待获取”“获取失败”等文字。宽高和文件大小继续与状态图标同行；状态图标仍保留可访问名称与悬停提示，收藏失败也改为仅含警告图标和悬停详情。

## v0.9.1 image-manager caption density

In the image manager, saved and ready-to-save cards now keep only their status icon and show the image dimensions and file size immediately beside it on the same line. Queued, fetching and failed states keep their explanatory text. The icon retains an accessible label and tooltip.

图片管理器中的“等待选择保存”和“已触发保存”卡片只保留左侧状态图标，图片宽高和文件大小紧跟在图标同一行显示；等待获取、获取中及失败等需要说明的状态仍保留文字。状态图标保留可访问名称与悬停提示。

## v0.9.0 interface redesign

The v0.9.0 release integrates the redesigned interface into the userscript: a compact floating main panel, a thumbnail-first image manager, in-flow advanced filters, built-in image preview, delete confirmation, collapsible settings and runtime logs, system light/dark appearance, and accessible keyboard states. The interface is isolated in Shadow DOM, with no new userscript permissions or external dependencies. Existing collection, filtering, selection, saving, bookmarking, queue and mouse-picker behavior is retained.

v0.9.0 将重设计后的界面整合进正式用户脚本：紧凑的悬浮主面板、以缩略图为主体的图片管理器、内联高级筛选、内置图片预览、删除确认、可折叠设置与运行日志、跟随系统浅色/深色外观，以及可访问的键盘状态。界面隔离在 Shadow DOM 中，不增加脚本权限或外部依赖。原有的收集、筛选、选择、保存、收藏、队列与鼠标拾取行为均予以保留。

## v0.8.18 picker selection display

Remove thumbnail highlighting for both selected and hovered artworks while keeping mouse-picking selection and toggle behavior unchanged.

移除拾取模式下已选作品和鼠标悬停作品的缩略图高亮，保留原有的拾取、加入和移除功能。

## v0.8.17 picker icon alignment

Add a 4 px bottom padding adjustment to the picker button to improve the ⌖ icon's visual vertical alignment in Safari.

拾取器按钮增加 4 px 的底部内边距微调，改善 Safari 中 ⌖ 图标的视觉垂直居中效果。

## v0.8.16 picker button reverted

Restore the previous picker-button dimensions and layout from v0.8.13. No fixed square sizing is applied.

恢复 v0.8.13 的拾取器按钮尺寸和布局，不再强制设置正方形宽高。

## v0.8.13 picker refinements

The picker icon is vertically and horizontally centered in its button. Picker highlighting now outlines the artwork thumbnail image itself rather than the artwork link containing the title text.

拾取图标现在在按钮内水平、垂直居中。拾取高亮改为直接标记作品缩略图的图片边框，不再框选包含标题文字的整个链接区域。

## v0.8.12 interface refinements

When the picker is turned off, all picker outlines are removed and each artwork link's original inline outline styles are restored. The collection and picker buttons now share one control-sized grid cell instead of spanning a full row.

关闭拾取模式后，会清除所有拾取边框并恢复作品链接原有的行内边框样式。「加入下载清单」与拾取图标现在组合在同一个控制格内，不再独占整行。

## Mouse-pick artwork collection / 鼠标拾取作品

Activate the ⌖ button beside **Add works to download list**. Hovered artwork links are outlined; left-click toggles the entire artwork in or out of the review list. The picker stays active for repeated selections. Right-click or click ⌖ again to exit. Exiting does not clear collected items.

点击「加入下载清单」旁边的 ⌖ 按钮进入拾取模式。鼠标悬停的作品会显示边框；左键点击可将整件作品加入或从审核清单移除。模式会持续开启，方便连续选择；右键或再次点击 ⌖ 退出，已加入的作品不会清空。

## Greasy Fork metadata / Greasy Fork 多語言資訊

The userscript metadata includes localized names and descriptions for Simplified Chinese, Traditional Chinese, Japanese, and English. Greasy Fork can display the matching description based on the visitor's language. The metadata also links to this GitHub repository and its issue tracker.

脚本元数据提供简体中文、繁体中文、日文和英文的名称及简介，Greasy Fork 可根据访问者的语言显示对应内容；同时提供 GitHub 官方仓库和问题反馈地址。

## Automatic language selection / 自動語言切換

The script checks the browser's preferred language list in order.

| Browser language | Interface |
|---|---|
| Simplified Chinese (zh-Hans, zh-CN, zh-SG) | 简体中文 |
| Traditional Chinese (zh-Hant, zh-TW, zh-HK, zh-MO) | 繁體中文 |
| Japanese (ja) | 日本語 |
| All other languages | English |

A generic `zh` preference defaults to Simplified Chinese. No manual language switch is provided. Original Pixiv artwork titles, artist names, and tags remain unchanged.

## 简体中文

- 加入下载清单时只读取作品信息、原图 URL 和缩略图 URL，不请求原图文件。
- 图片管理器支持缩略图预览、勾选保留、删除记录、大图查看、全部 / 未保存 / 已保存筛选。
- 支持排序、全选、反选、清空选择、批量删除和分类数量统计。删除记录不会删除已保存到磁盘的文件。
- 高级筛选支持关键词 AND / OR / NOT、标题 / 作者 / 作品 ID / 标签 / 文件名检索、作品类型、宽高范围及图片方向。
- 点击「保存所选图片」后才并发获取所选原图并触发浏览器保存。Safari 并发上限为 2；其他浏览器默认 4，可设置 1–12。
- 保存触发后自动收藏作品，默认使用私密收藏；多页作品只收藏一次，已收藏作品跳过。
- 文件命名模板支持 `{artist}`、`{title}`、`{id}`、`{page}`、`{pageCount}`、`{pageSuffix}`。
- 显示原图尺寸、文件大小和获取进度；支持暂停 / 继续、可折叠日志。隐藏面板不会停止任务。

## 繁體中文

- 加入下載清單時只讀取作品資訊、原圖 URL 和縮圖 URL，不會請求原圖檔案。
- 圖片管理器支援縮圖預覽、勾選保留、刪除記錄、大圖檢視、全部 / 未儲存 / 已儲存篩選。
- 支援排序、全選、反選、清空選取、批次刪除和分類數量統計。刪除記錄不會刪除已儲存至磁碟的檔案。
- 進階篩選支援關鍵字 AND / OR / NOT、標題 / 作者 / 作品 ID / 標籤 / 檔案名稱搜尋、作品類型、寬高範圍及圖片方向。
- 點擊「儲存所選圖片」後才會並發取得所選原圖並觸發瀏覽器儲存。Safari 並發上限為 2；其他瀏覽器預設 4，可設定 1–12。
- 觸發儲存後自動收藏作品，預設使用私人收藏；多頁作品只收藏一次，已收藏作品會略過。
- 檔案命名範本支援 `{artist}`、`{title}`、`{id}`、`{page}`、`{pageCount}`、`{pageSuffix}`。
- 顯示原圖尺寸、檔案大小和取得進度；支援暫停 / 繼續、可收合日誌。隱藏面板不會停止工作。

## 日本語

- ダウンロードリストへの追加時は作品情報、オリジナル画像URL、サムネイルURLのみを取得し、画像本体は取得しません。
- 画像管理画面ではサムネイル確認、選択、記録削除、拡大表示、すべて / 未保存 / 保存済みの絞り込みができます。
- 並べ替え、すべて選択、選択反転、選択解除、一括削除、件数表示に対応します。記録を削除しても保存済みファイルは削除されません。
- 詳細フィルターはキーワード AND / OR / NOT、タイトル / 作者 / 作品ID / タグ / ファイル名、作品タイプ、幅・高さ、画像の向きに対応します。
- 「選択した画像を保存」を押した後にのみ原画像を並行取得し、ブラウザー保存を開始します。Safariは最大2並列、その他は初期値4で1～12に設定できます。
- 保存開始後に作品を自動ブックマークします。初期設定は非公開で、複数ページ作品は1回だけ登録し、登録済み作品はスキップします。
- ファイル名テンプレートは `{artist}`、`{title}`、`{id}`、`{page}`、`{pageCount}`、`{pageSuffix}` に対応します。
- 元画像の寸法、容量、取得進捗を表示し、一時停止 / 再開、ログの折りたたみに対応します。パネルを隠してもタスクは継続します。

## English

- Adding works reads metadata, original-image URLs, and thumbnail URLs only. Original image bytes are not requested at this stage.
- The image manager provides thumbnail review, selection, record removal, full-size viewing, and All / Pending / Saved filters.
- Supports sorting, select all, invert selection, clear selection, bulk deletion, and category counts. Removing a record does not delete a file already saved to disk.
- Advanced filters support AND / OR / NOT keywords, searchable fields, artwork type, width/height ranges, and image orientation.
- Original images are fetched concurrently only after clicking **Save selected images**. Safari concurrency is capped at 2; other browsers default to 4 and can be configured from 1 to 12.
- Automatic bookmarking after a save trigger is enabled by default and uses private bookmarks. Multi-page works are bookmarked once; already-bookmarked works are skipped.
- Filename templates support `{artist}`, `{title}`, `{id}`, `{page}`, `{pageCount}`, and `{pageSuffix}`.
- Shows original dimensions, file size, and transfer progress; supports pause / resume and collapsible logs. Hiding the panel does not stop tasks.

## Install / 安装

1. Install Tampermonkey and allow it to run on pixiv.net.
2. Open [pixiv-ultimate-downloader.user.js](./pixiv-ultimate-downloader.user.js).
3. Follow Tampermonkey's installation prompt.
4. Sign in to Pixiv and open an artwork, search, or profile page.

**Raw install URL:**  
https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js

## Usage / 使用方法

On artwork pages, the collection button adds the current work. On search/profile pages, it collects artwork links already present in the page DOM. Scroll to load more results before collecting; automatic scrolling and pagination are not implemented. Review thumbnails, select the images to keep, then click **Save selected images**. Pause stops new tasks from starting; active requests may finish.

## Filename template / 文件命名模板

The template is stored locally and evaluated when saving is triggered. Pending filename previews update when the template changes; already-triggered items retain their previous filename until saved again.

## Compatibility and limitations / 兼容性与限制

The script uses standard browser APIs and Tampermonkey's `GM_xmlhttpRequest` and `GM_download`. Actual save prompts, filename handling, permissions, and large-file behavior vary by browser and Tampermonkey version. Safari behavior must be verified in the target environment. A browser-save trigger does not prove that the file was written to disk.

Bookmark, ranking, and search pagination; ugoira conversion; novels; persistent download history; automatic infinite scrolling; and full retry management are not implemented.

## Privacy / 隐私

- Pixiv requests use the browser's existing signed-in session.
- No cookies, access tokens, or account data are sent to a third-party server.
- The script does not bypass account, paywall, or access-control restrictions.
- Keep concurrency conservative and comply with Pixiv's terms.

## License / 授權

This project is licensed under the GNU General Public License v3.0 (GPL-3.0). See the [LICENSE](./LICENSE) file for the full text.

本專案採用 GNU General Public License v3.0（GPL-3.0）。完整授權條款請參閱 [LICENSE](./LICENSE)。
