// ==UserScript==
// @name         Pixiv Ultimate Downloader
// @name:zh-CN   Pixiv Ultimate Downloader（Safari 版）
// @name:zh-TW   Pixiv Ultimate Downloader（Safari 版）
// @name:ja      Pixiv Ultimate Downloader（Safari向け）
// @name:en      Pixiv Ultimate Downloader
// @namespace    https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @homepageURL  https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @supportURL   https://github.com/yuxic9894/Pixiv-Ultimate-Downloader/issues
// @version      0.8.19
// @icon         https://www.pixiv.net/favicon.ico
// @updateURL    https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @description         Multilingual Pixiv batch downloader, primarily designed for Safari + Tampermonkey.
// @description:zh-CN   主要面向 Safari + Tampermonkey 的 Pixiv 多语言批量原图下载器，支持可视化审核、高级筛选、并发下载和自动收藏。
// @description:zh-TW   主要面向 Safari + Tampermonkey 的 Pixiv 多語言批量原圖下載器，支援視覺化審核、進階篩選、並發下載和自動收藏。
// @description:ja      Safari + Tampermonkey を主な対象とした Pixiv 多言語一括画像ダウンローダー。画像のプレビュー、高度なフィルター、並列ダウンロード、自動ブックマークに対応。
// @description:en      A multilingual Pixiv batch downloader primarily designed for Safari + Tampermonkey, featuring visual review, advanced filters, concurrent downloads, and automatic bookmarking.
// @compatible   safari
// @author       yuxic9894
// @match        https://www.pixiv.net/*
// @run-at       document-idle
// @grant        GM_info
// @grant        GM_download
// @grant        GM_xmlhttpRequest
// @connect      pximg.net
// @connect      i.pximg.net
// @license      GPL-3.0-only
// ==/UserScript==

(() => {
  'use strict';

  const VERSION = '0.8.19';
  const PREFIX = '[Pixiv Ultimate Downloader]';
  const DEFAULT_CONCURRENT = 2;
  const MAX_CONCURRENT_LIMIT = 12;
  const SETTINGS_KEY = 'pud-settings-v1';
  const LANG_KEY = 'pud-language';
  function detectLanguage(){const prefs=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en'];for(const raw of prefs){const tag=String(raw||'').replace(/_/g,'-').toLowerCase();if(tag==='ja'||tag.startsWith('ja-'))return 'ja';if(tag==='zh'||tag.startsWith('zh-')){const p=tag.split('-'),script=p.find(x=>x==='hans'||x==='hant'),region=p.find(x=>['cn','sg','tw','hk','mo'].includes(x));if(script==='hant'||['tw','hk','mo'].includes(region))return 'zh-TW';return 'zh-CN';}if(/^[a-z]{2,3}($|-)/.test(tag))return 'en';}return 'en';}
  const LANGUAGE=detectLanguage();

  const TEXT = {
    en: {
      title: 'Pixiv Ultimate Downloader',
      collect: 'Add works to download list',
      saveNext: 'Save next selected ({n})',
      pause: 'Pause / Resume',
      clear: 'Clear log',
      hide: 'Hide',
      language: '中文',
      ready: 'Ready. Sign in to Pixiv before downloading.',
      notArtwork: 'This is not an artwork page.',
      noWorks: 'No artwork links found in the currently loaded page.',
      scanning: 'Found {n} works. Reading work details…',
      added: 'Added {n} file(s) to queue.',
      status: 'Pending {q} · Fetching {a} · Saved {d} · Failed {f}',
      paused: ' · Paused',
      downloaded: 'Downloaded: {name}',
      failed: 'Failed: {name} ({reason})',
      apiError: 'Pixiv request failed: HTTP {status}',
      apiBodyError: 'Pixiv returned an error response.',
      noPages: 'No page data returned for work {id}.',
      noImage: 'No usable image URL on page {page}.',
      noGM: 'GM_download is unavailable. Check Tampermonkey permissions.',
      noXHR: 'GM_xmlhttpRequest is unavailable. Update Tampermonkey and check script permissions.',
      emptyImage: 'Pixiv returned an empty image file.',
      noAccess: 'The original image could not be downloaded. Check Pixiv access and Tampermonkey permissions.',
      readFailed: 'Could not read work {id}: {reason}',
      nav: 'Page navigation detected: {path}',
      started: 'Userscript started.',
      pausedLog: 'Queue paused.',
      resumedLog: 'Queue resumed.',
      langChanged: 'Language changed to English.',
      safari: 'Safari download behavior must be verified on your installed Tampermonkey version.',
      progress: 'Progress {p}%',
      manualSave: 'Manual save test image',
    },
    'zh-CN': {
      title: 'Pixiv 原图下载器',
      collect: '加入下载清单',
      saveNext: '保存下一张所选图片（{n}）',
      pause: '暂停 / 继续',
      clear: '清空',
      hide: '隐藏',
      ready: '就绪。下载前请先登录 Pixiv。',
      notArtwork: '当前页面不是作品详情页。',
      noWorks: '当前已加载页面中没有找到作品链接。',
      scanning: '发现 {n} 个作品，正在读取作品信息……',
      added: '已将 {n} 个文件加入队列。',
      status: '清单 {c} · 待下载 {q} · 下载中 {a} · 成功 {d} · 失败 {f}',
      paused: ' · 已暂停',
      downloaded: '已下载：{name}',
      failed: '下载失败：{name}（{reason}）',
      apiError: 'Pixiv 请求失败：HTTP {status}',
      apiBodyError: 'Pixiv 返回错误。',
      noPages: '作品 {id} 没有返回页面数据。',
      noImage: '第 {page} 页没有可用图片地址。',
      noGM: 'GM_download 不可用，请检查 Tampermonkey 权限。',
      noXHR: 'GM_xmlhttpRequest 不可用，请更新 Tampermonkey 并检查脚本权限。',
      emptyImage: 'Pixiv 返回了空图片文件。',
      noAccess: '原图下载失败，请检查 Pixiv 访问权限和 Tampermonkey 权限。',
      readFailed: '读取作品 {id} 失败：{reason}',
      nav: '检测到页面导航：{path}',
      started: '脚本已启动。',
      pausedLog: '下载队列已暂停。',
      resumedLog: '下载队列已继续。',
      safari: 'Safari 下载行为需要在你当前安装的 Tampermonkey 版本中实测。',
      progress: '进度 {p}%',
      manualSave: '手动保存待测图片',
    },
    'zh-TW': {title:'Pixiv 原圖下載器',collect:'加入下載清單',saveNext:'儲存所選圖片（{n}）',pause:'暫停 / 繼續',clear:'清空',hide:'隱藏',ready:'就緒。下載前請先登入 Pixiv。',notArtwork:'目前頁面不是作品詳情頁。',noWorks:'目前頁面找不到作品連結。',scanning:'找到 {n} 個作品，正在讀取資訊……',added:'已將 {n} 個檔案加入佇列。',status:'清單 {c} · 待下載 {q} · 下載中 {a} · 成功 {d} · 失敗 {f}',paused:' · 已暫停',downloaded:'已下載：{name}',failed:'下載失敗：{name}（{reason}）',apiError:'Pixiv 請求失敗：HTTP {status}',apiBodyError:'Pixiv 傳回錯誤。',noPages:'作品 {id} 沒有頁面資料。',noImage:'第 {page} 頁沒有可用圖片網址。',noGM:'GM_download 無法使用，請檢查 Tampermonkey 權限。',noXHR:'GM_xmlhttpRequest 無法使用，請更新 Tampermonkey 並檢查腳本權限。',emptyImage:'Pixiv 傳回空圖片檔案。',noAccess:'原圖下載失敗，請檢查 Pixiv 與 Tampermonkey 權限。',readFailed:'讀取作品 {id} 失敗：{reason}',nav:'偵測到頁面導覽：{path}',started:'腳本已啟動。',pausedLog:'下載佇列已暫停。',resumedLog:'下載佇列已繼續。',safari:'Safari 下載行為需要在目前安裝的 Tampermonkey 版本中實測。',progress:'進度 {p}%',manualSave:'手動儲存測試圖片'},
    ja: {title:'Pixiv オリジナル画像ダウンローダー',collect:'ダウンロードリストに追加',saveNext:'選択した画像を保存（{n}）',pause:'一時停止 / 再開',clear:'ログを消去',hide:'非表示',ready:'準備完了。ダウンロード前にPixivへログインしてください。',notArtwork:'現在のページは作品詳細ページではありません。',noWorks:'現在のページに作品リンクがありません。',scanning:'{n} 件の作品が見つかりました。情報を読み込んでいます…',added:'{n} 件のファイルをキューに追加しました。',status:'リスト {c} · 待機中 {q} · 取得中 {a} · 保存済み {d} · 失敗 {f}',paused:' · 一時停止中',downloaded:'ダウンロード済み：{name}',failed:'失敗：{name}（{reason}）',apiError:'Pixivリクエスト失敗：HTTP {status}',apiBodyError:'Pixivからエラーが返されました。',noPages:'作品 {id} のページデータがありません。',noImage:'{page} ページ目に有効な画像URLがありません。',noGM:'GM_downloadを利用できません。Tampermonkeyの権限を確認してください。',noXHR:'GM_xmlhttpRequestを利用できません。Tampermonkeyを更新し、権限を確認してください。',emptyImage:'Pixivから空の画像ファイルが返されました。',noAccess:'オリジナル画像を取得できません。PixivとTampermonkeyの権限を確認してください。',readFailed:'作品 {id} の読み込みに失敗：{reason}',nav:'ページ遷移を検出：{path}',started:'ユーザースクリプトを開始しました。',pausedLog:'キューを一時停止しました。',resumedLog:'キューを再開しました。',safari:'Safariのダウンロード動作は、インストール済みのTampermonkeyで確認してください。',progress:'進捗 {p}%',manualSave:'手動保存テスト画像'},
  };

  const state = {
    queue: [], active: 0, done: 0, failed: 0, skipped: 0, paused: false,
    seen: new Set(), reading: new Set(), pendingSave: [], reviewItems: [], bookmarkPromises: new Map(), bookmarked: new Set(),
    manualSaveButton: null, reviewList: null, autoBookmark: true, bookmarkPrivate: true, panel: null, status: null, progress: null,
    log: null, language: LANGUAGE, observer: null, running: false, maxConcurrent: DEFAULT_CONCURRENT,
    previewRail: null, reviewModal: null, reviewGrid: null, reviewFilter: 'all', reviewSort: 'added-desc', logBody: null,
    pickerActive: false, pickerHoverAnchor: null, pickerReading: new Set(), pickerButton: null, pickerStyleBackup: new WeakMap(),
    reviewAdvancedFilters: { keywordMode: 'all', keywords: '', scopes: ['title', 'artist', 'id', 'tags', 'filename'], types: ['illustration', 'manga', 'ugoira'], contentRatings: [0, 1, 2], minWidth: '', maxWidth: '', minHeight: '', maxHeight: '', orientations: ['landscape', 'portrait', 'square'] },
  };

  const EXTRA_TEXT={"en":{"查看全部":"View all","暂无图片预览":"No image previews yet","当前分类暂无图片。":"No images in this category.","未知作者":"Unknown artist","原图：":"Original: ","尺寸待获取":"Dimensions pending","大小：":"Size: ","已触发保存":"Save triggered","等待获取原图":"Waiting for original","等待选择保存":"Waiting for selection","保留":"Keep","删除记录":"Remove record","全部":"All","未保存":"Pending","已保存":"Saved","当前筛选：":"Filtered: ","保存所选图片（":"Save selected images (","尚未获取":"Not fetched yet","作品详情":"Artwork details","图片分页":"Artwork pages","保存成功后自动收藏作品":"Automatically bookmark after saving","使用私密收藏（推荐）":"Use private bookmarks (recommended)","打开下载器":"Open downloader","文件命名模板":"Filename template","下载并发数：":"Download concurrency: ","图片预览":"Image preview","图片管理":"Image manager","高级筛选":"Advanced filters","收起筛选":"Hide filters","排序":"Sort","加入时间（新→旧）":"Added (newest first)","加入时间（旧→新）":"Added (oldest first)","作者名称":"Artist","作品 ID":"Artwork ID","页码（按作品）":"Page (by artwork)","文件名":"Filename","全选":"Select all","反选":"Invert selection","清空选择":"Clear selection","批量删除":"Delete selected","01 · 关键词筛选":"01 · Keyword filters","匹配方式":"Match mode","包含全部关键词（AND）":"Contains all keywords (AND)","包含任意关键词（OR）":"Contains any keyword (OR)","排除包含关键词的图片（NOT）":"Exclude matching keywords (NOT)","输入关键词，多个关键词用空格分隔":"Enter keywords separated by spaces","02 · 检索范围":"02 · Search fields","作品标题":"Artwork title","作品标签":"Artwork tags","03 · 作品类型":"03 · Artwork type","04 · 内容分级":"04 · Content rating","全年龄":"General audience","05 · 图片方向":"05 · Orientation","06 · 图片尺寸（px）":"06 · Image dimensions (px)","插画":"Illustration","漫画":"Manga","动图（Ugoira）":"Ugoira","04 · 图片方向":"04 · Orientation","横版":"Landscape","竖版":"Portrait","正方形":"Square","05 · 图片尺寸（px）":"05 · Image dimensions (px)","最小宽度":"Minimum width","最大宽度":"Maximum width","最小高度":"Minimum height","最大高度":"Maximum height","不限":"Any","重置筛选":"Reset filters","运行日志":"Runtime log","收起":"Collapse","展开":"Expand"},"zh-TW":{"查看全部":"全部查看","暂无图片预览":"暫無圖片預覽","当前分类暂无图片。":"目前分類沒有圖片。","未知作者":"未知作者","原图：":"原圖：","尺寸待获取":"尺寸待取得","大小：":"大小：","已触发保存":"已觸發儲存","等待获取原图":"等待取得原圖","等待选择保存":"等待選擇儲存","保留":"保留","删除记录":"刪除記錄","全部":"全部","未保存":"未儲存","已保存":"已儲存","当前筛选：":"目前篩選：","保存所选图片（":"儲存所選圖片（","尚未获取":"尚未取得","作品详情":"作品詳情","图片分页":"圖片分頁","保存成功后自动收藏作品":"儲存成功後自動收藏作品","使用私密收藏（推荐）":"使用私人收藏（推薦）","打开下载器":"開啟下載器","文件命名模板":"檔案命名範本","下载并发数：":"下載並發數：","图片预览":"圖片預覽","图片管理":"圖片管理","高级筛选":"進階篩選","收起筛选":"收起篩選","排序":"排序","加入时间（新→旧）":"加入時間（新→舊）","加入时间（旧→新）":"加入時間（舊→新）","作者名称":"作者名稱","作品 ID":"作品 ID","页码（按作品）":"頁碼（按作品）","文件名":"檔案名稱","全选":"全選","反选":"反選","清空选择":"清空選取","批量删除":"批次刪除","01 · 关键词筛选":"01 · 關鍵字篩選","匹配方式":"符合方式","包含全部关键词（AND）":"包含所有關鍵字（AND）","包含任意关键词（OR）":"包含任一關鍵字（OR）","排除包含关键词的图片（NOT）":"排除包含關鍵字的圖片（NOT）","输入关键词，多个关键词用空格分隔":"輸入關鍵字，多個關鍵字以空格分隔","02 · 检索范围":"02 · 搜尋範圍","作品标题":"作品標題","作品标签":"作品標籤","03 · 作品类型":"03 · 作品類型","04 · 内容分级":"04 · 內容分級","全年龄":"全年齡","05 · 图片方向":"05 · 圖片方向","06 · 图片尺寸（px）":"06 · 圖片尺寸（px）","插画":"插畫","漫画":"漫畫","动图（Ugoira）":"動圖（Ugoira）","04 · 图片方向":"04 · 圖片方向","横版":"橫向","竖版":"直向","正方形":"正方形","05 · 图片尺寸（px）":"05 · 圖片尺寸（px）","最小宽度":"最小寬度","最大宽度":"最大寬度","最小高度":"最小高度","最大高度":"最大高度","不限":"不限","重置筛选":"重設篩選","运行日志":"執行日誌","收起":"收起","展开":"展開"},"ja":{"查看全部":"すべて表示","暂无图片预览":"画像プレビューはありません","当前分类暂无图片。":"このカテゴリに画像はありません。","未知作者":"不明な作者","原图：":"オリジナル：","尺寸待获取":"サイズ未取得","大小：":"サイズ：","已触发保存":"保存を開始しました","等待获取原图":"オリジナル画像の取得待ち","等待选择保存":"保存する画像の選択待ち","保留":"保持","删除记录":"記録を削除","全部":"すべて","未保存":"未保存","已保存":"保存済み","当前筛选：":"絞り込み：","保存所选图片（":"選択した画像を保存（","尚未获取":"未取得","作品详情":"作品詳細","图片分页":"作品ページ","保存成功后自动收藏作品":"保存後に作品を自動ブックマーク","使用私密收藏（推荐）":"非公開ブックマークを使用（推奨）","打开下载器":"ダウンローダーを開く","文件命名模板":"ファイル名テンプレート","下载并发数：":"ダウンロード同時実行数：","图片预览":"画像プレビュー","图片管理":"画像管理","高级筛选":"詳細フィルター","收起筛选":"フィルターを閉じる","排序":"並べ替え","加入时间（新→旧）":"追加日時（新しい順）","加入时间（旧→新）":"追加日時（古い順）","作者名称":"作者名","作品 ID":"作品ID","页码（按作品）":"ページ（作品ごと）","文件名":"ファイル名","全选":"すべて選択","反选":"選択を反転","清空选择":"選択を解除","批量删除":"選択項目を削除","01 · 关键词筛选":"01 · キーワードフィルター","匹配方式":"一致方法","包含全部关键词（AND）":"すべてのキーワードを含む（AND）","包含任意关键词（OR）":"いずれかのキーワードを含む（OR）","排除包含关键词的图片（NOT）":"キーワードを含む画像を除外（NOT）","输入关键词，多个关键词用空格分隔":"キーワードを入力（複数はスペース区切り）","02 · 检索范围":"02 · 検索対象","作品标题":"作品タイトル","作品标签":"作品タグ","03 · 作品类型":"03 · 作品タイプ","04 · 内容分级":"04 · コンテンツレーティング","全年龄":"全年齢","05 · 图片方向":"05 · 画像の向き","06 · 图片尺寸（px）":"06 · 画像サイズ（px）","插画":"イラスト","漫画":"マンガ","动图（Ugoira）":"うごイラ","04 · 图片方向":"04 · 画像の向き","横版":"横長","竖版":"縦長","正方形":"正方形","05 · 图片尺寸（px）":"05 · 画像サイズ（px）","最小宽度":"最小幅","最大宽度":"最大幅","最小高度":"最小高さ","最大高度":"最大高さ","不限":"指定なし","重置筛选":"フィルターをリセット","运行日志":"実行ログ","收起":"折りたたむ","展开":"展開"}};
  const L=source=>EXTRA_TEXT[state.language]?.[source]||source;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let savedSettings = {};
  try { savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { savedSettings = {}; }
  if (Number.isInteger(savedSettings.maxConcurrent)) state.maxConcurrent = Math.min(MAX_CONCURRENT_LIMIT, Math.max(1, savedSettings.maxConcurrent));
  else if (!isSafariBrowser()) state.maxConcurrent = 4;
  if (typeof savedSettings.filenameTemplate === 'string' && savedSettings.filenameTemplate !== '{artist} - {title} - {id}{pageSuffix}') state.filenameTemplate = savedSettings.filenameTemplate;
  else state.filenameTemplate = '{artist}_{id}_p{page}';
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ maxConcurrent: state.maxConcurrent, filenameTemplate: state.filenameTemplate })); } catch { /* storage may be unavailable */ }
  }
  function formatFilename(task, ext) {
    const values = { artist: task.artist, title: task.title, id: task.id, page: String(task.page), pageCount: String(task.pageCount), pageSuffix: task.pageCount > 1 ? '_p' + String(task.page).padStart(2, '0') : '' };
    let base = String(state.filenameTemplate || '{artist}_{id}_p{page}');
    base = base.replace(/\{(artist|title|id|page|pageCount|pageSuffix)\}/g, (_, key) => values[key] ?? '');
    base = base.replace(/\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();
    const extension = safeName(ext || task.extension || 'jpg').replace(/^\.+/, '');
    return safeName(base || task.id) + '.' + extension;
  }

  function refreshQueuedFilenames() {
    // The template is evaluated at the moment the user triggers a save.
    // Keep pending review names as a live preview, but never rewrite a filename
    // that has already been triggered unless the user saves that item again.
    for (const item of state.reviewItems) {
      if (item.status === 'pending') item.filename = formatFilename(item, item.extension);
    }
    renderReviewList();
  }
  const t = (key, values = {}) => {
    let value = TEXT[state.language][key] || TEXT.en[key] || key;
    for (const [name, replacement] of Object.entries(values)) {
      value = value.replaceAll('{' + name + '}', String(replacement));
    }
    return value;
  };

  function log(message) {
    if (typeof message === 'string' && state.language !== 'zh-CN') {
      const phrases = {
        en: {
          '正在读取':'Reading ', '（第 ':' (attempt ', '/3 次）……':'/3)…',
          '请求达到 20 秒超时，正在中止……':'Request timed out after 20 seconds; aborting…',
          '请求超时（20 秒，包含响应内容读取）':'Request timed out (20 seconds, including response body)',
          '读取失败：':'Read failed: ', '读取失败':'Read failed',
          '已将 ':'Added ', ' 张图片加入审核清单；仅读取缩略图，尚未请求原图。':' image(s) to review; thumbnails only, originals not requested yet.',
          '作品详情':'artwork details', '图片分页':'artwork pages',
          '信息读取完成，共 ':'details loaded; pages: ', '页。':' page(s).',
          '正在读取，已忽略重复请求。':' is already being read; duplicate request ignored.',
          '已触发浏览器保存：':'Browser save triggered: ', '下载失败：':'Download failed: ',
          '下载队列已暂停。':'Queue paused.', '下载队列已继续。':'Queue resumed.',
          '清单':'List', '待下载':'Pending', '下载中':'Fetching', '成功':'Saved', '失败':'Failed'
        },
        ja: {
          '正在读取':'読み込み中：', '（第 ':'（', '/3 次）……':'/3回目）……',
          '请求达到 20 秒超时，正在中止……':'20秒でタイムアウトしました。中止しています…',
          '请求超时（20 秒，包含响应内容读取）':'リクエストがタイムアウトしました（本文を含む20秒）',
          '读取失败：':'読み込み失敗：', '读取失败':'読み込み失敗',
          '已将 ':'追加：', ' 张图片加入审核清单；仅读取缩略图，尚未请求原图。':'枚の画像を確認リストに追加しました。サムネイルのみ取得し、オリジナル画像は未取得です。',
          '作品详情':'作品詳細', '图片分页':'作品ページ',
          '信息读取完成，共 ':'詳細読み込み完了。ページ数：', '页。':'ページ。',
          '正在读取，已忽略重复请求。':'は読み込み中のため、重複リクエストを無視しました。',
          '已触发浏览器保存：':'ブラウザー保存を開始：', '下载失败：':'ダウンロード失敗：',
          '下载队列已暂停。':'ダウンロードキューを一時停止しました。', '下载队列已继续。':'ダウンロードキューを再開しました。',
          '清单':'リスト', '待下载':'待機中', '下载中':'取得中', '成功':'保存済み', '失败':'失敗'
        },
        'zh-TW': {
          '正在读取':'正在讀取', '（第 ':'（第 ', '/3 次）……':'/3 次）……',
          '请求达到 20 秒超时，正在中止……':'請求達到 20 秒逾時，正在中止……',
          '请求超时（20 秒，包含响应内容读取）':'請求逾時（20 秒，包含回應內容讀取）',
          '读取失败：':'讀取失敗：', '读取失败':'讀取失敗',
          '已将 ':'已將 ', ' 张图片加入审核清单；仅读取缩略图，尚未请求原图。':' 張圖片加入審核清單；僅讀取縮圖，尚未請求原圖。',
          '作品详情':'作品詳情', '图片分页':'圖片分頁',
          '信息读取完成，共 ':'資訊讀取完成，共 ', '页。':' 頁。',
          '正在读取，已忽略重复请求。':' 正在讀取，已忽略重複請求。',
          '已触发浏览器保存：':'已觸發瀏覽器儲存：', '下载失败：':'下載失敗：',
          '下载队列已暂停。':'下載佇列已暫停。', '下载队列已继续。':'下載佇列已繼續。',
          '清单':'清單', '待下载':'待下載', '下载中':'下載中', '成功':'成功', '失败':'失敗'
        }
      };
      const replacements = phrases[state.language] || {};
      for (const [source, target] of Object.entries(replacements)) message = message.replaceAll(source, target);
    }
    console.info(PREFIX, message);
    if (!state.log) return;
    const line = document.createElement('div');
    line.textContent = message;
    state.log.prepend(line);
    while (state.log.childElementCount > 80) state.log.lastChild.remove();
  }

  function safeName(value) {
    return String(value || 'pixiv')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .replace(/\s+/g, ' ').trim().slice(0, 140) || 'pixiv';
  }

  function artworkIdFromUrl(url) {
    try {
      return new URL(url, location.href).pathname.match(/\/artworks\/(\d+)/)?.[1] || null;
    } catch {
      return null;
    }
  }

  async function pixivJson(path, label) {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const controller = new AbortController();
      let timeoutId;
      try {
        log('正在读取' + label + '（第 ' + attempt + '/3 次）……');
        // The timeout must cover BOTH response headers and JSON body parsing.
        // Some stalled responses deliver headers but never finish the body.
        const requestPromise = (async () => {
          const response = await fetch(path, {
            credentials: 'include',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(t('apiError', { status: response.status }));
          const data = await response.json();
          if (data.error) throw new Error(data.message || t('apiBodyError'));
          return data.body;
        })();
        const timeoutPromise = new Promise((resolve, reject) => {
          timeoutId = setTimeout(() => {
            log(label + '请求达到 20 秒超时，正在中止……');
            controller.abort();
            reject(new Error('请求超时（20 秒，包含响应内容读取）'));
          }, 20000);
        });
        return await Promise.race([requestPromise, timeoutPromise]);
      } catch (error) {
        lastError = error;
        log(label + '读取失败：' + (error?.message || String(error)));
        if (attempt < 3) await sleep(attempt * 1000);
      } finally {
        clearTimeout(timeoutId);
      }
    }
    throw lastError || new Error('读取失败');
  }
  async function getArtworkTasks(id) {
    const [detail, pages] = await Promise.all([
      pixivJson('/ajax/illust/' + encodeURIComponent(id), L("作品详情")),
      pixivJson('/ajax/illust/' + encodeURIComponent(id) + '/pages', L("图片分页")),
    ]);
    if (!Array.isArray(pages) || !pages.length) throw new Error(t('noPages', { id }));
    const title = safeName(detail?.title || 'Pixiv');
    const artist = safeName(detail?.userName || 'Unknown');
    const artworkWidth = Number(detail?.width) || 0;
    const artworkHeight = Number(detail?.height) || 0;
    const artworkType = Number(detail?.illustType);
    const type = artworkType === 1 ? 'manga' : artworkType === 2 ? 'ugoira' : artworkType === 0 ? 'illustration' : 'unknown';
    const tags = Array.isArray(detail?.tags?.tags) ? detail.tags.tags.map(tag => String(tag?.tag || tag?.romaji || '')).filter(Boolean) : [];
    return pages.map((page, index) => {
      const urls = page?.urls || {};
      const original = urls.original || urls.regular || urls.small;
      const thumbnail = urls.thumb || urls.small || urls.regular;
      if (!original || !thumbnail) throw new Error(t('noImage', { page: index + 1 }));
      let ext = 'jpg';
      try {
        const pathname = new URL(original).pathname;
        ext = pathname.match(/\.([a-zA-Z0-9]+)$/)?.[1] || ext;
      } catch { /* retain jpg fallback */ }
      const task = {
        id,
        url: original,
        thumbnailUrl: thumbnail,
        filename: '', extension: ext,
        title, artist, page: index + 1, pageCount: pages.length, type, tags,
        contentRating: Number.isInteger(Number(detail?.xRestrict)) ? Number(detail.xRestrict) : null,
        width: Number(page?.width) || artworkWidth,
        height: Number(page?.height) || artworkHeight,
        originalSize: 0,
        alreadyBookmarked: Boolean(detail?.bookmarkData),
      };
      task.filename = formatFilename(task, ext);
      return task;
    });
  }

  function collectVisibleArtworkIds() {
    // On an artwork detail page, recommendations and related-work links are
    // not part of the current artwork. Restrict scanning to the page's own ID.
    const current = artworkIdFromUrl(location.href);
    if (current) return [current];
    const ids = new Set();
    document.querySelectorAll('a[href*="/artworks/"]').forEach((anchor) => {
      const id = artworkIdFromUrl(anchor.href);
      if (id) ids.add(id);
    });
    return [...ids];
  }

  function isSafariBrowser() {
    const ua = navigator.userAgent || '';
    return /Safari\//.test(ua) && !/(Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS)/.test(ua);
  }

  function renderSaveQueue() {
    if (state.status) {
      state.status.textContent = t('status', {
        c: state.reviewItems.length, q: state.queue.length, a: state.active, d: state.done, f: state.failed,
      }) + (state.paused ? t('paused') : '');
    }
    const selected = state.pendingSave.filter((item) => item.selected && (item.status === 'pending' || item.status === 'saved')).length;
    if (state.manualSaveButton) {
      state.manualSaveButton.textContent = L("保存所选图片（") + selected + '）';
      state.manualSaveButton.disabled = selected === 0;
      state.manualSaveButton.style.opacity = selected ? '1' : '0.55';
    }
    renderReviewList();
  }

  function formatFileSize(bytes) {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size <= 0) return L("尚未获取");
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
    if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + ' MB';
    return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }

  function readImageDimensions(blob) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(blob).then(bitmap => {
        const dimensions = { width: bitmap.width, height: bitmap.height };
        bitmap.close?.();
        return dimensions;
      }).catch(() => null);
    }
    return new Promise(resolve => {
      const objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.onload = () => {
        const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
        URL.revokeObjectURL(objectUrl);
        resolve(dimensions);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      image.src = objectUrl;
    });
  }

  function matchesAdvancedReviewFilters(item) {
    const filters = state.reviewAdvancedFilters;
    const terms = String(filters.keywords || '').trim().split(/\s+/).filter(Boolean).map(value => value.toLocaleLowerCase());
    const scopeValues = { title: item.title || '', artist: item.artist || '', id: item.id || '', tags: Array.isArray(item.tags) ? item.tags.join(' ') : '', filename: item.filename || '' };
    const searchable = filters.scopes.map(key => scopeValues[key] || '').join(' ').toLocaleLowerCase();
    if (terms.length) {
      const matches = terms.map(term => searchable.includes(term));
      if (filters.keywordMode === 'all' && !matches.every(Boolean)) return false;
      if (filters.keywordMode === 'any' && !matches.some(Boolean)) return false;
      if (filters.keywordMode === 'not' && matches.some(Boolean)) return false;
    }
    if (filters.types.length < 3 && !filters.types.includes(item.type || 'unknown')) return false;
    if (filters.contentRatings.length < 3 && !filters.contentRatings.includes(item.contentRating)) return false;
    for (const [filterKey, dimensionKey, minimum] of [['minWidth','width',true],['maxWidth','width',false],['minHeight','height',true],['maxHeight','height',false]]) {
      const raw = filters[filterKey];
      if (raw === '' || raw == null) continue;
      const limit = Number(raw), actual = Number(item[dimensionKey]) || 0;
      if (!(actual > 0) || (minimum ? actual < limit : actual > limit)) return false;
    }
    if (filters.orientations.length < 3) {
      const width = Number(item.width) || 0, height = Number(item.height) || 0;
      if (!(width > 0 && height > 0)) return false;
      const orientation = width > height ? 'landscape' : height > width ? 'portrait' : 'square';
      if (!filters.orientations.includes(orientation)) return false;
    }
    return true;
  }

  function getFilteredReviewItems() {
    const items = state.reviewItems.filter(item => {
      const statusMatch = state.reviewFilter === 'all' || (state.reviewFilter === 'pending' ? item.status !== 'saved' : item.status === 'saved');
      return statusMatch && matchesAdvancedReviewFilters(item);
    });
    const indexed = items.map((item, index) => ({ item, index }));
    const compareText = (a, b) => String(a || '').localeCompare(String(b || ''), 'zh-CN', { numeric: true, sensitivity: 'base' });
    indexed.sort((a, b) => {
      const x = a.item, y = b.item;
      let result = 0;
      switch (state.reviewSort) {
        case 'added-asc': result = (x.addedAt || 0) - (y.addedAt || 0); break;
        case 'artist': result = compareText(x.artist, y.artist); break;
        case 'id': result = compareText(x.id, y.id); break;
        case 'page': result = compareText(x.id, y.id) || (Number(x.page) || 0) - (Number(y.page) || 0); break;
        case 'filename': result = compareText(x.filename, y.filename); break;
        case 'added-desc':
        default: result = (y.addedAt || 0) - (x.addedAt || 0); break;
      }
      return result || a.index - b.index;
    });
    return indexed.map(entry => entry.item);
  }

  function updateReviewToolbar() {
    if (!state.reviewToolbar) return;
    const all = state.reviewItems.length;
    const pending = state.reviewItems.filter(item => item.status !== 'saved').length;
    const saved = all - pending;
    state.reviewFilterButtons?.forEach(({ value, element }) => {
      const count = value === 'all' ? all : value === 'pending' ? pending : saved;
      element.textContent = (value === 'all' ? L("全部") : value === 'pending' ? L("未保存") : L("已保存")) + '（' + count + '）';
      element.style.borderColor = state.reviewFilter === value ? '#7bb8ff' : '#777';
    });
    const visible = getFilteredReviewItems();
    const selectable = visible.filter(item => item.status !== 'queued' && item.status !== 'downloading');
    const selected = selectable.filter(item => item.selected).length;
    if (state.reviewSelectionCount) state.reviewSelectionCount.textContent = L("当前筛选：") + visible.length + ' 张 · 已选 ' + selected + ' 张';
    if (state.reviewSelectAllButton) state.reviewSelectAllButton.disabled = selectable.length === 0 || selected === selectable.length;
    if (state.reviewInvertButton) state.reviewInvertButton.disabled = selectable.length === 0;
    if (state.reviewClearSelectionButton) state.reviewClearSelectionButton.disabled = selected === 0;
    if (state.reviewDeleteSelectedButton) state.reviewDeleteSelectedButton.disabled = selected === 0;
  }

  function changeVisibleSelection(mode) {
    const visible = getFilteredReviewItems().filter(item => item.status !== 'queued' && item.status !== 'downloading');
    if (mode === 'all') visible.forEach(item => { item.selected = true; });
    else if (mode === 'invert') visible.forEach(item => { item.selected = !item.selected; });
    else visible.forEach(item => { item.selected = false; });
    renderSaveQueue();
  }

  function deleteSelectedReviewItems() {
    const selected = getFilteredReviewItems().filter(item => item.selected && item.status !== 'queued' && item.status !== 'downloading');
    if (!selected.length) return;
    if (!window.confirm('确定从图片管理器中删除选中的 ' + selected.length + ' 张图片记录吗？此操作不会删除已经保存到磁盘的文件。')) return;
    selected.forEach(removeReviewItem);
    log('[审核] 已批量移除 ' + selected.length + ' 张图片记录。');
    renderSaveQueue();
  }

  function renderReviewList() {
    if (!state.reviewList) return;
    state.reviewList.replaceChildren();
    if (state.reviewGrid) state.reviewGrid.replaceChildren();
    if (state.previewRail) {
      state.previewRail.replaceChildren();
      for (const item of state.reviewItems.slice(-14)) {
        const thumb = document.createElement('img'); thumb.src = item.previewUrl; thumb.title = item.filename;
        thumb.style.cssText = 'width:54px;height:64px;object-fit:cover;border-radius:5px;cursor:pointer;background:#252525;flex:none;';
        thumb.addEventListener('click', () => { if (state.reviewModal) state.reviewModal.style.display = 'flex'; });
        state.previewRail.append(thumb);
      }
      if (state.reviewItems.length) { const more = button(L("查看全部"), () => { if (state.reviewModal) state.reviewModal.style.display = 'flex'; }); more.style.flex = 'none'; state.previewRail.append(more); }
      else state.previewRail.textContent = L("暂无图片预览");
    }
    if (!state.reviewGrid) return;
    state.reviewGrid.replaceChildren();
    const filtered = getFilteredReviewItems();
    updateReviewToolbar();
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.textContent = L("当前分类暂无图片。");
      empty.style.cssText = 'padding:14px;color:#aaa;text-align:center;font-size:12px;grid-column:1/-1;';
      state.reviewGrid.append(empty);
      return;
    }
    for (const item of filtered) {
      const card = document.createElement('div');
      card.className='pud-art-card';
      card.style.cssText = 'display:flex;gap:9px;padding:8px;border:1px solid #444;border-radius:8px;align-items:flex-start;min-width:0;';
      const image = document.createElement('img');
      image.className='pud-art-image';
      image.src = item.previewUrl; image.alt = item.filename; image.loading = 'lazy';
      image.style.cssText = 'width:76px;height:92px;object-fit:contain;background:#252525;border-radius:5px;flex:none;';
      const body = document.createElement('div');
      body.className='pud-art-body';
      body.style.cssText = 'min-width:0;flex:1;font-size:11px;';
      const titleRow = document.createElement('div');
      titleRow.className='pud-art-title-row';
      titleRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;';
      const title = document.createElement('div');
      title.textContent = item.title || item.filename;
      title.className='pud-art-title';
      title.style.cssText = 'font-weight:600;overflow-wrap:anywhere;min-width:0;flex:1;';
      titleRow.append(title);
      if (item.contentRating === 1 || item.contentRating === 2) {
        const ratingBadge = document.createElement('span');
        ratingBadge.className='pud-rating-badge '+(item.contentRating===2?'pud-rating-r18g':'pud-rating-r18');
        ratingBadge.textContent = item.contentRating === 2 ? 'R-18G' : 'R-18';
        ratingBadge.title = item.contentRating === 2 ? 'Pixiv R-18G' : 'Pixiv R-18';
        ratingBadge.style.cssText = 'display:inline-block;flex:none;padding:2px 6px;border:1px solid ' + (item.contentRating === 2 ? '#d66b75' : '#c58b48') + ';border-radius:5px;background:' + (item.contentRating === 2 ? '#54272d' : '#49351f') + ';color:' + (item.contentRating === 2 ? '#ffb5bd' : '#ffd49a') + ';font-size:10px;font-weight:700;line-height:1.4;';
        titleRow.append(ratingBadge);
      }
      const meta = document.createElement('div');
      meta.className='pud-art-meta';
      meta.textContent = (item.artist || L("未知作者")) + ' · ' + item.id + ' · ' + item.page + '/' + item.pageCount;
      meta.style.cssText = 'color:#aaa;margin-bottom:5px;';
      const imageDetails = document.createElement('div');
      imageDetails.className='pud-art-details';
      imageDetails.textContent = L("原图：") + (item.width > 0 && item.height > 0 ? item.width + ' × ' + item.height + ' px' : L("尺寸待获取")) + ' · ' + L("大小：") + formatFileSize(item.originalSize);
      imageDetails.style.cssText = 'color:#9eb6ca;margin-bottom:5px;overflow-wrap:anywhere;';
      const filename = document.createElement('div');
      filename.className='pud-art-filename';
      filename.textContent = item.filename;
      filename.style.cssText = 'color:#aaa;overflow-wrap:anywhere;margin-bottom:6px;';
      const status = document.createElement('div');
      const statusText = item.status === 'saved' ? L("已触发保存") : item.status === 'queued' ? L("等待获取原图") : item.status === 'downloading' ? (item.progressTotal > 0 ? '正在获取原图 · ' + Math.round(item.progressLoaded / item.progressTotal * 100) + '%' : '正在获取原图 · 等待数据') : L("等待选择保存");
      status.className='pud-art-status';
      status.textContent = statusText;
      item.progressStatusElement = status;
      status.style.cssText = 'color:' + (item.status === 'saved' ? '#7bd88f' : '#e6c477') + ';margin-bottom:5px;';
      body.append(titleRow, meta, imageDetails, filename, status);
      if (item.status === 'queued' || item.status === 'downloading') {
        const track = document.createElement('div');
        track.style.cssText = 'height:6px;width:100%;overflow:hidden;border-radius:6px;background:#3b3b3b;margin:0 0 8px;';
        const fill = document.createElement('div');
        const pct = item.progressTotal > 0 ? Math.min(100, item.progressLoaded / item.progressTotal * 100) : 0;
        fill.style.cssText = 'height:100%;width:' + pct + '%;background:#55a6f7;transition:width .2s;';
        item.progressFillElement = fill;
        track.append(fill);
        body.append(track);
      }
      const actions = document.createElement('div');
      actions.className='pud-art-actions';
      actions.style.cssText = 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;';
      const label = document.createElement('label');
      label.style.cssText = 'display:flex;gap:4px;align-items:center;';
      const check = document.createElement('input');
      check.type = 'checkbox'; check.checked = item.selected;
      check.disabled = item.status === 'queued' || item.status === 'downloading';
      check.addEventListener('change', () => { item.selected = check.checked; renderSaveQueue(); });
      label.append(check, document.createTextNode(L("保留")));
      actions.append(label);
      const remove = document.createElement('button');
      remove.textContent = L("删除记录");
      remove.style.cssText = 'border:0;background:none;color:#ff7777;padding:0;cursor:pointer;';
      remove.disabled = item.status === 'queued' || item.status === 'downloading';
      remove.title = remove.disabled ? '正在获取原图，暂时不能删除' : '仅从图片管理器移除此记录，不会删除磁盘文件';
      remove.addEventListener('click', () => removeReviewItem(item));
      actions.append(remove);
      body.append(actions);
      image.style.cursor = 'zoom-in'; image.addEventListener('click', () => window.open(item.previewUrl, '_blank', 'noopener'));
      card.append(image, body); state.reviewGrid.append(card);
    }
  }

  function removeReviewItem(item) {
    if (!item || item.status === 'queued' || item.status === 'downloading') return;
    const reviewIndex = state.reviewItems.indexOf(item);
    if (reviewIndex < 0) return;
    const wasSaved = item.status === 'saved';
    item.status = 'removed';
    item.selected = false;
    const index = state.pendingSave.indexOf(item);
    if (index >= 0) state.pendingSave.splice(index, 1);
    state.reviewItems.splice(reviewIndex, 1);
    if (item.blob) item.blob = null;
    if (item.url && !state.reviewItems.some(other => other.url === item.url) && !state.queue.some(task => task.url === item.url)) state.seen.delete(item.url);
    log((wasSaved ? '[审核] 已从管理器移除已保存记录（磁盘文件不受影响）：' : '[审核] 已移除待保存记录：') + item.filename);
    renderSaveQueue();
  }

  function readTokenFromDocument(doc) {
    // Legacy Pixiv global-data meta tag.
    const globalData = doc.querySelector('#meta-global-data, meta[name="global-data"], meta[name="meta-global-data"]')?.content || '';
    if (globalData) {
      try {
        const parsed = JSON.parse(globalData);
        if (parsed?.token) return parsed.token;
      } catch { /* try Next.js and script fallbacks */ }
    }

    // Current Pixiv Next.js payload:
    // props.pageProps.serverSerializedPreloadedState.api.token
    const nextData = doc.querySelector('#__NEXT_DATA__')?.textContent || '';
    if (nextData) {
      try {
        const parsed = JSON.parse(nextData);
        const serialized = parsed?.props?.pageProps?.serverSerializedPreloadedState;
        const preloaded = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
        if (preloaded?.api?.token) return preloaded.api.token;
        if (preloaded?.token) return preloaded.token;
      } catch { /* try script fallbacks */ }
    }

    const scriptText = [...doc.scripts].map(script => script.textContent || '').join('\n');
    const patterns = [
      /pixiv\.context\.token\s*=\s*["']([^"']+)["']/,
      /(?:^|[;\s])token\s*[:=]\s*["']([A-Za-z0-9_-]{16,})["']/,
    ];
    for (const pattern of patterns) {
      const match = scriptText.match(pattern);
      if (match?.[1]) return match[1];
    }
    const csrfMeta = doc.querySelector('meta[name="csrf-token"]')?.content;
    return csrfMeta || '';
  }

  async function getPixivCsrfToken() {
    const direct = readTokenFromDocument(document) || window.pixiv?.context?.token || window.globalData?.token || '';
    if (direct) return direct;

    // Request Pixiv's homepage first: the current page may be an SPA route
    // whose server response omits the bootstrap payload.
    const candidates = [location.origin + '/', location.href];
    let lastStatus = '';
    for (const url of candidates) {
      const response = await fetch(url, {
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      if (!response.ok) {
        lastStatus = 'HTTP ' + response.status;
        continue;
      }
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const token = readTokenFromDocument(doc);
      if (token) return token;
    }
    throw new Error('无法从当前页面或 Pixiv 首页读取 CSRF Token' + (lastStatus ? '（' + lastStatus + '）' : '') + '。请确认已登录 Pixiv 后刷新页面。');
  }

  async function bookmarkArtwork(task) {
    if (!state.autoBookmark || task.alreadyBookmarked || state.bookmarked.has(task.id)) return;
    if (state.bookmarkPromises.has(task.id)) return state.bookmarkPromises.get(task.id);
    const promise = (async () => {
      const token = await getPixivCsrfToken();
      if (!token) throw new Error('Pixiv CSRF Token 为空');
      const response = await fetch('/ajax/illusts/bookmarks/add', {
        method: 'POST', credentials: 'same-origin',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json; charset=utf-8', 'x-csrf-token': token },
        body: JSON.stringify({ illust_id: task.id, restrict: state.bookmarkPrivate ? 1 : 0, comment: '', tags: [] }),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error('收藏请求 HTTP ' + response.status + (detail ? '：' + detail.slice(0, 180) : ''));
      }
      const data = await response.json();
      if (data.error || data.body?.error) throw new Error(data.message || data.body?.message || 'Pixiv 拒绝了收藏请求');
      state.bookmarked.add(task.id);
      log('[收藏] 已自动收藏作品：' + task.id + '（' + (state.bookmarkPrivate ? '私密' : '公开') + '）');
    })();
    state.bookmarkPromises.set(task.id, promise);
    try { await promise; } finally { state.bookmarkPromises.delete(task.id); }
  }

  function triggerNativeSave(item) {
    if (!item?.blob) return false;
    let objectUrl;
    try {
      item.filename = formatFilename(item, item.extension);
      objectUrl = URL.createObjectURL(item.blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = item.filename;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      const wasSaved = item.status === 'saved';
      item.status = 'saved';
      item.selected = false;
      log(wasSaved
        ? '[保存] 该图片之前已触发过保存，本次再次触发：' + item.filename
        : '[保存] 已触发浏览器保存：' + item.filename);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 120000);
      renderSaveQueue();
      return true;
    } catch (error) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      log('[保存] 触发失败，图片仍保留在审核列表：' + (error?.message || String(error)));
      return false;
    }
  }

  async function manualSavePending() {
    const selected = state.pendingSave.filter(entry => entry.selected && (entry.status === 'pending' || entry.status === 'saved'));
    if (!selected.length) return log('[保存] 请先勾选至少一张要保存的图片。');
    let started = 0;
    const cached = [];
    for (const item of selected) {
      item.filename = formatFilename(item, item.extension);
      if (item.blob) {
        if (triggerNativeSave(item)) cached.push(item);
        continue;
      }
      item.status = 'queued';
      item.progressLoaded = 0; item.progressTotal = 0;
      item.selected = false;
      state.queue.push({ ...item, reviewItem: item });
      started += 1;
    }
    renderStatus();
    if (started) {
      log('[保存] 已启动 ' + started + ' 张图片的原图获取；获取完成后将自动触发浏览器保存。');
      pump();
    }
    for (const item of cached) {
      try { await bookmarkArtwork(item); }
      catch (error) { log('[收藏失败] 作品 ' + item.id + '：' + (error?.message || String(error))); }
    }
    if (!started && !cached.length) log('[保存] 没有可启动的图片。');
  }

  function saveBlob(blob, filename, task) {
    if (task.reviewItem) task.reviewItem.blob = blob;
    if (isSafariBrowser()) {
      return new Promise((resolve) => {
        const item = task.reviewItem;
        if (!item) {
          resolve(false);
          return;
        }
        item.blob = blob;
        item.status = 'downloading';
        resolve(triggerNativeSave(item));
      });
    }
    return new Promise((resolve, reject) => {
      if (typeof GM_download !== 'function') {
        reject(new Error(t('noGM')));
        return;
      }
      // Tampermonkey supports Blob downloads in GM_download since v5.4.6226.
      log('[保存] 准备调用 GM_download：' + filename);
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        state.pendingSave.push({ blob, filename, resolve: () => {} });
        log('[保存] GM_download 60 秒内没有返回回调；原图已暂存，可点击“手动保存待测图片”测试 Safari 原生下载。');
        reject(new Error('GM_download 回调超时（60 秒）；原图已暂存等待手动保存测试'));
      }, 60000);
      const finish = (callback, value, message) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        log(message);
        callback(value);
      };
      try {
      const info = typeof GM_info !== 'undefined' ? GM_info : null;
      log('[诊断] Tampermonkey 下载模式：' + (info?.downloadMode || '未知') + '；Tampermonkey 版本：' + (info?.version || '未知') + '。');
      const downloadResult = GM_download({
        url: blob,
        name: filename,
        saveAs: false,
        onload: () => finish(resolve, true, '[保存] GM_download onload：下载完成。'),
        onerror: (error) => {
          const reason = error?.error || 'unknown';
          const details = error?.details ? ': ' + error.details : '';
          finish(reject, new Error(reason + details), '[保存] GM_download onerror：' + reason + details);
        },
        ontimeout: () => finish(reject, new Error('Download timed out'), '[保存] GM_download ontimeout：下载超时。'),
      });
      log('[诊断] GM_download 已返回；返回值类型：' + typeof downloadResult + '。');
      } catch (error) {
        finish(reject, error, '[保存] 调用 GM_download 时抛出异常：' + (error?.message || String(error)));
      }
    });
  }

  function download(task) {
    task.filename = formatFilename(task, task.extension);
    return new Promise((resolve, reject) => {
      const gmXhr = typeof GM_xmlhttpRequest === 'function'
        ? GM_xmlhttpRequest
        : (typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
          ? GM.xmlHttpRequest.bind(GM)
          : null);
      if (!gmXhr) { reject(new Error(t('noXHR'))); return; }
      const item = task.reviewItem;
      let requestHandle = null;
      let settled = false;
      let lastPaint = 0;
      let stallTimer = null;
      let hardTimer = null;
      const clearRequestTimers = () => { clearTimeout(stallTimer); clearTimeout(hardTimer); };
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        clearRequestTimers();
        callback(value);
      };
      const abortRequest = (reason) => {
        if (settled) return;
        log('[下载] ' + reason + '，主动中止：' + task.filename);
        try { requestHandle?.abort?.(); } catch (error) {
          log('[下载] 中止请求时发生异常：' + (error?.message || String(error)));
        }
        finish(reject, new Error(reason));
      };
      const armStallTimer = () => {
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => abortRequest('原图请求连续 90 秒没有收到新数据'), 90000);
      };
      armStallTimer();
      hardTimer = setTimeout(() => abortRequest('原图请求总时长超过 5 分钟'), 300000);
      log('[下载] 开始请求原图：' + task.filename + '；当前并发 ' + state.active + '/' + state.maxConcurrent + '。');
      try {
        requestHandle = gmXhr({
          method: 'GET',
          url: task.url,
          responseType: 'blob',
          headers: { Referer: 'https://www.pixiv.net/artworks/' + encodeURIComponent(task.id) },
          fetch: false,
          timeout: 300000,
          onprogress: (event) => {
            if (settled || !item) return;
            armStallTimer();
            item.progressLoaded = Number(event.loaded) || 0;
            item.progressTotal = event.lengthComputable ? (Number(event.total) || 0) : 0;
            const now = Date.now();
            if (now - lastPaint > 250 || (item.progressTotal > 0 && item.progressLoaded >= item.progressTotal)) {
              lastPaint = now;
              const pct = item.progressTotal > 0 ? Math.min(100, item.progressLoaded / item.progressTotal * 100) : 0;
              if (item.progressFillElement) item.progressFillElement.style.width = pct + '%';
              if (item.progressStatusElement) item.progressStatusElement.textContent = item.progressTotal > 0
                ? '正在获取原图 · ' + Math.round(pct) + '%'
                : '正在获取原图 · 已接收 ' + (item.progressLoaded / 1024).toFixed(0) + ' KB';
            }
          },
          onload: async (response) => {
            if (settled) return;
            clearRequestTimers(); // The transfer is complete; do not time out the subsequent browser-save step.
            log('[下载] 原图请求返回：HTTP ' + response.status + '。');
            if (response.status < 200 || response.status >= 300) {
              finish(reject, new Error('图片服务器 HTTP ' + response.status + (response.statusText ? ' ' + response.statusText : '')));
              return;
            }
            const blob = response.response;
            if (!blob || typeof blob.size !== 'number' || typeof blob.slice !== 'function' || blob.size === 0) {
              finish(reject, new Error(t('emptyImage')));
              return;
            }
            if (item) {
              item.originalSize = blob.size;
              item.progressLoaded = blob.size; item.progressTotal = blob.size;
              if (item.progressFillElement) item.progressFillElement.style.width = '100%';
              if (item.progressStatusElement) item.progressStatusElement.textContent = '原图获取完成 · 100%';
              if (!(item.width > 0 && item.height > 0)) {
                const dimensions = await readImageDimensions(blob);
                if (dimensions) { item.width = dimensions.width; item.height = dimensions.height; }
              }
              renderReviewList();
            }
            log('[下载] Blob 接收完成：' + (blob.size / 1024).toFixed(1) + ' KB。');
            try {
              const saved = await saveBlob(blob, task.filename, task);
              finish(resolve, saved !== false);
            } catch (error) { finish(reject, error); }
          },
          onerror: (response) => {
            log('[下载] 图片请求 onerror：HTTP ' + (response?.status || '未知') + '。');
            finish(reject, new Error('图片请求失败' + (response?.status ? '（HTTP ' + response.status + '）' : '')));
          },
          ontimeout: () => {
            log('[下载] 图片请求触发 Tampermonkey 60 秒超时。');
            finish(reject, new Error('图片请求超时（Tampermonkey 60 秒）'));
          },
        });
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  function renderStatus() {
    if (!state.status) return;
    renderSaveQueue();
    const total = state.queue.length + state.active + state.done + state.failed + state.skipped;
    const finished = state.done + state.failed;
    state.progress.textContent = t('progress', { p: total ? Math.round(finished / total * 100) : 0 });
  }

  async function runTask(task) {
    try {
      if (task.reviewItem) { task.reviewItem.status = 'downloading'; task.reviewItem.progressLoaded = 0; task.reviewItem.progressTotal = 0; renderReviewList(); }
      const saved = await download(task);
      if (saved) {
        state.done += 1;
        if (task.reviewItem) {
          task.reviewItem.status = 'saved';
          task.reviewItem.selected = false;
        }
        log(t('downloaded', { name: task.filename }));
        try { await bookmarkArtwork(task); }
        catch (error) { log('[收藏失败] 作品 ' + task.id + '：' + (error?.message || String(error))); }
      } else {
        state.skipped += 1;
        if (task.reviewItem) { task.reviewItem.status = 'pending'; task.reviewItem.selected = true; }
        log('[审核] 已跳过：' + task.filename);
      }
    } catch (error) {
      state.failed += 1;
      if (task.reviewItem) { task.reviewItem.status = 'pending'; task.reviewItem.selected = true; }
      state.seen.delete(task.url);
      log(t('failed', { name: task.filename, reason: error.message }));
    }
    renderStatus();
  }

  function pump() {
    if (state.paused) return;
    const concurrencyLimit = isSafariBrowser() ? Math.min(2, state.maxConcurrent) : state.maxConcurrent;
    while (!state.paused && state.active < concurrencyLimit && state.queue.length) {
      const task = state.queue.shift();
      state.active += 1;
      renderStatus();
      runTask(task).finally(() => {
        state.active = Math.max(0, state.active - 1);
        renderStatus();
        pump();
      });
    }
  }

  function enqueueReview(tasks) {
    let added = 0, skipped = 0;
    for (const task of tasks) {
      if (!task?.url || state.seen.has(task.url)) { skipped += 1; continue; }
      state.seen.add(task.url);
      const item = { ...task, addedAt: Date.now(), previewUrl: task.thumbnailUrl || task.url, blob: null, selected: true, status: 'pending' };
      state.pendingSave.push(item);
      state.reviewItems.push(item);
      added += 1;
    }
    log('已将 ' + added + ' 张图片加入审核清单；仅读取缩略图，尚未请求原图。' + (skipped ? '（跳过重复项 ' + skipped + ' 个）' : ''));
    renderSaveQueue();
  }


  async function readAndEnqueue(id) {
    if (state.reading.has(id)) {
      log('作品 ' + id + ' 正在读取，已忽略重复请求。');
      return;
    }
    state.reading.add(id);
    try {
      const tasks = await getArtworkTasks(id);
      log('作品 ' + id + ' 信息读取完成，共 ' + tasks.length + ' 页。');
      enqueueReview(tasks);
    } catch (error) {
      log(t('readFailed', { id, reason: error.message }));
    } finally {
      state.reading.delete(id);
    }
  }

  async function addCurrentArtwork() {
    const id = artworkIdFromUrl(location.href);
    if (!id) return log(t('notArtwork'));
    await readAndEnqueue(id);
  }

  async function addVisibleWorks() {
    const ids = collectVisibleArtworkIds();
    if (!ids.length) return log(t('noWorks'));
    log(t('scanning', { n: ids.length }));
    for (const id of ids) {
      await readAndEnqueue(id);
      await sleep(180);
    }
  }

  function artworkAnchorFromTarget(target) {
    const element = target instanceof Element ? target : target?.parentElement;
    const anchor = element?.closest?.('a[href*="/artworks/"]');
    if (!anchor || !anchor.href) return null;
    try {
      const url = new URL(anchor.href, location.href);
      if (url.hostname !== 'www.pixiv.net' && url.hostname !== 'pixiv.net') return null;
    } catch { return null; }
    return anchor;
  }

  function artworkIsInReview(id) {
    return state.reviewItems.some(item => String(item.id) === String(id));
  }

  function updatePickerAnchor(anchor) {
    if (!anchor) return;
    const image = anchor.querySelector('img');
    if (!image) return;
    const original = state.pickerStyleBackup.get(image);
    if (original) {
      image.style.outline = original.outline;
      image.style.outlineOffset = original.outlineOffset;
      image.style.borderRadius = original.borderRadius;
      state.pickerStyleBackup.delete(image);
    }
  }

  function refreshPickerArtwork(id) {
    document.querySelectorAll('a[href*="/artworks/"]').forEach(anchor => {
      if (!id || artworkIdFromUrl(anchor.href) === String(id)) updatePickerAnchor(anchor);
    });
  }

  function setPickerActive(active) {
    state.pickerActive = Boolean(active);
    if (!state.pickerActive) {
      state.pickerHoverAnchor = null;
      document.querySelectorAll('a[href*="/artworks/"]').forEach(anchor => updatePickerAnchor(anchor));
    }
    if (state.pickerButton) {
      state.pickerButton.style.background = state.pickerActive ? '#176b43' : '#303030';
      state.pickerButton.style.borderColor = state.pickerActive ? '#35c979' : '#666';
      state.pickerButton.style.boxShadow = state.pickerActive ? '0 0 0 2px #35c97955' : 'none';
      state.pickerButton.setAttribute('aria-pressed', state.pickerActive ? 'true' : 'false');
      state.pickerButton.title = state.pickerActive
        ? '拾取模式已开启：左键切换作品，右键退出'
        : '鼠标拾取作品：左键切换加入/移除，右键退出';
    }
    document.documentElement.style.cursor = state.pickerActive ? 'crosshair' : '';
    if (state.pickerActive) log('鼠标拾取模式已开启：左键添加/取消作品，右键退出。');
    else log('鼠标拾取模式已关闭。');
  }

  async function togglePickedArtwork(id) {
    if (!id || state.pickerReading.has(id)) return;
    const existing = state.reviewItems.filter(item => String(item.id) === String(id));
    if (existing.length) {
      const locked = existing.filter(item => item.status === 'queued' || item.status === 'downloading');
      if (locked.length) {
        log('作品 ' + id + ' 正在获取原图，当前无法从清单取消。');
        return;
      }
      existing.forEach(removeReviewItem);
      log('已从下载清单取消作品 ' + id + '（' + existing.length + ' 张图片）。');
      refreshPickerArtwork(id);
      return;
    }
    state.pickerReading.add(id);
    try {
      await readAndEnqueue(id);
      refreshPickerArtwork(id);
      if (artworkIsInReview(id)) log('已通过鼠标拾取加入作品 ' + id + '。');
    } finally {
      state.pickerReading.delete(id);
    }
  }

  function installArtworkPicker() {
    document.addEventListener('pointerover', event => {
      if (!state.pickerActive) return;
      const anchor = artworkAnchorFromTarget(event.target);
      if (!anchor || anchor === state.pickerHoverAnchor) return;
      if (state.pickerHoverAnchor) updatePickerAnchor(state.pickerHoverAnchor);
      state.pickerHoverAnchor = anchor;
      updatePickerAnchor(anchor);
    }, true);

    document.addEventListener('pointerout', event => {
      if (!state.pickerActive || !state.pickerHoverAnchor) return;
      const next = event.relatedTarget;
      if (next instanceof Node && state.pickerHoverAnchor.contains(next)) return;
      const previous = state.pickerHoverAnchor;
      state.pickerHoverAnchor = null;
      updatePickerAnchor(previous);
    }, true);

    document.addEventListener('click', event => {
      if (!state.pickerActive || event.button !== 0) return;
      if (event.target instanceof Element && (event.target.closest('#pud-panel, #pud-review-modal') || event.target.closest('input,button,textarea,select'))) return;
      const anchor = artworkAnchorFromTarget(event.target);
      const id = anchor && artworkIdFromUrl(anchor.href);
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      togglePickedArtwork(id);
    }, true);

    document.addEventListener('contextmenu', event => {
      if (!state.pickerActive) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setPickerActive(false);
    }, true);
  }

  function button(label, action) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', action);
    Object.assign(element.style, {
      border: '1px solid #666', borderRadius: '7px', padding: '8px 9px',
      background: '#303030', color: '#fff', cursor: 'pointer', fontSize: '12px', minWidth: '0',
    });
    return element;
  }

  function renderPanelLanguage() {
    if (!state.panel) return;
    renderStatus();
  }

  function mountPanel() {
    if (state.panel || !document.body) return;
    const designStyle=document.createElement('style');
    designStyle.id='pud-design-system';
    designStyle.textContent=`
      #pud-panel,#pud-review-modal{--bg:#171a20;--surface:#20252d;--surface2:#272e38;--line:#3b4552;--fg:#f2f5f8;--muted:#aab4c1;--accent:#48a8f5;--red:#ff8790;color:var(--fg);color-scheme:dark;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      #pud-panel{width:min(390px,calc(100vw - 24px))!important;max-height:86vh!important;background:var(--bg)!important;color:var(--fg)!important;border:1px solid var(--line)!important;border-radius:18px!important;box-shadow:0 22px 65px #0009!important;overflow:auto!important}
      #pud-panel .pud-panel-header{position:sticky;top:0;z-index:3;background:var(--bg);padding:15px 18px!important;border-bottom:1px solid var(--line)!important;font-size:14px!important;letter-spacing:-.02em}
      #pud-panel button,#pud-review-modal button{font-family:inherit!important;font-size:12px!important;font-weight:600!important;min-height:36px;border-radius:10px!important;transition:background .15s,border-color .15s}
      #pud-panel button:focus-visible,#pud-review-modal button:focus-visible{outline:3px solid var(--accent)!important;outline-offset:2px}
      #pud-panel .pud-controls{gap:8px!important;padding:14px 16px 10px!important}
      #pud-panel .pud-controls>button{background:var(--surface)!important;color:var(--fg)!important;border:1px solid var(--line)!important;padding:10px 12px!important}
      #pud-panel .pud-controls>button:first-child{grid-column:1/-1;background:var(--accent)!important;border-color:var(--accent)!important;color:white!important;min-height:44px}
      #pud-panel .pud-status{margin:0 16px 8px!important;padding:12px 13px!important;background:var(--surface)!important;border:1px solid var(--line)!important;border-radius:13px!important;color:var(--muted)!important;font-size:12px!important}
      #pud-panel .pud-progress{padding:0 17px 12px!important;color:var(--accent)!important}
      #pud-panel label{color:var(--muted)!important;font-size:12px!important}
      #pud-panel input[type=text],#pud-panel select{background:var(--surface)!important;color:var(--fg)!important;border:1px solid var(--line)!important;border-radius:9px!important;min-height:34px}
      #pud-panel input[type=checkbox],#pud-review-modal input[type=checkbox]{accent-color:var(--accent)}
      #pud-panel #pud-settings{margin:0 16px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
      #pud-settings summary{cursor:pointer;list-style:none;padding:11px 13px;font-size:12px;font-weight:650;color:var(--muted)}
      #pud-settings summary::-webkit-details-marker{display:none}#pud-settings summary:after{content:"＋";float:right}#pud-settings[open] summary:after{content:"−"}
      #pud-settings>label{padding:7px 13px!important}
      #pud-settings>input,#pud-settings>div{margin-left:13px!important;margin-right:13px!important;max-width:calc(100% - 26px)!important}
      #pud-panel .pud-preview-title{padding:13px 17px 5px!important;border-top:1px solid var(--line)!important;font-size:12px}
      #pud-panel .pud-preview-rail{padding:8px 16px 13px!important;gap:8px!important}
      #pud-panel .pud-preview-rail img{width:52px!important;height:62px!important;border-radius:8px!important;border:1px solid var(--line)}
      #pud-panel .pud-log-header{padding:9px 16px!important;border-top:1px solid var(--line)!important;color:var(--muted)}
      #pud-panel .pud-log-header button{min-height:28px!important;padding:4px 9px!important;background:transparent!important;border:1px solid var(--line)!important;color:var(--muted)!important}
      #pud-panel .pud-log-box{margin:0 14px 14px!important;padding:10px 12px!important;max-height:130px!important;background:var(--surface)!important;border:1px solid var(--line)!important;border-radius:11px;color:var(--muted)!important;font-size:11px!important}
      #pud-review-modal{background:#080b10ed!important;backdrop-filter:blur(16px);padding:2vh 2vw!important}
      #pud-review-modal .pud-manager-window{width:min(1180px,96vw)!important;height:min(92vh,940px)!important;background:var(--bg)!important;color:var(--fg)!important;border:1px solid var(--line)!important;border-radius:20px!important;box-shadow:0 28px 90px #0009!important}
      #pud-review-modal .pud-manager-header{padding:16px 20px!important;gap:9px!important;background:var(--bg);border-bottom:1px solid var(--line)!important}
      #pud-review-modal .pud-manager-header strong{font-size:18px!important;letter-spacing:-.03em;margin-right:auto}
      #pud-review-modal .pud-manager-header button,#pud-review-modal .pud-manager-toolbar button{background:var(--surface)!important;color:var(--muted)!important;border:1px solid var(--line)!important;padding:8px 12px!important}
      #pud-review-modal .pud-manager-toolbar{padding:10px 18px!important;gap:7px!important;background:var(--bg);border-bottom:1px solid var(--line)!important}
      #pud-review-modal .pud-manager-toolbar label{color:var(--muted)!important}
      #pud-review-modal select,#pud-review-modal input[type=number]{background:var(--surface)!important;color:var(--fg)!important;border:1px solid var(--line)!important;border-radius:9px!important;min-height:34px}
      #pud-review-modal .pud-advanced-panel{padding:14px 18px!important;background:var(--surface)!important;border-bottom:1px solid var(--line)!important}
      #pud-review-modal .pud-filter-grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))!important;gap:10px!important}
      #pud-review-modal .pud-filter-section{background:var(--bg)!important;border:1px solid var(--line)!important;border-radius:12px!important;padding:13px!important}
      #pud-review-modal .pud-filter-section strong{color:var(--fg)!important}
      #pud-review-modal .pud-filter-section label{color:var(--muted)!important}
      #pud-review-modal .pud-review-grid{grid-template-columns:repeat(auto-fill,minmax(190px,1fr))!important;gap:13px!important;padding:16px 18px!important}
      #pud-review-modal .pud-art-card{display:flex!important;flex-direction:column!important;gap:0!important;padding:0!important;position:relative!important;overflow:hidden!important;background:var(--surface)!important;border:1px solid var(--line)!important;border-radius:13px!important;transition:border-color .15s,transform .15s}
      #pud-review-modal .pud-art-card:hover{border-color:var(--accent)!important;transform:translateY(-2px)}
      #pud-review-modal .pud-art-image{width:100%!important;height:auto!important;aspect-ratio:4/5!important;object-fit:contain!important;background:var(--surface2)!important;border-radius:0!important}
      #pud-review-modal .pud-art-body{padding:11px 12px 12px!important;font-size:12px!important}
      #pud-review-modal .pud-art-title{font-size:12px!important;color:var(--fg)!important}
      #pud-review-modal .pud-art-meta,#pud-review-modal .pud-art-filename{font-size:11px!important;color:var(--muted)!important}
      #pud-review-modal .pud-art-details{font-size:11px!important;color:var(--accent)!important}
      #pud-review-modal .pud-art-actions{justify-content:space-between!important;border-top:1px solid var(--line);padding-top:9px;margin-top:5px}
      #pud-review-modal .pud-art-actions button{background:transparent!important;border:0!important;color:var(--red)!important;min-height:28px!important}
      #pud-review-modal .pud-rating-badge{position:absolute!important;top:10px!important;right:10px!important;z-index:2;padding:5px 8px!important;border:0!important;border-radius:7px!important;color:#fff!important;font-size:10px!important;box-shadow:0 2px 8px #0005}
      #pud-review-modal .pud-rating-r18{background:#ad3548!important}#pud-review-modal .pud-rating-r18g{background:#945315!important}
      @media(prefers-color-scheme:light){#pud-panel,#pud-review-modal{--bg:#fff;--surface:#f5f6f8;--surface2:#e9edf2;--line:#d9dee6;--fg:#17191e;--muted:#555d69;--accent:#0879d1}#pud-review-modal{background:#18202a66!important}}
      @media(max-width:650px){#pud-review-modal{padding:8px!important}#pud-review-modal .pud-manager-window{width:100%!important;height:96vh!important}#pud-review-modal .pud-review-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important;padding:10px!important}}
      @media(prefers-reduced-motion:reduce){#pud-panel *,#pud-review-modal *{transition:none!important;animation:none!important}}
    `;
    document.head.append(designStyle);
    const panel = document.createElement('section');
    panel.id = 'pud-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '18px', bottom: '18px', zIndex: '2147483647',
      width: 'min(360px, calc(100vw - 24px))', maxWidth: 'calc(100vw - 24px)', maxHeight: '82vh', overflowY: 'auto',
      background: '#171717', color: '#f5f5f5', border: '1px solid #555',
      borderRadius: '12px', boxShadow: '0 4px 24px #0008',
      font: '13px/1.5 -apple-system,BlinkMacSystemFont,sans-serif',
    });

    const header = document.createElement('div');
    header.className='pud-panel-header';
    header.textContent = t('title') + ' · v' + VERSION;
    Object.assign(header.style, { padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #444' });
    let reopenButton = null;
    const controls = document.createElement('div');
    controls.className='pud-controls';
    Object.assign(controls.style, { display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '7px', padding: '10px 12px' });
    const status = document.createElement('div');
    status.className='pud-status';
    status.style.cssText = 'margin:0 12px 6px;padding:8px 9px;border:1px solid #3d3d3d;border-radius:8px;background:#222;color:#e6e6e6;font-size:11px;line-height:1.7;overflow-wrap:anywhere;';
    const progress = document.createElement('div');
    progress.className='pud-progress';
    progress.style.cssText = 'padding:0 12px 9px;color:#9eb6ca;font-size:11px;';
    const logBox = document.createElement('div');
    logBox.className='pud-log-box';
    Object.assign(logBox.style, {
      padding: '8px 12px', borderTop: '1px solid #444', maxHeight: '145px',
      overflowY: 'auto', overflowWrap: 'anywhere', color: '#ccc', fontSize: '11px',
    });

    const saveNextButton = button('保存所选图片（0）', manualSavePending);
    saveNextButton.disabled = true;
    saveNextButton.style.opacity = '0.55';
    state.manualSaveButton = saveNextButton;
    const autoBookmarkLabel = document.createElement('label');
    autoBookmarkLabel.style.cssText = 'display:flex;align-items:center;gap:6px;padding:0 12px 8px;font-size:12px;color:#ddd;';
    const autoBookmarkCheck = document.createElement('input');
    autoBookmarkCheck.type = 'checkbox'; autoBookmarkCheck.checked = state.autoBookmark;
    autoBookmarkCheck.addEventListener('change', () => { state.autoBookmark = autoBookmarkCheck.checked; log('[设置] 自动收藏已' + (state.autoBookmark ? '开启' : '关闭') + '。'); });
    autoBookmarkLabel.append(autoBookmarkCheck, document.createTextNode(L("保存成功后自动收藏作品")));
    const privateBookmarkLabel = document.createElement('label');
    privateBookmarkLabel.style.cssText = 'display:flex;align-items:center;gap:6px;padding:0 12px 8px;font-size:12px;color:#ddd;';
    const privateBookmarkCheck = document.createElement('input');
    privateBookmarkCheck.type = 'checkbox'; privateBookmarkCheck.checked = state.bookmarkPrivate;
    privateBookmarkCheck.addEventListener('change', () => { state.bookmarkPrivate = privateBookmarkCheck.checked; log('[设置] 收藏可见性：' + (state.bookmarkPrivate ? '私密' : '公开') + '。'); });
    privateBookmarkLabel.append(privateBookmarkCheck, document.createTextNode(L("使用私密收藏（推荐）")));
    controls.append(
      saveNextButton,
      (() => {
        const group = document.createElement('div');
        group.style.cssText = 'display:flex;align-items:stretch;gap:6px;width:100%;min-width:0;';
        const collectButton = button(t('collect'), async () => {
          const id = artworkIdFromUrl(location.href);
          if (id) await addCurrentArtwork(); else await addVisibleWorks();
        });
        collectButton.style.cssText += ';flex:1;min-width:0;';
        const pickerButton = button('⌖', () => setPickerActive(!state.pickerActive));
        pickerButton.style.cssText += ';width:42px;min-width:42px;flex:none;align-self:stretch;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0;padding-bottom:4px;font-size:20px;line-height:1;';
        pickerButton.setAttribute('aria-label', '鼠标拾取作品');
        pickerButton.title = '鼠标拾取作品：左键切换加入/移除，右键退出';
        state.pickerButton = pickerButton;
        group.append(collectButton, pickerButton);
        return group;
      })(),
      button(t('pause'), () => {
        state.paused = !state.paused;
        log(t(state.paused ? 'pausedLog' : 'resumedLog'));
        renderStatus();
        if (!state.paused) pump();
      }),
      button(t('hide'), () => {
        panel.style.display = 'none';
        if (!reopenButton) {
          reopenButton = button(L("打开下载器"), () => {
            panel.style.display = 'block';
            reopenButton.remove();
            reopenButton = null;
          });
          Object.assign(reopenButton.style, {
            position: 'fixed', right: '18px', bottom: '18px', zIndex: '2147483647',
            background: '#171717', color: '#fff', border: '1px solid #777',
            borderRadius: '999px', padding: '9px 14px', boxShadow: '0 4px 18px #0008',
          });
          document.body.append(reopenButton);
        }
      }),
    );
    const filenameLabel = document.createElement('label'); filenameLabel.textContent = L("文件命名模板");
    filenameLabel.style.cssText = 'display:block;padding:4px 12px;font-size:12px;color:#ddd;';
    const filenameInput = document.createElement('input'); filenameInput.type = 'text'; filenameInput.value = state.filenameTemplate;
    filenameInput.placeholder = '{artist}_{id}_p{page}';
    filenameInput.style.cssText = 'display:block;box-sizing:border-box;width:calc(100% - 24px);margin:3px 12px 8px;padding:6px;border-radius:5px;border:1px solid #666;background:#252525;color:#fff;font-size:11px;';
    const updateFilenameTemplate = () => {
      state.filenameTemplate = filenameInput.value.trim() || '{artist}_{id}_p{page}';
      persistSettings(); refreshQueuedFilenames();
    };
    filenameInput.addEventListener('input', updateFilenameTemplate);
    filenameInput.addEventListener('change', updateFilenameTemplate);
    const namingHelp = document.createElement('div'); namingHelp.textContent = '变量：{artist} 作者 · {title} 标题 · {id} 作品ID · {page} 页码 · {pageCount} 总页数 · {pageSuffix} 多页后缀';
    namingHelp.style.cssText = 'padding:0 12px 8px;color:#999;font-size:10px;overflow-wrap:anywhere;';
    const concurrencyLabel = document.createElement('label'); concurrencyLabel.textContent = L("下载并发数：");
    concurrencyLabel.style.cssText = 'display:flex;align-items:center;gap:6px;padding:0 12px 8px;font-size:12px;';
    const concurrency = document.createElement('select');
    for (let n=1;n<=MAX_CONCURRENT_LIMIT;n+=1) { const option=document.createElement('option'); option.value=String(n); option.textContent=n+' 路'; concurrency.append(option); }
    concurrency.value=String(state.maxConcurrent); concurrency.addEventListener('change',()=>{state.maxConcurrent=Number(concurrency.value);persistSettings();pump();});
    concurrencyLabel.append(concurrency);
    const reviewTitle = document.createElement('div'); reviewTitle.className='pud-preview-title'; reviewTitle.textContent = L("图片预览");
    reviewTitle.style.cssText = 'padding:8px 10px 4px;font-weight:700;border-top:1px solid #444;';
    const previewRail = document.createElement('div'); previewRail.className='pud-preview-rail'; previewRail.style.cssText='display:flex;gap:6px;overflow-x:auto;padding:6px 10px;align-items:center;';
    const reviewModal = document.createElement('div'); reviewModal.id='pud-review-modal'; reviewModal.style.cssText='display:none;position:fixed;inset:0;z-index:2147483647;background:#000d;align-items:center;justify-content:center;padding:3vh 3vw;';
    const modalBox=document.createElement('div'); modalBox.className='pud-manager-window'; modalBox.style.cssText='width:min(1000px,94vw);height:90vh;background:#171717;color:#fff;border:1px solid #666;border-radius:12px;display:flex;flex-direction:column;overflow:hidden;';
    const modalHeader=document.createElement('div'); modalHeader.className='pud-manager-header'; modalHeader.style.cssText='display:flex;flex:0 0 auto;gap:8px;align-items:center;padding:10px;border-bottom:1px solid #444;flex-wrap:wrap;';
    const modalTitle=document.createElement('strong'); modalTitle.textContent=L("图片管理"); modalHeader.append(modalTitle);
    const filterButtons=[];
    for (const [value,label] of [['all',L("全部")],['pending',L("未保存")],['saved',L("已保存")]]) {
      const b=button(label,()=>{state.reviewFilter=value;renderReviewList();});
      filterButtons.push({value,element:b}); modalHeader.append(b);
    }
    const advancedToggle=button(L("高级筛选"),()=>{const hidden=advancedPanel.style.display==='none';advancedPanel.style.display=hidden?'block':'none';advancedToggle.textContent=hidden?L("收起筛选"):L("高级筛选");});
    modalHeader.append(advancedToggle);
    const closeButton=button('关闭',()=>{reviewModal.style.display='none';});
    modalHeader.append(closeButton);
    const toolbar=document.createElement('div');
    toolbar.className='pud-manager-toolbar';
    toolbar.style.cssText='display:flex;flex:0 0 auto;gap:7px;align-items:center;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #333;';
    const sortLabel=document.createElement('label'); sortLabel.textContent=L("排序");
    sortLabel.style.cssText='display:flex;gap:5px;align-items:center;font-size:12px;color:#ddd;';
    const sortSelect=document.createElement('select');
    sortSelect.style.cssText='max-width:170px;padding:5px;border-radius:5px;background:#252525;color:#fff;border:1px solid #666;font-size:12px;';
    for (const [value,label] of [['added-desc',L("加入时间（新→旧）")],['added-asc',L("加入时间（旧→新）")],['artist',L("作者名称")],['id',L("作品 ID")],['page',L("页码（按作品）")],['filename',L("文件名")]]) {
      const option=document.createElement('option'); option.value=value; option.textContent=label; sortSelect.append(option);
    }
    sortSelect.value=state.reviewSort;
    sortSelect.addEventListener('change',()=>{state.reviewSort=sortSelect.value;renderReviewList();});
    sortLabel.append(sortSelect);
    const selectionCount=document.createElement('span'); selectionCount.style.cssText='font-size:11px;color:#bbb;';
    const selectAllButton=button(L("全选"),()=>changeVisibleSelection('all'));
    const invertButton=button(L("反选"),()=>changeVisibleSelection('invert'));
    const clearSelectionButton=button(L("清空选择"),()=>changeVisibleSelection('clear'));
    const deleteSelectedButton=button(L("批量删除"),deleteSelectedReviewItems);
    deleteSelectedButton.style.color='#ff9999';
    toolbar.append(sortLabel,selectAllButton,invertButton,clearSelectionButton,deleteSelectedButton,selectionCount);
    const advancedPanel=document.createElement('div'); advancedPanel.className='pud-advanced-panel'; advancedPanel.style.cssText='display:none;flex:0 0 auto;box-sizing:border-box;width:100%;position:relative;z-index:2;padding:12px;border-bottom:1px solid #333;background:#1d1d1d;max-height:42vh;overflow:auto;font-size:12px;';
    const filterGrid=document.createElement('div'); filterGrid.className='pud-filter-grid'; filterGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px;align-items:stretch;';
    const advancedControls={scopeChecks:[],typeChecks:[],orientationChecks:[],sizeInputs:{}};
    const makeSection=(heading,wide=false)=>{const box=document.createElement('section');box.className='pud-filter-section';box.style.cssText='display:flex;flex-direction:column;gap:9px;min-width:0;box-sizing:border-box;padding:11px;border:1px solid #3d3d3d;border-radius:9px;background:#262626;';if(wide)box.style.gridColumn='1 / -1';const title=document.createElement('strong');title.textContent=heading;title.style.cssText='font-size:12px;color:#f2f2f2;';box.append(title);filterGrid.append(box);return box;};
    const makeSelect=(parent,options,value,onChange)=>{const el=document.createElement('select');el.style.cssText='box-sizing:border-box;width:100%;max-width:100%;padding:7px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;';for(const [v,label] of options){const opt=document.createElement('option');opt.value=v;opt.textContent=label;el.append(opt);}el.value=value;el.addEventListener('change',()=>{onChange(el.value);renderReviewList();});parent.append(el);return el;};
    const makeCheck=(parent,label,checked,onChange,collection)=>{const wrap=document.createElement('label');wrap.style.cssText='display:flex;gap:7px;align-items:center;color:#ddd;min-height:25px;cursor:pointer;';const el=document.createElement('input');el.type='checkbox';el.checked=checked;el.style.cssText='accent-color:#79b8ff;margin:0;';el.addEventListener('change',()=>{onChange(el.checked);renderReviewList();});wrap.append(el,document.createTextNode(label));parent.append(wrap);if(collection)collection.push({key:label,element:el});return el;};
    const keywordSection=makeSection(L("01 · 关键词筛选"),true);
    const keywordModeLabel=document.createElement('label');keywordModeLabel.textContent=L("匹配方式");keywordModeLabel.style.cssText='color:#aaa;font-size:11px;';
    const keywordModeSelect=makeSelect(keywordSection,[['all',L("包含全部关键词（AND）")],['any',L("包含任意关键词（OR）")],['not',L("排除包含关键词的图片（NOT）")]],state.reviewAdvancedFilters.keywordMode,value=>{state.reviewAdvancedFilters.keywordMode=value;});
    keywordSection.insertBefore(keywordModeLabel,keywordModeSelect);
    const keywordInput=document.createElement('input');keywordInput.type='search';keywordInput.placeholder=L("输入关键词，多个关键词用空格分隔");keywordInput.value=state.reviewAdvancedFilters.keywords;keywordInput.style.cssText='box-sizing:border-box;width:100%;padding:8px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;min-width:0;';keywordInput.addEventListener('input',()=>{state.reviewAdvancedFilters.keywords=keywordInput.value;renderReviewList();});keywordSection.append(keywordInput);advancedControls.keywordInput=keywordInput;advancedControls.keywordModeSelect=keywordModeSelect;
    const scopeSection=makeSection(L("02 · 检索范围"),true);
    const scopeGrid=document.createElement('div');scopeGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:3px 12px;';scopeSection.append(scopeGrid);
    for(const [key,label] of [['title',L("作品标题")],['artist',L("作者名称")],['id',L("作品 ID")],['tags',L("作品标签")],['filename',L("文件名")]]){const el=makeCheck(scopeGrid,label,state.reviewAdvancedFilters.scopes.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.scopes);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.scopes=[...set];});advancedControls.scopeChecks.push({key,element:el});}
    const typeSection=makeSection(L("03 · 作品类型"));
    for(const [key,label] of [['illustration',L("插画")],['manga',L("漫画")],['ugoira',L("动图（Ugoira）")]]){const el=makeCheck(typeSection,label,state.reviewAdvancedFilters.types.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.types);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.types=[...set];});advancedControls.typeChecks.push({key,element:el});}
    const ratingSection=makeSection(L("04 · 内容分级"));
    for(const [key,label] of [[0,L("全年龄")],[1,'R-18'],[2,'R-18G']]){const el=makeCheck(ratingSection,label,state.reviewAdvancedFilters.contentRatings.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.contentRatings);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.contentRatings=[...set].sort((a,b)=>a-b);});advancedControls.ratingChecks ||= [];advancedControls.ratingChecks.push({key,element:el});}
    const orientationSection=makeSection(L("05 · 图片方向"));
    for(const [key,label] of [['landscape',L("横版")],['portrait',L("竖版")],['square',L("正方形")]]){const el=makeCheck(orientationSection,label,state.reviewAdvancedFilters.orientations.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.orientations);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.orientations=[...set];});advancedControls.orientationChecks.push({key,element:el});}
    const sizeSection=makeSection(L("06 · 图片尺寸（px）"));
    const sizeGrid=document.createElement('div');sizeGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;';
    for(const [key,label] of [['minWidth',L("最小宽度")],['maxWidth',L("最大宽度")],['minHeight',L("最小高度")],['maxHeight',L("最大高度")]]){const field=document.createElement('label');field.style.cssText='display:flex;flex-direction:column;gap:4px;min-width:0;color:#aaa;font-size:11px;';field.append(document.createTextNode(label));const input=document.createElement('input');input.type='number';input.min='1';input.placeholder=L("不限");input.value=state.reviewAdvancedFilters[key];input.style.cssText='box-sizing:border-box;width:100%;min-width:0;padding:7px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;';input.addEventListener('input',()=>{state.reviewAdvancedFilters[key]=input.value;renderReviewList();});field.append(input);sizeGrid.append(field);advancedControls.sizeInputs[key]=input;}sizeSection.append(sizeGrid);
    const advancedFooter=document.createElement('div');advancedFooter.style.cssText='display:flex;justify-content:flex-end;align-items:center;padding-top:10px;';
    const resetAdvancedButton=button(L("重置筛选"),()=>{state.reviewAdvancedFilters={keywordMode:'all',keywords:'',scopes:['title','artist','id','tags','filename'],types:['illustration','manga','ugoira'],contentRatings:[0,1,2],minWidth:'',maxWidth:'',minHeight:'',maxHeight:'',orientations:['landscape','portrait','square']};keywordModeSelect.value='all';keywordInput.value='';for(const {key,element} of advancedControls.scopeChecks)element.checked=true;for(const {key,element} of advancedControls.typeChecks)element.checked=true;for(const {key,element} of (advancedControls.ratingChecks||[]))element.checked=true;for(const {key,element} of advancedControls.orientationChecks)element.checked=true;for(const input of Object.values(advancedControls.sizeInputs))input.value='';renderReviewList();log('[筛选] 已恢复默认筛选条件。');});
    resetAdvancedButton.style.cssText+=';background:#292929;border-color:#666;';
    sizeSection.style.minHeight='205px';typeSection.style.minHeight='205px';orientationSection.style.minHeight='205px';
    advancedFooter.append(resetAdvancedButton);
    advancedPanel.append(filterGrid,advancedFooter);
    const reviewGrid=document.createElement('div'); reviewGrid.className='pud-review-grid'; reviewGrid.style.cssText='display:grid;flex:1 1 0;min-height:0;min-width:0;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;padding:10px;overflow:auto;align-content:start;';
    modalBox.append(modalHeader,toolbar,advancedPanel,reviewGrid); reviewModal.append(modalBox); document.body.append(reviewModal);
    Object.assign(state,{reviewToolbar:toolbar,reviewFilterButtons:filterButtons,reviewSelectionCount:selectionCount,reviewSelectAllButton:selectAllButton,reviewInvertButton:invertButton,reviewClearSelectionButton:clearSelectionButton,reviewDeleteSelectedButton:deleteSelectedButton});
    // Close only when the backdrop is clicked; clicks inside the manager remain active.
    reviewModal.addEventListener('click', (event) => {
      if (event.target === reviewModal) reviewModal.style.display = 'none';
    });
    const logHeader=document.createElement('div'); logHeader.className='pud-log-header'; logHeader.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 12px;border-top:1px solid #444;';
    const logTitle=document.createElement('span'); logTitle.textContent=L("运行日志");
    const logActions=document.createElement('div');logActions.style.cssText='display:flex;align-items:center;gap:6px;';
    const clearLogButton=button(t('clear'),()=>logBox.replaceChildren());
    const logToggle=button(L("收起"),()=>{const hidden=logBox.style.display==='none';logBox.style.display=hidden?'block':'none';logToggle.textContent=hidden?L("收起"):L("展开");});
    logActions.append(clearLogButton,logToggle);
    logHeader.append(logTitle,logActions);
    const settingsDetails=document.createElement('details'); settingsDetails.id='pud-settings';
    const settingsSummary=document.createElement('summary'); settingsSummary.textContent='设置与保存规则';
    settingsDetails.append(settingsSummary,autoBookmarkLabel,privateBookmarkLabel,concurrencyLabel,filenameLabel,filenameInput,namingHelp);
    panel.append(header, controls, status, progress, settingsDetails, reviewTitle, previewRail, logHeader, logBox);
    document.body.append(panel);
    Object.assign(state, { panel, status, progress, log: logBox, reviewList: previewRail, previewRail, reviewModal, reviewGrid, logBody: logBox });
    renderStatus();
    log('[诊断] 浏览器类型：' + (isSafariBrowser() ? 'Safari 原生保存' : 'GM_download') + '。');
    log(t('started'));
    log(t('safari'));
    log('加入下载清单只读取作品信息和缩略图；点击“保存所选图片”后才请求原图并自动触发浏览器保存。');
    log(t('ready'));
  }

  function boot() {
    mountPanel();
    installArtworkPicker();
    if (!state.observer && document.body) {
      state.observer = new MutationObserver(() => {
        if (!state.panel && document.body) mountPanel();
      });
      state.observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  state.language = LANGUAGE;

  boot();
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      log(t('nav', { path: location.pathname }));
    }
    if (!state.panel) mountPanel();
  }, 1200);
})();
