// ==UserScript==
// @name         Pixiv Ultimate Downloader
// @namespace    https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @version      0.9.0
// @updateURL    https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @description  Bilingual Pixiv original artwork and manga downloader for Tampermonkey.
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

  const VERSION = '0.9.0';
  const PREFIX = '[Pixiv Ultimate Downloader]';
  const DEFAULT_CONCURRENT = 2;
  const MAX_CONCURRENT_LIMIT = 12;
  const SETTINGS_KEY = 'pud-settings-v1';
  const LANG_KEY = 'pud-language';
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
      status: '待获取 {q} · 获取中 {a} · 已保存 {d} · 失败 {f}',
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
      manualSave: '手动保存待测图片',
    },
    zh: {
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
  };

  const state = {
    queue: [], active: 0, done: 0, failed: 0, skipped: 0, paused: false,
    seen: new Set(), reading: new Set(), pendingSave: [], reviewItems: [], bookmarkPromises: new Map(), bookmarked: new Set(),
    manualSaveButton: null, reviewList: null, autoBookmark: true, bookmarkPrivate: true, panel: null, status: null, progress: null,
    log: null, language: 'en', observer: null, running: false, maxConcurrent: DEFAULT_CONCURRENT,
    previewRail: null, reviewModal: null, reviewGrid: null, reviewFilter: 'all', reviewSort: 'added-desc', logBody: null,
    reviewAdvancedFilters: { keywordMode: 'all', keywords: '', scopes: ['title', 'artist', 'id', 'tags', 'filename'], types: ['illustration', 'manga', 'ugoira'], minWidth: '', maxWidth: '', minHeight: '', maxHeight: '', orientations: ['landscape', 'portrait', 'square'] },
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let savedSettings = {};
  try { savedSettings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { savedSettings = {}; }
  if (Number.isInteger(savedSettings.maxConcurrent)) state.maxConcurrent = Math.min(MAX_CONCURRENT_LIMIT, Math.max(1, savedSettings.maxConcurrent));
  else if (!isSafariBrowser()) state.maxConcurrent = 4;
  if (typeof savedSettings.filenameTemplate === 'string' && savedSettings.filenameTemplate !== '{artist} - {title} - {id}{pageSuffix}') state.filenameTemplate = savedSettings.filenameTemplate;
  else state.filenameTemplate = '{artist}_{id}_p{page}';
  if (typeof savedSettings.autoBookmark === 'boolean') state.autoBookmark = savedSettings.autoBookmark;
  if (typeof savedSettings.bookmarkPrivate === 'boolean') state.bookmarkPrivate = savedSettings.bookmarkPrivate;
  state.zipMode = Boolean(savedSettings.zipMode);
  function persistSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ maxConcurrent: state.maxConcurrent, filenameTemplate: state.filenameTemplate, autoBookmark: state.autoBookmark, bookmarkPrivate: state.bookmarkPrivate, zipMode: state.zipMode })); } catch { /* storage may be unavailable */ }
  }
  function formatFilename(task, ext) {
    const values = { artist: task.artist, title: task.title, id: task.id, page: String(task.page), pageCount: String(task.pageCount), pageSuffix: task.pageCount > 1 ? '_p' + String(task.page).padStart(2, '0') : '' };
    let base = String(state.filenameTemplate || '{artist}_{id}_p{page}');
    base = base.replace(/\{(artist|title|id|page|pageCount|pageSuffix)\}/g, (_, key) => values[key] ?? '');
    base = base.replace(/\{[^}]+\}/g, '').replace(/\\/g, '/').replace(/\s+/g, ' ').trim();
    const parts = base.split('/').filter(Boolean).map(part => safeName(part).replace(/^\.+$/, '_'));
    const extension = safeName(ext || task.extension || 'jpg').replace(/^\.+/, '');
    return (parts.length ? parts.join('/') : safeName(task.id)) + '.' + extension;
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
      pixivJson('/ajax/illust/' + encodeURIComponent(id), '作品详情'),
      pixivJson('/ajax/illust/' + encodeURIComponent(id) + '/pages', '图片分页'),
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
      state.manualSaveButton.textContent = '保存所选图片（' + selected + '）';
      state.manualSaveButton.disabled = selected === 0;
      state.manualSaveButton.style.opacity = selected ? '1' : '0.55';
    }
    renderReviewList();
  }

  function formatFileSize(bytes) {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size <= 0) return '尚未获取';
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
      element.textContent = (value === 'all' ? '全部' : value === 'pending' ? '未保存' : '已保存') + '（' + count + '）';
      element.style.borderColor = state.reviewFilter === value ? '#7bb8ff' : '#777';
    });
    const visible = getFilteredReviewItems();
    const selectable = visible.filter(item => item.status !== 'queued' && item.status !== 'downloading');
    const selected = selectable.filter(item => item.selected).length;
    if (state.reviewSelectionCount) state.reviewSelectionCount.textContent = '当前筛选：' + visible.length + ' 张 · 已选 ' + selected + ' 张';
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
      if (state.reviewItems.length) { const more = button('查看全部', () => { if (state.reviewModal) state.reviewModal.style.display = 'flex'; }); more.style.flex = 'none'; state.previewRail.append(more); }
      else state.previewRail.textContent = '暂无图片预览';
    }
    if (!state.reviewGrid) return;
    state.reviewGrid.replaceChildren();
    const filtered = getFilteredReviewItems();
    updateReviewToolbar();
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.textContent = '当前分类暂无图片。';
      empty.style.cssText = 'padding:14px;color:#aaa;text-align:center;font-size:12px;grid-column:1/-1;';
      state.reviewGrid.append(empty);
      return;
    }
    for (const item of filtered) {
      const card = document.createElement('div');
      card.style.cssText = 'display:flex;gap:9px;padding:8px;border:1px solid #444;border-radius:8px;align-items:flex-start;min-width:0;';
      const image = document.createElement('img');
      image.src = item.previewUrl; image.alt = item.filename; image.loading = 'lazy';
      image.style.cssText = 'width:76px;height:92px;object-fit:contain;background:#252525;border-radius:5px;flex:none;';
      const body = document.createElement('div');
      body.style.cssText = 'min-width:0;flex:1;font-size:11px;';
      const title = document.createElement('div');
      title.textContent = item.title || item.filename;
      title.style.cssText = 'font-weight:600;overflow-wrap:anywhere;margin-bottom:3px;';
      const meta = document.createElement('div');
      meta.textContent = (item.artist || '未知作者') + ' · ' + item.id + ' · ' + item.page + '/' + item.pageCount;
      meta.style.cssText = 'color:#aaa;margin-bottom:5px;';
      const imageDetails = document.createElement('div');
      imageDetails.textContent = '原图：' + (item.width > 0 && item.height > 0 ? item.width + ' × ' + item.height + ' px' : '尺寸待获取') + ' · ' + '大小：' + formatFileSize(item.originalSize);
      imageDetails.style.cssText = 'color:#9eb6ca;margin-bottom:5px;overflow-wrap:anywhere;';
      const filename = document.createElement('div');
      filename.textContent = item.filename;
      filename.style.cssText = 'color:#aaa;overflow-wrap:anywhere;margin-bottom:6px;';
      const status = document.createElement('div');
      const statusText = item.status === 'saved' ? '已触发保存' : item.status === 'queued' ? '等待获取原图' : item.status === 'downloading' ? (item.progressTotal > 0 ? '正在获取原图 · ' + Math.round(item.progressLoaded / item.progressTotal * 100) + '%' : '正在获取原图 · 等待数据') : '等待选择保存';
      status.textContent = statusText;
      item.progressStatusElement = status;
      status.style.cssText = 'color:' + (item.status === 'saved' ? '#7bd88f' : '#e6c477') + ';margin-bottom:5px;';
      body.append(title, meta, imageDetails, filename, status);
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
      actions.style.cssText = 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;';
      const label = document.createElement('label');
      label.style.cssText = 'display:flex;gap:4px;align-items:center;';
      const check = document.createElement('input');
      check.type = 'checkbox'; check.checked = item.selected;
      check.disabled = item.status === 'queued' || item.status === 'downloading';
      check.addEventListener('change', () => { item.selected = check.checked; renderSaveQueue(); });
      label.append(check, document.createTextNode('保留'));
      actions.append(label);
      const remove = document.createElement('button');
      remove.textContent = '删除记录';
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
      const unsupportedFolderPath = isSafariBrowser() && item.filename.includes('/');
      anchor.download = unsupportedFolderPath ? item.filename.split('/').pop() : item.filename;
      if (unsupportedFolderPath) log('[目录] Safari 原生保存无法保证创建子目录，已回退为普通文件名：' + item.filename);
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
    header.textContent = t('title') + ' · v' + VERSION;
    Object.assign(header.style, { padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #444' });
    let reopenButton = null;
    const controls = document.createElement('div');
    Object.assign(controls.style, { display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: '7px', padding: '10px 12px' });
    const status = document.createElement('div');
    status.style.cssText = 'margin:0 12px 6px;padding:8px 9px;border:1px solid #3d3d3d;border-radius:8px;background:#222;color:#e6e6e6;font-size:11px;line-height:1.7;overflow-wrap:anywhere;';
    const progress = document.createElement('div');
    progress.style.cssText = 'padding:0 12px 9px;color:#9eb6ca;font-size:11px;';
    const logBox = document.createElement('div');
    Object.assign(logBox.style, {
      padding: '8px 12px', borderTop: '1px solid #444', maxHeight: '145px',
      overflowY: 'auto', overflowWrap: 'anywhere', color: '#ccc', fontSize: '11px',
    });

    const saveNextButton = button('保存所选图片（0）', manualSavePending);
    saveNextButton.disabled = true;
    saveNextButton.style.opacity = '0.55';
    state.manualSaveButton = saveNextButton;
    const settingsToggle=button('设置 ⚙',()=>{const hidden=settingsPanel.style.display==='none';settingsPanel.style.display=hidden?'block':'none';settingsToggle.textContent=hidden?'收起设置 ⚙':'设置 ⚙';});
    const settingsPanel=document.createElement('div');settingsPanel.style.cssText='display:none;padding:8px 12px;border-top:1px solid #444;border-bottom:1px solid #444;background:#202020;';
    const makeSetting=(label,checked,onChange)=>{const row=document.createElement('label');row.style.cssText='display:flex;align-items:center;gap:7px;padding:5px 0;color:#ddd;font-size:12px;';const input=document.createElement('input');input.type='checkbox';input.checked=checked;input.addEventListener('change',()=>onChange(input.checked));row.append(input,document.createTextNode(label));settingsPanel.append(row);return input;};
    makeSetting('保存成功后自动收藏作品',state.autoBookmark,value=>{state.autoBookmark=value;persistSettings();});
    makeSetting('使用私密收藏（推荐）',state.bookmarkPrivate,value=>{state.bookmarkPrivate=value;persistSettings();});
    makeSetting('保存的图片为压缩包（ZIP）',state.zipMode,value=>{state.zipMode=value;persistSettings();log('[设置] ZIP 选项已保存；本版本尚未启用 ZIP 打包，仍按单张图片保存。');});
    controls.append(settingsToggle);
    controls.append(
      saveNextButton,
      button(t('collect'), async () => {
        const id = artworkIdFromUrl(location.href);
        if (id) await addCurrentArtwork(); else await addVisibleWorks();
      }),
      button(t('pause'), () => {
        state.paused = !state.paused;
        log(t(state.paused ? 'pausedLog' : 'resumedLog'));
        renderStatus();
        if (!state.paused) pump();
      }),
      button(t('hide'), () => {
        panel.style.display = 'none';
        if (!reopenButton) {
          reopenButton = button('打开下载器', () => {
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
    const filenameLabel = document.createElement('label'); filenameLabel.textContent = '文件命名模板';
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
    const namingHelp = document.createElement('div'); namingHelp.textContent = '变量：{artist} 作者 · {title} 标题 · {id} 作品ID · {page} 页码 · {pageCount} 总页数 · {pageSuffix} 多页后缀。支持 / 创建文件夹，例如 {artist}/{artist}_{id}_p{page} 或 #分类/{artist}_{id}_p{page}。Safari 不保证原生下载创建子文件夹，不支持时会回退为普通文件名';
    namingHelp.style.cssText = 'padding:0 12px 8px;color:#999;font-size:10px;overflow-wrap:anywhere;';
    const concurrencyLabel = document.createElement('label'); concurrencyLabel.textContent = '下载并发数：';
    concurrencyLabel.style.cssText = 'display:flex;align-items:center;gap:6px;padding:0 12px 8px;font-size:12px;';
    const concurrency = document.createElement('select');
    for (let n=1;n<=MAX_CONCURRENT_LIMIT;n+=1) { const option=document.createElement('option'); option.value=String(n); option.textContent=n+' 路'; concurrency.append(option); }
    concurrency.value=String(state.maxConcurrent); concurrency.addEventListener('change',()=>{state.maxConcurrent=Number(concurrency.value);persistSettings();pump();});
    concurrencyLabel.append(concurrency);
    const reviewTitle = document.createElement('div'); reviewTitle.textContent = '图片预览';
    reviewTitle.style.cssText = 'padding:8px 10px 4px;font-weight:700;border-top:1px solid #444;';
    const previewRail = document.createElement('div'); previewRail.style.cssText='display:flex;gap:6px;overflow-x:auto;padding:6px 10px;align-items:center;';
    const reviewModal = document.createElement('div'); reviewModal.style.cssText='display:none;position:fixed;inset:0;z-index:2147483647;background:#000d;align-items:center;justify-content:center;padding:3vh 3vw;';
    const modalBox=document.createElement('div'); modalBox.style.cssText='width:min(1000px,94vw);height:90vh;background:#171717;color:#fff;border:1px solid #666;border-radius:12px;display:flex;flex-direction:column;overflow:hidden;';
    const modalHeader=document.createElement('div'); modalHeader.style.cssText='display:flex;flex:0 0 auto;gap:8px;align-items:center;padding:10px;border-bottom:1px solid #444;flex-wrap:wrap;';
    const modalTitle=document.createElement('strong'); modalTitle.textContent='图片管理'; modalHeader.append(modalTitle);
    const filterButtons=[];
    for (const [value,label] of [['all','全部'],['pending','未保存'],['saved','已保存']]) {
      const b=button(label,()=>{state.reviewFilter=value;renderReviewList();});
      filterButtons.push({value,element:b}); modalHeader.append(b);
    }
    const advancedToggle=button('高级筛选',()=>{const hidden=advancedPanel.style.display==='none';advancedPanel.style.display=hidden?'block':'none';advancedToggle.textContent=hidden?'收起筛选':'高级筛选';});
    modalHeader.append(advancedToggle);
    const closeButton=button('关闭',()=>{reviewModal.style.display='none';});
    modalHeader.append(closeButton);
    const toolbar=document.createElement('div');
    toolbar.style.cssText='display:flex;flex:0 0 auto;gap:7px;align-items:center;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #333;';
    const sortLabel=document.createElement('label'); sortLabel.textContent='排序';
    sortLabel.style.cssText='display:flex;gap:5px;align-items:center;font-size:12px;color:#ddd;';
    const sortSelect=document.createElement('select');
    sortSelect.style.cssText='max-width:170px;padding:5px;border-radius:5px;background:#252525;color:#fff;border:1px solid #666;font-size:12px;';
    for (const [value,label] of [['added-desc','加入时间（新→旧）'],['added-asc','加入时间（旧→新）'],['artist','作者名称'],['id','作品 ID'],['page','页码（按作品）'],['filename','文件名']]) {
      const option=document.createElement('option'); option.value=value; option.textContent=label; sortSelect.append(option);
    }
    sortSelect.value=state.reviewSort;
    sortSelect.addEventListener('change',()=>{state.reviewSort=sortSelect.value;renderReviewList();});
    sortLabel.append(sortSelect);
    const selectionCount=document.createElement('span'); selectionCount.style.cssText='font-size:11px;color:#bbb;';
    const selectAllButton=button('全选',()=>changeVisibleSelection('all'));
    const invertButton=button('反选',()=>changeVisibleSelection('invert'));
    const clearSelectionButton=button('清空选择',()=>changeVisibleSelection('clear'));
    const deleteSelectedButton=button('批量删除',deleteSelectedReviewItems);
    deleteSelectedButton.style.color='#ff9999';
    toolbar.append(sortLabel,selectAllButton,invertButton,clearSelectionButton,deleteSelectedButton,selectionCount);
    const advancedPanel=document.createElement('div'); advancedPanel.style.cssText='display:none;flex:0 0 auto;box-sizing:border-box;width:100%;position:relative;z-index:2;padding:12px;border-bottom:1px solid #333;background:#1d1d1d;max-height:42vh;overflow:auto;font-size:12px;';
    const filterGrid=document.createElement('div'); filterGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px;align-items:stretch;';
    const advancedControls={scopeChecks:[],typeChecks:[],orientationChecks:[],sizeInputs:{}};
    const makeSection=(heading,wide=false)=>{const box=document.createElement('section');box.style.cssText='display:flex;flex-direction:column;gap:9px;min-width:0;box-sizing:border-box;padding:11px;border:1px solid #3d3d3d;border-radius:9px;background:#262626;';if(wide)box.style.gridColumn='1 / -1';const title=document.createElement('strong');title.textContent=heading;title.style.cssText='font-size:12px;color:#f2f2f2;';box.append(title);filterGrid.append(box);return box;};
    const makeSelect=(parent,options,value,onChange)=>{const el=document.createElement('select');el.style.cssText='box-sizing:border-box;width:100%;max-width:100%;padding:7px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;';for(const [v,label] of options){const opt=document.createElement('option');opt.value=v;opt.textContent=label;el.append(opt);}el.value=value;el.addEventListener('change',()=>{onChange(el.value);renderReviewList();});parent.append(el);return el;};
    const makeCheck=(parent,label,checked,onChange,collection)=>{const wrap=document.createElement('label');wrap.style.cssText='display:flex;gap:7px;align-items:center;color:#ddd;min-height:25px;cursor:pointer;';const el=document.createElement('input');el.type='checkbox';el.checked=checked;el.style.cssText='accent-color:#79b8ff;margin:0;';el.addEventListener('change',()=>{onChange(el.checked);renderReviewList();});wrap.append(el,document.createTextNode(label));parent.append(wrap);if(collection)collection.push({key:label,element:el});return el;};
    const keywordSection=makeSection('01 · 关键词筛选',true);
    const keywordModeLabel=document.createElement('label');keywordModeLabel.textContent='匹配方式';keywordModeLabel.style.cssText='color:#aaa;font-size:11px;';
    const keywordModeSelect=makeSelect(keywordSection,[['all','包含全部关键词（AND）'],['any','包含任意关键词（OR）'],['not','排除包含关键词的图片（NOT）']],state.reviewAdvancedFilters.keywordMode,value=>{state.reviewAdvancedFilters.keywordMode=value;});
    keywordSection.insertBefore(keywordModeLabel,keywordModeSelect);
    const keywordInput=document.createElement('input');keywordInput.type='search';keywordInput.placeholder='输入关键词，多个关键词用空格分隔';keywordInput.value=state.reviewAdvancedFilters.keywords;keywordInput.style.cssText='box-sizing:border-box;width:100%;padding:8px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;min-width:0;';keywordInput.addEventListener('input',()=>{state.reviewAdvancedFilters.keywords=keywordInput.value;renderReviewList();});keywordSection.append(keywordInput);advancedControls.keywordInput=keywordInput;advancedControls.keywordModeSelect=keywordModeSelect;
    const scopeSection=makeSection('02 · 检索范围',true);
    const scopeGrid=document.createElement('div');scopeGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:3px 12px;';scopeSection.append(scopeGrid);
    for(const [key,label] of [['title','作品标题'],['artist','作者名称'],['id','作品 ID'],['tags','作品标签'],['filename','文件名']]){const el=makeCheck(scopeGrid,label,state.reviewAdvancedFilters.scopes.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.scopes);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.scopes=[...set];});advancedControls.scopeChecks.push({key,element:el});}
    const typeSection=makeSection('03 · 作品类型');
    for(const [key,label] of [['illustration','插画'],['manga','漫画'],['ugoira','动图（Ugoira）']]){const el=makeCheck(typeSection,label,state.reviewAdvancedFilters.types.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.types);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.types=[...set];});advancedControls.typeChecks.push({key,element:el});}
    const orientationSection=makeSection('04 · 图片方向');
    for(const [key,label] of [['landscape','横版'],['portrait','竖版'],['square','正方形']]){const el=makeCheck(orientationSection,label,state.reviewAdvancedFilters.orientations.includes(key),checked=>{const set=new Set(state.reviewAdvancedFilters.orientations);checked?set.add(key):set.delete(key);state.reviewAdvancedFilters.orientations=[...set];});advancedControls.orientationChecks.push({key,element:el});}
    const sizeSection=makeSection('05 · 图片尺寸（px）');
    const sizeGrid=document.createElement('div');sizeGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;';
    for(const [key,label] of [['minWidth','最小宽度'],['maxWidth','最大宽度'],['minHeight','最小高度'],['maxHeight','最大高度']]){const field=document.createElement('label');field.style.cssText='display:flex;flex-direction:column;gap:4px;min-width:0;color:#aaa;font-size:11px;';field.append(document.createTextNode(label));const input=document.createElement('input');input.type='number';input.min='1';input.placeholder='不限';input.value=state.reviewAdvancedFilters[key];input.style.cssText='box-sizing:border-box;width:100%;min-width:0;padding:7px;border-radius:6px;background:#181818;color:#fff;border:1px solid #555;';input.addEventListener('input',()=>{state.reviewAdvancedFilters[key]=input.value;renderReviewList();});field.append(input);sizeGrid.append(field);advancedControls.sizeInputs[key]=input;}sizeSection.append(sizeGrid);
    const advancedFooter=document.createElement('div');advancedFooter.style.cssText='display:flex;justify-content:flex-end;align-items:center;padding-top:10px;';
    const resetAdvancedButton=button('重置筛选',()=>{state.reviewAdvancedFilters={keywordMode:'all',keywords:'',scopes:['title','artist','id','tags','filename'],types:['illustration','manga','ugoira'],minWidth:'',maxWidth:'',minHeight:'',maxHeight:'',orientations:['landscape','portrait','square']};keywordModeSelect.value='all';keywordInput.value='';for(const {key,element} of advancedControls.scopeChecks)element.checked=true;for(const {key,element} of advancedControls.typeChecks)element.checked=true;for(const {key,element} of advancedControls.orientationChecks)element.checked=true;for(const input of Object.values(advancedControls.sizeInputs))input.value='';renderReviewList();log('[筛选] 已恢复默认筛选条件。');});
    resetAdvancedButton.style.cssText+=';background:#292929;border-color:#666;';
    sizeSection.style.minHeight='205px';typeSection.style.minHeight='205px';orientationSection.style.minHeight='205px';
    advancedFooter.append(resetAdvancedButton);
    advancedPanel.append(filterGrid,advancedFooter);
    const reviewGrid=document.createElement('div'); reviewGrid.style.cssText='display:grid;flex:1 1 0;min-height:0;min-width:0;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;padding:10px;overflow:auto;align-content:start;';
    modalBox.append(modalHeader,toolbar,advancedPanel,reviewGrid); reviewModal.append(modalBox); document.body.append(reviewModal);
    Object.assign(state,{reviewToolbar:toolbar,reviewFilterButtons:filterButtons,reviewSelectionCount:selectionCount,reviewSelectAllButton:selectAllButton,reviewInvertButton:invertButton,reviewClearSelectionButton:clearSelectionButton,reviewDeleteSelectedButton:deleteSelectedButton});
    // Close only when the backdrop is clicked; clicks inside the manager remain active.
    reviewModal.addEventListener('click', (event) => {
      if (event.target === reviewModal) reviewModal.style.display = 'none';
    });
    const logHeader=document.createElement('div'); logHeader.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 12px;border-top:1px solid #444;';
    const logTitle=document.createElement('span'); logTitle.textContent='运行日志';
    const logActions=document.createElement('div');logActions.style.cssText='display:flex;align-items:center;gap:6px;';
    const clearLogButton=button(t('clear'),()=>logBox.replaceChildren());
    const logToggle=button('收起',()=>{const hidden=logBox.style.display==='none';logBox.style.display=hidden?'block':'none';logToggle.textContent=hidden?'收起':'展开';});
    logActions.append(clearLogButton,logToggle);
    logHeader.append(logTitle,logActions);
    panel.append(header, controls, settingsPanel, concurrencyLabel, filenameLabel, filenameInput, namingHelp, status, reviewTitle, previewRail, logHeader, logBox);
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
    if (!state.observer && document.body) {
      state.observer = new MutationObserver(() => {
        if (!state.panel && document.body) mountPanel();
      });
      state.observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  state.language = 'zh';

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
