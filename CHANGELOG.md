## 0.9.1

### 简体中文
- 优化图片管理器卡片详情：对于“等待选择保存”和“已触发保存”等稳定状态，只保留左侧状态图标，不再显示重复文字。
- 将图片宽高与文件大小移到状态图标同一行；等待获取、获取中、失败等需要说明的状态仍保留文字提示。

### 繁體中文
- 最佳化圖片管理器卡片詳情：對於「等待選擇儲存」和「已觸發儲存」等穩定狀態，只保留左側狀態圖示，不再顯示重複文字。
- 將圖片寬高與檔案大小移到狀態圖示同一行；等待取得、取得中、失敗等需要說明的狀態仍保留文字提示。

### 日本語
- 画像マネージャーのカード詳細を調整：「保存の選択待ち」や「保存を開始済み」などの安定した状態では、左側の状態アイコンだけを残し、重複するテキストを表示しない。
- 画像の幅・高さとファイルサイズを状態アイコンと同じ行に移動。取得待ち、取得中、失敗など説明が必要な状態には引き続きテキストを表示する。

### English
- Refine image-manager card details: stable states such as “Waiting for selection” and “Save triggered” now keep only the left status icon instead of repeating the state in text.
- Move the image dimensions and file size onto the same line as the status icon; queued, fetching and failed states keep their explanatory text.

## 0.9.0

### 简体中文
- 重设计脚本界面：紧凑的悬浮主面板、以缩略图为主体的图片管理器、内联高级筛选、内置图片预览、删除确认、可折叠设置与运行日志；样式隔离在 Shadow DOM，跟随系统浅色/深色，并支持键盘焦点与四语言。
- 恢复任务总进度，改进保存触发、获取失败与收藏失败的状态反馈，并修复在图片管理器中勾选图片或更改筛选时滚动位置跳回顶部的问题。
- 保留原有收集、筛选、选择、保存、收藏、队列、文件命名与鼠标拾取行为，不新增权限或外部依赖。

### 繁體中文
- 重新設計腳本介面：緊湊的懸浮主面板、以縮圖為主的圖片管理器、內嵌進階篩選、內建圖片預覽、刪除確認、可收合設定與執行日誌；樣式隔離於 Shadow DOM，跟隨系統淺色／深色，並支援鍵盤焦點與四語言。
- 恢復任務總進度，改進儲存觸發、取得失敗與收藏失敗的狀態回饋，並修復在圖片管理器中選取圖片或變更篩選時捲動位置跳回頂端的問題。
- 保留原有收集、篩選、選取、儲存、收藏、佇列、檔案命名與滑鼠拾取行為，不新增權限或外部相依。

### 日本語
- スクリプトの UI を刷新：コンパクトなフローティングパネル、サムネイル中心の画像マネージャー、インライン詳細フィルター、内蔵画像プレビュー、削除確認、折りたたみ式の設定と実行ログ。Shadow DOM で分離し、システムのライト／ダーク、キーボードフォーカス、4 言語に対応。
- タスク全体の進捗表示を復元し、保存開始・取得失敗・ブックマーク失敗のフィードバックを改善。画像マネージャーで画像を選択したりフィルターを変更したりするとスクロール位置が先頭へ戻る問題を修正。
- 既存の収集、フィルタリング、選択、保存、ブックマーク、キュー、ファイル名、マウスピッカーの動作を維持。新しい権限や外部依存は追加していない。

### English
- Redesign the userscript interface with a compact floating main panel, a thumbnail-first image manager, in-flow advanced filters, built-in image preview, delete confirmation, collapsible settings and runtime logs, system light/dark appearance, keyboard focus states, and four-language UI copy. Styles are isolated in Shadow DOM.
- Restore overall task progress, improve feedback for save triggers, fetch failures and bookmark failures, and fix the image manager jumping back to the top when selecting images or changing filters.
- Retain existing collection, filtering, selection, saving, bookmarking, queue, filename and mouse-picker behavior, with no new permissions or external dependencies.

## 0.8.18

### 简体中文
- 移除鼠标拾取模式下已选作品的绿色高亮和悬停时的蓝色高亮；保留左键加入/移除、右键退出等原有交互。

### 繁體中文
- 移除滑鼠拾取模式下已選作品的綠色醒目提示及懸停時的藍色醒目提示；保留左鍵加入/移除、右鍵退出等互動。

### 日本語
- マウスピッカー使用時、選択済み作品の緑色ハイライトとホバー時の青色ハイライトを削除。クリックによる追加・削除と右クリック終了の動作は維持。

### English
- Remove green highlighting for selected artworks and blue highlighting on hover in picker mode, while preserving the existing selection and toggle interactions.

## 0.8.17

### 简体中文
- 拾取器按钮增加 `padding-bottom: 4px`，微调 ⌖ 图标的视觉垂直位置。

### 繁體中文
- 拾取器按鈕增加 `padding-bottom: 4px`，微調 ⌖ 圖示的視覺垂直位置。

### 日本語
- ピッカーボタンに `padding-bottom: 4px` を追加し、⌖ アイコンの視覚的な垂直位置を微調整。

### English
- Add `padding-bottom: 4px` to the picker button to fine-tune the ⌖ icon's visual vertical alignment.

## 0.8.16

### 简体中文
- 撤销 v0.8.15 的拾取器正方形尺寸调整，恢复原来的按钮宽度和布局。

### 繁體中文
- 撤銷 v0.8.15 的拾取器正方形尺寸調整，恢復原本的按鈕寬度與配置。

### 日本語
- v0.8.15 の正方形サイズ変更を取り消し、以前のボタン幅とレイアウトに戻しました。

### English
- Revert the square picker-button sizing introduced in v0.8.15 and restore the previous width and layout.

## 0.8.15

### 简体中文
- 将拾取器按钮固定为 36 × 36 px，使宽度与高度一致。
- 保持组合控件宽度及 6 px 间距不变；「加入下载清单」按钮会自动扩展以填补释放的宽度。

### 繁體中文
- 將拾取器按鈕固定為 36 × 36 px，使寬度與高度一致。
- 保持組合控制項寬度及 6 px 間距不變；「加入下載清單」按鈕會自動延伸以填補釋出的寬度。

### 日本語
- ピッカーボタンを 36 × 36 px に固定し、幅と高さを統一。
- コントロール全体の幅と 6 px の間隔は維持し、空いた幅は収集ボタンが使用します。

### English
- Fix the picker button at 36 × 36 px so its width matches its height.
- Preserve the control group's overall width and 6 px gap; the collection button expands into the freed space.

## 0.8.13

### 简体中文
- 将拾取高亮从作品链接整体改为作品缩略图本身，只显示图片边框，不再框选标题文字。
- 调整 ⌖ 图标按钮为水平、垂直双向居中，并填满组合控件的可用高度。

### 繁體中文
- 將拾取高亮從整個作品連結改為作品縮圖本身，只標示圖片邊框，不再框選標題文字。
- 調整 ⌖ 圖示按鈕為水平、垂直置中，並填滿組合控制項的可用高度。

### 日本語
- ピッカーのハイライト対象を作品リンク全体からサムネイル画像自体に変更し、タイトル文字を囲まないようにしました。
- ⌖ ボタン内のアイコンを上下左右中央に配置し、コントロールの高さに合わせました。

### English
- Highlight the artwork thumbnail image itself instead of the full artwork link, avoiding an outline around title text.
- Center the ⌖ icon horizontally and vertically and stretch its button to the control group's available height.

## 0.8.12

### 简体中文
- 修复退出拾取模式后，已选作品仍残留绿色边框的问题；退出时统一清除拾取高亮，并恢复元素原有的行内样式。
- 将「加入下载清单」和鼠标拾取图标组合为一个控制格，宽度与「保存所选图片」等按钮一致，不再占据整行。

### 繁體中文
- 修正退出拾取模式後，已選作品仍殘留綠色邊框的問題；退出時清除拾取高亮並還原元素原有的行內樣式。
- 將「加入下載清單」與滑鼠拾取圖示放在同一控制格，尺寸與其他操作按鈕一致。

### 日本語
- ピッカーモード終了後も緑色の枠線が残る問題を修正。終了時にハイライトを解除し、元のインラインスタイルを復元します。
- 収集ボタンとピッカーアイコンを1つのコントロール枠にまとめ、他の操作ボタンと同じ幅に調整しました。

### English
- Fix lingering green artwork outlines after exiting picker mode; clear all picker highlights and restore original inline styles.
- Place the collection and picker controls in one grid cell, matching the width of the other action buttons instead of spanning a full row.

## 0.8.11

### 简体中文
- 在「加入下载清单」旁新增 ⌖ 鼠标拾取按钮。
- 开启后，悬停作品链接会显示蓝色边框；左键点击可将整件作品（包含全部分页）加入下载清单。
- 再次点击同一作品会从清单移除；再次点击又会重新加入。
- 拾取模式持续开启，支持连续选择；右键或再次点击 ⌖ 退出，已收集项目保留。
- 拾取时拦截作品链接的左键导航，避免误打开作品详情；退出时恢复正常浏览。

### 繁體中文
- 在「加入下載清單」旁新增 ⌖ 滑鼠拾取按鈕。
- 開啟後，懸停作品連結會顯示邊框；左鍵可將整件作品（包含所有分頁）加入清單。
- 再次點擊同一作品會移除；再次點擊即可重新加入。
- 拾取模式可連續使用；按右鍵或再次點擊 ⌖ 退出，已收集項目會保留。

### 日本語
- 「ダウンロードリストに追加」の横に ⌖ ピッカーボタンを追加。
- 有効時、作品リンクにカーソルを合わせると枠線を表示し、左クリックで作品全ページを追加します。
- 同じ作品を再度クリックすると削除され、もう一度クリックすると再追加されます。
- 右クリックまたは ⌖ の再クリックで終了します。収集済み項目は保持されます。

### English
- Add an ⌖ artwork-picking button beside the collection button.
- Hovering an artwork link highlights it; left-click toggles the entire artwork, including all pages, in or out of the review list.
- The picker remains active for repeated selections. Right-click or click ⌖ again to exit without clearing collected items.
- Artwork navigation is suppressed while picking to prevent accidental page openings.

## 0.8.10

### 简体中文
- 图片管理器中的 R-18、R-18G 作品现在会在作品标题旁显示醒目的分级标签。
- 全年龄作品不额外显示标签，保持列表简洁。
- 分级标签仅作识别提示，不改变筛选和下载行为。

### 繁體中文
- 圖片管理器中的 R-18、R-18G 作品會在作品標題旁顯示分級標籤。
- 全年齡作品不額外顯示標籤，保持清單簡潔。
- 分級標籤僅供識別，不改變篩選與下載行為。

### 日本語
- 画像管理画面で、R-18・R-18G作品のタイトル横にレーティングラベルを表示します。
- 全年齢作品にはラベルを表示せず、一覧をすっきり保ちます。
- ラベル表示のみの変更で、フィルターやダウンロード動作には影響しません。

### English
- Show R-18 and R-18G rating badges beside artwork titles in the image manager.
- General-audience works remain unbadged to keep the list uncluttered.
- Display-only change; filtering and download behavior are unchanged.

## 0.8.9

### 简体中文
- 高级筛选新增内容分级：全年龄、R-18、R-18G；默认全部选中。
- 使用 Pixiv 作品详情 API 的 `xRestrict` 分级字段筛选，不依赖标题或标签关键词。
- 图片方向与尺寸筛选区编号顺延；下载、收藏及队列行为不变。

### 繁體中文
- 進階篩選新增內容分級：全年齡、R-18、R-18G；預設全部選取。
- 使用 Pixiv 作品詳情 API 的 `xRestrict` 分級欄位篩選，不依賴標題或標籤關鍵字。
- 圖片方向與尺寸篩選區編號順延；下載、收藏及佇列行為不變。

### 日本語
- 詳細フィルターに全年齢、R-18、R-18Gのコンテンツレーティングを追加。初期状態ではすべて選択されます。
- タイトルやタグではなく、Pixiv作品詳細APIの `xRestrict` フィールドを使用します。
- 画像の向きとサイズのセクション番号を繰り下げました。ダウンロード、ブックマーク、キューの動作は変更していません。

### English
- Add General, R-18, and R-18G content-rating filters; all are enabled by default.
- Filter using Pixiv's artwork-detail `xRestrict` field rather than title or tag keywords.
- Renumber the orientation and image-dimension sections. Download, bookmark, and queue behavior is unchanged.

## 0.8.8

### 简体中文
- 恢复 MIT License。
- 保留 Greasy Fork 多语言名称、简介、GitHub 项目主页和问题反馈元数据。
- 回退许可证变更，不修改下载器功能。

### 繁體中文
- 恢復 MIT License。
- 保留 Greasy Fork 多語言名稱、簡介、GitHub 專案首頁及問題回報中繼資料。
- 回退授權變更，不修改下載器功能。

### 日本語
- MIT Licenseに戻しました。
- Greasy Fork向けの多言語メタデータ、GitHubプロジェクトページ、問題報告リンクは維持します。
- ライセンス変更のみを戻し、ダウンローダー機能は変更していません。

### English
- Restore the MIT License.
- Keep the localized Greasy Fork metadata and GitHub project/support links.
- Revert the license change only; downloader functionality remains unchanged.

## 0.8.7

### 简体中文
- 新增浏览器语言自动识别：简体中文显示简体中文，繁体中文显示繁体中文，日文显示日文，其他语言显示英文。
- 为主要界面、图片管理器控件和状态文案增加四种语言；Pixiv 原始作品标题、作者名和标签保持原样。
- README 更新为简体中文、繁体中文、日文和英文。
- 本次仅调整语言识别与文本翻译，不改变下载、筛选、收藏、队列或保存行为。

### 繁體中文
- 新增瀏覽器語言自動辨識：簡體中文、繁體中文、日文及其他語言分別顯示對應語言。
- 為主要介面、圖片管理器控制項和狀態文案增加四種語言；Pixiv 原始作品標題、作者名稱和標籤保持原樣。
- README 更新為簡體中文、繁體中文、日文和英文。
- 本次僅調整語言辨識與文字翻譯，不變更下載、篩選、收藏、佇列或儲存行為。

### 日本語
- ブラウザー言語の自動判定を追加。簡体字中国語、繁体字中国語、日本語、それ以外の言語に応じて表示を切り替えます。
- 主要なUI、画像管理画面の操作項目、状態表示を4言語に翻訳。Pixivの作品タイトル、作者名、タグは原文のまま表示します。
- READMEを簡体字中国語、繁体字中国語、日本語、英語に更新しました。
- 今回は言語判定とテキスト翻訳のみで、ダウンロード、フィルター、ブックマーク、キュー、保存動作は変更していません。

### English
- Add automatic browser-language detection for Simplified Chinese, Traditional Chinese, Japanese, and English for all other languages.
- Translate the main interface, image-manager controls, and status labels into four languages. Original Pixiv titles, artist names, and tags remain unchanged.
- Update README in Simplified Chinese, Traditional Chinese, Japanese, and English.
- This release changes language detection and text only; download, filtering, bookmarking, queue, and save behavior remain unchanged.

## 0.8.6

### 简体中文
- 将用户脚本管理器中的脚本图标（`@icon`）设置为 Pixiv 官方网站图标（`https://www.pixiv.net/favicon.ico`）。

### English
- Set the userscript manager icon (`@icon`) to the Pixiv website favicon (`https://www.pixiv.net/favicon.ico`).

## 0.8.5

### 简体中文
- 将运行日志的清空按钮移动到日志标题栏，放在「收起」按钮左侧。
- 按钮文案由「清空日志」简化为「清空」；点击后仅清除当前日志内容，不影响下载任务和其他状态。

### English
- Move the log-clear action into the runtime-log header, immediately to the left of the Collapse button.
- Shorten its Chinese label from “清空日志” to “清空”. Clearing the visible log does not affect downloads or other state.

## 0.8.4

### 简体中文
- 将「重置筛选」移出图片尺寸卡片，放回高级筛选面板内部的独立底部操作行，并靠右对齐。
- 将清单数量更新纳入统一的状态渲染：每次加入图片、删除记录、调整选择或更新队列状态时，均同步刷新实际清单数量，不再等待点击「保存所选图片」。

### English
- Move Reset Filters out of the dimensions card into a separate, right-aligned footer row within the advanced-filter panel.
- Update the list counter through the shared queue/status rendering path so additions, removals, selection changes, and queue updates refresh the actual count immediately without waiting for Save Selected Images.

## 0.8.3

### 简体中文
- 修复下载器状态栏清单数量显示为字面量“{c}”的问题，改为显示图片管理清单中的实际图片数量。
- 优化高级筛选布局：作品类型、图片方向和图片尺寸卡片统一最小高度；将“重置筛选”移入图片尺寸卡片底部，与同一行其他卡片底部对齐，减少面板下方空白。
- 优化 Pixiv 原图下载器浮动面板：加宽并适配窄屏，操作按钮改为双列布局，状态信息改为独立信息区，调整间距与层级。

### English
- Fix the downloader status counter showing the literal “{c}” by supplying the actual image-review list count.
- Align the advanced-filter cards with a consistent minimum height and place Reset Filters at the bottom of the dimensions card, aligned with the neighboring cards.
- Refine the floating downloader panel with a wider responsive layout, a two-column action grid, and a distinct status summary area.

## 0.8.2

### 简体中文
- 重排高级筛选面板：采用分组卡片布局，关键词与检索范围独立占满整行，作品类型、图片方向和尺寸区域按可用宽度自适应排列。
- 优化关键词输入框、下拉框、复选框和尺寸输入框的间距、宽度及视觉层级。
- 新增「重置筛选」按钮，一键恢复默认筛选条件；现有筛选逻辑与实时生效方式保持不变。
- 高级筛选区域可独立滚动，图片列表继续使用剩余空间。

### English
- Redesign the advanced-filter panel with grouped cards and responsive layout. Keyword and search-scope sections span the full width; type, orientation, and dimension sections adapt to available space.
- Improve spacing and visual hierarchy for keyword inputs, selects, checkboxes, and dimension fields.
- Add a Reset Filters action that restores default criteria without changing existing matching logic or live filtering.
- Keep the advanced panel independently scrollable while the image grid uses the remaining modal space.

## 0.8.1

### 简体中文
- 修复图片管理器中高级筛选面板在清单项目较多时被图片网格挤压或遮挡的问题。固定顶部工具栏和筛选面板的 Flex 尺寸，让图片网格独立滚动；高级筛选展开后始终显示在图片列表上方。

### English
- Fix the advanced-filter panel being compressed or obscured by the image grid when the manager contains many items. Keep the header, toolbar, and filter panel at stable flex sizes while the image grid scrolls independently.

## 0.8.0

### 简体中文
- 图片管理器新增高级筛选，仅筛选当前已加入管理器的图片，不访问 Pixiv 新搜索，也不会提前请求原图。
- 关键词支持“含有全部关键词（AND）”“含有某个关键词（OR）”和“不含关键词（NOT）”；可指定标题、作者、作品 ID、作品标签和文件名作为检索范围。
- 新增插画、漫画、动图类型筛选，以及最小/最大宽度、最小/最大高度和横版/竖版/正方形筛选。
- 高级筛选与原有全部/未保存/已保存分类组合使用；不同筛选类别之间采用 AND 关系。尺寸或方向条件需要可用的宽高数据，未知尺寸不会被误判为匹配。

### English
- Add Pixiv-style advanced filters to the image manager. They apply only to images already collected and do not run new Pixiv searches or fetch original images.
- Support AND, OR, and NOT keyword modes, with selectable search fields: title, artist, artwork ID, tags, and filename.
- Add artwork-type filters (illustration, manga, and Ugoira), minimum/maximum width and height, and landscape/portrait/square orientation.
- Combine advanced filters with the existing All/Pending/Saved categories. Different filter groups use AND logic; items with unknown dimensions are excluded when dimension or orientation constraints are active.

## 0.7.0

### 简体中文
- 图片管理器新增原图信息：显示原图宽度、高度（像素）和文件大小。
- 宽高优先读取 Pixiv 作品数据；如果接口没有提供，则在原图获取后尝试从图片本身读取。
- 文件大小在原图 Blob 获取完成后显示，获取前标记为“尚未获取”，不额外发起 HEAD 请求或提前下载原图。

### English
- Show original image width, height (pixels), and file size in the image manager.
- Dimensions are taken from Pixiv artwork metadata first; if unavailable, they are read from the fetched original image.
- File size is displayed after the original Blob has been received. Before that, it is marked as unavailable; no extra HEAD request or premature original-image download is made.

## 0.6.0

### 简体中文
- 图片管理器为未保存和已触发保存的记录统一保留“删除记录”操作；正在获取原图的项目暂不可删除。删除只移除管理器记录并释放缓存 Blob，不会删除已保存到磁盘的文件。
- 新增排序：加入时间新/旧、作者名称、作品 ID、作品内页码、文件名；排序只影响显示顺序，不改变下载队列顺序。
- 新增当前筛选范围内的全选、反选、清空选择；正在获取原图的项目不会被批量选择。
- 新增分类数量、当前筛选数量和已选数量提示。
- 新增批量删除，并在执行前确认；明确提示不会删除磁盘文件。

### English
- Keep a **Delete record** action for both pending and save-triggered items. Items currently fetching originals cannot be removed. Deletion removes the manager record and releases its cached Blob; it does not delete files already saved to disk.
- Add sorting by added time (newest/oldest), artist, artwork ID, page within artwork, and filename. Sorting changes display order only, not download queue order.
- Add select all, invert selection, and clear selection for the current filter only. Items currently fetching originals are excluded.
- Show per-filter totals, visible item count, and selected count.
- Add confirmed bulk deletion with an explicit notice that disk files are unaffected.

## 0.5.0

### 简体中文
- 图片管理窗口新增遮罩层空白区域点击关闭：点击管理窗口外部即可关闭，点击窗口内部的图片、按钮或其他内容不会误关闭；原有“关闭”按钮继续保留。

### English
- Allow the image manager to close when its backdrop is clicked. Interactions inside the manager do not dismiss it; the existing Close button remains available.

## 0.4.9

### 简体中文
- 修复进度事件反复重建整个图片管理网格的问题；现在只更新对应图片的进度条和状态，避免多图传输时 UI 重绘干扰请求。
- Safari 实际原图请求并发限制为最多 2 路，避免旧版已保存的较高并发设置造成多路请求长期停滞。
- 将固定 65 秒超时改为连续 90 秒无新数据超时，并增加 5 分钟总时长上限；收到新进度数据会重置无数据计时。
- Tampermonkey 请求超时同步放宽至 5 分钟。
- 明确断点续传限制：GM_xmlhttpRequest 以 Blob 接收完整响应，连接中断时无法从已接收字节继续；完整 Blob 已获取后会保留在内存，可重复触发浏览器保存而无需重新请求原图。

### English
- Stop rebuilding the entire review grid on every progress event; update only the corresponding image's progress UI.
- Cap Safari original-image request concurrency at two to reduce stalls from previously saved higher concurrency settings.
- Replace the fixed 65-second timeout with a 90-second no-progress timeout and a five-minute hard limit; incoming progress resets the inactivity timer.
- Extend the Tampermonkey request timeout to five minutes.
- Document resume limitations: GM_xmlhttpRequest receives a complete Blob, so interrupted transfers cannot resume from partial bytes. A fully received Blob remains cached in memory and can be saved again without refetching.

## 0.4.8

### 简体中文
- 图片管理器为每张正在获取原图的图片增加独立进度条和百分比；服务器未提供可计算总量时显示“等待数据”，不伪造百分比。
- 为原图请求增加 65 秒应用层看门狗，超时后主动调用 GM XHR 的 abort，避免 Tampermonkey 超时回调失效时任务永久卡住。
- 请求失败时记录 HTTP/超时原因，并将图片恢复为可重新勾选状态。
- Safari 新安装默认并发调整为 2 路；其他浏览器默认 4 路，已有用户的并发设置保持不变。
- 简化并发调度器，确保每个任务结束后按当前并发上限补充任务。

### English
- Add an individual transfer progress bar and percentage to each image while its original is being fetched; show a waiting state when the response does not provide a computable total.
- Add a 65-second application watchdog that aborts stalled GM XHR requests, preventing tasks from remaining stuck if Tampermonkey's timeout callback is lost.
- Log request/timeout failures and return failed images to a selectable pending state.
- Set the default concurrency to two for fresh Safari installations and four for other browsers; preserve existing saved user settings.
- Simplify queue scheduling so completed tasks refill available concurrency slots safely.

## 0.4.7

### 简体中文
- 将加入清单改为预备收集阶段：读取作品信息、原图链接和缩略图链接，不再立即请求原图文件。
- 图片管理器在原图下载前即可显示缩略图，支持先审核、勾选保留或删除不需要的图片。
- 点击「保存所选图片」后才启动所选原图的并发获取；获取完成后尝试自动触发浏览器保存。
- 获取失败的图片会回到待保存状态并重新勾选，可再次点击保存重试。
- 自动收藏改为在原图获取并触发保存后执行。

### English
- Change collection into a staging step: read artwork metadata, original-image URLs, and thumbnail URLs without requesting original image files.
- Show thumbnails in the review manager before original downloads; users can review, select, or remove items first.
- Fetch selected originals concurrently only after **保存所选图片** is clicked, then attempt to trigger browser saving automatically.
- Failed items return to the pending state and are reselected for another save attempt.
- Run automatic bookmarking after an original has been fetched and its browser-save action has been triggered.

## 0.4.6

### 简体中文
- 修复「隐藏」按钮无效的问题：隐藏时不再移除下载器面板，而是暂时收起整个面板。
- 收起后在屏幕右下角显示「打开下载器」悬浮入口，点击即可恢复面板。
- 隐藏期间下载队列、图片获取、审核状态和运行日志继续保留，不会因隐藏而重置。

### English
- Fix the Hide button by collapsing the downloader panel instead of removing it.
- Show a floating “打开下载器” control at the bottom-right so the panel can be restored.
- Keep download queues, image retrieval, review state, and logs running while the panel is hidden.

## 0.4.5

### 简体中文
- 图片触发保存后自动取消勾选，保留选择框，方便用户之后再次选择并保存。

### English
- Automatically unselect an image after its browser-save action is triggered while keeping its checkbox available for later saves.

## 0.4.4

### 简体中文
- 修复图片触发一次保存后从可再次保存清单中消失的问题：已触发保存的图片仍保留在管理器中，勾选框持续可用。
- 保留原始 Blob，允许同一图片二次或多次触发保存；再次保存时记录提示，并重新使用当前文件命名模板。
- 文件命名模板不再在加入清单或获取原图时锁定；用户点击保存时才按最新模板生成最终文件名。待保存图片的名称预览会随模板输入实时刷新，已保存记录保留上次触发时的文件名。

### English
- Keep save-triggered images in the review manager with their checkboxes, allowing repeat saves.
- Retain each original Blob for subsequent save attempts and log when an item has been triggered before.
- Apply the latest filename template only when a save is triggered; pending filename previews update live, while saved records retain the last triggered filename.

## 0.4.3

### 简体中文
- 将默认文件命名模板改为 `{artist}_{id}_p{page}`。
- 对仍使用旧内置默认模板的现有安装自动迁移；保留用户自行设置的自定义模板。

### English
- Change the default filename template to `{artist}_{id}_p{page}`.
- Migrate existing installations still using the previous built-in default while preserving custom templates.

## 0.4.2

### 简体中文
- 修复文件命名模板未应用于已获取并进入审核队列图片的问题：修改模板后同步刷新待保存图片名称，并在实际触发保存前再次套用当前模板。
- 修复 Pixiv 自动收藏 Token 读取：补充当前 Next.js 页面结构 `#__NEXT_DATA__` 中 `serverSerializedPreloadedState.api.token` 的解析。
- 修正旧版 Global Data meta 标签选择器，兼容 `meta[name="global-data"]`。
- Token 获取失败时，先请求带登录态的 Pixiv 首页，再回退当前页面 HTML，并给出更明确的错误提示。

### English
- Fix filename templates for images already retrieved into the review queue by refreshing pending filenames on edits and applying the latest template immediately before save.
- Fix Pixiv bookmark token discovery by parsing the current Next.js `#__NEXT_DATA__` payload at `serverSerializedPreloadedState.api.token`.
- Correct legacy Global Data meta selectors, including `meta[name="global-data"]`.
- On token lookup failure, request the authenticated Pixiv homepage before falling back to the current page, with clearer diagnostics.

## 0.4.1

### 简体中文
- 修复自定义文件命名模板更新不及时的问题：输入时立即保存设置，排队任务在实际开始下载时重新套用模板。
- 修复自动收藏 Token 获取：优先解析 Pixiv `meta#meta-global-data`，并兼容 `pixiv.context.token`、`globalData.token` 和 CSRF meta；必要时从当前 Pixiv 页面 HTML 重新读取。
- 增强收藏失败诊断，记录 HTTP 状态和 Pixiv 返回的错误信息。
- 自动收藏开关与私密收藏开关使用实际状态初始化，并增加设置日志。

### English
- Fix filename template updates by persisting input changes immediately and applying the latest template when queued downloads start.
- Improve CSRF token discovery using Pixiv `meta#meta-global-data`, `pixiv.context.token`, `globalData.token`, and CSRF meta, with a server-rendered page fallback.
- Improve bookmark error diagnostics with HTTP status and Pixiv response details.
- Initialize bookmark controls from their actual state and log setting changes.

## 0.4.0

### 简体中文
- 新增可编辑文件命名模板，支持 `{artist}`、`{title}`、`{id}`、`{page}`、`{pageCount}`、`{pageSuffix}`；设置保存在当前浏览器本地。
- 原图获取与人工保存解耦：Safari 图片进入审核列表后立即释放下载并发槽位。
- 默认 4 路图片获取并发，可在 1–12 路之间调整，并保存设置。
- 将审核区改为横向缩略图栏，新增独立图片管理窗口，支持全部、未保存、已保存筛选及大图查看。
- 新增批量触发所选图片保存；收藏动作在 Safari 保存触发后执行。
- 运行日志支持收起和展开。
- 明确提示浏览器保存已触发不等于确认写入磁盘。

### English
- Add an editable filename template with `{artist}`, `{title}`, `{id}`, `{page}`, `{pageCount}`, and `{pageSuffix}` variables; settings persist locally.
- Decouple image retrieval from manual saving so Safari review items no longer occupy download concurrency slots.
- Set default concurrency to four, configurable from one to twelve and persisted locally.
- Replace the vertical review list with a horizontal thumbnail rail and a dedicated manager with All, Pending, and Saved filters plus full-size preview.
- Add batch-triggered saving for selected images; Safari bookmarks are requested after save triggers.
- Add collapsible runtime logs.
- Clarify that a browser save trigger does not confirm that the file was written to disk.

## 0.3.0

### 简体中文
- 移除独立的“开始下载”步骤：加入作品后立即开始读取作品信息并获取原图。
- Safari 新增可视化图片审核列表，显示缩略图、作者、作品 ID、页码和文件名。
- 每张待保存图片默认勾选，可取消保留勾选或直接删除；删除会跳过该文件并继续队列。
- 将“保存下一张”改为“保存下一张所选图片”，每次用户点击只触发一张原生保存，适配 Safari 的用户手势限制。
- 新增“保存成功后自动收藏作品”开关，默认开启。图片保存触发后，通过 Pixiv 收藏接口收藏作品；多页作品只收藏一次，已收藏作品跳过。
- 收藏失败会单独记录，不会把图片保存标记为失败。
- 自动收藏默认使用私密收藏（restrict=1），面板可切换为公开收藏。

### English
- Remove the separate start-download step. Adding works immediately starts metadata retrieval and original-image fetching.
- Add a Safari visual review list with thumbnails, artist, artwork ID, page number, and filename.
- Pending images are selected by default; users can unselect or remove individual files. Removed files are skipped while the queue continues.
- Rename the save action to **保存下一张所选图片**. Each click triggers one native browser save to comply with Safari user-gesture restrictions.
- Add an enabled-by-default automatic bookmark option. After a save is triggered, the script bookmarks the artwork; multi-page works are bookmarked once and already-bookmarked works are skipped.
- Bookmark errors are logged separately and do not change the image-save result.

## 0.2.9

### 简体中文
- 将“下载当前作品”和“扫描已加载作品”合并为单一的“加入下载清单”按钮：作品详情页自动加入当前作品，其他 Pixiv 页面收集当前已加载的作品链接。
- 新增“开始下载（N）”按钮，显示清单中的文件数量；用户可先在不同页面累计作品，再一次性启动整批下载。
- 新增“清空清单”操作，仅清除尚未开始下载的文件；已启动的下载队列不受影响。
- 加入清单阶段不自动下载；重复加入的图片 URL 会去重。Safari 仍按每张图片一次用户点击的方式触发原生保存。

### English
- Replace the separate current-work and loaded-work actions with one context-aware **加入下载清单** button. It adds the current artwork on detail pages and collects currently loaded artwork links on other Pixiv pages.
- Add **开始下载（N）** to show the staged file count and start the accumulated list as one batch.
- Add **清空清单**, which removes only files not yet started; active and queued downloads are unaffected.
- Collecting works no longer starts downloads automatically. Duplicate image URLs are suppressed. Safari still requires one user click per file to trigger native saving.

## 0.2.8

### 简体中文
- Safari 浏览器自动使用原生 Blob URL 保存队列，不再调用已确认会持续无回调的 GM_download Blob 路径。
- 原图请求和 Blob 获取仍自动进行；每张图片进入待保存队列后，由用户点击“保存下一张”触发 Safari 原生下载。
- 保存按钮显示待保存数量；触发保存后自动处理下一张，避免批量下载时连续弹出多个未经用户手势授权的下载。
- 非 Safari 浏览器继续使用 GM_download。
- 注意：按钮反馈表示已触发浏览器下载，不代表已确认文件写入磁盘。

### English
- Detect Safari and use a native Blob URL save queue instead of the GM_download Blob path that stalled without callbacks.
- Image retrieval remains automatic; each received Blob waits in the queue until the user clicks “保存下一张”.
- The save button displays the pending count and processes one file per user gesture.
- Non-Safari browsers continue to use GM_download.
- The UI confirms that a browser download was triggered, not that the file was written to disk.

## 0.2.7

### 简体中文
- 增加 Tampermonkey 下载模式、版本及 GM_download 返回值类型诊断日志。
- GM_download 60 秒无回调时，不再丢弃已接收的原图 Blob，而是暂存等待手动保存。
- 新增“手动保存待测图片”按钮：通过用户点击创建临时 Blob URL，并触发页面原生下载链接，专门用于验证 Safari 原生保存路径。
- 保留原有 GM_download 路径，便于对比两种保存机制；不宣称备用路径一定绕过 Safari 限制。

### English
- Log the Tampermonkey download mode/version and the GM_download return-value type.
- Retain the received image Blob when GM_download produces no callback within 60 seconds.
- Add a user-click “手动保存待测图片” action using a temporary Blob URL and a native page download link to test Safari's save path.
- Keep GM_download as the primary path so both save mechanisms can be compared; the fallback is not guaranteed to bypass Safari restrictions.

## 0.2.6

### 简体中文
- 增加图片下载阶段日志：记录原图请求开始、HTTP 状态、Blob 大小及 GM_download 调用。
- 分别记录 GM_download 的成功、失败、超时和同步异常。
- 增加 GM_download 60 秒无回调保护，避免下载任务永久停留在“下载中”。
- 添加 @updateURL 和 @downloadURL，使用 GitHub Raw 作为更新源。

### English
- Add image-download diagnostics for request start, HTTP status, Blob size, and GM_download invocation.
- Log GM_download success, failure, timeout, and synchronous exceptions separately.
- Add a 60-second callback watchdog so a task cannot remain active indefinitely.
- Add @updateURL and @downloadURL pointing to the GitHub Raw userscript.

## 0.2.5

### 简体中文
- 修复 0.2.4 超时覆盖范围不完整的问题：现在 20 秒超时同时覆盖 fetch 响应头和 JSON 响应体读取。
- 超时触发时会先记录中止日志，再中止请求并进入重试。

### English
- Extend the 20-second timeout to cover both fetch response headers and JSON body parsing.
- Log timeout cancellation before aborting and retrying the request.

## 0.2.4

### 简体中文
- Pixiv 作品详情与图片分页 API 请求增加 20 秒超时，避免请求永久等待。
- 每个 API 请求最多尝试三次，并分别记录详情和分页读取状态。
- 增加作品读取锁，避免重复点击造成同一作品并发读取。

### English
- Add a 20-second timeout and up to two retries for artwork metadata and page-list API requests.
- Log detail and page-list request progress separately.
- Prevent concurrent duplicate metadata reads for the same artwork.

## 0.2.3

### 简体中文
- 界面调整为仅显示简体中文，移除语言切换按钮。
- Safari 下图片请求改用 Tampermonkey 的备用 XHR 传输方式（`fetch: false`），并使用当前作品页作为 Referer，针对 HTTP 403 进行修正尝试。
- 下载失败后释放该图片的去重标记，允许再次扫描或重新加入队列；成功下载仍会去重。
- 加入队列时显示跳过的重复任务数量，便于区分“没有发现作品”和“作品已存在于队列/已处理”。

### English
- Simplified Chinese-only interface.
- Try Tampermonkey's alternate XHR transport in Safari (`fetch: false`) and use the current artwork page as the Referer to address HTTP 403.
- Failed image URLs become retryable; successful downloads remain deduplicated.
- Queue logs report how many duplicate or already queued tasks were skipped.

## 0.2.2

### English
- Fixed the missing `GM_xmlhttpRequest` grant, which caused every image request to fail before reaching Pixiv's CDN.
- Added compatibility with both `GM_xmlhttpRequest` and `GM.xmlHttpRequest` API forms.
- Restricted artwork-detail-page scanning to the current artwork ID, avoiding unrelated recommendation links.

### 简体中文
- 修复遗漏 `GM_xmlhttpRequest` 授权导致图片请求无法启动的问题。
- 同时兼容 `GM_xmlhttpRequest` 与 `GM.xmlHttpRequest` 两种 API 形式。
- 作品详情页扫描现在仅处理当前作品 ID，排除无关的推荐作品链接。

# Changelog / 更新日志

## 0.2.1 - 2026-12-25

- Fix Pixiv image CDN hotlink protection by requesting image bytes with a Pixiv Referer through GM_xmlhttpRequest.
- Pass the returned Blob to GM_download, rather than asking the browser download API to fetch the CDN URL without the required request header.
- Improve failure diagnostics by preserving Tampermonkey error details and checking HTTP status / empty responses.
- Requires a Tampermonkey version supporting Blob URLs in GM_download (v5.4.6226+).


## 0.2.0 - 2026-12-25

- Add English and Simplified Chinese UI with browser-language detection and manual switching.
- Fetch each artwork's own title and artist name for filename generation.
- Improve bilingual status messages and installation documentation.
- Keep Safari support marked as requiring real-device verification.

## 0.1.0 - 2026-12-25

- Initial Tampermonkey userscript MVP.
- Download all pages of the current illustration/manga.
- Scan artwork links already loaded in the current page DOM.
- Add a queue with pause/resume, duplicate suppression, and status log.
