// ==UserScript==
// @name         Pixiv Ultimate Downloader
// @name:zh-CN   Pixiv Ultimate Downloader
// @name:zh-TW   Pixiv Ultimate Downloader
// @name:ja      Pixiv Ultimate Downloader
// @name:en      Pixiv Ultimate Downloader
// @namespace    https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @homepageURL  https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @supportURL   https://github.com/yuxic9894/Pixiv-Ultimate-Downloader/issues
// @version      0.9.33
// @icon         https://www.pixiv.net/favicon.ico
// @updateURL    https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/yuxic9894/Pixiv-Ultimate-Downloader/main/pixiv-ultimate-downloader.user.js
// @description         Multilingual Pixiv batch downloader, primarily designed for Safari + Tampermonkey.
// @description:zh-CN   主要面向 Safari + Tampermonkey 的 Pixiv 多语言批量原图下载器，支持可视化下载清单、高级筛选、并发下载和自动收藏。
// @description:zh-TW   主要面向 Safari + Tampermonkey 的 Pixiv 多語言批量原圖下載器，支援視覺化下載清單、進階篩選、並發下載和自動收藏。
// @description:ja      Safari + Tampermonkey を主な対象とした Pixiv 多言語一括画像ダウンローダー。画像のプレビュー、高度なフィルター、並列ダウンロード、自動ブックマークに対応。
// @description:en      A multilingual Pixiv batch downloader primarily designed for Safari + Tampermonkey, featuring a visual download list, advanced filters, concurrent downloads, and automatic bookmarking.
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

  const VERSION = '0.9.33';  
  const PREFIX = '[Pixiv Ultimate Downloader]';
  const DEFAULT_CONCURRENT = 2;
  const MAX_CONCURRENT_LIMIT = 12;
  const DEFAULT_TEMPLATE_SINGLE = '{artist}_{id}';
  const DEFAULT_TEMPLATE_MULTI = '{artist}_{id}_p{page}';
  const LEGACY_DEFAULT_TEMPLATE = '{artist} - {title} - {id}{pageSuffix}';
  const SETTINGS_VERSION = 3;
  const SETTINGS_KEY = 'pud-settings-v1';
  const REVIEW_STORAGE_KEY = 'pud-review-v1';
  const REVIEW_STORAGE_VERSION = 1;
  const REVIEW_PERSIST_DEBOUNCE_MS = 400;
  const HISTORY_STORAGE_KEY = 'pud-history-v1';
  const HISTORY_STORAGE_VERSION = 1;
  const HISTORY_MAX_ITEMS = 2000;
  const ID_BATCH_MAX = 300;
  const AUTO_COLLECT_LIMITS = [50, 100, 200, 500];
  const DEFAULT_AUTO_COLLECT_LIMIT = 200;
  const AUTO_COLLECT_WAIT_MS = 4500;
  const AUTO_COLLECT_POLL_MS = 100;
  const AUTO_COLLECT_STALE_ROUNDS = 2;
  const AUTO_COLLECT_READ_GAP_MS = 180;
  const AUTO_COLLECT_LOAD_MORE_TEXTS = ['もっと見る', '加载更多', '載入更多', 'load more'];
  const UGOIRA_MODES = ['zip', 'gif'];
  const DEFAULT_UGOIRA_MODE = 'zip';
  const UGOIRA_GIF_MAX_SIZES = [0, 1080, 720, 480];
  const DEFAULT_UGOIRA_GIF_MAX_SIZE = 0;
  const UGOIRA_GIF_MAX_COLORS = 256;
  const DOWNLOAD_SIZE_VALUES = ['original', 'regular'];
  const DEFAULT_DOWNLOAD_SIZE = 'original';
  const HOVER_ZOOM_DELAY_MS = 350;
  const HOVER_ZOOM_MEDIA_QUERY = '(hover: hover) and (pointer: fine)';
  const HOVER_ZOOM_PREFERRED_WIDTH = 400;
  const HOVER_ZOOM_MIN_WIDTH = 360;
  const HOVER_ZOOM_MAX_WIDTH = 420;
  const HOVER_ZOOM_MARGIN = 12;
  const HOVER_ZOOM_GAP = 12;
  const REVIEW_SORT_VALUES = ['added-desc', 'added-asc', 'artist', 'id', 'page', 'filename'];
  const REVIEW_FILTER_VALUES = ['all', 'pending', 'saved'];
  const REVIEW_VIEW_VALUES = ['flat', 'grouped'];
  const REVIEW_SCOPE_VALUES = ['title', 'artist', 'id', 'tags', 'filename'];
  const REVIEW_TYPE_VALUES = ['illustration', 'manga', 'ugoira', 'novel'];
  const REVIEW_RATING_VALUES = [0, 1, 2];
  const REVIEW_ORIENTATION_VALUES = ['landscape', 'portrait', 'square'];
  const REVIEW_AI_FILTER_VALUES = ['all', 'non-ai', 'ai'];
  const THEME_VALUES = ['system', 'light', 'dark'];
  const DEFAULT_THEME = 'system';
  const LANGUAGE_VALUES = ['auto', 'zh-CN', 'zh-TW', 'ja', 'en'];
  const DEFAULT_LANGUAGE = 'auto';
  const THEME_MEDIA_QUERY = '(prefers-color-scheme: dark)';
  const PANEL_CORNER_VALUES = ['tl', 'tr', 'bl', 'br'];
  const DEFAULT_PANEL_CORNER = 'br';
  const DEFAULT_PICKER_HOTKEY = 'Alt+KeyQ';
  const PANEL_HOTKEY = 'Alt+KeyP';
  const PICKER_HOTKEY_MODIFIER_ORDER = ['Alt', 'Ctrl', 'Meta', 'Shift'];
  const PICKER_HOTKEY_MODIFIER_CODES = new Set([
    'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
    'CapsLock', 'NumLock', 'ScrollLock', 'AltGraph', 'Fn',
  ]);
  const PICKER_HOTKEY_FUNCTION_RE = /^F([1-9]|1[0-2])$/;
  const PICKER_HOTKEY_NAMED_CODES = new Set([
    'Space', 'Enter', 'Tab', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'Minus', 'Equal', 'BracketLeft', 'BracketRight', 'Backslash', 'Semicolon', 'Quote', 'Backquote', 'Comma', 'Period', 'Slash',
    'IntlBackslash', 'IntlRo', 'IntlYen',
    'NumpadAdd', 'NumpadSubtract', 'NumpadMultiply', 'NumpadDivide', 'NumpadDecimal', 'NumpadEnter', 'NumpadEqual',
    'PrintScreen', 'Pause', 'ContextMenu',
  ]);
  const PANEL_EDGE_MARGIN = 16;
  const PANEL_NARROW_MAX_WIDTH = 480;
  const PANEL_SNAP_RESPONSE = 0.35;
  const PANEL_SNAP_MAX_MS = 1400;
  const PANEL_MAX_RELEASE_VELOCITY = 2500;
  const BATCH_BOOKMARK_GAP_MS = 300;
  function detectLanguage(){const prefs=Array.isArray(navigator.languages)&&navigator.languages.length?navigator.languages:[navigator.language||'en'];for(const raw of prefs){const tag=String(raw||'').replace(/_/g,'-').toLowerCase();if(tag==='ja'||tag.startsWith('ja-'))return 'ja';if(tag==='zh'||tag.startsWith('zh-')){const p=tag.split('-'),script=p.find(x=>x==='hans'||x==='hant'),region=p.find(x=>['cn','sg','tw','hk','mo'].includes(x));if(script==='hant'||['tw','hk','mo'].includes(region))return 'zh-TW';return 'zh-CN';}if(/^[a-z]{2,3}($|-)/.test(tag))return 'en';}return 'en';}
  let LANGUAGE=detectLanguage();

  const state = {
    queue: [], active: 0, activeTasks: new Map(), done: 0, failed: 0, skipped: 0, paused: false,
    seen: new Set(), reading: new Set(), reviewItems: [], bookmarkPromises: new Map(), bookmarked: new Set(),
    autoBookmark: true, bookmarkPrivate: true, autoDownloadOnLike: false, skipDownloaded: false, autoResumeDownloads: false,
    autoCollectLimit: DEFAULT_AUTO_COLLECT_LIMIT,
    templateSubfolders: false,
    ugoiraMode: DEFAULT_UGOIRA_MODE, ugoiraGifMaxSize: DEFAULT_UGOIRA_GIF_MAX_SIZE,
    downloadSize: DEFAULT_DOWNLOAD_SIZE,
    downloadHistory: new Map(), sessionSavedIds: new Set(),
    log: null, language: LANGUAGE, languageSetting: DEFAULT_LANGUAGE, theme: DEFAULT_THEME, observer: null, maxConcurrent: DEFAULT_CONCURRENT,
    panelCorner: DEFAULT_PANEL_CORNER, hotkeyEnabled: true, pickerHotkey: DEFAULT_PICKER_HOTKEY, hoverZoomEnabled: true, thumbActionsEnabled: true,
    thumbActionOverlay: null, thumbActionItems: new Map(), thumbActionHoverTarget: null, thumbActionOpening: new Set(),
    thumbActionRefreshTimer: null, thumbActionScrollBound: false, thumbActionOnScroll: null, thumbActionOnResize: null,
    thumbActionOnTransitionEnd: null, thumbActionOnAnimationEnd: null, thumbActionMutationObserver: null,
    reviewFilter: 'all', reviewSort: 'added-desc', reviewView: 'flat',
    pickerActive: false, pickerReading: new Set(), pickerButton: null,
    pickerTypeCache: new Map(), pickerTypePending: new Set(),
    pickerTypeQueue: [], pickerTypeInFlight: 0,
    pickerHint: null, pickerHintTimer: null, pickerRefreshTimer: null,
    pickerOverlay: null, pickerMarks: new Map(), pickerTypeCapsules: new Map(), pickerDownloadedCapsules: new Map(),
    pickerScrollBound: false, pickerOnScroll: null, pickerOnResize: null, pickerOnTransitionEnd: null, pickerOnAnimationEnd: null, pickerMutationObserver: null,
    reviewAdvancedFilters: uiDefaultAdvancedFilters(),
  };

  const autoCollect = {
    active: false,
    runId: 0,
    found: new Set(),
    startUrl: '',
    limit: DEFAULT_AUTO_COLLECT_LIMIT,
    wake: null,
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let savedSettings = {};
  try {
    const rawSettings = localStorage.getItem(SETTINGS_KEY);
    const parsedSettings = rawSettings ? JSON.parse(rawSettings) : {};
    savedSettings = parsedSettings && typeof parsedSettings === 'object' && !Array.isArray(parsedSettings) ? parsedSettings : {};
  } catch { savedSettings = {}; }
  const savedSettingsVersion = Number.isInteger(savedSettings.version) ? savedSettings.version : 0;
  if (Number.isInteger(savedSettings.maxConcurrent)) state.maxConcurrent = Math.min(MAX_CONCURRENT_LIMIT, Math.max(1, savedSettings.maxConcurrent));
  else if (!isSafariBrowser()) state.maxConcurrent = 4;
  const savedSingleTemplate = typeof savedSettings.filenameTemplateSingle === 'string' && savedSettings.filenameTemplateSingle.trim() ? savedSettings.filenameTemplateSingle : '';
  const savedMultiTemplate = typeof savedSettings.filenameTemplateMulti === 'string' && savedSettings.filenameTemplateMulti.trim() ? savedSettings.filenameTemplateMulti : '';
  let legacyTemplate = typeof savedSettings.filenameTemplate === 'string' && savedSettings.filenameTemplate.trim() ? savedSettings.filenameTemplate : '';
  if (legacyTemplate && savedSettingsVersion < 2 && legacyTemplate === LEGACY_DEFAULT_TEMPLATE) legacyTemplate = DEFAULT_TEMPLATE_MULTI;
  const legacyTemplateIsDefault = !legacyTemplate || legacyTemplate === DEFAULT_TEMPLATE_MULTI;
  state.filenameTemplateSingle = savedSingleTemplate || (legacyTemplateIsDefault ? DEFAULT_TEMPLATE_SINGLE : legacyTemplate);
  state.filenameTemplateMulti = savedMultiTemplate || (legacyTemplateIsDefault ? DEFAULT_TEMPLATE_MULTI : legacyTemplate);
  if (typeof savedSettings.templateSubfolders === 'boolean') state.templateSubfolders = savedSettings.templateSubfolders;
  if (typeof savedSettings.autoDownloadOnLike === 'boolean') state.autoDownloadOnLike = savedSettings.autoDownloadOnLike;
  if (typeof savedSettings.skipDownloaded === 'boolean') state.skipDownloaded = savedSettings.skipDownloaded;
  if (typeof savedSettings.autoResumeDownloads === 'boolean') state.autoResumeDownloads = savedSettings.autoResumeDownloads;
  if (typeof savedSettings.hoverZoomEnabled === 'boolean') state.hoverZoomEnabled = savedSettings.hoverZoomEnabled;
  if (typeof savedSettings.thumbActionsEnabled === 'boolean') state.thumbActionsEnabled = savedSettings.thumbActionsEnabled;
  if (typeof savedSettings.autoCollectLimit === 'number' && AUTO_COLLECT_LIMITS.includes(savedSettings.autoCollectLimit)) state.autoCollectLimit = savedSettings.autoCollectLimit;
  if (UGOIRA_MODES.includes(savedSettings.ugoiraMode)) state.ugoiraMode = savedSettings.ugoiraMode;
  if (typeof savedSettings.ugoiraGifMaxSize === 'number' && UGOIRA_GIF_MAX_SIZES.includes(savedSettings.ugoiraGifMaxSize)) state.ugoiraGifMaxSize = savedSettings.ugoiraGifMaxSize;
  if (DOWNLOAD_SIZE_VALUES.includes(savedSettings.downloadSize)) state.downloadSize = savedSettings.downloadSize;
  if (REVIEW_FILTER_VALUES.includes(savedSettings.reviewFilter)) state.reviewFilter = savedSettings.reviewFilter;
  if (REVIEW_SORT_VALUES.includes(savedSettings.reviewSort)) state.reviewSort = savedSettings.reviewSort;
  if (REVIEW_VIEW_VALUES.includes(savedSettings.reviewView)) state.reviewView = savedSettings.reviewView;
  if (savedSettings.reviewAdvancedFilters !== undefined) state.reviewAdvancedFilters = normalizeReviewAdvancedFilters(savedSettings.reviewAdvancedFilters);
  const savedThemeInvalid = savedSettings.theme !== undefined && !THEME_VALUES.includes(savedSettings.theme);
  const savedLanguageInvalid = savedSettings.language !== undefined && !LANGUAGE_VALUES.includes(savedSettings.language);
  state.theme = THEME_VALUES.includes(savedSettings.theme) ? savedSettings.theme : DEFAULT_THEME;
  state.languageSetting = LANGUAGE_VALUES.includes(savedSettings.language) ? savedSettings.language : DEFAULT_LANGUAGE;
  if (state.languageSetting !== 'auto') LANGUAGE = state.languageSetting;
  const savedPanelCornerInvalid = savedSettings.panelCorner !== undefined && !PANEL_CORNER_VALUES.includes(savedSettings.panelCorner);
  const savedHotkeyInvalid = savedSettings.hotkeyEnabled !== undefined && typeof savedSettings.hotkeyEnabled !== 'boolean';
  const savedPickerHotkey = normalizePickerHotkey(savedSettings.pickerHotkey);
  const savedPickerHotkeyInvalid = savedSettings.pickerHotkey !== undefined && (savedPickerHotkey === null || savedSettings.pickerHotkey !== savedPickerHotkey);
  const savedDownloadSizeInvalid = savedSettings.downloadSize !== undefined && !DOWNLOAD_SIZE_VALUES.includes(savedSettings.downloadSize);
  const savedAutoResumeDownloadsInvalid = savedSettings.autoResumeDownloads !== undefined && typeof savedSettings.autoResumeDownloads !== 'boolean';
  const savedHoverZoomInvalid = savedSettings.hoverZoomEnabled !== undefined && typeof savedSettings.hoverZoomEnabled !== 'boolean';
  const savedThumbActionsInvalid = savedSettings.thumbActionsEnabled !== undefined && typeof savedSettings.thumbActionsEnabled !== 'boolean';
  state.panelCorner = PANEL_CORNER_VALUES.includes(savedSettings.panelCorner) ? savedSettings.panelCorner : DEFAULT_PANEL_CORNER;
  state.hotkeyEnabled = typeof savedSettings.hotkeyEnabled === 'boolean' ? savedSettings.hotkeyEnabled : true;
  state.pickerHotkey = savedPickerHotkey || DEFAULT_PICKER_HOTKEY;
  function persistSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        version: SETTINGS_VERSION,
        maxConcurrent: state.maxConcurrent,
        filenameTemplateSingle: state.filenameTemplateSingle,
        filenameTemplateMulti: state.filenameTemplateMulti,
        templateSubfolders: state.templateSubfolders,
        autoDownloadOnLike: state.autoDownloadOnLike,
        skipDownloaded: state.skipDownloaded,
        autoResumeDownloads: state.autoResumeDownloads,
        autoCollectLimit: state.autoCollectLimit,
        ugoiraMode: state.ugoiraMode,
        ugoiraGifMaxSize: state.ugoiraGifMaxSize,
        downloadSize: state.downloadSize,
        reviewFilter: state.reviewFilter,
        reviewSort: state.reviewSort,
        reviewView: state.reviewView,
        reviewAdvancedFilters: state.reviewAdvancedFilters,
        theme: state.theme,
        language: state.languageSetting,
        panelCorner: state.panelCorner,
        hotkeyEnabled: state.hotkeyEnabled,
        pickerHotkey: state.pickerHotkey,
        hoverZoomEnabled: state.hoverZoomEnabled,
        thumbActionsEnabled: state.thumbActionsEnabled,
      }));
    } catch { /* storage may be unavailable */ }
  }
  if ((savedSettingsVersion < SETTINGS_VERSION || savedThemeInvalid || savedLanguageInvalid || savedPanelCornerInvalid || savedHotkeyInvalid || savedPickerHotkeyInvalid || savedDownloadSizeInvalid || savedAutoResumeDownloadsInvalid || savedHoverZoomInvalid || savedThumbActionsInvalid) && Object.keys(savedSettings).length > 0) persistSettings();

  let themeMediaBound = false;
  function systemPrefersDark() {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia(THEME_MEDIA_QUERY).matches;
    } catch {
      return false;
    }
  }
  function effectiveTheme() {
    if (state.theme === 'light') return 'light';
    if (state.theme === 'dark') return 'dark';
    return systemPrefersDark() ? 'dark' : 'light';
  }
  function applyPickerThemeAttr(node) {
    if (!node || typeof node.setAttribute !== 'function') return;
    const theme = effectiveTheme();
    if (node.getAttribute('data-pud-picker-theme') !== theme) node.setAttribute('data-pud-picker-theme', theme);
  }
  function applyTheme() {
    const theme = THEME_VALUES.includes(state.theme) ? state.theme : DEFAULT_THEME;
    if (state.theme !== theme) state.theme = theme;
    if (ui.host) {
      if (theme === 'system') ui.host.removeAttribute('data-pud-theme');
      else if (ui.host.getAttribute('data-pud-theme') !== theme) ui.host.setAttribute('data-pud-theme', theme);
    }
    applyPickerThemeAttr(state.pickerHint);
    applyPickerThemeAttr(state.pickerOverlay);
    for (const mark of state.pickerMarks.values()) applyPickerThemeAttr(mark && mark.root);
    for (const capsule of state.pickerTypeCapsules.values()) applyPickerThemeAttr(capsule && capsule.root);
    for (const capsule of state.pickerDownloadedCapsules.values()) applyPickerThemeAttr(capsule && capsule.root);
    applyPickerThemeAttr(state.thumbActionOverlay);
    for (const item of state.thumbActionItems.values()) {
      applyPickerThemeAttr(item && item.root);
      applyPickerThemeAttr(item && item.addBtn);
      applyPickerThemeAttr(item && item.eyeBtn);
    }
  }
  function bindThemeMedia() {
    if (themeMediaBound || typeof window.matchMedia !== 'function') return;
    themeMediaBound = true;
    const query = window.matchMedia(THEME_MEDIA_QUERY);
    const onChange = () => applyTheme();
    if (typeof query.addEventListener === 'function') query.addEventListener('change', onChange);
    else if (typeof query.addListener === 'function') query.addListener(onChange);
  }

  function normalizeReviewAdvancedFilters(raw) {
    const defaults = uiDefaultAdvancedFilters();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
    const result = { ...defaults };
    if (raw.keywordMode === 'all' || raw.keywordMode === 'any' || raw.keywordMode === 'not') result.keywordMode = raw.keywordMode;
    if (typeof raw.keywords === 'string') result.keywords = raw.keywords;
    const pickList = (value, allowed, numeric) => {
      if (!Array.isArray(value)) return null;
      const picked = [];
      for (const entry of value) {
        if (numeric) {
          if (typeof entry !== 'number' || !Number.isInteger(entry) || !allowed.includes(entry) || picked.includes(entry)) continue;
          picked.push(entry);
        } else {
          if (typeof entry !== 'string' || !allowed.includes(entry) || picked.includes(entry)) continue;
          picked.push(entry);
        }
      }
      if (numeric) picked.sort((a, b) => a - b);
      return picked;
    };
    const scopes = pickList(raw.scopes, REVIEW_SCOPE_VALUES, false);
    if (scopes) result.scopes = scopes;
    const types = pickList(raw.types, REVIEW_TYPE_VALUES, false);
    if (types) {
      const legacyFull = ['illustration', 'manga', 'ugoira'].every((value) => types.includes(value));
      result.types = legacyFull && !types.includes('novel') ? REVIEW_TYPE_VALUES.slice() : types;
    }
    const ratings = pickList(raw.contentRatings, REVIEW_RATING_VALUES, true);
    if (ratings) result.contentRatings = ratings;
    const orientations = pickList(raw.orientations, REVIEW_ORIENTATION_VALUES, false);
    if (orientations) result.orientations = orientations;
    for (const key of ['minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'minBookmarks', 'maxBookmarks']) {
      const value = raw[key];
      if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim())) result[key] = value.trim();
      else if (typeof value === 'number' && Number.isFinite(value) && value >= 0) result[key] = String(Math.floor(value));
    }
    if (REVIEW_AI_FILTER_VALUES.includes(raw.aiFilter)) result.aiFilter = raw.aiFilter;
    for (const key of ['startDate', 'endDate']) {
      const value = typeof raw[key] === 'string' ? raw[key].trim() : '';
      if (isValidDateString(value)) result[key] = value;
    }
    return result;
  }

  function sanitizeHistoryRecord(raw, id) {
    if (!/^(?:novel:)?\d+$/.test(id)) return null;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const at = Number(raw.at);
    if (!Number.isFinite(at) || at <= 0) return null;
    const pages = Math.max(1, Math.floor(Number(raw.pages)) || 1);
    return {
      at: Math.floor(at),
      title: typeof raw.title === 'string' ? raw.title : '',
      artist: typeof raw.artist === 'string' ? raw.artist : '',
      pages,
    };
  }

  function loadDownloadHistory() {
    state.downloadHistory = new Map();
    let raw;
    try { raw = localStorage.getItem(HISTORY_STORAGE_KEY); } catch { return; }
    if (!raw) return;
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
    if (parsed.version !== undefined && parsed.version !== HISTORY_STORAGE_VERSION) return;
    const source = parsed.items;
    if (!source || typeof source !== 'object' || Array.isArray(source)) return;
    const records = [];
    for (const [key, value] of Object.entries(source)) {
      const id = String(key).trim();
      const record = sanitizeHistoryRecord(value, id);
      if (record) records.push([id, record]);
    }
    records.sort((a, b) => b[1].at - a[1].at);
    for (const [id, record] of records.slice(0, HISTORY_MAX_ITEMS)) state.downloadHistory.set(id, record);
  }

  function persistDownloadHistory() {
    const items = {};
    for (const [id, record] of state.downloadHistory) items[id] = record;
    try {
      if (!state.downloadHistory.size) localStorage.removeItem(HISTORY_STORAGE_KEY);
      else localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: HISTORY_STORAGE_VERSION, items }));
    } catch { /* storage may be unavailable or full */ }
  }

  function evictDownloadHistory() {
    if (state.downloadHistory.size <= HISTORY_MAX_ITEMS) return;
    const ordered = Array.from(state.downloadHistory.entries()).sort((a, b) => a[1].at - b[1].at);
    const removeCount = state.downloadHistory.size - HISTORY_MAX_ITEMS;
    for (let index = 0; index < removeCount; index += 1) state.downloadHistory.delete(ordered[index][0]);
  }

  function artworkInHistory(id) {
    if (id === null || id === undefined) return false;
    return state.downloadHistory.has(String(id));
  }

  function isDownloadedBefore(item) {
    if (!item || item.id === null || item.id === undefined) return false;
    const id = String(item.id);
    if (!id || state.sessionSavedIds.has(id)) return false;
    return state.downloadHistory.has(id);
  }

  function markSessionSaved(id) {
    const key = String(id ?? '');
    if (!key) return;
    state.sessionSavedIds.add(key);
    for (const item of state.reviewItems) {
      if (String(item.id) === key && item.downloadedBefore) item.downloadedBefore = false;
    }
  }

  function uiSyncHistoryInfo() {
    if (ui.historyCount) uiSetText(ui.historyCount, t('historyCount', { n: state.downloadHistory.size }));
    if (ui.clearHistoryBtn) uiSetDisabled(ui.clearHistoryBtn, state.downloadHistory.size === 0);
    notifyPickerReviewChanged();
  }

  function recordArtworkSaved(item) {
    if (!item || item.id === null || item.id === undefined) return;
    const id = String(item.id).trim();
    if (!/^(?:novel:)?\d+$/.test(id)) return;
    state.downloadHistory.delete(id);
    state.downloadHistory.set(id, {
      at: Date.now(),
      title: typeof item.title === 'string' ? item.title : '',
      artist: typeof item.artist === 'string' ? item.artist : '',
      pages: Math.max(1, Math.floor(Number(item.pageCount) || Number(item.page) || 1)),
    });
    evictDownloadHistory();
    persistDownloadHistory();
    markSessionSaved(id);
    uiSyncHistoryInfo();
  }

  function clearDownloadHistory() {
    const count = state.downloadHistory.size;
    state.downloadHistory.clear();
    persistDownloadHistory();
    for (const item of state.reviewItems) {
      if (item.downloadedBefore) item.downloadedBefore = false;
    }
    log(t('logHistoryCleared', { n: count }), 'info');
    uiSyncHistoryInfo();
    uiRefreshFromState();
  }

  loadDownloadHistory();

  let reviewPersistTimer = null;

  function reviewItemToRecord(item) {
    return {
      id: String(item.id ?? ''),
      url: String(item.url || ''),
      regularUrl: typeof item.regularUrl === 'string' ? item.regularUrl.trim() : '',
      thumbnailUrl: typeof item.thumbnailUrl === 'string' ? item.thumbnailUrl : '',
      previewUrl: typeof item.previewUrl === 'string' ? item.previewUrl : '',
      filename: typeof item.filename === 'string' ? item.filename : '',
      extension: typeof item.extension === 'string' ? item.extension : 'jpg',
      title: typeof item.title === 'string' ? item.title : '',
      artist: typeof item.artist === 'string' ? item.artist : '',
      page: Number(item.page) || 0,
      pageCount: Number(item.pageCount) || 0,
      type: typeof item.type === 'string' ? item.type : 'unknown',
      tags: Array.isArray(item.tags) ? item.tags.map((tag) => String(tag)) : [],
      artistId: typeof item.artistId === 'string' ? item.artistId : '',
      createDate: typeof item.createDate === 'string' ? item.createDate : '',
      bookmarkCount: normalizeBookmarkCount(item.bookmarkCount),
      aiType: normalizeAiType(item.aiType),
      characterCount: normalizeNovelCount(item.characterCount),
      wordCount: normalizeNovelCount(item.wordCount),
      contentRating: REVIEW_RATING_VALUES.includes(item.contentRating) ? item.contentRating : null,
      width: Number(item.width) || 0,
      height: Number(item.height) || 0,
      originalSize: Number(item.originalSize) || 0,
      frameCount: Number(item.frameCount) > 0 ? Math.floor(Number(item.frameCount)) : 0,
      totalMs: Number(item.totalMs) > 0 ? Number(item.totalMs) : 0,
      addedAt: Number(item.addedAt) || 0,
      selected: Boolean(item.selected),
      status: typeof item.status === 'string' ? item.status : 'pending',
      lastError: typeof item.lastError === 'string' && item.lastError ? item.lastError : null,
      bookmarkError: typeof item.bookmarkError === 'string' && item.bookmarkError ? item.bookmarkError : null,
      alreadyBookmarked: Boolean(item.alreadyBookmarked),
    };
  }

  function persistReviewItemsNow() {
    if (reviewPersistTimer) {
      clearTimeout(reviewPersistTimer);
      reviewPersistTimer = null;
    }
    const items = [];
    for (const item of state.reviewItems) {
      if (!item || !item.url || item.status === 'removed') continue;
      items.push(reviewItemToRecord(item));
    }
    try {
      if (!items.length) localStorage.removeItem(REVIEW_STORAGE_KEY);
      else localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify({ version: REVIEW_STORAGE_VERSION, items }));
    } catch { /* storage may be unavailable or full */ }
  }

  function scheduleReviewPersist() {
    if (reviewPersistTimer) clearTimeout(reviewPersistTimer);
    reviewPersistTimer = setTimeout(() => {
      reviewPersistTimer = null;
      persistReviewItemsNow();
    }, REVIEW_PERSIST_DEBOUNCE_MS);
  }

  function restoreReviewItemRecord(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
    const id = record.id != null ? String(record.id).trim() : '';
    const isNovel = typeof record.type === 'string' && record.type === 'novel';
    let url = typeof record.url === 'string' ? record.url.trim() : '';
    if (!url && id.startsWith('novel:')) url = novelPageUrl(novelIdFromKey(id));
    if (!url || !id) return null;
    const regularUrl = typeof record.regularUrl === 'string' ? record.regularUrl.trim() : '';
    const rawStatus = typeof record.status === 'string' ? record.status : 'pending';
    if (rawStatus === 'removed') return null;
    const interrupted = rawStatus === 'queued' || rawStatus === 'downloading';
    const status = rawStatus === 'saved' ? 'saved' : 'pending';
    const type = typeof record.type === 'string' && record.type ? record.type : 'unknown';
    let extension = typeof record.extension === 'string' ? record.extension.replace(/^\.+/, '') : '';
    if (isNovel) extension = 'txt';
    else if (!extension) extension = extensionFromUrl(url) || 'jpg';
    const ugoiraPending = type === 'ugoira' && status === 'pending';
    if (ugoiraPending) extension = ugoiraExtension();
    if (status === 'pending' && !isNovel && type !== 'ugoira') {
      extension = effectiveItemExtension({ id, type, url, regularUrl, extension });
    }
    const title = typeof record.title === 'string' && record.title ? record.title : 'Pixiv';
    const artist = typeof record.artist === 'string' ? record.artist : '';
    const page = isNovel ? 1 : Math.max(1, Math.floor(Number(record.page)) || 1);
    const pageCount = isNovel ? 1 : Math.max(page, Math.floor(Number(record.pageCount)) || page);
    const thumbnailUrl = typeof record.thumbnailUrl === 'string' ? record.thumbnailUrl : '';
    const previewUrl = typeof record.previewUrl === 'string' && record.previewUrl ? record.previewUrl : (thumbnailUrl || url);
    const tags = Array.isArray(record.tags) ? record.tags.filter((tag) => typeof tag === 'string') : [];
    const artistId = typeof record.artistId === 'string'
      ? record.artistId.trim()
      : (typeof record.artistId === 'number' && Number.isFinite(record.artistId) ? String(record.artistId) : '');
    const createDate = typeof record.createDate === 'string' ? record.createDate.trim() : '';
    const bookmarkCount = normalizeBookmarkCount(record.bookmarkCount);
    const aiType = normalizeAiType(record.aiType);
    const characterCount = normalizeNovelCount(record.characterCount);
    const wordCount = normalizeNovelCount(record.wordCount);
    const pendingReformat = status === 'pending';
    const filename = typeof record.filename === 'string' && record.filename && !pendingReformat
      ? record.filename
      : formatFilename({ id, artist, title, page, pageCount, extension, tags, artistId, createDate, bookmarkCount, aiType }, extension);
    return {
      id, url, regularUrl, thumbnailUrl, previewUrl, filename, extension, title, artist, page, pageCount,
      type, tags, artistId, createDate, bookmarkCount, aiType, characterCount, wordCount,
      contentRating: REVIEW_RATING_VALUES.includes(record.contentRating) ? record.contentRating : null,
      width: isNovel ? 0 : (Number(record.width) > 0 ? Number(record.width) : 0),
      height: isNovel ? 0 : (Number(record.height) > 0 ? Number(record.height) : 0),
      originalSize: Number(record.originalSize) > 0 ? Number(record.originalSize) : 0,
      frameCount: Number(record.frameCount) > 0 ? Math.floor(Number(record.frameCount)) : 0,
      totalMs: Number(record.totalMs) > 0 ? Number(record.totalMs) : 0,
      addedAt: Number.isFinite(Number(record.addedAt)) && Number(record.addedAt) > 0 ? Number(record.addedAt) : Date.now(),
      selected: interrupted ? true : record.selected === true,
      status,
      interrupted: interrupted === true,
      lastError: typeof record.lastError === 'string' && record.lastError ? record.lastError : null,
      bookmarkError: typeof record.bookmarkError === 'string' && record.bookmarkError ? record.bookmarkError : null,
      alreadyBookmarked: record.alreadyBookmarked === true,
      blob: null, blobUrl: '', progressLoaded: 0, progressTotal: 0,
    };
  }

  function readStoredReviewItems() {
    let raw;
    try { raw = localStorage.getItem(REVIEW_STORAGE_KEY); } catch { return []; }
    if (!raw) return [];
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return []; }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
    if (parsed.version !== undefined && parsed.version !== REVIEW_STORAGE_VERSION) return [];
    if (!Array.isArray(parsed.items)) return [];
    const items = [];
    const keys = new Set();
    for (const record of parsed.items) {
      const item = restoreReviewItemRecord(record);
      if (!item) continue;
      const key = reviewSeenKey(item);
      if (!key || keys.has(key)) continue;
      keys.add(key);
      items.push(item);
    }
    return items;
  }

  async function restoreReviewItemsFromStorage() {
    await Promise.resolve();
    let items = [];
    try { items = readStoredReviewItems(); } catch { items = []; }
    if (!items.length) return 0;
    let restored = 0;
    const interruptedItems = [];
    for (const item of items) {
      const key = reviewSeenKey(item);
      if (state.reviewItems.some((existing) => reviewSeenKey(existing) === key)) continue;
      item.downloadedBefore = isDownloadedBefore(item);
      state.seen.add(key);
      state.reviewItems.push(item);
      restored += 1;
      if (item.interrupted) interruptedItems.push(item);
    }
    if (!restored) return 0;
    filteredReviewCache = null;
    log(t('logReviewRestored', { n: restored }), 'info');
    if (interruptedItems.length) log(t('logReviewRestoredInterrupted', { n: restored, m: interruptedItems.length }), 'info');
    if (ui.panel) {
      uiSyncControls();
      uiUpdateFilterMeta();
      uiRefreshFromState();
    }
    notifyPickerReviewChanged();
    scheduleReviewPersist();
    if (interruptedItems.length && state.autoResumeDownloads) {
      log(t('logAutoResumeStarted', { m: interruptedItems.length }), 'info');
      await manualSavePending(interruptedItems);
    }
    return restored;
  }

  function flushPersistedState() {
    persistReviewItemsNow();
    persistSettings();
  }

  const BLOB_CACHE_MAX_ITEMS = 8;
  const BLOB_CACHE_MAX_BYTES = 100 * 1024 * 1024;
  const blobCache = new Map();

  function blobCacheSet(item, blob, sourceUrl) {
    if (!item || !blob) return;
    blobCache.delete(item);
    item.blob = blob;
    item.blobUrl = typeof sourceUrl === 'string' ? sourceUrl : '';
    blobCache.set(item, blob);
    blobCacheTrim();
  }

  function blobCacheTouch(item) {
    if (!item || !blobCache.has(item)) return;
    const blob = blobCache.get(item);
    if (item.blob !== blob) {
      blobCache.delete(item);
      return;
    }
    blobCache.delete(item);
    blobCache.set(item, blob);
  }

  function blobCacheRemove(item) {
    if (!item) return;
    blobCache.delete(item);
    if (item.blob) item.blob = null;
    item.blobUrl = '';
  }

  function blobCacheTrim() {
    let totalBytes = 0;
    for (const blob of blobCache.values()) totalBytes += Number(blob?.size) || 0;
    while (blobCache.size > BLOB_CACHE_MAX_ITEMS || totalBytes > BLOB_CACHE_MAX_BYTES) {
      const oldest = blobCache.entries().next().value;
      if (!oldest) break;
      const [oldestItem, oldestBlob] = oldest;
      blobCache.delete(oldestItem);
      if (oldestItem.blob === oldestBlob) {
        oldestItem.blob = null;
        oldestItem.blobUrl = '';
      }
      totalBytes -= Number(oldestBlob?.size) || 0;
    }
  }

  function clearBlobCache() {
    for (const [item, blob] of blobCache) {
      if (item.blob === blob) {
        item.blob = null;
        item.blobUrl = '';
      }
    }
    blobCache.clear();
    for (const item of state.reviewItems) {
      item.blob = null;
      item.blobUrl = '';
    }
    for (const task of state.queue) {
      if (task.reviewItem) {
        task.reviewItem.blob = null;
        task.reviewItem.blobUrl = '';
      }
      if (task.blob) task.blob = null;
    }
  }

  const FILENAME_MAX_BYTES = 200;
  const FILENAME_SEGMENT_MAX_BYTES = 60;
  const utf8Encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

  function utf8ByteLength(value) {
    const text = String(value ?? '');
    if (!text) return 0;
    if (utf8Encoder) return utf8Encoder.encode(text).length;
    let bytes = 0;
    for (const char of text) {
      const code = char.codePointAt(0);
      bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    }
    return bytes;
  }

  function truncateUtf8(value, maxBytes) {
    const text = String(value ?? '');
    if (!text || maxBytes <= 0) return '';
    if (utf8ByteLength(text) <= maxBytes) return text;
    let result = '';
    let used = 0;
    for (const char of text) {
      const size = utf8ByteLength(char);
      if (used + size > maxBytes) break;
      result += char;
      used += size;
    }
    return result;
  }

  function cleanFilenameText(value) {
    return String(value || '')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function safeName(value, maxBytes = FILENAME_MAX_BYTES) {
    const cleaned = cleanFilenameText(value);
    const truncated = truncateUtf8(cleaned, maxBytes).trim();
    return truncated || 'pixiv';
  }

  function safeFilenameSegment(value, fallback = '') {
    const cleaned = cleanFilenameText(value);
    if (!cleaned) return fallback;
    return truncateUtf8(cleaned, FILENAME_SEGMENT_MAX_BYTES).trim() || fallback;
  }

  function normalizeBookmarkCount(value) {
    if (value === null || value === undefined || value === '') return null;
    const count = Number(value);
    return Number.isFinite(count) ? count : null;
  }

  function normalizeAiType(value) {
    if (value === null || value === undefined || value === '') return null;
    const aiType = Number(value);
    return Number.isInteger(aiType) ? aiType : null;
  }

  function isValidDateString(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  }

  function formatCreateDate(value) {
    if (typeof value !== 'string') return '';
    const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (!match || !isValidDateString(match[1])) return '';
    return match[1];
  }

  function formatFilenameWithTemplate(template, task, ext) {
    const bookmarkCount = normalizeBookmarkCount(task.bookmarkCount);
    const values = {
      artist: safeFilenameSegment(task.artist, 'Unknown'),
      title: safeFilenameSegment(task.title, 'Pixiv'),
      id: novelIdFromKey(task.id ?? ''),
      page: String(task.page ?? ''),
      pageCount: String(task.pageCount ?? ''),
      pageSuffix: task.pageCount > 1 ? '_p' + String(task.page).padStart(2, '0') : '',
      tags: safeFilenameSegment(Array.isArray(task.tags) ? task.tags.join(' ') : '', ''),
      date: formatCreateDate(task.createDate),
      bookmarkCount: bookmarkCount == null ? '0' : String(bookmarkCount),
      artistId: safeFilenameSegment(task.artistId, ''),
    };
    const fallback = Number(task.pageCount) === 1 ? DEFAULT_TEMPLATE_SINGLE : DEFAULT_TEMPLATE_MULTI;
    let base = String(template || '').trim() || fallback;
    base = base.replace(/\{(artist|title|id|page|pageCount|pageSuffix|tags|date|bookmarkCount|artistId)\}/g, (_, key) => values[key] ?? '');
    base = base.replace(/\{[^}]+\}/g, '').replace(/\s+/g, ' ').trim();
    const extension = truncateUtf8(safeName(ext || task.extension || 'jpg'), 16).replace(/^\.+/, '') || 'jpg';
    if (state.templateSubfolders) return formatSubfolderFilename(base, task, extension);
    const baseBudget = Math.max(1, FILENAME_MAX_BYTES - utf8ByteLength(extension) - 1);
    return safeName(base || task.id, baseBudget) + '.' + extension;
  }

  function formatSubfolderFilename(base, task, extension) {
    const fallbackSegment = safeFilenameSegment(task.id, 'pixiv') || 'pixiv';
    const cleanSegment = (value) => {
      const segment = safeFilenameSegment(value, '');
      return !segment || segment === '.' || segment === '..' ? '' : segment;
    };
    const segments = String(base || '').split('/').map(cleanSegment).filter(Boolean);
    if (!segments.length) segments.push(fallbackSegment);
    const pathBudget = Math.max(1, FILENAME_MAX_BYTES - utf8ByteLength(extension) - 1);
    let path = segments.join('/');
    if (utf8ByteLength(path) > pathBudget) {
      path = truncateUtf8(path, pathBudget).replace(/\/+$/, '').trim();
      const trimmed = path.split('/').map(cleanSegment).filter(Boolean);
      if (!trimmed.length) trimmed.push(fallbackSegment);
      path = trimmed.join('/');
      while (utf8ByteLength(path) > pathBudget && path.includes('/')) {
        path = path.slice(0, path.lastIndexOf('/'));
      }
      if (!path) path = fallbackSegment;
    }
    return path + '.' + extension;
  }

  function formatFilename(task, ext) {
    const template = Number(task.pageCount) === 1 ? state.filenameTemplateSingle : state.filenameTemplateMulti;
    return formatFilenameWithTemplate(template, task, ext);
  }

  function templatePreviewTask(kind) {
    return {
      artist: 'Artist', title: 'Title', id: '12345678', artistId: '12345',
      createDate: '2024-01-02T03:04:05+09:00', bookmarkCount: 1234, aiType: 0,
      tags: ['tag1', 'tag2'], page: 1, pageCount: kind === 'single' ? 1 : 3, extension: 'jpg',
    };
  }

  function templatePreviewName(kind) {
    const single = kind === 'single';
    const template = single ? state.filenameTemplateSingle : state.filenameTemplateMulti;
    return formatFilenameWithTemplate(template, templatePreviewTask(kind), 'jpg');
  }

  function ugoiraExtension() {
    return state.ugoiraMode === 'gif' ? 'gif' : 'zip';
  }

  function extensionFromUrl(url) {
    const text = String(url || '').trim();
    if (!text) return '';
    try {
      const parsed = new URL(text, location.href);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return parsed.pathname.match(/\.([a-zA-Z0-9]+)$/)?.[1] || '';
    } catch {
      return '';
    }
  }

  function resolveDownloadTarget(item) {
    if (!item) return { url: '', variant: 'original' };
    const url = typeof item.url === 'string' ? item.url : '';
    if (item.type === 'novel' || String(item.id ?? '').startsWith('novel:')) return { url, variant: 'novel' };
    if (item.type === 'ugoira') return { url, variant: state.ugoiraMode === 'gif' ? 'ugoira-gif' : 'ugoira-zip' };
    const regularUrl = typeof item.regularUrl === 'string' ? item.regularUrl.trim() : '';
    if (state.downloadSize === 'regular' && regularUrl) return { url: regularUrl, variant: 'regular' };
    return { url, variant: 'original' };
  }

  function effectiveItemExtension(item, target) {
    if (!item) return 'jpg';
    if (item.type === 'novel') return 'txt';
    if (item.type === 'ugoira') return ugoiraExtension();
    const resolved = target || resolveDownloadTarget(item);
    return extensionFromUrl(resolved.url) || item.extension || 'jpg';
  }

  function ugoiraPreviewName() {
    const ext = ugoiraExtension();
    const task = { ...templatePreviewTask('single'), extension: ext };
    return formatFilenameWithTemplate(state.filenameTemplateSingle, task, ext);
  }

  function refreshQueuedFilenames() {
    // The template is evaluated at the moment the user triggers a save.
    // Keep pending review names as a live preview, but never rewrite a filename
    // that has already been triggered unless the user saves that item again.
    for (const item of state.reviewItems) {
      if (item.status !== 'pending') continue;
      item.extension = effectiveItemExtension(item);
      item.filename = formatFilename(item, item.extension);
    }
    scheduleReviewPersist();
    uiUpdatePendingFilenames();
  }

  function log(message, explicitLevel) {
    const originalMessage = typeof message === 'string' ? message : String(message);
    console.info(PREFIX, message);
    const entry = { message: String(message), level: explicitLevel || uiInferLogLevel(originalMessage) };
    ui.logHistory.unshift(entry);
    if (ui.logHistory.length > 80) ui.logHistory.length = 80;
    if (!state.log || !state.log.isConnected) return;
    const placeholder = state.log.querySelector('.log-empty');
    if (placeholder) placeholder.remove();
    const line = uiBuildLogEntry(entry);
    state.log.prepend(line);
    while (state.log.childElementCount > 80) state.log.lastChild.remove();
    uiUpdateLogCount();
  }

  const PICKER_TYPE_KEYS = { illustration: 'typeIllustration', manga: 'typeManga', ugoira: 'typeUgoira' };

  function artworkTypeFromIllustDetail(detail) {
    const artworkType = Number(detail?.illustType);
    return artworkType === 1 ? 'manga' : artworkType === 2 ? 'ugoira' : artworkType === 0 ? 'illustration' : null;
  }

  function cacheArtworkType(id, type) {
    if (!id) return;
    const key = String(id);
    if (PICKER_TYPE_KEYS[type]) state.pickerTypeCache.set(key, type);
    else if (!state.pickerTypeCache.has(key)) state.pickerTypeCache.set(key, null);
  }

  function artworkIdFromUrl(url) {
    try {
      return new URL(url, location.href).pathname.match(/\/artworks\/(\d+)/)?.[1] || null;
    } catch {
      return null;
    }
  }

  function novelReviewKey(id) {
    return 'novel:' + String(id ?? '').replace(/^novel:/, '');
  }

  function novelIdFromKey(key) {
    return String(key ?? '').replace(/^novel:/, '');
  }

  function novelPageUrl(id) {
    return 'https://www.pixiv.net/novel/show.php?id=' + encodeURIComponent(String(id ?? ''));
  }

  function novelIdFromUrl(url) {
    try {
      const parsed = new URL(url, location.href);
      if (/^\/novel\/show\.php\/?$/i.test(parsed.pathname)) {
        const id = parsed.searchParams.get('id') || '';
        return /^\d+$/.test(id) ? id : null;
      }
      const match = parsed.pathname.match(/^\/novel\/(\d+)\/?$/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  function isWorkDetailPage(url = location.href) {
    return Boolean(artworkIdFromUrl(url) || novelIdFromUrl(url));
  }

  function isNovelTask(task) {
    return Boolean(task) && (task.type === 'novel' || String(task.id ?? '').startsWith('novel:'));
  }

  function itemDisplayId(item) {
    return novelIdFromKey(item?.id ?? '');
  }

  function normalizeNovelCount(value) {
    const count = normalizeBookmarkCount(value);
    return count != null && count >= 0 ? count : null;
  }

  function reviewSeenKey(entry) {
    if (!entry) return '';
    const id = String(entry.id ?? '');
    if (entry.type === 'novel' || id.startsWith('novel:')) return id;
    return String(entry.url || '');
  }

  function artworkSeenInList(id) {
    const target = String(id ?? '');
    if (!target) return false;
    const matches = (entry) => entry
      && entry.type !== 'novel'
      && !String(entry.id ?? '').startsWith('novel:')
      && String(entry.id ?? '') === target
      && state.seen.has(reviewSeenKey(entry));
    return state.reviewItems.some(matches) || state.queue.some(matches);
  }

  function novelWordCount(item) {
    if (!item) return 0;
    const characters = normalizeNovelCount(item.characterCount);
    if (characters != null && characters > 0) return characters;
    const words = normalizeNovelCount(item.wordCount);
    if (words != null && words > 0) return words;
    return 0;
  }

  function decodeHtmlEntities(text) {
    const fromCode = (code) => {
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return '';
      try { return String.fromCodePoint(code); } catch { return ''; }
    };
    return String(text ?? '')
      .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => fromCode(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => fromCode(parseInt(dec, 10)))
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'")
      .replace(/&amp;/gi, '&');
  }

  function novelHtmlToText(html) {
    let text = String(html ?? '');
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<[^>]*>/g, '');
    text = decodeHtmlEntities(text);
    return text.replace(/\r\n?/g, '\n').trim();
  }

  function buildNovelTxt(detail, task) {
    const id = novelIdFromKey(task.id);
    const title = String(detail?.title || task.title || 'Pixiv');
    const author = String(detail?.userName ?? task.artist ?? '');
    const tags = Array.isArray(detail?.tags?.tags)
      ? detail.tags.tags.map((tag) => String(tag?.tag || '')).filter(Boolean)
      : (Array.isArray(task.tags) ? task.tags : []);
    const rawDate = detail?.createDate != null ? detail.createDate : task.createDate;
    const date = formatCreateDate(String(rawDate ?? '')) || String(rawDate ?? '').trim();
    const body = novelHtmlToText(typeof detail?.content === 'string' ? detail.content : '');
    return [
      `${t('novelTxtTitle')}: ${title}`,
      `${t('novelTxtAuthor')}: ${author}`,
      `${t('novelTxtId')}: ${id}`,
      `${t('novelTxtTags')}: ${tags.join(', ')}`,
      `${t('novelTxtDate')}: ${date}`,
      '',
      body,
    ].join('\n');
  }

  async function pixivJson(path, label, options = {}) {
    const attempts = Math.max(1, Number(options.attempts) || 3);
    const silent = Boolean(options.silent);
    const timeoutMs = Math.max(1000, Number(options.timeoutMs) || 20000);
    const timeoutSeconds = Math.round(timeoutMs / 1000);
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const controller = new AbortController();
      let timeoutId;
      try {
        if (!silent) log(t('logReading', { label, attempt, attempts }), 'info');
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
            if (!silent) log(t('logRequestTimeout', { label, seconds: timeoutSeconds }), 'warning');
            controller.abort();
            reject(new Error(t('errorRequestTimeoutBody', { seconds: timeoutSeconds })));
          }, timeoutMs);
        });
        return await Promise.race([requestPromise, timeoutPromise]);
      } catch (error) {
        lastError = error;
        if (!silent) log(t('logReadFailed', { label, reason: error?.message || String(error) }), 'error');
        if (attempt < attempts) await sleep(attempt * 1000);
      } finally {
        clearTimeout(timeoutId);
      }
    }
    throw lastError || new Error(t('errorReadFailed'));
  }
  function normalizeUgoiraFrames(rawFrames) {
    if (!Array.isArray(rawFrames)) return [];
    const frames = [];
    for (const frame of rawFrames) {
      const file = String(frame?.file || '');
      if (!file) continue;
      frames.push({ file, delay: Math.max(0, Number(frame?.delay) || 0) });
    }
    return frames;
  }

  async function getArtworkTasks(id) {
    const [detail, pages] = await Promise.all([
      pixivJson('/ajax/illust/' + encodeURIComponent(id), t('artworkDetails')),
      pixivJson('/ajax/illust/' + encodeURIComponent(id) + '/pages', t('artworkPages')),
    ]);
    if (!Array.isArray(pages) || !pages.length) throw new Error(t('noPages', { id }));
    const title = String(detail?.title || 'Pixiv');
    const artist = String(detail?.userName || '');
    const artistId = detail?.userId != null && detail.userId !== '' ? String(detail.userId) : '';
    const createDate = detail?.createDate != null ? String(detail.createDate) : '';
    const bookmarkCount = normalizeBookmarkCount(detail?.bookmarkCount);
    const aiType = normalizeAiType(detail?.aiType);
    const artworkWidth = Number(detail?.width) || 0;
    const artworkHeight = Number(detail?.height) || 0;
    const artworkType = Number(detail?.illustType);
    const type = artworkType === 1 ? 'manga' : artworkType === 2 ? 'ugoira' : artworkType === 0 ? 'illustration' : 'unknown';
    cacheArtworkType(id, type);
    let ugoiraZipUrl = '';
    let ugoiraFrameCount = 0;
    let ugoiraTotalMs = 0;
    if (type === 'ugoira') {
      try {
        const meta = await pixivJson('/ajax/illust/' + encodeURIComponent(id) + '/ugoira_meta', t('artworkUgoiraMeta'), { silent: true, attempts: 1 });
        const metaUrl = String(meta?.originalSrc || meta?.src || '');
        if (metaUrl) ugoiraZipUrl = metaUrl;
        const metaFrames = normalizeUgoiraFrames(meta?.frames);
        ugoiraFrameCount = metaFrames.length;
        ugoiraTotalMs = metaFrames.reduce((sum, frame) => sum + frame.delay, 0);
      } catch { /* fall back to the /pages original */ }
    }
    const tags = Array.isArray(detail?.tags?.tags) ? detail.tags.tags.map(tag => String(tag?.tag || tag?.romaji || '')).filter(Boolean) : [];
    return pages.map((page, index) => {
      const urls = page?.urls || {};
      const original = urls.original || urls.regular || urls.small;
      const thumbnail = urls.thumb || urls.small || urls.regular;
      if (!original || !thumbnail) throw new Error(t('noImage', { page: index + 1 }));
      const regularUrl = typeof urls.regular === 'string' && urls.regular.trim()
        ? urls.regular.trim()
        : (typeof urls.small === 'string' && urls.small.trim() ? urls.small.trim() : '');
      const ext = extensionFromUrl(original) || 'jpg';
      const isUgoira = type === 'ugoira';
      const task = {
        id,
        url: isUgoira && ugoiraZipUrl ? ugoiraZipUrl : original,
        regularUrl,
        thumbnailUrl: thumbnail,
        filename: '', extension: isUgoira ? ugoiraExtension() : ext,
        title, artist, page: index + 1, pageCount: pages.length, type, tags,
        artistId, createDate, bookmarkCount, aiType,
        contentRating: Number.isInteger(Number(detail?.xRestrict)) ? Number(detail.xRestrict) : null,
        width: Number(page?.width) || artworkWidth,
        height: Number(page?.height) || artworkHeight,
        originalSize: 0,
        frameCount: isUgoira ? ugoiraFrameCount : 0,
        totalMs: isUgoira ? ugoiraTotalMs : 0,
        alreadyBookmarked: Boolean(detail?.bookmarkData),
      };
      const taskExtension = effectiveItemExtension(task);
      task.extension = taskExtension;
      task.filename = formatFilename(task, taskExtension);
      return task;
    });
  }

  async function getNovelTasks(id) {
    const detail = await pixivJson('/ajax/novel/' + encodeURIComponent(id), t('novelDetails'));
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) throw new Error(t('errorNovelEmptyContent'));
    const key = novelReviewKey(id);
    const title = String(detail.title || 'Pixiv');
    const artist = String(detail.userName || '');
    const artistId = detail.userId != null && detail.userId !== '' ? String(detail.userId) : '';
    const createDate = detail.createDate != null ? String(detail.createDate) : '';
    const bookmarkCount = normalizeBookmarkCount(detail.bookmarkCount);
    const aiType = normalizeAiType(detail.aiType);
    const tags = Array.isArray(detail?.tags?.tags) ? detail.tags.tags.map(tag => String(tag?.tag || tag?.romaji || '')).filter(Boolean) : [];
    const coverUrl = typeof detail.coverUrl === 'string' ? detail.coverUrl : '';
    const characterCount = normalizeNovelCount(detail.characterCount);
    const wordCount = normalizeNovelCount(detail.wordCount);
    const task = {
      id: key,
      url: coverUrl || novelPageUrl(id),
      regularUrl: '',
      thumbnailUrl: coverUrl,
      filename: '', extension: 'txt',
      title, artist, page: 1, pageCount: 1, type: 'novel', tags,
      artistId, createDate, bookmarkCount, aiType,
      contentRating: Number.isInteger(Number(detail?.xRestrict)) ? Number(detail.xRestrict) : null,
      width: 0, height: 0, originalSize: 0,
      frameCount: 0, totalMs: 0,
      characterCount, wordCount,
      alreadyBookmarked: Boolean(detail?.bookmarkData),
    };
    task.filename = formatFilename(task, 'txt');
    return [task];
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
    return /Safari\//.test(ua) && !/(Chrome|Chromium|CriOS|Edg|OPR|OPiOS|OPT\/|Firefox|FxiOS)/.test(ua);
  }

  function formatFileSize(bytes) {
    const size = Number(bytes);
    if (!Number.isFinite(size) || size <= 0) return t('sizePending');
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
    if (filters.types.length < REVIEW_TYPE_VALUES.length && !filters.types.includes(item.type || 'unknown')) return false;
    if (filters.contentRatings.length < 3 && !filters.contentRatings.includes(item.contentRating)) return false;
    const dimensionKeys = ['minWidth', 'maxWidth', 'minHeight', 'maxHeight'];
    if (dimensionKeys.some((key) => filters[key] !== '' && filters[key] != null)) {
      if (item.type === 'novel') return false;
      for (const [filterKey, dimensionKey, minimum] of [['minWidth','width',true],['maxWidth','width',false],['minHeight','height',true],['maxHeight','height',false]]) {
        const raw = filters[filterKey];
        if (raw === '' || raw == null) continue;
        const limit = Number(raw), actual = Number(item[dimensionKey]) || 0;
        if (!(actual > 0) || (minimum ? actual < limit : actual > limit)) return false;
      }
    }
    if (filters.orientations.length < 3) {
      if (item.type === 'novel') return false;
      const width = Number(item.width) || 0, height = Number(item.height) || 0;
      if (!(width > 0 && height > 0)) return false;
      const orientation = width > height ? 'landscape' : height > width ? 'portrait' : 'square';
      if (!filters.orientations.includes(orientation)) return false;
    }
    for (const [filterKey, minimum] of [['minBookmarks', true], ['maxBookmarks', false]]) {
      const raw = filters[filterKey];
      if (raw === '' || raw == null) continue;
      const limit = Number(raw);
      if (!Number.isFinite(limit)) continue;
      const count = normalizeBookmarkCount(item.bookmarkCount) ?? 0;
      if (minimum ? count < limit : count > limit) return false;
    }
    if (filters.aiFilter === 'ai' && item.aiType !== 2) return false;
    if (filters.aiFilter === 'non-ai' && item.aiType === 2) return false;
    const startDate = isValidDateString(filters.startDate) ? filters.startDate : '';
    const endDate = isValidDateString(filters.endDate) ? filters.endDate : '';
    if (startDate || endDate) {
      const itemDate = formatCreateDate(item.createDate);
      if (!itemDate) return false;
      if (startDate && itemDate < startDate) return false;
      if (endDate && itemDate > endDate) return false;
    }
    return true;
  }

  let filteredReviewCache = null;

  function reviewListSignature() {
    const filters = state.reviewAdvancedFilters;
    let signature = [
      state.reviewFilter, state.reviewSort, filters.keywordMode, filters.keywords,
      filters.scopes.join(','), filters.types.join(','), filters.contentRatings.join(','),
      filters.minWidth, filters.maxWidth, filters.minHeight, filters.maxHeight, filters.orientations.join(','),
      filters.minBookmarks, filters.maxBookmarks, filters.aiFilter, filters.startDate, filters.endDate,
    ].join('\u0001');
    for (const item of state.reviewItems) {
      signature += '\u0002' + [
        item.status === 'saved' ? 1 : 0, item.title || '', item.artist || '', item.id || '',
        item.filename || '', item.type || '', item.contentRating ?? '', item.width || 0,
        item.height || 0, item.page || 0, item.pageCount || 0, item.addedAt || 0,
        Array.isArray(item.tags) ? item.tags.join(' ') : '',
        item.createDate || '', item.bookmarkCount ?? '', item.aiType ?? '',
      ].join('\u0001');
    }
    return signature;
  }

  function getFilteredReviewItems() {
    const signature = reviewListSignature();
    if (filteredReviewCache && filteredReviewCache.signature === signature) return filteredReviewCache.items;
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
    const result = indexed.map(entry => entry.item);
    filteredReviewCache = { signature, items: result };
    return result;
  }

  function changeVisibleSelection(mode) {
    const visible = getFilteredReviewItems().filter(item => item.status !== 'queued' && item.status !== 'downloading');
    if (mode === 'all') visible.forEach(item => { item.selected = true; });
    else if (mode === 'invert') visible.forEach(item => { item.selected = !item.selected; });
    else visible.forEach(item => { item.selected = false; });
    scheduleReviewPersist();
    uiRefreshFromState();
  }

  function resetSessionCountersIfIdle() {
    if (state.reviewItems.length || state.queue.length || state.active || state.activeTasks.size) return false;
    if (!state.done && !state.failed && !state.skipped) return false;
    state.done = 0;
    state.failed = 0;
    state.skipped = 0;
    return true;
  }

  function removeReviewItem(item, { deferRender = false, silent = false } = {}) {
    if (!item || item.status === 'queued' || item.status === 'downloading') return;
    const reviewIndex = state.reviewItems.indexOf(item);
    if (reviewIndex < 0) return;
    const wasSaved = item.status === 'saved';
    item.status = 'removed';
    item.selected = false;
    state.reviewItems.splice(reviewIndex, 1);
    blobCacheRemove(item);
    resetSessionCountersIfIdle();
    const seenKey = reviewSeenKey(item);
    if (seenKey && !state.reviewItems.some(other => reviewSeenKey(other) === seenKey) && !state.queue.some(task => reviewSeenKey(task) === seenKey)) state.seen.delete(seenKey);
    scheduleReviewPersist();
    if (!silent) log(t(wasSaved ? 'logRemovedSaved' : 'logRemovedPending', { name: item.filename }), 'info');
    if (!deferRender) uiRefreshFromState();
    notifyPickerReviewChanged();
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

  const FETCH_TIMEOUT_MS = 20000;

  function fetchWithAbortTimeout(timeoutMs, run) {
    const controller = new AbortController();
    let timer;
    const timeoutPromise = new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error(t('errorRequestTimeout', { seconds: Math.round(timeoutMs / 1000) })));
      }, timeoutMs);
    });
    return Promise.race([Promise.resolve().then(() => run(controller.signal)), timeoutPromise])
      .finally(() => clearTimeout(timer));
  }

  async function getPixivCsrfToken() {
    const direct = readTokenFromDocument(document) || window.pixiv?.context?.token || window.globalData?.token || '';
    if (direct) return direct;

    // Request Pixiv's homepage first: the current page may be an SPA route
    // whose server response omits the bootstrap payload.
    const candidates = [location.origin + '/', location.href];
    let lastStatus = '';
    for (const url of candidates) {
      try {
        const result = await fetchWithAbortTimeout(FETCH_TIMEOUT_MS, async (signal) => {
          const response = await fetch(url, {
            credentials: 'include',
            cache: 'no-store',
            headers: { Accept: 'text/html,application/xhtml+xml' },
            signal,
          });
          if (!response.ok) return { status: 'HTTP ' + response.status };
          const html = await response.text();
          const doc = new DOMParser().parseFromString(html, 'text/html');
          return { token: readTokenFromDocument(doc) };
        });
        if (result.status) {
          lastStatus = result.status;
          continue;
        }
        if (result.token) return result.token;
      } catch (error) {
        lastStatus = error?.message || String(error);
      }
    }
    throw new Error(lastStatus ? t('errorCsrfTokenStatus', { status: lastStatus }) : t('errorCsrfToken'));
  }

  function parseBookmarkTags(value) {
    const seen = new Set();
    const tags = [];
    for (const raw of String(value ?? '').split(/[\s,，、]+/)) {
      const tag = raw.trim();
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      tags.push(tag);
    }
    return tags;
  }

  async function sendBookmarkRequest(target, { restrict = state.bookmarkPrivate, tags = [] } = {}) {
    const novel = isNovelTask(target);
    const token = await getPixivCsrfToken();
    if (!token) throw new Error(t('errorCsrfEmpty'));
    const requestPath = novel ? '/ajax/novels/bookmarks/add' : '/ajax/illusts/bookmarks/add';
    const requestBody = novel
      ? { comment: '', novel_id: novelIdFromKey(target.id), restrict: restrict ? 1 : 0, tags }
      : { comment: '', illust_id: target.id, restrict: restrict ? 1 : 0, tags };
    const data = await fetchWithAbortTimeout(FETCH_TIMEOUT_MS, async (signal) => {
      likeHookSuppressDepth += 1;
      let responsePromise;
      try {
        responsePromise = fetch(requestPath, {
          method: 'POST', credentials: 'same-origin',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json; charset=utf-8', 'x-csrf-token': token },
          body: JSON.stringify(requestBody),
          signal,
        });
      } finally {
        likeHookSuppressDepth -= 1;
      }
      const response = await responsePromise;
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(t('errorBookmarkHttp', { status: response.status, detail: detail ? t('errorColonDetail', { detail: detail.slice(0, 180) }) : '' }));
      }
      return response.json();
    });
    if (data.error || data.body?.error) throw new Error(data.message || data.body?.message || t('errorBookmarkRejected'));
    return data;
  }

  async function bookmarkArtwork(task) {
    if (!state.autoBookmark || task.alreadyBookmarked || state.bookmarked.has(task.id)) return;
    if (state.bookmarkPromises.has(task.id)) return state.bookmarkPromises.get(task.id);
    const novel = isNovelTask(task);
    const promise = (async () => {
      await sendBookmarkRequest(task, { restrict: state.bookmarkPrivate, tags: [] });
      state.bookmarked.add(task.id);
      const privacy = state.bookmarkPrivate ? t('privacyPrivateShort') : t('privacyPublicShort');
      if (novel) log(t('logNovelBookmarked', { id: novelIdFromKey(task.id), privacy }), 'success');
      else log(t('logBookmarked', { id: task.id, privacy }), 'success');
    })();
    state.bookmarkPromises.set(task.id, promise);
    try { await promise; } finally { state.bookmarkPromises.delete(task.id); }
  }

  function scheduleBookmark(task) {
    if (!state.autoBookmark || task.alreadyBookmarked || state.bookmarked.has(task.id)) return;
    const item = task.reviewItem || (state.reviewItems.includes(task) ? task : null);
    bookmarkArtwork(task).then(() => {
      if (item) { item.bookmarkError = null; scheduleReviewPersist(); }
      if (ui.panel && (!item || item.status !== 'removed')) uiRenderReviewList();
    }).catch((error) => {
      const reason = error?.message || String(error);
      if (item) { item.bookmarkError = reason; scheduleReviewPersist(); }
      log(t('logBookmarkFailed', { id: task.id, reason }), 'error');
      if (ui.panel && (!item || item.status !== 'removed')) uiRenderReviewList();
    });
  }

  let likeHookSuppressDepth = 0;
  const likeAutoInFlight = new Set();

  function likeBookmarkPath(url) {
    if (typeof url !== 'string' || !url) return false;
    try {
      const pathname = new URL(url, location.href).pathname.replace(/\/+$/, '');
      return pathname === '/ajax/illusts/bookmarks/add';
    } catch { return false; }
  }

  function likeBookmarkRequestInfo(input, init) {
    const method = String(init?.method || (input && typeof input === 'object' && typeof input.method === 'string' ? input.method : 'GET')).toUpperCase();
    if (method !== 'POST') return null;
    const url = typeof input === 'string'
      ? input
      : (typeof URL !== 'undefined' && input instanceof URL ? input.href : (input && typeof input === 'object' && typeof input.url === 'string' ? input.url : ''));
    if (!likeBookmarkPath(url)) return null;
    return { input, init: init || null };
  }

  function extractIllustIdValue(raw) {
    if (raw == null) return null;
    if (typeof raw === 'number' || typeof raw === 'string') {
      const text = String(raw).trim();
      return /^\d+$/.test(text) ? text : null;
    }
    if (typeof raw === 'object') {
      for (const key of ['illust_id', 'illustId', 'illustID']) {
        if (raw[key] != null) return extractIllustIdValue(raw[key]);
      }
    }
    return null;
  }

  function extractIllustIdFromBody(body) {
    if (body == null) return null;
    if (typeof body === 'string') {
      try { return extractIllustIdValue(JSON.parse(body)); } catch { /* try form encoding */ }
      try {
        const params = new URLSearchParams(body);
        return extractIllustIdValue(params.get('illust_id') ?? params.get('illustId'));
      } catch { return null; }
    }
    if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
      return extractIllustIdValue(body.get('illust_id') ?? body.get('illustId'));
    }
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      return extractIllustIdValue(body.get('illust_id') ?? body.get('illustId'));
    }
    if (typeof body === 'object' && typeof body.get !== 'function' && typeof body.byteLength !== 'number' && typeof body.size !== 'number') {
      return extractIllustIdValue(body);
    }
    return null;
  }

  function resolveLikeIllustId(input, init) {
    try {
      const body = init?.body;
      if (body != null) {
        if (typeof body === 'string'
          || (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams)
          || (typeof FormData !== 'undefined' && body instanceof FormData)
          || (typeof body === 'object' && typeof body.get !== 'function' && typeof body.byteLength !== 'number' && typeof body.size !== 'number')) {
          return Promise.resolve(extractIllustIdFromBody(body));
        }
        if (typeof Blob !== 'undefined' && body instanceof Blob && typeof body.text === 'function') {
          return body.text().then((text) => extractIllustIdFromBody(text), () => null);
        }
        if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
          try {
            const view = body instanceof ArrayBuffer ? new Uint8Array(body) : new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
            return Promise.resolve(extractIllustIdFromBody(new TextDecoder().decode(view)));
          } catch { return Promise.resolve(null); }
        }
        return Promise.resolve(null);
      }
      if (input && typeof input === 'object' && typeof input.clone === 'function' && typeof input.text === 'function') {
        return input.clone().text().then((text) => extractIllustIdFromBody(text), () => null);
      }
    } catch { /* ignore */ }
    return Promise.resolve(null);
  }

  function likeResponseAccepted(response) {
    try {
      if (typeof response.clone !== 'function') return Promise.resolve(true);
      const clone = response.clone();
      if (typeof clone.json !== 'function') return Promise.resolve(true);
      return clone.json().then((data) => !(data && (data.error || data.body?.error)), () => true);
    } catch { return Promise.resolve(true); }
  }

  function handleUserBookmarkLike(rawId) {
    const id = String(rawId ?? '').trim();
    if (!/^\d+$/.test(id) || !state.autoDownloadOnLike || likeAutoInFlight.has(id)) return;
    likeAutoInFlight.add(id);
    state.bookmarked.add(id);
    (async () => {
      try {
        const existing = state.reviewItems.find(item => String(item.id) === id);
        if (existing) {
          log(u('likeAutoSkipped', { id }), 'info');
          return;
        }
        const added = await readAndEnqueue(id);
        const items = Array.isArray(added) ? added.filter(Boolean) : [];
        if (!items.length) return;
        for (const item of items) {
          item.alreadyBookmarked = true;
          item.bookmarkError = null;
        }
        scheduleReviewPersist();
        state.bookmarked.add(id);
        log(u('likeAutoAdded', { id }), 'success');
        await manualSavePending(items);
      } catch (error) {
        log(u('likeAutoFailed', { id, reason: error?.message || String(error) }), 'error');
      } finally {
        likeAutoInFlight.delete(id);
      }
    })();
  }

  function installLikeBookmarkHook() {
    const hookTargets = [];
    try { if (typeof window !== 'undefined') hookTargets.push(window); } catch { /* ignore */ }
    try { if (typeof unsafeWindow !== 'undefined' && unsafeWindow && !hookTargets.includes(unsafeWindow)) hookTargets.push(unsafeWindow); } catch { /* ignore */ }
    for (const target of hookTargets) {
      try {
        const currentFetch = target.fetch;
        if (typeof currentFetch === 'function' && !currentFetch.__pudLikeFetchHook) {
          const originalFetch = currentFetch;
          const wrappedFetch = function (...args) {
            const result = originalFetch.apply(this, args);
            try {
              if (likeHookSuppressDepth === 0 && state.autoDownloadOnLike) {
                const request = likeBookmarkRequestInfo(args[0], args[1]);
                if (request) {
                  Promise.resolve(result).then((response) => {
                    if (!response || !response.ok) return null;
                    return likeResponseAccepted(response).then((accepted) => {
                      if (!accepted) return null;
                      return resolveLikeIllustId(request.input, request.init).then((id) => {
                        if (id) handleUserBookmarkLike(id);
                      });
                    });
                  }).catch(() => {});
                }
              }
            } catch { /* never break page fetch */ }
            return result;
          };
          wrappedFetch.__pudLikeFetchHook = true;
          target.fetch = wrappedFetch;
        }
      } catch { /* ignore */ }
      try {
        const proto = target.XMLHttpRequest && target.XMLHttpRequest.prototype;
        if (proto && typeof proto.open === 'function' && typeof proto.send === 'function' && !proto.open.__pudLikeXhrHook) {
          const rawOpen = proto.open;
          const rawSend = proto.send;
          const openWrapper = function (method, url, ...rest) {
            try {
              this.__pudLikeRequest = { method: String(method || 'GET').toUpperCase(), url: String(url ?? '') };
            } catch { /* ignore */ }
            return rawOpen.call(this, method, url, ...rest);
          };
          openWrapper.__pudLikeXhrHook = true;
          proto.open = openWrapper;
          proto.send = function (body) {
            try {
              const info = this.__pudLikeRequest;
              if (info && info.method === 'POST' && info.url && likeBookmarkPath(info.url) && likeHookSuppressDepth === 0 && state.autoDownloadOnLike) {
                const xhr = this;
                const payload = body;
                xhr.addEventListener('load', () => {
                  try {
                    if (xhr.status < 200 || xhr.status >= 300) return;
                    let accepted = true;
                    if (xhr.responseType === '' || xhr.responseType === 'text') {
                      try {
                        const data = JSON.parse(xhr.responseText);
                        if (data && (data.error || data.body?.error)) accepted = false;
                      } catch { /* non-JSON success body */ }
                    }
                    if (!accepted) return;
                    resolveLikeIllustId(null, { body: payload }).then((id) => {
                      if (id) handleUserBookmarkLike(id);
                    });
                  } catch { /* ignore */ }
                });
              }
            } catch { /* ignore */ }
            return rawSend.call(this, body);
          };
        }
      } catch { /* ignore */ }
    }
  }

  function triggerNativeSave(item, { deferRender = false } = {}) {
    if (!item?.blob) return false;
    blobCacheTouch(item);
    let objectUrl;
    try {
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
      item.lastError = null;
      recordArtworkSaved(item);
      scheduleReviewPersist();
      log(t(wasSaved ? 'logSaveTriggeredAgain' : 'logSaveTriggered', { name: item.filename }), 'success');
      setTimeout(() => URL.revokeObjectURL(objectUrl), 120000);
      if (!deferRender) uiRefreshFromState();
      return true;
    } catch (error) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      item.lastError = t('errorNativeSaveFailed', { reason: error?.message || String(error) });
      scheduleReviewPersist();
      log(t('logSaveTriggerFailed', { reason: error?.message || String(error) }), 'error');
      return false;
    }
  }

  async function manualSavePending(items, options = {}) {
    const skippedBefore = Math.max(0, Math.floor(Number(options?.skippedBefore)) || 0);
    const selected = Array.isArray(items)
      ? items.filter(entry => entry && !entry.tempPreview && (entry.status === 'pending' || entry.status === 'saved'))
      : state.reviewItems.filter(entry => !entry.tempPreview && entry.selected && (entry.status === 'pending' || entry.status === 'saved'));
    if (!selected.length) return log(t('logSaveNoneSelected'), 'warning');
    state.done = 0;
    state.failed = 0;
    state.skipped = skippedBefore;
    let started = 0;
    const cached = [];
    for (const item of selected) {
      item.interrupted = false;
      const target = resolveDownloadTarget(item);
      const extension = effectiveItemExtension(item, target);
      item.extension = extension;
      item.filename = formatFilename(item, extension);
      item.lastError = null;
      const ugoiraGif = item.type === 'ugoira' && state.ugoiraMode === 'gif';
      const cacheMatchesMode = Boolean(item.blob) && (
        item.type === 'ugoira'
          ? (ugoiraGif ? item.blob.type === 'image/gif' : item.blob.type !== 'image/gif')
          : item.type === 'novel'
            ? true
            : (item.blobUrl ? item.blobUrl === target.url : target.variant === 'original')
      );
      if (cacheMatchesMode) {
        item.bookmarkError = null;
        if (triggerNativeSave(item, { deferRender: true })) cached.push(item);
        continue;
      }
      item.status = 'queued';
      item.progressLoaded = 0; item.progressTotal = 0; item.progressLabel = null;
      item.selected = false;
      state.queue.push({ ...item, reviewItem: item, downloadUrl: target.url, downloadVariant: target.variant });
      started += 1;
    }
    scheduleReviewPersist();
    let pumped = false;
    if (started) {
      const novelOnly = selected.every((item) => item.type === 'novel');
      const startedMessage = state.paused
        ? t('logSaveQueuedPaused', { count: started })
        : t(novelOnly ? 'logNovelSaveStarted' : 'logSaveStarted', { count: started });
      log(startedMessage, 'info');
      pumped = pump();
    }
    for (const item of cached) {
      item.bookmarkError = null;
      scheduleBookmark(item);
    }
    if (!pumped) uiRefreshFromState();
    if (!started && !cached.length) log(t('logSaveNothingToStart'), 'info');
  }

  function saveBlob(blob, filename, task) {
    const item = task.reviewItem;
    if (item) blobCacheSet(item, blob, task.downloadUrl || resolveDownloadTarget(item).url || item.url || '');
    if (isSafariBrowser()) {
      return new Promise((resolve) => {
        if (!item) {
          resolve(false);
          return;
        }
        item.status = 'downloading';
        scheduleReviewPersist();
        resolve(triggerNativeSave(item, { deferRender: true }));
      });
    }
    return new Promise((resolve, reject) => {
      if (typeof GM_download !== 'function') {
        reject(new Error(t('noGM')));
        return;
      }
      // Tampermonkey supports Blob downloads in GM_download since v5.4.6226.
      log(t('logGmPreparing', { name: filename }), 'info');
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        log(t('logGmTimeout'), 'warning');
        reject(new Error(t('errorGmTimeout')));
      }, 60000);
      const finish = (callback, value, message, level) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        log(message, level);
        callback(value);
      };
      try {
      const info = typeof GM_info !== 'undefined' ? GM_info : null;
      log(t('logDiagTm', { mode: info?.downloadMode || t('unknownValue'), version: info?.version || t('unknownValue') }), 'info');
      const downloadResult = GM_download({
        url: blob,
        name: filename,
        saveAs: false,
        onload: () => finish(resolve, true, t('logGmOnload'), 'success'),
        onerror: (error) => {
          const reason = error?.error || 'unknown';
          const details = error?.details ? ': ' + error.details : '';
          finish(reject, new Error(reason + details), t('logGmOnerror', { reason, details }), 'error');
        },
        ontimeout: () => finish(reject, new Error('Download timed out'), t('logGmOntimeout'), 'warning'),
      });
      log(t('logDiagGmReturn', { type: typeof downloadResult }), 'info');
      } catch (error) {
        finish(reject, error, t('logGmThrew', { reason: error?.message || String(error) }), 'error');
      }
    });
  }

  function fetchTaskBlob(task, url) {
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
        task.abort = null;
        callback(value);
      };
      const abortRequest = (reason, message = t('logDownloadAborted', { reason, name: task.filename })) => {
        if (settled) return false;
        log(message, 'warning');
        try { requestHandle?.abort?.(); } catch (error) {
          log(t('logDownloadAbortError', { reason: error?.message || String(error) }), 'error');
        }
        finish(reject, new Error(reason));
        return true;
      };
      task.abort = () => {
        if (settled) return false;
        task.cancelled = true;
        return abortRequest(t('errorTaskCancelled'), t('logTaskCancelled', { name: task.filename }));
      };
      const armStallTimer = () => {
        clearTimeout(stallTimer);
        stallTimer = setTimeout(() => abortRequest(t('errorDownloadStall')), 90000);
      };
      armStallTimer();
      hardTimer = setTimeout(() => abortRequest(t('errorDownloadHardTimeout')), 300000);
      log(t('logDownloadStart', { name: task.filename, active: state.active, max: state.maxConcurrent }), 'info');
      try {
        requestHandle = gmXhr({
          method: 'GET',
          url,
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
              const label = item.progressTotal > 0
                ? u('statusDownloading', { p: Math.round(pct) })
                : u('statusDownloadingUnknown', { kb: (item.progressLoaded / 1024).toFixed(0) });
              if (item.progressFillElement) {
                item.progressFillElement.style.width = pct + '%';
                const bar = item.progressFillElement.parentElement;
                if (bar) {
                  bar.setAttribute('aria-valuenow', String(Math.round(pct)));
                  bar.setAttribute('aria-valuetext', label);
                }
              }
              if (item.progressStatusElement) {
                item.progressStatusElement.setAttribute('aria-label', label);
                item.progressStatusElement.title = label;
              }
            }
          },
          onload: async (response) => {
            if (settled) return;
            clearRequestTimers(); // The transfer is complete; do not time out the subsequent browser-save step.
            log(t('logDownloadResponse', { status: response.status }), 'info');
            if (response.status < 200 || response.status >= 300) {
              finish(reject, new Error(t('errorImageServerHttp', { status: response.status, statusText: response.statusText ? ' ' + response.statusText : '' })));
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
              if (item.progressFillElement) {
                item.progressFillElement.style.width = '100%';
                const bar = item.progressFillElement.parentElement;
                if (bar) {
                  bar.setAttribute('aria-valuenow', '100');
                  bar.setAttribute('aria-valuetext', u('statusFetched'));
                }
              }
              if (item.progressStatusElement) {
                item.progressStatusElement.setAttribute('aria-label', u('statusFetched'));
                item.progressStatusElement.title = u('statusFetched');
              }
              if (!(item.width > 0 && item.height > 0)) {
                const dimensions = await readImageDimensions(blob);
                if (dimensions) { item.width = dimensions.width; item.height = dimensions.height; }
              }
              if (settled) return;
              scheduleReviewPersist();
              uiRenderReviewList();
            }
            if (settled) return;
            log(t('logDownloadBlob', { kb: (blob.size / 1024).toFixed(1) }), 'info');
            finish(resolve, blob);
          },
          onerror: (response) => {
            log(t('logDownloadOnerror', { status: response?.status || t('unknownValue') }), 'error');
            finish(reject, new Error(t('errorImageRequestFailed', { detail: response?.status ? t('errorHttpStatusParen', { status: response.status }) : '' })));
          },
          ontimeout: () => {
            log(t('logDownloadTmTimeout'), 'warning');
            finish(reject, new Error(t('errorImageTmTimeout')));
          },
        });
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  async function downloadOriginal(task) {
    const target = task.downloadUrl
      ? { url: task.downloadUrl, variant: task.downloadVariant || 'original' }
      : resolveDownloadTarget(task);
    const url = target.url || task.url;
    task.downloadUrl = url;
    task.downloadVariant = target.variant;
    const blob = await fetchTaskBlob(task, url);
    const saved = await saveBlob(blob, task.filename, task);
    return saved !== false;
  }

  function fetchNovelForTask(task, id) {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      let settled = false;
      let timer = null;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        task.abort = null;
        callback(value);
      };
      task.abort = () => {
        if (settled) return false;
        task.cancelled = true;
        log(t('logTaskCancelled', { name: task.filename }), 'warning');
        try { controller.abort(); } catch { /* ignore */ }
        finish(reject, new Error(t('errorTaskCancelled')));
        return true;
      };
      const timeoutSeconds = Math.round(FETCH_TIMEOUT_MS / 1000);
      timer = setTimeout(() => {
        try { controller.abort(); } catch { /* ignore */ }
        finish(reject, new Error(t('errorRequestTimeoutBody', { seconds: timeoutSeconds })));
      }, FETCH_TIMEOUT_MS);
      log(t('logNovelFetchStart', { name: task.filename, active: state.active, max: state.maxConcurrent }), 'info');
      fetch('/ajax/novel/' + encodeURIComponent(id), {
        credentials: 'include',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }).then(async (response) => {
        if (response.status === 401 || response.status === 403) throw new Error(t('errorNovelLoginRequired', { status: response.status }));
        if (!response.ok) throw new Error(t('apiError', { status: response.status }));
        let data;
        try { data = await response.json(); } catch { throw new Error(t('apiBodyError')); }
        if (data && data.error) throw new Error(data.message || t('apiBodyError'));
        const body = data ? data.body : null;
        if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error(t('errorNovelEmptyContent'));
        finish(resolve, body);
      }).catch((error) => {
        if (task.cancelled) {
          finish(reject, new Error(t('errorTaskCancelled')));
          return;
        }
        finish(reject, error);
      });
    });
  }

  async function downloadNovel(task) {
    const id = novelIdFromKey(task.id);
    const detail = await fetchNovelForTask(task, id);
    const text = novelHtmlToText(typeof detail.content === 'string' ? detail.content : '');
    if (!text) throw new Error(t('errorNovelEmptyContent'));
    const blob = new Blob([buildNovelTxt(detail, task)], { type: 'text/plain;charset=utf-8' });
    if (task.reviewItem) task.reviewItem.originalSize = blob.size;
    log(t('logNovelFetched', { kb: (blob.size / 1024).toFixed(1) }), 'info');
    const saved = await saveBlob(blob, task.filename, task);
    return saved !== false;
  }

  function download(task) {
    if (task.type === 'novel') return downloadNovel(task);
    if (task.type === 'ugoira' && state.ugoiraMode === 'gif') return downloadUgoiraGif(task);
    return downloadOriginal(task);
  }

  function gifColorTableSize(colorCount) {
    let size = 2;
    while (size < colorCount && size < 256) size <<= 1;
    return size;
  }

  function buildGifHeader(width, height) {
    const header = new Uint8Array(13);
    header.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61], 0);
    header[6] = width & 0xff;
    header[7] = (width >> 8) & 0xff;
    header[8] = height & 0xff;
    header[9] = (height >> 8) & 0xff;
    header[10] = 0x00;
    header[11] = 0x00;
    header[12] = 0x00;
    return header;
  }

  function buildGifNetscapeLoop() {
    return new Uint8Array([
      0x21, 0xFF, 0x0B,
      0x4E, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2E, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00,
    ]);
  }

  function buildGifPalette(rgba, maxColors) {
    const limit = Math.max(1, Math.min(256, Number(maxColors) || 256));
    const counts = new Uint32Array(32768);
    const sumR = new Float64Array(32768);
    const sumG = new Float64Array(32768);
    const sumB = new Float64Array(32768);
    const used = [];
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      if (counts[key] === 0) used.push(key);
      counts[key] += 1;
      sumR[key] += r; sumG[key] += g; sumB[key] += b;
    }
    if (!used.length) return [{ r: 0, g: 0, b: 0 }];
    const colors = used.map((key) => {
      const n = counts[key];
      return { r: sumR[key] / n, g: sumG[key] / n, b: sumB[key] / n, n };
    });
    if (colors.length <= limit) {
      return colors.map((color) => ({ r: Math.round(color.r), g: Math.round(color.g), b: Math.round(color.b) }));
    }
    let boxes = [colors];
    while (boxes.length < limit) {
      let bestIndex = -1;
      let bestScore = 0;
      let bestChannel = 'r';
      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        if (box.length < 2) continue;
        let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
        for (const color of box) {
          if (color.r < rMin) rMin = color.r;
          if (color.r > rMax) rMax = color.r;
          if (color.g < gMin) gMin = color.g;
          if (color.g > gMax) gMax = color.g;
          if (color.b < bMin) bMin = color.b;
          if (color.b > bMax) bMax = color.b;
        }
        const rRange = rMax - rMin, gRange = gMax - gMin, bRange = bMax - bMin;
        const score = Math.max(rRange, gRange, bRange);
        if (score > bestScore) {
          bestScore = score;
          bestIndex = i;
          bestChannel = rRange >= gRange && rRange >= bRange ? 'r' : (gRange >= bRange ? 'g' : 'b');
        }
      }
      if (bestIndex < 0 || bestScore <= 0) break;
      const box = boxes[bestIndex];
      box.sort((a, b) => a[bestChannel] - b[bestChannel]);
      let total = 0;
      for (const color of box) total += color.n;
      let accumulated = 0;
      let split = 1;
      for (let i = 0; i < box.length - 1; i += 1) {
        accumulated += box[i].n;
        split = i + 1;
        if (accumulated >= total / 2) break;
      }
      boxes.splice(bestIndex, 1, box.slice(0, split), box.slice(split));
    }
    return boxes.map((box) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (const color of box) { r += color.r * color.n; g += color.g * color.n; b += color.b * color.n; n += color.n; }
      return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
    });
  }

  function mapFrameToPalette(rgba, palette) {
    const cache = new Int16Array(32768);
    cache.fill(-1);
    const pixels = new Uint8Array(rgba.length / 4);
    const paletteLength = palette.length;
    for (let i = 0, p = 0; i < rgba.length; i += 4, p += 1) {
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let index = cache[key];
      if (index < 0) {
        let bestDistance = Infinity;
        index = 0;
        for (let j = 0; j < paletteLength; j += 1) {
          const color = palette[j];
          const dr = r - color.r, dg = g - color.g, db = b - color.b;
          const distance = dr * dr + dg * dg + db * db;
          if (distance < bestDistance) {
            bestDistance = distance;
            index = j;
            if (distance === 0) break;
          }
        }
        cache[key] = index;
      }
      pixels[p] = index;
    }
    return pixels;
  }

  function lzwEncodeIndices(pixels, minCodeSize) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    let dictionary = new Map();
    const bytes = [];
    let bitBuffer = 0;
    let bitCount = 0;
    const writeCode = (code) => {
      bitBuffer |= code << bitCount;
      bitCount += codeSize;
      while (bitCount >= 8) {
        bytes.push(bitBuffer & 0xff);
        bitBuffer >>= 8;
        bitCount -= 8;
      }
    };
    writeCode(clearCode);
    if (pixels.length) {
      let current = pixels[0];
      for (let i = 1; i < pixels.length; i += 1) {
        const pixel = pixels[i];
        const key = (current << 8) | pixel;
        const existing = dictionary.get(key);
        if (existing !== undefined) {
          current = existing;
          continue;
        }
        writeCode(current);
        if (nextCode === 4096) {
          writeCode(clearCode);
          dictionary = new Map();
          nextCode = eoiCode + 1;
          codeSize = minCodeSize + 1;
        } else {
          if (nextCode >= (1 << codeSize)) codeSize += 1;
          dictionary.set(key, nextCode);
          nextCode += 1;
        }
        current = pixel;
      }
      writeCode(current);
    }
    writeCode(eoiCode);
    if (bitCount > 0) bytes.push(bitBuffer & 0xff);
    return Uint8Array.from(bytes);
  }

  function writeGifFrameChunks(chunks, frame) {
    const tableSize = gifColorTableSize(frame.palette.length);
    const bits = Math.round(Math.log2(tableSize));
    const minCodeSize = Math.max(2, bits);
    const delayCs = Math.max(0, Math.min(65535, Math.round((Number(frame.delay) || 0) / 10)));
    chunks.push(new Uint8Array([
      0x21, 0xF9, 0x04, 0x04,
      delayCs & 0xff, (delayCs >> 8) & 0xff,
      0x00, 0x00,
    ]));
    const descriptor = new Uint8Array(10);
    descriptor[0] = 0x2C;
    descriptor[5] = frame.width & 0xff;
    descriptor[6] = (frame.width >> 8) & 0xff;
    descriptor[7] = frame.height & 0xff;
    descriptor[8] = (frame.height >> 8) & 0xff;
    descriptor[9] = 0x80 | (bits - 1);
    chunks.push(descriptor);
    const table = new Uint8Array(tableSize * 3);
    for (let i = 0; i < tableSize; i += 1) {
      const color = frame.palette[i] || frame.palette[0] || { r: 0, g: 0, b: 0 };
      table[i * 3] = color.r;
      table[i * 3 + 1] = color.g;
      table[i * 3 + 2] = color.b;
    }
    chunks.push(table);
    chunks.push(new Uint8Array([minCodeSize]));
    const encoded = lzwEncodeIndices(frame.indices, minCodeSize);
    for (let offset = 0; offset < encoded.length; offset += 255) {
      const size = Math.min(255, encoded.length - offset);
      const block = new Uint8Array(size + 1);
      block[0] = size;
      block.set(encoded.subarray(offset, offset + size), 1);
      chunks.push(block);
    }
    chunks.push(new Uint8Array([0x00]));
  }

  function readZipDirectory(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    if (bytes.length < 22) throw new Error(t('errorUgoiraBadZip', { detail: 'too small' }));
    const minPos = Math.max(0, bytes.length - 22 - 65535);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= minPos; i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error(t('errorUgoiraBadZip', { detail: 'EOCD' }));
    const totalEntries = view.getUint16(eocd + 10, true);
    const cdSize = view.getUint32(eocd + 12, true);
    const cdOffset = view.getUint32(eocd + 16, true);
    if (cdOffset + cdSize > bytes.length) throw new Error(t('errorUgoiraBadZip', { detail: 'central directory' }));
    const decoder = new TextDecoder('utf-8');
    const entries = new Map();
    let pos = cdOffset;
    for (let i = 0; i < totalEntries; i += 1) {
      if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) {
        throw new Error(t('errorUgoiraBadZip', { detail: 'entry ' + (i + 1) }));
      }
      const method = view.getUint16(pos + 10, true);
      const compressedSize = view.getUint32(pos + 20, true);
      const uncompressedSize = view.getUint32(pos + 24, true);
      const nameLength = view.getUint16(pos + 28, true);
      const extraLength = view.getUint16(pos + 30, true);
      const commentLength = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);
      if (pos + 46 + nameLength > bytes.length) throw new Error(t('errorUgoiraBadZip', { detail: 'name' }));
      const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLength));
      entries.set(name, { name, method, compressedSize, uncompressedSize, localOffset });
      pos += 46 + nameLength + extraLength + commentLength;
    }
    return entries;
  }

  function resolveUgoiraZipEntry(entries, file) {
    const name = String(file || '');
    if (!name) return null;
    if (entries.has(name)) return entries.get(name);
    const base = name.split('/').pop();
    for (const entry of entries.values()) {
      if (entry.name.split('/').pop() === base) return entry;
    }
    return null;
  }

  async function extractZipEntryData(buffer, entry) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const offset = entry.localOffset;
    if (offset + 30 > bytes.length || view.getUint32(offset, true) !== 0x04034b50) {
      throw new Error(t('errorUgoiraBadZip', { detail: entry.name }));
    }
    const nameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const start = offset + 30 + nameLength + extraLength;
    const end = start + entry.compressedSize;
    if (end > bytes.length) throw new Error(t('errorUgoiraBadZip', { detail: entry.name }));
    const raw = bytes.subarray(start, end);
    if (entry.method === 0) return raw;
    if (entry.method === 8) {
      if (typeof DecompressionStream !== 'function') throw new Error(t('errorUgoiraDeflateUnavailable'));
      let stream;
      try {
        stream = new DecompressionStream('deflate-raw');
      } catch (error) {
        throw new Error(t('errorUgoiraDeflateUnavailable'));
      }
      try {
        const decompressed = await new Response(new Blob([raw]).stream().pipeThrough(stream)).arrayBuffer();
        return new Uint8Array(decompressed);
      } catch (error) {
        throw new Error(t('errorUgoiraBadZip', { detail: entry.name }));
      }
    }
    throw new Error(t('errorUgoiraUnsupportedMethod', { method: entry.method }));
  }

  async function decodeUgoiraFrameToRgba(bytes, fileName, maxSize) {
    if (typeof createImageBitmap !== 'function') throw new Error(t('errorUgoiraDecodeFailed', { detail: 'createImageBitmap unavailable' }));
    const lower = String(fileName || '').toLowerCase();
    const mime = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : lower.endsWith('.gif') ? 'image/gif' : 'image/jpeg';
    let bitmap;
    try {
      bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
    } catch (error) {
      throw new Error(t('errorUgoiraDecodeFailed', { detail: error?.message || String(error) }));
    }
    try {
      let width = bitmap.width;
      let height = bitmap.height;
      if (!(width > 0 && height > 0)) throw new Error('invalid dimensions');
      const limit = Math.max(0, Number(maxSize) || 0);
      if (limit > 0 && (width > limit || height > limit)) {
        const scale = Math.min(limit / width, limit / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      let canvas;
      if (typeof OffscreenCanvas === 'function') {
        canvas = new OffscreenCanvas(width, height);
      } else {
        canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
      }
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('canvas unavailable');
      context.drawImage(bitmap, 0, 0, width, height);
      const imageData = context.getImageData(0, 0, width, height);
      return { rgba: imageData.data, width, height };
    } catch (error) {
      throw new Error(t('errorUgoiraDecodeFailed', { detail: error?.message || String(error) }));
    } finally {
      bitmap.close?.();
    }
  }

  async function convertUgoiraZipToGif(zipBlob, frames, options = {}) {
    const maxSize = Math.max(0, Number(options.maxSize) || 0);
    const checkCancelled = typeof options.checkCancelled === 'function' ? options.checkCancelled : () => {};
    const onFrame = typeof options.onFrame === 'function' ? options.onFrame : () => {};
    let buffer;
    try {
      buffer = await zipBlob.arrayBuffer();
    } catch (error) {
      throw new Error(t('errorUgoiraBadZip', { detail: error?.message || String(error) }));
    }
    const entries = readZipDirectory(buffer);
    const frameEntries = frames.map((frame) => {
      const entry = resolveUgoiraZipEntry(entries, frame.file);
      if (!entry) throw new Error(t('errorUgoiraBadZip', { detail: frame.file }));
      return entry;
    });
    const chunks = [];
    let screenWritten = false;
    for (let index = 0; index < frameEntries.length; index += 1) {
      checkCancelled();
      const entry = frameEntries[index];
      const raw = await extractZipEntryData(buffer, entry);
      checkCancelled();
      const decoded = await decodeUgoiraFrameToRgba(raw, entry.name, maxSize);
      checkCancelled();
      let palette;
      let indices;
      try {
        palette = buildGifPalette(decoded.rgba, UGOIRA_GIF_MAX_COLORS);
        indices = mapFrameToPalette(decoded.rgba, palette);
      } catch (error) {
        throw new Error(t('errorUgoiraEncodeFailed', { detail: error?.message || String(error) }));
      }
      if (!screenWritten) {
        chunks.push(buildGifHeader(decoded.width, decoded.height), buildGifNetscapeLoop());
        screenWritten = true;
      }
      try {
        writeGifFrameChunks(chunks, { indices, palette, width: decoded.width, height: decoded.height, delay: frames[index].delay });
      } catch (error) {
        throw new Error(t('errorUgoiraEncodeFailed', { detail: error?.message || String(error) }));
      }
      onFrame(index + 1, frameEntries.length);
      await sleep(0);
    }
    checkCancelled();
    chunks.push(new Uint8Array([0x3B]));
    return new Blob(chunks, { type: 'image/gif' });
  }

  async function downloadUgoiraGif(task) {
    const item = task.reviewItem;
    let meta;
    try {
      meta = await pixivJson('/ajax/illust/' + encodeURIComponent(task.id) + '/ugoira_meta', t('artworkUgoiraMeta'), { attempts: 2, silent: true });
    } catch (error) {
      throw new Error(t('errorUgoiraMetaFailed', { reason: error?.message || String(error) }));
    }
    const frames = normalizeUgoiraFrames(meta?.frames);
    if (!frames.length) throw new Error(t('errorUgoiraMetaMissing'));
    const zipUrl = String(meta?.originalSrc || meta?.src || '') || task.url;
    const totalMs = frames.reduce((sum, frame) => sum + frame.delay, 0);
    if (item) { item.frameCount = frames.length; item.totalMs = totalMs; }
    log(t('logUgoiraGifStart', { id: task.id, frames: frames.length }), 'info');
    const zipBlob = await fetchTaskBlob(task, zipUrl);
    if (task.cancelled) throw new Error(t('errorTaskCancelled'));
    let abortError = null;
    const conversionAbort = () => {
      if (task.cancelled) return false;
      task.cancelled = true;
      abortError = new Error(t('errorTaskCancelled'));
      log(t('logTaskCancelled', { name: task.filename }), 'warning');
      return true;
    };
    task.abort = conversionAbort;
    const checkCancelled = () => {
      if (!task.cancelled) return;
      throw abortError || new Error(t('errorTaskCancelled'));
    };
    try {
      const gifName = formatFilename(task, 'gif');
      task.filename = gifName;
      task.extension = 'gif';
      if (item) {
        item.filename = gifName;
        item.extension = 'gif';
        item.progressLabel = u('statusConvertingGif', { current: 0, total: frames.length });
        item.progressLoaded = 0;
        item.progressTotal = frames.length;
        scheduleReviewPersist();
        uiRenderReviewList();
      }
      const gifBlob = await convertUgoiraZipToGif(zipBlob, frames, {
        maxSize: state.ugoiraGifMaxSize,
        checkCancelled,
        onFrame: (current, total) => {
          if (!item) return;
          const label = u('statusConvertingGif', { current, total });
          item.progressLabel = label;
          item.progressLoaded = current;
          item.progressTotal = total;
          const pct = total > 0 ? Math.round(current / total * 100) : 0;
          if (item.progressFillElement) {
            item.progressFillElement.style.width = pct + '%';
            const bar = item.progressFillElement.parentElement;
            if (bar) {
              bar.setAttribute('aria-valuenow', String(pct));
              bar.setAttribute('aria-valuetext', label);
            }
          }
          if (item.progressStatusElement) {
            item.progressStatusElement.setAttribute('aria-label', label);
            item.progressStatusElement.title = label;
          }
        },
      });
      checkCancelled();
      log(t('logUgoiraGifDone', { name: gifName, frames: frames.length, kb: (gifBlob.size / 1024).toFixed(1) }), 'info');
      if (item) { item.progressLabel = null; item.originalSize = gifBlob.size; scheduleReviewPersist(); }
      const saved = await saveBlob(gifBlob, gifName, task);
      return saved !== false;
    } finally {
      if (task.abort === conversionAbort) task.abort = null;
    }
  }

  async function runTask(task) {
    try {
      if (task.reviewItem) {
        task.reviewItem.status = 'downloading';
        task.reviewItem.progressLoaded = 0; task.reviewItem.progressTotal = 0; task.reviewItem.progressLabel = null; task.reviewItem.lastError = null;
        scheduleReviewPersist();
      }
      const saved = await download(task);
      if (saved) {
        state.done += 1;
        if (task.reviewItem) {
          task.reviewItem.status = 'saved';
          task.reviewItem.selected = false;
          task.reviewItem.lastError = null;
          task.reviewItem.progressLabel = null;
          recordArtworkSaved(task.reviewItem);
          scheduleReviewPersist();
        }
        log(t('downloaded', { name: task.filename }), 'success');
        scheduleBookmark(task);
      } else {
        state.skipped += 1;
        if (task.reviewItem) {
          task.reviewItem.status = 'pending';
          task.reviewItem.selected = true;
          task.reviewItem.progressLabel = null;
          if (!task.reviewItem.lastError) task.reviewItem.lastError = t('errorBrowserSaveNotTriggered');
          scheduleReviewPersist();
        }
        log(t('logSkipped', { name: task.filename }), 'warning');
      }
    } catch (error) {
      if (task.cancelled) {
        if (task.reviewItem) {
          task.reviewItem.status = 'pending';
          task.reviewItem.selected = true;
          task.reviewItem.progressLoaded = 0; task.reviewItem.progressTotal = 0;
          task.reviewItem.progressLabel = null;
          task.reviewItem.lastError = null;
          scheduleReviewPersist();
        }
        return;
      }
      state.failed += 1;
      if (task.reviewItem) {
        task.reviewItem.status = 'pending';
        task.reviewItem.selected = true;
        task.reviewItem.progressLabel = null;
        task.reviewItem.lastError = error?.message || String(error);
        scheduleReviewPersist();
      }
      log(t('downloadFailed', { name: task.filename, reason: error.message }), 'error');
    }
  }

  function pump() {
    if (state.paused) return false;
    const concurrencyLimit = isSafariBrowser() ? Math.min(2, state.maxConcurrent) : state.maxConcurrent;
    let started = 0;
    while (!state.paused && state.active < concurrencyLimit && state.queue.length) {
      const task = state.queue.shift();
      state.active += 1;
      started += 1;
      if (task.reviewItem) state.activeTasks.set(task.reviewItem, task);
      runTask(task).finally(() => {
        if (task.reviewItem && state.activeTasks.get(task.reviewItem) === task) state.activeTasks.delete(task.reviewItem);
        state.active = Math.max(0, state.active - 1);
        if (!pump()) uiRefreshFromState();
      });
    }
    if (started) uiRefreshFromState();
    return started > 0;
  }

  function isFailedItem(item) {
    return Boolean(item) && item.status === 'pending' && Boolean(item.lastError);
  }

  function retryFailedItems(items) {
    const targets = (Array.isArray(items) ? items : []).filter(isFailedItem);
    if (!targets.length) return false;
    for (const item of targets) {
      item.lastError = null;
      item.selected = true;
    }
    manualSavePending(targets);
    return true;
  }

  function cancelTask(item) {
    if (!item) return false;
    if (item.status === 'queued') {
      const index = state.queue.findIndex((task) => task.reviewItem === item || task === item);
      if (index < 0) return false;
      state.queue.splice(index, 1);
      item.status = 'pending';
      item.selected = true;
      item.progressLoaded = 0;
      item.progressTotal = 0;
      item.lastError = null;
      scheduleReviewPersist();
      log(t('logTaskCancelQueued', { name: item.filename }), 'info');
      uiRefreshFromState();
      uiFocusManagerCard(uiItemKey(item));
      return true;
    }
    if (item.status === 'downloading') {
      const task = state.activeTasks.get(item);
      if (!task || typeof task.abort !== 'function') return false;
      const aborted = task.abort();
      if (aborted) uiFocusManagerCard(uiItemKey(item));
      return aborted;
    }
    return false;
  }

  function enqueueReview(tasks) {
    let added = 0, skipped = 0;
    const addedItems = [];
    for (const task of tasks) {
      if (!task?.url) { skipped += 1; continue; }
      const seenKey = reviewSeenKey(task);
      const novel = task.type === 'novel';
      const existing = state.reviewItems.find((item) => (novel
        ? item.type === 'novel' && item.id === task.id
        : item.url === task.url));
      if (existing) {
        if (existing.status === 'pending') {
          existing.lastError = null;
          existing.selected = true;
        }
        state.seen.add(seenKey);
        skipped += 1;
        continue;
      }
      if (state.seen.has(seenKey)) { skipped += 1; continue; }
      state.seen.add(seenKey);
      const item = { ...task, addedAt: Date.now(), previewUrl: task.thumbnailUrl || task.url, blob: null, blobUrl: '', selected: true, status: 'pending', lastError: null, bookmarkError: null };
      item.downloadedBefore = isDownloadedBefore(item);
      state.reviewItems.push(item);
      addedItems.push(item);
      added += 1;
    }
    scheduleReviewPersist();
    const novelOnly = addedItems.length > 0 && addedItems.every((item) => item.type === 'novel');
    log(t(novelOnly ? 'logNovelEnqueued' : 'logEnqueued', { added }) + (skipped ? t('logEnqueuedSkipped', { skipped }) : ''), 'info');
    uiRefreshFromState();
    notifyPickerReviewChanged();
    return addedItems;
  }


  async function readAndEnqueue(id, options = {}) {
    const report = options && typeof options === 'object' ? options.report : null;
    if (artworkSeenInList(id)) {
      if (report) report.outcome = 'duplicate';
      return [];
    }
    if (state.reading.has(id)) {
      log(t('logReadDuplicate', { id }), 'info');
      if (report) report.outcome = 'duplicate';
      return [];
    }
    state.reading.add(id);
    try {
      const tasks = await getArtworkTasks(id);
      log(t('logReadDone', { id, count: tasks.length }), 'info');
      const added = enqueueReview(tasks);
      if (report) report.outcome = added.length ? 'added' : 'duplicate';
      return added;
    } catch (error) {
      log(t('readFailed', { id, reason: error.message }), 'error');
      if (report) report.outcome = 'failed';
      return [];
    } finally {
      state.reading.delete(id);
    }
  }

  async function readNovelAndEnqueue(id) {
    const key = novelReviewKey(id);
    if (state.reading.has(key)) {
      log(t('logReadDuplicate', { id }), 'info');
      return [];
    }
    state.reading.add(key);
    try {
      const tasks = await getNovelTasks(id);
      log(t('logNovelReadDone', { id }), 'info');
      const added = enqueueReview(tasks);
      return added;
    } catch (error) {
      log(t('novelReadFailed', { id, reason: error.message }), 'error');
      return [];
    } finally {
      state.reading.delete(key);
    }
  }

  function novelIsInReview(id) {
    const key = novelReviewKey(id);
    return state.reviewItems.some((item) => item.type === 'novel' && String(item.id) === key);
  }

  async function addCurrentArtwork() {
    const id = artworkIdFromUrl(location.href);
    if (!id) return log(t('notArtwork'), 'warning');
    await readAndEnqueue(id);
  }

  async function addVisibleWorks() {
    const ids = collectVisibleArtworkIds();
    if (!ids.length) return log(t('noWorks'), 'warning');
    log(t('scanning', { n: ids.length }), 'info');
    const pending = ids.filter((id) => !artworkSeenInList(id));
    for (const id of pending) {
      await readAndEnqueue(id);
      await sleep(180);
    }
  }

  function parseArtworkIdInput(text) {
    const tokens = String(text ?? '').split(/[\s,，、;；]+/).filter(Boolean);
    const ids = [];
    const seen = new Set();
    let invalid = 0;
    let duplicates = 0;
    let truncated = 0;
    for (const token of tokens) {
      let id = '';
      if (/^\d+$/.test(token)) id = token;
      else {
        const match = token.match(/\/artworks\/(\d+)/);
        if (match) id = match[1];
      }
      if (!id) { invalid += 1; continue; }
      if (seen.has(id)) { duplicates += 1; continue; }
      seen.add(id);
      if (ids.length >= ID_BATCH_MAX) { truncated += 1; continue; }
      ids.push(id);
    }
    return { ids, invalid, duplicates, truncated };
  }

  async function uiAddArtworkIds(ids, meta = {}) {
    const invalid = Math.max(0, Math.floor(Number(meta.invalid)) || 0);
    let duplicate = Math.max(0, Math.floor(Number(meta.duplicates)) || 0);
    const truncated = Math.max(0, Math.floor(Number(meta.truncated)) || 0);
    if (truncated > 0) log(t('logIdAddTruncated', { max: ID_BATCH_MAX, extra: truncated }), 'warning');
    log(t('logIdAddStart', { n: ids.length, invalid }), 'info');
    let added = 0;
    let failed = 0;
    for (let index = 0; index < ids.length; index += 1) {
      const id = ids[index];
      log(t('logIdAddProgress', { current: index + 1, total: ids.length, id }), 'info');
      const report = {};
      const addedItems = await readAndEnqueue(id, { report });
      if (report.outcome === 'added' || (Array.isArray(addedItems) && addedItems.length)) added += 1;
      else if (report.outcome === 'duplicate') duplicate += 1;
      else failed += 1;
    }
    if (truncated > 0) log(t('logIdAddTruncated', { max: ID_BATCH_MAX, extra: truncated }), 'warning');
    log(t('logIdAddSummary', { added, duplicate, failed }), failed > 0 ? 'warning' : 'success');
    return { added, duplicate, failed };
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

  function novelAnchorFromTarget(target) {
    const element = target instanceof Element ? target : target?.parentElement;
    const anchor = element?.closest?.('a[href]');
    if (!anchor || !anchor.href) return null;
    try {
      const url = new URL(anchor.href, location.href);
      if (url.hostname !== 'www.pixiv.net' && url.hostname !== 'pixiv.net') return null;
      if (!/\/novel(?:\/|$)/.test(url.pathname)) return null;
    } catch { return null; }
    return anchor;
  }

  function pickerAnchorFromTarget(target) {
    const artwork = artworkAnchorFromTarget(target);
    if (artwork) {
      const id = artworkIdFromUrl(artwork.href);
      return id ? { kind: 'artwork', anchor: artwork, id } : null;
    }
    const novel = novelAnchorFromTarget(target);
    if (novel) {
      const id = novelIdFromUrl(novel.href);
      return id ? { kind: 'novel', anchor: novel, id } : null;
    }
    return null;
  }

  function artworkIsInReview(id) {
    return state.reviewItems.some(item => String(item.id) === String(id));
  }

  function pickerTypeLabel(type) {
    const key = PICKER_TYPE_KEYS[type];
    return key ? u(key) : '';
  }

  function pickerResolvedType(id) {
    const key = String(id);
    for (const item of state.reviewItems) {
      if (String(item.id) === key) {
        if (PICKER_TYPE_KEYS[item.type]) return { known: true, type: item.type };
        break;
      }
    }
    if (state.pickerTypeCache.has(key)) return { known: true, type: state.pickerTypeCache.get(key) };
    return { known: false, type: null };
  }

  const PICKER_TYPE_CONCURRENCY = 3;
  const PICKER_TYPE_PLACEHOLDER = '…';
  const OVERLAY_OBSERVED_ATTRIBUTES = ['class', 'style', 'hidden', 'aria-hidden', 'inert'];

  function clearPickerTypeQueue() {
    if (!state.pickerTypeQueue.length) return;
    for (const key of state.pickerTypeQueue) {
      if (!state.pickerTypeCache.has(key)) state.pickerTypePending.delete(key);
    }
    state.pickerTypeQueue.length = 0;
  }

  function drainPickerTypeQueue() {
    while (state.pickerActive && state.pickerTypeInFlight < PICKER_TYPE_CONCURRENCY && state.pickerTypeQueue.length) {
      const key = state.pickerTypeQueue.shift();
      if (state.pickerTypeCache.has(key)) {
        state.pickerTypePending.delete(key);
        continue;
      }
      state.pickerTypeInFlight += 1;
      pixivJson('/ajax/illust/' + encodeURIComponent(key), t('artworkType'), { silent: true, attempts: 1 })
        .then((detail) => {
          const type = artworkTypeFromIllustDetail(detail);
          state.pickerTypeCache.set(key, type || null);
        })
        .catch(() => {
          if (!state.pickerTypeCache.has(key)) state.pickerTypeCache.set(key, null);
        })
        .finally(() => {
          state.pickerTypeInFlight = Math.max(0, state.pickerTypeInFlight - 1);
          state.pickerTypePending.delete(key);
          if (state.pickerActive) {
            refreshPickerTypeCapsules(key);
          }
          drainPickerTypeQueue();
        });
    }
  }

  function requestPickerArtworkType(id) {
    if (!state.pickerActive) return;
    const key = String(id);
    if (state.pickerTypeCache.has(key) || state.pickerTypePending.has(key)) return;
    state.pickerTypePending.add(key);
    state.pickerTypeQueue.push(key);
    drainPickerTypeQueue();
  }

  const PICKER_CSS = `
.pud-picker-overlay {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483645 !important;
  overflow: hidden !important;
  pointer-events: none !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-sizing: border-box !important;
}
.pud-picker-mark {
  position: fixed !important;
  left: 0 !important;
  top: 0 !important;
  width: 0 !important;
  height: 0 !important;
  z-index: 1 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 6px !important;
  background: transparent !important;
  box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.95), 0 0 14px rgba(22, 163, 74, 0.3) !important;
  pointer-events: none !important;
  box-sizing: border-box !important;
  transform: none !important;
}
.pud-picker-marker {
  position: absolute !important;
  top: 6px !important;
  right: 6px !important;
  z-index: 2 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 2px 6px !important;
  border: 0 !important;
  border-radius: 999px !important;
  background: rgba(22, 163, 74, 0.94) !important;
  color: #fff !important;
  font: 600 11px/16px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif !important;
  letter-spacing: 0 !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  text-shadow: none !important;
  text-transform: none !important;
  box-sizing: border-box !important;
  transform: none !important;
}
.pud-picker-type {
  position: fixed !important;
  left: 0 !important;
  top: 0 !important;
  z-index: 2 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 2px 6px !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  border-radius: 999px !important;
  background: rgba(24, 24, 27, 0.86) !important;
  color: #fff !important;
  font: 600 11px/16px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif !important;
  letter-spacing: 0 !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  text-shadow: none !important;
  text-transform: none !important;
  box-sizing: border-box !important;
  transform: none !important;
}
.pud-picker-type[data-pud-picker-theme="light"] {
  border-color: rgba(0, 0, 0, 0.1) !important;
  background: rgba(255, 255, 255, 0.94) !important;
  color: #1d1d1f !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16) !important;
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .pud-picker-type {
    background: #18181b !important;
  }
  .pud-picker-type[data-pud-picker-theme="light"] {
    border-color: rgba(0, 0, 0, 0.24) !important;
    background: #ffffff !important;
  }
}
.pud-picker-downloaded {
  position: fixed !important;
  left: 0 !important;
  top: 0 !important;
  z-index: 2 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 2px 6px !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
  border-radius: 999px !important;
  background: rgba(24, 24, 27, 0.86) !important;
  color: #fcd34d !important;
  font: 600 11px/16px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif !important;
  letter-spacing: 0 !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28) !important;
  text-shadow: none !important;
  text-transform: none !important;
  box-sizing: border-box !important;
  transform: none !important;
}
.pud-picker-downloaded[data-pud-picker-theme="light"] {
  border-color: rgba(0, 0, 0, 0.1) !important;
  background: rgba(255, 255, 255, 0.94) !important;
  color: #8a5a00 !important;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.16) !important;
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .pud-picker-downloaded {
    background: #18181b !important;
  }
  .pud-picker-downloaded[data-pud-picker-theme="light"] {
    border-color: rgba(0, 0, 0, 0.24) !important;
    background: #ffffff !important;
  }
}
.pud-picker-hint {
  position: fixed !important;
  left: 0 !important;
  top: 0 !important;
  z-index: 2147483646 !important;
  display: inline-flex !important;
  align-items: center !important;
  max-width: min(300px, calc(100vw - 16px)) !important;
  padding: 4px 8px !important;
  border: 1px solid rgba(252, 165, 165, 0.45) !important;
  border-radius: 7px !important;
  background: rgba(24, 24, 27, 0.94) !important;
  color: #fecaca !important;
  font: 600 12px/16px -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif !important;
  letter-spacing: 0 !important;
  white-space: nowrap !important;
  pointer-events: none !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.3) !important;
  box-sizing: border-box !important;
  transform: none !important;
}
.pud-picker-hint[hidden] { display: none !important; }
.pud-picker-hint[data-pud-picker-theme="light"] {
  border-color: rgba(180, 35, 24, 0.32) !important;
  background: rgba(255, 255, 255, 0.96) !important;
  color: #b42318 !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14) !important;
}
`;

  function ensurePickerStyle() {
    if (document.getElementById('pud-picker-style')) return;
    const style = document.createElement('style');
    style.id = 'pud-picker-style';
    style.textContent = PICKER_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function removePickerStyle() {
    const style = document.getElementById('pud-picker-style');
    if (style) style.remove();
  }

  function clampPickerToViewport(width, height, left, top) {
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const margin = 8;
    const maxLeft = Math.max(margin, vw - width - margin);
    const maxTop = Math.max(margin, vh - height - margin);
    return {
      left: Math.max(margin, Math.min(maxLeft, left)),
      top: Math.max(margin, Math.min(maxTop, top)),
    };
  }

  function removePickerHint() {
    if (state.pickerHintTimer) {
      clearTimeout(state.pickerHintTimer);
      state.pickerHintTimer = null;
    }
    if (state.pickerHint) {
      state.pickerHint.remove();
      state.pickerHint = null;
    }
  }

  function showPickerHint(anchor, text) {
    if (!state.pickerActive || !anchor) return;
    ensurePickerStyle();
    let hint = state.pickerHint;
    if (!hint || !hint.isConnected) {
      hint = document.createElement('div');
      hint.className = 'pud-picker-hint';
      hint.setAttribute('data-pud-picker-hint', '');
      hint.setAttribute('aria-hidden', 'true');
      (document.body || document.documentElement).appendChild(hint);
      state.pickerHint = hint;
    }
    applyPickerThemeAttr(hint);
    hint.textContent = text;
    hint.hidden = false;
    const rect = anchor.getBoundingClientRect();
    const width = hint.offsetWidth || 160;
    const height = hint.offsetHeight || 26;
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
    let top = rect.bottom + 6;
    if (top + height > viewportHeight - 8) top = rect.top - height - 6;
    const pos = clampPickerToViewport(width, height, rect.left + 6, top);
    hint.style.setProperty('left', pos.left + 'px', 'important');
    hint.style.setProperty('top', pos.top + 'px', 'important');
    if (state.pickerHintTimer) clearTimeout(state.pickerHintTimer);
    state.pickerHintTimer = setTimeout(() => {
      state.pickerHintTimer = null;
      if (state.pickerHint) state.pickerHint.hidden = true;
    }, 1600);
  }

  function pickerThumbnailTarget(anchor) {
    if (!anchor) return null;
    return anchor.querySelector('img') || anchor.querySelector('picture, canvas');
  }

  const PICKER_DEFAULT_RADIUS = '8px';
  const PICKER_RADIUS_CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'];

  function pickerRadiusValue(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    const numeric = parseFloat(text);
    if (!Number.isFinite(numeric) || numeric <= 0) return '';
    return text;
  }

  function pickerMarkRadius(anchor, target) {
    const corners = PICKER_RADIUS_CORNERS.map(() => '');
    const chain = [];
    let node = target || null;
    let depth = 0;
    while (node && depth < 8) {
      chain.push(node);
      if (node === anchor) break;
      node = node.parentElement;
      depth += 1;
    }
    if (anchor && !chain.includes(anchor)) chain.push(anchor);
    for (const element of chain) {
      let style;
      try { style = window.getComputedStyle(element); } catch { style = null; }
      if (!style) continue;
      for (let index = 0; index < corners.length; index += 1) {
        if (corners[index]) continue;
        const value = pickerRadiusValue(style[PICKER_RADIUS_CORNERS[index]]);
        if (value) corners[index] = value;
      }
      if (corners.every(Boolean)) break;
    }
    if (corners.every((value) => value === corners[0])) return corners[0] || PICKER_DEFAULT_RADIUS;
    return corners.map((value) => value || PICKER_DEFAULT_RADIUS).join(' ');
  }

  function ensurePickerOverlay() {
    if (state.pickerOverlay?.isConnected) return state.pickerOverlay;
    if (state.pickerOverlay) state.pickerOverlay.remove();
    const root = document.createElement('div');
    root.className = 'pud-picker-overlay';
    root.setAttribute('data-pud-picker-overlay', '');
    root.setAttribute('aria-hidden', 'true');
    applyPickerThemeAttr(root);
    (document.body || document.documentElement).appendChild(root);
    state.pickerOverlay = root;
    return root;
  }

  function ensurePickerMark(anchor) {
    let mark = state.pickerMarks.get(anchor);
    if (mark?.root?.isConnected) return mark;
    if (mark?.root) mark.root.remove();
    const root = document.createElement('div');
    root.className = 'pud-picker-mark';
    root.setAttribute('data-pud-picker-mark', '');
    root.setAttribute('aria-hidden', 'true');
    applyPickerThemeAttr(root);
    const badge = document.createElement('span');
    badge.className = 'pud-picker-marker';
    badge.setAttribute('data-pud-picker-marker', '');
    badge.textContent = '✓ ' + u('pickerMarkerAdded');
    root.appendChild(badge);
    mark = { root, badge };
    state.pickerMarks.set(anchor, mark);
    return mark;
  }

  function maybeRemovePickerOverlay() {
    if (state.pickerMarks.size || state.pickerTypeCapsules.size || state.pickerDownloadedCapsules.size) return;
    if (state.pickerOverlay) {
      state.pickerOverlay.remove();
      state.pickerOverlay = null;
    }
  }

  function removePickerMark(anchor) {
    const mark = state.pickerMarks.get(anchor);
    if (!mark) return;
    mark.root.remove();
    state.pickerMarks.delete(anchor);
    maybeRemovePickerOverlay();
  }

  function ensurePickerTypeCapsule(target) {
    let capsule = state.pickerTypeCapsules.get(target);
    if (capsule?.root?.isConnected) return capsule;
    if (capsule?.root) capsule.root.remove();
    const root = document.createElement('span');
    root.className = 'pud-picker-type';
    root.setAttribute('data-pud-picker-type', '');
    root.setAttribute('aria-hidden', 'true');
    applyPickerThemeAttr(root);
    capsule = { root, kind: null, id: null };
    state.pickerTypeCapsules.set(target, capsule);
    return capsule;
  }

  function removePickerTypeCapsule(target) {
    const capsule = state.pickerTypeCapsules.get(target);
    if (!capsule) return;
    capsule.root.remove();
    state.pickerTypeCapsules.delete(target);
    maybeRemovePickerOverlay();
  }

  function pickerTypeCapsuleText(kind, id) {
    if (kind === 'novel') return u('typeNovel');
    const resolved = pickerResolvedType(id);
    if (resolved.known) return resolved.type ? pickerTypeLabel(resolved.type) : '';
    requestPickerArtworkType(id);
    return PICKER_TYPE_PLACEHOLDER;
  }

  function positionPickerTypeCapsule(target, kind, id, rect, visible = null) {
    const label = pickerTypeCapsuleText(kind, id);
    if (!label) {
      removePickerTypeCapsule(target);
      return;
    }
    const overlay = ensurePickerOverlay();
    const capsule = ensurePickerTypeCapsule(target);
    if (capsule.root.parentNode !== overlay) overlay.appendChild(capsule.root);
    capsule.kind = kind;
    capsule.id = String(id);
    if (capsule.root.textContent !== label) capsule.root.textContent = label;
    const width = capsule.root.offsetWidth || 40;
    const height = capsule.root.offsetHeight || 22;
    const pos = pickerClampBox(rect.left + 6, rect.top + 6, width, height, rect, visible);
    capsule.root.style.setProperty('left', pos.left + 'px', 'important');
    capsule.root.style.setProperty('top', pos.top + 'px', 'important');
  }

  function pickerDownloadedBefore(kind, id) {
    if (!id) return false;
    const key = kind === 'novel' ? novelReviewKey(id) : String(id);
    const inList = state.reviewItems.some((item) => String(item.id) === key);
    return Boolean(!inList && artworkInHistory(key));
  }

  function ensurePickerDownloadedCapsule(target) {
    let capsule = state.pickerDownloadedCapsules.get(target);
    if (capsule?.root?.isConnected) return capsule;
    if (capsule?.root) capsule.root.remove();
    const root = document.createElement('span');
    root.className = 'pud-picker-downloaded';
    root.setAttribute('data-pud-picker-downloaded', '');
    root.setAttribute('aria-hidden', 'true');
    applyPickerThemeAttr(root);
    capsule = { root, kind: null, id: null };
    state.pickerDownloadedCapsules.set(target, capsule);
    return capsule;
  }

  function removePickerDownloadedCapsule(target) {
    const capsule = state.pickerDownloadedCapsules.get(target);
    if (!capsule) return;
    capsule.root.remove();
    state.pickerDownloadedCapsules.delete(target);
    maybeRemovePickerOverlay();
  }

  function positionPickerDownloadedCapsule(target, kind, id, rect, visible = null) {
    if (!pickerDownloadedBefore(kind, id)) {
      removePickerDownloadedCapsule(target);
      return;
    }
    const overlay = ensurePickerOverlay();
    const capsule = ensurePickerDownloadedCapsule(target);
    if (capsule.root.parentNode !== overlay) overlay.appendChild(capsule.root);
    capsule.kind = kind;
    capsule.id = String(id);
    const label = u('pickerDownloadedBefore');
    if (capsule.root.textContent !== label) capsule.root.textContent = label;
    const typeCapsule = state.pickerTypeCapsules.get(target);
    const hasType = Boolean(typeCapsule && typeCapsule.root.isConnected && typeCapsule.root.textContent);
    const typeHeight = hasType ? (typeCapsule.root.offsetHeight || 22) : 0;
    const typeTop = hasType ? parseFloat(typeCapsule.root.style.top) : NaN;
    const baseTop = Number.isFinite(typeTop) ? typeTop : rect.top + 6;
    const top = hasType ? baseTop + typeHeight + 4 : rect.top + 6;
    const width = capsule.root.offsetWidth || 60;
    const height = capsule.root.offsetHeight || 22;
    const pos = pickerClampBox(rect.left + 6, top, width, height, rect, visible);
    capsule.root.style.setProperty('left', pos.left + 'px', 'important');
    capsule.root.style.setProperty('top', pos.top + 'px', 'important');
  }

  function refreshPickerTypeCapsules(key) {
    if (!state.pickerActive) return;
    for (const target of Array.from(state.pickerTypeCapsules.keys())) {
      const capsule = state.pickerTypeCapsules.get(target);
      if (!capsule || capsule.kind !== 'artwork' || String(capsule.id) !== String(key)) continue;
      const kind = capsule.kind;
      const id = capsule.id;
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) {
        removePickerTypeCapsule(target);
        removePickerDownloadedCapsule(target);
        continue;
      }
      positionPickerTypeCapsule(target, 'artwork', capsule.id, geometry.raw, geometry.ancestor);
      positionPickerDownloadedCapsule(target, kind, id, geometry.raw, geometry.ancestor);
    }
  }

  const PICKER_VISIBLE_MIN_RATIO = 0.4;
  const PICKER_VISIBLE_MIN_PX = 8;
  const PICKER_VISIBLE_CLAMP_PAD = 2;

  function pickerRectVisible(rect) {
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw;
  }

  function pickerComposedParent(node) {
    if (!node) return null;
    if (node.parentElement) return node.parentElement;
    const root = typeof node.getRootNode === 'function' ? node.getRootNode() : null;
    return root && root.host ? root.host : null;
  }

  function pickerComposedContains(ancestor, node) {
    if (!ancestor || !node) return false;
    let current = node;
    let guard = 0;
    while (current && guard < 512) {
      if (current === ancestor) return true;
      current = pickerComposedParent(current);
      guard += 1;
    }
    return false;
  }

  function pickerRectIntersect(a, b) {
    if (!a || !b) return null;
    const left = Math.max(a.left, b.left);
    const top = Math.max(a.top, b.top);
    const right = Math.min(a.right, b.right);
    const bottom = Math.min(a.bottom, b.bottom);
    const width = right - left;
    const height = bottom - top;
    if (!(width > 0 && height > 0)) return null;
    return { left, top, right, bottom, width, height };
  }

  function pickerClipBoxFor(node, box, isSelf = false) {
    let style = null;
    try { style = window.getComputedStyle(node); } catch { style = null; }
    if (!style) return null;
    const contain = String(style.contain || style.getPropertyValue('contain') || '');
    const containClips = /(^|\s)(paint|strict|content)(\s|$)/.test(contain);
    const clipPath = String(style.clipPath || style.getPropertyValue('clip-path') || 'none');
    const clipPathClips = clipPath !== 'none' && clipPath !== '';
    const display = String(style.display || '');
    const overflowX = String(style.overflowX || style.overflow || 'visible');
    const overflowY = String(style.overflowY || style.overflow || 'visible');
    const clipsOverflow = !isSelf && display !== 'inline' && display !== 'contents'
      && /(hidden|clip|scroll|auto|overlay)/.test(overflowX + ' ' + overflowY);
    if (!containClips && !clipPathClips && !clipsOverflow) return null;
    let clip = { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    if (clipsOverflow && node.clientWidth > 0 && node.clientHeight > 0) {
      const left = box.left + (node.clientLeft || 0);
      const top = box.top + (node.clientTop || 0);
      clip = { left, top, right: left + node.clientWidth, bottom: top + node.clientHeight };
    }
    return clip;
  }

  function pickerAncestorClippedRect(target, rawRect = null) {
    if (!target || typeof target.getBoundingClientRect !== 'function') return null;
    const raw = rawRect || target.getBoundingClientRect();
    if (!(raw.width > 0 && raw.height > 0)) return null;
    let rect = { left: raw.left, top: raw.top, right: raw.right, bottom: raw.bottom, width: raw.width, height: raw.height };
    let node = target;
    let guard = 0;
    while (node && guard < 128) {
      if (node.nodeType === 1) {
        const box = node.getBoundingClientRect();
        const clip = pickerClipBoxFor(node, box, node === target);
        if (clip) {
          rect = pickerRectIntersect(rect, clip);
          if (!rect) return null;
        }
      }
      node = pickerComposedParent(node);
      guard += 1;
    }
    return rect;
  }

  function pickerClippedRect(target, rawRect = null) {
    if (!target || typeof target.getBoundingClientRect !== 'function') return null;
    const raw = rawRect || target.getBoundingClientRect();
    if (!(raw.width > 0 && raw.height > 0)) return null;
    const ancestor = pickerAncestorClippedRect(target, raw);
    if (!ancestor) return null;
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return pickerRectIntersect(ancestor, { left: 0, top: 0, right: vw, bottom: vh });
  }

  function pickerVisibleFromClipped(raw, ancestor, clipped) {
    if (!ancestor || !clipped) return null;
    if (clipped.width < PICKER_VISIBLE_MIN_PX || clipped.height < PICKER_VISIBLE_MIN_PX) return null;
    const rawArea = raw.width * raw.height;
    const ancestorArea = ancestor.width * ancestor.height;
    if (!(rawArea > 0) || ancestorArea / rawArea < PICKER_VISIBLE_MIN_RATIO) return null;
    return clipped;
  }

  function pickerVisibleRect(target, rawRect = null) {
    if (!target || !target.isConnected) return null;
    const raw = rawRect || target.getBoundingClientRect();
    if (!(raw.width > 0 && raw.height > 0)) return null;
    const ancestor = pickerAncestorClippedRect(target, raw);
    if (!ancestor) return null;
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const clipped = pickerRectIntersect(ancestor, { left: 0, top: 0, right: vw, bottom: vh });
    return pickerVisibleFromClipped(raw, ancestor, clipped);
  }

  function pickerDeepElementFromPoint(x, y) {
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!(x >= 0 && y >= 0 && x < vw && y < vh)) return null;
    let hit = null;
    try { hit = document.elementFromPoint(x, y); } catch { hit = null; }
    let guard = 0;
    while (hit && !isPickerOwnNode(hit) && hit.shadowRoot && typeof hit.shadowRoot.elementFromPoint === 'function' && guard < 16) {
      let inner = null;
      try { inner = hit.shadowRoot.elementFromPoint(x, y); } catch { inner = null; }
      if (!inner || inner === hit) break;
      hit = inner;
      guard += 1;
    }
    return hit;
  }

  function pickerThumbnailAnchorFor(target) {
    let node = target;
    let guard = 0;
    while (node && guard < 24) {
      if (node.nodeType === 1 && node.tagName === 'A') return node;
      node = pickerComposedParent(node);
      guard += 1;
    }
    return null;
  }

  function pickerHitMatchesTarget(hit, target, anchor) {
    if (!hit) return true;
    if (hit === target) return true;
    if (isPickerOwnNode(hit)) return true;
    if (pickerComposedContains(target, hit)) return true;
    if (pickerComposedContains(hit, target)) return true;
    if (anchor && pickerComposedContains(anchor, hit)) return true;
    return false;
  }

  function pickerElementOccluded(target, rect) {
    const anchor = pickerThumbnailAnchorFor(target);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (!pickerHitMatchesTarget(pickerDeepElementFromPoint(cx, cy), target, anchor)) return true;
    const insetX = Math.min(Math.max(2, rect.width * 0.25), rect.width / 2);
    const insetY = Math.min(Math.max(2, rect.height * 0.25), rect.height / 2);
    const points = [
      [rect.left + insetX, rect.top + insetY],
      [rect.right - insetX, rect.top + insetY],
      [rect.left + insetX, rect.bottom - insetY],
      [rect.right - insetX, rect.bottom - insetY],
    ];
    let occluded = 0;
    for (const [x, y] of points) {
      if (!pickerHitMatchesTarget(pickerDeepElementFromPoint(x, y), target, anchor)) occluded += 1;
    }
    return occluded >= points.length;
  }

  function pickerRectIsClipped(raw, visible) {
    if (!raw || !visible) return false;
    return Math.abs(raw.left - visible.left) > 0.5 || Math.abs(raw.top - visible.top) > 0.5
      || Math.abs(raw.right - visible.right) > 0.5 || Math.abs(raw.bottom - visible.bottom) > 0.5;
  }

  function pickerClampBox(left, top, width, height, raw, visible, pad = PICKER_VISIBLE_CLAMP_PAD) {
    if (!visible || !pickerRectIsClipped(raw, visible)) return { left, top };
    const minLeft = visible.left + pad;
    const maxLeft = Math.max(minLeft, visible.right - pad - width);
    const minTop = visible.top + pad;
    const maxTop = Math.max(minTop, visible.bottom - pad - height);
    return {
      left: Math.min(Math.max(left, minLeft), maxLeft),
      top: Math.min(Math.max(top, minTop), maxTop),
    };
  }

  function pickerAncestorChainVisible(target) {
    let node = target;
    while (node) {
      if (node.nodeType === 1) {
        let style = null;
        try { style = window.getComputedStyle(node); } catch { style = null; }
        if (style) {
          if (style.display === 'none') return false;
          const opacity = parseFloat(style.opacity);
          if (Number.isFinite(opacity) && opacity <= 0) return false;
          if (node === target && (style.visibility === 'hidden' || style.visibility === 'collapse')) return false;
          const contentVisibility = style.contentVisibility || style.getPropertyValue('content-visibility');
          if (contentVisibility === 'hidden') return false;
        }
      }
      node = pickerComposedParent(node);
    }
    return true;
  }

  function pickerTargetVisibleGeometry(target) {
    if (!target || !target.isConnected) return null;
    const raw = target.getBoundingClientRect();
    if (!pickerRectVisible(raw)) return null;
    const ancestor = pickerAncestorClippedRect(target, raw);
    if (!ancestor) return null;
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const visible = pickerVisibleFromClipped(raw, ancestor, pickerRectIntersect(ancestor, { left: 0, top: 0, right: vw, bottom: vh }));
    if (!visible) return null;
    if (typeof target.checkVisibility === 'function') {
      try {
        if (!target.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
      } catch {
        if (!pickerAncestorChainVisible(target)) return null;
      }
    } else if (!pickerAncestorChainVisible(target)) {
      return null;
    }
    if (pickerElementOccluded(target, visible)) return null;
    return { raw, visible, ancestor };
  }

  function pickerElementVisible(target) {
    return Boolean(pickerTargetVisibleGeometry(target));
  }

  function positionPickerMark(anchor, target, rect, visible = null) {
    const overlay = ensurePickerOverlay();
    const mark = ensurePickerMark(anchor);
    if (mark.root.parentNode !== overlay) overlay.appendChild(mark.root);
    const text = '✓ ' + u('pickerMarkerAdded');
    if (mark.badge.textContent !== text) mark.badge.textContent = text;
    const box = visible && pickerRectIsClipped(rect, visible) ? visible : rect;
    mark.root.style.setProperty('left', box.left + 'px', 'important');
    mark.root.style.setProperty('top', box.top + 'px', 'important');
    mark.root.style.setProperty('width', box.width + 'px', 'important');
    mark.root.style.setProperty('height', box.height + 'px', 'important');
    mark.root.style.setProperty('border-radius', pickerMarkRadius(anchor, target), 'important');
  }

  function syncPickerMarkPositions() {
    for (const anchor of Array.from(state.pickerMarks.keys())) {
      const mark = state.pickerMarks.get(anchor);
      if (!anchor.isConnected || !mark?.root?.isConnected) {
        removePickerMark(anchor);
        continue;
      }
      const target = pickerThumbnailTarget(anchor);
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) {
        removePickerMark(anchor);
        continue;
      }
      positionPickerMark(anchor, target, geometry.raw, geometry.ancestor);
    }
    for (const target of Array.from(state.pickerTypeCapsules.keys())) {
      const capsule = state.pickerTypeCapsules.get(target);
      if (!target.isConnected || !capsule?.root?.isConnected) {
        removePickerTypeCapsule(target);
        continue;
      }
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) {
        removePickerTypeCapsule(target);
        continue;
      }
      positionPickerTypeCapsule(target, capsule.kind, capsule.id, geometry.raw, geometry.ancestor);
    }
    for (const target of Array.from(state.pickerDownloadedCapsules.keys())) {
      const capsule = state.pickerDownloadedCapsules.get(target);
      if (!target.isConnected || !capsule?.root?.isConnected) {
        removePickerDownloadedCapsule(target);
        continue;
      }
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) {
        removePickerDownloadedCapsule(target);
        continue;
      }
      positionPickerDownloadedCapsule(target, capsule.kind, capsule.id, geometry.raw, geometry.ancestor);
    }
    maybeRemovePickerOverlay();
  }

  function clearPickerMarkers() {
    if (state.pickerRefreshTimer) {
      clearTimeout(state.pickerRefreshTimer);
      state.pickerRefreshTimer = null;
    }
    clearPickerTypeQueue();
    for (const anchor of Array.from(state.pickerMarks.keys())) removePickerMark(anchor);
    state.pickerMarks.clear();
    for (const target of Array.from(state.pickerTypeCapsules.keys())) removePickerTypeCapsule(target);
    state.pickerTypeCapsules.clear();
    for (const target of Array.from(state.pickerDownloadedCapsules.keys())) removePickerDownloadedCapsule(target);
    state.pickerDownloadedCapsules.clear();
    if (state.pickerOverlay) {
      state.pickerOverlay.remove();
      state.pickerOverlay = null;
    }
  }

  function refreshPickerMarkers() {
    if (state.pickerRefreshTimer) {
      clearTimeout(state.pickerRefreshTimer);
      state.pickerRefreshTimer = null;
    }
    if (!state.pickerActive) {
      clearPickerMarkers();
      return;
    }
    ensurePickerStyle();
    const ids = new Set();
    for (const item of state.reviewItems) ids.add(String(item.id));
    const seenMarks = new Set();
    const seenTargets = new Set();
    const scanAnchor = (anchor, kind) => {
      const id = kind === 'novel' ? novelIdFromUrl(anchor.href) : artworkIdFromUrl(anchor.href);
      if (!id) return;
      const target = pickerThumbnailTarget(anchor);
      if (!target || !target.isConnected) return;
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) return;
      const rect = geometry.raw;
      const ancestorRect = geometry.ancestor;
      const reviewKey = kind === 'novel' ? novelReviewKey(id) : String(id);
      if (ids.has(reviewKey)) {
        seenMarks.add(anchor);
        positionPickerMark(anchor, target, rect, ancestorRect);
      }
      if (!seenTargets.has(target)) {
        seenTargets.add(target);
        positionPickerTypeCapsule(target, kind, id, rect, ancestorRect);
        positionPickerDownloadedCapsule(target, kind, id, rect, ancestorRect);
      }
    };
    for (const anchor of document.querySelectorAll('a[href*="/artworks/"]')) scanAnchor(anchor, 'artwork');
    for (const anchor of document.querySelectorAll('a[href*="/novel/"]')) scanAnchor(anchor, 'novel');
    for (const anchor of Array.from(state.pickerMarks.keys())) {
      if (!anchor.isConnected || !seenMarks.has(anchor)) removePickerMark(anchor);
    }
    for (const target of Array.from(state.pickerTypeCapsules.keys())) {
      if (!target.isConnected || !seenTargets.has(target)) removePickerTypeCapsule(target);
    }
    for (const target of Array.from(state.pickerDownloadedCapsules.keys())) {
      if (!target.isConnected || !seenTargets.has(target)) removePickerDownloadedCapsule(target);
    }
    maybeRemovePickerOverlay();
  }

  function schedulePickerMarkersRefresh(delay = 0) {
    if (!state.pickerActive) return;
    if (state.pickerRefreshTimer) clearTimeout(state.pickerRefreshTimer);
    state.pickerRefreshTimer = setTimeout(() => {
      state.pickerRefreshTimer = null;
      if (state.pickerActive) refreshPickerMarkers();
    }, delay);
  }

  function notifyPickerReviewChanged() {
    scheduleThumbActionsRefresh();
    if (!state.pickerActive) return;
    schedulePickerMarkersRefresh();
  }

  function isPickerOwnNode(node) {
    if (!(node instanceof Element)) return false;
    if (node.matches('[data-pud-picker-overlay], [data-pud-picker-marker], [data-pud-picker-type], [data-pud-picker-downloaded], [data-pud-picker-hint], [data-pud-thumb-actions-overlay], [data-pud-thumb-actions], [data-pud-thumb-action], #pud-picker-style, #pud-thumb-actions-style, #pud-root')) return true;
    return Boolean(node.closest?.('[data-pud-picker-overlay], [data-pud-picker-marker], [data-pud-picker-type], [data-pud-picker-downloaded], [data-pud-picker-hint], [data-pud-thumb-actions-overlay], [data-pud-thumb-actions], [data-pud-thumb-action], #pud-picker-style, #pud-thumb-actions-style, #pud-root'));
  }

  function isPickerOwnMutation(record) {
    const target = record.target;
    if (target instanceof Element && target.closest('[data-pud-picker-overlay], [data-pud-picker-marker], [data-pud-picker-type], [data-pud-picker-downloaded], [data-pud-picker-hint], [data-pud-thumb-actions-overlay], [data-pud-thumb-actions], [data-pud-thumb-action], #pud-picker-style, #pud-thumb-actions-style, #pud-root')) return true;
    const nodes = [...record.addedNodes, ...record.removedNodes];
    if (!nodes.length) return false;
    return nodes.every(isPickerOwnNode);
  }

  function pickerVisualEventRefresh(event) {
    if (!state.pickerActive) return;
    const target = event.target;
    if (!(target instanceof Element) || isPickerOwnNode(target)) return;
    schedulePickerMarkersRefresh(120);
  }

  function bindPickerObservers() {
    if (!state.pickerScrollBound) {
      state.pickerScrollBound = true;
      state.pickerOnScroll = () => {
        if (!state.pickerActive) return;
        syncPickerMarkPositions();
        schedulePickerMarkersRefresh(120);
      };
      state.pickerOnResize = () => {
        if (!state.pickerActive) return;
        syncPickerMarkPositions();
        schedulePickerMarkersRefresh(120);
      };
      state.pickerOnTransitionEnd = pickerVisualEventRefresh;
      state.pickerOnAnimationEnd = pickerVisualEventRefresh;
      window.addEventListener('scroll', state.pickerOnScroll, true);
      window.addEventListener('resize', state.pickerOnResize, { passive: true });
      document.addEventListener('transitionend', state.pickerOnTransitionEnd, true);
      document.addEventListener('animationend', state.pickerOnAnimationEnd, true);
    }
    if (!state.pickerMutationObserver && document.body) {
      state.pickerMutationObserver = new MutationObserver((records) => {
        if (!state.pickerActive) return;
        if (records.every(isPickerOwnMutation)) return;
        schedulePickerMarkersRefresh(120);
      });
      state.pickerMutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: OVERLAY_OBSERVED_ATTRIBUTES,
      });
    }
  }

  function unbindPickerObservers() {
    if (state.pickerScrollBound) {
      if (state.pickerOnScroll) window.removeEventListener('scroll', state.pickerOnScroll, true);
      if (state.pickerOnResize) window.removeEventListener('resize', state.pickerOnResize);
      if (state.pickerOnTransitionEnd) document.removeEventListener('transitionend', state.pickerOnTransitionEnd, true);
      if (state.pickerOnAnimationEnd) document.removeEventListener('animationend', state.pickerOnAnimationEnd, true);
      state.pickerOnScroll = null;
      state.pickerOnResize = null;
      state.pickerOnTransitionEnd = null;
      state.pickerOnAnimationEnd = null;
      state.pickerScrollBound = false;
    }
    if (state.pickerMutationObserver) {
      state.pickerMutationObserver.disconnect();
      state.pickerMutationObserver = null;
    }
  }

  function refreshPickerArtwork(id) {
    if (!state.pickerActive) return;
    refreshPickerMarkers();
  }

  function setPickerActive(active) {
    state.pickerActive = Boolean(active);
    if (!state.pickerActive) {
      removePickerHint();
      unbindPickerObservers();
      clearPickerMarkers();
      removePickerStyle();
    } else {
      ensurePickerStyle();
      bindPickerObservers();
      refreshPickerMarkers();
    }
    if (state.pickerButton) {
      state.pickerButton.setAttribute('aria-pressed', String(state.pickerActive));
      state.pickerButton.title = state.pickerActive ? u('pickerTitleOn') : u('pickerTitleOff');
      state.pickerButton.classList.toggle('is-pressed', state.pickerActive);
    }
    document.documentElement.style.cursor = state.pickerActive ? 'crosshair' : '';
    uiRenderMainActions();
    if (state.pickerActive) log(t('logPickerOn'), 'info');
    else log(t('logPickerOff'), 'info');
  }

  async function togglePickedArtwork(id) {
    if (!id || state.pickerReading.has(id)) return;
    const existing = state.reviewItems.filter(item => String(item.id) === String(id));
    if (existing.length) {
      const locked = existing.filter(item => item.status === 'queued' || item.status === 'downloading');
      if (locked.length) {
        log(t('logPickerCancelLocked', { id }), 'warning');
        return;
      }
      for (const item of existing) removeReviewItem(item, { deferRender: true, silent: true });
      log(t('logPickerRemoved', { id, count: existing.length }), 'info');
      refreshPickerArtwork(id);
      uiRefreshFromState();
      updateThumbActionStates();
      return;
    }
    state.pickerReading.add(id);
    updateThumbActionStates();
    try {
      await readAndEnqueue(id);
      refreshPickerArtwork(id);
      if (artworkIsInReview(id)) log(t('logPickerAdded', { id }), 'info');
    } finally {
      state.pickerReading.delete(id);
      updateThumbActionStates();
    }
  }

  async function togglePickedNovel(id) {
    if (!id) return;
    const key = novelReviewKey(id);
    if (state.pickerReading.has(key)) return;
    const existing = state.reviewItems.filter((item) => item.type === 'novel' && String(item.id) === key);
    if (existing.length) {
      const locked = existing.filter((item) => item.status === 'queued' || item.status === 'downloading');
      if (locked.length) {
        log(t('logPickerNovelCancelLocked', { id }), 'warning');
        return;
      }
      for (const item of existing) removeReviewItem(item, { deferRender: true, silent: true });
      log(t('logPickerNovelRemoved', { id }), 'info');
      refreshPickerArtwork(id);
      uiRefreshFromState();
      updateThumbActionStates();
      return;
    }
    state.pickerReading.add(key);
    updateThumbActionStates();
    try {
      await readNovelAndEnqueue(id);
      refreshPickerArtwork(id);
      if (novelIsInReview(id)) log(t('logPickerNovelAdded', { id }), 'info');
    } finally {
      state.pickerReading.delete(key);
      updateThumbActionStates();
    }
  }

  function installArtworkPicker() {
    document.addEventListener('click', event => {
      if (!state.pickerActive || event.button !== 0) return;
      const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
      if ((ui.host && path.includes(ui.host)) || (event.target instanceof Element && event.target.closest('input,button,textarea,select'))) return;
      const picked = pickerAnchorFromTarget(event.target);
      if (!picked) return;
      const id = picked.id || (picked.kind === 'novel' ? novelIdFromUrl(picked.anchor.href) : artworkIdFromUrl(picked.anchor.href));
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (picked.kind === 'novel') togglePickedNovel(id);
      else togglePickedArtwork(id);
    }, true);

    document.addEventListener('contextmenu', event => {
      if (!state.pickerActive) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setPickerActive(false);
    }, true);
  }

  const THUMB_ACTION_SIZE = 28;
  const THUMB_ACTION_SIZE_TOUCH = 30;
  const THUMB_ACTION_GAP = 6;
  const THUMB_ACTION_INSET = 6;
  const THUMB_ACTION_CSS = `
.pud-thumb-actions-overlay {
  position: fixed !important;
  inset: 0 !important;
  z-index: 2147483644 !important;
  overflow: hidden !important;
  pointer-events: none !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  box-sizing: border-box !important;
}
.pud-thumb-actions {
  position: fixed !important;
  left: 0 !important;
  top: 0 !important;
  z-index: 1 !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: ${THUMB_ACTION_GAP}px !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  background: transparent !important;
  pointer-events: none !important;
  box-sizing: border-box !important;
  opacity: 0 !important;
  visibility: hidden !important;
  transform: translateY(2px) scale(0.96) !important;
  transform-origin: bottom left !important;
  transition: opacity 140ms ease, transform 140ms ease, visibility 0s linear 140ms !important;
}
.pud-thumb-actions.is-visible {
  opacity: 1 !important;
  visibility: visible !important;
  transform: none !important;
  transition: opacity 140ms ease, transform 140ms ease, visibility 0s !important;
}
.pud-thumb-action {
  -webkit-appearance: none !important;
  appearance: none !important;
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: ${THUMB_ACTION_SIZE}px !important;
  height: ${THUMB_ACTION_SIZE}px !important;
  min-width: ${THUMB_ACTION_SIZE}px !important;
  min-height: ${THUMB_ACTION_SIZE}px !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
  border-radius: 999px !important;
  background: rgba(24, 24, 27, 0.78) !important;
  color: #ffffff !important;
  font: 500 12px/1 -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32) !important;
  -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
  backdrop-filter: blur(12px) saturate(180%) !important;
  transition: transform 100ms ease-out, background-color 150ms ease, opacity 150ms ease !important;
  transform: none !important;
  box-sizing: border-box !important;
  -webkit-tap-highlight-color: transparent !important;
}
.pud-thumb-action svg {
  display: block !important;
  width: 16px !important;
  height: 16px !important;
  fill: none !important;
  stroke: currentColor !important;
  stroke-width: 2 !important;
  stroke-linecap: round !important;
  stroke-linejoin: round !important;
  pointer-events: none !important;
}
.pud-thumb-action:active:not(:disabled) {
  transform: scale(0.92) !important;
}
.pud-thumb-action:focus-visible {
  outline: 2px solid #0a84ff !important;
  outline-offset: 2px !important;
}
@media (hover: hover) and (pointer: fine) {
  .pud-thumb-action:hover:not(:disabled):not([data-pud-state="added"]) {
    background: rgba(38, 38, 42, 0.9) !important;
  }
  .pud-thumb-action[data-pud-picker-theme="light"]:hover:not(:disabled):not([data-pud-state="added"]) {
    background: rgba(255, 255, 255, 0.96) !important;
  }
  .pud-thumb-action[data-pud-state="added"]:hover:not(:disabled) {
    background: rgba(22, 163, 74, 0.98) !important;
  }
  .pud-thumb-action[data-pud-picker-theme="light"][data-pud-state="added"]:hover:not(:disabled) {
    background: #15803d !important;
  }
}
.pud-thumb-action:disabled {
  cursor: default !important;
  opacity: 0.84 !important;
}
.pud-thumb-action[data-pud-picker-theme="light"] {
  border-color: rgba(0, 0, 0, 0.1) !important;
  background: rgba(255, 255, 255, 0.82) !important;
  color: #1d1d1f !important;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18) !important;
}
.pud-thumb-action[data-pud-state="added"] {
  background: rgba(22, 163, 74, 0.92) !important;
  border-color: rgba(255, 255, 255, 0.24) !important;
  color: #ffffff !important;
}
.pud-thumb-action[data-pud-picker-theme="light"][data-pud-state="added"] {
  border-color: rgba(0, 0, 0, 0.1) !important;
  background: #16a34a !important;
  color: #ffffff !important;
}
.pud-thumb-action[data-pud-state="reading"] svg,
.pud-thumb-action[data-pud-state="loading"] svg {
  animation: pud-thumb-action-spin 0.9s linear infinite !important;
}
@keyframes pud-thumb-action-spin {
  to { transform: rotate(360deg); }
}
@media (hover: none), (pointer: coarse) {
  .pud-thumb-action {
    width: ${THUMB_ACTION_SIZE_TOUCH}px !important;
    height: ${THUMB_ACTION_SIZE_TOUCH}px !important;
    min-width: ${THUMB_ACTION_SIZE_TOUCH}px !important;
    min-height: ${THUMB_ACTION_SIZE_TOUCH}px !important;
  }
}
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .pud-thumb-action {
    background: #18181b !important;
  }
  .pud-thumb-action[data-pud-picker-theme="light"] {
    border-color: rgba(0, 0, 0, 0.24) !important;
    background: #ffffff !important;
  }
  .pud-thumb-action[data-pud-state="added"] {
    background: #15803d !important;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pud-thumb-actions {
    transition: opacity 120ms ease !important;
    transform: none !important;
  }
  .pud-thumb-action {
    transition: opacity 120ms ease !important;
  }
  .pud-thumb-action:active:not(:disabled) {
    transform: none !important;
  }
  .pud-thumb-action[data-pud-state="reading"] svg,
  .pud-thumb-action[data-pud-state="loading"] svg {
    animation: none !important;
  }
}
`;

  function thumbActionIsTouch() {
    try {
      if (typeof window.matchMedia !== 'function') return true;
      return window.matchMedia('(hover: none)').matches || window.matchMedia('(pointer: coarse)').matches;
    } catch {
      return true;
    }
  }

  function thumbActionMetrics() {
    const size = thumbActionIsTouch() ? THUMB_ACTION_SIZE_TOUCH : THUMB_ACTION_SIZE;
    return { size, gap: THUMB_ACTION_GAP, inset: THUMB_ACTION_INSET, width: size * 2 + THUMB_ACTION_GAP };
  }

  function thumbActionReviewKey(kind, id) {
    return kind === 'novel' ? novelReviewKey(id) : String(id);
  }

  function thumbActionInList(kind, id) {
    if (kind === 'novel') return state.reviewItems.some((item) => item.type === 'novel' && String(item.id) === novelReviewKey(id));
    return state.reviewItems.some((item) => String(item.id) === String(id));
  }

  function findThumbActionReviewItem(kind, id) {
    if (kind === 'novel') {
      const key = novelReviewKey(id);
      return state.reviewItems.find((item) => item.type === 'novel' && String(item.id) === key) || null;
    }
    const items = state.reviewItems.filter((item) => String(item.id) === String(id));
    return items.find((item) => Number(item.page) === 1) || items[0] || null;
  }

  function thumbActionIconSvg(name) {
    const body = UI_ICONS[name] || UI_ICONS.plus;
    return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  function ensureThumbActionStyle() {
    if (document.getElementById('pud-thumb-actions-style')) return;
    const style = document.createElement('style');
    style.id = 'pud-thumb-actions-style';
    style.textContent = THUMB_ACTION_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function removeThumbActionStyle() {
    const style = document.getElementById('pud-thumb-actions-style');
    if (style) style.remove();
  }

  function ensureThumbActionOverlay() {
    if (state.thumbActionOverlay?.isConnected) return state.thumbActionOverlay;
    if (state.thumbActionOverlay) state.thumbActionOverlay.remove();
    const root = document.createElement('div');
    root.className = 'pud-thumb-actions-overlay';
    root.setAttribute('data-pud-thumb-actions-overlay', '');
    applyPickerThemeAttr(root);
    (document.body || document.documentElement).appendChild(root);
    state.thumbActionOverlay = root;
    return root;
  }

  function maybeRemoveThumbActionOverlay() {
    if (state.thumbActionItems.size) return;
    if (state.thumbActionOverlay) {
      state.thumbActionOverlay.remove();
      state.thumbActionOverlay = null;
    }
  }

  function ensureThumbActionItem(target, anchor, kind, id) {
    let item = state.thumbActionItems.get(target);
    if (item?.root?.isConnected) return item;
    if (item?.root) item.root.remove();
    const overlay = ensureThumbActionOverlay();
    const root = document.createElement('div');
    root.className = 'pud-thumb-actions';
    root.setAttribute('data-pud-thumb-actions', '');
    applyPickerThemeAttr(root);
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'pud-thumb-action';
    addBtn.setAttribute('data-pud-thumb-action', 'add');
    applyPickerThemeAttr(addBtn);
    const eyeBtn = document.createElement('button');
    eyeBtn.type = 'button';
    eyeBtn.className = 'pud-thumb-action';
    eyeBtn.setAttribute('data-pud-thumb-action', 'open');
    applyPickerThemeAttr(eyeBtn);
    root.append(addBtn, eyeBtn);
    overlay.appendChild(root);
    root.__pudThumbTarget = target;
    item = {
      root, addBtn, eyeBtn, target, anchor, kind,
      id: String(id), key: thumbActionReviewKey(kind, id),
    };
    state.thumbActionItems.set(target, item);
    return item;
  }

  function removeThumbActionItem(target) {
    const item = state.thumbActionItems.get(target);
    if (!item) return;
    if (item.root) {
      item.root.remove();
      item.root.__pudThumbTarget = null;
    }
    state.thumbActionItems.delete(target);
    if (state.thumbActionHoverTarget === target) state.thumbActionHoverTarget = null;
    maybeRemoveThumbActionOverlay();
  }

  function setThumbActionButton(button, stateName, label, iconName, busy) {
    if (!button) return;
    if (button.dataset.pudState !== stateName) {
      button.dataset.pudState = stateName;
      button.innerHTML = thumbActionIconSvg(iconName);
    }
    const disabled = Boolean(busy);
    if (button.disabled !== disabled) button.disabled = disabled;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    if (button.title !== label) button.title = label;
    if (disabled) {
      if (button.getAttribute('aria-busy') !== 'true') button.setAttribute('aria-busy', 'true');
    } else if (button.hasAttribute('aria-busy')) {
      button.removeAttribute('aria-busy');
    }
  }

  function updateThumbActionItemState(item) {
    if (!item) return;
    applyPickerThemeAttr(item.root);
    applyPickerThemeAttr(item.addBtn);
    applyPickerThemeAttr(item.eyeBtn);
    const inList = thumbActionInList(item.kind, item.id);
    const reading = state.pickerReading.has(item.key);
    const opening = state.thumbActionOpening.has(item.key);
    const addState = reading ? 'reading' : (inList ? 'added' : 'add');
    const addLabel = reading ? u('thumbActionReading') : (inList ? u('thumbActionRemove') : u('thumbActionAdd'));
    setThumbActionButton(item.addBtn, addState, addLabel, reading ? 'loader' : (inList ? 'check' : 'plus'), reading);
    const eyeState = opening ? 'loading' : 'open';
    const eyeLabel = opening ? u('thumbActionOpening') : u('thumbActionOpen');
    setThumbActionButton(item.eyeBtn, eyeState, eyeLabel, opening ? 'loader' : 'eye', opening);
  }

  function updateThumbActionVisibility(item) {
    if (!item?.root) return;
    const visible = state.thumbActionsEnabled && (thumbActionIsTouch() || state.thumbActionHoverTarget === item.target);
    if (item.root.classList.contains('is-visible') !== visible) item.root.classList.toggle('is-visible', visible);
  }

  function updateThumbActionStates() {
    if (!state.thumbActionsEnabled) return;
    for (const item of state.thumbActionItems.values()) {
      updateThumbActionItemState(item);
      updateThumbActionVisibility(item);
    }
  }

  function positionThumbActionItem(item, rect, visible = null) {
    if (!item?.root) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const { size, width, inset } = thumbActionMetrics();
    let left = rect.left + inset;
    let top = rect.bottom - inset - size;
    if (rect.width >= width + inset + 2) left = Math.min(left, rect.right - 2 - width);
    if (rect.height >= size + inset + 2) top = Math.max(top, rect.top + 2);
    left = Math.min(Math.max(2, left), Math.max(2, vw - width - 2));
    top = Math.min(Math.max(2, top), Math.max(2, vh - size - 2));
    if (visible && pickerRectIsClipped(rect, visible)) {
      const pad = PICKER_VISIBLE_CLAMP_PAD;
      const minLeft = visible.left + pad;
      const maxLeft = Math.max(minLeft, visible.right - pad - width);
      const minTop = visible.top + pad;
      const maxTop = Math.max(minTop, visible.bottom - pad - size);
      left = Math.min(Math.max(left, minLeft), maxLeft);
      top = Math.min(Math.max(top, minTop), maxTop);
    }
    item.root.style.setProperty('left', left + 'px', 'important');
    item.root.style.setProperty('top', top + 'px', 'important');
  }

  function syncThumbActionPositions() {
    if (!state.thumbActionsEnabled) return;
    for (const [target, item] of Array.from(state.thumbActionItems.entries())) {
      if (!target.isConnected || !item?.root?.isConnected) {
        removeThumbActionItem(target);
        continue;
      }
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) {
        removeThumbActionItem(target);
        continue;
      }
      positionThumbActionItem(item, geometry.raw, geometry.ancestor);
    }
    maybeRemoveThumbActionOverlay();
  }

  function refreshThumbActions() {
    if (state.thumbActionRefreshTimer) {
      clearTimeout(state.thumbActionRefreshTimer);
      state.thumbActionRefreshTimer = null;
    }
    if (!state.thumbActionsEnabled) {
      clearThumbActions();
      return;
    }
    ensureThumbActionStyle();
    const seenTargets = new Set();
    const scanAnchor = (anchor, kind) => {
      const id = kind === 'novel' ? novelIdFromUrl(anchor.href) : artworkIdFromUrl(anchor.href);
      if (!id) return;
      const target = pickerThumbnailTarget(anchor);
      if (!target || !target.isConnected || seenTargets.has(target)) return;
      const geometry = pickerTargetVisibleGeometry(target);
      if (!geometry) return;
      seenTargets.add(target);
      const item = ensureThumbActionItem(target, anchor, kind, id);
      item.anchor = anchor;
      item.kind = kind;
      item.id = String(id);
      item.key = thumbActionReviewKey(kind, id);
      item.target = target;
      item.root.__pudThumbTarget = target;
      positionThumbActionItem(item, geometry.raw, geometry.ancestor);
    };
    for (const anchor of document.querySelectorAll('a[href*="/artworks/"]')) scanAnchor(anchor, 'artwork');
    for (const anchor of document.querySelectorAll('a[href*="/novel/"]')) scanAnchor(anchor, 'novel');
    for (const target of Array.from(state.thumbActionItems.keys())) {
      if (!target.isConnected || !seenTargets.has(target)) removeThumbActionItem(target);
    }
    if (state.thumbActionHoverTarget && !state.thumbActionItems.has(state.thumbActionHoverTarget)) {
      state.thumbActionHoverTarget = null;
    }
    for (const item of state.thumbActionItems.values()) {
      updateThumbActionItemState(item);
      updateThumbActionVisibility(item);
    }
    maybeRemoveThumbActionOverlay();
  }

  function scheduleThumbActionsRefresh(delay = 0) {
    if (!state.thumbActionsEnabled) return;
    if (state.thumbActionRefreshTimer) clearTimeout(state.thumbActionRefreshTimer);
    state.thumbActionRefreshTimer = setTimeout(() => {
      state.thumbActionRefreshTimer = null;
      if (state.thumbActionsEnabled) refreshThumbActions();
    }, delay);
  }

  function thumbActionTargetFromNode(node) {
    if (!(node instanceof Element)) return null;
    const ownRoot = node.closest('[data-pud-thumb-actions]');
    if (ownRoot) {
      const target = ownRoot.__pudThumbTarget || null;
      return target && state.thumbActionItems.has(target) ? target : null;
    }
    const picked = pickerAnchorFromTarget(node);
    if (!picked) return null;
    return pickerThumbnailTarget(picked.anchor);
  }

  function setThumbActionHoverTarget(next) {
    const target = next && state.thumbActionItems.has(next) ? next : null;
    if (state.thumbActionHoverTarget === target) return;
    state.thumbActionHoverTarget = target;
    for (const item of state.thumbActionItems.values()) updateThumbActionVisibility(item);
  }

  function thumbActionVisualEventRefresh(event) {
    if (!state.thumbActionsEnabled) return;
    const target = event.target;
    if (!(target instanceof Element) || isPickerOwnNode(target)) return;
    scheduleThumbActionsRefresh(120);
  }

  function bindThumbActionObservers() {
    if (!state.thumbActionScrollBound) {
      state.thumbActionScrollBound = true;
      state.thumbActionOnScroll = () => {
        if (!state.thumbActionsEnabled) return;
        syncThumbActionPositions();
        scheduleThumbActionsRefresh(120);
      };
      state.thumbActionOnResize = () => {
        if (!state.thumbActionsEnabled) return;
        syncThumbActionPositions();
        scheduleThumbActionsRefresh(120);
      };
      state.thumbActionOnTransitionEnd = thumbActionVisualEventRefresh;
      state.thumbActionOnAnimationEnd = thumbActionVisualEventRefresh;
      window.addEventListener('scroll', state.thumbActionOnScroll, true);
      window.addEventListener('resize', state.thumbActionOnResize, { passive: true });
      document.addEventListener('transitionend', state.thumbActionOnTransitionEnd, true);
      document.addEventListener('animationend', state.thumbActionOnAnimationEnd, true);
    }
    if (!state.thumbActionMutationObserver && document.body) {
      state.thumbActionMutationObserver = new MutationObserver((records) => {
        if (!state.thumbActionsEnabled) return;
        if (records.every(isPickerOwnMutation)) return;
        scheduleThumbActionsRefresh(120);
      });
      state.thumbActionMutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: OVERLAY_OBSERVED_ATTRIBUTES,
      });
    }
  }

  function unbindThumbActionObservers() {
    if (state.thumbActionScrollBound) {
      if (state.thumbActionOnScroll) window.removeEventListener('scroll', state.thumbActionOnScroll, true);
      if (state.thumbActionOnResize) window.removeEventListener('resize', state.thumbActionOnResize);
      if (state.thumbActionOnTransitionEnd) document.removeEventListener('transitionend', state.thumbActionOnTransitionEnd, true);
      if (state.thumbActionOnAnimationEnd) document.removeEventListener('animationend', state.thumbActionOnAnimationEnd, true);
      state.thumbActionOnScroll = null;
      state.thumbActionOnResize = null;
      state.thumbActionOnTransitionEnd = null;
      state.thumbActionOnAnimationEnd = null;
      state.thumbActionScrollBound = false;
    }
    if (state.thumbActionMutationObserver) {
      state.thumbActionMutationObserver.disconnect();
      state.thumbActionMutationObserver = null;
    }
  }

  function clearThumbActions() {
    if (state.thumbActionRefreshTimer) {
      clearTimeout(state.thumbActionRefreshTimer);
      state.thumbActionRefreshTimer = null;
    }
    for (const target of Array.from(state.thumbActionItems.keys())) {
      const item = state.thumbActionItems.get(target);
      if (item?.root) {
        item.root.remove();
        item.root.__pudThumbTarget = null;
      }
    }
    state.thumbActionItems.clear();
    state.thumbActionHoverTarget = null;
    if (state.thumbActionOverlay) {
      state.thumbActionOverlay.remove();
      state.thumbActionOverlay = null;
    }
    removeThumbActionStyle();
    unbindThumbActionObservers();
  }

  function buildTempPreviewItems(tasks) {
    const list = Array.isArray(tasks) ? tasks : [];
    return list
      .filter((task) => task && task.url)
      .map((task) => ({
        ...task,
        uiKey: `pud-temp-${++uiTempItemKeySeq}`,
        previewUrl: task.thumbnailUrl || task.url,
        blob: null,
        blobUrl: '',
        selected: false,
        status: 'pending',
        lastError: null,
        bookmarkError: null,
        addedAt: Date.now(),
        tempPreview: true,
      }));
  }

  async function handleThumbActionOpen(item) {
    if (!item) return;
    const { kind, id, key } = item;
    if (state.thumbActionOpening.has(key)) return;
    state.thumbActionOpening.add(key);
    updateThumbActionStates();
    const requestId = ++ui.tempPreviewRequest;
    const rawKey = kind === 'novel' ? novelReviewKey(id) : String(id);
    const opener = item.eyeBtn || null;
    try {
      const tasks = kind === 'novel' ? await getNovelTasks(id) : await getArtworkTasks(id);
      if (requestId !== ui.tempPreviewRequest) return;
      const items = buildTempPreviewItems(tasks);
      if (!items.length) {
        log(t('logThumbOpenFailed', { id: rawKey }), 'warning');
        return;
      }
      uiOpenTempPreview(items, opener);
    } catch (error) {
      if (requestId === ui.tempPreviewRequest) {
        log(t('logThumbOpenFailed', { id: rawKey }), 'error');
      }
    } finally {
      state.thumbActionOpening.delete(key);
      updateThumbActionStates();
    }
  }

  function handleThumbActionAdd(item) {
    if (!item) return;
    if (state.pickerReading.has(item.key)) return;
    const pending = item.kind === 'novel' ? togglePickedNovel(item.id) : togglePickedArtwork(item.id);
    updateThumbActionStates();
    Promise.resolve(pending).then(() => updateThumbActionStates(), () => updateThumbActionStates());
  }

  function installThumbActions() {
    if (ui.thumbActionsInstalled) return;
    ui.thumbActionsInstalled = true;
    document.addEventListener('pointerover', (event) => {
      if (!state.thumbActionsEnabled) return;
      if (thumbActionIsTouch()) return;
      const raw = thumbActionTargetFromNode(event.target);
      if (raw && !state.thumbActionItems.has(raw)) refreshThumbActions();
      setThumbActionHoverTarget(raw);
    }, true);
    document.addEventListener('pointerout', (event) => {
      if (!state.thumbActionsEnabled) return;
      if (thumbActionIsTouch()) return;
      const raw = thumbActionTargetFromNode(event.relatedTarget);
      if (raw && !state.thumbActionItems.has(raw)) refreshThumbActions();
      setThumbActionHoverTarget(raw);
    }, true);
    document.addEventListener('click', (event) => {
      if (!state.thumbActionsEnabled) return;
      const button = event.target instanceof Element ? event.target.closest('[data-pud-thumb-action]') : null;
      if (!button || !button.closest('[data-pud-thumb-actions-overlay]')) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (button.disabled) return;
      const root = button.closest('[data-pud-thumb-actions]');
      const target = root && root.__pudThumbTarget ? root.__pudThumbTarget : null;
      const item = target ? state.thumbActionItems.get(target) : null;
      if (!item) return;
      const action = button.getAttribute('data-pud-thumb-action');
      if (action === 'add') handleThumbActionAdd(item);
      else if (action === 'open') handleThumbActionOpen(item);
    }, true);
    if (typeof window.matchMedia === 'function') {
      const queries = ['(hover: none)', '(pointer: coarse)'];
      for (const query of queries) {
        try {
          const media = window.matchMedia(query);
          const onChange = () => {
            if (!state.thumbActionsEnabled) return;
            refreshThumbActions();
          };
          if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
          else if (typeof media.addListener === 'function') media.addListener(onChange);
        } catch { /* ignore */ }
      }
    }
  }

  function boot() {
    bindThemeMedia();
    uiBindPanelHotkey();
    uiBindPickerHotkey();
    uiBindPanelViewport();
    if (!ui.pickerInstalled) {
      installArtworkPicker();
      ui.pickerInstalled = true;
    }
    if (!ui.thumbActionsInstalled) {
      installThumbActions();
      ui.thumbActionsInstalled = true;
    }
    if (state.thumbActionsEnabled) {
      bindThumbActionObservers();
      refreshThumbActions();
    }
    if (document.body && state.observerBody !== document.body) {
      if (state.observer) state.observer.disconnect();
      state.observerBody = document.body;
      state.observer = new MutationObserver(() => {
        if (!document.getElementById('pud-root')) {
          mountPanel();
        }
      });
      state.observer.observe(document.body, { childList: true });
    }
    mountPanel();
  }


  const UI_CSS = `:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  display: block;
  pointer-events: none;
  color-scheme: light;
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans", "Helvetica Neue", sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --bg-window: #ffffff;
  --bg-subtle: #f5f5f7;
  --bg-inset: #f0f0f3;
  --bg-hover: #e9e9ed;
  --bg-active: #dfdfe5;
  --border: #d2d2d7;
  --border-subtle: #e7e7ec;
  --border-strong: #aeaeb5;
  --text: #1d1d1f;
  --text-2: #515154;
  --text-3: #6e6e73;
  --accent: #0a66d8;
  --accent-hover: #0756b8;
  --accent-fill: #0a66d8;
  --accent-fill-hover: #0756b8;
  --on-accent: #ffffff;
  --accent-soft: #e8f2ff;
  --accent-soft-border: #b8d4fa;
  --success: #176b36;
  --success-bg: #e7f5eb;
  --warning: #7a4a00;
  --warning-bg: #fff2d6;
  --danger: #b42318;
  --danger-bg: #fdecea;
  --danger-fill: #b42318;
  --danger-fill-hover: #951a12;
  --thumb-bg: #ebebef;
  --seg-active: #ffffff;
  --overlay: rgba(0, 0, 0, 0.36);
  --focus: #0a66d8;
  --shadow-window: 0 16px 40px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.08);
  --shadow-dialog: 0 24px 64px rgba(0, 0, 0, 0.22), 0 2px 10px rgba(0, 0, 0, 0.1);
  --hover-zoom-bg: rgba(255, 255, 255, 0.82);
  --hover-zoom-border: rgba(255, 255, 255, 0.6);
  --hover-zoom-shadow: 0 18px 44px rgba(0, 0, 0, 0.18), 0 2px 8px rgba(0, 0, 0, 0.08);
  --scroll-thumb: #b9b9c2;
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.45;
  text-align: start;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

@media (prefers-color-scheme: dark) {
  :host(:not([data-pud-theme="light"])) {
    color-scheme: dark;
    --bg-window: #1c1c1e;
    --bg-subtle: #242426;
    --bg-inset: #151517;
    --bg-hover: #2c2c2f;
    --bg-active: #343438;
    --border: #3a3a3d;
    --border-subtle: #2b2b2e;
    --border-strong: #5c5c61;
    --text: #f5f5f7;
    --text-2: #c7c7cc;
    --text-3: #98989f;
    --accent: #6baeff;
    --accent-hover: #89c0ff;
    --accent-fill: #1769d2;
    --accent-fill-hover: #2a78df;
    --on-accent: #ffffff;
    --accent-soft: #142b46;
    --accent-soft-border: #27527e;
    --success: #6fd894;
    --success-bg: #153321;
    --warning: #f0c36b;
    --warning-bg: #3b2b12;
    --danger: #ff8f86;
    --danger-bg: #3a1b1a;
    --danger-fill: #b84038;
    --danger-fill-hover: #ca4a42;
    --thumb-bg: #151517;
    --seg-active: #353538;
    --overlay: rgba(0, 0, 0, 0.64);
    --focus: #6baeff;
    --shadow-window: 0 18px 46px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.28);
    --shadow-dialog: 0 28px 72px rgba(0, 0, 0, 0.62), 0 2px 10px rgba(0, 0, 0, 0.32);
    --hover-zoom-bg: rgba(28, 28, 30, 0.82);
    --hover-zoom-border: rgba(255, 255, 255, 0.12);
    --hover-zoom-shadow: 0 22px 54px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.3);
    --scroll-thumb: #505057;
  }
}

:host([data-pud-theme="dark"]) {
  color-scheme: dark;
  --bg-window: #1c1c1e;
  --bg-subtle: #242426;
  --bg-inset: #151517;
  --bg-hover: #2c2c2f;
  --bg-active: #343438;
  --border: #3a3a3d;
  --border-subtle: #2b2b2e;
  --border-strong: #5c5c61;
  --text: #f5f5f7;
  --text-2: #c7c7cc;
  --text-3: #98989f;
  --accent: #6baeff;
  --accent-hover: #89c0ff;
  --accent-fill: #1769d2;
  --accent-fill-hover: #2a78df;
  --on-accent: #ffffff;
  --accent-soft: #142b46;
  --accent-soft-border: #27527e;
  --success: #6fd894;
  --success-bg: #153321;
  --warning: #f0c36b;
  --warning-bg: #3b2b12;
  --danger: #ff8f86;
  --danger-bg: #3a1b1a;
  --danger-fill: #b84038;
  --danger-fill-hover: #ca4a42;
  --thumb-bg: #151517;
  --seg-active: #353538;
  --overlay: rgba(0, 0, 0, 0.64);
  --focus: #6baeff;
  --shadow-window: 0 18px 46px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.28);
  --shadow-dialog: 0 28px 72px rgba(0, 0, 0, 0.62), 0 2px 10px rgba(0, 0, 0, 0.32);
  --hover-zoom-bg: rgba(28, 28, 30, 0.82);
  --hover-zoom-border: rgba(255, 255, 255, 0.12);
  --hover-zoom-shadow: 0 22px 54px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.3);
  --scroll-thumb: #505057;
}


*,
*::before,
*::after {
  box-sizing: border-box;
}

[hidden] {
  display: none !important;
}

.pud-layer {
  pointer-events: none;
  touch-action: none;
}

button,
input,
select,
textarea {
  margin: 0;
  color: inherit;
  font: inherit;
}

button {
  /* Safari keeps native buttonface colours unless all UA button styling is
     cleared first. Every button in the shadow uses an explicit layout class. */
  all: unset;
  appearance: none;
  -webkit-appearance: none;
  box-sizing: border-box;
}

.sr-only {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
}

.icon {
  display: inline-block;
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: middle;
}

.icon.is-spinning {
  animation: pud-spin 1s linear infinite;
}

@keyframes pud-spin {
  to {
    transform: rotate(360deg);
  }
}

/* Shared controls */

.btn,
.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.btn--md {
  height: 36px;
  padding: 0 14px;
  font-size: 12.5px;
  font-weight: 600;
}

.btn--sm {
  gap: 5px;
  height: 28px;
  padding: 0 8px;
  font-size: 11.5px;
}

.btn--primary {
  border-color: transparent;
  background: var(--accent-fill);
  color: var(--on-accent);
}

.btn--primary:hover:not(:disabled) {
  background: var(--accent-fill-hover);
}

.btn--primary:active:not(:disabled) {
  background: var(--accent-fill-hover);
  filter: brightness(0.94);
}

.btn--secondary {
  border-color: var(--border);
  background: var(--bg-window);
  color: var(--text);
}

.btn--secondary:hover:not(:disabled),
.btn--secondary[aria-expanded="true"] {
  border-color: var(--border-strong);
  background: var(--bg-hover);
}

.btn--subtle {
  border-color: var(--border);
  background: var(--bg-subtle);
  color: var(--text);
}

.btn--subtle:hover:not(:disabled) {
  border-color: var(--border-strong);
  background: var(--bg-hover);
}

.btn--secondary:active:not(:disabled),
.btn--subtle:active:not(:disabled) {
  background: var(--bg-active);
}

.btn--ghost {
  color: var(--text-2);
}

.btn--ghost:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text);
}

.btn--ghost:active:not(:disabled) {
  background: var(--bg-active);
  color: var(--text);
}

.btn--text {
  height: 28px;
  gap: 4px;
  padding: 0 6px;
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 550;
}

.btn--text:hover:not(:disabled) {
  background: var(--accent-soft);
  color: var(--accent-hover);
}

.btn--text:active:not(:disabled) {
  background: var(--accent-soft);
  filter: brightness(0.96);
}

.btn--danger {
  border-color: transparent;
  background: var(--danger-fill);
  color: #ffffff;
  font-weight: 600;
}

.btn--danger:hover:not(:disabled) {
  background: var(--danger-fill-hover);
}

.btn--danger:active:not(:disabled) {
  filter: brightness(0.92);
}

.btn--danger-ghost {
  color: var(--danger);
}

.btn--danger-ghost:hover:not(:disabled) {
  background: var(--danger-bg);
  color: var(--danger);
}

.btn--danger-ghost:active:not(:disabled) {
  background: var(--danger-bg);
  filter: brightness(0.95);
}

.icon-button {
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--text-2);
}

.icon-button:hover:not(:disabled) {
  background: var(--bg-hover);
  color: var(--text);
}

.icon-button:active:not(:disabled) {
  background: var(--bg-active);
}

.btn:disabled,
.icon-button:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.btn:focus-visible,
.icon-button:focus-visible,
.settings-btn:focus-visible,
.rail-item:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.btn.is-pressed,
.btn[aria-pressed="true"] {
  border-color: var(--accent-soft-border);
  background: var(--accent-soft);
  color: var(--accent);
}

.brand-mark {
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 6px;
  background: var(--text);
  color: var(--bg-window);
}

.brand-mark .icon {
  width: 15px;
  height: 15px;
  stroke-width: 1.9;
}

.text-input,
.select-control,
.number-input,
.date-input {
  height: 32px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-inset);
  color: var(--text);
  font-size: 12px;
  line-height: 1.2;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.text-input:hover,
.select-control:hover,
.number-input:hover,
.date-input:hover {
  border-color: var(--border-strong);
}

.text-input:focus-visible,
.select-control:focus-visible,
.number-input:focus-visible,
.date-input:focus-visible,
.input-check:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.text-input,
.number-input,
.date-input {
  width: 100%;
  padding: 0 9px;
}

.text-input::placeholder,
.number-input::placeholder {
  color: var(--text-3);
  opacity: 1;
}

.select-control {
  appearance: none;
  -webkit-appearance: none;
  max-width: 100%;
  padding: 0 28px 0 9px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236E6E73' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 7px center;
  background-size: 14px;
  cursor: pointer;
}

.input-check {
  appearance: none;
  -webkit-appearance: none;
  display: inline-grid;
  flex: none;
  place-items: center;
  width: 16px;
  height: 16px;
  margin: 0;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background-color: var(--bg-window);
  background-position: center;
  background-repeat: no-repeat;
  background-size: 13px 13px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease;
}

.input-check:checked {
  border-color: var(--accent-fill);
  background-color: var(--accent-fill);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12 4.5 4.5L19 7'/%3E%3C/svg%3E");
}

.input-check:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.helper {
  margin: 0;
  color: var(--text-3);
  font-size: 10.5px;
  line-height: 1.5;
}

code,
.token {
  font-family: var(--font-mono);
  font-size: 0.94em;
}

/* Floating main panel */

.floating-panel {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  width: min(392px, calc(100% - 32px));
  max-height: calc(100% - 32px);
  overflow: hidden;
  pointer-events: auto;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: var(--shadow-window);
}

.floating-panel[data-corner="tl"] {
  left: 16px;
  top: 16px;
  right: auto;
  bottom: auto;
}

.floating-panel[data-corner="tr"] {
  right: 16px;
  top: 16px;
  left: auto;
  bottom: auto;
}

.floating-panel[data-corner="bl"] {
  left: 16px;
  bottom: 16px;
  right: auto;
  top: auto;
}

.floating-panel[data-corner="br"] {
  right: 16px;
  bottom: 16px;
  left: auto;
  top: auto;
}

.floating-panel.is-dragging,
.floating-panel.is-snapping {
  will-change: transform;
}

.panel-header {
  display: flex;
  align-items: center;
  flex: none;
  gap: 9px;
  height: 48px;
  padding: 0 8px 0 14px;
  border-bottom: 1px solid var(--border-subtle);
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}

.floating-panel.is-dragging .panel-header {
  cursor: grabbing;
}

.panel-brand {
  min-width: 0;
  flex: 1;
}

.panel-title {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
}

.panel-title strong {
  overflow: hidden;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  letter-spacing: -0.012em;
  text-overflow: ellipsis;
}

.panel-version {
  flex: none;
  color: var(--text-3);
  font-size: 10.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.panel-scroll {
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 12px 16px 10px;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.panel-scroll::-webkit-scrollbar,
.grid-viewport::-webkit-scrollbar,
.inspector-scroll::-webkit-scrollbar,
.log-body::-webkit-scrollbar,
.thumb-rail::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.panel-scroll::-webkit-scrollbar-thumb,
.grid-viewport::-webkit-scrollbar-thumb,
.inspector-scroll::-webkit-scrollbar-thumb,
.log-body::-webkit-scrollbar-thumb,
.thumb-rail::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 8px;
  background: var(--scroll-thumb);
  background-clip: content-box;
}

.primary-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.collect-row {
  display: flex;
  gap: 8px;
}

.collect-btn {
  flex: 1;
  justify-content: flex-start;
  height: 36px;
  padding: 0 12px;
}

.collect-btn .collect-label {
  overflow: hidden;
  text-overflow: ellipsis;
}

.picker-btn {
  width: 36px;
  height: 36px;
  padding: 0;
  flex: none;
}

.quick-row {
  display: flex;
  gap: 8px;
}

.quick-btn {
  flex: 1 1 0;
  min-width: 0;
  height: 32px;
  gap: 6px;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 550;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.quick-btn .icon {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--text-3);
}

.quick-btn span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.quick-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.auto-collect-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.auto-collect-btn {
  width: 100%;
  justify-content: flex-start;
  height: 32px;
  padding: 0 12px;
  gap: 6px;
  font-size: 12px;
  font-weight: 550;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.auto-collect-btn .icon {
  width: 14px;
  height: 14px;
  color: var(--text-3);
}

.auto-collect-btn[aria-pressed="true"] .icon {
  color: var(--accent);
}

.auto-collect-btn:active {
  transform: scale(0.97);
}

.auto-collect-btn .auto-collect-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.auto-collect-status {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 2px;
  color: var(--text-2);
  font-size: 11px;
  line-height: 16px;
}

.auto-collect-status .icon {
  width: 13px;
  height: 13px;
  color: var(--accent);
}

.save-all {
  width: 100%;
}

.save-all .icon {
  margin-top: -1px;
}

.mode-bar {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 8px;
  padding: 7px 9px;
  border: 1px solid var(--accent-soft-border);
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 11px;
  line-height: 16px;
}

.mode-bar .icon {
  width: 14px;
  height: 14px;
  margin-top: 1px;
}

.reading-note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: var(--text-2);
  font-size: 11px;
  line-height: 16px;
}

.reading-note .icon {
  width: 13px;
  height: 13px;
}

.task-well {
  margin-top: 12px;
  padding: 11px 12px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-subtle);
}

.task-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.task-title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.section-label {
  color: var(--text);
  font-size: 12.5px;
  font-weight: 650;
  line-height: 18px;
}

.state-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 20px;
  padding: 0 7px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-window);
  color: var(--text-2);
  font-size: 10px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
}

.state-pill::before {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--text-3);
  content: "";
}

.state-pill--active {
  color: var(--accent);
}

.state-pill--active::before {
  background: var(--accent);
}

.state-pill--paused {
  border-color: var(--border);
  color: var(--text-2);
}

.state-pill--paused::before {
  border-radius: 1px;
  background: var(--warning);
  box-shadow: 3px 0 0 var(--warning);
  transform: translateX(-1.5px);
}

.pause-button {
  flex: none;
  height: 26px;
  padding: 0 6px;
}

.retry-failed-button {
  flex: none;
  height: 26px;
  padding: 0 6px;
  white-space: nowrap;
}

.progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  color: var(--text-2);
  font-size: 11px;
  line-height: 16px;
}

.progress-head strong {
  color: var(--text);
  font-size: 12.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.progress-track {
  position: relative;
  height: 6px;
  margin-top: 5px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--bg-inset);
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--accent);
  transition: width 180ms ease;
}

.task-note {
  margin: 7px 0 0;
  color: var(--warning);
  font-size: 10.5px;
  line-height: 15px;
}

.task-metrics {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border-subtle);
}

.metric-group {
  display: flex;
  align-items: baseline;
  gap: 7px;
  min-width: 0;
}

.metric-key {
  flex: none;
  width: 48px;
  color: var(--text-3);
  font-size: 10.5px;
  line-height: 17px;
}

.metric-values {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 1px 9px;
  min-width: 0;
}

.metric {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 17px;
  white-space: nowrap;
}

.metric strong {
  color: var(--text);
  font-size: 11.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.metric--danger strong,
.metric--danger {
  color: var(--danger);
}

.metric--success strong {
  color: var(--success);
}

.task-disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin: 9px 0 0;
  color: var(--text-3);
  font-size: 10px;
  line-height: 15px;
}

.task-disclaimer .icon {
  width: 12px;
  height: 12px;
  margin-top: 1px;
}

.review-block {
  margin-top: 14px;
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 26px;
}

.section-heading .count {
  color: var(--text-3);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.section-heading .heading-spacer {
  flex: 1;
}

.thumb-rail {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
  padding: 1px 1px 4px;
  overflow-x: auto;
  overscroll-behavior: contain;
  touch-action: pan-x;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.rail-item {
  position: relative;
  display: block;
  flex: none;
  width: 46px;
  height: 46px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--thumb-bg);
  cursor: pointer;
  transition: border-color 140ms ease;
}

.rail-item:hover {
  border-color: var(--border-strong);
}

.rail-item:active {
  background: var(--bg-active);
}

.rail-item img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.rail-state {
  position: absolute;
  right: 2px;
  bottom: 2px;
  width: 9px;
  height: 9px;
  border: 2px solid var(--bg-window);
  border-radius: 50%;
  background: var(--text-3);
}

.rail-state.is-saved {
  background: var(--success);
}

.rail-state.is-active {
  background: var(--accent);
}

.rail-state.is-error {
  background: var(--danger);
}

.rail-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  margin-top: 6px;
  padding: 7px 10px;
  border: 1px dashed var(--border);
  border-radius: 7px;
  color: var(--text-3);
  font-size: 11px;
  line-height: 16px;
}

.rail-empty .icon {
  width: 15px;
  height: 15px;
}

/* Main panel footer */

.panel-footer {
  flex: none;
  padding: 8px 12px 10px;
  border-top: 1px solid var(--border-subtle);
}

.settings-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 36px;
  padding: 0 9px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-size: 12.5px;
  font-weight: 550;
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.settings-btn:hover {
  background: var(--bg-hover);
  color: var(--text);
}

.settings-btn:active {
  background: var(--bg-active);
  transform: scale(0.985);
}

.settings-btn > .icon:first-child {
  width: 16px;
  height: 16px;
  color: var(--text-3);
}

.settings-btn span {
  flex: 1;
  min-width: 0;
}

.settings-chevron {
  width: 14px !important;
  height: 14px !important;
  color: var(--text-3);
}

.setting-checks {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
  color: var(--text);
  font-size: 11.5px;
  line-height: 17px;
  cursor: pointer;
}

.check-row--nested {
  margin-left: 22px;
}

.switch {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  width: 38px;
  height: 22px;
  cursor: pointer;
}

.switch-input {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.switch-track {
  position: relative;
  width: 38px;
  height: 22px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-inset);
  transition: background-color 180ms ease, border-color 180ms ease;
}

.switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--bg-window);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.22);
  transition: transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.switch-input:checked + .switch-track {
  border-color: transparent;
  background: var(--accent-fill);
}

.switch-input:checked + .switch-track .switch-thumb {
  transform: translateX(16px);
}

.switch-input:focus-visible + .switch-track {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.switch:active .switch-input:not(:checked) + .switch-track .switch-thumb {
  transform: scale(0.9);
}

.switch:active .switch-input:checked + .switch-track .switch-thumb {
  transform: translateX(16px) scale(0.9);
}

@media (prefers-contrast: more) {
  .switch-track {
    border-color: var(--border-strong);
  }
}

.setting-helper {
  margin: 0 0 0 24px;
}

.setting-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.setting-field-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.setting-field-top label,
.setting-field > label {
  color: var(--text);
  font-size: 11.5px;
  font-weight: 500;
}

.setting-field-top .select-control {
  width: 82px;
  height: 28px;
  font-size: 11.5px;
}

.setting-field--hotkey .setting-field-top {
  flex-wrap: wrap;
  row-gap: 6px;
}

.hotkey-control {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin-left: auto;
  min-width: 0;
}

.hotkey-recorder {
  min-width: 96px;
  font-variant-numeric: tabular-nums;
}

.hotkey-recorder.is-recording {
  border-color: var(--accent-soft-border);
  background: var(--accent-soft);
  color: var(--accent);
}

.hotkey-error {
  color: var(--danger);
}

@media (prefers-contrast: more) {
  .hotkey-recorder.is-recording {
    border-color: var(--accent);
  }
  .hotkey-error {
    color: var(--text);
    font-weight: 600;
  }
}

.setting-field .text-input {
  height: 30px;
  font-family: var(--font-mono);
  font-size: 11px;
}

.token-list {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 6px;
  margin-top: 1px;
  color: var(--text-3);
  font-size: 10px;
  line-height: 16px;
}

.token {
  padding: 0 3px;
  border: 1px solid var(--border-subtle);
  border-radius: 3px;
  background: var(--bg-subtle);
  color: var(--text-2);
  font-size: 9.5px;
}

/* Settings dialog */

.settings-overlay {
  z-index: 35;
}

.settings-dialog {
  display: flex;
  flex-direction: column;
  width: min(580px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-window);
  background: color-mix(in srgb, var(--bg-window) 88%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
}

.settings-header {
  display: flex;
  align-items: center;
  flex: none;
  gap: 10px;
  min-height: 54px;
  padding: 8px 10px 8px 20px;
  border-bottom: 1px solid var(--border-subtle);
}

.settings-header h2 {
  flex: none;
  margin: 0;
  color: var(--text);
  font-size: 17px;
  font-weight: 650;
  line-height: 24px;
  letter-spacing: -0.018em;
}

.settings-tabs {
  margin-left: auto;
}

.settings-close {
  flex: none;
}

.settings-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.settings-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 18px 20px 22px;
}

.settings-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.settings-group + .settings-group {
  padding-top: 16px;
  border-top: 1px solid var(--border-subtle);
}

.settings-group-title {
  margin: 0;
  color: var(--text-3);
  font-size: 11px;
  font-weight: 650;
  line-height: 16px;
  letter-spacing: 0.04em;
}

.settings-panel .check-row {
  min-height: 26px;
  gap: 9px;
  font-size: 12.5px;
  line-height: 19px;
}

.settings-panel .setting-helper {
  margin-left: 25px;
}

.settings-panel .setting-field {
  gap: 7px;
}

.settings-panel .setting-field-top label,
.settings-panel .setting-field > label {
  font-size: 12.5px;
  font-weight: 550;
}

.settings-panel .setting-field-top .select-control {
  width: 96px;
  height: 32px;
  font-size: 12px;
}

.settings-panel #ui-setting-auto-collect-limit {
  width: 112px;
}

.settings-panel #ui-setting-ugoira-mode {
  width: 172px;
}

.settings-panel #ui-setting-download-size {
  width: 184px;
}

.settings-panel #ui-setting-ugoira-gif-max-size {
  width: 112px;
}

.settings-panel #ui-setting-theme {
  width: 148px;
}

.settings-panel #ui-setting-language {
  width: 156px;
}

.settings-panel .settings-group .template-preview {
  margin-top: 2px;
}

.settings-panel .setting-field .text-input {
  height: 34px;
  font-family: var(--font-mono);
  font-size: 12px;
}

.settings-panel .helper {
  font-size: 11px;
  line-height: 1.5;
}

.template-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 4px;
  color: var(--text-2);
}

.template-preview code {
  color: var(--text);
  font-size: 11px;
  overflow-wrap: anywhere;
}

.settings-panel .token-list {
  gap: 4px 8px;
  font-size: 10.5px;
  line-height: 17px;
}

.settings-panel .token {
  font-size: 10px;
}

.settings-panel--log {
  height: min(440px, calc(100vh - 150px));
  min-height: 220px;
  gap: 8px;
}

.settings-panel--log .log-body {
  flex: 1;
  max-height: none;
  min-height: 0;
  border-radius: 8px;
}

.settings-panel--log .log-entry {
  padding: 7px 10px;
  font-size: 11px;
  line-height: 16.5px;
}

.settings-panel--log .log-actions {
  margin-bottom: 0;
}

.settings-panel--log .btn {
  height: 30px;
  font-size: 12px;
}

.settings-dialog .btn,
.settings-dialog .icon-button {
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.settings-dialog .tab {
  transition: background-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.settings-dialog .btn:active:not(:disabled),
.settings-dialog .tab:active,
.settings-dialog .icon-button:active:not(:disabled) {
  transform: scale(0.97);
}

/* Add-by-ID dialog */

.id-overlay {
  z-index: 34;
}

.id-dialog {
  display: flex;
  flex-direction: column;
  width: min(460px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-window);
  background: color-mix(in srgb, var(--bg-window) 88%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
}

.id-header {
  padding: 16px 20px 0;
}

.id-header h2 {
  margin: 0;
  color: var(--text);
  font-size: 17px;
  font-weight: 650;
  line-height: 24px;
  letter-spacing: -0.018em;
}

.id-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 8px 20px 0;
}

.id-desc {
  margin: 0;
  color: var(--text-2);
  font-size: 12px;
  line-height: 18px;
}

.id-textarea {
  width: 100%;
  min-height: 148px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-inset);
  color: var(--text);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 18px;
  resize: vertical;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.id-textarea::placeholder {
  color: var(--text-3);
  opacity: 1;
}

.id-textarea:hover {
  border-color: var(--border-strong);
}

.id-textarea:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.id-error {
  color: var(--danger);
}

.id-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px 18px;
}

.id-dialog .btn {
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.id-dialog .btn:active:not(:disabled) {
  transform: scale(0.97);
}

/* Batch bookmark dialog */

.overlay.bookmark-overlay {
  z-index: 36;
}

.bookmark-dialog {
  display: flex;
  flex-direction: column;
  width: min(460px, 100%);
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-window);
  background: color-mix(in srgb, var(--bg-window) 88%, transparent);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
}

.bookmark-header {
  padding: 16px 20px 0;
}

.bookmark-header h2 {
  margin: 0;
  color: var(--text);
  font-size: 17px;
  font-weight: 650;
  line-height: 24px;
  letter-spacing: -0.018em;
}

.bookmark-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 8px 20px 0;
}

.bookmark-desc {
  margin: 0;
  color: var(--text-2);
  font-size: 12px;
  line-height: 18px;
}

.bookmark-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.bookmark-label {
  padding: 0;
  color: var(--text);
  font-size: 11.5px;
  font-weight: 550;
  line-height: 17px;
}

.bookmark-tags-input {
  height: 34px;
  font-size: 12px;
}

.bookmark-privacy-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.bookmark-privacy-option {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 38px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-window);
  color: var(--text);
  font-size: 11.5px;
  line-height: 17px;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.bookmark-privacy-option:hover {
  border-color: var(--border-strong);
  background: var(--bg-hover);
}

.bookmark-privacy-option:has(.input-check:checked) {
  border-color: var(--accent-soft-border);
  background: var(--accent-soft);
}

.bookmark-privacy-option:has(.input-check:focus-visible) {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.bookmark-privacy-option .input-check {
  border-radius: 50%;
}

.bookmark-privacy-option .input-check:checked {
  background-image: radial-gradient(circle, var(--on-accent) 0 3px, transparent 3.2px);
}

.bookmark-privacy-option .input-check:focus-visible {
  outline: none;
}

.bookmark-privacy-option:has(.input-check:disabled) {
  opacity: 0.55;
  cursor: not-allowed;
}

.bookmark-progress {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  padding: 8px 10px;
  border: 1px solid var(--border-subtle);
  border-radius: 8px;
  background: var(--bg-subtle);
  color: var(--text-2);
  font-size: 11.5px;
  line-height: 17px;
  font-variant-numeric: tabular-nums;
}

.bookmark-progress .icon {
  width: 14px;
  height: 14px;
  color: var(--accent);
}

.bookmark-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 20px 18px;
}

.bookmark-dialog .btn {
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease-out;
}

.bookmark-dialog .btn:active:not(:disabled) {
  transform: scale(0.97);
}

@media (prefers-contrast: more) {
  .bookmark-privacy-option {
    border-color: var(--border-strong);
  }
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .settings-dialog,
  .id-dialog,
  .bookmark-dialog {
    background: var(--bg-window);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

.log-actions {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 6px;
}

.log-body {
  max-height: 156px;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  background: var(--bg-inset);
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.log-entry {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 6px 9px;
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 15.5px;
  overflow-wrap: anywhere;
}

.log-entry + .log-entry {
  border-top: 1px solid var(--border-subtle);
}

.log-dot {
  width: 5px;
  height: 5px;
  margin-top: 5px;
  flex: none;
  border-radius: 50%;
  background: var(--text-3);
}

.log-entry[data-level="success"] .log-dot {
  background: var(--success);
}

.log-entry[data-level="error"] .log-dot {
  background: var(--danger);
}

.log-entry[data-level="info"] .log-dot {
  background: var(--accent);
}

.log-entry[data-level="warning"] .log-dot {
  background: var(--warning);
}

.log-entry[data-level="error"] {
  color: var(--danger);
}

.log-empty {
  padding: 14px 10px;
  color: var(--text-3);
  font-size: 11px;
  text-align: center;
}

.launcher {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 32px);
  height: 40px;
  padding: 0 12px 0 8px;
  pointer-events: auto;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: var(--shadow-window);
  cursor: pointer;
  transition: background-color 140ms ease;
}

.launcher[data-corner="tl"] {
  left: 16px;
  top: 16px;
  right: auto;
  bottom: auto;
}

.launcher[data-corner="tr"] {
  right: 16px;
  top: 16px;
  left: auto;
  bottom: auto;
}

.launcher[data-corner="bl"] {
  left: 16px;
  bottom: 16px;
  right: auto;
  top: auto;
}

.launcher[data-corner="br"] {
  right: 16px;
  bottom: 16px;
  left: auto;
  top: auto;
}

.launcher:hover {
  background: var(--bg-subtle);
}

.launcher:active {
  background: var(--bg-active);
}

.launcher:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.launcher .brand-mark {
  width: 26px;
  height: 26px;
}

.launcher-label {
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.launcher-meta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding-left: 8px;
  border-left: 1px solid var(--border);
  color: var(--text-2);
  font-size: 10.5px;
  white-space: nowrap;
}

.launcher-meta[data-tone="danger"] {
  color: var(--danger);
}

.launcher-meta[data-tone="accent"] {
  color: var(--accent);
}

.launcher-meta:empty {
  display: none;
}

/* Overlays */

.overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  pointer-events: auto;
  background: var(--overlay);
}

.preview-overlay {
  z-index: 30;
  padding: 16px 0;
}

.confirm-overlay {
  z-index: 40;
}

.manager-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  max-width: 1400px;
  max-height: 100%;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
  container: pud-manager / inline-size;
}

.manager-header {
  display: flex;
  align-items: center;
  flex: none;
  gap: 12px;
  min-height: 52px;
  padding: 8px 10px 8px 18px;
  border-bottom: 1px solid var(--border);
}

.manager-heading {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.manager-heading h2 {
  margin: 0;
  color: var(--text);
  font-size: 15px;
  font-weight: 650;
  line-height: 22px;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.manager-total {
  color: var(--text-3);
  font-size: 11px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.status-tabs {
  display: flex;
  min-width: 0;
  margin-left: 8px;
}

.tab-list {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--bg-inset);
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 26px;
  padding: 0 9px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--text-2);
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.tab:hover {
  color: var(--text);
  background: var(--bg-hover);
}

.tab:active {
  background: var(--bg-active);
}

.tab[aria-selected="true"] {
  background: var(--seg-active);
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.tab .tab-count {
  color: var(--text-3);
  font-size: 10.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.tab[aria-selected="true"] .tab-count {
  color: var(--text-2);
}

.tab:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 1px;
}

.manager-header .close-manager {
  margin-left: auto;
  flex: none;
}

.manager-toolbar {
  display: flex;
  align-items: center;
  flex: none;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-height: 42px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--border-subtle);
}

.tool-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1px;
  min-width: 0;
}

.tool-separator {
  width: 1px;
  height: 16px;
  margin: 0 5px;
  background: var(--border);
}

.toolbar-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-left: auto;
  min-width: 0;
}

.sort-control {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-2);
  font-size: 11px;
  white-space: nowrap;
}

.sort-control .select-control {
  width: 128px;
  height: 28px;
  padding-left: 8px;
  font-size: 11.5px;
}

.filter-toggle {
  height: 28px;
}

.filter-toggle .count-badge {
  display: inline-grid;
  place-items: center;
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--bg-inset);
  color: var(--text-2);
  font-size: 10px;
  font-weight: 650;
  line-height: 1;
}

.filter-toggle[aria-expanded="true"] .count-badge {
  background: var(--accent-fill);
  color: var(--on-accent);
}

.view-controls {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
}

.view-toggle {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--bg-inset);
}

.view-toggle .segment {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--text-2);
  font-size: 11px;
  font-weight: 550;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
}

.view-toggle .segment .icon {
  width: 13px;
  height: 13px;
}

.view-toggle .segment:hover:not([aria-pressed="true"]) {
  color: var(--text);
}

.view-toggle .segment[aria-pressed="true"] {
  background: var(--bg-window);
  color: var(--text);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}

.view-toggle .segment:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 1px;
}

.expand-all-btn {
  height: 28px;
}

.filter-summary {
  display: flex;
  align-items: center;
  flex: none;
  gap: 6px;
  min-height: 30px;
  padding: 4px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 16px;
}

.filter-summary .icon {
  width: 13px;
  height: 13px;
  color: var(--accent);
}

.filter-summary span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.manager-content {
  display: grid;
  flex: 1 1 auto;
  grid-template-columns: minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
}

.manager-content.filters-open {
  grid-template-columns: minmax(0, 1fr) 296px;
}

.grid-viewport {
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 16px;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.grid-viewport:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: -2px;
}

.thumb-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px 14px;
  align-items: start;
}

.art-group {
  grid-column: 1 / -1;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-window);
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.art-group:hover {
  border-color: var(--border-strong);
}

.group-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}

.group-toggle:hover {
  background: var(--bg-hover);
}

.group-toggle:active {
  background: var(--bg-active);
}

.group-toggle:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: -3px;
}

.group-cover {
  display: block;
  flex: none;
  width: 54px;
  height: 54px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--thumb-bg);
}

.group-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.group-info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.group-title {
  overflow: hidden;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--text-2);
  font-size: 11px;
  line-height: 16px;
}

.group-author {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-pages-count {
  flex: none;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.group-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 10px;
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 16px;
}

.group-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-weight: 550;
  white-space: nowrap;
}

.group-chip .icon {
  width: 12px;
  height: 12px;
  stroke-width: 1.9;
}

.group-chip.is-saved {
  color: var(--success);
}

.group-chip.is-active {
  color: var(--accent);
}

.group-chip.is-error {
  color: var(--danger);
}

.group-chip.is-warning {
  color: var(--warning);
}

.group-selected {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.group-selected.is-active {
  color: var(--accent);
}

.group-selected .icon {
  width: 12px;
  height: 12px;
  stroke-width: 1.9;
}

.group-chevron {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--text-3);
  transition: transform 140ms ease;
}

.group-chevron .icon {
  width: 15px;
  height: 15px;
}

.art-group.is-expanded .group-chevron {
  transform: rotate(90deg);
}

.group-pages {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  align-items: start;
  padding: 10px;
  border-top: 1px solid var(--border-subtle);
}

.art-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-window);
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.art-card:hover {
  border-color: var(--border-strong);
}

.art-card.is-selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}

.hover-zoom {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 25;
  display: flex;
  flex-direction: column;
  width: 400px;
  max-width: calc(100vw - 24px);
  overflow: hidden;
  border: 1px solid var(--hover-zoom-border);
  border-radius: 14px;
  background: var(--hover-zoom-bg);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  box-shadow: var(--hover-zoom-shadow);
  pointer-events: none;
  opacity: 0;
  transform: translateY(4px) scale(0.98);
  transform-origin: var(--hover-zoom-origin, left center);
  transition: opacity 160ms ease-out, transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.hover-zoom.is-open {
  opacity: 1;
  transform: none;
}

.hover-zoom-media {
  display: grid;
  place-items: center;
  min-height: 120px;
  background: var(--thumb-bg);
}

.hover-zoom-media img {
  display: block;
  width: 100%;
  height: auto;
  max-height: min(72vh, 560px);
  object-fit: contain;
}

.hover-zoom-caption {
  flex: none;
  padding: 8px 12px 9px;
  overflow: hidden;
  color: var(--text);
  font-size: 11.5px;
  font-weight: 550;
  line-height: 16px;
  letter-spacing: 0.005em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hover-zoom-caption:empty {
  display: none;
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  .hover-zoom {
    background: var(--bg-window);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

@media (prefers-contrast: more) {
  .hover-zoom {
    border-color: var(--border-strong);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hover-zoom {
    transform: none !important;
    transition: opacity 140ms ease;
  }
}

.media-stage {
  position: relative;
  flex: none;
}

.media-button {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: var(--thumb-bg);
  color: var(--text);
  cursor: zoom-in;
  transition: background-color 140ms ease;
}

.media-button:hover {
  background: var(--bg-hover);
}

.media-button:active {
  background: var(--bg-active);
}

.media-button:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: -3px;
}

.media-button img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.card-select {
  position: absolute;
  top: 7px;
  left: 7px;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.9);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.22);
  cursor: pointer;
}

.card-select.is-disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.card-select input {
  appearance: none;
  -webkit-appearance: none;
  width: 20px;
  height: 20px;
  margin: 0;
  border: 1px solid rgba(29, 29, 31, 0.36);
  border-radius: 5px;
  background-color: #ffffff;
  background-position: center;
  background-repeat: no-repeat;
  background-size: 15px 15px;
  cursor: inherit;
}

.card-select input:checked {
  border-color: var(--accent-fill);
  background-color: var(--accent-fill);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12 4.5 4.5L19 7'/%3E%3C/svg%3E");
}

.card-select input:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.rating-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  height: 21px;
  padding: 0 6px;
  pointer-events: none;
  border: 1px solid transparent;
  border-radius: 4px;
  background: var(--warning-bg);
  color: var(--warning);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.rating-badge.is-r18g {
  background: var(--danger-bg);
  color: var(--danger);
}

.media-progress {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 4px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.38);
}

.media-progress > span {
  display: block;
  height: 100%;
  background: #67b2ff;
  transition: width 180ms linear;
}

.card-caption {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 8px 9px 7px;
}

.card-title {
  display: -webkit-box;
  min-height: 36px;
  margin: 0;
  overflow: hidden;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 550;
  line-height: 18px;
  letter-spacing: -0.005em;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--text-2);
  font-size: 11px;
  line-height: 17px;
}

.card-author {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-id {
  flex: none;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.card-statusline {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  min-height: 17px;
  font-size: 10.5px;
  line-height: 16px;
}

.card-status {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 4px;
  color: var(--text-2);
  font-weight: 550;
}

.card-status .icon {
  width: 12px;
  height: 12px;
  stroke-width: 1.9;
}

.card-status.is-saved {
  color: var(--success);
}

.card-status.is-active {
  color: var(--accent);
}

.card-status.is-error {
  color: var(--danger);
}

.history-badge {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 16px;
  padding: 0 5px;
  border: 1px solid var(--border-subtle);
  border-radius: 4px;
  background: var(--bg-subtle);
  color: var(--text-2);
  font-size: 9.5px;
  font-weight: 550;
  line-height: 1;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.card-facts {
  flex: 1 1 0;
  min-width: 0;
  margin-left: 0;
  overflow: hidden;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bookmark-warning {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--warning);
  font-weight: 500;
  white-space: nowrap;
}

.bookmark-warning .icon {
  width: 11px;
  height: 11px;
}

.card-file-row {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  margin-top: 1px;
}

.card-filename {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-3);
  font-family: var(--font-mono);
  font-size: 9.75px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.icon-button--card {
  width: 24px;
  height: 24px;
  border-radius: 5px;
  flex: none;
  color: var(--text-3);
}

.icon-button--card:hover:not(:disabled) {
  background: var(--danger-bg);
  color: var(--danger);
}

.icon-button--card.card-cancel:hover:not(:disabled) {
  background: var(--warning-bg);
  color: var(--warning);
}

.icon-button--card.card-retry:hover:not(:disabled) {
  background: var(--accent-soft);
  color: var(--accent);
}

.icon-button--card .icon {
  width: 13px;
  height: 13px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  grid-column: 1 / -1;
  min-height: 390px;
  padding: 36px 24px;
  text-align: center;
}

.empty-state-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  margin-bottom: 13px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-subtle);
  color: var(--text-3);
}

.empty-state-icon .icon {
  width: 21px;
  height: 21px;
}

.empty-state h3 {
  margin: 0;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  line-height: 20px;
}

.empty-state p {
  max-width: 350px;
  margin: 5px 0 0;
  color: var(--text-2);
  font-size: 11.5px;
  line-height: 18px;
}

.empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}

/* Filter inspector — in-flow, never overlays thumbnails */

.filter-inspector {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  border-left: 1px solid var(--border);
  background: var(--bg-window);
}

.inspector-header {
  display: flex;
  align-items: center;
  flex: none;
  gap: 8px;
  min-height: 44px;
  padding: 8px 8px 8px 14px;
  border-bottom: 1px solid var(--border-subtle);
}

.inspector-title {
  display: flex;
  align-items: baseline;
  gap: 7px;
  min-width: 0;
  flex: 1;
}

.inspector-title h3 {
  margin: 0;
  color: var(--text);
  font-size: 12px;
  font-weight: 650;
  line-height: 18px;
  white-space: nowrap;
}

.inspector-kicker {
  color: var(--text-3);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.065em;
  white-space: nowrap;
}

.inspector-header .icon-button {
  width: 28px;
  height: 28px;
}

.inspector-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 14px 12px;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
}

.filter-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 11px 0 12px;
}

.filter-section + .filter-section {
  border-top: 1px solid var(--border-subtle);
}

.filter-section h4 {
  margin: 0 0 1px;
  color: var(--text);
  font-size: 11.5px;
  font-weight: 650;
  line-height: 17px;
}

.filter-section .field-label {
  color: var(--text-3);
  font-size: 10px;
  font-weight: 500;
  line-height: 15px;
}

.filter-section .select-control,
.filter-section .text-input,
.filter-section .date-input {
  width: 100%;
  height: 30px;
  font-size: 11.5px;
}

.search-field {
  position: relative;
}

.search-field > .icon {
  position: absolute;
  top: 8px;
  left: 9px;
  width: 13px;
  height: 13px;
  color: var(--text-3);
  pointer-events: none;
}

.search-field .text-input {
  padding-left: 28px;
}

.check-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px 8px;
}

.check-option {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 27px;
  color: var(--text-2);
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
}

.check-option:hover {
  color: var(--text);
}

.check-option input {
  width: 15px;
  height: 15px;
  background-size: 12px 12px;
}

.check-option .option-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.dimension-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.dimension-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  color: var(--text-3);
  font-size: 10px;
  line-height: 15px;
}

.dimension-field .number-input,
.dimension-field .date-input {
  height: 30px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.dimension-field .date-input {
  padding: 0 7px;
}

.dimension-warning {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  padding: 6px 7px;
  border-radius: 5px;
  background: var(--warning-bg);
  color: var(--warning);
  font-size: 10px;
  line-height: 15px;
}

.dimension-warning .icon {
  width: 12px;
  height: 12px;
  margin-top: 1px;
}

.inspector-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  gap: 8px;
  min-height: 44px;
  padding: 7px 12px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-window);
}

.inspector-footer .helper {
  font-size: 9.5px;
}

.invite-note {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 8px 9px;
  border: 1px solid var(--border-subtle);
  border-radius: 6px;
  background: var(--bg-subtle);
  color: var(--text-3);
  font-size: 10px;
  line-height: 15px;
}

.invite-note .icon {
  width: 13px;
  height: 13px;
  flex: none;
}

.manager-footer {
  display: flex;
  align-items: center;
  flex: none;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 9px 12px 10px 16px;
  border-top: 1px solid var(--border);
  background: var(--bg-subtle);
}

.selection-summary {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 190px;
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 15px;
}

.selection-counts {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 5px;
  color: var(--text-2);
}

.selection-counts strong {
  color: var(--text);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}

.selection-counts .sep {
  color: var(--border-strong);
}

.hidden-selection {
  color: var(--accent);
  font-weight: 500;
}

.footer-note {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin: 0;
  color: var(--text-3);
  font-size: 9.75px;
  line-height: 14px;
}

.footer-note .icon {
  width: 11px;
  height: 11px;
  margin-top: 1px;
}

.manager-footer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.manager-footer .bookmark-manager,
.manager-footer .save-manager {
  flex: none;
  min-width: 152px;
  height: 34px;
}

/* Image preview layer */

.preview-dialog {
  display: flex;
  flex-direction: column;
  width: 90vw;
  max-width: 100%;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 14px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
}

.preview-header {
  display: flex;
  align-items: center;
  flex: none;
  gap: 8px;
  min-height: 44px;
  padding: 6px 8px 6px 14px;
  border-bottom: 1px solid var(--border);
}

.preview-kicker {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--text-3);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.055em;
  white-space: nowrap;
}

.preview-kicker .icon {
  width: 13px;
  height: 13px;
}

.preview-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--text-2);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-counter {
  flex: none;
  color: var(--text-2);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.preview-canvas {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  min-height: 0;
  padding: 18px 60px;
  overflow: hidden;
  background: var(--bg-inset);
}

.preview-canvas img {
  display: block;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 4px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.2);
  transform-origin: 0 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
}

.preview-canvas.is-zoomed {
  cursor: grab;
  touch-action: none;
}

.preview-canvas.is-zoomed img {
  cursor: grab;
}

.preview-canvas.is-dragging,
.preview-canvas.is-dragging img {
  cursor: grabbing;
}

.preview-progress {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 3;
  height: 3px;
  overflow: hidden;
  pointer-events: none;
}

.preview-progress-bar {
  display: block;
  width: 38%;
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  opacity: 0.55;
  transform: translateX(-110%);
  animation: pud-preview-progress 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}

@keyframes pud-preview-progress {
  0% {
    opacity: 0.45;
    transform: translateX(-110%);
  }

  45% {
    opacity: 1;
  }

  100% {
    opacity: 0.45;
    transform: translateX(290%);
  }
}

.preview-nav {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  box-sizing: border-box;
  border: 1px solid var(--border-strong);
  border-radius: 999px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);
  cursor: pointer;
  transform: translateY(-50%);
  transition: background-color 140ms ease, color 140ms ease, opacity 140ms ease;
}

.preview-nav--prev {
  left: 12px;
}

.preview-nav--next {
  right: 12px;
}

.preview-nav .icon {
  width: 18px;
  height: 18px;
}

.preview-nav:hover:not(:disabled) {
  background: var(--bg-hover);
}

.preview-nav:active:not(:disabled) {
  background: var(--bg-active);
}

.preview-nav:disabled {
  opacity: 0.38;
  cursor: not-allowed;
}

.preview-nav:focus-visible,
.preview-thumb:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}

.preview-filmstrip {
  flex: none;
  padding: 8px 10px;
  border-top: 1px solid var(--border);
  background: var(--bg-window);
}

.preview-filmstrip-track {
  display: flex;
  gap: 6px;
  padding: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior: contain;
  touch-action: pan-x;
  scrollbar-width: thin;
}

.preview-thumb {
  display: block;
  flex: none;
  width: 60px;
  height: 60px;
  padding: 0;
  overflow: hidden;
  box-sizing: border-box;
  border: 2px solid transparent;
  border-radius: 8px;
  background: var(--bg-inset);
  opacity: 0.66;
  cursor: pointer;
  transition: opacity 140ms ease, border-color 140ms ease;
}

.preview-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-thumb:hover {
  opacity: 1;
}

.preview-thumb.is-current {
  border-color: var(--accent);
  opacity: 1;
}

.preview-footer {
  display: flex;
  align-items: center;
  flex: none;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 10px 14px;
  border-top: 1px solid var(--border);
  background: var(--bg-window);
}

.preview-copy {
  flex: 1;
  min-width: 180px;
}

.preview-copy strong {
  display: block;
  overflow: hidden;
  color: var(--text);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-copy span {
  display: block;
  margin-top: 2px;
  overflow: hidden;
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-copy .preview-facts {
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

.preview-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
}

.preview-actions a {
  text-decoration: none;
}

.preview-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--text-2);
  font-size: 10.5px;
  white-space: nowrap;
}

.preview-status.is-saved {
  color: var(--success);
}

.preview-status.is-error {
  color: var(--danger);
}

/* Destructive confirmation */

.confirm-dialog {
  width: min(420px, 100%);
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: var(--bg-window);
  color: var(--text);
  box-shadow: var(--shadow-dialog);
  outline: none;
}

.confirm-body {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 18px 18px 8px;
}

.confirm-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex: none;
  border-radius: 8px;
  background: var(--danger-bg);
  color: var(--danger);
}

.confirm-icon .icon {
  width: 16px;
  height: 16px;
}

.confirm-copy {
  min-width: 0;
}

.confirm-copy h3 {
  margin: 2px 0 0;
  color: var(--text);
  font-size: 13px;
  font-weight: 650;
  line-height: 20px;
}

.confirm-copy p {
  margin: 5px 0 0;
  color: var(--text-2);
  font-size: 11.5px;
  line-height: 18px;
}

.confirm-assurance {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 8px 18px 0 59px;
  padding: 8px 9px;
  border-radius: 6px;
  background: var(--bg-subtle);
  color: var(--text-2);
  font-size: 10.5px;
  line-height: 16px;
}

.confirm-assurance .icon {
  width: 13px;
  height: 13px;
  margin-top: 1px;
  color: var(--text-3);
}

.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 18px 16px;
}

/* Container-driven responsiveness inside the product dialog */

@container pud-manager (max-width: 960px) {
  .manager-content.filters-open {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .manager-content.filters-open .filter-inspector {
    grid-column: 1;
    grid-row: 1;
    max-height: min(43vh, 350px);
    border-bottom: 1px solid var(--border);
    border-left: 0;
  }

  .manager-content.filters-open .grid-viewport {
    grid-column: 1;
    grid-row: 2;
  }
}

@container pud-manager (max-width: 760px) {
  .manager-header {
    flex-wrap: wrap;
    gap: 6px 8px;
    padding: 9px 8px 8px 14px;
  }

  .status-tabs {
    order: 3;
    flex-basis: 100%;
    margin-left: 0;
  }

  .tab-list {
    display: flex;
    width: 100%;
  }

  .tab {
    flex: 1;
    justify-content: center;
  }

  .manager-header .close-manager {
    margin-left: auto;
  }

  .manager-toolbar {
    padding: 6px 9px;
  }

  .toolbar-right {
    width: 100%;
    justify-content: space-between;
    margin-left: 0;
    padding-top: 1px;
  }

  .filter-summary {
    padding-left: 12px;
    padding-right: 12px;
  }

  .grid-viewport {
    padding: 12px;
  }

  .thumb-grid,
  .group-pages {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .thumb-grid {
    gap: 12px 10px;
  }

  .group-pages {
    gap: 10px;
    padding: 8px;
  }

  .manager-footer {
    align-items: stretch;
    padding: 9px 11px 10px;
  }

  .selection-summary {
    flex-basis: 100%;
  }

  .manager-footer-actions {
    width: 100%;
    flex-wrap: wrap;
  }

  .manager-footer .bookmark-manager,
  .manager-footer .save-manager {
    flex: 1 1 140px;
    min-width: 0;
  }
}

@container pud-manager (max-width: 430px) {
  .sort-control {
    flex: 1;
    min-width: 0;
  }

  .sort-control .select-control {
    flex: 1;
    min-width: 0;
  }

  .thumb-grid,
  .group-pages {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 8px;
  }

  .group-cover {
    width: 44px;
    height: 44px;
  }

  .card-title {
    font-size: 12px;
  }

  .check-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* Host viewport-specific layout: manager filters already use container queries */

@media (max-height: 650px) {
  .overlay {
    padding: 8px;
  }

  .preview-overlay {
    padding: 16px 0;
  }

  .manager-dialog {
    border-radius: 12px;
  }

  .manager-header {
    min-height: 48px;
  }

  .manager-footer {
    padding-top: 7px;
    padding-bottom: 8px;
  }

  .preview-thumb {
    width: 48px;
    height: 48px;
  }
}

@media (max-width: 480px) {
  .floating-panel,
  .floating-panel[data-corner] {
    left: auto;
    right: 16px;
    top: auto;
    bottom: 16px;
    width: calc(100% - 32px);
    max-height: calc(100% - 32px);
  }

  .launcher,
  .launcher[data-corner] {
    left: auto;
    right: 16px;
    top: auto;
    bottom: 16px;
  }

  .panel-header,
  .floating-panel.is-dragging .panel-header {
    cursor: default;
    touch-action: auto;
  }

  .overlay {
    padding: 8px;
  }

  .preview-overlay {
    padding: 16px 0;
  }

  .manager-dialog,
  .preview-dialog,
  .settings-dialog,
  .id-dialog,
  .bookmark-dialog {
    border-radius: 11px;
  }

  .bookmark-header {
    padding: 14px 16px 0;
  }

  .bookmark-body {
    padding: 8px 16px 0;
  }

  .bookmark-actions {
    padding: 14px 16px 16px;
  }

  .settings-header {
    padding-left: 16px;
  }

  .id-header {
    padding: 14px 16px 0;
  }

  .id-body {
    padding: 8px 16px 0;
  }

  .id-actions {
    padding: 14px 16px 16px;
  }

  .settings-panel {
    padding: 16px 16px 20px;
  }

  .manager-footer .bookmark-manager,
  .manager-footer .save-manager {
    min-width: 0;
  }

  .preview-canvas {
    padding: 12px 46px;
  }

  .preview-nav {
    width: 34px;
    height: 34px;
  }

  .preview-nav--prev {
    left: 6px;
  }

  .preview-nav--next {
    right: 6px;
  }

  .preview-nav .icon {
    width: 16px;
    height: 16px;
  }

  .preview-filmstrip {
    padding: 6px 8px;
  }

  .preview-filmstrip-track {
    gap: 5px;
    padding: 3px;
  }

  .preview-thumb {
    width: 48px;
    height: 48px;
    border-radius: 6px;
  }
}

@media (pointer: coarse) {
  .btn--sm {
    min-height: 44px;
  }

  .icon-button--card {
    width: 40px;
    height: 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }

  .icon.is-spinning {
    animation: none;
  }

  .preview-progress-bar {
    width: 100%;
    opacity: 0.45;
    transform: none;
    animation: none;
  }
}
`;
  // ---------------------------------------------------------------------------
  // Redesigned UI resources (inlined, no external stylesheets, fonts or scripts).
  // Lucide icon geometry is used under the ISC License (https://lucide.dev/license).
  // ---------------------------------------------------------------------------

  const UI_ICONS = {
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M5 19h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    crosshair: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    play: '<path d="m8 5 11 7-11 7V5Z"/>',
    sliders: '<path d="M21 4h-7M10 4H3m18 8h-9M8 12H3m18 8h-5m-4 0H3"/><path d="M14 2v4m-6 6v4m8 6v4"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronsDown: '<path d="m7 6 5 5 5-5M7 13l5 5 5-5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    images: '<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.3-1.3a2.4 2.4 0 0 0-3.4 0L8 21"/><rect x="6" y="2" width="16" height="16" rx="2"/><circle cx="13" cy="8" r="1.5"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12 2.4 2.4 5.2-5.3"/>',
    circleAlert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/>',
    loader: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
    funnel: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    externalLink: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>',
    minus: '<path d="M5 12h14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    rotateCcw: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    layoutGrid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  };

  const I18N = {
    'zh-CN': {
      hideDownloader: '隐藏下载器',
      collect: '加入下载清单',
      primaryActionsAria: '主要操作',
      pickerLabel: '鼠标拾取作品',
      pickerTitleOff: '鼠标拾取作品：左键选择作品，右键退出',
      pickerTitleOn: '拾取模式已开启：左键选择作品，右键退出',
      pickerModeOn: '拾取模式已开启 · 左键选择作品，右键退出',
      saveSelected: '保存所选（{n}）',
      saveTipReady: '保存所有已勾选的记录，包括其他筛选中的已选项',
      saveTipEmpty: '先勾选要保存的图片',
      bookmarkSelected: '收藏所选 ({n})',
      bookmarkSelectedTipReady: '将所选作品批量收藏到 Pixiv，可添加标签并选择公开或私密',
      bookmarkSelectedTipEmpty: '没有可收藏的所选作品',
      bookmarkDialogTitle: '批量收藏',
      bookmarkDialogDesc: '将收藏 {n} 个所选作品（已收藏的会跳过）。',
      bookmarkTagsLabel: '标签（可选）',
      bookmarkTagsPlaceholder: '例如：tag1, tag2',
      bookmarkTagsHelp: '用逗号或空格分隔，重复项与空项会自动去除。',
      bookmarkPrivacyLabel: '收藏可见性',
      bookmarkPrivateOption: '私密收藏（推荐）',
      bookmarkPublicOption: '公开收藏',
      bookmarkConfirm: '收藏',
      bookmarkProgress: '收藏中 {i}/{n}',
      logBatchBookmarkSummary: '[批量收藏] 完成：已收藏 {bookmarked}，跳过 {skipped}，失败 {failed}',
      readingItems: '正在读取当前页面已加载的作品…',
      taskQueue: '任务队列',
      phaseIdle: '空闲',
      phaseWaiting: '待处理',
      phaseActive: '获取中',
      phasePaused: '已暂停',
      pause: '暂停',
      resume: '继续',
      pauseAria: '暂停下载队列',
      resumeAria: '继续下载队列',
      taskProgress: '本次任务进度',
      progressAria: '本次任务进度',
      progressValueText: '已完成 {finished} 次处理，共 {total} 次',
      currentQueue: '当前队列',
      waiting: '待处理',
      fetching: '获取中',
      sessionResults: '本次结果',
      saveTriggered: '已触发保存',
      failed: '失败',
      skipped: '跳过',
      pausedNote: '暂停只阻止新任务启动；已经开始的请求会继续，直到发送完成或失败。',
      saveDisclaimer: '保存仅触发浏览器下载，最终写入由浏览器决定。',
      reviewList: '下载清单',
      openManager: '打开浏览',
      railEmpty: '下载清单为空。在 Pixiv 作品页使用“加入下载清单”或鼠标拾取器开始收集。',
      settings: '设置',
      closeSettings: '关闭设置',
      settingsSectionsAria: '设置分区',
      settingsGroupBookmark: '收藏',
      settingsGroupLike: '点赞',
      settingsGroupDownload: '下载',
      settingsGroupNaming: '文件命名',
      settingsGroupInterface: '界面',
      theme: '主题',
      themeFollowSystem: '跟随系统',
      themeLight: '浅色',
      themeDark: '深色',
      themeHelp: '跟随系统会随设备外观自动切换，也可固定为浅色或深色。',
      language: '语言',
      languageFollowBrowser: '跟随浏览器',
      languageHelp: '切换后界面立即更新，下载清单、任务与设置保持不变。',
      hotkeyToggle: '快捷键显示/隐藏面板',
      hotkeyHelp: '按 {key} 显示或隐藏下载器面板；输入文字或弹窗打开时不会触发。',
      hotkeyAria: '启用快捷键显示/隐藏面板',
      pickerHotkeyLabel: '拾取器快捷键',
      pickerHotkeyAria: '拾取器快捷键，当前 {key}；按下以录制新快捷键',
      pickerHotkeyHelp: '按 {key} 开启或关闭鼠标拾取器；输入文字或弹窗打开时不会触发。点击按钮可录制新快捷键。',
      pickerHotkeyRecord: '请按下快捷键…',
      pickerHotkeyRecordingAria: '正在录制拾取器快捷键，请按下新的组合键；按 Esc 取消',
      pickerHotkeyReset: '恢复默认',
      pickerHotkeyResetAria: '将拾取器快捷键恢复为默认 {key}',
      pickerHotkeyErrorModifier: '需要至少一个修饰键（Ctrl、Alt、Meta、Shift）加一个普通键，或使用 F1–F12 功能键。',
      pickerHotkeyErrorConflict: '与面板快捷键 {key} 冲突，请换一个组合。',
      hoverZoomEnabled: '悬停放大缩略图',
      hoverZoomEnabledAria: '悬停放大缩略图（鼠标停留在图片浏览卡片上时显示放大预览）',
      hoverZoomEnabledHelp: '在支持鼠标悬停的设备上，鼠标停留在图片浏览卡片约 0.35 秒后显示浮动大图预览；仅对图片浏览（平铺或分组）生效，不影响点击、选择与预览按钮。',
      thumbActionsEnabled: '缩略图快捷按钮',
      thumbActionsEnabledAria: '缩略图快捷按钮（在缩略图上显示加入下载清单与临时预览按钮）',
      thumbActionsEnabledHelp: '在 Pixiv 页面可见缩略图的左下角显示两个按钮：加入下载清单（已加入时显示 ✓，再点可移除）与临时预览（不加入下载清单，直接打开预览弹窗）。触屏设备常显，鼠标设备悬停缩略图时显示。',
      thumbActionAdd: '加入下载清单',
      thumbActionRemove: '从下载清单移除',
      thumbActionReading: '正在读取…',
      thumbActionOpen: '预览',
      thumbActionOpening: '正在打开…',
      logThumbOpenFailed: '[预览] 无法打开作品 {id}：读取作品信息失败。',
      autoBookmark: '保存成功后自动收藏作品',
      privateBookmark: '使用私密收藏（推荐）',
      bookmarkHelp: '私密设置仅在自动收藏开启时生效；自动收藏偏好为本次页面会话状态。',
      autoDownloadOnLike: '点赞时自动下载',
      autoDownloadOnLikeHelp: '检测到你在 Pixiv 上点赞（收藏）成功后，自动加入清单并下载原图。不会重复收藏——该作品会被标记为已收藏，从而跳过「保存成功后自动收藏作品」。',
      likeAutoAdded: '[点赞] 已自动加入并开始下载作品 {id}',
      likeAutoSkipped: '[点赞] 作品 {id} 已在清单中，跳过自动下载。',
      likeAutoFailed: '[点赞] 自动下载作品 {id} 失败：{reason}',
      likeSettingOn: '[设置] 点赞时自动下载已开启。',
      likeSettingOff: '[设置] 点赞时自动下载已关闭。',
      concurrency: '下载并发数',
      concurrencyOption: '{n} 路',
      safariConcurrencyHelp: 'Safari 实际最多同时获取 {actual} 张图片。并发数保存在本机。',
      downloadSize: '下载尺寸',
      downloadSizeAria: '下载尺寸（原图或常规压缩版）',
      downloadSizeOriginal: '原图（默认）',
      downloadSizeRegular: '常规（较小文件）',
      downloadSizeHelp: '「常规」使用 Pixiv 压缩版图片（通常为 JPG），文件更小、下载更快；动图与小说不受影响。',
      logDownloadSizeSet: '[设置] 下载尺寸已设为：{size}。',
      filenameTemplateSingle: '单图作品模板',
      filenameTemplateMulti: '多图作品模板',
      templateSingleHelp: '仅用于单图作品（1 页）。',
      templateMultiHelp: '用于多图作品（2 页及以上）。',
      templateExample: '示例：',
      varArtist: '作者',
      varTitle: '标题',
      varId: '作品 ID',
      varPage: '页码',
      varPageCount: '总页数',
      varPageSuffix: '多页后缀',
      varTags: '标签',
      varDate: '发布日期（YYYY-MM-DD）',
      varBookmarkCount: '收藏数（未知按 0）',
      varArtistId: '作者 ID',
      templateSubfolders: '在文件名模板中用 / 创建子文件夹',
      templateSubfoldersHelp: '开启后，模板中的 / 会拆分为子文件夹，例如 {artist}/{artist}_{id}。能否真正创建子目录取决于浏览器与 Tampermonkey 的下载支持。',
      templateHint: '模板在触发保存时计算；待保存项的预览名称随输入即时更新。',
      sizeHeading: '图片尺寸（px）',
      runtimeLog: '运行日志',
      clearLog: '清空日志',
      noLogs: '暂无日志',
      openDownloader: 'Pixiv 下载器',
      pickerActiveShort: '拾取中',
      activeShort: '{n} 获取中',
      waitingShort: '{n} 待处理',
      failedShort: '失败 {n}',
      pausedShort: '已暂停',
      launcherAria: 'Pixiv 下载器，{meta}',
      tabListAria: '按保存状态筛选',
      viewModeAria: '视图模式',
      viewFlat: '平铺',
      viewGrouped: '按作品分组',
      viewFlatAria: '平铺视图',
      viewGroupedAria: '按作品分组视图',
      expandAll: '全部展开',
      collapseAll: '全部收起',
      expandGroupAria: '展开作品：{title}',
      collapseGroupAria: '收起作品：{title}',
      groupPagesCount: '共 {total} 页',
      groupPagesFiltered: '匹配 {visible} / 共 {total} 页',
      groupSummarySaved: '已保存 {n}',
      groupSummaryActive: '获取中 {n}',
      groupSummaryFailed: '失败 {n}',
      groupSummaryPending: '待保存 {n}',
      groupSelected: '已选 {selected}/{total}',
      managerTitle: '图片浏览',
      itemsCount: '共 {n} 项',
      tabAll: '全部',
      tabPending: '未保存',
      tabSaved: '已保存',
      closeManager: '关闭图片浏览',
      selectAll: '全选',
      invertSelection: '反选',
      clearSelection: '清空选择',
      batchDelete: '批量删除',
      batchDeleteAria: '批量删除当前筛选中的 {n} 条已选记录',
      retryFailed: '重试失败项 ({n})',
      retryFailedAria: '重试全部 {n} 个失败项',
      sort: '排序',
      sortAddedDesc: '加入时间（新→旧）',
      sortAddedAsc: '加入时间（旧→新）',
      sortArtist: '作者名称',
      sortId: '作品 ID',
      sortPage: '页码（按作品）',
      sortFilename: '文件名',
      advancedFilters: '高级筛选',
      hideFilters: '收起筛选',
      filterGroupKeyword: '关键词',
      filterGroupScope: '检索范围',
      filterGroupType: '作品类型',
      filterGroupRating: '内容分级',
      filterGroupOrientation: '图片方向',
      filterGroupSize: '图片尺寸',
      filtersEnabledSummary: '高级筛选已启用 {count} 组：{names}',
      inspectorKicker: '仅筛选当前清单',
      matchMode: '匹配方式',
      matchAll: '包含全部关键词（AND）',
      matchAny: '包含任意关键词（OR）',
      matchNot: '排除包含关键词的图片（NOT）',
      keywordPlaceholder: '输入关键词，多个关键词用空格分隔',
      keywordHelper: '空格分词，在下列已选检索范围中匹配。',
      scopeTitle: '作品标题',
      scopeArtist: '作者名称',
      scopeId: '作品 ID',
      scopeTags: '作品标签',
      scopeFilename: '文件名',
      typeIllustration: '插画',
      typeManga: '漫画',
      typeUgoira: '动图（Ugoira）',
      typeNovel: '小说',
      pickerMarkerAdded: '已加入',
      logPickerNovelAdded: '已通过鼠标拾取加入小说 {id}。',
      logPickerNovelRemoved: '已从下载清单取消小说 {id}。',
      logPickerNovelCancelLocked: '小说 {id} 正在保存，当前无法从清单取消。',
      ratingGeneral: '全年龄',
      orientationLandscape: '横版',
      orientationPortrait: '竖版',
      orientationSquare: '正方形',
      minWidth: '最小宽度',
      maxWidth: '最大宽度',
      minHeight: '最小高度',
      maxHeight: '最大高度',
      sizeUnlimited: '不限',
      dimensionHelper: '无法取得宽高的作品在尺寸或方向受限时不会命中。',
      dimensionWarningWidth: '最小宽度大于最大宽度，当前不会匹配任何图片。',
      dimensionWarningHeight: '最小高度大于最大高度，当前不会匹配任何图片。',
      filterGroupBookmarks: '收藏数',
      minBookmarks: '最少收藏数',
      maxBookmarks: '最多收藏数',
      filterGroupAi: 'AI 作品',
      aiFilterAll: '全部',
      aiFilterNonAi: '仅非 AI',
      aiFilterAi: '仅 AI',
      filterGroupDate: '发布日期',
      startDate: '起始日期',
      endDate: '结束日期',
      filterInvite: '筛选只作用于已加入下载清单的图片，不会访问 Pixiv 新搜索，也不会提前获取原图。',
      conditionsLive: '条件即时生效',
      resetFilters: '重置筛选',
      visibleLabel: '显示',
      visibleUnit: '项',
      visibleSelectedLabel: '当前筛选已选',
      totalSelectedLabel: '全部已选',
      hiddenSelection: '· 含其他筛选中的 {n} 项',
      footerNote: '保存仅触发浏览器下载，最终写入由浏览器决定。已获取的图片再次保存时会复用缓存。',
      emptyNoItemsTitle: '下载清单还是空的',
      emptyNoMatchTitle: '没有符合当前条件的图片',
      emptyNoItemsDesc: '关闭图片浏览后，在 Pixiv 页面点击“加入下载清单”，或开启准星拾取器选择已加载的作品。',
      emptyNoMatchDesc: '可以直接调整筛选或重置高级条件。筛选只影响显示，不会删除记录，也不会改变全量已选数量。',
      emptyResetFilters: '重置筛选',
      emptyViewAll: '查看全部状态',
      emptyClose: '关闭图片浏览',
      statusSaved: '已触发保存',
      statusDownloading: '正在获取原图 · {p}%',
      statusDownloadingWaiting: '正在获取原图 · 等待数据',
      statusDownloadingUnknown: '正在获取原图 · 已接收 {kb} KB',
      statusFetched: '原图获取完成 · 100%',
      statusQueued: '等待获取原图',
      statusError: '获取失败 · 可重新保存',
      statusPending: '等待选择保存',
      mediaWaiting: '等待获取',
      dimsPending: '尺寸待获取',
      sizePending: '尚未获取',
      unknownArtist: '未知作者',
      keepTitle: '保留这张图片',
      keepLocked: '正在获取原图，暂时不能选择',
      keepAria: '保留：{title}',
      removeTitle: '仅移除图片浏览记录，不删除磁盘文件',
      removeLockedTitle: '正在获取原图，暂时不能删除记录',
      removeAria: '移除记录：{title}',
      cancelTaskTitle: '取消这个任务',
      cancelTaskAria: '取消任务：{title}',
      retryOneTitle: '重新保存这张图片',
      retryOneAria: '重试保存：{title}',
      previewAria: '预览 {title}，第 {page} 页，共 {total} 页',
      bookmarkFailed: '收藏失败',
      previewModeCached: '已缓存原图 · 本地预览',
      previewModeOriginal: '原图 · 在线预览',
      previewModeThumb: '预览图 · 尚未获取原图',
      previewLoading: '正在加载原图',
      closePreview: '关闭图片预览',
      openInNewTab: '在新标签页打开当前图像',
      openArtworkPage: '打开 Pixiv 作品页',
      previewPrev: '上一张',
      previewNext: '下一张',
      previewFilmstripAria: '图片导航',
      previewThumbAria: '查看第 {index} 张：{title}',
      previewCounter: '{index} / {total}',
      previewCounterAria: '第 {index} 张，共 {total} 张',
      previewMeta: '{artist} · #{id} · 第 {page} 页，共 {total} 页',
      previewAltOriginal: '{title} 的原图',
      previewAltThumb: '{title} 的预览图',
      confirmSingleTitle: '移除这张图片记录？',
      confirmBatchTitle: '移除 {n} 张图片记录？',
      confirmSingleDesc: '“{title}”的记录将从下载清单中移除。',
      confirmBatchDesc: '这些记录会从当前下载清单中移除。此操作只影响当前筛选内已选中的可操作记录。',
      confirmAssurance: '只会移除图片浏览记录，不会删除已经写入磁盘的文件。尚未保存的临时原图缓存会一并释放。',
      cancel: '取消',
      removeRecord: '移除记录',
      removeRecords: '移除 {n} 条记录',
      recordKept: '已保留：{title}',
      recordUnkept: '已取消选择：{title}',
      recordRemoved: '记录已移除',
      recordsRemoved: '已移除 {n} 条记录',
      apiError: 'Pixiv 请求失败：HTTP {status}',
      apiBodyError: 'Pixiv 返回错误。',
      noPages: '作品 {id} 没有返回页面数据。',
      noImage: '第 {page} 页没有可用图片地址。',
      noGM: 'GM_download 不可用，请检查 Tampermonkey 权限。',
      noXHR: 'GM_xmlhttpRequest 不可用，请更新 Tampermonkey 并检查脚本权限。',
      emptyImage: 'Pixiv 返回了空图片文件。',
      downloaded: '已下载：{name}',
      downloadFailed: '下载失败：{name}（{reason}）',
      readFailed: '读取作品 {id} 失败：{reason}',
      notArtwork: '当前页面不是作品详情页。',
      noWorks: '当前已加载页面中没有找到作品链接。',
      scanning: '发现 {n} 个作品，正在读取作品信息……',
      started: '脚本已启动。',
      pausedLog: '下载队列已暂停。',
      resumedLog: '下载队列已继续。',
      safari: 'Safari 下载行为需要在你当前安装的 Tampermonkey 版本中实测。',
      ready: '就绪。下载前请先登录 Pixiv。',
      artworkDetails: '作品详情',
      artworkPages: '图片分页',
      artworkType: '作品类型',
      logBootBrowser: '[诊断] 浏览器类型：{mode}。',
      bootModeSafari: 'Safari 原生保存',
      bootModeGm: 'GM_download',
      logBootInfo: '加入下载清单只读取作品信息和缩略图；点击“保存所选”后才请求原图并自动触发浏览器保存。',
      logReading: '正在读取{label}（第 {attempt}/{attempts} 次）……',
      logRequestTimeout: '{label}请求达到 {seconds} 秒超时，正在中止……',
      errorRequestTimeoutBody: '请求超时（{seconds} 秒，包含响应内容读取）',
      logReadFailed: '{label}读取失败：{reason}',
      errorReadFailed: '读取失败',
      errorRequestTimeout: '请求超时（{seconds} 秒）',
      errorCsrfToken: '无法从当前页面或 Pixiv 首页读取 CSRF Token。请确认已登录 Pixiv 后刷新页面。',
      errorCsrfTokenStatus: '无法从当前页面或 Pixiv 首页读取 CSRF Token（{status}）。请确认已登录 Pixiv 后刷新页面。',
      errorCsrfEmpty: 'Pixiv CSRF Token 为空',
      errorBookmarkHttp: '收藏请求 HTTP {status}{detail}',
      errorColonDetail: '：{detail}',
      errorBookmarkRejected: 'Pixiv 拒绝了收藏请求',
      logBookmarked: '[收藏] 已自动收藏作品：{id}（{privacy}）',
      privacyPrivateShort: '私密',
      privacyPublicShort: '公开',
      logBookmarkFailed: '[收藏失败] 作品 {id}：{reason}',
      logPickerOn: '鼠标拾取模式已开启：左键选择作品，右键退出。',
      logPickerOff: '鼠标拾取模式已关闭。',
      logPickerCancelLocked: '作品 {id} 正在获取原图，当前无法从清单取消。',
      logPickerRemoved: '已从下载清单取消作品 {id}（{count} 张图片）。',
      logPickerAdded: '已通过鼠标拾取加入作品 {id}。',
      logRemovedSaved: '[下载清单] 已从图片浏览移除已保存记录（磁盘文件不受影响）：{name}',
      logRemovedPending: '[下载清单] 已移除待保存记录：{name}',
      logRemovedBatch: '[下载清单] 已批量移除 {n} 张图片记录。',
      logSkipped: '[下载清单] 已跳过：{name}',
      logEnqueued: '已将 {added} 张图片加入下载清单；仅读取缩略图，尚未请求原图。',
      logEnqueuedSkipped: '（跳过重复项 {skipped} 个）',
      logReviewRestored: '[下载清单] 已恢复 {n} 项下载清单。',
      logReviewRestoredInterrupted: '[下载清单] 已恢复 {n} 项下载清单，其中 {m} 项未完成保存。',
      logAutoResumeStarted: '[保存] 已自动继续 {m} 项未完成的保存。',
      logReadDuplicate: '作品 {id} 正在读取，已忽略重复请求。',
      logReadDone: '作品 {id} 信息读取完成，共 {count} 页。',
      logSaveTriggeredAgain: '[保存] 该图片之前已触发过保存，本次再次触发：{name}',
      logSaveTriggered: '[保存] 已触发浏览器保存：{name}',
      errorNativeSaveFailed: '浏览器保存触发失败：{reason}',
      logSaveTriggerFailed: '[保存] 触发失败，图片仍保留在下载清单：{reason}',
      logSaveNoneSelected: '[保存] 请先勾选至少一张要保存的图片。',
      logSaveStarted: '[保存] 已启动 {count} 张图片的原图获取；获取完成后将自动触发浏览器保存。',
      logSaveQueuedPaused: '[保存] 已加入队列 {count} 张图片；当前处于暂停状态，继续后开始获取原图。',
      logSaveNothingToStart: '[保存] 没有可启动的图片。',
      logGmPreparing: '[保存] 准备调用 GM_download：{name}',
      logGmTimeout: '[保存] GM_download 60 秒内没有返回回调；原图已暂存，可重新勾选该图片并再次保存。',
      errorGmTimeout: 'GM_download 回调超时（60 秒）；原图已暂存，可重新勾选并再次保存',
      logDiagTm: '[诊断] Tampermonkey 下载模式：{mode}；Tampermonkey 版本：{version}。',
      unknownValue: '未知',
      logGmOnload: '[保存] GM_download onload：下载完成。',
      logGmOnerror: '[保存] GM_download onerror：{reason}{details}',
      logGmOntimeout: '[保存] GM_download ontimeout：下载超时。',
      logDiagGmReturn: '[诊断] GM_download 已返回；返回值类型：{type}。',
      logGmThrew: '[保存] 调用 GM_download 时抛出异常：{reason}',
      errorDownloadStall: '原图请求连续 90 秒没有收到新数据',
      errorDownloadHardTimeout: '原图请求总时长超过 5 分钟',
      logDownloadAborted: '[下载] {reason}，主动中止：{name}',
      logDownloadAbortError: '[下载] 中止请求时发生异常：{reason}',
      logTaskCancelQueued: '[下载] 已取消排队中的任务：{name}',
      logTaskCancelled: '[下载] 已取消任务：{name}',
      errorTaskCancelled: '任务已取消',
      logDownloadStart: '[下载] 开始请求原图：{name}；当前并发 {active}/{max}。',
      logDownloadResponse: '[下载] 原图请求返回：HTTP {status}。',
      errorImageServerHttp: '图片服务器 HTTP {status}{statusText}',
      logDownloadBlob: '[下载] Blob 接收完成：{kb} KB。',
      logDownloadOnerror: '[下载] 图片请求 onerror：HTTP {status}。',
      errorImageRequestFailed: '图片请求失败{detail}',
      errorHttpStatusParen: '（HTTP {status}）',
      logDownloadTmTimeout: '[下载] 图片请求触发 Tampermonkey 超时。',
      errorImageTmTimeout: '图片请求超时（Tampermonkey）',
      errorBrowserSaveNotTriggered: '浏览器保存未能触发',
      logFiltersReset: '[筛选] 已恢复默认筛选条件。',
      logAutoBookmarkOn: '[设置] 自动收藏已开启。',
      logAutoBookmarkOff: '[设置] 自动收藏已关闭。',
      logBookmarkPrivacy: '[设置] 收藏可见性：{privacy}。',
      logConcurrencySet: '[设置] 下载并发数已设为 {n} 路。',
      logConcurrencySetSafari: '[设置] 下载并发数已设为 {n} 路；Safari 实际最多同时获取 {actual} 张。',
      concurrencyHelp: '并发数保存在本机。',
      downloadedBefore: '已下载过',
      pickerDownloadedBefore: '已下载过',
      skipDownloaded: '跳过已下载过的作品',
      skipDownloadedHelp: '开启后，「保存所选」会跳过下载历史中已有的作品；直接下载不受影响。',
      autoResumeDownloads: '启动时自动继续未完成的保存',
      autoResumeDownloadsAria: '启动时自动继续未完成的保存（页面重载后自动重新保存未完成条目）',
      autoResumeDownloadsHelp: '页面重载后，之前排队中或下载中的条目会恢复为待保存并自动重新开始保存；仅对未完成的条目生效，已保存的不受影响。',
      logAutoResumeDownloadsOn: '[设置] 启动时自动继续未完成的保存已开启。',
      logAutoResumeDownloadsOff: '[设置] 启动时自动继续未完成的保存已关闭。',
      autoCollect: '自动滚动收集',
      autoCollectStop: '停止收集',
      autoCollectStatus: '自动滚动收集：已发现 {n} 个作品',
      autoCollectActiveShort: '自动收集 {n}',
      autoCollectLimit: '自动滚动收集上限',
      autoCollectLimitAria: '自动滚动收集上限（作品数量）',
      autoCollectLimitOption: '{n} 个作品',
      autoCollectLimitHelp: '自动滚动收集最多加入的作品数量，达到上限后自动停止。',
      settingsGroupUgoira: '动图（Ugoira）',
      ugoiraMode: '动图处理方式',
      ugoiraModeAria: '动图处理方式（下载原图 ZIP 或转换为 GIF）',
      ugoiraModeZip: '下载原图 ZIP',
      ugoiraModeGif: '转换为 GIF',
      ugoiraModeHelp: '下载动图时保存原始 ZIP 压缩包，或转换为可播放的 GIF 动图。',
      ugoiraGifMaxSize: 'GIF 最大边长',
      ugoiraGifMaxSizeAria: 'GIF 最大边长（像素）',
      ugoiraGifMaxSizeOriginal: '原尺寸',
      ugoiraGifMaxSizeOption: '{n} px',
      ugoiraGifMaxSizeHelp: '转换为 GIF 时，超过该边长的画面会等比缩小；选择「原尺寸」保持原分辨率。',
      ugoiraFilenamePreview: '文件名预览',
      statusConvertingGif: '转换 GIF {current}/{total}',
      artworkUgoiraMeta: '动图信息',
      logUgoiraModeSet: '[动图] 处理方式已设为：{mode}。',
      logUgoiraGifMaxSizeSet: '[动图] GIF 最大边长已设为：{size}。',
      logUgoiraGifStart: '[动图] 开始将作品 {id} 转换为 GIF（{frames} 帧）。',
      logUgoiraGifDone: '[动图] GIF 转换完成：{name}（{frames} 帧，{kb} KB）。',
      errorUgoiraMetaFailed: '获取动图信息失败：{reason}',
      errorUgoiraMetaMissing: '动图信息缺少帧数据，无法转换为 GIF',
      errorUgoiraBadZip: '动图 ZIP 数据损坏或缺少帧文件：{detail}',
      errorUgoiraUnsupportedMethod: '不支持的 ZIP 压缩方式（方法 {method}）',
      errorUgoiraDeflateUnavailable: '当前环境不支持 deflate-raw 解压，无法转换为 GIF',
      errorUgoiraDecodeFailed: 'GIF 帧解码失败：{detail}',
      errorUgoiraEncodeFailed: 'GIF 编码失败：{detail}',
      logAutoCollectStart: '[自动滚动收集] 开始收集当前页面作品（上限 {limit} 个）。',
      logAutoCollectRound: '[自动滚动收集] 第 {round} 轮：新增 {added} 个，共 {total} 个。',
      logAutoCollectStopLimit: '[自动滚动收集] 已达到上限 {limit} 个，停止收集。',
      logAutoCollectStopNoMore: '[自动滚动收集] 没有更多新内容，停止收集（共 {total} 个）。',
      logAutoCollectStopUser: '[自动滚动收集] 已停止收集（共 {total} 个）。',
      logAutoCollectStopNavigated: '[自动滚动收集] 页面已切换，停止收集（共 {total} 个）。',
      logAutoCollectError: '[自动滚动收集] 出错，已停止：{reason}',
      logAutoCollectLimitSet: '[设置] 自动滚动收集上限已设为 {n} 个。',
      logSkipDownloadedOn: '[设置] 跳过已下载过的作品已开启。',
      logSkipDownloadedOff: '[设置] 跳过已下载过的作品已关闭。',
      logSkipDownloaded: '[保存] 已跳过 {n} 张已下载过的图片。',
      historyCount: '下载历史：{n} 个作品',
      clearHistory: '清除下载历史',
      confirmHistoryTitle: '清除下载历史？',
      confirmHistoryDesc: '将移除 {n} 个作品的下载记录；清单中「已下载过」标记也会一并清除，已下载的文件不受影响。',
      confirmHistoryAssurance: '此操作只清除下载历史记录，不会删除磁盘上的文件。',
      historyCleared: '下载历史已清除',
      logHistoryCleared: '[下载历史] 已清除全部下载历史（{n} 个作品）。',
      directDownloadCurrent: '直接下载当前作品',
      directDownloadTitleReady: '立即保存当前作品的全部图片（无需先加入清单）',
      directDownloadTitleDisabled: '仅作品页可用：打开 Pixiv 作品页后可直接下载当前作品',
      logDirectDownloadStart: '[直接下载] 作品 {id}：开始保存 {n} 张图片。',
      logDirectDownloadNoArtwork: '[直接下载] 当前页面不是作品页，无法直接下载。',
      logDirectDownloadEmpty: '[直接下载] 作品 {id} 没有可保存的图片（可能正在获取中或读取失败）。',
      addByIdList: '按作品 ID 加入',
      idDialogDesc: '每行一个作品 ID，也可用空格或逗号分隔，或直接粘贴作品链接。无效内容会被忽略，单次最多 300 个。',
      idDialogPlaceholder: '例如：\n12345678\nhttps://www.pixiv.net/artworks/87654321',
      idDialogInputAria: '作品 ID 或作品链接列表',
      idDialogConfirm: '加入',
      idDialogNoValid: '没有找到有效的作品 ID 或作品链接。',
      logIdAddStart: '[按 ID 加入] 开始处理 {n} 个作品（忽略无效项 {invalid} 个）。',
      logIdAddTruncated: '[按 ID 加入] 单次最多加入 {max} 个作品，已截断超出的 {extra} 个。',
      logIdAddProgress: '[按 ID 加入] 正在处理 {current}/{total}：作品 {id}。',
      logIdAddSummary: '[按 ID 加入] 完成：已加入 {added} 个，跳过重复 {duplicate} 个，失败 {failed} 个。',
      novelDetails: '小说详情',
      errorNovelLoginRequired: '需要登录 Pixiv 才能读取这篇小说（HTTP {status}）',
      errorNovelEmptyContent: '小说正文为空，无法保存。',
      novelTxtTitle: '标题',
      novelTxtAuthor: '作者',
      novelTxtId: '作品 ID',
      novelTxtTags: '标签',
      novelTxtDate: '发布日期',
      novelWords: '{n} 字',
      previewModeNovel: '小说封面',
      previewAltNovel: '{title} 的封面',
      previewMetaNovel: '{artist} · #{id}',
      logNovelReadDone: '小说 {id} 信息读取完成。',
      novelReadFailed: '读取小说 {id} 失败：{reason}',
      logNovelEnqueued: '已将 {added} 篇小说加入下载清单。',
      logNovelFetchStart: '[下载] 开始读取小说正文：{name}；当前并发 {active}/{max}。',
      logNovelFetched: '[下载] 小说正文读取完成：{kb} KB。',
      logNovelBookmarked: '[收藏] 已自动收藏小说：{id}（{privacy}）',
      directDownloadTitleReadyNovel: '立即保存当前小说为 TXT（无需先加入清单）',
      logNovelDirectStart: '[直接下载] 小说 {id}：开始保存 TXT。',
      logNovelSaveStarted: '[保存] 已启动 {count} 篇小说的 TXT 保存。',
    },
    'zh-TW': {
      hideDownloader: '隱藏下載器',
      collect: '加入下載清單',
      primaryActionsAria: '主要操作',
      pickerLabel: '滑鼠拾取作品',
      pickerTitleOff: '滑鼠拾取作品：左鍵選擇作品，右鍵退出',
      pickerTitleOn: '拾取模式已開啟：左鍵選擇作品，右鍵退出',
      pickerModeOn: '拾取模式已開啟 · 左鍵選擇作品，右鍵退出',
      saveSelected: '儲存所選（{n}）',
      saveTipReady: '儲存所有已勾選的記錄，包括其他篩選中的已選項',
      saveTipEmpty: '先勾選要儲存的圖片',
      bookmarkSelected: '收藏所選 ({n})',
      bookmarkSelectedTipReady: '將所選作品批次收藏到 Pixiv，可加入標籤並選擇公開或私密',
      bookmarkSelectedTipEmpty: '沒有可收藏的所選作品',
      bookmarkDialogTitle: '批次收藏',
      bookmarkDialogDesc: '將收藏 {n} 個所選作品（已收藏的會略過）。',
      bookmarkTagsLabel: '標籤（選填）',
      bookmarkTagsPlaceholder: '例如：tag1, tag2',
      bookmarkTagsHelp: '以逗號或空格分隔，重複與空白項目會自動去除。',
      bookmarkPrivacyLabel: '收藏可見性',
      bookmarkPrivateOption: '私密收藏（推薦）',
      bookmarkPublicOption: '公開收藏',
      bookmarkConfirm: '收藏',
      bookmarkProgress: '收藏中 {i}/{n}',
      logBatchBookmarkSummary: '[批次收藏] 完成：已收藏 {bookmarked}，略過 {skipped}，失敗 {failed}',
      readingItems: '正在讀取目前頁面已載入的作品…',
      taskQueue: '任務佇列',
      phaseIdle: '閒置',
      phaseWaiting: '待處理',
      phaseActive: '取得中',
      phasePaused: '已暫停',
      pause: '暫停',
      resume: '繼續',
      pauseAria: '暫停下載佇列',
      resumeAria: '繼續下載佇列',
      taskProgress: '本次任務進度',
      progressAria: '本次任務進度',
      progressValueText: '已完成 {finished} 次處理，共 {total} 次',
      currentQueue: '目前佇列',
      waiting: '待處理',
      fetching: '取得中',
      sessionResults: '本次結果',
      saveTriggered: '已觸發儲存',
      failed: '失敗',
      skipped: '略過',
      pausedNote: '暫停只會阻止新任務啟動；已經開始的請求會繼續，直到傳送完成或失敗。',
      saveDisclaimer: '儲存僅觸發瀏覽器下載，最終寫入由瀏覽器決定。',
      reviewList: '下載清單',
      openManager: '開啟瀏覽',
      railEmpty: '下載清單為空。在 Pixiv 作品頁使用「加入下載清單」或滑鼠拾取器開始收集。',
      settings: '設定',
      closeSettings: '關閉設定',
      settingsSectionsAria: '設定分區',
      settingsGroupBookmark: '收藏',
      settingsGroupLike: '按讚',
      settingsGroupDownload: '下載',
      settingsGroupNaming: '檔案命名',
      settingsGroupInterface: '介面',
      theme: '主題',
      themeFollowSystem: '跟隨系統',
      themeLight: '淺色',
      themeDark: '深色',
      themeHelp: '跟隨系統會依裝置外觀自動切換，也可固定為淺色或深色。',
      language: '語言',
      languageFollowBrowser: '跟隨瀏覽器',
      languageHelp: '切換後介面立即更新，下載清單、任務與設定保持不變。',
      hotkeyToggle: '快捷鍵顯示/隱藏面板',
      hotkeyHelp: '按 {key} 顯示或隱藏下載器面板；輸入文字或彈窗開啟時不會觸發。',
      hotkeyAria: '啟用快捷鍵顯示/隱藏面板',
      pickerHotkeyLabel: '拾取器快捷鍵',
      pickerHotkeyAria: '拾取器快捷鍵，目前 {key}；按下以錄製新快捷鍵',
      pickerHotkeyHelp: '按 {key} 開啟或關閉滑鼠拾取器；輸入文字或彈窗開啟時不會觸發。點擊按鈕可錄製新快捷鍵。',
      pickerHotkeyRecord: '請按下快捷鍵…',
      pickerHotkeyRecordingAria: '正在錄製拾取器快捷鍵，請按下新的組合鍵；按 Esc 取消',
      pickerHotkeyReset: '恢復預設',
      pickerHotkeyResetAria: '將拾取器快捷鍵恢復為預設 {key}',
      pickerHotkeyErrorModifier: '需要至少一個修飾鍵（Ctrl、Alt、Meta、Shift）加一個普通鍵，或使用 F1–F12 功能鍵。',
      pickerHotkeyErrorConflict: '與面板快捷鍵 {key} 衝突，請換一個組合。',
      hoverZoomEnabled: '懸停放大縮圖',
      hoverZoomEnabledAria: '懸停放大縮圖（滑鼠停留在圖片瀏覽卡片上時顯示放大預覽）',
      hoverZoomEnabledHelp: '在支援滑鼠懸停的裝置上，滑鼠停留在圖片瀏覽卡片約 0.35 秒後顯示浮動大圖預覽；僅對圖片瀏覽（平鋪或分組）生效，不影響點擊、選取與預覽按鈕。',
      thumbActionsEnabled: '縮圖快速按鈕',
      thumbActionsEnabledAria: '縮圖快速按鈕（在縮圖上顯示加入下載清單與臨時預覽按鈕）',
      thumbActionsEnabledHelp: '在 Pixiv 頁面可見縮圖的左下角顯示兩個按鈕：加入下載清單（已加入時顯示 ✓，再點可移除）與臨時預覽（不加入下載清單，直接開啟預覽視窗）。觸控裝置常顯，滑鼠裝置懸停縮圖時顯示。',
      thumbActionAdd: '加入下載清單',
      thumbActionRemove: '從下載清單移除',
      thumbActionReading: '正在讀取…',
      thumbActionOpen: '預覽',
      thumbActionOpening: '正在開啟…',
      logThumbOpenFailed: '[預覽] 無法開啟作品 {id}：讀取作品資訊失敗。',
      autoBookmark: '儲存成功後自動收藏作品',
      privateBookmark: '使用私密收藏（推薦）',
      bookmarkHelp: '私密設定僅在自動收藏開啟時生效；自動收藏偏好為本次頁面工作階段狀態。',
      autoDownloadOnLike: '按讚時自動下載',
      autoDownloadOnLikeHelp: '偵測到你在 Pixiv 上按讚（收藏）成功後，自動加入清單並下載原圖。不會重複收藏——該作品會被標記為已收藏，從而略過「儲存成功後自動收藏作品」。',
      likeAutoAdded: '[按讚] 已自動加入並開始下載作品 {id}',
      likeAutoSkipped: '[按讚] 作品 {id} 已在清單中，略過自動下載。',
      likeAutoFailed: '[按讚] 自動下載作品 {id} 失敗：{reason}',
      likeSettingOn: '[設定] 按讚時自動下載已開啟。',
      likeSettingOff: '[設定] 按讚時自動下載已關閉。',
      concurrency: '下載並行數',
      concurrencyOption: '{n} 路',
      safariConcurrencyHelp: 'Safari 實際最多同時取得 {actual} 張圖片。並行數儲存在本機。',
      downloadSize: '下載尺寸',
      downloadSizeAria: '下載尺寸（原圖或一般壓縮版）',
      downloadSizeOriginal: '原圖（預設）',
      downloadSizeRegular: '一般（較小檔案）',
      downloadSizeHelp: '「一般」使用 Pixiv 壓縮版圖片（通常為 JPG），檔案更小、下載更快；動圖與小說不受影響。',
      logDownloadSizeSet: '[設定] 下載尺寸已設為：{size}。',
      filenameTemplateSingle: '單圖作品範本',
      filenameTemplateMulti: '多圖作品範本',
      templateSingleHelp: '僅用於單圖作品（1 頁）。',
      templateMultiHelp: '用於多圖作品（2 頁以上）。',
      templateExample: '範例：',
      varArtist: '作者',
      varTitle: '標題',
      varId: '作品 ID',
      varPage: '頁碼',
      varPageCount: '總頁數',
      varPageSuffix: '多頁後綴',
      varTags: '標籤',
      varDate: '發布日期（YYYY-MM-DD）',
      varBookmarkCount: '收藏數（未知按 0）',
      varArtistId: '作者 ID',
      templateSubfolders: '在檔案名稱範本中用 / 建立子資料夾',
      templateSubfoldersHelp: '開啟後，範本中的 / 會拆分為子資料夾，例如 {artist}/{artist}_{id}。能否真正建立子目錄取決於瀏覽器與 Tampermonkey 的下載支援。',
      templateHint: '範本在觸發儲存時計算；待儲存項目的預覽名稱會隨輸入即時更新。',
      sizeHeading: '圖片尺寸（px）',
      runtimeLog: '執行日誌',
      clearLog: '清空日誌',
      noLogs: '暫無日誌',
      openDownloader: 'Pixiv 下載器',
      pickerActiveShort: '拾取中',
      activeShort: '{n} 取得中',
      waitingShort: '{n} 待處理',
      failedShort: '失敗 {n}',
      pausedShort: '已暫停',
      launcherAria: 'Pixiv 下載器，{meta}',
      tabListAria: '依儲存狀態篩選',
      viewModeAria: '檢視模式',
      viewFlat: '平鋪',
      viewGrouped: '依作品分組',
      viewFlatAria: '平鋪檢視',
      viewGroupedAria: '依作品分組檢視',
      expandAll: '全部展開',
      collapseAll: '全部收合',
      expandGroupAria: '展開作品：{title}',
      collapseGroupAria: '收合作品：{title}',
      groupPagesCount: '共 {total} 頁',
      groupPagesFiltered: '符合 {visible} / 共 {total} 頁',
      groupSummarySaved: '已儲存 {n}',
      groupSummaryActive: '取得中 {n}',
      groupSummaryFailed: '失敗 {n}',
      groupSummaryPending: '待儲存 {n}',
      groupSelected: '已選 {selected}/{total}',
      managerTitle: '圖片瀏覽',
      itemsCount: '共 {n} 項',
      tabAll: '全部',
      tabPending: '未儲存',
      tabSaved: '已儲存',
      closeManager: '關閉圖片瀏覽',
      selectAll: '全選',
      invertSelection: '反選',
      clearSelection: '清除選取',
      batchDelete: '批次刪除',
      batchDeleteAria: '批次刪除目前篩選中的 {n} 條已選記錄',
      retryFailed: '重試失敗項 ({n})',
      retryFailedAria: '重試全部 {n} 個失敗項',
      sort: '排序',
      sortAddedDesc: '加入時間（新→舊）',
      sortAddedAsc: '加入時間（舊→新）',
      sortArtist: '作者名稱',
      sortId: '作品 ID',
      sortPage: '頁碼（依作品）',
      sortFilename: '檔案名稱',
      advancedFilters: '進階篩選',
      hideFilters: '收起篩選',
      filterGroupKeyword: '關鍵字',
      filterGroupScope: '檢索範圍',
      filterGroupType: '作品類型',
      filterGroupRating: '內容分級',
      filterGroupOrientation: '圖片方向',
      filterGroupSize: '圖片尺寸',
      filtersEnabledSummary: '進階篩選已啟用 {count} 組：{names}',
      inspectorKicker: '僅篩選目前清單',
      matchMode: '比對方式',
      matchAll: '包含全部關鍵字（AND）',
      matchAny: '包含任意關鍵字（OR）',
      matchNot: '排除包含關鍵字的圖片（NOT）',
      keywordPlaceholder: '輸入關鍵字，多個關鍵字以空格分隔',
      keywordHelper: '以空格分詞，在下列已選檢索範圍中比對。',
      scopeTitle: '作品標題',
      scopeArtist: '作者名稱',
      scopeId: '作品 ID',
      scopeTags: '作品標籤',
      scopeFilename: '檔案名稱',
      typeIllustration: '插畫',
      typeManga: '漫畫',
      typeUgoira: '動圖（Ugoira）',
      typeNovel: '小說',
      pickerMarkerAdded: '已加入',
      logPickerNovelAdded: '已透過滑鼠拾取加入小說 {id}。',
      logPickerNovelRemoved: '已從下載清單取消小說 {id}。',
      logPickerNovelCancelLocked: '小說 {id} 正在儲存，目前無法從清單取消。',
      ratingGeneral: '全年齡',
      orientationLandscape: '橫版',
      orientationPortrait: '直版',
      orientationSquare: '正方形',
      minWidth: '最小寬度',
      maxWidth: '最大寬度',
      minHeight: '最小高度',
      maxHeight: '最大高度',
      sizeUnlimited: '不限',
      dimensionHelper: '無法取得寬高的作品在尺寸或方向受限時不會命中。',
      dimensionWarningWidth: '最小寬度大於最大寬度，目前不會比對任何圖片。',
      dimensionWarningHeight: '最小高度大於最大高度，目前不會比對任何圖片。',
      filterGroupBookmarks: '收藏數',
      minBookmarks: '最少收藏數',
      maxBookmarks: '最多收藏數',
      filterGroupAi: 'AI 作品',
      aiFilterAll: '全部',
      aiFilterNonAi: '僅非 AI',
      aiFilterAi: '僅 AI',
      filterGroupDate: '發布日期',
      startDate: '起始日期',
      endDate: '結束日期',
      filterInvite: '篩選只作用於已加入下載清單的圖片，不會存取 Pixiv 新搜尋，也不會提前取得原圖。',
      conditionsLive: '條件即時生效',
      resetFilters: '重設篩選',
      visibleLabel: '顯示',
      visibleUnit: '項',
      visibleSelectedLabel: '目前篩選已選',
      totalSelectedLabel: '全部已選',
      hiddenSelection: '· 含其他篩選中的 {n} 項',
      footerNote: '儲存僅觸發瀏覽器下載，最終寫入由瀏覽器決定。已取得的圖片再次儲存時會重複使用快取。',
      emptyNoItemsTitle: '下載清單還是空的',
      emptyNoMatchTitle: '沒有符合目前條件的圖片',
      emptyNoItemsDesc: '關閉圖片瀏覽後，在 Pixiv 頁面點擊「加入下載清單」，或開啟準星拾取器選擇已載入的作品。',
      emptyNoMatchDesc: '可以直接調整篩選或重設進階條件。篩選只影響顯示，不會刪除記錄，也不會改變全部已選數量。',
      emptyResetFilters: '重設篩選',
      emptyViewAll: '查看全部狀態',
      emptyClose: '關閉圖片瀏覽',
      statusSaved: '已觸發儲存',
      statusDownloading: '正在取得原圖 · {p}%',
      statusDownloadingWaiting: '正在取得原圖 · 等待資料',
      statusDownloadingUnknown: '正在取得原圖 · 已接收 {kb} KB',
      statusFetched: '原圖取得完成 · 100%',
      statusQueued: '等待取得原圖',
      statusError: '取得失敗 · 可重新儲存',
      statusPending: '等待選擇儲存',
      mediaWaiting: '等待取得',
      dimsPending: '尺寸待取得',
      sizePending: '尚未取得',
      unknownArtist: '未知作者',
      keepTitle: '保留這張圖片',
      keepLocked: '正在取得原圖，暫時不能選擇',
      keepAria: '保留：{title}',
      removeTitle: '僅移除圖片瀏覽記錄，不刪除磁碟檔案',
      removeLockedTitle: '正在取得原圖，暫時不能刪除記錄',
      removeAria: '移除記錄：{title}',
      cancelTaskTitle: '取消這個任務',
      cancelTaskAria: '取消任務：{title}',
      retryOneTitle: '重新儲存這張圖片',
      retryOneAria: '重試儲存：{title}',
      previewAria: '預覽 {title}，第 {page} 頁，共 {total} 頁',
      bookmarkFailed: '收藏失敗',
      previewModeCached: '已快取原圖 · 本機預覽',
      previewModeOriginal: '原圖 · 線上預覽',
      previewModeThumb: '預覽圖 · 尚未取得原圖',
      previewLoading: '正在載入原圖',
      closePreview: '關閉圖片預覽',
      openInNewTab: '在新分頁開啟目前影像',
      openArtworkPage: '開啟 Pixiv 作品頁',
      previewPrev: '上一張',
      previewNext: '下一張',
      previewFilmstripAria: '圖片導覽',
      previewThumbAria: '檢視第 {index} 張：{title}',
      previewCounter: '{index} / {total}',
      previewCounterAria: '第 {index} 張，共 {total} 張',
      previewMeta: '{artist} · #{id} · 第 {page} 頁，共 {total} 頁',
      previewAltOriginal: '{title} 的原圖',
      previewAltThumb: '{title} 的預覽圖',
      confirmSingleTitle: '移除這張圖片記錄？',
      confirmBatchTitle: '移除 {n} 張圖片記錄？',
      confirmSingleDesc: '「{title}」的記錄將從下載清單中移除。',
      confirmBatchDesc: '這些記錄會從目前下載清單中移除。此操作只影響目前篩選內已選取的可操作記錄。',
      confirmAssurance: '只會移除圖片瀏覽記錄，不會刪除已經寫入磁碟的檔案。尚未儲存的暫存原圖快取會一併釋放。',
      cancel: '取消',
      removeRecord: '移除記錄',
      removeRecords: '移除 {n} 條記錄',
      recordKept: '已保留：{title}',
      recordUnkept: '已取消選擇：{title}',
      recordRemoved: '記錄已移除',
      recordsRemoved: '已移除 {n} 條記錄',
      apiError: 'Pixiv 請求失敗：HTTP {status}',
      apiBodyError: 'Pixiv 傳回錯誤。',
      noPages: '作品 {id} 沒有頁面資料。',
      noImage: '第 {page} 頁沒有可用圖片網址。',
      noGM: 'GM_download 無法使用，請檢查 Tampermonkey 權限。',
      noXHR: 'GM_xmlhttpRequest 無法使用，請更新 Tampermonkey 並檢查腳本權限。',
      emptyImage: 'Pixiv 傳回空圖片檔案。',
      downloaded: '已下載：{name}',
      downloadFailed: '下載失敗：{name}（{reason}）',
      readFailed: '讀取作品 {id} 失敗：{reason}',
      notArtwork: '目前頁面不是作品詳情頁。',
      noWorks: '目前頁面找不到作品連結。',
      scanning: '找到 {n} 個作品，正在讀取資訊……',
      started: '腳本已啟動。',
      pausedLog: '下載佇列已暫停。',
      resumedLog: '下載佇列已繼續。',
      safari: 'Safari 下載行為需要在目前安裝的 Tampermonkey 版本中實測。',
      ready: '就緒。下載前請先登入 Pixiv。',
      artworkDetails: '作品詳情',
      artworkPages: '圖片分頁',
      artworkType: '作品類型',
      logBootBrowser: '[診斷] 瀏覽器類型：{mode}。',
      bootModeSafari: 'Safari 原生儲存',
      bootModeGm: 'GM_download',
      logBootInfo: '加入下載清單只讀取作品資訊和縮圖；點擊「儲存所選」後才請求原圖並自動觸發瀏覽器儲存。',
      logReading: '正在讀取{label}（第 {attempt}/{attempts} 次）……',
      logRequestTimeout: '{label} 請求達到 {seconds} 秒逾時，正在中止……',
      errorRequestTimeoutBody: '請求逾時（{seconds} 秒，包含回應內容讀取）',
      logReadFailed: '{label}讀取失敗：{reason}',
      errorReadFailed: '讀取失敗',
      errorRequestTimeout: '請求逾時（{seconds} 秒）',
      errorCsrfToken: '無法從目前頁面或 Pixiv 首頁讀取 CSRF Token。請確認已登入 Pixiv 後重新整理頁面。',
      errorCsrfTokenStatus: '無法從目前頁面或 Pixiv 首頁讀取 CSRF Token（{status}）。請確認已登入 Pixiv 後重新整理頁面。',
      errorCsrfEmpty: 'Pixiv CSRF Token 為空',
      errorBookmarkHttp: '收藏請求 HTTP {status}{detail}',
      errorColonDetail: '：{detail}',
      errorBookmarkRejected: 'Pixiv 拒絕了收藏請求',
      logBookmarked: '[收藏] 已自動收藏作品：{id}（{privacy}）',
      privacyPrivateShort: '私密',
      privacyPublicShort: '公開',
      logBookmarkFailed: '[收藏失敗] 作品 {id}：{reason}',
      logPickerOn: '滑鼠拾取模式已開啟：左鍵選擇作品，右鍵退出。',
      logPickerOff: '滑鼠拾取模式已關閉。',
      logPickerCancelLocked: '作品 {id} 正在取得原圖，目前無法從清單取消。',
      logPickerRemoved: '已從下載清單取消作品 {id}（{count} 張圖片）。',
      logPickerAdded: '已透過滑鼠拾取加入作品 {id}。',
      logRemovedSaved: '[下載清單] 已從圖片瀏覽移除已儲存記錄（磁碟檔案不受影響）：{name}',
      logRemovedPending: '[下載清單] 已移除待儲存記錄：{name}',
      logRemovedBatch: '[下載清單] 已批次移除 {n} 張圖片記錄。',
      logSkipped: '[下載清單] 已略過：{name}',
      logEnqueued: '已將 {added} 張圖片加入下載清單；僅讀取縮圖，尚未請求原圖。',
      logEnqueuedSkipped: '（略過重複項目 {skipped} 個）',
      logReviewRestored: '[下載清單] 已恢復 {n} 項下載清單。',
      logReviewRestoredInterrupted: '[下載清單] 已恢復 {n} 項下載清單，其中 {m} 項未完成儲存。',
      logAutoResumeStarted: '[儲存] 已自動繼續 {m} 項未完成的儲存。',
      logReadDuplicate: '作品 {id} 正在讀取，已忽略重複請求。',
      logReadDone: '作品 {id} 資訊讀取完成，共 {count} 頁。',
      logSaveTriggeredAgain: '[儲存] 此圖片先前已觸發過儲存，本次再次觸發：{name}',
      logSaveTriggered: '[儲存] 已觸發瀏覽器儲存：{name}',
      errorNativeSaveFailed: '瀏覽器儲存觸發失敗：{reason}',
      logSaveTriggerFailed: '[儲存] 觸發失敗，圖片仍保留在下載清單：{reason}',
      logSaveNoneSelected: '[儲存] 請先勾選至少一張要儲存的圖片。',
      logSaveStarted: '[儲存] 已開始取得 {count} 張圖片的原圖；取得完成後將自動觸發瀏覽器儲存。',
      logSaveQueuedPaused: '[儲存] 已將 {count} 張圖片加入佇列；目前為暫停狀態，繼續後開始取得原圖。',
      logSaveNothingToStart: '[儲存] 沒有可開始的圖片。',
      logGmPreparing: '[儲存] 準備呼叫 GM_download：{name}',
      logGmTimeout: '[儲存] GM_download 60 秒內沒有傳回回呼；原圖已暫存，可重新勾選該圖片並再次儲存。',
      errorGmTimeout: 'GM_download 回呼逾時（60 秒）；原圖已暫存，可重新勾選並再次儲存',
      logDiagTm: '[診斷] Tampermonkey 下載模式：{mode}；Tampermonkey 版本：{version}。',
      unknownValue: '未知',
      logGmOnload: '[儲存] GM_download onload：下載完成。',
      logGmOnerror: '[儲存] GM_download onerror：{reason}{details}',
      logGmOntimeout: '[儲存] GM_download ontimeout：下載逾時。',
      logDiagGmReturn: '[診斷] GM_download 已傳回；傳回值類型：{type}。',
      logGmThrew: '[儲存] 呼叫 GM_download 時擲出例外：{reason}',
      errorDownloadStall: '原圖請求連續 90 秒沒有收到新資料',
      errorDownloadHardTimeout: '原圖請求總時長超過 5 分鐘',
      logDownloadAborted: '[下載] {reason}，主動中止：{name}',
      logDownloadAbortError: '[下載] 中止請求時發生例外：{reason}',
      logTaskCancelQueued: '[下載] 已取消排隊中的任務：{name}',
      logTaskCancelled: '[下載] 已取消任務：{name}',
      errorTaskCancelled: '任務已取消',
      logDownloadStart: '[下載] 開始請求原圖：{name}；目前並行 {active}/{max}。',
      logDownloadResponse: '[下載] 原圖請求傳回：HTTP {status}。',
      errorImageServerHttp: '圖片伺服器 HTTP {status}{statusText}',
      logDownloadBlob: '[下載] Blob 接收完成：{kb} KB。',
      logDownloadOnerror: '[下載] 圖片請求 onerror：HTTP {status}。',
      errorImageRequestFailed: '圖片請求失敗{detail}',
      errorHttpStatusParen: '（HTTP {status}）',
      logDownloadTmTimeout: '[下載] 圖片請求觸發 Tampermonkey 逾時。',
      errorImageTmTimeout: '圖片請求逾時（Tampermonkey）',
      errorBrowserSaveNotTriggered: '瀏覽器儲存未能觸發',
      logFiltersReset: '[篩選] 已恢復預設篩選條件。',
      logAutoBookmarkOn: '[設定] 自動收藏已開啟。',
      logAutoBookmarkOff: '[設定] 自動收藏已關閉。',
      logBookmarkPrivacy: '[設定] 收藏可見性：{privacy}。',
      logConcurrencySet: '[設定] 下載並行數已設為 {n} 路。',
      logConcurrencySetSafari: '[設定] 下載並行數已設為 {n} 路；Safari 實際最多同時取得 {actual} 張。',
      concurrencyHelp: '並行數儲存在本機。',
      downloadedBefore: '已下載過',
      pickerDownloadedBefore: '已下載過',
      skipDownloaded: '略過已下載過的作品',
      skipDownloadedHelp: '開啟後，「儲存所選」會略過下載歷史中已有的作品；直接下載不受影響。',
      autoResumeDownloads: '啟動時自動繼續未完成的儲存',
      autoResumeDownloadsAria: '啟動時自動繼續未完成的儲存（頁面重新載入後自動重新儲存未完成項目）',
      autoResumeDownloadsHelp: '頁面重新載入後，先前排隊中或下載中的項目會恢復為待儲存並自動重新開始儲存；僅對未完成的項目生效，已儲存的不受影響。',
      logAutoResumeDownloadsOn: '[設定] 啟動時自動繼續未完成的儲存已開啟。',
      logAutoResumeDownloadsOff: '[設定] 啟動時自動繼續未完成的儲存已關閉。',
      autoCollect: '自動捲動收集',
      autoCollectStop: '停止收集',
      autoCollectStatus: '自動捲動收集：已發現 {n} 個作品',
      autoCollectActiveShort: '自動收集 {n}',
      autoCollectLimit: '自動捲動收集上限',
      autoCollectLimitAria: '自動捲動收集上限（作品數量）',
      autoCollectLimitOption: '{n} 個作品',
      autoCollectLimitHelp: '自動捲動收集最多加入的作品數量，達到上限後自動停止。',
      settingsGroupUgoira: '動圖（Ugoira）',
      ugoiraMode: '動圖處理方式',
      ugoiraModeAria: '動圖處理方式（下載原圖 ZIP 或轉換為 GIF）',
      ugoiraModeZip: '下載原圖 ZIP',
      ugoiraModeGif: '轉換為 GIF',
      ugoiraModeHelp: '下載動圖時儲存原始 ZIP 壓縮檔，或轉換為可播放的 GIF 動圖。',
      ugoiraGifMaxSize: 'GIF 最大邊長',
      ugoiraGifMaxSizeAria: 'GIF 最大邊長（像素）',
      ugoiraGifMaxSizeOriginal: '原尺寸',
      ugoiraGifMaxSizeOption: '{n} px',
      ugoiraGifMaxSizeHelp: '轉換為 GIF 時，超過該邊長的畫面會等比縮小；選擇「原尺寸」維持原解析度。',
      ugoiraFilenamePreview: '檔名預覽',
      statusConvertingGif: '轉換 GIF {current}/{total}',
      artworkUgoiraMeta: '動圖資訊',
      logUgoiraModeSet: '[動圖] 處理方式已設為：{mode}。',
      logUgoiraGifMaxSizeSet: '[動圖] GIF 最大邊長已設為：{size}。',
      logUgoiraGifStart: '[動圖] 開始將作品 {id} 轉換為 GIF（{frames} 幀）。',
      logUgoiraGifDone: '[動圖] GIF 轉換完成：{name}（{frames} 幀，{kb} KB）。',
      errorUgoiraMetaFailed: '取得動圖資訊失敗：{reason}',
      errorUgoiraMetaMissing: '動圖資訊缺少影格資料，無法轉換為 GIF',
      errorUgoiraBadZip: '動圖 ZIP 資料損毀或缺少影格檔案：{detail}',
      errorUgoiraUnsupportedMethod: '不支援的 ZIP 壓縮方式（方法 {method}）',
      errorUgoiraDeflateUnavailable: '目前環境不支援 deflate-raw 解壓縮，無法轉換為 GIF',
      errorUgoiraDecodeFailed: 'GIF 影格解碼失敗：{detail}',
      errorUgoiraEncodeFailed: 'GIF 編碼失敗：{detail}',
      logAutoCollectStart: '[自動捲動收集] 開始收集目前頁面作品（上限 {limit} 個）。',
      logAutoCollectRound: '[自動捲動收集] 第 {round} 輪：新增 {added} 個，共 {total} 個。',
      logAutoCollectStopLimit: '[自動捲動收集] 已達到上限 {limit} 個，停止收集。',
      logAutoCollectStopNoMore: '[自動捲動收集] 沒有更多新內容，停止收集（共 {total} 個）。',
      logAutoCollectStopUser: '[自動捲動收集] 已停止收集（共 {total} 個）。',
      logAutoCollectStopNavigated: '[自動捲動收集] 頁面已切換，停止收集（共 {total} 個）。',
      logAutoCollectError: '[自動捲動收集] 發生錯誤，已停止：{reason}',
      logAutoCollectLimitSet: '[設定] 自動捲動收集上限已設為 {n} 個。',
      logSkipDownloadedOn: '[設定] 略過已下載過的作品已開啟。',
      logSkipDownloadedOff: '[設定] 略過已下載過的作品已關閉。',
      logSkipDownloaded: '[儲存] 已略過 {n} 張已下載過的圖片。',
      historyCount: '下載歷史：{n} 個作品',
      clearHistory: '清除下載歷史',
      confirmHistoryTitle: '清除下載歷史？',
      confirmHistoryDesc: '將移除 {n} 個作品的下載記錄；清單中「已下載過」標記也會一併清除，已下載的檔案不受影響。',
      confirmHistoryAssurance: '此操作只清除下載歷史記錄，不會刪除磁碟上的檔案。',
      historyCleared: '下載歷史已清除',
      logHistoryCleared: '[下載歷史] 已清除全部下載歷史（{n} 個作品）。',
      directDownloadCurrent: '直接下載目前作品',
      directDownloadTitleReady: '立即儲存目前作品的全部圖片（無需先加入清單）',
      directDownloadTitleDisabled: '僅作品頁可用：開啟 Pixiv 作品頁後可直接下載目前作品',
      logDirectDownloadStart: '[直接下載] 作品 {id}：開始儲存 {n} 張圖片。',
      logDirectDownloadNoArtwork: '[直接下載] 目前頁面不是作品頁，無法直接下載。',
      logDirectDownloadEmpty: '[直接下載] 作品 {id} 沒有可儲存的圖片（可能正在取得中或讀取失敗）。',
      addByIdList: '依作品 ID 加入',
      idDialogDesc: '每行一個作品 ID，也可用空格或逗號分隔，或直接貼上作品連結。無效內容會被忽略，單次最多 300 個。',
      idDialogPlaceholder: '例如：\n12345678\nhttps://www.pixiv.net/artworks/87654321',
      idDialogInputAria: '作品 ID 或作品連結列表',
      idDialogConfirm: '加入',
      idDialogNoValid: '沒有找到有效的作品 ID 或作品連結。',
      logIdAddStart: '[依 ID 加入] 開始處理 {n} 個作品（忽略無效項 {invalid} 個）。',
      logIdAddTruncated: '[依 ID 加入] 單次最多加入 {max} 個作品，已截斷超出的 {extra} 個。',
      logIdAddProgress: '[依 ID 加入] 正在處理 {current}/{total}：作品 {id}。',
      logIdAddSummary: '[依 ID 加入] 完成：已加入 {added} 個，略過重複 {duplicate} 個，失敗 {failed} 個。',
      novelDetails: '小說詳情',
      errorNovelLoginRequired: '需要登入 Pixiv 才能讀取這篇小說（HTTP {status}）',
      errorNovelEmptyContent: '小說正文為空，無法儲存。',
      novelTxtTitle: '標題',
      novelTxtAuthor: '作者',
      novelTxtId: '作品 ID',
      novelTxtTags: '標籤',
      novelTxtDate: '發布日期',
      novelWords: '{n} 字',
      previewModeNovel: '小說封面',
      previewAltNovel: '{title} 的封面',
      previewMetaNovel: '{artist} · #{id}',
      logNovelReadDone: '小說 {id} 資訊讀取完成。',
      novelReadFailed: '讀取小說 {id} 失敗：{reason}',
      logNovelEnqueued: '已將 {added} 篇小說加入下載清單。',
      logNovelFetchStart: '[下載] 開始讀取小說正文：{name}；目前並行 {active}/{max}。',
      logNovelFetched: '[下載] 小說正文讀取完成：{kb} KB。',
      logNovelBookmarked: '[收藏] 已自動收藏小說：{id}（{privacy}）',
      directDownloadTitleReadyNovel: '立即儲存目前小說為 TXT（無需先加入清單）',
      logNovelDirectStart: '[直接下載] 小說 {id}：開始儲存 TXT。',
      logNovelSaveStarted: '[儲存] 已開始儲存 {count} 篇小說的 TXT。',
    },
    'ja': {
      hideDownloader: 'ダウンローダーを隠す',
      collect: 'ダウンロードリストに追加',
      primaryActionsAria: '主な操作',
      pickerLabel: 'マウスで作品を選択',
      pickerTitleOff: 'マウスで作品を選択：左クリックで作品を選択、右クリックで終了',
      pickerTitleOn: '選択モード中：左クリックで作品を選択、右クリックで終了',
      pickerModeOn: '選択モード中 · 左クリックで作品を選択、右クリックで終了',
      saveSelected: '選択した作品を保存（{n}）',
      saveTipReady: '他のフィルターで選択した項目も含め、チェック済みをすべて保存',
      saveTipEmpty: '先に保存する画像を選択してください',
      bookmarkSelected: '選択をブックマーク ({n})',
      bookmarkSelectedTipReady: '選択した作品をまとめて Pixiv にブックマークします。タグの追加や公開・非公開の選択ができます',
      bookmarkSelectedTipEmpty: 'ブックマークできる選択作品がありません',
      bookmarkDialogTitle: '一括ブックマーク',
      bookmarkDialogDesc: '選択した {n} 件の作品をブックマークします（ブックマーク済みはスキップ）。',
      bookmarkTagsLabel: 'タグ（任意）',
      bookmarkTagsPlaceholder: '例：tag1, tag2',
      bookmarkTagsHelp: 'カンマまたは空白で区切ります。重複と空の項目は自動的に除去されます。',
      bookmarkPrivacyLabel: '公開範囲',
      bookmarkPrivateOption: '非公開ブックマーク（推奨）',
      bookmarkPublicOption: '公開ブックマーク',
      bookmarkConfirm: 'ブックマーク',
      bookmarkProgress: 'ブックマーク中 {i}/{n}',
      logBatchBookmarkSummary: '[一括ブックマーク] 完了：ブックマーク {bookmarked}、スキップ {skipped}、失敗 {failed}',
      readingItems: '現在のページに読み込まれた作品を取得中…',
      taskQueue: 'タスクキュー',
      phaseIdle: '待機なし',
      phaseWaiting: '待機中',
      phaseActive: '取得中',
      phasePaused: '一時停止中',
      pause: '一時停止',
      resume: '再開',
      pauseAria: 'ダウンロードキューを一時停止',
      resumeAria: 'ダウンロードキューを再開',
      taskProgress: '今回のタスク進捗',
      progressAria: '今回のタスク進捗',
      progressValueText: '{total} 件中 {finished} 件の処理が完了',
      currentQueue: '現在のキュー',
      waiting: '待機中',
      fetching: '取得中',
      sessionResults: '今回の結果',
      saveTriggered: '保存を開始済み',
      failed: '失敗',
      skipped: 'スキップ',
      pausedNote: '一時停止すると新しいタスクは始まりません。開始済みのリクエストは完了または失敗するまで続きます。',
      saveDisclaimer: '保存はブラウザーのダウンロードを開始するだけで、最終的な書き込みはブラウザーが行います。',
      reviewList: 'ダウンロードリスト',
      openManager: 'ブラウズを開く',
      railEmpty: 'ダウンロードリストは空です。Pixiv の作品ページで「ダウンロードリストに追加」またはマウスの選択ツールを使い始めてください。',
      settings: '設定',
      closeSettings: '設定を閉じる',
      settingsSectionsAria: '設定セクション',
      settingsGroupBookmark: 'ブックマーク',
      settingsGroupLike: 'いいね',
      settingsGroupDownload: 'ダウンロード',
      settingsGroupNaming: 'ファイル名',
      settingsGroupInterface: '外観',
      theme: 'テーマ',
      themeFollowSystem: 'システムに従う',
      themeLight: 'ライト',
      themeDark: 'ダーク',
      themeHelp: '「システムに従う」は端末の外観に合わせて自動で切り替わります。ライト／ダークを固定することもできます。',
      language: '言語',
      languageFollowBrowser: 'ブラウザに従う',
      languageHelp: '切り替えると画面がすぐに更新されます。ダウンロードリスト、タスク、設定は保持されます。',
      hotkeyToggle: 'ショートカットでパネルを表示/非表示',
      hotkeyHelp: '{key} でダウンローダーパネルの表示を切り替えます。文字入力中やダイアログ表示中は無効です。',
      hotkeyAria: 'パネル表示を切り替えるショートカットを有効にする',
      pickerHotkeyLabel: 'ピッカーのショートカット',
      pickerHotkeyAria: 'ピッカーのショートカット（現在 {key}）。押して新しいショートカットを記録します',
      pickerHotkeyHelp: '{key} でマウスピッカーをオン／オフします。文字入力中やダイアログ表示中は無効です。ボタンを押すと新しいショートカットを記録できます。',
      pickerHotkeyRecord: 'ショートカットを押してください…',
      pickerHotkeyRecordingAria: 'ピッカーのショートカットを記録中です。新しいキーの組み合わせを押してください。Esc でキャンセルします',
      pickerHotkeyReset: 'デフォルトに戻す',
      pickerHotkeyResetAria: 'ピッカーのショートカットをデフォルトの {key} に戻す',
      pickerHotkeyErrorModifier: '修飾キー（Ctrl、Alt、Meta、Shift）のいずれかと通常キーの組み合わせ、または F1〜F12 のファンクションキーが必要です。',
      pickerHotkeyErrorConflict: 'パネルのショートカット {key} と競合します。別の組み合わせを選んでください。',
      hoverZoomEnabled: 'ホバーでサムネイルを拡大',
      hoverZoomEnabledAria: 'ホバーでサムネイルを拡大（画像ブラウザーのカードにマウスを合わせると拡大プレビューを表示）',
      hoverZoomEnabledHelp: 'マウスホバー対応デバイスで、画像ブラウザーのカードに約 0.35 秒マウスを合わせると拡大プレビューを表示します。画像ブラウザー（フラット／グループ表示）のみが対象で、クリック・選択・プレビューボタンには影響しません。',
      thumbActionsEnabled: 'サムネイルのクイックボタン',
      thumbActionsEnabledAria: 'サムネイルのクイックボタン（サムネイルにダウンロードリストへの追加と一時プレビューボタンを表示）',
      thumbActionsEnabledHelp: 'Pixiv ページの表示中のサムネイル左下に 2 つのボタンを表示します：ダウンロードリストに追加（追加済みは ✓、再クリックで削除）と一時プレビュー（ダウンロードリストに追加せず、プレビューを直接開く）。タッチデバイスでは常に表示され、マウスデバイスではサムネイルにホバーすると表示されます。',
      thumbActionAdd: 'ダウンロードリストに追加',
      thumbActionRemove: 'ダウンロードリストから削除',
      thumbActionReading: '読み込み中…',
      thumbActionOpen: 'プレビュー',
      thumbActionOpening: '開いています…',
      logThumbOpenFailed: '[プレビュー] 作品 {id} を開けません：作品情報の取得に失敗しました。',
      autoBookmark: '保存成功後に作品を自動ブックマーク',
      privateBookmark: '非公開でブックマーク（推奨）',
      bookmarkHelp: '非公開設定は自動ブックマークが有効な場合のみ適用されます。自動ブックマークの設定はこのページを開いている間だけ保持されます。',
      autoDownloadOnLike: 'いいね時に自動ダウンロード',
      autoDownloadOnLikeHelp: 'Pixiv で作品へのいいね（ブックマーク）が成功すると、自動でリストに追加して元画像をダウンロードします。二重にブックマークはせず、その作品はブックマーク済みとして扱われるため「保存成功後に作品を自動ブックマーク」はスキップされます。',
      likeAutoAdded: '[いいね] 作品 {id} を自動で追加し、ダウンロードを開始しました',
      likeAutoSkipped: '[いいね] 作品 {id} はリストに追加済みのため、自動ダウンロードをスキップしました。',
      likeAutoFailed: '[いいね] 作品 {id} の自動ダウンロードに失敗：{reason}',
      likeSettingOn: '[設定] いいね時の自動ダウンロードを有効にしました。',
      likeSettingOff: '[設定] いいね時の自動ダウンロードを無効にしました。',
      concurrency: 'ダウンロード並列数',
      concurrencyOption: '{n} 並列',
      safariConcurrencyHelp: 'Safari では実際に最大 {actual} 枚まで同時取得します。並列数はこの端末に保存されます。',
      downloadSize: 'ダウンロードサイズ',
      downloadSizeAria: 'ダウンロードサイズ（オリジナルまたは通常の圧縮版）',
      downloadSizeOriginal: 'オリジナル（デフォルト）',
      downloadSizeRegular: '通常（小さいファイル）',
      downloadSizeHelp: '「通常」は Pixiv の圧縮版画像（通常は JPG）を使用し、ファイルサイズが小さくダウンロードも速くなります。動画と小説には影響しません。',
      logDownloadSizeSet: '[設定] ダウンロードサイズを「{size}」に設定しました。',
      filenameTemplateSingle: '単一画像テンプレート',
      filenameTemplateMulti: '複数画像テンプレート',
      templateSingleHelp: '1 枚だけの作品に使用します。',
      templateMultiHelp: '複数ページの作品（2 ページ以上）に使用します。',
      templateExample: '例：',
      varArtist: '作者',
      varTitle: 'タイトル',
      varId: '作品 ID',
      varPage: 'ページ',
      varPageCount: '総ページ数',
      varPageSuffix: '複数ページの接尾辞',
      varTags: 'タグ',
      varDate: '投稿日（YYYY-MM-DD）',
      varBookmarkCount: 'ブックマーク数（不明時は 0）',
      varArtistId: '作者 ID',
      templateSubfolders: 'ファイル名テンプレートで / をサブフォルダーとして使う',
      templateSubfoldersHelp: '有効にすると、テンプレート内の / がサブフォルダーとして分割されます（例：{artist}/{artist}_{id}）。実際にサブフォルダーを作成できるかはブラウザーと Tampermonkey のダウンロード対応によります。',
      templateHint: 'テンプレートは保存時に計算されます。未保存項目のプレビュー名は入力に合わせて更新されます。',
      sizeHeading: '画像サイズ（px）',
      runtimeLog: '実行ログ',
      clearLog: 'ログを消去',
      noLogs: 'ログはありません',
      openDownloader: 'Pixiv ダウンローダー',
      pickerActiveShort: '選択中',
      activeShort: '{n} 取得中',
      waitingShort: '{n} 待機中',
      failedShort: '失敗 {n}',
      pausedShort: '一時停止中',
      launcherAria: 'Pixiv ダウンローダー、{meta}',
      tabListAria: '保存状態で絞り込む',
      viewModeAria: '表示モード',
      viewFlat: 'フラット',
      viewGrouped: '作品ごと',
      viewFlatAria: 'フラット表示',
      viewGroupedAria: '作品ごとのグループ表示',
      expandAll: 'すべて展開',
      collapseAll: 'すべて折りたたむ',
      expandGroupAria: '作品を展開：{title}',
      collapseGroupAria: '作品を折りたたむ：{title}',
      groupPagesCount: '全 {total} ページ',
      groupPagesFiltered: '一致 {visible} / 全 {total} ページ',
      groupSummarySaved: '保存済み {n}',
      groupSummaryActive: '取得中 {n}',
      groupSummaryFailed: '失敗 {n}',
      groupSummaryPending: '保存待ち {n}',
      groupSelected: '選択済み {selected}/{total}',
      managerTitle: '画像ブラウズ',
      itemsCount: '全 {n} 件',
      tabAll: 'すべて',
      tabPending: '未保存',
      tabSaved: '保存済み',
      closeManager: '画像ブラウズを閉じる',
      selectAll: 'すべて選択',
      invertSelection: '選択反転',
      clearSelection: '選択解除',
      batchDelete: '一括削除',
      batchDeleteAria: '現在のフィルターで選択中の {n} 件を一括削除',
      retryFailed: '失敗項目を再試行 ({n})',
      retryFailedAria: '失敗した {n} 件をすべて再試行',
      sort: '並び替え',
      sortAddedDesc: '追加日時（新しい順）',
      sortAddedAsc: '追加日時（古い順）',
      sortArtist: '作者名',
      sortId: '作品 ID',
      sortPage: 'ページ（作品ごと）',
      sortFilename: 'ファイル名',
      advancedFilters: '詳細フィルター',
      hideFilters: 'フィルターを隠す',
      filterGroupKeyword: 'キーワード',
      filterGroupScope: '検索範囲',
      filterGroupType: '作品タイプ',
      filterGroupRating: 'コンテンツ区分',
      filterGroupOrientation: '画像の向き',
      filterGroupSize: '画像サイズ',
      filtersEnabledSummary: '詳細フィルター {count} 件が有効：{names}',
      inspectorKicker: '現在のリストのみ',
      matchMode: '一致方法',
      matchAll: 'すべてのキーワードを含む（AND）',
      matchAny: 'いずれかのキーワードを含む（OR）',
      matchNot: 'キーワードを含む画像を除外（NOT）',
      keywordPlaceholder: 'キーワードを入力（複数はスペース区切り）',
      keywordHelper: 'スペースで区切り、下で選んだ範囲から検索します。',
      scopeTitle: '作品タイトル',
      scopeArtist: '作者名',
      scopeId: '作品 ID',
      scopeTags: '作品タグ',
      scopeFilename: 'ファイル名',
      typeIllustration: 'イラスト',
      typeManga: '漫画',
      typeUgoira: 'うごイラ（Ugoira）',
      typeNovel: '小説',
      pickerMarkerAdded: '追加済み',
      logPickerNovelAdded: 'マウスピッカーで小説 {id} を追加しました。',
      logPickerNovelRemoved: 'ダウンロードリストから小説 {id} を削除しました。',
      logPickerNovelCancelLocked: '小説 {id} は保存中のため、リストから削除できません。',
      ratingGeneral: '全年齢',
      orientationLandscape: '横向き',
      orientationPortrait: '縦向き',
      orientationSquare: '正方形',
      minWidth: '最小幅',
      maxWidth: '最大幅',
      minHeight: '最小高さ',
      maxHeight: '最大高さ',
      sizeUnlimited: '指定なし',
      dimensionHelper: '幅・高さが不明な作品は、サイズまたは向きを制限すると一致しません。',
      dimensionWarningWidth: '最小幅が最大幅を超えているため、現在どの画像にも一致しません。',
      dimensionWarningHeight: '最小高さが最大高さを超えているため、現在どの画像にも一致しません。',
      filterGroupBookmarks: 'ブックマーク数',
      minBookmarks: '最小ブックマーク数',
      maxBookmarks: '最大ブックマーク数',
      filterGroupAi: 'AI 作品',
      aiFilterAll: 'すべて',
      aiFilterNonAi: 'AI 以外のみ',
      aiFilterAi: 'AI のみ',
      filterGroupDate: '投稿日',
      startDate: '開始日',
      endDate: '終了日',
      filterInvite: 'フィルターはダウンロードリストに追加済みの画像だけに適用されます。Pixiv で新たに検索せず、元画像も先に取得しません。',
      conditionsLive: '条件は即時反映',
      resetFilters: 'フィルターをリセット',
      visibleLabel: '表示',
      visibleUnit: '件',
      visibleSelectedLabel: '現在のフィルターで選択',
      totalSelectedLabel: '全体で選択',
      hiddenSelection: '· 他のフィルターで選択中の {n} 件を含む',
      footerNote: '保存はブラウザーのダウンロードを開始するだけで、最終的な書き込みはブラウザーが行います。取得済み画像の再保存ではキャッシュを再利用します。',
      emptyNoItemsTitle: 'ダウンロードリストはまだ空です',
      emptyNoMatchTitle: '現在の条件に一致する画像がありません',
      emptyNoItemsDesc: '画像ブラウズを閉じて Pixiv ページの「ダウンロードリストに追加」を押すか、選択ツールで読み込み済みの作品を選んでください。',
      emptyNoMatchDesc: 'フィルターを調整するか詳細条件をリセットしてください。表示だけが変わり、記録は削除されず、全体の選択数も変わりません。',
      emptyResetFilters: 'フィルターをリセット',
      emptyViewAll: 'すべての状態を表示',
      emptyClose: '画像ブラウズを閉じる',
      statusSaved: '保存を開始済み',
      statusDownloading: '元画像を取得中 · {p}%',
      statusDownloadingWaiting: '元画像を取得中 · データ待ち',
      statusDownloadingUnknown: '元画像を取得中 · 受信済み {kb} KB',
      statusFetched: '元画像の取得完了 · 100%',
      statusQueued: '元画像の取得待ち',
      statusError: '取得失敗 · 再保存で再試行可能',
      statusPending: '保存の選択待ち',
      mediaWaiting: '取得待ち',
      dimsPending: 'サイズは未取得',
      sizePending: '未取得',
      unknownArtist: '作者不明',
      keepTitle: 'この画像を残す',
      keepLocked: '元画像を取得中のため選択できません',
      keepAria: '残す：{title}',
      removeTitle: 'ブラウズの記録だけを削除し、ディスク上のファイルは削除しません',
      removeLockedTitle: '元画像を取得中のため記録を削除できません',
      removeAria: '記録を削除：{title}',
      cancelTaskTitle: 'このタスクをキャンセル',
      cancelTaskAria: 'タスクをキャンセル：{title}',
      retryOneTitle: 'この画像を再保存',
      retryOneAria: '再試行：{title}',
      previewAria: '{title} をプレビュー、{page} / {total} ページ',
      bookmarkFailed: 'ブックマーク失敗',
      previewModeCached: 'キャッシュ済み元画像 · ローカルプレビュー',
      previewModeOriginal: '元画像 · オンラインプレビュー',
      previewModeThumb: 'プレビュー画像 · 元画像は未取得',
      previewLoading: '元画像を読み込み中',
      closePreview: '画像プレビューを閉じる',
      openInNewTab: '現在の画像を新しいタブで開く',
      openArtworkPage: 'Pixiv 作品ページを開く',
      previewPrev: '前の画像',
      previewNext: '次の画像',
      previewFilmstripAria: '画像ナビゲーション',
      previewThumbAria: '{index} 枚目を表示：{title}',
      previewCounter: '{index} / {total}',
      previewCounterAria: '{index} / {total} 枚',
      previewMeta: '{artist} · #{id} · {page} / {total} ページ',
      previewAltOriginal: '{title} の元画像',
      previewAltThumb: '{title} のプレビュー画像',
      confirmSingleTitle: 'この画像の記録を削除しますか？',
      confirmBatchTitle: '{n} 件の画像記録を削除しますか？',
      confirmSingleDesc: '「{title}」の記録をダウンロードリストから削除します。',
      confirmBatchDesc: 'これらの記録を現在のダウンロードリストから削除します。操作できるのは現在のフィルターで選択中の項目だけです。',
      confirmAssurance: 'ブラウズの記録だけを削除し、ディスクに保存済みのファイルは削除しません。未保存の一時的な元画像キャッシュも解放されます。',
      cancel: 'キャンセル',
      removeRecord: '記録を削除',
      removeRecords: '{n} 件の記録を削除',
      recordKept: '保持しました：{title}',
      recordUnkept: '選択を解除しました：{title}',
      recordRemoved: '記録を削除しました',
      recordsRemoved: '{n} 件の記録を削除しました',
      apiError: 'Pixivリクエスト失敗：HTTP {status}',
      apiBodyError: 'Pixivからエラーが返されました。',
      noPages: '作品 {id} のページデータがありません。',
      noImage: '{page} ページ目に有効な画像URLがありません。',
      noGM: 'GM_downloadを利用できません。Tampermonkeyの権限を確認してください。',
      noXHR: 'GM_xmlhttpRequestを利用できません。Tampermonkeyを更新し、権限を確認してください。',
      emptyImage: 'Pixivから空の画像ファイルが返されました。',
      downloaded: 'ダウンロード済み：{name}',
      downloadFailed: '失敗：{name}（{reason}）',
      readFailed: '作品 {id} の読み込みに失敗：{reason}',
      notArtwork: '現在のページは作品詳細ページではありません。',
      noWorks: '現在のページに作品リンクがありません。',
      scanning: '{n} 件の作品が見つかりました。情報を読み込んでいます…',
      started: 'ユーザースクリプトを開始しました。',
      pausedLog: 'キューを一時停止しました。',
      resumedLog: 'キューを再開しました。',
      safari: 'Safariのダウンロード動作は、インストール済みのTampermonkeyで確認してください。',
      ready: '準備完了。ダウンロード前にPixivへログインしてください。',
      artworkDetails: '作品詳細',
      artworkPages: '作品ページ',
      artworkType: '作品タイプ',
      logBootBrowser: '[診断] ブラウザー種別：{mode}。',
      bootModeSafari: 'Safari ネイティブ保存',
      bootModeGm: 'GM_download',
      logBootInfo: 'ダウンロードリストへの追加時は作品情報とサムネイルのみを読み込み、「選択した作品を保存」を押すとオリジナル画像を取得してブラウザー保存を開始します。',
      logReading: '{label}を読み込んでいます（{attempt}/{attempts} 回目）…',
      logRequestTimeout: '{label} のリクエストが {seconds} 秒でタイムアウトしました。中止しています…',
      errorRequestTimeoutBody: 'リクエストがタイムアウトしました（本文を含む{seconds}秒）',
      logReadFailed: '{label}の読み込みに失敗：{reason}',
      errorReadFailed: '読み込みに失敗しました',
      errorRequestTimeout: 'リクエストがタイムアウトしました（{seconds} 秒）',
      errorCsrfToken: '現在のページまたは Pixiv トップページから CSRF Token を取得できません。Pixiv にログインしてページを再読み込みしてください。',
      errorCsrfTokenStatus: '現在のページまたは Pixiv トップページから CSRF Token を取得できません（{status}）。Pixiv にログインしてページを再読み込みしてください。',
      errorCsrfEmpty: 'Pixiv CSRF Token が空です',
      errorBookmarkHttp: 'ブックマークリクエスト HTTP {status}{detail}',
      errorColonDetail: '：{detail}',
      errorBookmarkRejected: 'Pixiv がブックマークリクエストを拒否しました',
      logBookmarked: '[ブックマーク] 作品を自動ブックマークしました：{id}（{privacy}）',
      privacyPrivateShort: '非公開',
      privacyPublicShort: '公開',
      logBookmarkFailed: '[ブックマーク失敗] 作品 {id}：{reason}',
      logPickerOn: 'マウスピッカーモードを開始しました：左クリックで作品を選択、右クリックで終了。',
      logPickerOff: 'マウスピッカーモードを終了しました。',
      logPickerCancelLocked: '作品 {id} はオリジナル画像を取得中のため、リストからキャンセルできません。',
      logPickerRemoved: 'ダウンロードリストから作品 {id} を削除しました（{count} 枚）。',
      logPickerAdded: 'マウスピッカーで作品 {id} を追加しました。',
      logRemovedSaved: '[ダウンロードリスト] 保存済みレコードを画像ブラウズから削除しました（ディスク上のファイルは残ります）：{name}',
      logRemovedPending: '[ダウンロードリスト] 保存待ちレコードを削除しました：{name}',
      logRemovedBatch: '[ダウンロードリスト] {n} 件の画像レコードを一括削除しました。',
      logSkipped: '[ダウンロードリスト] スキップしました：{name}',
      logEnqueued: '{added} 枚の画像をダウンロードリストに追加しました。サムネイルのみ取得し、オリジナル画像は未取得です。',
      logEnqueuedSkipped: '（重複 {skipped} 件をスキップ）',
      logReviewRestored: '[ダウンロードリスト] {n} 件のダウンロードリストを復元しました。',
      logReviewRestoredInterrupted: '[ダウンロードリスト] {n} 件のダウンロードリストを復元しました（うち {m} 件は保存が未完了）。',
      logAutoResumeStarted: '[保存] 未完了の保存 {m} 件を自動で再開しました。',
      logReadDuplicate: '作品 {id} は読み込み中のため、重複リクエストを無視しました。',
      logReadDone: '作品 {id} の情報読み込み完了。全 {count} ページ。',
      logSaveTriggeredAgain: '[保存] この画像は以前にも保存を開始済みです。今回もう一度開始します：{name}',
      logSaveTriggered: '[保存] ブラウザー保存を開始：{name}',
      errorNativeSaveFailed: 'ブラウザー保存の開始に失敗しました：{reason}',
      logSaveTriggerFailed: '[保存] 開始に失敗しました。画像はダウンロードリストに残っています：{reason}',
      logSaveNoneSelected: '[保存] 保存する画像を少なくとも 1 枚選択してください。',
      logSaveStarted: '[保存] {count} 枚のオリジナル画像の取得を開始しました。取得後にブラウザー保存を自動で開始します。',
      logSaveQueuedPaused: '[保存] {count} 枚の画像をキューに追加しました。現在一時停止中のため、再開後に取得を開始します。',
      logSaveNothingToStart: '[保存] 開始できる画像がありません。',
      logGmPreparing: '[保存] GM_download を呼び出します：{name}',
      logGmTimeout: '[保存] GM_download から 60 秒以内にコールバックがありませんでした。オリジナル画像はキャッシュ済みのため、再度選択して保存できます。',
      errorGmTimeout: 'GM_download のコールバックがタイムアウトしました（60 秒）。オリジナル画像はキャッシュ済みのため、再度選択して保存できます',
      logDiagTm: '[診断] Tampermonkey ダウンロードモード：{mode}；Tampermonkey バージョン：{version}。',
      unknownValue: '不明',
      logGmOnload: '[保存] GM_download onload：ダウンロード完了。',
      logGmOnerror: '[保存] GM_download onerror：{reason}{details}',
      logGmOntimeout: '[保存] GM_download ontimeout：ダウンロードがタイムアウトしました。',
      logDiagGmReturn: '[診断] GM_download が返りました。戻り値の型：{type}。',
      logGmThrew: '[保存] GM_download の呼び出しで例外が発生しました：{reason}',
      errorDownloadStall: 'オリジナル画像のリクエストで 90 秒間新しいデータを受信しませんでした',
      errorDownloadHardTimeout: 'オリジナル画像のリクエストが合計 5 分を超えました',
      logDownloadAborted: '[ダウンロード] {reason} のため中止しました：{name}',
      logDownloadAbortError: '[ダウンロード] リクエスト中止時に例外が発生しました：{reason}',
      logTaskCancelQueued: '[ダウンロード] 待機中のタスクをキャンセルしました：{name}',
      logTaskCancelled: '[ダウンロード] タスクをキャンセルしました：{name}',
      errorTaskCancelled: 'タスクがキャンセルされました',
      logDownloadStart: '[ダウンロード] オリジナル画像のリクエストを開始：{name}；現在の並列数 {active}/{max}。',
      logDownloadResponse: '[ダウンロード] オリジナル画像の応答：HTTP {status}。',
      errorImageServerHttp: '画像サーバー HTTP {status}{statusText}',
      logDownloadBlob: '[ダウンロード] Blob 受信完了：{kb} KB。',
      logDownloadOnerror: '[ダウンロード] 画像リクエスト onerror：HTTP {status}。',
      errorImageRequestFailed: '画像リクエストに失敗しました{detail}',
      errorHttpStatusParen: '（HTTP {status}）',
      logDownloadTmTimeout: '[ダウンロード] 画像リクエストが Tampermonkey のタイムアウトになりました。',
      errorImageTmTimeout: '画像リクエストがタイムアウトしました（Tampermonkey）',
      errorBrowserSaveNotTriggered: 'ブラウザー保存を開始できませんでした',
      logFiltersReset: '[フィルター] デフォルトのフィルター条件に戻しました。',
      logAutoBookmarkOn: '[設定] 自動ブックマークを有効にしました。',
      logAutoBookmarkOff: '[設定] 自動ブックマークを無効にしました。',
      logBookmarkPrivacy: '[設定] ブックマークの公開範囲：{privacy}。',
      logConcurrencySet: '[設定] ダウンロード並列数を {n} に設定しました。',
      logConcurrencySetSafari: '[設定] ダウンロード並列数を {n} に設定しました；Safari では実際の最大同時取得数は {actual} 枚です。',
      concurrencyHelp: '並列数はこの端末に保存されます。',
      downloadedBefore: 'ダウンロード済み',
      pickerDownloadedBefore: 'ダウンロード済み',
      skipDownloaded: 'ダウンロード済みの作品をスキップ',
      skipDownloadedHelp: '有効にすると、「選択した作品を保存」はダウンロード履歴にある作品をスキップします。直接ダウンロードには適用されません。',
      autoResumeDownloads: '起動時に未完了の保存を自動で再開',
      autoResumeDownloadsAria: '起動時に未完了の保存を自動で再開（ページ再読み込み後に未完了項目の保存を自動再開）',
      autoResumeDownloadsHelp: 'ページを再読み込みすると、以前キュー待ちまたはダウンロード中だった項目が保存待ちに戻り、自動で保存を再開します。未完了の項目のみが対象で、保存済みの項目には影響しません。',
      logAutoResumeDownloadsOn: '[設定] 「起動時に未完了の保存を自動で再開」を有効にしました。',
      logAutoResumeDownloadsOff: '[設定] 「起動時に未完了の保存を自動で再開」を無効にしました。',
      autoCollect: '自動スクロール収集',
      autoCollectStop: '収集を停止',
      autoCollectStatus: '自動スクロール収集：{n} 件の作品を検出',
      autoCollectActiveShort: '自動収集 {n}',
      autoCollectLimit: '自動スクロール収集の上限',
      autoCollectLimitAria: '自動スクロール収集の上限（作品数）',
      autoCollectLimitOption: '{n} 件',
      autoCollectLimitHelp: '自動スクロール収集で追加する作品数の上限です。上限に達すると自動的に停止します。',
      settingsGroupUgoira: '動画（Ugoira）',
      ugoiraMode: '動画の処理方法',
      ugoiraModeAria: '動画の処理方法（元の ZIP を保存、または GIF に変換）',
      ugoiraModeZip: '元の ZIP を保存',
      ugoiraModeGif: 'GIF に変換',
      ugoiraModeHelp: '動画をダウンロードするとき、元の ZIP を保存するか、再生できる GIF に変換します。',
      ugoiraGifMaxSize: 'GIF の最大辺',
      ugoiraGifMaxSizeAria: 'GIF の最大辺（ピクセル）',
      ugoiraGifMaxSizeOriginal: '元のサイズ',
      ugoiraGifMaxSizeOption: '{n} px',
      ugoiraGifMaxSizeHelp: 'GIF に変換するとき、最大辺を超える画像は縦横比を保って縮小されます。「元のサイズ」では解像度を維持します。',
      ugoiraFilenamePreview: 'ファイル名のプレビュー',
      statusConvertingGif: 'GIF に変換中 {current}/{total}',
      artworkUgoiraMeta: '動画情報',
      logUgoiraModeSet: '[動画] 処理方法を設定しました：{mode}。',
      logUgoiraGifMaxSizeSet: '[動画] GIF の最大辺を設定しました：{size}。',
      logUgoiraGifStart: '[動画] 作品 {id} の GIF 変換を開始します（{frames} フレーム）。',
      logUgoiraGifDone: '[動画] GIF 変換が完了しました：{name}（{frames} フレーム、{kb} KB）。',
      errorUgoiraMetaFailed: '動画情報の取得に失敗しました：{reason}',
      errorUgoiraMetaMissing: '動画情報にフレームデータがないため、GIF に変換できません',
      errorUgoiraBadZip: '動画 ZIP のデータが破損しているか、フレームファイルがありません：{detail}',
      errorUgoiraUnsupportedMethod: '未対応の ZIP 圧縮方式です（方法 {method}）',
      errorUgoiraDeflateUnavailable: 'この環境では deflate-raw 解凍が利用できないため、GIF に変換できません',
      errorUgoiraDecodeFailed: 'GIF フレームのデコードに失敗しました：{detail}',
      errorUgoiraEncodeFailed: 'GIF エンコードに失敗しました：{detail}',
      logAutoCollectStart: '[自動スクロール収集] 現在のページの作品収集を開始します（上限 {limit} 件）。',
      logAutoCollectRound: '[自動スクロール収集] {round} 回目：新規 {added} 件、合計 {total} 件。',
      logAutoCollectStopLimit: '[自動スクロール収集] 上限 {limit} 件に達したため停止しました。',
      logAutoCollectStopNoMore: '[自動スクロール収集] 新しい内容がなくなったため停止しました（合計 {total} 件）。',
      logAutoCollectStopUser: '[自動スクロール収集] 収集を停止しました（合計 {total} 件）。',
      logAutoCollectStopNavigated: '[自動スクロール収集] ページが切り替わったため停止しました（合計 {total} 件）。',
      logAutoCollectError: '[自動スクロール収集] エラーにより停止しました：{reason}',
      logAutoCollectLimitSet: '[設定] 自動スクロール収集の上限を {n} 件に設定しました。',
      logSkipDownloadedOn: '[設定] 「ダウンロード済みの作品をスキップ」を有効にしました。',
      logSkipDownloadedOff: '[設定] 「ダウンロード済みの作品をスキップ」を無効にしました。',
      logSkipDownloaded: '[保存] ダウンロード済みの画像 {n} 件をスキップしました。',
      historyCount: 'ダウンロード履歴：{n} 件の作品',
      clearHistory: 'ダウンロード履歴を消去',
      confirmHistoryTitle: 'ダウンロード履歴を消去しますか？',
      confirmHistoryDesc: 'ダウンロード履歴 {n} 件を削除します。リスト内の「ダウンロード済み」表示もクリアされます。ダウンロード済みのファイルには影響しません。',
      confirmHistoryAssurance: '履歴のみを消去します。ディスク上のファイルは削除されません。',
      historyCleared: 'ダウンロード履歴を消去しました',
      logHistoryCleared: '[ダウンロード履歴] すべての履歴を消去しました（{n} 件）。',
      directDownloadCurrent: '現在の作品をダウンロード',
      directDownloadTitleReady: '現在の作品の画像をすべてすぐに保存します（リストに追加不要）',
      directDownloadTitleDisabled: '作品ページでのみ利用可能：Pixiv の作品ページを開くと現在の作品をダウンロードできます',
      logDirectDownloadStart: '[直接ダウンロード] 作品 {id}：{n} 枚の画像を保存します。',
      logDirectDownloadNoArtwork: '[直接ダウンロード] 現在のページは作品ページではないため、直接ダウンロードできません。',
      logDirectDownloadEmpty: '[直接ダウンロード] 作品 {id} に保存できる画像がありません（取得中または読み込み失敗の可能性があります）。',
      addByIdList: '作品 ID で追加',
      idDialogDesc: '1 行に 1 つの作品 ID を入力するか、スペース・カンマ区切り、または作品リンクを貼り付けてください。無効な内容は無視され、1 回あたり最大 300 件です。',
      idDialogPlaceholder: '例：\n12345678\nhttps://www.pixiv.net/artworks/87654321',
      idDialogInputAria: '作品 ID または作品リンクのリスト',
      idDialogConfirm: '追加',
      idDialogNoValid: '有効な作品 ID または作品リンクが見つかりません。',
      logIdAddStart: '[ID で追加] {n} 件の作品を処理します（無効な項目 {invalid} 件を無視）。',
      logIdAddTruncated: '[ID で追加] 1 回に追加できるのは最大 {max} 件です。超過した {extra} 件は切り捨てました。',
      logIdAddProgress: '[ID で追加] 処理中 {current}/{total}：作品 {id}。',
      logIdAddSummary: '[ID で追加] 完了：追加 {added} 件、重複をスキップ {duplicate} 件、失敗 {failed} 件。',
      novelDetails: '小説の詳細',
      errorNovelLoginRequired: 'この小説を読み込むには Pixiv にログインしてください（HTTP {status}）',
      errorNovelEmptyContent: '小説の本文が空のため保存できません。',
      novelTxtTitle: 'タイトル',
      novelTxtAuthor: '作者',
      novelTxtId: '作品 ID',
      novelTxtTags: 'タグ',
      novelTxtDate: '投稿日',
      novelWords: '{n} 文字',
      previewModeNovel: '小説の表紙',
      previewAltNovel: '{title} の表紙',
      previewMetaNovel: '{artist} · #{id}',
      logNovelReadDone: '小説 {id} の情報を読み込みました。',
      novelReadFailed: '小説 {id} の読み込みに失敗しました：{reason}',
      logNovelEnqueued: '{added} 件の小説をダウンロードリストに追加しました。',
      logNovelFetchStart: '[ダウンロード] 小説の本文を読み込みます：{name}；現在の並列数 {active}/{max}。',
      logNovelFetched: '[ダウンロード] 小説の本文を読み込みました：{kb} KB。',
      logNovelBookmarked: '[ブックマーク] 小説を自動でブックマークしました：{id}（{privacy}）',
      directDownloadTitleReadyNovel: '現在の小説を TXT としてすぐに保存します（リストに追加不要）',
      logNovelDirectStart: '[直接ダウンロード] 小説 {id}：TXT の保存を開始します。',
      logNovelSaveStarted: '[保存] {count} 件の小説の TXT 保存を開始しました。',
    },
    'en': {
      hideDownloader: 'Hide downloader',
      collect: 'Add works to download list',
      primaryActionsAria: 'Primary actions',
      pickerLabel: 'Pick artworks with the mouse',
      pickerTitleOff: 'Pick artworks with the mouse: left-click selects works, right-click exits',
      pickerTitleOn: 'Picker mode is on: left-click selects works, right-click exits',
      pickerModeOn: 'Picker mode on · left-click selects a work, right-click exits',
      saveSelected: 'Save selected ({n})',
      saveTipReady: 'Save every selected record, including selections outside the current filter',
      saveTipEmpty: 'Select at least one image to save',
      bookmarkSelected: 'Bookmark selected ({n})',
      bookmarkSelectedTipReady: 'Bookmark the selected works on Pixiv with optional tags and public or private visibility',
      bookmarkSelectedTipEmpty: 'No selected works can be bookmarked',
      bookmarkDialogTitle: 'Bookmark selected works',
      bookmarkDialogDesc: 'Bookmark {n} selected works (already-bookmarked works are skipped).',
      bookmarkTagsLabel: 'Tags (optional)',
      bookmarkTagsPlaceholder: 'e.g. tag1, tag2',
      bookmarkTagsHelp: 'Separate tags with commas or spaces; duplicates and empty entries are removed.',
      bookmarkPrivacyLabel: 'Visibility',
      bookmarkPrivateOption: 'Private bookmark (recommended)',
      bookmarkPublicOption: 'Public bookmark',
      bookmarkConfirm: 'Bookmark',
      bookmarkProgress: 'Bookmarking {i}/{n}',
      logBatchBookmarkSummary: '[Batch bookmark] Done: bookmarked {bookmarked}, skipped {skipped}, failed {failed}',
      readingItems: 'Reading works loaded on this page…',
      taskQueue: 'Task queue',
      phaseIdle: 'Idle',
      phaseWaiting: 'Waiting',
      phaseActive: 'Fetching',
      phasePaused: 'Paused',
      pause: 'Pause',
      resume: 'Resume',
      pauseAria: 'Pause download queue',
      resumeAria: 'Resume download queue',
      taskProgress: 'Current task progress',
      progressAria: 'Current task progress',
      progressValueText: '{finished} of {total} processing attempts finished',
      currentQueue: 'Current queue',
      waiting: 'Waiting',
      fetching: 'Fetching',
      sessionResults: 'This session',
      saveTriggered: 'Save triggered',
      failed: 'Failed',
      skipped: 'Skipped',
      pausedNote: 'Pausing only stops new tasks from starting; requests already in progress continue until they finish or fail.',
      saveDisclaimer: 'Saving only triggers a browser download. Final writing is decided by the browser.',
      reviewList: 'Download list',
      openManager: 'Open browser',
      railEmpty: 'The download list is empty. Use Add works to download list on a Pixiv artwork page, or the mouse picker to collect loaded works.',
      settings: 'Settings',
      closeSettings: 'Close settings',
      settingsSectionsAria: 'Settings sections',
      settingsGroupBookmark: 'Bookmarks',
      settingsGroupLike: 'Likes',
      settingsGroupDownload: 'Downloads',
      settingsGroupNaming: 'Filenames',
      settingsGroupInterface: 'Interface',
      theme: 'Theme',
      themeFollowSystem: 'Follow system',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeHelp: 'Follow system switches with your device appearance; you can also pin Light or Dark.',
      language: 'Language',
      languageFollowBrowser: 'Follow browser',
      languageHelp: 'The interface updates immediately; your download list, tasks, and settings stay intact.',
      hotkeyToggle: 'Shortcut to show/hide panel',
      hotkeyHelp: 'Press {key} to show or hide the downloader panel. Ignored while typing or when a dialog is open.',
      hotkeyAria: 'Enable shortcut to show or hide the panel',
      pickerHotkeyLabel: 'Picker shortcut',
      pickerHotkeyAria: 'Picker shortcut, currently {key}. Press to record a new shortcut',
      pickerHotkeyHelp: 'Press {key} to turn the mouse picker on or off. Ignored while typing or when a dialog is open. Click the button to record a new shortcut.',
      pickerHotkeyRecord: 'Press a shortcut…',
      pickerHotkeyRecordingAria: 'Recording the picker shortcut. Press a new key combination; press Esc to cancel',
      pickerHotkeyReset: 'Reset to default',
      pickerHotkeyResetAria: 'Reset the picker shortcut to the default {key}',
      pickerHotkeyErrorModifier: 'Use at least one modifier (Ctrl, Alt, Meta, or Shift) with another key, or a function key from F1 to F12.',
      pickerHotkeyErrorConflict: 'Conflicts with the panel shortcut {key}. Choose a different combination.',
      hoverZoomEnabled: 'Enlarge thumbnails on hover',
      hoverZoomEnabledAria: 'Enlarge thumbnails on hover (show an enlarged preview when hovering an image browser card)',
      hoverZoomEnabledHelp: 'On devices that support mouse hover, resting the pointer on an image browser card for about 0.35 seconds shows a floating enlarged preview. Applies only to the image browser (flat or grouped) and does not affect clicking, selecting, or the preview button.',
      thumbActionsEnabled: 'Thumbnail quick actions',
      thumbActionsEnabledAria: 'Thumbnail quick actions (show add to download list and temporary preview buttons on thumbnails)',
      thumbActionsEnabledHelp: 'Show two buttons at the bottom-left of visible thumbnails on Pixiv pages: add to download list (shows ✓ when added; click again to remove) and temporary preview (opens the preview dialog without adding to the download list). Always visible on touch devices; shown on hover for mouse devices.',
      thumbActionAdd: 'Add to download list',
      thumbActionRemove: 'Remove from download list',
      thumbActionReading: 'Loading…',
      thumbActionOpen: 'Preview',
      thumbActionOpening: 'Opening…',
      logThumbOpenFailed: '[Preview] Could not open artwork {id}: failed to read artwork info.',
      autoBookmark: 'Automatically bookmark after a successful save',
      privateBookmark: 'Use private bookmarks (recommended)',
      bookmarkHelp: 'The private option applies only when auto-bookmark is on. Auto-bookmark and privacy preferences last for this page session.',
      autoDownloadOnLike: 'Auto-download when liking',
      autoDownloadOnLikeHelp: 'When a like (bookmark) succeeds on Pixiv, add the artwork to the list and download the original automatically. It will not bookmark again — the artwork is marked as bookmarked, so “Automatically bookmark after a successful save” is skipped.',
      likeAutoAdded: '[Like] Added and started downloading artwork {id}',
      likeAutoSkipped: '[Like] Artwork {id} is already in the list; skipped auto-download.',
      likeAutoFailed: '[Like] Failed to auto-download artwork {id}: {reason}',
      likeSettingOn: '[Settings] Auto-download on like enabled.',
      likeSettingOff: '[Settings] Auto-download on like disabled.',
      concurrency: 'Download concurrency',
      concurrencyOption: '{n}',
      safariConcurrencyHelp: 'Safari fetches at most {actual} images at once in practice. Concurrency is stored on this device.',
      downloadSize: 'Download size',
      downloadSizeAria: 'Download size (original or regular compressed version)',
      downloadSizeOriginal: 'Original (default)',
      downloadSizeRegular: 'Regular (smaller file)',
      downloadSizeHelp: 'Regular uses the Pixiv compressed version (usually JPG) for smaller files and faster downloads. Ugoira and novels are not affected.',
      logDownloadSizeSet: '[Settings] Download size set to: {size}.',
      filenameTemplateSingle: 'Single-image template',
      filenameTemplateMulti: 'Multi-image template',
      templateSingleHelp: 'Used for single-image works (1 page).',
      templateMultiHelp: 'Used for multi-image works (2 pages or more).',
      templateExample: 'Example: ',
      varArtist: 'artist',
      varTitle: 'title',
      varId: 'artwork ID',
      varPage: 'page',
      varPageCount: 'page count',
      varPageSuffix: 'multi-page suffix',
      varTags: 'tags',
      varDate: 'publish date (YYYY-MM-DD)',
      varBookmarkCount: 'bookmarks (0 if unknown)',
      varArtistId: 'artist ID',
      templateSubfolders: 'Use / in filename templates to create subfolders',
      templateSubfoldersHelp: 'When enabled, / in the template creates subfolders, e.g. {artist}/{artist}_{id}. Whether folders are actually created depends on browser and Tampermonkey download support.',
      templateHint: 'The template is evaluated when saving is triggered; pending filename previews update as you type.',
      sizeHeading: 'Image dimensions (px)',
      runtimeLog: 'Runtime log',
      clearLog: 'Clear log',
      noLogs: 'No log entries',
      openDownloader: 'Pixiv Downloader',
      pickerActiveShort: 'Picking',
      activeShort: '{n} fetching',
      waitingShort: '{n} waiting',
      failedShort: '{n} failed',
      pausedShort: 'Paused',
      launcherAria: 'Pixiv Downloader, {meta}',
      tabListAria: 'Filter by save status',
      viewModeAria: 'View mode',
      viewFlat: 'Flat',
      viewGrouped: 'By artwork',
      viewFlatAria: 'Flat view',
      viewGroupedAria: 'Group by artwork view',
      expandAll: 'Expand all',
      collapseAll: 'Collapse all',
      expandGroupAria: 'Expand artwork: {title}',
      collapseGroupAria: 'Collapse artwork: {title}',
      groupPagesCount: '{total} pages',
      groupPagesFiltered: '{visible} of {total} pages match',
      groupSummarySaved: 'Saved {n}',
      groupSummaryActive: 'Fetching {n}',
      groupSummaryFailed: 'Failed {n}',
      groupSummaryPending: 'To save {n}',
      groupSelected: '{selected}/{total} selected',
      managerTitle: 'Image browser',
      itemsCount: '{n} items',
      tabAll: 'All',
      tabPending: 'Pending',
      tabSaved: 'Saved',
      closeManager: 'Close image browser',
      selectAll: 'Select all',
      invertSelection: 'Invert selection',
      clearSelection: 'Clear selection',
      batchDelete: 'Delete selected',
      batchDeleteAria: 'Delete {n} selected records in the current filter',
      retryFailed: 'Retry failed ({n})',
      retryFailedAria: 'Retry all {n} failed item(s)',
      sort: 'Sort',
      sortAddedDesc: 'Added (newest first)',
      sortAddedAsc: 'Added (oldest first)',
      sortArtist: 'Artist',
      sortId: 'Artwork ID',
      sortPage: 'Page (by artwork)',
      sortFilename: 'Filename',
      advancedFilters: 'Advanced filters',
      hideFilters: 'Hide filters',
      filterGroupKeyword: 'Keywords',
      filterGroupScope: 'Search fields',
      filterGroupType: 'Artwork type',
      filterGroupRating: 'Content rating',
      filterGroupOrientation: 'Orientation',
      filterGroupSize: 'Image dimensions',
      filtersEnabledSummary: 'Advanced filters active: {count} group(s) — {names}',
      inspectorKicker: 'Filters this list only',
      matchMode: 'Match mode',
      matchAll: 'Contains all keywords (AND)',
      matchAny: 'Contains any keyword (OR)',
      matchNot: 'Exclude images matching keywords (NOT)',
      keywordPlaceholder: 'Enter keywords separated by spaces',
      keywordHelper: 'Keywords are split on spaces and matched across the selected fields below.',
      scopeTitle: 'Artwork title',
      scopeArtist: 'Artist',
      scopeId: 'Artwork ID',
      scopeTags: 'Artwork tags',
      scopeFilename: 'Filename',
      typeIllustration: 'Illustration',
      typeManga: 'Manga',
      typeUgoira: 'Ugoira',
      typeNovel: 'Novel',
      pickerMarkerAdded: 'Added',
      logPickerNovelAdded: 'Added novel {id} via mouse picker.',
      logPickerNovelRemoved: 'Removed novel {id} from the download list.',
      logPickerNovelCancelLocked: 'Novel {id} is saving and cannot be removed from the list.',
      ratingGeneral: 'General audience',
      orientationLandscape: 'Landscape',
      orientationPortrait: 'Portrait',
      orientationSquare: 'Square',
      minWidth: 'Minimum width',
      maxWidth: 'Maximum width',
      minHeight: 'Minimum height',
      maxHeight: 'Maximum height',
      sizeUnlimited: 'Any',
      dimensionHelper: 'Works with unknown dimensions never match when size or orientation is restricted.',
      dimensionWarningWidth: 'Minimum width is greater than maximum width; nothing will match.',
      dimensionWarningHeight: 'Minimum height is greater than maximum height; nothing will match.',
      filterGroupBookmarks: 'Bookmarks',
      minBookmarks: 'Minimum bookmarks',
      maxBookmarks: 'Maximum bookmarks',
      filterGroupAi: 'AI artwork',
      aiFilterAll: 'All',
      aiFilterNonAi: 'Non-AI only',
      aiFilterAi: 'AI only',
      filterGroupDate: 'Publish date',
      startDate: 'Start date',
      endDate: 'End date',
      filterInvite: 'Filters apply only to images already in the download list. They do not search Pixiv or fetch originals.',
      conditionsLive: 'Changes apply instantly',
      resetFilters: 'Reset filters',
      visibleLabel: 'Showing',
      visibleUnit: 'items',
      visibleSelectedLabel: 'Selected in current filter',
      totalSelectedLabel: 'Selected overall',
      hiddenSelection: '· Includes {n} selected outside this filter',
      footerNote: 'Saving only triggers a browser download. Final writing is decided by the browser. Saving a fetched image again reuses its cached Blob.',
      emptyNoItemsTitle: 'The download list is empty',
      emptyNoMatchTitle: 'No images match the current criteria',
      emptyNoItemsDesc: 'Close the image browser, then use Add works to download list on a Pixiv page or turn on the crosshair picker to select loaded works.',
      emptyNoMatchDesc: 'Adjust the filters or reset the advanced criteria. Filtering only changes what is shown; it never removes records or changes the overall selection.',
      emptyResetFilters: 'Reset filters',
      emptyViewAll: 'Show all statuses',
      emptyClose: 'Close image browser',
      statusSaved: 'Save triggered',
      statusDownloading: 'Fetching original · {p}%',
      statusDownloadingWaiting: 'Fetching original · waiting for data',
      statusDownloadingUnknown: 'Fetching original · {kb} KB received',
      statusFetched: 'Original fetched · 100%',
      statusQueued: 'Waiting to fetch original',
      statusError: 'Fetch failed · save again to retry',
      statusPending: 'Waiting for selection',
      mediaWaiting: 'Waiting',
      dimsPending: 'Dimensions pending',
      sizePending: 'Not fetched yet',
      unknownArtist: 'Unknown artist',
      keepTitle: 'Keep this image',
      keepLocked: 'Fetching the original; selection is temporarily unavailable',
      keepAria: 'Keep: {title}',
      removeTitle: 'Remove only this browser record; files on disk are not deleted',
      removeLockedTitle: 'Fetching the original; this record cannot be removed yet',
      removeAria: 'Remove record: {title}',
      cancelTaskTitle: 'Cancel this task',
      cancelTaskAria: 'Cancel task: {title}',
      retryOneTitle: 'Save this image again',
      retryOneAria: 'Retry save: {title}',
      previewAria: 'Preview {title}, page {page} of {total}',
      bookmarkFailed: 'Bookmark failed',
      previewModeCached: 'Cached original · local preview',
      previewModeOriginal: 'Original · online preview',
      previewModeThumb: 'Preview image · original not fetched yet',
      previewLoading: 'Loading original image',
      closePreview: 'Close image preview',
      openInNewTab: 'Open current image in a new tab',
      openArtworkPage: 'Open Pixiv artwork page',
      previewPrev: 'Previous image',
      previewNext: 'Next image',
      previewFilmstripAria: 'Image navigation',
      previewThumbAria: 'View image {index}: {title}',
      previewCounter: '{index} / {total}',
      previewCounterAria: 'Image {index} of {total}',
      previewMeta: '{artist} · #{id} · page {page} of {total}',
      previewAltOriginal: 'Original image for {title}',
      previewAltThumb: 'Preview image for {title}',
      confirmSingleTitle: 'Remove this image record?',
      confirmBatchTitle: 'Remove {n} image records?',
      confirmSingleDesc: 'The record for “{title}” will be removed from the download list.',
      confirmBatchDesc: 'These records will be removed from the download list. This affects only selected, operable records in the current filter.',
      confirmAssurance: 'This removes only browser records. Files already written to disk stay. Temporary original-image caches that were not saved are released.',
      cancel: 'Cancel',
      removeRecord: 'Remove record',
      removeRecords: 'Remove {n} records',
      recordKept: 'Kept: {title}',
      recordUnkept: 'Selection removed: {title}',
      recordRemoved: 'Record removed',
      recordsRemoved: 'Removed {n} records',
      apiError: 'Pixiv request failed: HTTP {status}',
      apiBodyError: 'Pixiv returned an error response.',
      noPages: 'No page data returned for work {id}.',
      noImage: 'No usable image URL on page {page}.',
      noGM: 'GM_download is unavailable. Check Tampermonkey permissions.',
      noXHR: 'GM_xmlhttpRequest is unavailable. Update Tampermonkey and check script permissions.',
      emptyImage: 'Pixiv returned an empty image file.',
      downloaded: 'Downloaded: {name}',
      downloadFailed: 'Failed: {name} ({reason})',
      readFailed: 'Could not read work {id}: {reason}',
      notArtwork: 'This is not an artwork page.',
      noWorks: 'No artwork links found in the currently loaded page.',
      scanning: 'Found {n} works. Reading work details…',
      started: 'Userscript started.',
      pausedLog: 'Queue paused.',
      resumedLog: 'Queue resumed.',
      safari: 'Safari download behavior must be verified on your installed Tampermonkey version.',
      ready: 'Ready. Sign in to Pixiv before downloading.',
      artworkDetails: 'Artwork details',
      artworkPages: 'Artwork pages',
      artworkType: 'Artwork type',
      logBootBrowser: '[Diagnostics] Browser type: {mode}.',
      bootModeSafari: 'Safari native save',
      bootModeGm: 'GM_download',
      logBootInfo: 'Adding to the download list only reads artwork metadata and thumbnails; originals are fetched and browser saving starts only after you click “Save selected”.',
      logReading: 'Reading {label} (attempt {attempt}/{attempts})…',
      logRequestTimeout: '{label} request timed out after {seconds} seconds; aborting…',
      errorRequestTimeoutBody: 'Request timed out ({seconds} seconds, including response body)',
      logReadFailed: '{label} read failed: {reason}',
      errorReadFailed: 'Read failed',
      errorRequestTimeout: 'Request timed out ({seconds} seconds)',
      errorCsrfToken: 'Could not read the CSRF token from the current page or the Pixiv homepage. Sign in to Pixiv and reload the page.',
      errorCsrfTokenStatus: 'Could not read the CSRF token from the current page or the Pixiv homepage ({status}). Sign in to Pixiv and reload the page.',
      errorCsrfEmpty: 'Pixiv CSRF token is empty',
      errorBookmarkHttp: 'Bookmark request HTTP {status}{detail}',
      errorColonDetail: ': {detail}',
      errorBookmarkRejected: 'Pixiv rejected the bookmark request',
      logBookmarked: '[Bookmark] Auto-bookmarked artwork: {id} ({privacy})',
      privacyPrivateShort: 'Private',
      privacyPublicShort: 'Public',
      logBookmarkFailed: '[Bookmark failed] Artwork {id}: {reason}',
      logPickerOn: 'Mouse picker enabled: left-click to select artworks, right-click to exit.',
      logPickerOff: 'Mouse picker disabled.',
      logPickerCancelLocked: 'Artwork {id} is fetching the original image and cannot be removed from the list right now.',
      logPickerRemoved: 'Removed artwork {id} from the download list ({count} image(s)).',
      logPickerAdded: 'Added artwork {id} via mouse picker.',
      logRemovedSaved: '[Download list] Removed saved record from image browser (files on disk unaffected): {name}',
      logRemovedPending: '[Download list] Removed pending record: {name}',
      logRemovedBatch: '[Download list] Removed {n} image records.',
      logSkipped: '[Download list] Skipped: {name}',
      logEnqueued: 'Added {added} image(s) to the download list; thumbnails only, originals not requested yet.',
      logEnqueuedSkipped: ' ({skipped} duplicate(s) skipped)',
      logReviewRestored: '[Download list] Restored {n} item(s).',
      logReviewRestoredInterrupted: '[Download list] Restored {n} item(s), including {m} unfinished save(s).',
      logAutoResumeStarted: '[Save] Automatically resumed {m} unfinished save(s).',
      logReadDuplicate: 'Artwork {id} is already being read; duplicate request ignored.',
      logReadDone: 'Artwork {id} details loaded; {count} page(s).',
      logSaveTriggeredAgain: '[Save] This image was already saved before; triggering save again: {name}',
      logSaveTriggered: '[Save] Browser save triggered: {name}',
      errorNativeSaveFailed: 'Browser save failed to start: {reason}',
      logSaveTriggerFailed: '[Save] Failed to trigger save; image remains in the download list: {reason}',
      logSaveNoneSelected: '[Save] Select at least one image to save first.',
      logSaveStarted: '[Save] Started fetching originals for {count} image(s); browser saving starts automatically when fetching completes.',
      logSaveQueuedPaused: '[Save] Queued {count} image(s); the queue is paused, fetching starts after you resume.',
      logSaveNothingToStart: '[Save] No images to start.',
      logGmPreparing: '[Save] Calling GM_download: {name}',
      logGmTimeout: '[Save] GM_download did not call back within 60 seconds; the original is cached, so select the image again and save again.',
      errorGmTimeout: 'GM_download callback timed out (60 seconds); the original is cached, so select it again and save again',
      logDiagTm: '[Diagnostics] Tampermonkey download mode: {mode}; Tampermonkey version: {version}.',
      unknownValue: 'unknown',
      logGmOnload: '[Save] GM_download onload: download complete.',
      logGmOnerror: '[Save] GM_download onerror: {reason}{details}',
      logGmOntimeout: '[Save] GM_download ontimeout: download timed out.',
      logDiagGmReturn: '[Diagnostics] GM_download returned; return value type: {type}.',
      logGmThrew: '[Save] GM_download threw an exception: {reason}',
      errorDownloadStall: 'No new data received from the original image request for 90 seconds',
      errorDownloadHardTimeout: 'Original image request exceeded 5 minutes in total',
      logDownloadAborted: '[Download] {reason}; aborting: {name}',
      logDownloadAbortError: '[Download] Error while aborting request: {reason}',
      logTaskCancelQueued: '[Download] Cancelled queued task: {name}',
      logTaskCancelled: '[Download] Cancelled task: {name}',
      errorTaskCancelled: 'Task cancelled',
      logDownloadStart: '[Download] Requesting original image: {name}; concurrency {active}/{max}.',
      logDownloadResponse: '[Download] Original image response: HTTP {status}.',
      errorImageServerHttp: 'Image server HTTP {status}{statusText}',
      logDownloadBlob: '[Download] Blob received: {kb} KB.',
      logDownloadOnerror: '[Download] Image request onerror: HTTP {status}.',
      errorImageRequestFailed: 'Image request failed{detail}',
      errorHttpStatusParen: ' (HTTP {status})',
      logDownloadTmTimeout: '[Download] Image request hit the Tampermonkey timeout.',
      errorImageTmTimeout: 'Image request timed out (Tampermonkey)',
      errorBrowserSaveNotTriggered: 'Browser save was not triggered',
      logFiltersReset: '[Filters] Restored default filter conditions.',
      logAutoBookmarkOn: '[Settings] Auto-bookmark enabled.',
      logAutoBookmarkOff: '[Settings] Auto-bookmark disabled.',
      logBookmarkPrivacy: '[Settings] Bookmark visibility: {privacy}.',
      logConcurrencySet: '[Settings] Download concurrency set to {n}.',
      logConcurrencySetSafari: '[Settings] Download concurrency set to {n}; Safari actually fetches at most {actual} image(s) at once.',
      concurrencyHelp: 'Concurrency is stored on this device.',
      downloadedBefore: 'Downloaded before',
      pickerDownloadedBefore: 'Downloaded before',
      skipDownloaded: 'Skip previously downloaded artworks',
      skipDownloadedHelp: 'When on, “Save selected” skips artworks already in download history. Direct downloads are not affected.',
      autoResumeDownloads: 'Auto-resume unfinished saves on startup',
      autoResumeDownloadsAria: 'Auto-resume unfinished saves on startup (automatically restart saving unfinished items after page reload)',
      autoResumeDownloadsHelp: 'After a page reload, items that were queued or downloading are restored as pending and saving restarts automatically. Only unfinished items are affected; saved items are not changed.',
      logAutoResumeDownloadsOn: '[Settings] Auto-resume unfinished saves on startup enabled.',
      logAutoResumeDownloadsOff: '[Settings] Auto-resume unfinished saves on startup disabled.',
      autoCollect: 'Auto-scroll collect',
      autoCollectStop: 'Stop collecting',
      autoCollectStatus: 'Auto-scroll collect: {n} works found',
      autoCollectActiveShort: 'Auto-collecting {n}',
      autoCollectLimit: 'Auto-scroll collect limit',
      autoCollectLimitAria: 'Auto-scroll collect limit (number of works)',
      autoCollectLimitOption: '{n} works',
      autoCollectLimitHelp: 'Maximum number of works auto-scroll collect will add. Collecting stops automatically at the limit.',
      settingsGroupUgoira: 'Ugoira',
      ugoiraMode: 'Ugoira handling',
      ugoiraModeAria: 'Ugoira handling (download original ZIP or convert to GIF)',
      ugoiraModeZip: 'Download original ZIP',
      ugoiraModeGif: 'Convert to GIF',
      ugoiraModeHelp: 'Save the original ZIP archive when downloading Ugoira, or convert it to a playable GIF.',
      ugoiraGifMaxSize: 'GIF max dimension',
      ugoiraGifMaxSizeAria: 'GIF max dimension (pixels)',
      ugoiraGifMaxSizeOriginal: 'Original size',
      ugoiraGifMaxSizeOption: '{n} px',
      ugoiraGifMaxSizeHelp: 'When converting to GIF, frames larger than this dimension are scaled down proportionally. Choose "Original size" to keep the original resolution.',
      ugoiraFilenamePreview: 'Filename preview',
      statusConvertingGif: 'Converting GIF {current}/{total}',
      artworkUgoiraMeta: 'Ugoira metadata',
      logUgoiraModeSet: '[Ugoira] Handling set to: {mode}.',
      logUgoiraGifMaxSizeSet: '[Ugoira] GIF max dimension set to: {size}.',
      logUgoiraGifStart: '[Ugoira] Converting artwork {id} to GIF ({frames} frames).',
      logUgoiraGifDone: '[Ugoira] GIF conversion complete: {name} ({frames} frames, {kb} KB).',
      errorUgoiraMetaFailed: 'Failed to fetch Ugoira metadata: {reason}',
      errorUgoiraMetaMissing: 'Ugoira metadata has no frame data; cannot convert to GIF',
      errorUgoiraBadZip: 'Ugoira ZIP data is corrupt or a frame file is missing: {detail}',
      errorUgoiraUnsupportedMethod: 'Unsupported ZIP compression method ({method})',
      errorUgoiraDeflateUnavailable: 'This environment does not support deflate-raw decompression, so GIF conversion is unavailable',
      errorUgoiraDecodeFailed: 'Failed to decode GIF frame: {detail}',
      errorUgoiraEncodeFailed: 'Failed to encode GIF: {detail}',
      logAutoCollectStart: '[Auto-scroll collect] Started collecting works on this page (limit {limit}).',
      logAutoCollectRound: '[Auto-scroll collect] Round {round}: {added} new, {total} total.',
      logAutoCollectStopLimit: '[Auto-scroll collect] Reached the limit of {limit} works; stopped collecting.',
      logAutoCollectStopNoMore: '[Auto-scroll collect] No more new content; stopped collecting ({total} total).',
      logAutoCollectStopUser: '[Auto-scroll collect] Stopped collecting ({total} total).',
      logAutoCollectStopNavigated: '[Auto-scroll collect] Page changed; stopped collecting ({total} total).',
      logAutoCollectError: '[Auto-scroll collect] Stopped after an error: {reason}',
      logAutoCollectLimitSet: '[Settings] Auto-scroll collect limit set to {n} works.',
      logSkipDownloadedOn: '[Settings] Skip previously downloaded artworks enabled.',
      logSkipDownloadedOff: '[Settings] Skip previously downloaded artworks disabled.',
      logSkipDownloaded: '[Save] Skipped {n} previously downloaded image(s).',
      historyCount: 'Download history: {n} artwork(s)',
      clearHistory: 'Clear download history',
      confirmHistoryTitle: 'Clear download history?',
      confirmHistoryDesc: 'Removes download records for {n} artwork(s) and clears the “Downloaded before” badges in the list. Downloaded files are not affected.',
      confirmHistoryAssurance: 'This only clears the history record; files on disk are not deleted.',
      historyCleared: 'Download history cleared',
      logHistoryCleared: '[Download history] Cleared all download history ({n} artwork(s)).',
      directDownloadCurrent: 'Download current artwork',
      directDownloadTitleReady: 'Save all images of the current artwork right away (no need to add it first)',
      directDownloadTitleDisabled: 'Only available on artwork pages: open a Pixiv artwork page to download it directly',
      logDirectDownloadStart: '[Direct download] Artwork {id}: saving {n} image(s).',
      logDirectDownloadNoArtwork: '[Direct download] This page is not an artwork page, so it cannot be downloaded directly.',
      logDirectDownloadEmpty: '[Direct download] Artwork {id} has no images to save (it may be downloading or failed to load).',
      addByIdList: 'Add by artwork IDs',
      idDialogDesc: 'One artwork ID per line, separated by spaces or commas, or paste artwork links. Invalid entries are ignored; up to 300 per batch.',
      idDialogPlaceholder: 'For example:\n12345678\nhttps://www.pixiv.net/artworks/87654321',
      idDialogInputAria: 'List of artwork IDs or links',
      idDialogConfirm: 'Add',
      idDialogNoValid: 'No valid artwork IDs or links found.',
      logIdAddStart: '[Add by IDs] Processing {n} artwork(s) (ignored {invalid} invalid entries).',
      logIdAddTruncated: '[Add by IDs] Up to {max} artworks per batch; truncated {extra} extra.',
      logIdAddProgress: '[Add by IDs] Processing {current}/{total}: artwork {id}.',
      logIdAddSummary: '[Add by IDs] Done: added {added}, skipped duplicates {duplicate}, failed {failed}.',
      novelDetails: 'novel details',
      errorNovelLoginRequired: 'Sign in to Pixiv to read this novel (HTTP {status})',
      errorNovelEmptyContent: 'The novel body is empty and cannot be saved.',
      novelTxtTitle: 'Title',
      novelTxtAuthor: 'Author',
      novelTxtId: 'Work ID',
      novelTxtTags: 'Tags',
      novelTxtDate: 'Published',
      novelWords: '{n} chars',
      previewModeNovel: 'Novel cover',
      previewAltNovel: 'Cover for {title}',
      previewMetaNovel: '{artist} · #{id}',
      logNovelReadDone: 'Novel {id} loaded.',
      novelReadFailed: 'Failed to load novel {id}: {reason}',
      logNovelEnqueued: 'Added {added} novel(s) to the download list.',
      logNovelFetchStart: '[Download] Fetching novel text: {name}; concurrency {active}/{max}.',
      logNovelFetched: '[Download] Novel text fetched: {kb} KB.',
      logNovelBookmarked: '[Bookmark] Auto-bookmarked novel: {id} ({privacy})',
      directDownloadTitleReadyNovel: 'Save the current novel as TXT right away (no need to add it first)',
      logNovelDirectStart: '[Direct download] Novel {id}: saving TXT.',
      logNovelSaveStarted: '[Save] Started saving {count} novel(s) as TXT.',
    },
  };

  function t(key, values = {}) {
    const locale = I18N[state.language] || I18N['zh-CN'];
    let value = locale[key] ?? I18N['zh-CN'][key] ?? key;
    for (const [name, replacement] of Object.entries(values)) {
      value = value.replaceAll(`{${name}}`, () => String(replacement));
    }
    return value;
  }
  const u = t;

  function uiEsc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char]));
  }

  function uiIcon(name, extraClass = '') {
    return `<svg class="icon${extraClass ? ` ${extraClass}` : ''}" viewBox="0 0 24 24" aria-hidden="true"><use href="#pud-i-${name}"></use></svg>`;
  }

  function uiSprite() {
    return Object.entries(UI_ICONS).map(([name, body]) => (
      `<symbol id="pud-i-${name}" viewBox="0 0 24 24">${body}</symbol>`
    )).join('');
  }
  // ---------------------------------------------------------------------------
  // Redesigned UI: Shadow DOM, event delegation and view adapters.
  // Core metadata, download, bookmark, picker and scheduler logic stay intact.
  // ---------------------------------------------------------------------------

  const ui = {
    host: null,
    shadow: null,
    layer: null,
    panel: null,
    launcher: null,
    logHistory: [],
    collectInFlight: 0,
    panelHidden: false,
    panelDrag: null,
    panelSnap: null,
    panelDragClickSuppressUntil: 0,
    settingsOpen: false,
    settingsTab: 'settings',
    settingsReturnFocus: null,
    idReturnFocus: null,
    advancedOpen: false,
    bootLogged: false,
    pickerInstalled: false,
    thumbActionsInstalled: false,
    managerReturnFocus: null,
    previewReturnFocus: null,
    confirmReturnFocus: null,
    previewItemId: null,
    tempPreviewItems: [],
    tempPreviewRequest: 0,
    previewPopulatedKey: null,
    previewDisplayedSource: '',
    previewDisplayedMode: '',
    previewPreload: null,
    previewPreloadTarget: '',
    previewZoom: { scale: 1, x: 0, y: 0 },
    previewZoomDrag: null,
    previewObjectUrl: null,
    previewBlobRef: null,
    previewLoadToken: 0,
    previewImageLoadToken: 0,
    previewFilmstripSignature: '',
    previewFilmstripActive: null,
    previewResizeBound: false,
    hoverZoomCard: null,
    hoverZoomActiveCard: null,
    hoverZoomTimer: null,
    hoverZoomVisible: false,
    hoverZoomCandidates: [],
    hoverZoomCandidateIndex: 0,
    hoverZoomToken: 0,
    hoverZoomGlobalBound: false,
    pickerHotkeyRecording: false,
    pickerHotkeyChordUsed: false,
    confirmItems: [],
    confirmKind: null,
    gridKeys: [],
    gridCards: new Map(),
    gridGroups: new Map(),
    gridMode: 'flat',
    groupExpanded: new Set(),
    gridEmptySig: '',
    viewButtons: [],
    expandAllLabel: null,
    taskRefs: null,
    railKeys: [],
    railItemMap: new Map(),
    railHeadingCount: null,
    previewThumbMap: new Map(),
    previewFilmstripTabStop: null,
    collectBusy: false,
    autoCollectBusy: false,
    batchDeleteCount: null,
    saveBtnLabel: null,
    saveManagerBtnLabel: null,
    bookmarkReturnFocus: null,
    bookmarkTargets: [],
    batchBookmarkRunning: false,
    bookmarkSelectedLabel: null,
    bookmarkConfirmLabel: null,
    inputTimers: {},
  };

  const uiById = (id) => ui.shadow.getElementById(id);
  const uiAll = (selector) => Array.from(ui.shadow.querySelectorAll(selector));
  const uiFocus = (element) => {
    if (!element || typeof element.focus !== 'function') return;
    const apply = () => {
      if (!element.isConnected) return;
      try { element.focus({ preventScroll: true }); } catch { element.focus(); }
    };
    apply();
    setTimeout(apply, 0);
  };

  function uiCssEsc(value) {
    const text = String(value ?? '');
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(text);
    return text.replace(/["\\]/g, '\\$&');
  }

  function uiFocusDescriptor(element) {
    if (!element || element === ui.shadow || element === ui.host || typeof element.getAttribute !== 'function') return null;
    const data = element.dataset || {};
    if (data.action) {
      if (data.id) return `[data-action="${uiCssEsc(data.action)}"][data-id="${uiCssEsc(data.id)}"]`;
      if (data.targetId) return `[data-action="${uiCssEsc(data.action)}"][data-target-id="${uiCssEsc(data.targetId)}"]`;
      if (data.groupId) return `[data-action="${uiCssEsc(data.action)}"][data-group-id="${uiCssEsc(data.groupId)}"]`;
      if (data.value) return `[data-action="${uiCssEsc(data.action)}"][data-value="${uiCssEsc(data.value)}"]`;
      if (element.id) return `#${uiCssEsc(element.id)}`;
      return `[data-action="${uiCssEsc(data.action)}"]`;
    }
    if (data.cardSelect) return `[data-card-select="${uiCssEsc(data.cardSelect)}"]`;
    if (data.filterGroup) return `[data-filter-group="${uiCssEsc(data.filterGroup)}"][data-value="${uiCssEsc(data.value)}"]`;
    if (data.filter) return `[data-filter="${uiCssEsc(data.filter)}"]`;
    if (data.setting) return `[data-setting="${uiCssEsc(data.setting)}"]`;
    if (element.id) return `#${uiCssEsc(element.id)}`;
    return null;
  }

  function uiPreserveFocus(renderFn) {
    const shadow = ui.shadow;
    const active = shadow && shadow.activeElement;
    const selector = active ? uiFocusDescriptor(active) : null;
    renderFn();
    if (!selector) return;
    if (active && active.isConnected && shadow.activeElement === active) return;
    const now = shadow.activeElement;
    if (now && now.isConnected && now !== shadow.host) return;
    const replacement = shadow.querySelector(selector);
    if (replacement && replacement !== now) {
      try { replacement.focus({ preventScroll: true }); } catch { replacement.focus(); }
    }
  }

  function uiResolveFocusDescriptor(selector) {
    if (!selector || !ui.shadow) return null;
    let element = null;
    try { element = ui.shadow.querySelector(selector); } catch { return null; }
    if (!element || !element.isConnected) return null;
    if (element.closest('[hidden]') || element.closest('[inert]')) return null;
    if (element.disabled) return null;
    return element;
  }

  function uiCaptureLayerState() {
    const shadow = ui.shadow;
    const active = shadow ? shadow.activeElement : null;
    const settingsOpen = Boolean(ui.settingsOverlay && !ui.settingsOverlay.hidden);
    const idOpen = Boolean(ui.idOverlay && !ui.idOverlay.hidden);
    const managerOpen = Boolean(ui.managerOverlay && !ui.managerOverlay.hidden);
    const bookmarkOpen = Boolean(ui.bookmarkOverlay && !ui.bookmarkOverlay.hidden);
    const previewOpen = Boolean(ui.previewOverlay && !ui.previewOverlay.hidden);
    const confirmOpen = Boolean(ui.confirmOverlay && !ui.confirmOverlay.hidden);
    return {
      focusSelector: active ? uiFocusDescriptor(active) : null,
      settings: settingsOpen ? {
        tab: ui.settingsTab,
        scrollTop: ui.settingsContent ? ui.settingsContent.scrollTop : 0,
        returnSelector: uiFocusDescriptor(ui.settingsReturnFocus),
      } : null,
      id: idOpen ? {
        value: ui.idTextarea ? ui.idTextarea.value : '',
        error: Boolean(ui.idError && !ui.idError.hidden),
        returnSelector: uiFocusDescriptor(ui.idReturnFocus),
      } : null,
      manager: managerOpen ? {
        scrollTop: ui.gridViewport ? ui.gridViewport.scrollTop : 0,
        scrollLeft: ui.gridViewport ? ui.gridViewport.scrollLeft : 0,
        returnSelector: uiFocusDescriptor(ui.managerReturnFocus),
      } : null,
      bookmark: bookmarkOpen ? {
        tags: ui.bookmarkTagsInput ? ui.bookmarkTagsInput.value : '',
        restrict: Boolean(ui.bookmarkPrivateRadio && ui.bookmarkPrivateRadio.checked),
        returnSelector: uiFocusDescriptor(ui.bookmarkReturnFocus),
      } : null,
      preview: previewOpen && ui.previewItemId ? {
        itemKey: ui.previewItemId,
        zoom: { scale: ui.previewZoom.scale, x: ui.previewZoom.x, y: ui.previewZoom.y },
        returnSelector: uiFocusDescriptor(ui.previewReturnFocus),
      } : null,
      confirm: confirmOpen ? {
        kind: ui.confirmKind,
        items: (ui.confirmItems || []).slice(),
        returnSelector: uiFocusDescriptor(ui.confirmReturnFocus),
      } : null,
    };
  }

  function uiApplyConfirmCopy() {
    if (!ui.confirmTitle || !ui.confirmDescription || !ui.confirmDelete || !ui.confirmAssurance) return;
    if (ui.confirmKind === 'history') {
      ui.confirmTitle.textContent = u('confirmHistoryTitle');
      ui.confirmDescription.textContent = u('confirmHistoryDesc', { n: state.downloadHistory.size });
      ui.confirmAssurance.textContent = u('confirmHistoryAssurance');
      ui.confirmDelete.textContent = u('clearHistory');
      return;
    }
    if (ui.confirmKind === 'batch') {
      ui.confirmTitle.textContent = u('confirmBatchTitle', { n: ui.confirmItems.length });
      ui.confirmDescription.textContent = u('confirmBatchDesc');
      ui.confirmDelete.textContent = u('removeRecords', { n: ui.confirmItems.length });
    } else if (ui.confirmItems.length) {
      const item = ui.confirmItems[0];
      ui.confirmTitle.textContent = u('confirmSingleTitle');
      ui.confirmDescription.textContent = u('confirmSingleDesc', { title: item.title });
      ui.confirmDelete.textContent = u('removeRecord');
    }
    ui.confirmAssurance.textContent = u('confirmAssurance');
  }

  function uiLayerScrollableAncestor(target, event) {
    const layer = ui.layer;
    let node = target instanceof Element ? target : null;
    const dxRaw = event.deltaX || 0;
    const dyRaw = event.deltaY || 0;
    const horizontal = Math.abs(dxRaw) > Math.abs(dyRaw) || (event.shiftKey && dxRaw === 0 && dyRaw !== 0);
    const mode = event.deltaMode;
    while (node && node !== layer) {
      const style = getComputedStyle(node);
      if (horizontal) {
        const ox = style.overflowX;
        if ((ox === 'auto' || ox === 'scroll') && node.scrollWidth > node.clientWidth + 1) {
          const amount = (dxRaw !== 0 ? dxRaw : (event.shiftKey ? dyRaw : 0)) * (mode === 1 ? 16 : mode === 2 ? (node.clientWidth || 600) : 1);
          if (!amount) return { scrollable: true, can: false };
          return { scrollable: true, can: amount > 0 ? node.scrollLeft + node.clientWidth < node.scrollWidth - 1 : node.scrollLeft > 1 };
        }
      } else {
        const oy = style.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
          const amount = dyRaw * (mode === 1 ? 16 : mode === 2 ? (node.clientHeight || 600) : 1);
          if (!amount) return { scrollable: true, can: false };
          return { scrollable: true, can: amount > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 1 };
        }
      }
      node = node.parentElement;
    }
    return { scrollable: false, can: false };
  }

  function uiHandleLayerWheel(event) {
    if (event.defaultPrevented) return;
    if (!event.deltaX && !event.deltaY) return;
    const hit = uiLayerScrollableAncestor(event.target, event);
    if (hit.scrollable && hit.can) return;
    if (event.cancelable) event.preventDefault();
  }

  function uiBindLayerListeners() {
    const layer = ui.layer;
    if (!layer) return;
    layer.addEventListener('click', uiHandleDragClickCapture, true);
    layer.addEventListener('click', uiHandleClick);
    layer.addEventListener('change', uiHandleChange);
    layer.addEventListener('input', uiHandleInput);
    layer.addEventListener('keydown', uiHandleKeydown);
    layer.addEventListener('pointerover', uiHoverZoomHandlePointerOver);
    layer.addEventListener('pointerout', uiHoverZoomHandlePointerOut);
    layer.addEventListener('pointerdown', uiHoverZoomHandlePointerDown, true);
    layer.addEventListener('pointercancel', uiHoverZoomHandlePointerDown, true);
    layer.addEventListener('scroll', uiHoverZoomHandleScroll, true);
    layer.addEventListener('wheel', uiHandleLayerWheel, { passive: false });
  }

  function uiBindPreviewCanvas() {
    if (!ui.previewCanvas) return;
    ui.previewCanvas.addEventListener('wheel', uiHandlePreviewWheel, { passive: false });
    ui.previewCanvas.addEventListener('pointerdown', uiHandlePreviewPointerDown);
    ui.previewCanvas.addEventListener('pointermove', uiHandlePreviewPointerMove);
    ui.previewCanvas.addEventListener('pointerup', uiEndPreviewDrag);
    ui.previewCanvas.addEventListener('pointercancel', uiEndPreviewDrag);
    ui.previewCanvas.addEventListener('lostpointercapture', uiEndPreviewDrag);
    if (ui.previewImage) ui.previewImage.addEventListener('dragstart', (event) => event.preventDefault());
  }

  function uiRebuildForLanguage() {
    if (!ui.shadow || !ui.panel) return;
    uiHoverZoomHide();
    uiResetPickerHotkeyRecording();
    if (ui.panelDrag) uiCancelPanelDrag();
    uiCancelPanelSnap(false);
    uiResetPanelInlineStyles();
    const saved = uiCaptureLayerState();
    uiClearPreviewPreload();
    uiClearPreviewImageLoad();
    uiSetPreviewLoading(false);
    ui.previewPopulatedKey = null;
    ui.previewDisplayedSource = '';
    ui.previewDisplayedMode = '';
    ui.previewFilmstripSignature = '';
    ui.previewFilmstripActive = null;
    ui.previewFilmstripTabStop = null;
    ui.previewThumbMap = new Map();
    ui.previewZoomDrag = null;
    ui.previewItemId = null;
    ui.shadow.innerHTML = uiBuildMarkup();
    uiApplyStyles(ui.shadow);
    uiBindRefs();
    uiBindPanelDrag();
    uiApplyPanelCorner();
    uiResetPanelInlineStyles();
    uiBindLayerListeners();
    uiBindPreviewCanvas();
    ui.settingsTab = saved.settings ? saved.settings.tab : 'settings';
    ui.settingsOpen = false;
    ui.panel.hidden = ui.panelHidden;
    ui.launcher.hidden = !ui.panelHidden;
    for (const overlay of [ui.settingsOverlay, ui.idOverlay, ui.bookmarkOverlay, ui.managerOverlay, ui.previewOverlay, ui.confirmOverlay]) {
      if (!overlay) continue;
      overlay.hidden = true;
      overlay.inert = true;
    }
    if (saved.settings) {
      ui.settingsOpen = true;
      ui.settingsOverlay.hidden = false;
      ui.settingsOverlay.inert = false;
      ui.settingsReturnFocus = uiResolveFocusDescriptor(saved.settings.returnSelector);
    } else {
      ui.settingsReturnFocus = null;
    }
    if (saved.id) {
      ui.idOverlay.hidden = false;
      ui.idOverlay.inert = false;
      ui.idReturnFocus = uiResolveFocusDescriptor(saved.id.returnSelector);
      if (ui.idTextarea) ui.idTextarea.value = saved.id.value;
      if (saved.id.error && ui.idError) {
        ui.idError.textContent = u('idDialogNoValid');
        ui.idError.hidden = false;
      }
    } else {
      ui.idReturnFocus = null;
    }
    if (saved.manager) {
      ui.managerOverlay.hidden = false;
      ui.managerOverlay.inert = false;
      ui.managerReturnFocus = uiResolveFocusDescriptor(saved.manager.returnSelector);
    } else {
      ui.managerReturnFocus = null;
    }
    if (saved.bookmark) {
      ui.bookmarkOverlay.hidden = false;
      ui.bookmarkOverlay.inert = false;
      ui.bookmarkReturnFocus = uiResolveFocusDescriptor(saved.bookmark.returnSelector);
      if (ui.bookmarkTagsInput) ui.bookmarkTagsInput.value = saved.bookmark.tags || '';
      if (ui.bookmarkPrivateRadio) ui.bookmarkPrivateRadio.checked = saved.bookmark.restrict === true;
      if (ui.bookmarkPublicRadio) ui.bookmarkPublicRadio.checked = saved.bookmark.restrict !== true;
      uiSyncBookmarkDialogCopy();
      uiSetBatchBookmarkBusy(ui.batchBookmarkRunning);
      if (ui.managerOverlay && !ui.managerOverlay.hidden) ui.managerOverlay.inert = true;
    } else {
      ui.bookmarkReturnFocus = null;
    }
    if (saved.preview) {
      ui.previewOverlay.hidden = false;
      ui.previewOverlay.inert = false;
      ui.previewItemId = saved.preview.itemKey;
      ui.previewReturnFocus = uiResolveFocusDescriptor(saved.preview.returnSelector);
      if (ui.managerOverlay && !ui.managerOverlay.hidden) ui.managerOverlay.inert = true;
    } else {
      ui.previewReturnFocus = null;
    }
    if (saved.confirm) {
      ui.confirmKind = saved.confirm.kind;
      ui.confirmItems = saved.confirm.items;
      ui.confirmOverlay.hidden = false;
      ui.confirmOverlay.inert = false;
      ui.confirmReturnFocus = uiResolveFocusDescriptor(saved.confirm.returnSelector);
      uiApplyConfirmCopy();
      if (ui.settingsOverlay && !ui.settingsOverlay.hidden) ui.settingsOverlay.inert = true;
      else if (ui.managerOverlay && !ui.managerOverlay.hidden) ui.managerOverlay.inert = true;
    } else {
      ui.confirmKind = null;
      ui.confirmItems = [];
      ui.confirmReturnFocus = null;
    }
    uiSetBackgroundInert(Boolean(saved.settings || saved.id || saved.manager || saved.bookmark || saved.preview || saved.confirm));
    uiSyncControls();
    uiSyncSettingsTab();
    uiRenderLogHistory();
    uiRefreshFromState();
    if (saved.preview && uiPreviewIsTemp()) uiRefreshPreviewIfOpen();
    if (saved.preview) {
      const item = uiItemByKey(saved.preview.itemKey);
      if (item && saved.preview.zoom && saved.preview.zoom.scale > 1) {
        ui.previewZoom.scale = saved.preview.zoom.scale;
        ui.previewZoom.x = saved.preview.zoom.x;
        ui.previewZoom.y = saved.preview.zoom.y;
        uiApplyPreviewZoom();
      }
    }
    if (saved.settings && ui.settingsContent) ui.settingsContent.scrollTop = saved.settings.scrollTop;
    if (saved.manager && ui.gridViewport) {
      ui.gridViewport.scrollTop = saved.manager.scrollTop;
      ui.gridViewport.scrollLeft = saved.manager.scrollLeft;
    }
    const focusTarget = uiResolveFocusDescriptor(saved.focusSelector);
    if (focusTarget) uiFocus(focusTarget);
    else if (saved.confirm) uiFocus(ui.confirmCancel);
    else if (saved.preview) uiFocus(ui.previewDialog);
    else if (saved.id) uiFocus(ui.idTextarea);
    else if (saved.settings) uiFocus(ui.settingsDialog);
    else if (saved.bookmark) uiFocus(ui.bookmarkTagsInput || ui.bookmarkDialog);
    else if (saved.manager) uiFocus(ui.managerDialog);
    applyTheme();
  }

  function uiRefreshPickerLocale() {
    if (!state.pickerActive) return;
    removePickerHint();
    refreshPickerMarkers();
  }

  function uiApplyLanguagePreference() {
    const next = state.languageSetting === 'auto' ? LANGUAGE : state.languageSetting;
    if (next === state.language) {
      uiSyncControls();
      return;
    }
    state.language = next;
    uiRebuildForLanguage();
    uiRefreshPickerLocale();
    refreshThumbActions();
  }

  function uiCreateElement(html) {
    const template = document.createElement('template');
    template.innerHTML = String(html).trim();
    return template.content.firstElementChild;
  }

  function uiSetText(element, text) {
    if (element && element.textContent !== text) element.textContent = text;
  }

  function uiSetAttr(element, name, value) {
    if (element && element.getAttribute(name) !== value) element.setAttribute(name, value);
  }

  function uiSetDisabled(element, disabled) {
    if (element && element.disabled !== disabled) element.disabled = disabled;
  }

  function uiCheckboxOptions(group, entries) {
    return entries.map(([value, label]) => (
      `<label class="check-option"><input class="input-check" type="checkbox" data-filter-group="${group}" data-value="${uiEsc(value)}"><span class="option-label">${uiEsc(label)}</span></label>`
    )).join('');
  }

  function uiSortOptions() {
    return [
      ['added-desc', u('sortAddedDesc')], ['added-asc', u('sortAddedAsc')],
      ['artist', u('sortArtist')], ['id', u('sortId')], ['page', u('sortPage')], ['filename', u('sortFilename')],
    ].map(([value, label]) => `<option value="${value}">${uiEsc(label)}</option>`).join('');
  }

  function uiBuildMarkup() {
    const scopes = uiCheckboxOptions('scopes', [
      ['title', u('scopeTitle')], ['artist', u('scopeArtist')], ['id', u('scopeId')],
      ['tags', u('scopeTags')], ['filename', u('scopeFilename')],
    ]);
    const types = uiCheckboxOptions('types', [
      ['illustration', u('typeIllustration')], ['manga', u('typeManga')], ['ugoira', u('typeUgoira')], ['novel', u('typeNovel')],
    ]);
    const ratings = uiCheckboxOptions('contentRatings', [
      [0, u('ratingGeneral')], [1, 'R-18'], [2, 'R-18G'],
    ]);
    const orientations = uiCheckboxOptions('orientations', [
      ['landscape', u('orientationLandscape')], ['portrait', u('orientationPortrait')], ['square', u('orientationSquare')],
    ]);
    return `
      <div class="pud-layer" id="pud-layer">
      <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true">${uiSprite()}</svg>

      <section class="floating-panel" id="pud-panel" aria-label="Pixiv Ultimate Downloader">
        <header class="panel-header">
          <span class="brand-mark">${uiIcon('download')}</span>
          <div class="panel-brand">
            <div class="panel-title"><strong>Pixiv Ultimate Downloader</strong><span class="panel-version">v${VERSION}</span></div>
          </div>
          <button class="icon-button" type="button" data-action="hide-panel" aria-label="${uiEsc(u('hideDownloader'))}" title="${uiEsc(u('hideDownloader'))}">${uiIcon('minus')}</button>
        </header>

        <div class="panel-scroll">
          <section class="primary-actions" aria-label="${uiEsc(u('primaryActionsAria'))}">
            <div class="collect-row">
              <button class="btn btn--subtle btn--md collect-btn" id="ui-collect-btn" type="button" data-action="collect">
                <span id="ui-collect-icon">${uiIcon('plus')}</span><span class="collect-label">${uiEsc(u('collect'))}</span>
              </button>
              <button class="btn btn--subtle picker-btn" id="ui-picker-btn" type="button" data-action="toggle-picker" aria-label="${uiEsc(u('pickerLabel'))}" aria-pressed="false" title="${uiEsc(u('pickerTitleOff'))}">${uiIcon('crosshair')}</button>
            </div>
            <div class="quick-row">
              <button class="btn btn--subtle quick-btn" id="ui-direct-btn" type="button" data-action="download-current" title="${uiEsc(u('directDownloadTitleDisabled'))}" aria-label="${uiEsc(u('directDownloadTitleDisabled'))}" disabled>${uiIcon('download')}<span>${uiEsc(u('directDownloadCurrent'))}</span></button>
              <button class="btn btn--subtle quick-btn" id="ui-id-add-btn" type="button" data-action="open-id-dialog" aria-haspopup="dialog" aria-controls="ui-id-overlay">${uiIcon('list')}<span>${uiEsc(u('addByIdList'))}</span></button>
            </div>
            <div class="auto-collect-group" id="ui-auto-collect-group">
              <button class="btn btn--subtle auto-collect-btn" id="ui-auto-collect-btn" type="button" data-action="toggle-auto-collect" aria-pressed="false">
                <span id="ui-auto-collect-icon">${uiIcon('chevronsDown')}</span><span class="auto-collect-label">${uiEsc(u('autoCollect'))}</span>
              </button>
              <div class="auto-collect-status" id="ui-auto-collect-status" role="status" aria-live="polite" hidden>
                ${uiIcon('loader', 'is-spinning')}<span id="ui-auto-collect-status-text"></span>
              </div>
            </div>
            <div class="mode-bar" id="ui-mode-bar" hidden>
              ${uiIcon('crosshair')}<span>${uiEsc(u('pickerModeOn'))}</span>
            </div>
            <button class="btn btn--primary btn--md save-all" id="ui-save-btn" type="button" data-action="save">${uiIcon('download')}<span>${uiEsc(u('saveSelected', { n: 0 }))}</span></button>
            <div class="reading-note" id="ui-reading-note" hidden>${uiIcon('loader', 'is-spinning')}<span>${uiEsc(u('readingItems'))}</span></div>
          </section>

          <section class="task-well" id="ui-task-zone" aria-label="${uiEsc(u('taskQueue'))}"></section>
          <section class="review-block" id="ui-review-section" aria-label="${uiEsc(u('reviewList'))}"></section>

        </div>
        <footer class="panel-footer">
          <button class="settings-btn" id="ui-settings-btn" type="button" data-action="open-settings" aria-haspopup="dialog" aria-controls="ui-settings-overlay">
            ${uiIcon('sliders')}<span>${uiEsc(u('settings'))}</span>${uiIcon('chevronRight', 'settings-chevron')}
          </button>
        </footer>
      </section>

      <button class="launcher" id="ui-launcher" type="button" data-action="show-panel" aria-label="${uiEsc(u('openDownloader'))}" hidden>
        <span class="brand-mark">${uiIcon('download')}</span>
        <span class="launcher-label">${uiEsc(u('openDownloader'))}</span>
        <span class="launcher-meta" id="ui-launcher-meta"></span>
      </button>

      <div class="overlay settings-overlay" id="ui-settings-overlay" hidden>
        <section class="settings-dialog" id="ui-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-settings-title" tabindex="-1">
          <header class="settings-header">
            <h2 id="ui-settings-title">${uiEsc(u('settings'))}</h2>
            <div class="tab-list settings-tabs" role="tablist" aria-label="${uiEsc(u('settingsSectionsAria'))}">
              <button class="tab" id="ui-settings-tab-settings" type="button" role="tab" data-action="set-settings-tab" data-value="settings" aria-selected="true" aria-controls="ui-settings-panel-settings">${uiEsc(u('settings'))}</button>
              <button class="tab" id="ui-settings-tab-log" type="button" role="tab" data-action="set-settings-tab" data-value="log" aria-selected="false" aria-controls="ui-settings-panel-log" tabindex="-1"><span>${uiEsc(u('runtimeLog'))}</span><span class="tab-count" id="ui-settings-log-count" hidden>0</span></button>
            </div>
            <button class="icon-button settings-close" type="button" data-action="close-settings" aria-label="${uiEsc(u('closeSettings'))}" title="${uiEsc(u('closeSettings'))}">${uiIcon('x')}</button>
          </header>
          <div class="settings-content">
            <div class="settings-panel" id="ui-settings-panel-settings" role="tabpanel" aria-labelledby="ui-settings-tab-settings">
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupInterface'))}</h3>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-theme">${uiEsc(u('theme'))}</label>
                    <select class="select-control" id="ui-setting-theme" data-setting="theme" aria-describedby="ui-theme-help">
                      <option value="system">${uiEsc(u('themeFollowSystem'))}</option>
                      <option value="light">${uiEsc(u('themeLight'))}</option>
                      <option value="dark">${uiEsc(u('themeDark'))}</option>
                    </select>
                  </div>
                  <p class="helper" id="ui-theme-help">${uiEsc(u('themeHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-language">${uiEsc(u('language'))}</label>
                    <select class="select-control" id="ui-setting-language" data-setting="language" aria-describedby="ui-language-help">
                      <option value="auto">${uiEsc(u('languageFollowBrowser'))}</option>
                      <option value="zh-CN">简体中文</option>
                      <option value="zh-TW">繁體中文</option>
                      <option value="ja">日本語</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                  <p class="helper" id="ui-language-help">${uiEsc(u('languageHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-hotkey">${uiEsc(u('hotkeyToggle'))}</label>
                    <label class="switch">
                      <input class="switch-input" type="checkbox" role="switch" id="ui-setting-hotkey" data-setting="hotkeyEnabled" aria-label="${uiEsc(u('hotkeyAria'))}" aria-describedby="ui-hotkey-help">
                      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
                    </label>
                  </div>
                  <p class="helper" id="ui-hotkey-help">${uiEsc(u('hotkeyHelp', { key: hotkeyDisplayKey() }))}</p>
                </div>
                <div class="setting-field setting-field--hotkey">
                  <div class="setting-field-top">
                    <label for="ui-setting-picker-hotkey">${uiEsc(u('pickerHotkeyLabel'))}</label>
                    <div class="hotkey-control">
                      <button class="btn btn--subtle hotkey-recorder" id="ui-setting-picker-hotkey" type="button" data-action="record-picker-hotkey" aria-label="${uiEsc(u('pickerHotkeyAria', { key: pickerHotkeyDisplay() }))}" aria-describedby="ui-picker-hotkey-help ui-picker-hotkey-error">${uiEsc(pickerHotkeyDisplay())}</button>
                      <button class="btn btn--ghost hotkey-reset" id="ui-setting-picker-hotkey-reset" type="button" data-action="reset-picker-hotkey" aria-label="${uiEsc(u('pickerHotkeyResetAria', { key: pickerHotkeyDisplay(DEFAULT_PICKER_HOTKEY) }))}">${uiEsc(u('pickerHotkeyReset'))}</button>
                    </div>
                  </div>
                  <p class="helper" id="ui-picker-hotkey-help">${uiEsc(u('pickerHotkeyHelp', { key: pickerHotkeyDisplay() }))}</p>
                  <p class="helper hotkey-error" id="ui-picker-hotkey-error" role="alert" hidden></p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-hover-zoom">${uiEsc(u('hoverZoomEnabled'))}</label>
                    <label class="switch">
                      <input class="switch-input" type="checkbox" role="switch" id="ui-setting-hover-zoom" data-setting="hoverZoomEnabled" aria-label="${uiEsc(u('hoverZoomEnabledAria'))}" aria-describedby="ui-hover-zoom-help">
                      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
                    </label>
                  </div>
                  <p class="helper" id="ui-hover-zoom-help">${uiEsc(u('hoverZoomEnabledHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-thumb-actions">${uiEsc(u('thumbActionsEnabled'))}</label>
                    <label class="switch">
                      <input class="switch-input" type="checkbox" role="switch" id="ui-setting-thumb-actions" data-setting="thumbActionsEnabled" aria-label="${uiEsc(u('thumbActionsEnabledAria'))}" aria-describedby="ui-thumb-actions-help">
                      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
                    </label>
                  </div>
                  <p class="helper" id="ui-thumb-actions-help">${uiEsc(u('thumbActionsEnabledHelp'))}</p>
                </div>
              </section>
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupBookmark'))}</h3>
                <div class="setting-checks">
                  <label class="check-row"><input class="input-check" type="checkbox" id="ui-setting-auto" data-setting="autoBookmark"><span>${uiEsc(u('autoBookmark'))}</span></label>
                  <label class="check-row check-row--nested"><input class="input-check" type="checkbox" id="ui-setting-private" data-setting="privateBookmark"><span>${uiEsc(u('privateBookmark'))}</span></label>
                  <p class="helper setting-helper">${uiEsc(u('bookmarkHelp'))}</p>
                </div>
              </section>
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupLike'))}</h3>
                <div class="setting-field">
                  <label class="check-row"><input class="input-check" type="checkbox" id="ui-setting-like" data-setting="autoDownloadOnLike"><span>${uiEsc(u('autoDownloadOnLike'))}</span></label>
                  <p class="helper setting-helper">${uiEsc(u('autoDownloadOnLikeHelp'))}</p>
                </div>
              </section>
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupDownload'))}</h3>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-download-size">${uiEsc(u('downloadSize'))}</label>
                    <select class="select-control" id="ui-setting-download-size" data-setting="downloadSize" aria-label="${uiEsc(u('downloadSizeAria'))}" aria-describedby="ui-download-size-help">
                      <option value="original">${uiEsc(u('downloadSizeOriginal'))}</option>
                      <option value="regular">${uiEsc(u('downloadSizeRegular'))}</option>
                    </select>
                  </div>
                  <p class="helper" id="ui-download-size-help">${uiEsc(u('downloadSizeHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-concurrency">${uiEsc(u('concurrency'))}</label>
                    <select class="select-control" id="ui-setting-concurrency" data-setting="maxConcurrent">
                      ${Array.from({ length: MAX_CONCURRENT_LIMIT }, (_, index) => `<option value="${index + 1}">${uiEsc(u('concurrencyOption', { n: index + 1 }))}</option>`).join('')}
                    </select>
                  </div>
                  <p class="helper" id="ui-concurrency-help">${uiEsc(uiConcurrencyHelpText())}</p>
                </div>
                <div class="setting-field">
                  <label class="check-row"><input class="input-check" type="checkbox" id="ui-setting-skip-downloaded" data-setting="skipDownloaded"><span>${uiEsc(u('skipDownloaded'))}</span></label>
                  <p class="helper setting-helper">${uiEsc(u('skipDownloadedHelp'))}</p>
                </div>
                <div class="setting-field">
                  <label class="check-row"><input class="input-check" type="checkbox" id="ui-setting-auto-resume" data-setting="autoResumeDownloads" aria-label="${uiEsc(u('autoResumeDownloadsAria'))}" aria-describedby="ui-auto-resume-help"><span>${uiEsc(u('autoResumeDownloads'))}</span></label>
                  <p class="helper setting-helper" id="ui-auto-resume-help">${uiEsc(u('autoResumeDownloadsHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-auto-collect-limit">${uiEsc(u('autoCollectLimit'))}</label>
                    <select class="select-control" id="ui-setting-auto-collect-limit" data-setting="autoCollectLimit" aria-label="${uiEsc(u('autoCollectLimitAria'))}" aria-describedby="ui-auto-collect-limit-help">
                      ${AUTO_COLLECT_LIMITS.map((n) => `<option value="${n}">${uiEsc(u('autoCollectLimitOption', { n }))}</option>`).join('')}
                    </select>
                  </div>
                  <p class="helper" id="ui-auto-collect-limit-help">${uiEsc(u('autoCollectLimitHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <span id="ui-history-count">${uiEsc(u('historyCount', { n: state.downloadHistory.size }))}</span>
                    <button class="btn btn--secondary btn--sm" id="ui-clear-history-btn" type="button" data-action="clear-history">${uiIcon('trash')}${uiEsc(u('clearHistory'))}</button>
                  </div>
                </div>
              </section>
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupUgoira'))}</h3>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-ugoira-mode">${uiEsc(u('ugoiraMode'))}</label>
                    <select class="select-control" id="ui-setting-ugoira-mode" data-setting="ugoiraMode" aria-label="${uiEsc(u('ugoiraModeAria'))}" aria-describedby="ui-ugoira-mode-help">
                      <option value="zip">${uiEsc(u('ugoiraModeZip'))}</option>
                      <option value="gif">${uiEsc(u('ugoiraModeGif'))}</option>
                    </select>
                  </div>
                  <p class="helper" id="ui-ugoira-mode-help">${uiEsc(u('ugoiraModeHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-ugoira-gif-max-size">${uiEsc(u('ugoiraGifMaxSize'))}</label>
                    <select class="select-control" id="ui-setting-ugoira-gif-max-size" data-setting="ugoiraGifMaxSize" aria-label="${uiEsc(u('ugoiraGifMaxSizeAria'))}" aria-describedby="ui-ugoira-gif-max-size-help">
                      ${UGOIRA_GIF_MAX_SIZES.map((size) => `<option value="${size}">${uiEsc(size > 0 ? u('ugoiraGifMaxSizeOption', { n: size }) : u('ugoiraGifMaxSizeOriginal'))}</option>`).join('')}
                    </select>
                  </div>
                  <p class="helper" id="ui-ugoira-gif-max-size-help">${uiEsc(u('ugoiraGifMaxSizeHelp'))}</p>
                </div>
                <p class="helper template-preview"><span>${uiEsc(u('ugoiraFilenamePreview'))}</span><code id="ui-ugoira-preview"></code></p>
              </section>
              <section class="settings-group">
                <h3 class="settings-group-title">${uiEsc(u('settingsGroupNaming'))}</h3>
                <div class="setting-field">
                  <label for="ui-setting-template-single">${uiEsc(u('filenameTemplateSingle'))}</label>
                  <input class="text-input" id="ui-setting-template-single" type="text" data-setting="templateSingle" value="${uiEsc(state.filenameTemplateSingle)}" placeholder="${DEFAULT_TEMPLATE_SINGLE}" spellcheck="false" autocomplete="off">
                  <p class="helper template-preview"><span>${uiEsc(u('templateExample'))}</span><code id="ui-template-preview-single"></code></p>
                  <p class="helper">${uiEsc(u('templateSingleHelp'))}</p>
                </div>
                <div class="setting-field">
                  <label for="ui-setting-template-multi">${uiEsc(u('filenameTemplateMulti'))}</label>
                  <input class="text-input" id="ui-setting-template-multi" type="text" data-setting="templateMulti" value="${uiEsc(state.filenameTemplateMulti)}" placeholder="${DEFAULT_TEMPLATE_MULTI}" spellcheck="false" autocomplete="off">
                  <p class="helper template-preview"><span>${uiEsc(u('templateExample'))}</span><code id="ui-template-preview-multi"></code></p>
                  <p class="helper">${uiEsc(u('templateMultiHelp'))}</p>
                </div>
                <div class="setting-field">
                  <div class="setting-field-top">
                    <label for="ui-setting-template-subfolders">${uiEsc(u('templateSubfolders'))}</label>
                    <label class="switch">
                      <input class="switch-input" type="checkbox" role="switch" id="ui-setting-template-subfolders" data-setting="templateSubfolders" aria-describedby="ui-template-subfolders-help">
                      <span class="switch-track" aria-hidden="true"><span class="switch-thumb"></span></span>
                    </label>
                  </div>
                  <p class="helper" id="ui-template-subfolders-help">${uiEsc(u('templateSubfoldersHelp'))}</p>
                </div>
                <div class="token-list" aria-label="${uiEsc(u('settingsGroupNaming'))}">
                  <span><code class="token">{artist}</code> ${uiEsc(u('varArtist'))}</span>
                  <span><code class="token">{title}</code> ${uiEsc(u('varTitle'))}</span>
                  <span><code class="token">{id}</code> ${uiEsc(u('varId'))}</span>
                  <span><code class="token">{page}</code> ${uiEsc(u('varPage'))}</span>
                  <span><code class="token">{pageCount}</code> ${uiEsc(u('varPageCount'))}</span>
                  <span><code class="token">{pageSuffix}</code> ${uiEsc(u('varPageSuffix'))}</span>
                  <span><code class="token">{tags}</code> ${uiEsc(u('varTags'))}</span>
                  <span><code class="token">{date}</code> ${uiEsc(u('varDate'))}</span>
                  <span><code class="token">{bookmarkCount}</code> ${uiEsc(u('varBookmarkCount'))}</span>
                  <span><code class="token">{artistId}</code> ${uiEsc(u('varArtistId'))}</span>
                </div>
                <p class="helper">${uiEsc(u('templateHint'))}</p>
              </section>
            </div>
            <div class="settings-panel settings-panel--log" id="ui-settings-panel-log" role="tabpanel" aria-labelledby="ui-settings-tab-log" hidden>
              <div class="log-actions"><button class="btn btn--ghost btn--sm" type="button" data-action="clear-log">${uiIcon('trash')}${uiEsc(u('clearLog'))}</button></div>
              <div class="log-body" id="ui-log-entries" role="log" aria-label="${uiEsc(u('runtimeLog'))}"></div>
            </div>
          </div>
        </section>
      </div>

      <div class="overlay id-overlay" id="ui-id-overlay" hidden>
        <section class="id-dialog" id="ui-id-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-id-title" tabindex="-1">
          <header class="id-header">
            <h2 id="ui-id-title">${uiEsc(u('addByIdList'))}</h2>
          </header>
          <div class="id-body">
            <p class="id-desc" id="ui-id-desc">${uiEsc(u('idDialogDesc'))}</p>
            <label class="sr-only" for="ui-id-textarea">${uiEsc(u('idDialogInputAria'))}</label>
            <textarea class="id-textarea" id="ui-id-textarea" rows="6" spellcheck="false" autocomplete="off" placeholder="${uiEsc(u('idDialogPlaceholder'))}" aria-describedby="ui-id-desc ui-id-error"></textarea>
            <p class="helper id-error" id="ui-id-error" role="alert" hidden></p>
          </div>
          <footer class="id-actions">
            <button class="btn btn--secondary btn--md" type="button" data-action="cancel-id-dialog" id="ui-id-cancel-btn">${uiEsc(u('cancel'))}</button>
            <button class="btn btn--primary btn--md" type="button" data-action="confirm-id-dialog" id="ui-id-confirm-btn">${uiEsc(u('idDialogConfirm'))}</button>
          </footer>
        </section>
      </div>

      <div class="overlay bookmark-overlay" id="ui-bookmark-overlay" hidden>
        <section class="bookmark-dialog" id="ui-bookmark-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-bookmark-title" aria-describedby="ui-bookmark-desc" tabindex="-1">
          <header class="bookmark-header">
            <h2 id="ui-bookmark-title">${uiEsc(u('bookmarkDialogTitle'))}</h2>
          </header>
          <div class="bookmark-body">
            <p class="bookmark-desc" id="ui-bookmark-desc"></p>
            <div class="bookmark-field">
              <label class="bookmark-label" for="ui-bookmark-tags">${uiEsc(u('bookmarkTagsLabel'))}</label>
              <input class="text-input bookmark-tags-input" id="ui-bookmark-tags" type="text" autocomplete="off" spellcheck="false" placeholder="${uiEsc(u('bookmarkTagsPlaceholder'))}" aria-describedby="ui-bookmark-tags-help">
              <p class="helper" id="ui-bookmark-tags-help">${uiEsc(u('bookmarkTagsHelp'))}</p>
            </div>
            <fieldset class="bookmark-field">
              <legend class="bookmark-label">${uiEsc(u('bookmarkPrivacyLabel'))}</legend>
              <div class="bookmark-privacy-options">
                <label class="bookmark-privacy-option">
                  <input class="input-check" type="radio" name="pud-bookmark-privacy" id="ui-bookmark-private" value="private">
                  <span>${uiEsc(u('bookmarkPrivateOption'))}</span>
                </label>
                <label class="bookmark-privacy-option">
                  <input class="input-check" type="radio" name="pud-bookmark-privacy" id="ui-bookmark-public" value="public">
                  <span>${uiEsc(u('bookmarkPublicOption'))}</span>
                </label>
              </div>
            </fieldset>
            <div class="bookmark-progress" id="ui-bookmark-progress" role="status" aria-live="polite" hidden>${uiIcon('loader', 'is-spinning')}<span id="ui-bookmark-progress-text"></span></div>
          </div>
          <footer class="bookmark-actions">
            <button class="btn btn--secondary btn--md" type="button" data-action="cancel-bookmark-dialog" id="ui-bookmark-cancel-btn">${uiEsc(u('cancel'))}</button>
            <button class="btn btn--primary btn--md" type="button" data-action="confirm-bookmark-dialog" id="ui-bookmark-confirm-btn">${uiIcon('bookmark')}<span>${uiEsc(u('bookmarkConfirm'))}</span></button>
          </footer>
        </section>
      </div>

      <div class="overlay manager-overlay" id="pud-review-modal" hidden>
        <section class="manager-dialog" id="ui-manager-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-manager-title" tabindex="-1">
          <header class="manager-header">
            <div class="manager-heading">
              <h2 id="ui-manager-title">${uiEsc(u('managerTitle'))}</h2>
              <span class="manager-total" id="ui-manager-total"></span>
            </div>
            <div class="status-tabs" role="tablist" aria-label="${uiEsc(u('tabListAria'))}">
              <div class="tab-list">
                <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="all" aria-selected="true"><span>${uiEsc(u('tabAll'))}</span><span class="tab-count" data-tab-count="all">0</span></button>
                <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="pending" aria-selected="false"><span>${uiEsc(u('tabPending'))}</span><span class="tab-count" data-tab-count="pending">0</span></button>
                <button class="tab" type="button" role="tab" data-action="set-status-filter" data-value="saved" aria-selected="false"><span>${uiEsc(u('tabSaved'))}</span><span class="tab-count" data-tab-count="saved">0</span></button>
              </div>
            </div>
            <button class="icon-button close-manager" type="button" data-action="close-manager" aria-label="${uiEsc(u('closeManager'))}" title="${uiEsc(u('closeManager'))}">${uiIcon('x')}</button>
          </header>

          <div class="manager-toolbar" role="toolbar" aria-label="${uiEsc(u('managerTitle'))}">
            <div class="tool-group">
              <button class="btn btn--ghost btn--sm" id="ui-select-all-btn" type="button" data-action="select-all">${uiIcon('circle')}${uiEsc(u('selectAll'))}</button>
              <button class="btn btn--ghost btn--sm" id="ui-invert-btn" type="button" data-action="invert">${uiEsc(u('invertSelection'))}</button>
              <button class="btn btn--ghost btn--sm" id="ui-clear-selection-btn" type="button" data-action="clear-selection">${uiEsc(u('clearSelection'))}</button>
              <span class="tool-separator" aria-hidden="true"></span>
              <button class="btn btn--ghost btn--sm btn--danger-ghost" id="ui-batch-delete-btn" type="button" data-action="delete-selected">${uiIcon('trash')}${uiEsc(u('batchDelete'))}</button>
            </div>
            <div class="toolbar-right">
              <div class="view-controls">
                <div class="view-toggle" id="ui-view-toggle" role="group" aria-label="${uiEsc(u('viewModeAria'))}">
                  <button class="segment" type="button" data-action="set-view-mode" data-value="flat" aria-pressed="true" aria-label="${uiEsc(u('viewFlatAria'))}" title="${uiEsc(u('viewFlatAria'))}">${uiIcon('layoutGrid')}<span>${uiEsc(u('viewFlat'))}</span></button>
                  <button class="segment" type="button" data-action="set-view-mode" data-value="grouped" aria-pressed="false" aria-label="${uiEsc(u('viewGroupedAria'))}" title="${uiEsc(u('viewGroupedAria'))}">${uiIcon('layers')}<span>${uiEsc(u('viewGrouped'))}</span></button>
                </div>
                <button class="btn btn--ghost btn--sm expand-all-btn" id="ui-expand-all-btn" type="button" data-action="toggle-expand-all" aria-label="${uiEsc(u('expandAll'))}" title="${uiEsc(u('expandAll'))}" hidden><span>${uiEsc(u('expandAll'))}</span></button>
              </div>
              <label class="sort-control" for="ui-sort-select"><span>${uiEsc(u('sort'))}</span><select class="select-control" id="ui-sort-select" data-setting="sort">${uiSortOptions()}</select></label>
              <button class="btn btn--secondary btn--sm filter-toggle" id="ui-filter-toggle" type="button" data-action="toggle-advanced" aria-expanded="false" aria-controls="ui-filter-inspector">
                ${uiIcon('funnel')}<span data-filter-toggle-label>${uiEsc(u('advancedFilters'))}</span><span class="count-badge" id="ui-filter-count" hidden>0</span>
              </button>
            </div>
          </div>

          <div class="filter-summary" id="ui-filter-summary" hidden>${uiIcon('funnel')}<span id="ui-filter-summary-text"></span></div>

          <div class="manager-content" id="ui-manager-content">
            <div class="grid-viewport" id="ui-grid-viewport" role="region" aria-label="${uiEsc(u('reviewList'))}" tabindex="0">
              <div class="thumb-grid" id="ui-thumb-grid"></div>
            </div>

            <aside class="filter-inspector" id="ui-filter-inspector" aria-label="${uiEsc(u('advancedFilters'))}" hidden>
              <header class="inspector-header">
                <div class="inspector-title"><h3>${uiEsc(u('advancedFilters'))}</h3><span class="inspector-kicker">${uiEsc(u('inspectorKicker'))}</span></div>
                <button class="icon-button" type="button" data-action="close-advanced" aria-label="${uiEsc(u('hideFilters'))}" title="${uiEsc(u('hideFilters'))}">${uiIcon('x')}</button>
              </header>
              <div class="inspector-scroll">
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupKeyword'))}</h4>
                  <label class="field-label" for="ui-filter-keyword-mode">${uiEsc(u('matchMode'))}</label>
                  <select class="select-control" id="ui-filter-keyword-mode" data-filter="keywordMode">
                    <option value="all">${uiEsc(u('matchAll'))}</option>
                    <option value="any">${uiEsc(u('matchAny'))}</option>
                    <option value="not">${uiEsc(u('matchNot'))}</option>
                  </select>
                  <label class="sr-only" for="ui-filter-keyword">${uiEsc(u('filterGroupKeyword'))}</label>
                  <div class="search-field">${uiIcon('search')}<input class="text-input" id="ui-filter-keyword" type="search" data-filter="keywords" placeholder="${uiEsc(u('keywordPlaceholder'))}" autocomplete="off"></div>
                  <p class="helper">${uiEsc(u('keywordHelper'))}</p>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupScope'))}</h4>
                  <div class="check-grid">${scopes}</div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupType'))}</h4>
                  <div class="check-grid">${types}</div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupRating'))}</h4>
                  <div class="check-grid">${ratings}</div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupOrientation'))}</h4>
                  <div class="check-grid">${orientations}</div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupBookmarks'))}</h4>
                  <div class="dimension-grid">
                    <label class="dimension-field">${uiEsc(u('minBookmarks'))}<input class="number-input" type="number" min="0" step="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="minBookmarks"></label>
                    <label class="dimension-field">${uiEsc(u('maxBookmarks'))}<input class="number-input" type="number" min="0" step="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="maxBookmarks"></label>
                  </div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupAi'))}</h4>
                  <select class="select-control" data-filter="aiFilter" aria-label="${uiEsc(u('filterGroupAi'))}">
                    <option value="all">${uiEsc(u('aiFilterAll'))}</option>
                    <option value="non-ai">${uiEsc(u('aiFilterNonAi'))}</option>
                    <option value="ai">${uiEsc(u('aiFilterAi'))}</option>
                  </select>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('filterGroupDate'))}</h4>
                  <div class="dimension-grid">
                    <label class="dimension-field">${uiEsc(u('startDate'))}<input class="date-input" type="date" data-filter="startDate"></label>
                    <label class="dimension-field">${uiEsc(u('endDate'))}<input class="date-input" type="date" data-filter="endDate"></label>
                  </div>
                </section>
                <section class="filter-section">
                  <h4>${uiEsc(u('sizeHeading'))}</h4>
                  <div class="dimension-grid">
                    <label class="dimension-field">${uiEsc(u('minWidth'))}<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="minWidth"></label>
                    <label class="dimension-field">${uiEsc(u('maxWidth'))}<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="maxWidth"></label>
                    <label class="dimension-field">${uiEsc(u('minHeight'))}<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="minHeight"></label>
                    <label class="dimension-field">${uiEsc(u('maxHeight'))}<input class="number-input" type="number" min="1" inputmode="numeric" placeholder="${uiEsc(u('sizeUnlimited'))}" data-filter="maxHeight"></label>
                  </div>
                  <div class="dimension-warning" id="ui-dimension-warning" hidden>${uiIcon('circleAlert')}<span id="ui-dimension-warning-text"></span></div>
                  <p class="helper">${uiEsc(u('dimensionHelper'))}</p>
                </section>
                <div class="invite-note">${uiIcon('info')}<span>${uiEsc(u('filterInvite'))}</span></div>
              </div>
              <footer class="inspector-footer">
                <span class="helper">${uiEsc(u('conditionsLive'))}</span>
                <button class="btn btn--secondary btn--sm" type="button" data-action="reset-advanced">${uiEsc(u('resetFilters'))}</button>
              </footer>
            </aside>
          </div>

          <footer class="manager-footer">
            <div class="selection-summary">
              <div class="selection-counts">
                <span>${uiEsc(u('visibleLabel'))} <strong id="ui-visible-count">0</strong> ${uiEsc(u('visibleUnit'))}</span><span class="sep">·</span>
                <span>${uiEsc(u('visibleSelectedLabel'))} <strong id="ui-visible-selected-count">0</strong> ${uiEsc(u('visibleUnit'))}</span><span class="sep">·</span>
                <span>${uiEsc(u('totalSelectedLabel'))} <strong id="ui-total-selected-count">0</strong> ${uiEsc(u('visibleUnit'))}</span>
                <span class="hidden-selection" id="ui-hidden-selection-note" hidden></span>
              </div>
              <p class="footer-note">${uiIcon('info')}<span>${uiEsc(u('footerNote'))}</span></p>
            </div>
            <div class="manager-footer-actions">
              <button class="btn btn--secondary bookmark-manager" id="ui-bookmark-selected-btn" type="button" data-action="open-bookmark-dialog" aria-haspopup="dialog" aria-controls="ui-bookmark-overlay">${uiIcon('bookmark')}<span>${uiEsc(u('bookmarkSelected', { n: 0 }))}</span></button>
              <button class="btn btn--primary save-manager" id="ui-save-manager-btn" type="button" data-action="save">${uiIcon('download')}<span>${uiEsc(u('saveSelected', { n: 0 }))}</span></button>
            </div>
          </footer>
        </section>
      </div>

      <div class="overlay preview-overlay" id="ui-preview-overlay" hidden>
        <section class="preview-dialog" id="ui-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="ui-preview-title" tabindex="-1">
          <header class="preview-header">
            <span class="preview-kicker" id="ui-preview-mode"></span>
            <span class="preview-title" id="ui-preview-title"></span>
            <span class="preview-counter" id="ui-preview-counter" aria-live="polite"></span>
            <button class="icon-button" type="button" data-action="close-preview" aria-label="${uiEsc(u('closePreview'))}" title="${uiEsc(u('closePreview'))}">${uiIcon('x')}</button>
          </header>
          <div class="preview-canvas" id="ui-preview-canvas">
            <button class="preview-nav preview-nav--prev" id="ui-preview-prev" type="button" data-action="preview-prev" aria-label="${uiEsc(u('previewPrev'))}" title="${uiEsc(u('previewPrev'))}">${uiIcon('chevronLeft')}</button>
            <img id="ui-preview-image" alt="" draggable="false">
            <button class="preview-nav preview-nav--next" id="ui-preview-next" type="button" data-action="preview-next" aria-label="${uiEsc(u('previewNext'))}" title="${uiEsc(u('previewNext'))}">${uiIcon('chevronRight')}</button>
            <div class="preview-progress" id="ui-preview-progress" role="progressbar" aria-label="${uiEsc(u('previewLoading'))}" aria-busy="false" hidden><span class="preview-progress-bar"></span></div>
          </div>
          <div class="preview-filmstrip" id="ui-preview-filmstrip" role="group" aria-label="${uiEsc(u('previewFilmstripAria'))}">
            <div class="preview-filmstrip-track" id="ui-preview-filmstrip-track"></div>
          </div>
          <footer class="preview-footer">
            <div class="preview-copy"><strong id="ui-preview-title-main"></strong><span id="ui-preview-meta"></span><span class="preview-facts" id="ui-preview-facts"></span></div>
            <div class="preview-actions">
              <span class="preview-status" id="ui-preview-status"></span>
              <a class="btn btn--secondary btn--sm" id="ui-preview-artwork" target="_blank" rel="noopener">${uiIcon('externalLink')}${uiEsc(u('openArtworkPage'))}</a>
              <a class="btn btn--secondary btn--sm" id="ui-preview-external" target="_blank" rel="noopener">${uiIcon('externalLink')}${uiEsc(u('openInNewTab'))}</a>
            </div>
          </footer>
        </section>
      </div>

      <div class="overlay confirm-overlay" id="ui-confirm-overlay" hidden>
        <section class="confirm-dialog" id="ui-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="ui-confirm-title" aria-describedby="ui-confirm-description" tabindex="-1">
          <div class="confirm-body">
            <span class="confirm-icon">${uiIcon('trash')}</span>
            <div class="confirm-copy">
              <h3 id="ui-confirm-title"></h3>
              <p id="ui-confirm-description"></p>
            </div>
          </div>
          <div class="confirm-assurance">${uiIcon('info')}<span id="ui-confirm-assurance"></span></div>
          <div class="confirm-actions">
            <button class="btn btn--secondary btn--md" type="button" data-action="cancel-confirm" id="ui-confirm-cancel-btn">${uiEsc(u('cancel'))}</button>
            <button class="btn btn--danger btn--md" type="button" data-action="confirm-delete" id="ui-confirm-delete-btn">${uiEsc(u('removeRecord'))}</button>
          </div>
        </section>
      </div>

      <div class="sr-only" id="ui-announcer" role="status" aria-live="polite"></div>
      <div class="hover-zoom" id="ui-hover-zoom" aria-hidden="true" hidden>
        <div class="hover-zoom-media"><img id="ui-hover-zoom-img" alt="" draggable="false" decoding="async"></div>
        <div class="hover-zoom-caption" id="ui-hover-zoom-caption"></div>
      </div>
      </div>
    `;
  }
  function uiBindRefs() {
    const s = ui.shadow;
    const get = (id) => s.getElementById(id);
    Object.assign(ui, {
      layer: get('pud-layer'),
      panel: get('pud-panel'),
      collectBtn: get('ui-collect-btn'),
      collectIcon: get('ui-collect-icon'),
      pickerBtn: get('ui-picker-btn'),
      modeBar: get('ui-mode-bar'),
      saveBtn: get('ui-save-btn'),
      readingNote: get('ui-reading-note'),
      taskZone: get('ui-task-zone'),
      reviewSection: get('ui-review-section'),
      settingsBtn: get('ui-settings-btn'),
      directBtn: get('ui-direct-btn'),
      idAddBtn: get('ui-id-add-btn'),
      autoCollectGroup: get('ui-auto-collect-group'),
      autoCollectBtn: get('ui-auto-collect-btn'),
      autoCollectIcon: get('ui-auto-collect-icon'),
      autoCollectLabel: s.querySelector('.auto-collect-label'),
      autoCollectStatus: get('ui-auto-collect-status'),
      autoCollectStatusText: get('ui-auto-collect-status-text'),
      settingsOverlay: get('ui-settings-overlay'),
      settingsDialog: get('ui-settings-dialog'),
      settingsPanelSettings: get('ui-settings-panel-settings'),
      settingsPanelLog: get('ui-settings-panel-log'),
      settingsContent: s.querySelector('.settings-content'),
      settingsTabButtons: uiAll('[data-action="set-settings-tab"]'),
      themeSelect: get('ui-setting-theme'),
      languageSelect: get('ui-setting-language'),
      hotkeyToggle: get('ui-setting-hotkey'),
      pickerHotkeyBtn: get('ui-setting-picker-hotkey'),
      pickerHotkeyReset: get('ui-setting-picker-hotkey-reset'),
      pickerHotkeyHelp: get('ui-picker-hotkey-help'),
      pickerHotkeyError: get('ui-picker-hotkey-error'),
      hoverZoomEnabledToggle: get('ui-setting-hover-zoom'),
      thumbActionsToggle: get('ui-setting-thumb-actions'),
      hoverZoom: get('ui-hover-zoom'),
      hoverZoomImg: get('ui-hover-zoom-img'),
      hoverZoomCaption: get('ui-hover-zoom-caption'),
      panelHeader: s.querySelector('.panel-header'),
      logTabCount: get('ui-settings-log-count'),
      autoBookmarkCheck: get('ui-setting-auto'),
      privateBookmarkCheck: get('ui-setting-private'),
      autoDownloadOnLikeCheck: get('ui-setting-like'),
      downloadSizeSelect: get('ui-setting-download-size'),
      concurrencySelect: get('ui-setting-concurrency'),
      concurrencyHelp: get('ui-concurrency-help'),
      skipDownloadedCheck: get('ui-setting-skip-downloaded'),
      autoResumeDownloadsCheck: get('ui-setting-auto-resume'),
      autoCollectLimitSelect: get('ui-setting-auto-collect-limit'),
      ugoiraModeSelect: get('ui-setting-ugoira-mode'),
      ugoiraGifMaxSizeSelect: get('ui-setting-ugoira-gif-max-size'),
      ugoiraPreview: get('ui-ugoira-preview'),
      historyCount: get('ui-history-count'),
      clearHistoryBtn: get('ui-clear-history-btn'),
      templateSingleInput: get('ui-setting-template-single'),
      templateMultiInput: get('ui-setting-template-multi'),
      templateSubfoldersToggle: get('ui-setting-template-subfolders'),
      templatePreviewSingle: get('ui-template-preview-single'),
      templatePreviewMulti: get('ui-template-preview-multi'),
      logEntries: get('ui-log-entries'),
      launcher: get('ui-launcher'),
      launcherMeta: get('ui-launcher-meta'),
      managerOverlay: get('pud-review-modal'),
      managerDialog: get('ui-manager-dialog'),
      managerTotal: get('ui-manager-total'),
      sortSelect: get('ui-sort-select'),
      viewToggle: get('ui-view-toggle'),
      expandAllButton: get('ui-expand-all-btn'),
      selectAllButton: get('ui-select-all-btn'),
      invertButton: get('ui-invert-btn'),
      clearSelectionButton: get('ui-clear-selection-btn'),
      batchDeleteButton: get('ui-batch-delete-btn'),
      filterToggle: get('ui-filter-toggle'),
      filterToggleLabel: s.querySelector('[data-filter-toggle-label]'),
      filterCount: get('ui-filter-count'),
      filterSummary: get('ui-filter-summary'),
      filterSummaryText: get('ui-filter-summary-text'),
      managerContent: get('ui-manager-content'),
      gridViewport: get('ui-grid-viewport'),
      grid: get('ui-thumb-grid'),
      filterInspector: get('ui-filter-inspector'),
      filterKeywordMode: get('ui-filter-keyword-mode'),
      filterKeyword: get('ui-filter-keyword'),
      dimensionWarning: get('ui-dimension-warning'),
      dimensionWarningText: get('ui-dimension-warning-text'),
      visibleCount: get('ui-visible-count'),
      visibleSelectedCount: get('ui-visible-selected-count'),
      totalSelectedCount: get('ui-total-selected-count'),
      hiddenSelectionNote: get('ui-hidden-selection-note'),
      saveManagerBtn: get('ui-save-manager-btn'),
      bookmarkSelectedBtn: get('ui-bookmark-selected-btn'),
      bookmarkOverlay: get('ui-bookmark-overlay'),
      bookmarkDialog: get('ui-bookmark-dialog'),
      bookmarkDesc: get('ui-bookmark-desc'),
      bookmarkTagsInput: get('ui-bookmark-tags'),
      bookmarkPrivateRadio: get('ui-bookmark-private'),
      bookmarkPublicRadio: get('ui-bookmark-public'),
      bookmarkProgress: get('ui-bookmark-progress'),
      bookmarkProgressText: get('ui-bookmark-progress-text'),
      bookmarkCancel: get('ui-bookmark-cancel-btn'),
      bookmarkConfirm: get('ui-bookmark-confirm-btn'),
      previewOverlay: get('ui-preview-overlay'),
      previewDialog: get('ui-preview-dialog'),
      previewCanvas: get('ui-preview-canvas'),
      previewMode: get('ui-preview-mode'),
      previewTitle: get('ui-preview-title'),
      previewImage: get('ui-preview-image'),
      previewProgress: get('ui-preview-progress'),
      previewCounter: get('ui-preview-counter'),
      previewPrev: get('ui-preview-prev'),
      previewNext: get('ui-preview-next'),
      previewFilmstrip: get('ui-preview-filmstrip'),
      previewFilmstripTrack: get('ui-preview-filmstrip-track'),
      previewTitleMain: get('ui-preview-title-main'),
      previewMeta: get('ui-preview-meta'),
      previewFacts: get('ui-preview-facts'),
      previewStatus: get('ui-preview-status'),
      previewArtwork: get('ui-preview-artwork'),
      previewExternal: get('ui-preview-external'),
      idOverlay: get('ui-id-overlay'),
      idDialog: get('ui-id-dialog'),
      idTextarea: get('ui-id-textarea'),
      idError: get('ui-id-error'),
      idCancel: get('ui-id-cancel-btn'),
      idConfirm: get('ui-id-confirm-btn'),
      confirmOverlay: get('ui-confirm-overlay'),
      confirmDialog: get('ui-confirm-dialog'),
      confirmTitle: get('ui-confirm-title'),
      confirmDescription: get('ui-confirm-description'),
      confirmAssurance: get('ui-confirm-assurance'),
      confirmCancel: get('ui-confirm-cancel-btn'),
      confirmDelete: get('ui-confirm-delete-btn'),
      announcer: get('ui-announcer'),
      tabButtons: uiAll('.status-tabs .tab'),
      viewButtons: uiAll('[data-action="set-view-mode"]'),
      filterChecks: uiAll('[data-filter-group]'),
      tabCounts: {},
    });
    if (ui.pickerHotkeyBtn) ui.pickerHotkeyBtn.addEventListener('blur', uiHandlePickerHotkeyButtonBlur);
    for (const button of ui.tabButtons) {
      ui.tabCounts[button.dataset.value] = button.querySelector('.tab-count');
    }
    if (ui.hoverZoomTimer) clearTimeout(ui.hoverZoomTimer);
    ui.hoverZoomTimer = null;
    ui.hoverZoomCard = null;
    ui.hoverZoomActiveCard = null;
    ui.hoverZoomVisible = false;
    ui.hoverZoomCandidates = [];
    ui.hoverZoomCandidateIndex = 0;
    ui.hoverZoomToken += 1;
    ui.gridKeys = [];
    ui.gridCards = new Map();
    ui.gridGroups = new Map();
    ui.gridMode = 'flat';
    ui.gridEmptySig = '';
    ui.expandAllLabel = ui.expandAllButton ? ui.expandAllButton.querySelector('span') : null;
    ui.taskRefs = null;
    ui.railKeys = [];
    ui.railItemMap = new Map();
    ui.railHeadingCount = null;
    ui.previewThumbMap = new Map();
    ui.previewFilmstripTabStop = null;
    ui.collectBusy = false;
    ui.autoCollectBusy = false;
    ui.batchDeleteCount = null;
    ui.saveBtnLabel = ui.saveBtn.querySelector('span');
    ui.saveManagerBtnLabel = ui.saveManagerBtn.querySelector('span');
    ui.bookmarkSelectedLabel = ui.bookmarkSelectedBtn ? ui.bookmarkSelectedBtn.querySelector('span') : null;
    ui.bookmarkConfirmLabel = ui.bookmarkConfirm ? ui.bookmarkConfirm.querySelector('span') : null;
    Object.assign(state, {
      log: ui.logEntries,
      pickerButton: ui.pickerBtn,
    });
  }

  function uiAnnounce(message) {
    if (!ui.announcer) return;
    ui.announcer.textContent = '';
    setTimeout(() => { ui.announcer.textContent = message; }, 20);
  }

  function uiSyncSettingsTab() {
    if (!ui.settingsDialog) return;
    const isLog = ui.settingsTab === 'log';
    for (const button of ui.settingsTabButtons || []) {
      const selected = (button.dataset.value === 'log') === isLog;
      uiSetAttr(button, 'aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    if (ui.settingsPanelSettings) ui.settingsPanelSettings.hidden = isLog;
    if (ui.settingsPanelLog) ui.settingsPanelLog.hidden = !isLog;
    if (isLog && ui.logEntries) ui.logEntries.scrollTop = 0;
  }

  function uiOpenSettings(tab = 'settings', opener = null) {
    if (!ui.settingsOverlay || !ui.settingsOverlay.hidden) return;
    uiHoverZoomHide();
    ui.settingsOpen = true;
    ui.settingsReturnFocus = opener || ui.shadow.activeElement;
    ui.settingsTab = tab === 'log' ? 'log' : 'settings';
    ui.settingsOverlay.hidden = false;
    ui.settingsOverlay.inert = false;
    uiSetBackgroundInert(true);
    uiSyncControls();
    uiSyncSettingsTab();
    uiRenderLogHistory();
    uiFocus(ui.settingsDialog);
  }

  function uiCloseSettings(restoreFocus = true) {
    if (!ui.settingsOverlay || ui.settingsOverlay.hidden) return;
    uiCancelPickerHotkeyRecording();
    ui.settingsOpen = false;
    ui.settingsOverlay.hidden = true;
    ui.settingsOverlay.inert = true;
    uiSetBackgroundInert(false);
    const target = ui.settingsReturnFocus;
    ui.settingsReturnFocus = null;
    if (restoreFocus) uiFocus(target && target.isConnected ? target : ui.settingsBtn);
  }

  function uiOpenIdDialog(opener = null) {
    if (!ui.idOverlay || !ui.idOverlay.hidden) return;
    uiHoverZoomHide();
    ui.idReturnFocus = opener || ui.shadow.activeElement;
    ui.idOverlay.hidden = false;
    ui.idOverlay.inert = false;
    uiSetBackgroundInert(true);
    if (ui.idTextarea) ui.idTextarea.value = '';
    if (ui.idError) {
      uiSetText(ui.idError, '');
      ui.idError.hidden = true;
    }
    uiFocus(ui.idTextarea);
  }

  function uiCloseIdDialog(restoreFocus = true) {
    if (!ui.idOverlay || ui.idOverlay.hidden) return;
    ui.idOverlay.hidden = true;
    ui.idOverlay.inert = true;
    uiSetBackgroundInert(false);
    const target = ui.idReturnFocus;
    ui.idReturnFocus = null;
    if (restoreFocus) uiFocus(target && target.isConnected ? target : ui.idAddBtn);
  }

  function uiConfirmIdDialog() {
    if (!ui.idTextarea) return;
    const parsed = parseArtworkIdInput(ui.idTextarea.value);
    if (!parsed.ids.length) {
      if (ui.idError) {
        uiSetText(ui.idError, u('idDialogNoValid'));
        ui.idError.hidden = false;
      }
      uiFocus(ui.idTextarea);
      return;
    }
    uiCloseIdDialog(true);
    uiAddArtworkIds(parsed.ids, parsed);
  }

  function uiInferLogLevel(message) {
    const text = String(message || '');
    if (/\b(error|failed|failure|unable|exception|onerror)\b/i.test(text)) return 'error';
    if (/\b(success|succeeded|downloaded|completed|complete|onload)\b/i.test(text)) return 'success';
    if (/\b(warning|timeout|timed out|skipped|paused)\b/i.test(text)) return 'warning';
    return 'info';
  }

  function uiBuildLogEntry(entry) {
    const line = document.createElement('div');
    line.className = 'log-entry';
    line.dataset.level = entry.level || 'info';
    const dot = document.createElement('span');
    dot.className = 'log-dot';
    dot.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span');
    text.textContent = entry.message;
    line.append(dot, text);
    return line;
  }

  function uiUpdateLogCount() {
    if (!ui.logTabCount) return;
    const count = ui.logHistory.length;
    ui.logTabCount.textContent = String(count);
    ui.logTabCount.hidden = count === 0;
  }

  function uiRenderLogHistory() {
    if (!state.log) return;
    state.log.replaceChildren();
    if (!ui.logHistory.length) {
      const empty = document.createElement('div');
      empty.className = 'log-empty';
      empty.textContent = u('noLogs');
      state.log.append(empty);
    } else {
      for (const entry of ui.logHistory) state.log.append(uiBuildLogEntry(entry));
    }
    uiUpdateLogCount();
  }

  function uiSyncFilterControls() {
    if (!ui.filterKeywordMode) return;
    const filters = state.reviewAdvancedFilters;
    ui.filterKeywordMode.value = filters.keywordMode;
    ui.filterKeyword.value = filters.keywords;
    for (const input of ui.filterChecks) {
      const group = input.dataset.filterGroup;
      const value = group === 'contentRatings' ? Number(input.dataset.value) : input.dataset.value;
      input.checked = filters[group].includes(value);
    }
    for (const key of ['minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'minBookmarks', 'maxBookmarks', 'startDate', 'endDate']) {
      const input = ui.shadow.querySelector(`[data-filter="${key}"]`);
      if (input) input.value = filters[key] ?? '';
    }
    const aiSelect = ui.shadow.querySelector('[data-filter="aiFilter"]');
    if (aiSelect) aiSelect.value = REVIEW_AI_FILTER_VALUES.includes(filters.aiFilter) ? filters.aiFilter : 'all';
    uiUpdateDimensionWarning();
  }

  function uiUpdateTemplatePreviews() {
    if (ui.templatePreviewSingle) ui.templatePreviewSingle.textContent = templatePreviewName('single');
    if (ui.templatePreviewMulti) ui.templatePreviewMulti.textContent = templatePreviewName('multi');
    if (ui.ugoiraPreview) ui.ugoiraPreview.textContent = ugoiraPreviewName();
  }

  function uiSyncControls() {
    if (!ui.panel) return;
    if (ui.themeSelect) ui.themeSelect.value = THEME_VALUES.includes(state.theme) ? state.theme : DEFAULT_THEME;
    if (ui.languageSelect) ui.languageSelect.value = LANGUAGE_VALUES.includes(state.languageSetting) ? state.languageSetting : DEFAULT_LANGUAGE;
    if (ui.hotkeyToggle) ui.hotkeyToggle.checked = state.hotkeyEnabled !== false;
    uiSyncPickerHotkeyControl();
    if (ui.hoverZoomEnabledToggle) ui.hoverZoomEnabledToggle.checked = state.hoverZoomEnabled !== false;
    if (ui.thumbActionsToggle) ui.thumbActionsToggle.checked = state.thumbActionsEnabled !== false;
    ui.autoBookmarkCheck.checked = state.autoBookmark;
    ui.privateBookmarkCheck.checked = state.bookmarkPrivate;
    ui.autoDownloadOnLikeCheck.checked = state.autoDownloadOnLike;
    if (ui.skipDownloadedCheck) ui.skipDownloadedCheck.checked = state.skipDownloaded;
    if (ui.autoResumeDownloadsCheck) ui.autoResumeDownloadsCheck.checked = state.autoResumeDownloads;
    if (ui.autoCollectLimitSelect) ui.autoCollectLimitSelect.value = String(state.autoCollectLimit);
    if (ui.ugoiraModeSelect) ui.ugoiraModeSelect.value = state.ugoiraMode;
    if (ui.ugoiraGifMaxSizeSelect) ui.ugoiraGifMaxSizeSelect.value = String(state.ugoiraGifMaxSize);
    if (ui.downloadSizeSelect) ui.downloadSizeSelect.value = state.downloadSize;
    ui.concurrencySelect.value = String(state.maxConcurrent);
    if (ui.concurrencyHelp) ui.concurrencyHelp.textContent = uiConcurrencyHelpText();
    uiSyncHistoryInfo();
    ui.templateSingleInput.value = state.filenameTemplateSingle;
    ui.templateMultiInput.value = state.filenameTemplateMulti;
    if (ui.templateSubfoldersToggle) ui.templateSubfoldersToggle.checked = state.templateSubfolders;
    uiUpdateTemplatePreviews();
    ui.sortSelect.value = state.reviewSort;
    for (const button of ui.tabButtons) uiSetAttr(button, 'aria-selected', String(button.dataset.value === state.reviewFilter));
    uiSyncViewControls();
    uiSyncFilterControls();
  }

  function uiApplyStyles(shadow) {
    try {
      if ('adoptedStyleSheets' in shadow && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(UI_CSS);
        shadow.adoptedStyleSheets = [sheet];
        return;
      }
    } catch { /* fall back to a scoped style element */ }
    const style = document.createElement('style');
    style.textContent = UI_CSS;
    shadow.appendChild(style);
  }

  function mountPanel() {
    if (!document.body) return;
    if (ui.host && ui.host.isConnected && ui.panel && ui.shadow === ui.host.shadowRoot) return;
    const existing = document.getElementById('pud-root');
    if (existing) existing.remove();
    if (ui.previewObjectUrl) {
      const oldUrl = ui.previewObjectUrl;
      ui.previewObjectUrl = null;
      ui.previewBlobRef = null;
      setTimeout(() => URL.revokeObjectURL(oldUrl), 30000);
    }
    for (const timer of Object.values(ui.inputTimers)) clearTimeout(timer);
    ui.inputTimers = {};
    uiHoverZoomHide();
    uiResetPickerHotkeyRecording();
    ui.previewItemId = null;
    ui.tempPreviewItems = [];
    ui.tempPreviewRequest += 1;
    ui.previewPopulatedKey = null;
    ui.previewDisplayedSource = '';
    ui.previewDisplayedMode = '';
    ui.previewBlobRef = null;
    ui.previewFilmstripSignature = '';
    ui.previewFilmstripActive = null;
    ui.previewFilmstripTabStop = null;
    ui.previewThumbMap = new Map();
    ui.previewReturnFocus = null;
    ui.managerReturnFocus = null;
    ui.settingsReturnFocus = null;
    ui.settingsOpen = false;
    ui.settingsTab = 'settings';
    ui.idReturnFocus = null;
    ui.confirmItems = [];
    ui.confirmKind = null;
    ui.confirmReturnFocus = null;
    uiClearPreviewPreload();
    uiResetPreviewZoom();
    ui.previewImageLoadToken = 0;
    ui.previewLoadToken += 1;
    ui.panelDrag = null;
    ui.panelSnap = null;
    ui.panelDragClickSuppressUntil = 0;
    ui.panel = null;
    const host = document.createElement('div');
    host.id = 'pud-root';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;display:block;';
    if (state.theme === 'light' || state.theme === 'dark') host.setAttribute('data-pud-theme', state.theme);
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = uiBuildMarkup();
    uiApplyStyles(shadow);
    ui.host = host;
    ui.shadow = shadow;
    uiBindRefs();
    uiBindPanelDrag();
    uiApplyPanelCorner();
    uiResetPanelInlineStyles();

    uiBindLayerListeners();
    if (ui.gridViewport) ui.gridViewport.addEventListener('scroll', uiHoverZoomHandleScroll, { passive: true });
    if (!ui.hoverZoomGlobalBound) {
      ui.hoverZoomGlobalBound = true;
      window.addEventListener('pointerdown', uiHoverZoomHandlePointerDown, true);
      window.addEventListener('scroll', uiHoverZoomHandleScroll, true);
      window.addEventListener('resize', uiHoverZoomHandleResize, { passive: true });
    }
    uiBindPreviewCanvas();
    if (!ui.previewResizeBound) {
      ui.previewResizeBound = true;
      window.addEventListener('resize', () => {
        if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewFilmstripTrack) return;
        uiResetPreviewZoom();
        const active = ui.previewFilmstripTrack.querySelector('[aria-current="true"]');
        if (active) uiScrollPreviewThumb(active);
      });
    }

    ui.panel.hidden = ui.panelHidden;
    ui.launcher.hidden = !ui.panelHidden;
    ui.managerOverlay.hidden = true;
    ui.previewOverlay.hidden = true;
    ui.confirmOverlay.hidden = true;
    ui.idOverlay.hidden = true;
    ui.idOverlay.inert = true;
    if (ui.idTextarea) ui.idTextarea.value = '';
    if (ui.idError) ui.idError.hidden = true;
    ui.settingsOverlay.hidden = true;
    ui.settingsOverlay.inert = true;
    uiSetPreviewLoading(false);
    uiSyncControls();
    uiSyncSettingsTab();
    uiRenderLogHistory();
    uiRefreshFromState();
    applyTheme();

    if (!ui.bootLogged) {
      ui.bootLogged = true;
      const safari = isSafariBrowser();
      log(t('logBootBrowser', { mode: t(safari ? 'bootModeSafari' : 'bootModeGm') }), 'info');
      log(t('started'), 'info');
      if (safari) log(t('safari'), 'warning');
      log(t('logBootInfo'), 'info');
      log(t('ready'), 'info');
    }
  }
  function uiSelectedSaveEntries() {
    return state.reviewItems.filter((entry) => (
      entry && entry.selected && (entry.status === 'pending' || entry.status === 'saved')
    ));
  }

  function isItemBookmarked(item) {
    if (!item) return false;
    return Boolean(item.alreadyBookmarked) || state.bookmarked.has(String(item.id));
  }

  function uiSelectedBookmarkEntries() {
    return uiSelectedSaveEntries().filter((item) => !isItemBookmarked(item));
  }

  function uiSaveSelectedItems() {
    const selected = uiSelectedSaveEntries();
    if (!selected.length) return manualSavePending();
    if (!state.skipDownloaded) return manualSavePending(selected);
    const isSkipped = (item) => item.downloadedBefore && !state.sessionSavedIds.has(String(item.id));
    const skippedItems = selected.filter(isSkipped);
    if (!skippedItems.length) return manualSavePending(selected);
    const keep = selected.filter((item) => !isSkipped(item));
    log(t('logSkipDownloaded', { n: skippedItems.length }), 'info');
    if (!keep.length) {
      state.done = 0;
      state.failed = 0;
      state.skipped = skippedItems.length;
      log(t('logSaveNothingToStart'), 'info');
      uiRefreshFromState();
      return;
    }
    return manualSavePending(keep, { skippedBefore: skippedItems.length });
  }

  function uiSelectedTotal() {
    return uiSelectedSaveEntries().length;
  }

  function uiConcurrencyHelpText() {
    return isSafariBrowser()
      ? u('safariConcurrencyHelp', { actual: Math.min(2, state.maxConcurrent) })
      : u('concurrencyHelp');
  }

  function uiRenderLauncher() {
    if (!ui.launcher) return;
    const parts = [];
    if (state.pickerActive) parts.push(u('pickerActiveShort'));
    if (autoCollect.active) parts.push(u('autoCollectActiveShort', { n: autoCollect.found.size }));
    if (state.paused) parts.push(u('pausedShort'));
    else if (state.active > 0) parts.push(u('activeShort', { n: state.active }));
    else if (state.queue.length > 0) parts.push(u('waitingShort', { n: state.queue.length }));
    if (state.failed > 0) parts.push(u('failedShort', { n: state.failed }));
    const meta = parts.join(' · ');
    ui.launcherMeta.textContent = meta;
    ui.launcherMeta.dataset.tone = state.failed > 0
      ? 'danger'
      : (state.pickerActive || autoCollect.active || state.active > 0 || state.queue.length > 0) ? 'accent' : '';
    ui.launcher.setAttribute('aria-label', meta ? u('launcherAria', { meta }) : u('openDownloader'));
  }

  function uiSyncAutoCollectAvailability() {
    const hidden = isWorkDetailPage();
    if (ui.autoCollectGroup && ui.autoCollectGroup.hidden !== hidden) ui.autoCollectGroup.hidden = hidden;
    if (ui.autoCollectBtn && ui.autoCollectBtn.hidden !== hidden) ui.autoCollectBtn.hidden = hidden;
  }

  function uiSyncDirectButton() {
    if (!ui.directBtn) return;
    const novelId = novelIdFromUrl(location.href);
    const ready = Boolean(novelId || artworkIdFromUrl(location.href));
    uiSetDisabled(ui.directBtn, !ready);
    const tip = ready ? u(novelId ? 'directDownloadTitleReadyNovel' : 'directDownloadTitleReady') : u('directDownloadTitleDisabled');
    if (ui.directBtn.title !== tip) ui.directBtn.title = tip;
    uiSetAttr(ui.directBtn, 'aria-label', ready ? u('directDownloadCurrent') : tip);
    uiSyncAutoCollectAvailability();
  }

  function uiSyncAutoCollectUI() {
    if (!ui.autoCollectBtn) return;
    uiSyncAutoCollectAvailability();
    const active = autoCollect.active;
    const label = active ? u('autoCollectStop') : u('autoCollect');
    if (ui.autoCollectLabel) uiSetText(ui.autoCollectLabel, label);
    if (ui.autoCollectBusy !== active) {
      ui.autoCollectBusy = active;
      if (ui.autoCollectIcon) ui.autoCollectIcon.innerHTML = active ? uiIcon('stop') : uiIcon('chevronsDown');
    }
    uiSetAttr(ui.autoCollectBtn, 'aria-pressed', String(active));
    if (ui.autoCollectStatus) {
      if (ui.autoCollectStatus.hidden === active) ui.autoCollectStatus.hidden = !active;
      if (active && ui.autoCollectStatusText) uiSetText(ui.autoCollectStatusText, u('autoCollectStatus', { n: autoCollect.found.size }));
    }
  }

  function uiRenderMainActions() {
    if (!ui.panel) return;
    const selected = uiSelectedTotal();
    const saveLabel = u('saveSelected', { n: selected });
    const saveLabelEl = ui.saveBtnLabel || (ui.saveBtnLabel = ui.saveBtn.querySelector('span'));
    if (saveLabelEl) uiSetText(saveLabelEl, saveLabel);
    uiSetDisabled(ui.saveBtn, selected === 0);
    const saveTip = selected ? u('saveTipReady') : u('saveTipEmpty');
    if (ui.saveBtn.title !== saveTip) ui.saveBtn.title = saveTip;
    uiSetAttr(ui.saveBtn, 'aria-label', saveLabel);

    const busy = ui.collectInFlight > 0;
    uiSetAttr(ui.collectBtn, 'aria-busy', String(busy));
    if (ui.collectBusy !== busy) {
      ui.collectBusy = busy;
      ui.collectIcon.innerHTML = busy ? uiIcon('loader', 'is-spinning') : uiIcon('plus');
    }
    if (ui.readingNote.hidden !== !busy) ui.readingNote.hidden = !busy;

    uiSetAttr(ui.pickerBtn, 'aria-pressed', String(state.pickerActive));
    const pickerTitle = state.pickerActive ? u('pickerTitleOn') : u('pickerTitleOff');
    if (ui.pickerBtn.title !== pickerTitle) ui.pickerBtn.title = pickerTitle;
    ui.pickerBtn.classList.toggle('is-pressed', state.pickerActive);
    uiSyncDirectButton();
    if (ui.modeBar.hidden !== !state.pickerActive) ui.modeBar.hidden = !state.pickerActive;
    if (ui.panel.hidden !== ui.panelHidden) ui.panel.hidden = ui.panelHidden;
    if (ui.launcher.hidden !== !ui.panelHidden) ui.launcher.hidden = !ui.panelHidden;
    uiSyncAutoCollectUI();
    uiRenderLauncher();
  }

  function uiItemStatus(item) {
    if (item.status === 'saved') {
      return { text: u('statusSaved'), cls: 'is-saved', icon: 'circleCheck' };
    }
    if (item.status === 'downloading') {
      if (item.progressLabel) {
        return { text: item.progressLabel, cls: 'is-active', icon: 'loader', spin: true };
      }
      if (item.progressTotal > 0) {
        const p = Math.min(100, Math.round((item.progressLoaded || 0) / item.progressTotal * 100));
        return { text: u('statusDownloading', { p }), cls: 'is-active', icon: 'loader', spin: true };
      }
      if (item.progressLoaded > 0) {
        return { text: u('statusDownloadingUnknown', { kb: (item.progressLoaded / 1024).toFixed(0) }), cls: 'is-active', icon: 'loader', spin: true };
      }
      return { text: u('statusDownloadingWaiting'), cls: 'is-active', icon: 'loader', spin: true };
    }
    if (item.status === 'queued') return { text: u('statusQueued'), cls: 'is-active', icon: 'clock' };
    if (item.lastError) return { text: u('statusError'), cls: 'is-error', icon: 'circleAlert' };
    return { text: u('statusPending'), cls: '', icon: 'circle' };
  }

  function uiRenderTask() {
    if (!ui.taskZone) return;
    const queue = state.queue.length;
    const active = state.active;
    const failed = state.failed;
    const finished = state.done + state.failed + state.skipped;
    const total = queue + active + state.done + state.failed + state.skipped;
    const pct = total ? Math.round((finished / total) * 100) : 0;
    let phase = 'idle';
    if (state.paused) phase = 'paused';
    else if (active > 0) phase = 'active';
    else if (queue > 0) phase = 'waiting';
    const phaseLabel = u(phase === 'idle' ? 'phaseIdle' : phase === 'waiting' ? 'phaseWaiting' : phase === 'active' ? 'phaseActive' : 'phasePaused');
    const pauseLabel = state.paused ? u('resume') : u('pause');
    const pauseAria = state.paused ? u('resumeAria') : u('pauseAria');
    const valueText = u('progressValueText', { finished, total });
    let refs = ui.taskRefs;
    if (!refs || !refs.pauseButton || !refs.pauseButton.isConnected) {
      ui.taskZone.innerHTML = `
        <div class="task-head">
          <div class="task-title"><span class="section-label">${uiEsc(u('taskQueue'))}</span><span class="state-pill"></span></div>
          <button class="btn btn--secondary btn--sm retry-failed-button" type="button" data-action="retry-failed" aria-label="" title="" hidden>${uiIcon('rotateCcw')}<span data-retry-failed-label></span></button>
          <button class="btn btn--ghost btn--sm pause-button" type="button" data-action="toggle-pause" aria-label="${uiEsc(pauseAria)}">${uiIcon(state.paused ? 'play' : 'pause')}<span data-pause-label>${uiEsc(pauseLabel)}</span></button>
        </div>
        <div class="progress-head"><span>${uiEsc(u('taskProgress'))}</span><strong data-task-pct>0%</strong></div>
        <div class="progress-track" role="progressbar" aria-label="${uiEsc(u('progressAria'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="">
          <div class="progress-fill"></div>
        </div>
        <p class="task-note" hidden></p>
        <div class="task-metrics">
          <div class="metric-group">
            <span class="metric-key">${uiEsc(u('currentQueue'))}</span>
            <div class="metric-values"><span class="metric"><strong data-task-queue>0</strong>${uiEsc(u('waiting'))}</span><span class="metric"><strong data-task-active>0</strong>${uiEsc(u('fetching'))}</span></div>
          </div>
          <div class="metric-group">
            <span class="metric-key">${uiEsc(u('sessionResults'))}</span>
            <div class="metric-values">
              <span class="metric metric--success"><strong data-task-done>0</strong>${uiEsc(u('saveTriggered'))}</span>
              <span class="metric" data-task-failed-metric><strong data-task-failed>0</strong>${uiEsc(u('failed'))}</span>
              <span class="metric"><strong data-task-skipped>0</strong>${uiEsc(u('skipped'))}</span>
            </div>
          </div>
        </div>
        <p class="task-disclaimer">${uiIcon('info')}<span>${uiEsc(u('saveDisclaimer'))}</span></p>
      `;
      const q = (selector) => ui.taskZone.querySelector(selector);
      refs = {
        phase: q('.state-pill'),
        pauseButton: q('[data-action="toggle-pause"]'),
        pauseLabel: q('[data-pause-label]'),
        retryFailed: q('[data-action="retry-failed"]'),
        retryFailedLabel: q('[data-retry-failed-label]'),
        pct: q('[data-task-pct]'),
        track: q('.progress-track'),
        fill: q('.progress-fill'),
        note: q('.task-note'),
        queue: q('[data-task-queue]'),
        active: q('[data-task-active]'),
        done: q('[data-task-done]'),
        failedMetric: q('[data-task-failed-metric]'),
        failed: q('[data-task-failed]'),
        skipped: q('[data-task-skipped]'),
        pauseState: state.paused ? 'paused' : 'running',
      };
      ui.taskRefs = refs;
    }
    uiSetText(refs.phase, phaseLabel);
    refs.phase.classList.toggle('state-pill--paused', phase === 'paused');
    refs.phase.classList.toggle('state-pill--active', phase === 'active');
    const pauseState = state.paused ? 'paused' : 'running';
    if (refs.pauseState !== pauseState) {
      refs.pauseState = pauseState;
      const icon = refs.pauseButton.querySelector('.icon');
      if (icon) icon.replaceWith(uiCreateElement(uiIcon(state.paused ? 'play' : 'pause')));
      uiSetText(refs.pauseLabel, pauseLabel);
      uiSetAttr(refs.pauseButton, 'aria-label', pauseAria);
    }
    uiSetText(refs.pct, pct + '%');
    const fillWidth = pct + '%';
    if (refs.fill.style.width !== fillWidth) refs.fill.style.width = fillWidth;
    uiSetAttr(refs.track, 'aria-valuenow', String(pct));
    uiSetAttr(refs.track, 'aria-valuetext', valueText);
    if (refs.note.hidden !== !state.paused) refs.note.hidden = !state.paused;
    if (state.paused) uiSetText(refs.note, u('pausedNote'));
    uiSetText(refs.queue, String(queue));
    uiSetText(refs.active, String(active));
    uiSetText(refs.done, String(state.done));
    uiSetText(refs.failed, String(failed));
    uiSetText(refs.skipped, String(state.skipped));
    refs.failedMetric.classList.toggle('metric--danger', Boolean(failed));
    const failedCount = state.reviewItems.filter(isFailedItem).length;
    if (refs.retryFailed) {
      const showRetry = failedCount > 0;
      if (refs.retryFailed.hidden !== !showRetry) refs.retryFailed.hidden = !showRetry;
      uiSetText(refs.retryFailedLabel, u('retryFailed', { n: failedCount }));
      const retryAria = u('retryFailedAria', { n: failedCount });
      uiSetAttr(refs.retryFailed, 'aria-label', retryAria);
      uiSetAttr(refs.retryFailed, 'title', retryAria);
    }
  }

  function uiRailStateClass(item) {
    if (item.status === 'saved') return 'is-saved';
    if (item.status === 'queued' || item.status === 'downloading') return 'is-active';
    if (item.lastError) return 'is-error';
    return '';
  }

  function uiRailItemHtml(item) {
    const status = uiItemStatus(item);
    const stateClass = uiRailStateClass(item);
    const label = `${item.title} — ${status.text} — ${u('openManager')}`;
    return `<button class="rail-item" type="button" data-action="open-manager" data-target-id="${uiEsc(uiItemKey(item))}" aria-label="${uiEsc(label)}" title="${uiEsc(item.filename)}"><img src="${uiEsc(item.previewUrl || item.url)}" alt="" loading="lazy" decoding="async"><span class="rail-state ${stateClass}" aria-hidden="true"></span></button>`;
  }

  function uiUpdateRailItem(button, item) {
    const status = uiItemStatus(item);
    const stateClass = uiRailStateClass(item);
    const label = `${item.title} — ${status.text} — ${u('openManager')}`;
    const title = item.filename || '';
    const src = item.previewUrl || item.url || '';
    const sig = [stateClass, label, title, src].join('\u0001');
    if (button.__pudSig === sig) return;
    button.__pudSig = sig;
    uiSetAttr(button, 'aria-label', label);
    uiSetAttr(button, 'title', title);
    const stateEl = button.querySelector('.rail-state');
    if (stateEl) {
      const nextClass = `rail-state ${stateClass}`;
      if (stateEl.getAttribute('class') !== nextClass) stateEl.setAttribute('class', nextClass);
    }
    const img = button.querySelector('img');
    if (img && img.getAttribute('src') !== src) img.setAttribute('src', src);
  }

  function uiRenderRail() {
    if (!ui.reviewSection) return;
    const section = ui.reviewSection;
    let heading = section.querySelector('.section-heading');
    if (!heading) {
      section.innerHTML = `
        <div class="section-heading">
          <span class="section-label">${uiEsc(u('reviewList'))}</span><span class="count">0</span>
          <span class="heading-spacer"></span>
          <button class="btn btn--text" type="button" data-action="open-manager">${uiEsc(u('openManager'))}${uiIcon('chevronRight')}</button>
        </div>
      `;
      heading = section.querySelector('.section-heading');
      ui.railHeadingCount = null;
    }
    const countText = String(state.reviewItems.length);
    if (ui.railHeadingCount !== countText) {
      ui.railHeadingCount = countText;
      uiSetText(heading.querySelector('.count'), countText);
    }
    const recent = state.reviewItems.slice(-14);
    let rail = section.querySelector('.thumb-rail');
    let empty = section.querySelector('.rail-empty');
    if (!recent.length) {
      if (rail) {
        rail.remove();
        ui.railKeys = [];
        ui.railItemMap = new Map();
      }
      if (!empty) {
        empty = uiCreateElement(`<div class="rail-empty">${uiIcon('image')}<span>${uiEsc(u('railEmpty'))}</span></div>`);
        section.append(empty);
      }
      return;
    }
    if (empty) empty.remove();
    const keys = recent.map((item) => uiItemKey(item));
    let sameMembers = keys.length === ui.railKeys.length && keys.every((key, index) => key === ui.railKeys[index]);
    if (!rail) {
      rail = uiCreateElement('<div class="thumb-rail"></div>');
      section.append(rail);
      ui.railKeys = [];
      ui.railItemMap = new Map();
      sameMembers = false;
    }
    if (!sameMembers) {
      const previousScrollLeft = rail.scrollLeft;
      const nextSet = new Set(keys);
      for (const [key, button] of Array.from(ui.railItemMap)) {
        if (nextSet.has(key)) continue;
        button.remove();
        ui.railItemMap.delete(key);
      }
      let cursor = rail.firstElementChild;
      for (const item of recent) {
        const key = uiItemKey(item);
        let button = ui.railItemMap.get(key);
        if (!button) {
          button = uiCreateElement(uiRailItemHtml(item));
          button.__pudSig = '';
          ui.railItemMap.set(key, button);
          if (cursor) rail.insertBefore(button, cursor); else rail.append(button);
        } else if (button !== cursor) {
          rail.insertBefore(button, cursor);
        } else {
          cursor = cursor.nextElementSibling;
        }
      }
      ui.railKeys = keys;
      rail.scrollLeft = previousScrollLeft;
    }
    for (const item of recent) {
      const button = ui.railItemMap.get(uiItemKey(item));
      if (button) uiUpdateRailItem(button, item);
    }
  }

  function uiListSeparator() {
    return state.language === 'en' ? ', ' : '、';
  }

  function uiActiveFilterInfo() {
    const filters = state.reviewAdvancedFilters;
    const names = [];
    if (String(filters.keywords || '').trim()) names.push(u('filterGroupKeyword'));
    if (!sameList(filters.scopes, ['title', 'artist', 'id', 'tags', 'filename'])) names.push(u('filterGroupScope'));
    if (!sameList(filters.types, REVIEW_TYPE_VALUES)) names.push(u('filterGroupType'));
    if (!sameList(filters.contentRatings, [0, 1, 2])) names.push(u('filterGroupRating'));
    if (!sameList(filters.orientations, ['landscape', 'portrait', 'square'])) names.push(u('filterGroupOrientation'));
    if (['minWidth', 'maxWidth', 'minHeight', 'maxHeight'].some((key) => filters[key] !== '' && filters[key] != null)) names.push(u('filterGroupSize'));
    if (['minBookmarks', 'maxBookmarks'].some((key) => filters[key] !== '' && filters[key] != null)) names.push(u('filterGroupBookmarks'));
    if (filters.aiFilter && filters.aiFilter !== 'all') names.push(u('filterGroupAi'));
    if (['startDate', 'endDate'].some((key) => filters[key] !== '' && filters[key] != null)) names.push(u('filterGroupDate'));
    return { count: names.length, names };
  }

  function uiDimensionWarningText() {
    const filters = state.reviewAdvancedFilters;
    if (filters.minWidth !== '' && filters.maxWidth !== '' && Number(filters.minWidth) > Number(filters.maxWidth)) return u('dimensionWarningWidth');
    if (filters.minHeight !== '' && filters.maxHeight !== '' && Number(filters.minHeight) > Number(filters.maxHeight)) return u('dimensionWarningHeight');
    return '';
  }

  function uiUpdateDimensionWarning() {
    if (!ui.dimensionWarning) return;
    const warning = uiDimensionWarningText();
    ui.dimensionWarning.hidden = !warning;
    ui.dimensionWarningText.textContent = warning;
  }

  function uiUpdateFilterMeta() {
    if (!ui.filterToggle) return;
    const active = uiActiveFilterInfo();
    ui.filterCount.hidden = active.count === 0;
    ui.filterCount.textContent = active.count;
    ui.filterSummary.hidden = active.count === 0;
    ui.filterSummaryText.textContent = active.count
      ? u('filtersEnabledSummary', { count: active.count, names: active.names.join(uiListSeparator()) })
      : '';
    ui.filterToggle.setAttribute('aria-expanded', String(ui.advancedOpen));
    ui.filterToggleLabel.textContent = u(ui.advancedOpen ? 'hideFilters' : 'advancedFilters');
    ui.filterInspector.hidden = !ui.advancedOpen;
    ui.managerContent.classList.toggle('filters-open', ui.advancedOpen);
    uiUpdateDimensionWarning();
  }
  function uiEmptyActions() {
    const actions = [];
    if (uiActiveFilterInfo().count) {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="reset-advanced">${uiIcon('rotateCcw')}${uiEsc(u('emptyResetFilters'))}</button>`);
    }
    if (state.reviewFilter !== 'all') {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="set-status-filter" data-value="all">${uiIcon('images')}${uiEsc(u('emptyViewAll'))}</button>`);
    }
    if (!state.reviewItems.length) {
      actions.push(`<button class="btn btn--secondary btn--sm" type="button" data-action="close-manager">${uiIcon('x')}${uiEsc(u('emptyClose'))}</button>`);
    }
    return actions.join('');
  }

  function uiItemFacts(item) {
    if (item && item.type === 'novel') {
      const count = novelWordCount(item);
      return count > 0 ? `${u('typeNovel')} · ${u('novelWords', { n: count })}` : u('typeNovel');
    }
    const dims = item.width > 0 && item.height > 0
      ? `${item.width} × ${item.height} px`
      : u('dimsPending');
    const size = Number(item.originalSize) > 0 ? formatFileSize(item.originalSize) : u('sizePending');
    return `${dims} · ${size}`;
  }

  function uiCardSignature(item) {
    return [
      item.selected ? 1 : 0, item.status || '', item.progressLoaded || 0, item.progressTotal || 0,
      item.progressLabel || '',
      item.lastError || '', item.filename || '', item.width || 0, item.height || 0,
      item.originalSize || 0, item.bookmarkError || '', item.title || '', item.artist || '',
      item.id || '', item.page || 0, item.pageCount || 0, item.contentRating ?? '',
      item.previewUrl || item.url || '', item.downloadedBefore ? 1 : 0, state.language,
      item.type || '', item.characterCount ?? '', item.wordCount ?? '',
    ].join('\u0001');
  }

  function uiManagerCardHtml(item) {
    const locked = isLocked(item);
    const status = uiItemStatus(item);
    const selected = Boolean(item.selected);
    const facts = uiItemFacts(item);
    let rating = '';
    if (item.contentRating === 1) rating = '<span class="rating-badge">R-18</span>';
    if (item.contentRating === 2) rating = '<span class="rating-badge is-r18g">R-18G</span>';

    const percent = item.progressTotal > 0
      ? Math.min(100, (item.progressLoaded || 0) / item.progressTotal * 100)
      : 0;
    const progress = (item.status === 'queued' || item.status === 'downloading')
      ? `<div class="media-progress" role="progressbar" aria-label="${uiEsc(u('taskProgress'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percent)}" aria-valuetext="${uiEsc(item.status === 'downloading' && item.progressTotal > 0 ? `${Math.round(percent)}%` : u('mediaWaiting'))}"><span data-progress-fill="${uiEsc(item.uiKey)}"></span></div>`
      : '';
    const bookmarkWarning = item.bookmarkError
      ? `<span class="bookmark-warning" title="${uiEsc(item.bookmarkError)}" aria-label="${uiEsc(u('bookmarkFailed'))}">${uiIcon('bookmark')}</span>`
      : '';
    const historyBadge = item.downloadedBefore
      ? `<span class="history-badge" title="${uiEsc(u('downloadedBefore'))}" aria-label="${uiEsc(u('downloadedBefore'))}">${uiEsc(u('downloadedBefore'))}</span>`
      : '';
    const selectTitle = locked ? u('keepLocked') : u('keepTitle');
    const removeTitle = locked ? u('removeLockedTitle') : u('removeTitle');
    const failed = isFailedItem(item);
    const filename = item.filename || item.id;

    return `
      <article class="art-card${selected ? ' is-selected' : ''}" data-card-id="${uiEsc(item.uiKey)}">
        <div class="media-stage">
          <button class="media-button" type="button" data-action="open-preview" data-id="${uiEsc(item.uiKey)}" aria-label="${uiEsc(u('previewAria', { title: item.title, page: item.page, total: item.pageCount }))}">
            <img src="${uiEsc(item.previewUrl || item.url)}" alt="" loading="lazy" decoding="async">
          </button>
          <label class="card-select${locked ? ' is-disabled' : ''}" title="${uiEsc(selectTitle)}">
            <input class="input-check" type="checkbox" data-card-select="${uiEsc(item.uiKey)}" aria-label="${uiEsc(u('keepAria', { title: item.title }))}"${selected ? ' checked' : ''}${locked ? ' disabled' : ''}>
          </label>
          ${rating}
          ${progress}
        </div>
        <div class="card-caption">
          <h3 class="card-title" title="${uiEsc(item.title)}">${uiEsc(item.title)}</h3>
          <div class="card-meta"><span class="card-author" title="${uiEsc(item.artist)}">${uiEsc(item.artist || u('unknownArtist'))}</span><span class="card-id">#${uiEsc(itemDisplayId(item))} · ${item.page}/${item.pageCount}</span></div>
          <div class="card-statusline">
            <span class="card-status ${status.cls}" title="${uiEsc(item.lastError || status.text)}" aria-label="${uiEsc(status.text)}">${uiIcon(status.icon, status.spin ? 'is-spinning' : '')}</span>
            ${historyBadge}
            <span class="card-facts" title="${uiEsc(facts)}">${uiEsc(facts)}</span>
          </div>
          ${bookmarkWarning}
          <div class="card-file-row">
            <span class="card-filename" title="${uiEsc(filename)}">${uiEsc(filename)}</span>
            <button class="icon-button icon-button--card card-retry" type="button" data-action="retry-one" data-id="${uiEsc(item.uiKey)}" aria-label="${uiEsc(u('retryOneAria', { title: item.title }))}" title="${uiEsc(u('retryOneTitle'))}"${failed && !locked ? '' : ' hidden'}>${uiIcon('rotateCcw')}</button>
            <button class="icon-button icon-button--card card-cancel" type="button" data-action="cancel-one" data-id="${uiEsc(item.uiKey)}" aria-label="${uiEsc(u('cancelTaskAria', { title: item.title }))}" title="${uiEsc(u('cancelTaskTitle'))}"${locked ? '' : ' hidden'}>${uiIcon('x')}</button>
            <button class="icon-button icon-button--card" type="button" data-action="delete-one" data-id="${uiEsc(item.uiKey)}" aria-label="${uiEsc(u('removeAria', { title: item.title }))}" title="${uiEsc(removeTitle)}"${locked ? ' disabled hidden' : ''}>${uiIcon('trash')}</button>
          </div>
        </div>
      </article>
    `;
  }

  function uiCreateManagerCard(item) {
    const card = uiCreateElement(uiManagerCardHtml(item));
    card.__pudSig = uiCardSignature(item);
    return card;
  }

  function uiBindCardProgress(card, item) {
    if (!isLocked(item)) {
      item.progressFillElement = null;
      item.progressStatusElement = null;
      return;
    }
    const refs = uiCardRefs(card);
    const fill = refs.progressFill;
    item.progressFillElement = fill;
    item.progressStatusElement = refs.status;
    if (fill) {
      const percent = item.progressTotal > 0 ? Math.min(100, (item.progressLoaded || 0) / item.progressTotal * 100) : 0;
      const width = (item.status === 'downloading' ? percent : 0) + '%';
      if (fill.style.width !== width) fill.style.width = width;
    }
  }

  function uiCardRefs(card) {
    if (card.__pudRefs) return card.__pudRefs;
    const q = (selector) => card.querySelector(selector);
    const progress = q('.media-progress');
    const refs = {
      stage: q('.media-stage'),
      mediaButton: q('.media-button'),
      img: q('.media-button img'),
      selectLabel: q('.card-select'),
      checkbox: q('[data-card-select]'),
      rating: q('.rating-badge'),
      progress,
      progressFill: progress ? progress.querySelector('[data-progress-fill]') : null,
      title: q('.card-title'),
      author: q('.card-author'),
      cardId: q('.card-id'),
      statusline: q('.card-statusline'),
      status: q('.card-status'),
      historyBadge: q('.history-badge'),
      statusIconKey: '',
      facts: q('.card-facts'),
      bookmark: q('.bookmark-warning'),
      filename: q('.card-filename'),
      retryBtn: q('[data-action="retry-one"]'),
      cancelBtn: q('[data-action="cancel-one"]'),
      deleteBtn: q('[data-action="delete-one"]'),
    };
    if (refs.status) {
      const useEl = refs.status.querySelector('use');
      const iconName = useEl ? String(useEl.getAttribute('href') || '').replace(/^#pud-i-/, '') : '';
      if (iconName) refs.statusIconKey = iconName + (refs.status.querySelector('.is-spinning') ? '|spin' : '');
    }
    card.__pudRefs = refs;
    return refs;
  }

  function uiUpdateManagerCard(card, item) {
    const sig = uiCardSignature(item);
    if (card.__pudSig === sig) return;
    card.__pudSig = sig;
    const key = uiItemKey(item);
    const locked = isLocked(item);
    const status = uiItemStatus(item);
    const selected = Boolean(item.selected);
    const refs = uiCardRefs(card);
    const title = item.title || '';
    const artist = item.artist || '';
    const filename = item.filename || item.id;

    card.classList.toggle('is-selected', selected);
    const checkbox = refs.checkbox;
    if (checkbox) {
      if (checkbox.checked !== selected) checkbox.checked = selected;
      uiSetDisabled(checkbox, locked);
      uiSetAttr(checkbox, 'aria-label', u('keepAria', { title }));
    }
    if (refs.selectLabel) {
      refs.selectLabel.classList.toggle('is-disabled', locked);
      uiSetAttr(refs.selectLabel, 'title', locked ? u('keepLocked') : u('keepTitle'));
    }

    const imgSrc = item.previewUrl || item.url || '';
    if (refs.img && refs.img.getAttribute('src') !== imgSrc) refs.img.setAttribute('src', imgSrc);
    uiSetAttr(refs.mediaButton, 'aria-label', u('previewAria', { title, page: item.page, total: item.pageCount }));

    const ratingValue = item.contentRating === 1 ? 'R-18' : item.contentRating === 2 ? 'R-18G' : '';
    let ratingEl = refs.rating;
    if (ratingValue) {
      if (!ratingEl) {
        ratingEl = uiCreateElement(`<span class="rating-badge${item.contentRating === 2 ? ' is-r18g' : ''}">${ratingValue}</span>`);
        refs.stage.insertBefore(ratingEl, refs.progress || null);
        refs.rating = ratingEl;
      } else {
        const nextClass = `rating-badge${item.contentRating === 2 ? ' is-r18g' : ''}`;
        if (ratingEl.getAttribute('class') !== nextClass) ratingEl.setAttribute('class', nextClass);
        uiSetText(ratingEl, ratingValue);
      }
    } else if (ratingEl) {
      ratingEl.remove();
      refs.rating = null;
    }

    let progressEl = refs.progress;
    if (locked) {
      if (!progressEl) {
        progressEl = uiCreateElement(`<div class="media-progress" role="progressbar" aria-label="${uiEsc(u('taskProgress'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="${uiEsc(u('mediaWaiting'))}"><span data-progress-fill="${uiEsc(key)}"></span></div>`);
        refs.stage.append(progressEl);
        refs.progress = progressEl;
        refs.progressFill = progressEl.querySelector('[data-progress-fill]');
      }
      const percent = item.progressTotal > 0 ? Math.min(100, (item.progressLoaded || 0) / item.progressTotal * 100) : 0;
      const valueText = item.status === 'downloading' && item.progressTotal > 0 ? `${Math.round(percent)}%` : u('mediaWaiting');
      uiSetAttr(progressEl, 'aria-label', u('taskProgress'));
      uiSetAttr(progressEl, 'aria-valuenow', String(Math.round(percent)));
      uiSetAttr(progressEl, 'aria-valuetext', valueText);
      const fill = refs.progressFill || (refs.progressFill = progressEl.querySelector('[data-progress-fill]'));
      if (fill) {
        const width = (item.status === 'downloading' ? percent : 0) + '%';
        if (fill.style.width !== width) fill.style.width = width;
      }
      item.progressFillElement = fill;
      item.progressStatusElement = refs.status;
    } else {
      if (progressEl) {
        progressEl.remove();
        refs.progress = null;
        refs.progressFill = null;
      }
      item.progressFillElement = null;
      item.progressStatusElement = null;
    }

    const iconKey = status.icon + (status.spin ? '|spin' : '');
    if (refs.statusIconKey !== iconKey) {
      refs.statusIconKey = iconKey;
      refs.status.innerHTML = uiIcon(status.icon, status.spin ? 'is-spinning' : '');
    }
    refs.status.classList.toggle('is-saved', status.cls === 'is-saved');
    refs.status.classList.toggle('is-active', status.cls === 'is-active');
    refs.status.classList.toggle('is-error', status.cls === 'is-error');
    uiSetAttr(refs.status, 'title', item.lastError || status.text);
    uiSetAttr(refs.status, 'aria-label', status.text);

    let historyBadgeEl = refs.historyBadge;
    if (item.downloadedBefore) {
      if (!historyBadgeEl) {
        historyBadgeEl = uiCreateElement(`<span class="history-badge" title="${uiEsc(u('downloadedBefore'))}" aria-label="${uiEsc(u('downloadedBefore'))}">${uiEsc(u('downloadedBefore'))}</span>`);
        refs.status.after(historyBadgeEl);
        refs.historyBadge = historyBadgeEl;
      } else {
        uiSetText(historyBadgeEl, u('downloadedBefore'));
        uiSetAttr(historyBadgeEl, 'title', u('downloadedBefore'));
        uiSetAttr(historyBadgeEl, 'aria-label', u('downloadedBefore'));
      }
    } else if (historyBadgeEl) {
      historyBadgeEl.remove();
      refs.historyBadge = null;
    }

    uiSetText(refs.title, title);
    uiSetAttr(refs.title, 'title', title);
    uiSetText(refs.author, artist || u('unknownArtist'));
    uiSetAttr(refs.author, 'title', artist);
    uiSetText(refs.cardId, `#${itemDisplayId(item)} · ${item.page}/${item.pageCount}`);

    const facts = uiItemFacts(item);
    uiSetText(refs.facts, facts);
    uiSetAttr(refs.facts, 'title', facts);

    if (item.bookmarkError) {
      if (!refs.bookmark) {
        const warning = uiCreateElement(`<span class="bookmark-warning" title="${uiEsc(item.bookmarkError)}" aria-label="${uiEsc(u('bookmarkFailed'))}">${uiIcon('bookmark')}</span>`);
        refs.statusline.after(warning);
        refs.bookmark = warning;
      } else {
        uiSetAttr(refs.bookmark, 'title', item.bookmarkError);
        uiSetAttr(refs.bookmark, 'aria-label', u('bookmarkFailed'));
      }
    } else if (refs.bookmark) {
      refs.bookmark.remove();
      refs.bookmark = null;
    }

    uiSetText(refs.filename, filename);
    uiSetAttr(refs.filename, 'title', filename);
    const failed = isFailedItem(item);
    if (refs.retryBtn) {
      if (refs.retryBtn.hidden !== !failed) refs.retryBtn.hidden = !failed;
      uiSetAttr(refs.retryBtn, 'title', u('retryOneTitle'));
      uiSetAttr(refs.retryBtn, 'aria-label', u('retryOneAria', { title }));
    }
    if (refs.cancelBtn) {
      if (refs.cancelBtn.hidden !== !locked) refs.cancelBtn.hidden = !locked;
      uiSetAttr(refs.cancelBtn, 'title', u('cancelTaskTitle'));
      uiSetAttr(refs.cancelBtn, 'aria-label', u('cancelTaskAria', { title }));
    }
    if (refs.deleteBtn) {
      uiSetDisabled(refs.deleteBtn, locked);
      if (refs.deleteBtn.hidden !== locked) refs.deleteBtn.hidden = locked;
      uiSetAttr(refs.deleteBtn, 'title', locked ? u('removeLockedTitle') : u('removeTitle'));
      uiSetAttr(refs.deleteBtn, 'aria-label', u('removeAria', { title }));
    }
  }

  function uiGroupEntries(visible = getFilteredReviewItems()) {
    const entries = [];
    const byId = new Map();
    for (const item of visible) {
      const id = String(item.id ?? '');
      let entry = byId.get(id);
      if (!entry) {
        entry = { id, items: [], totalPages: 1 };
        byId.set(id, entry);
        entries.push(entry);
      }
      entry.items.push(item);
      const pageCount = Math.max(Number(item.pageCount) || 0, Number(item.page) || 0, 1);
      if (pageCount > entry.totalPages) entry.totalPages = pageCount;
    }
    for (const entry of entries) {
      entry.items.sort((a, b) => (Number(a.page) || 0) - (Number(b.page) || 0) || (Number(a.addedAt) || 0) - (Number(b.addedAt) || 0));
      const first = entry.items[0];
      entry.title = first.title || '';
      entry.artist = first.artist || '';
      entry.cover = first.previewUrl || first.url || '';
      entry.isGroup = entry.totalPages > 1 || entry.items.length > 1;
      entry.key = entry.isGroup ? `group:${entry.id}` : uiItemKey(first);
    }
    return entries;
  }

  function uiGroupSummary(entry) {
    const summary = { saved: 0, active: 0, failed: 0, pending: 0, selected: 0, bookmarks: 0, visible: entry.items.length, total: entry.totalPages };
    for (const item of entry.items) {
      if (item.selected) summary.selected += 1;
      if (item.bookmarkError) summary.bookmarks += 1;
      if (item.status === 'saved') summary.saved += 1;
      else if (isLocked(item)) summary.active += 1;
      else if (isFailedItem(item)) summary.failed += 1;
      else summary.pending += 1;
    }
    return summary;
  }

  function uiGroupSignature(entry) {
    const summary = uiGroupSummary(entry);
    return [
      entry.id, entry.title, entry.artist, entry.cover, summary.total, summary.visible,
      summary.saved, summary.active, summary.failed, summary.pending, summary.selected, summary.bookmarks,
      state.language, entry.items.map((item) => uiItemKey(item)).join(','),
    ].join('\u0001');
  }

  function uiGroupHtml(entry) {
    const id = uiEsc(entry.id);
    return `
      <div class="art-group" data-group-id="${id}" role="group" aria-labelledby="pud-group-title-${id}">
        <button class="group-toggle" type="button" data-action="toggle-group" data-group-id="${id}" aria-expanded="false" aria-controls="pud-group-pages-${id}">
          <span class="group-cover"><img src="${uiEsc(entry.cover)}" alt="" loading="lazy" decoding="async"></span>
          <span class="group-info">
            <span class="group-title" id="pud-group-title-${id}"></span>
            <span class="group-meta"><span class="group-author"></span><span class="group-pages-count"></span></span>
            <span class="group-summary">
              <span class="group-chip is-saved" data-group-summary="saved" hidden>${uiIcon('circleCheck')}<span data-group-summary-count>0</span></span>
              <span class="group-chip is-active" data-group-summary="active" hidden>${uiIcon('loader', 'is-spinning')}<span data-group-summary-count>0</span></span>
              <span class="group-chip is-error" data-group-summary="failed" hidden>${uiIcon('circleAlert')}<span data-group-summary-count>0</span></span>
              <span class="group-chip" data-group-summary="pending" hidden>${uiIcon('circle')}<span data-group-summary-count>0</span></span>
              <span class="group-chip is-warning" data-group-summary="bookmark" hidden>${uiIcon('bookmark')}<span data-group-summary-count>0</span></span>
              <span class="group-selected" data-group-selected>${uiIcon('check')}<span data-group-selected-text></span></span>
            </span>
          </span>
          <span class="group-chevron" aria-hidden="true">${uiIcon('chevronRight')}</span>
        </button>
        <div class="group-pages" id="pud-group-pages-${id}" hidden></div>
      </div>
    `;
  }

  function uiCreateGroupElement(entry) {
    const groupEl = uiCreateElement(uiGroupHtml(entry));
    groupEl.__pudGroupSig = '';
    return groupEl;
  }

  function uiGroupRefs(groupEl) {
    if (groupEl.__pudGroupRefs) return groupEl.__pudGroupRefs;
    const q = (selector) => groupEl.querySelector(selector);
    const refs = {
      toggle: q('.group-toggle'),
      cover: q('.group-cover img'),
      title: q('.group-title'),
      author: q('.group-author'),
      pagesCount: q('.group-pages-count'),
      selected: q('[data-group-selected]'),
      selectedText: q('[data-group-selected-text]'),
      pages: q('.group-pages'),
      chips: {},
    };
    for (const chip of groupEl.querySelectorAll('[data-group-summary]')) {
      refs.chips[chip.dataset.groupSummary] = { el: chip, count: chip.querySelector('[data-group-summary-count]') };
    }
    groupEl.__pudGroupRefs = refs;
    return refs;
  }

  function uiUpdateGroupHeader(groupEl, entry) {
    const sig = uiGroupSignature(entry);
    if (groupEl.__pudGroupSig === sig) return;
    groupEl.__pudGroupSig = sig;
    const refs = uiGroupRefs(groupEl);
    const summary = uiGroupSummary(entry);
    const title = entry.title || '';
    const artist = entry.artist || '';
    const pageCountText = summary.visible === summary.total
      ? u('groupPagesCount', { total: summary.total })
      : u('groupPagesFiltered', { visible: summary.visible, total: summary.total });
    if (refs.cover && refs.cover.getAttribute('src') !== entry.cover) refs.cover.setAttribute('src', entry.cover);
    uiSetText(refs.title, title || `#${entry.id}`);
    uiSetAttr(refs.title, 'title', title);
    uiSetText(refs.author, artist || u('unknownArtist'));
    uiSetAttr(refs.author, 'title', artist);
    uiSetText(refs.pagesCount, pageCountText);
    uiSetAttr(refs.pagesCount, 'title', pageCountText);
    const chips = [
      ['saved', summary.saved, u('groupSummarySaved', { n: summary.saved })],
      ['active', summary.active, u('groupSummaryActive', { n: summary.active })],
      ['failed', summary.failed, u('groupSummaryFailed', { n: summary.failed })],
      ['pending', summary.pending, u('groupSummaryPending', { n: summary.pending })],
      ['bookmark', summary.bookmarks, u('bookmarkFailed')],
    ];
    for (const [name, count, label] of chips) {
      const chip = refs.chips[name];
      if (!chip) continue;
      if (chip.el.hidden !== (count === 0)) chip.el.hidden = count === 0;
      uiSetText(chip.count, String(count));
      uiSetAttr(chip.el, 'title', label);
      uiSetAttr(chip.el, 'aria-label', label);
    }
    if (refs.selected) {
      const selectedText = u('groupSelected', { selected: summary.selected, total: summary.visible });
      uiSetText(refs.selectedText, selectedText);
      uiSetAttr(refs.selected, 'title', selectedText);
      uiSetAttr(refs.selected, 'aria-label', selectedText);
      refs.selected.classList.toggle('is-active', summary.selected > 0);
    }
  }

  function uiApplyGroupExpanded(groupEl, id) {
    if (!groupEl) return;
    const expanded = ui.groupExpanded.has(id);
    const refs = uiGroupRefs(groupEl);
    groupEl.classList.toggle('is-expanded', expanded);
    if (refs.pages && refs.pages.hidden === expanded) refs.pages.hidden = !expanded;
    if (refs.toggle) {
      uiSetAttr(refs.toggle, 'aria-expanded', String(expanded));
      const title = (refs.title && refs.title.textContent) || groupEl.dataset.groupId || '';
      const label = u(expanded ? 'collapseGroupAria' : 'expandGroupAria', { title });
      uiSetAttr(refs.toggle, 'aria-label', label);
      uiSetAttr(refs.toggle, 'title', label);
    }
  }

  function uiSyncViewControls(visible = getFilteredReviewItems()) {
    if (!ui.viewToggle) return;
    for (const button of ui.viewButtons) {
      uiSetAttr(button, 'aria-pressed', String(button.dataset.value === state.reviewView));
    }
    if (!ui.expandAllButton) return;
    const groups = state.reviewView === 'grouped' ? uiGroupEntries(visible).filter((entry) => entry.isGroup) : [];
    const show = state.reviewView === 'grouped' && groups.length > 0;
    if (ui.expandAllButton.hidden !== !show) ui.expandAllButton.hidden = !show;
    const allExpanded = groups.length > 0 && groups.every((entry) => ui.groupExpanded.has(entry.id));
    const label = allExpanded ? u('collapseAll') : u('expandAll');
    const labelEl = ui.expandAllLabel || (ui.expandAllLabel = ui.expandAllButton.querySelector('span'));
    if (labelEl) uiSetText(labelEl, label);
    uiSetAttr(ui.expandAllButton, 'aria-label', label);
    uiSetAttr(ui.expandAllButton, 'title', label);
  }

  function uiExpandCardGroup(card) {
    if (!card || typeof card.closest !== 'function') return;
    const pages = card.closest('.group-pages');
    if (!pages || !pages.hidden) return;
    const groupEl = pages.closest('.art-group');
    if (!groupEl || !groupEl.dataset.groupId) return;
    ui.groupExpanded.add(groupEl.dataset.groupId);
    uiApplyGroupExpanded(groupEl, groupEl.dataset.groupId);
  }

  function uiRenderManagerEmptyState() {
    if (!ui.grid || !ui.gridViewport) return;
    const grid = ui.grid;
    const viewport = ui.gridViewport;
    const hasItems = state.reviewItems.length > 0;
    const emptySig = [hasItems ? 1 : 0, state.reviewFilter, state.reviewItems.length, uiActiveFilterInfo().count, state.language].join('\u0001');
    const hadCards = ui.gridCards.size > 0 || ui.gridKeys.length > 0 || ui.gridGroups.size > 0;
    const needsEmpty = ui.gridEmptySig !== emptySig || !grid.firstElementChild || !grid.firstElementChild.classList.contains('empty-state');
    const structureChanged = hadCards || needsEmpty;
    let previousScrollTop = 0;
    let previousScrollLeft = 0;
    if (structureChanged) {
      previousScrollTop = viewport.scrollTop;
      previousScrollLeft = viewport.scrollLeft;
    }
    if (hadCards) {
      for (const [key, card] of Array.from(ui.gridCards)) {
        card.remove();
        ui.gridCards.delete(key);
        const item = card.__pudItem;
        if (item) {
          item.progressFillElement = null;
          item.progressStatusElement = null;
        }
      }
      for (const groupEl of Array.from(ui.gridGroups.values())) groupEl.remove();
      ui.gridGroups.clear();
    }
    ui.gridKeys = [];
    if (needsEmpty) {
      ui.gridEmptySig = emptySig;
      grid.innerHTML = `
        <div class="empty-state">
          <span class="empty-state-icon">${uiIcon(hasItems ? 'funnel' : 'images')}</span>
          <h3>${uiEsc(hasItems ? u('emptyNoMatchTitle') : u('emptyNoItemsTitle'))}</h3>
          <p>${uiEsc(hasItems ? u('emptyNoMatchDesc') : u('emptyNoItemsDesc'))}</p>
          <div class="empty-actions">${uiEmptyActions()}</div>
        </div>
      `;
    }
    if (structureChanged) {
      const maxScrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      viewport.scrollTop = Math.min(previousScrollTop, maxScrollTop);
      viewport.scrollLeft = previousScrollLeft;
    }
  }

  function uiRenderManagerGrid(visible = getFilteredReviewItems()) {
    if (!ui.grid || !ui.gridViewport) return;
    if (state.reviewView === 'grouped') {
      uiRenderManagerGroupedGrid(visible);
      return;
    }
    uiPreserveFocus(() => {
      const grid = ui.grid;
      const viewport = ui.gridViewport;
      const keys = visible.map((item) => uiItemKey(item));
      if (!visible.length) {
        uiRenderManagerEmptyState();
        ui.gridMode = 'flat';
        return;
      }
      ui.gridEmptySig = '';
      const previousKeys = ui.gridKeys;
      let sameOrder = previousKeys.length === keys.length;
      if (sameOrder) {
        for (let index = 0; index < keys.length; index += 1) {
          if (previousKeys[index] !== keys[index]) {
            sameOrder = false;
            break;
          }
        }
      }
      const first = grid.firstElementChild;
      const wasGrouped = ui.gridMode !== 'flat' || ui.gridGroups.size > 0;
      let structureChanged = wasGrouped || !sameOrder || grid.children.length !== keys.length || Boolean(first && first.classList.contains('empty-state'));
      let previousScrollTop = 0;
      let previousScrollLeft = 0;
      if (structureChanged) {
        previousScrollTop = viewport.scrollTop;
        previousScrollLeft = viewport.scrollLeft;
        const empty = grid.querySelector('.empty-state');
        if (empty) empty.remove();
        const nextSet = new Set(keys);
        for (const [key, card] of Array.from(ui.gridCards)) {
          if (nextSet.has(key)) continue;
          card.remove();
          ui.gridCards.delete(key);
          const item = card.__pudItem;
          if (item) {
            item.progressFillElement = null;
            item.progressStatusElement = null;
          }
        }
        let cursor = grid.firstElementChild;
        for (const item of visible) {
          const key = uiItemKey(item);
          let card = ui.gridCards.get(key);
          let created = false;
          if (!card) {
            card = uiCreateManagerCard(item);
            ui.gridCards.set(key, card);
            created = true;
            if (cursor) grid.insertBefore(card, cursor); else grid.append(card);
          } else if (card !== cursor) {
            grid.insertBefore(card, cursor || null);
          } else {
            cursor = cursor.nextElementSibling;
          }
          card.__pudItem = item;
          if (created) uiBindCardProgress(card, item);
        }
        if (wasGrouped) {
          for (const groupEl of Array.from(grid.querySelectorAll(':scope > .art-group'))) groupEl.remove();
          ui.gridGroups.clear();
        }
        ui.gridKeys = keys;
        ui.gridMode = 'flat';
      }
      for (let index = 0; index < visible.length; index += 1) {
        const item = visible[index];
        const card = ui.gridCards.get(keys[index]);
        if (!card) continue;
        card.__pudItem = item;
        uiUpdateManagerCard(card, item);
      }
      if (structureChanged) {
        const maxScrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        viewport.scrollTop = Math.min(previousScrollTop, maxScrollTop);
        viewport.scrollLeft = previousScrollLeft;
      }
    });
  }

  function uiRenderManagerGroupedGrid(visible = getFilteredReviewItems()) {
    if (!ui.grid || !ui.gridViewport) return;
    uiPreserveFocus(() => {
      const grid = ui.grid;
      const viewport = ui.gridViewport;
      if (!visible.length) {
        uiRenderManagerEmptyState();
        ui.gridMode = 'grouped';
        return;
      }
      ui.gridEmptySig = '';
      const entries = uiGroupEntries(visible);
      const keys = entries.map((entry) => entry.key);
      const previousKeys = ui.gridKeys;
      let sameOrder = ui.gridMode === 'grouped' && previousKeys.length === keys.length;
      if (sameOrder) {
        for (let index = 0; index < keys.length; index += 1) {
          if (previousKeys[index] !== keys[index]) {
            sameOrder = false;
            break;
          }
        }
      }
      const empty = grid.querySelector(':scope > .empty-state');
      const structureChanged = ui.gridMode !== 'grouped' || !sameOrder || Boolean(empty);
      let previousScrollTop = 0;
      let previousScrollLeft = 0;
      if (structureChanged) {
        previousScrollTop = viewport.scrollTop;
        previousScrollLeft = viewport.scrollLeft;
        if (empty) empty.remove();
      }
      const visibleItemKeys = new Set(visible.map((item) => uiItemKey(item)));
      for (const [key, card] of Array.from(ui.gridCards)) {
        if (visibleItemKeys.has(key)) continue;
        card.remove();
        ui.gridCards.delete(key);
        const item = card.__pudItem;
        if (item) {
          item.progressFillElement = null;
          item.progressStatusElement = null;
        }
      }
      const groupIds = new Set(entries.filter((entry) => entry.isGroup).map((entry) => entry.id));
      for (const [id, groupEl] of Array.from(ui.gridGroups)) {
        if (groupIds.has(id)) continue;
        groupEl.remove();
        ui.gridGroups.delete(id);
      }
      const topEls = [];
      for (const entry of entries) {
        if (!entry.isGroup) {
          const key = entry.key;
          const item = entry.items[0];
          let card = ui.gridCards.get(key);
          let created = false;
          if (!card) {
            card = uiCreateManagerCard(item);
            ui.gridCards.set(key, card);
            created = true;
          }
          card.__pudItem = item;
          if (created) uiBindCardProgress(card, item);
          topEls.push(card);
          continue;
        }
        const id = entry.id;
        let groupEl = ui.gridGroups.get(id);
        if (!groupEl) {
          groupEl = uiCreateGroupElement(entry);
          ui.gridGroups.set(id, groupEl);
        }
        const refs = uiGroupRefs(groupEl);
        const pages = refs.pages;
        let pageCursor = pages.firstElementChild;
        for (const item of entry.items) {
          const itemKey = uiItemKey(item);
          let card = ui.gridCards.get(itemKey);
          let created = false;
          if (!card) {
            card = uiCreateManagerCard(item);
            ui.gridCards.set(itemKey, card);
            created = true;
          }
          card.__pudItem = item;
          if (card !== pageCursor) pages.insertBefore(card, pageCursor || null);
          else pageCursor = pageCursor.nextElementSibling;
          if (created) uiBindCardProgress(card, item);
        }
        while (pageCursor) {
          const next = pageCursor.nextElementSibling;
          const staleKey = pageCursor.dataset ? pageCursor.dataset.cardId : '';
          if (staleKey && ui.gridCards.get(staleKey) === pageCursor) ui.gridCards.delete(staleKey);
          pageCursor.remove();
          pageCursor = next;
        }
        uiUpdateGroupHeader(groupEl, entry);
        uiApplyGroupExpanded(groupEl, id);
        topEls.push(groupEl);
      }
      const topSet = new Set(topEls);
      let child = grid.firstElementChild;
      while (child) {
        const next = child.nextElementSibling;
        if (!topSet.has(child)) child.remove();
        child = next;
      }
      let ref = grid.firstElementChild;
      for (const el of topEls) {
        if (el === ref) {
          ref = ref.nextElementSibling;
          continue;
        }
        grid.insertBefore(el, ref || null);
      }
      for (const item of visible) {
        const card = ui.gridCards.get(uiItemKey(item));
        if (!card) continue;
        card.__pudItem = item;
        uiUpdateManagerCard(card, item);
      }
      ui.gridKeys = keys;
      ui.gridMode = 'grouped';
      if (structureChanged) {
        const maxScrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
        viewport.scrollTop = Math.min(previousScrollTop, maxScrollTop);
        viewport.scrollLeft = previousScrollLeft;
      }
    });
  }

  function uiRenderManagerChrome(visible = getFilteredReviewItems()) {
    if (!ui.managerTotal) return;
    const totalItems = state.reviewItems.length;
    const pendingCount = state.reviewItems.filter((item) => item.status !== 'saved').length;
    const savedCount = totalItems - pendingCount;
    uiSetText(ui.managerTotal, u('itemsCount', { n: totalItems }));
    if (ui.tabCounts.all) uiSetText(ui.tabCounts.all, String(totalItems));
    if (ui.tabCounts.pending) uiSetText(ui.tabCounts.pending, String(pendingCount));
    if (ui.tabCounts.saved) uiSetText(ui.tabCounts.saved, String(savedCount));
    for (const button of ui.tabButtons) {
      uiSetAttr(button, 'aria-selected', String(button.dataset.value === state.reviewFilter));
    }
    if (ui.sortSelect.value !== state.reviewSort) ui.sortSelect.value = state.reviewSort;

    const selectable = visible.filter((item) => !isLocked(item));
    const selectedVisible = selectable.filter((item) => item.selected).length;
    const totalSelected = uiSelectedTotal();
    const hiddenSelected = Math.max(0, totalSelected - selectedVisible);
    uiSetDisabled(ui.selectAllButton, selectable.length === 0 || selectedVisible === selectable.length);
    uiSetDisabled(ui.invertButton, selectable.length === 0);
    uiSetDisabled(ui.clearSelectionButton, selectedVisible === 0);
    uiSetDisabled(ui.batchDeleteButton, selectedVisible === 0);
    if (ui.batchDeleteCount !== selectedVisible) {
      ui.batchDeleteCount = selectedVisible;
      ui.batchDeleteButton.innerHTML = `${uiIcon('trash')}${uiEsc(u('batchDelete'))}${selectedVisible ? ` ${selectedVisible}` : ''}`;
      uiSetAttr(ui.batchDeleteButton, 'aria-label', u('batchDeleteAria', { n: selectedVisible }));
    }

    uiSetText(ui.visibleCount, String(visible.length));
    uiSetText(ui.visibleSelectedCount, String(selectedVisible));
    uiSetText(ui.totalSelectedCount, String(totalSelected));
    if (ui.hiddenSelectionNote.hidden !== (hiddenSelected === 0)) ui.hiddenSelectionNote.hidden = hiddenSelected === 0;
    uiSetText(ui.hiddenSelectionNote, hiddenSelected ? u('hiddenSelection', { n: hiddenSelected }) : '');
    const saveManagerLabel = u('saveSelected', { n: totalSelected });
    const saveManagerLabelEl = ui.saveManagerBtnLabel || (ui.saveManagerBtnLabel = ui.saveManagerBtn.querySelector('span'));
    if (saveManagerLabelEl) uiSetText(saveManagerLabelEl, saveManagerLabel);
    uiSetDisabled(ui.saveManagerBtn, totalSelected === 0);
    const saveManagerTip = totalSelected ? u('saveTipReady') : u('saveTipEmpty');
    if (ui.saveManagerBtn.title !== saveManagerTip) ui.saveManagerBtn.title = saveManagerTip;
    if (ui.bookmarkSelectedBtn) {
      const bookmarkable = uiSelectedBookmarkEntries().length;
      const bookmarkLabel = u('bookmarkSelected', { n: bookmarkable });
      const bookmarkLabelEl = ui.bookmarkSelectedLabel || (ui.bookmarkSelectedLabel = ui.bookmarkSelectedBtn.querySelector('span'));
      if (bookmarkLabelEl) uiSetText(bookmarkLabelEl, bookmarkLabel);
      uiSetDisabled(ui.bookmarkSelectedBtn, bookmarkable === 0 || ui.batchBookmarkRunning);
      const bookmarkTip = bookmarkable ? u('bookmarkSelectedTipReady') : u('bookmarkSelectedTipEmpty');
      if (ui.bookmarkSelectedBtn.title !== bookmarkTip) ui.bookmarkSelectedBtn.title = bookmarkTip;
      uiSetAttr(ui.bookmarkSelectedBtn, 'aria-label', bookmarkLabel);
    }

    uiSyncViewControls(visible);
    uiUpdateFilterMeta();
  }

  function uiRenderManager() {
    if (!ui.panel) return;
    // Keep background downloads cheap while the manager is closed. The chrome
    // and grid are fully reconciled from state whenever the manager opens.
    if (ui.managerOverlay.hidden) return;
    uiPreserveFocus(() => {
      const visible = getFilteredReviewItems();
      uiRenderManagerChrome(visible);
      uiRenderManagerGrid(visible);
      uiHoverZoomRevalidate();
      uiRefreshPreviewIfOpen();
    });
  }

  function uiRenderReviewList() {
    if (!ui.panel) return;
    uiPreserveFocus(() => {
      uiRenderRail();
      uiRenderManager();
    });
  }

  function uiRefreshFromState() {
    if (!ui.panel) return;
    resetSessionCountersIfIdle();
    uiPreserveFocus(() => {
      uiRenderMainActions();
      uiRenderTask();
      uiRenderReviewList();
    });
    updateThumbActionStates();
  }
  let uiItemKeySeq = 0;
  let uiTempItemKeySeq = 0;

  function uiItemKey(item) {
    if (!item.uiKey) item.uiKey = `pud-item-${++uiItemKeySeq}`;
    return item.uiKey;
  }

  function uiItemByKey(key) {
    const target = String(key);
    const reviewItem = state.reviewItems.find((item) => uiItemKey(item) === target);
    if (reviewItem) return reviewItem;
    return (ui.tempPreviewItems || []).find((item) => item.uiKey === target);
  }

  function uiUpdatePendingFilenames() {
    const byKey = new Map();
    for (const item of state.reviewItems) byKey.set(uiItemKey(item), item);
    if (ui.gridCards && ui.gridCards.size) {
      for (const [key, card] of ui.gridCards) {
        const item = byKey.get(key);
        if (!item || item.status !== 'pending') continue;
        const label = card && card.querySelector('.card-filename');
        if (label) {
          label.textContent = item.filename;
          label.title = item.filename;
        }
      }
    }
    if (ui.previewOverlay && !ui.previewOverlay.hidden && ui.previewItemId) {
      const previewItem = byKey.get(ui.previewItemId);
      if (previewItem && previewItem.status === 'pending') {
        ui.previewTitle.textContent = previewItem.filename;
        ui.previewTitle.title = previewItem.filename;
      }
    }
    if (ui.reviewSection) {
      for (const button of ui.reviewSection.querySelectorAll('.rail-item[data-target-id]')) {
        const item = byKey.get(button.dataset.targetId);
        if (item && item.status === 'pending') button.title = item.filename;
      }
    }
  }

  function uiDebounce(key, delay, callback) {
    clearTimeout(ui.inputTimers[key]);
    ui.inputTimers[key] = setTimeout(() => {
      delete ui.inputTimers[key];
      callback();
    }, delay);
  }

  function isLocked(item) {
    return item.status === 'queued' || item.status === 'downloading';
  }

  function sameList(a, b) {
    // Re-checking a checkbox appends its value to the state array. Compare
    // membership instead of click order so a full selection counts as default.
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    const left = new Set(a);
    const right = new Set(b);
    return left.size === right.size && Array.from(left).every((value) => right.has(value));
  }

  function uiDefaultAdvancedFilters() {
    return {
      keywordMode: 'all', keywords: '', scopes: ['title', 'artist', 'id', 'tags', 'filename'],
      types: REVIEW_TYPE_VALUES.slice(), contentRatings: [0, 1, 2],
      minWidth: '', maxWidth: '', minHeight: '', maxHeight: '',
      orientations: ['landscape', 'portrait', 'square'],
      minBookmarks: '', maxBookmarks: '', aiFilter: 'all', startDate: '', endDate: '',
    };
  }

  function uiSetBackgroundInert(active) {
    if (ui.panel) ui.panel.inert = active;
    if (ui.launcher) ui.launcher.inert = active;
  }

  function uiFocusable(container) {
    return Array.from(container.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]',
    )).filter((element) => (
      element.tabIndex >= 0
      && !element.closest('[hidden]')
      && !element.closest('[inert]')
      && element.getClientRects().length > 0
    ));
  }

  function uiOpenManager(targetId = null, opener = null) {
    if (!ui.managerOverlay || !ui.managerOverlay.hidden) {
      if (targetId) uiRevealManagerTarget(targetId);
      return;
    }
    ui.managerReturnFocus = opener || ui.shadow.activeElement;
    ui.managerOverlay.hidden = false;
    ui.managerOverlay.inert = false;
    uiSetBackgroundInert(true);
    uiRenderManager();
    if (targetId) uiRevealManagerTarget(targetId);
    else uiFocus(ui.managerDialog);
  }

  function uiRevealManagerTarget(id) {
    const item = uiItemByKey(id);
    if (!item) {
      uiFocus(ui.managerDialog);
      return false;
    }
    if (uiFocusManagerCard(id, true)) return true;
    state.reviewFilter = 'all';
    state.reviewAdvancedFilters = uiDefaultAdvancedFilters();
    persistSettings();
    uiSyncFilterControls();
    uiRenderManager();
    if (uiFocusManagerCard(id, true)) return true;
    uiFocus(ui.managerDialog);
    return false;
  }

  function uiFocusManagerCard(id, scroll = false) {
    const key = String(id);
    let card = ui.gridCards && ui.gridCards.get(key);
    if (!card || !card.isConnected) card = ui.shadow.querySelector(`[data-card-id="${uiCssEsc(key)}"]`);
    if (!card) return false;
    uiExpandCardGroup(card);
    if (scroll) card.scrollIntoView({ block: 'nearest' });
    const button = card.querySelector('.media-button');
    if (!button) return false;
    uiFocus(button);
    return true;
  }

  function uiCloseManager(restoreFocus = true) {
    uiHoverZoomHide();
    if (!ui.managerOverlay.hidden) {
      ui.managerOverlay.hidden = true;
      ui.managerOverlay.inert = true;
      uiSetBackgroundInert(false);
    }
    const target = ui.managerReturnFocus;
    ui.managerReturnFocus = null;
    if (restoreFocus) {
      uiFocus(target && target.isConnected ? target : (ui.panelHidden ? ui.launcher : ui.collectBtn));
    }
  }

  function uiSyncBookmarkDialogCopy() {
    if (ui.bookmarkDesc) uiSetText(ui.bookmarkDesc, u('bookmarkDialogDesc', { n: ui.bookmarkTargets.length }));
    if (ui.bookmarkConfirmLabel) uiSetText(ui.bookmarkConfirmLabel, u('bookmarkConfirm'));
  }

  function uiSetBatchBookmarkBusy(busy) {
    const active = Boolean(busy);
    if (ui.bookmarkDialog) uiSetAttr(ui.bookmarkDialog, 'aria-busy', String(active));
    if (ui.bookmarkConfirm) uiSetDisabled(ui.bookmarkConfirm, active);
    if (ui.bookmarkCancel) uiSetDisabled(ui.bookmarkCancel, active);
    if (ui.bookmarkTagsInput) uiSetDisabled(ui.bookmarkTagsInput, active);
    if (ui.bookmarkPrivateRadio) uiSetDisabled(ui.bookmarkPrivateRadio, active);
    if (ui.bookmarkPublicRadio) uiSetDisabled(ui.bookmarkPublicRadio, active);
    if (!active) {
      if (ui.bookmarkProgress) ui.bookmarkProgress.hidden = true;
      if (ui.bookmarkProgressText) uiSetText(ui.bookmarkProgressText, '');
      if (ui.bookmarkConfirmLabel) uiSetText(ui.bookmarkConfirmLabel, u('bookmarkConfirm'));
    }
  }

  function uiOpenBookmarkDialog(opener = null) {
    if (!ui.bookmarkOverlay || !ui.bookmarkOverlay.hidden) return;
    if (ui.batchBookmarkRunning) return;
    uiHoverZoomHide();
    const targets = uiSelectedBookmarkEntries();
    if (!targets.length) return;
    ui.bookmarkTargets = targets.slice();
    ui.bookmarkReturnFocus = opener || ui.shadow.activeElement;
    if (ui.bookmarkTagsInput) ui.bookmarkTagsInput.value = '';
    if (ui.bookmarkPrivateRadio) ui.bookmarkPrivateRadio.checked = Boolean(state.bookmarkPrivate);
    if (ui.bookmarkPublicRadio) ui.bookmarkPublicRadio.checked = !state.bookmarkPrivate;
    uiSyncBookmarkDialogCopy();
    uiSetBatchBookmarkBusy(false);
    ui.bookmarkOverlay.hidden = false;
    ui.bookmarkOverlay.inert = false;
    if (ui.managerOverlay) ui.managerOverlay.inert = true;
    uiFocus(ui.bookmarkTagsInput || ui.bookmarkDialog);
  }

  function uiCloseBookmarkDialog(restoreFocus = true, force = false) {
    if (!ui.bookmarkOverlay || ui.bookmarkOverlay.hidden) return;
    if (ui.batchBookmarkRunning && !force) return;
    ui.bookmarkOverlay.hidden = true;
    ui.bookmarkOverlay.inert = true;
    ui.bookmarkTargets = [];
    if (ui.managerOverlay && !ui.managerOverlay.hidden) ui.managerOverlay.inert = false;
    const target = ui.bookmarkReturnFocus;
    ui.bookmarkReturnFocus = null;
    if (restoreFocus) {
      if (target && target.isConnected && !target.disabled) uiFocus(target);
      else uiFocus(ui.managerDialog);
    }
  }

  function uiConfirmBatchBookmark() {
    if (ui.batchBookmarkRunning) return;
    if (!ui.bookmarkOverlay || ui.bookmarkOverlay.hidden) return;
    const targets = ui.bookmarkTargets.slice();
    if (!targets.length) {
      uiCloseBookmarkDialog(true);
      return;
    }
    const tags = parseBookmarkTags(ui.bookmarkTagsInput ? ui.bookmarkTagsInput.value : '');
    const restrict = Boolean(ui.bookmarkPrivateRadio && ui.bookmarkPrivateRadio.checked);
    uiRunBatchBookmark(targets, { tags, restrict });
  }

  async function uiRunBatchBookmark(targets, options = {}) {
    if (ui.batchBookmarkRunning) return;
    const items = Array.isArray(targets) ? targets.filter(Boolean) : [];
    if (!items.length) return;
    const tags = Array.isArray(options.tags) ? options.tags.slice() : [];
    const restrict = Boolean(options.restrict);
    ui.batchBookmarkRunning = true;
    uiSetBatchBookmarkBusy(true);
    let bookmarked = 0;
    let skipped = 0;
    let failed = 0;
    let requests = 0;
    const total = items.length;
    const showProgress = (processed) => {
      if (!ui.bookmarkProgress) return;
      ui.bookmarkProgress.hidden = false;
      if (ui.bookmarkProgressText) uiSetText(ui.bookmarkProgressText, u('bookmarkProgress', { i: processed, n: total }));
    };
    try {
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const key = String(item.id);
        showProgress(index + 1);
        if (isItemBookmarked(item)) {
          skipped += 1;
          continue;
        }
        if (requests > 0) await sleep(BATCH_BOOKMARK_GAP_MS);
        requests += 1;
        try {
          await sendBookmarkRequest(item, { restrict, tags });
          item.alreadyBookmarked = true;
          item.bookmarkError = null;
          state.bookmarked.add(key);
          bookmarked += 1;
          scheduleReviewPersist();
        } catch (error) {
          const reason = error?.message || String(error);
          failed += 1;
          item.bookmarkError = reason;
          scheduleReviewPersist();
          log(t('logBookmarkFailed', { id: key, reason }), 'error');
        }
      }
    } finally {
      ui.batchBookmarkRunning = false;
      log(t('logBatchBookmarkSummary', { bookmarked, skipped, failed }), failed > 0 ? 'warning' : 'success');
      uiSetBatchBookmarkBusy(false);
      uiRefreshFromState();
      uiCloseBookmarkDialog(true);
    }
  }

  function uiReleasePreviewBlob() {
    if (!ui.previewObjectUrl) return;
    const oldUrl = ui.previewObjectUrl;
    ui.previewObjectUrl = null;
    ui.previewBlobRef = null;
    setTimeout(() => URL.revokeObjectURL(oldUrl), 30000);
  }

  function uiClearPreviewPreload() {
    const preload = ui.previewPreload;
    ui.previewPreload = null;
    ui.previewPreloadTarget = '';
    if (!preload) return;
    preload.onload = null;
    preload.onerror = null;
  }

  function uiSetPreviewLoading(loading) {
    if (!ui.previewProgress) return;
    const active = Boolean(loading);
    ui.previewProgress.hidden = !active;
    uiSetAttr(ui.previewProgress, 'aria-busy', String(active));
    uiSetAttr(ui.previewProgress, 'aria-label', u('previewLoading'));
    if (ui.previewCanvas) uiSetAttr(ui.previewCanvas, 'aria-busy', String(active));
  }

  function uiClearPreviewImageLoad() {
    ui.previewImageLoadToken = 0;
    if (!ui.previewImage) return;
    ui.previewImage.onload = null;
    ui.previewImage.onerror = null;
  }

  function uiTrackPreviewImageLoad(token, source) {
    const img = ui.previewImage;
    if (!img) return;
    uiClearPreviewImageLoad();
    ui.previewImageLoadToken = token;
    const done = () => {
      if (ui.previewLoadToken !== token || ui.previewImageLoadToken !== token) return;
      uiClearPreviewImageLoad();
      uiSetPreviewLoading(false);
    };
    img.onload = done;
    img.onerror = done;
    uiSetPreviewLoading(true);
    if (img.getAttribute('src') === source && img.complete && img.naturalWidth > 0) done();
  }

  function uiFinishPreviewImageLoadIfReady() {
    const img = ui.previewImage;
    if (!img || !ui.previewImageLoadToken || ui.previewImageLoadToken !== ui.previewLoadToken) return;
    if (img.getAttribute('src') && img.complete && img.naturalWidth > 0) {
      uiClearPreviewImageLoad();
      uiSetPreviewLoading(false);
    }
  }

  function uiApplyPreviewMode(mode, item) {
    const title = item ? item.title : '';
    ui.previewDisplayedMode = mode;
    if (item && item.type === 'novel') {
      ui.previewMode.innerHTML = `${uiIcon('image')}${uiEsc(u('previewModeNovel'))}`;
      ui.previewImage.alt = u('previewAltNovel', { title });
      return;
    }
    if (mode === 'cached') {
      ui.previewMode.innerHTML = `${uiIcon('image')}${uiEsc(u('previewModeCached'))}`;
      ui.previewImage.alt = u('previewAltOriginal', { title });
    } else if (mode === 'original') {
      ui.previewMode.innerHTML = `${uiIcon('image')}${uiEsc(u('previewModeOriginal'))}`;
      ui.previewImage.alt = u('previewAltOriginal', { title });
    } else {
      ui.previewMode.innerHTML = `${uiIcon('eye')}${uiEsc(u('previewModeThumb'))}`;
      ui.previewImage.alt = u('previewAltThumb', { title });
    }
  }

  function uiApplyPreviewZoom() {
    const img = ui.previewImage;
    const canvas = ui.previewCanvas;
    const zoom = ui.previewZoom;
    if (!img) return;
    if (!zoom || zoom.scale <= 1) {
      if (zoom) { zoom.scale = 1; zoom.x = 0; zoom.y = 0; }
      img.style.removeProperty('transform');
      if (canvas) canvas.classList.remove('is-zoomed', 'is-dragging');
      return;
    }
    img.style.transform = `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})`;
    if (canvas) {
      canvas.classList.add('is-zoomed');
      if (!ui.previewZoomDrag) canvas.classList.remove('is-dragging');
    }
  }

  function uiResetPreviewZoom() {
    const zoom = ui.previewZoom;
    if (zoom) { zoom.scale = 1; zoom.x = 0; zoom.y = 0; }
    const drag = ui.previewZoomDrag;
    ui.previewZoomDrag = null;
    if (drag && ui.previewCanvas) {
      try { if (ui.previewCanvas.hasPointerCapture(drag.pointerId)) ui.previewCanvas.releasePointerCapture(drag.pointerId); } catch { /* ignore */ }
    }
    if (ui.previewImage) ui.previewImage.style.removeProperty('transform');
    if (ui.previewCanvas) ui.previewCanvas.classList.remove('is-zoomed', 'is-dragging');
  }

  function uiPreviewZoomGeometry() {
    const img = ui.previewImage;
    const zoom = ui.previewZoom;
    const scale = zoom.scale > 0 ? zoom.scale : 1;
    const rect = img.getBoundingClientRect();
    return {
      baseWidth: rect.width / scale,
      baseHeight: rect.height / scale,
      baseLeft: rect.left - zoom.x,
      baseTop: rect.top - zoom.y,
    };
  }

  function uiPreviewIsTemp() {
    if (!ui.previewItemId) return false;
    if (Array.isArray(ui.tempPreviewItems) && ui.tempPreviewItems.some((item) => item.uiKey === ui.previewItemId)) return true;
    return String(ui.previewItemId).startsWith('pud-temp-');
  }

  function uiPreviewVisibleItems() {
    if (uiPreviewIsTemp()) return (ui.tempPreviewItems || []).slice();
    return getFilteredReviewItems();
  }

  function uiPreviewIsNovel() {
    if (!ui.previewItemId) return false;
    const item = uiItemByKey(ui.previewItemId);
    return Boolean(item && item.type === 'novel');
  }

  function uiPreviewMaxScale() {
    if (uiPreviewIsNovel()) return 1;
    const img = ui.previewImage;
    if (!img || !img.naturalWidth) return 1;
    const zoom = ui.previewZoom;
    const scale = zoom.scale > 0 ? zoom.scale : 1;
    const rect = img.getBoundingClientRect();
    const baseWidth = rect.width / scale;
    if (!(baseWidth > 0)) return 1;
    return Math.max(1, img.naturalWidth / baseWidth);
  }

  function uiClampPreviewPan(geometry) {
    const canvas = ui.previewCanvas;
    const zoom = ui.previewZoom;
    if (!canvas || !geometry) return;
    const canvasRect = canvas.getBoundingClientRect();
    const width = geometry.baseWidth * zoom.scale;
    const height = geometry.baseHeight * zoom.scale;
    let left = geometry.baseLeft + zoom.x;
    let top = geometry.baseTop + zoom.y;
    if (width <= canvasRect.width) {
      left = Math.min(canvasRect.right - width, Math.max(canvasRect.left, left));
    } else {
      left = Math.min(canvasRect.left, Math.max(canvasRect.right - width, left));
    }
    if (height <= canvasRect.height) {
      top = Math.min(canvasRect.bottom - height, Math.max(canvasRect.top, top));
    } else {
      top = Math.min(canvasRect.top, Math.max(canvasRect.bottom - height, top));
    }
    zoom.x = left - geometry.baseLeft;
    zoom.y = top - geometry.baseTop;
  }

  function uiPreviewZoomRevalidate() {
    const zoom = ui.previewZoom;
    if (!zoom || zoom.scale <= 1) {
      if (zoom) uiResetPreviewZoom();
      return;
    }
    const maxScale = uiPreviewMaxScale();
    if (maxScale <= 1) {
      uiResetPreviewZoom();
      return;
    }
    const geometry = uiPreviewZoomGeometry();
    if (zoom.scale > maxScale) zoom.scale = maxScale;
    uiClampPreviewPan(geometry);
    uiApplyPreviewZoom();
  }

  function uiTogglePreviewZoom() {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return false;
    if (uiPreviewIsNovel()) return false;
    const img = ui.previewImage;
    const canvas = ui.previewCanvas;
    const zoom = ui.previewZoom;
    if (!img || !canvas || !zoom) return false;
    if (zoom.scale > 1) {
      uiResetPreviewZoom();
      return true;
    }
    const maxScale = uiPreviewMaxScale();
    if (!(maxScale > 1.0001)) return false;
    const geometry = uiPreviewZoomGeometry();
    const canvasRect = canvas.getBoundingClientRect();
    zoom.scale = maxScale;
    const width = geometry.baseWidth * maxScale;
    const height = geometry.baseHeight * maxScale;
    zoom.x = canvasRect.left + (canvasRect.width - width) / 2 - geometry.baseLeft;
    zoom.y = canvasRect.top + (canvasRect.height - height) / 2 - geometry.baseTop;
    uiClampPreviewPan(geometry);
    uiApplyPreviewZoom();
    return true;
  }

  function uiSavePreviewItem() {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return false;
    if (uiPreviewIsTemp()) return false;
    const item = uiItemByKey(ui.previewItemId);
    if (!item || item.tempPreview || isLocked(item)) return false;
    manualSavePending([item]);
    return true;
  }

  function uiHandlePreviewWheel(event) {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return;
    if (uiPreviewIsNovel()) { if (event.cancelable) event.preventDefault(); return; }
    const target = event.target;
    if (target instanceof Element && target.closest('.preview-nav')) return;
    if (!event.deltaY) return;
    if (event.cancelable) event.preventDefault();
    const img = ui.previewImage;
    if (!img) return;
    const maxScale = uiPreviewMaxScale();
    const zoom = ui.previewZoom;
    if (maxScale <= 1) {
      if (zoom.scale > 1) uiResetPreviewZoom();
      return;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? Math.max(1, (ui.previewCanvas && ui.previewCanvas.clientHeight) || 600) : 1;
    const factor = Math.exp(-event.deltaY * unit * 0.0015);
    const nextScale = Math.min(maxScale, Math.max(1, zoom.scale * factor));
    if (nextScale <= 1.0001) {
      if (zoom.scale > 1) uiResetPreviewZoom();
      return;
    }
    if (Math.abs(nextScale - zoom.scale) < 1e-4) return;
    const geometry = uiPreviewZoomGeometry();
    const pointerX = event.clientX;
    const pointerY = event.clientY;
    const imageX = (pointerX - geometry.baseLeft - zoom.x) / zoom.scale;
    const imageY = (pointerY - geometry.baseTop - zoom.y) / zoom.scale;
    zoom.scale = nextScale;
    zoom.x = pointerX - geometry.baseLeft - imageX * nextScale;
    zoom.y = pointerY - geometry.baseTop - imageY * nextScale;
    uiClampPreviewPan(geometry);
    uiApplyPreviewZoom();
  }

  function uiHandlePreviewPointerDown(event) {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return;
    if (uiPreviewIsNovel()) return;
    const target = event.target;
    if (target instanceof Element && target.closest('.preview-nav')) return;
    const zoom = ui.previewZoom;
    if (zoom.scale <= 1 || ui.previewZoomDrag) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.cancelable) event.preventDefault();
    ui.previewZoomDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: zoom.x,
      originY: zoom.y,
      geometry: uiPreviewZoomGeometry(),
    };
    if (ui.previewCanvas) {
      ui.previewCanvas.classList.add('is-dragging');
      try { ui.previewCanvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  }

  function uiHandlePreviewPointerMove(event) {
    const drag = ui.previewZoomDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const zoom = ui.previewZoom;
    if (zoom.scale <= 1) {
      uiEndPreviewDrag(event);
      return;
    }
    if (event.cancelable) event.preventDefault();
    zoom.x = drag.originX + (event.clientX - drag.startX);
    zoom.y = drag.originY + (event.clientY - drag.startY);
    uiClampPreviewPan(drag.geometry);
    uiApplyPreviewZoom();
  }

  function uiEndPreviewDrag(event) {
    const drag = ui.previewZoomDrag;
    if (!drag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
    ui.previewZoomDrag = null;
    if (ui.previewCanvas) {
      ui.previewCanvas.classList.remove('is-dragging');
      try { if (ui.previewCanvas.hasPointerCapture(drag.pointerId)) ui.previewCanvas.releasePointerCapture(drag.pointerId); } catch { /* ignore */ }
    }
  }

  function uiPopulatePreview(item) {
    if (!item) return;
    const itemKey = uiItemKey(item);
    const originalUrl = item.url || '';
    const thumbUrl = item.previewUrl || '';
    const sameItem = ui.previewPopulatedKey === itemKey;
    const isNovel = item.type === 'novel';
    let source = '';
    if (isNovel) {
      if (ui.previewObjectUrl) uiReleasePreviewBlob();
      source = thumbUrl || item.thumbnailUrl || originalUrl || '';
      const sameSource = sameItem && ui.previewDisplayedMode === 'novel' && ui.previewDisplayedSource === source;
      if (!sameSource) {
        ui.previewLoadToken += 1;
        const token = ui.previewLoadToken;
        uiClearPreviewPreload();
        uiClearPreviewImageLoad();
        if (!sameItem || ui.previewDisplayedSource !== source) uiResetPreviewZoom();
        ui.previewDisplayedSource = source;
        uiApplyPreviewMode('novel', item);
        if (source) uiTrackPreviewImageLoad(token, source);
        else uiSetPreviewLoading(false);
      }
      ui.previewPopulatedKey = itemKey;
    } else if (item.blob) {
      blobCacheTouch(item);
      if (ui.previewBlobRef !== item.blob || !ui.previewObjectUrl) {
        uiReleasePreviewBlob();
        ui.previewObjectUrl = URL.createObjectURL(item.blob);
        ui.previewBlobRef = item.blob;
      }
      source = ui.previewObjectUrl;
      const sameSource = sameItem && ui.previewDisplayedMode === 'cached' && ui.previewDisplayedSource === source;
      if (!sameSource) {
        ui.previewLoadToken += 1;
        uiClearPreviewPreload();
        uiClearPreviewImageLoad();
        if (!sameItem || ui.previewDisplayedSource !== source) uiResetPreviewZoom();
      }
      uiSetPreviewLoading(false);
      ui.previewPopulatedKey = itemKey;
      ui.previewDisplayedSource = source;
      uiApplyPreviewMode('cached', item);
    } else {
      if (ui.previewObjectUrl) uiReleasePreviewBlob();
      if (originalUrl && thumbUrl && thumbUrl !== originalUrl) {
        const showingOriginal = sameItem && ui.previewDisplayedMode === 'original' && ui.previewDisplayedSource === originalUrl;
        const loadingOriginal = sameItem && ui.previewPreload && ui.previewPreloadTarget === originalUrl && ui.previewDisplayedSource === thumbUrl && ui.previewDisplayedMode === 'thumb';
        if (showingOriginal) {
          source = originalUrl;
          ui.previewPopulatedKey = itemKey;
          uiSetPreviewLoading(false);
          uiApplyPreviewMode('original', item);
        } else if (loadingOriginal) {
          source = thumbUrl;
          ui.previewPopulatedKey = itemKey;
          uiSetPreviewLoading(true);
          uiApplyPreviewMode('thumb', item);
        } else {
          ui.previewLoadToken += 1;
          const token = ui.previewLoadToken;
          uiClearPreviewPreload();
          uiClearPreviewImageLoad();
          if (!sameItem || ui.previewDisplayedSource !== thumbUrl) uiResetPreviewZoom();
          source = thumbUrl;
          ui.previewPopulatedKey = itemKey;
          ui.previewDisplayedSource = thumbUrl;
          uiApplyPreviewMode('thumb', item);
          uiSetPreviewLoading(true);
          const preload = new Image();
          ui.previewPreload = preload;
          ui.previewPreloadTarget = originalUrl;
          preload.onload = () => {
            if (ui.previewLoadToken !== token || ui.previewPreload !== preload) return;
            ui.previewPreload = null;
            ui.previewPreloadTarget = '';
            preload.onload = null;
            preload.onerror = null;
            ui.previewDisplayedSource = originalUrl;
            ui.previewDisplayedMode = 'original';
            uiSetPreviewLoading(false);
            if (ui.previewImage.getAttribute('src') !== originalUrl) ui.previewImage.src = originalUrl;
            uiApplyPreviewMode('original', item);
            uiPreviewZoomRevalidate();
          };
          preload.onerror = () => {
            if (ui.previewLoadToken !== token || ui.previewPreload !== preload) return;
            ui.previewPreload = null;
            ui.previewPreloadTarget = '';
            preload.onload = null;
            preload.onerror = null;
            ui.previewDisplayedSource = thumbUrl;
            ui.previewDisplayedMode = 'thumb';
            uiSetPreviewLoading(false);
            if (ui.previewImage.getAttribute('src') !== thumbUrl) ui.previewImage.src = thumbUrl;
            uiApplyPreviewMode('thumb', item);
          };
          preload.src = originalUrl;
        }
      } else if (originalUrl) {
        source = originalUrl;
        const sameSource = sameItem && ui.previewDisplayedMode === 'original' && ui.previewDisplayedSource === originalUrl;
        if (!sameSource) {
          ui.previewLoadToken += 1;
          const token = ui.previewLoadToken;
          uiClearPreviewPreload();
          uiClearPreviewImageLoad();
          if (!sameItem || ui.previewDisplayedSource !== originalUrl) uiResetPreviewZoom();
          ui.previewDisplayedSource = originalUrl;
          uiApplyPreviewMode('original', item);
          uiTrackPreviewImageLoad(token, originalUrl);
        }
        ui.previewPopulatedKey = itemKey;
      } else {
        source = thumbUrl;
        const sameSource = sameItem && ui.previewDisplayedMode === 'thumb' && ui.previewDisplayedSource === thumbUrl;
        if (!sameSource) {
          ui.previewLoadToken += 1;
          uiClearPreviewPreload();
          uiClearPreviewImageLoad();
          uiSetPreviewLoading(false);
          if (!sameItem || ui.previewDisplayedSource !== thumbUrl) uiResetPreviewZoom();
          ui.previewDisplayedSource = thumbUrl;
          uiApplyPreviewMode('thumb', item);
        }
        ui.previewPopulatedKey = itemKey;
      }
    }
    if (ui.previewImage.getAttribute('src') !== source) ui.previewImage.src = source;
    uiFinishPreviewImageLoadIfReady();
    ui.previewTitle.textContent = item.filename;
    ui.previewTitle.title = item.filename;
    ui.previewTitleMain.textContent = item.title;
    ui.previewTitleMain.title = item.title;
    const displayId = itemDisplayId(item);
    ui.previewMeta.textContent = isNovel
      ? u('previewMetaNovel', { artist: item.artist || u('unknownArtist'), id: displayId })
      : u('previewMeta', { artist: item.artist || u('unknownArtist'), id: displayId, page: item.page, total: item.pageCount });
    const facts = uiItemFacts(item);
    ui.previewFacts.textContent = facts;
    ui.previewFacts.title = facts;
    if (item.tempPreview) {
      ui.previewStatus.hidden = true;
      ui.previewStatus.className = 'preview-status';
      ui.previewStatus.innerHTML = '';
    } else {
      ui.previewStatus.hidden = false;
      const status = uiItemStatus(item);
      ui.previewStatus.className = `preview-status${item.status === 'saved' ? ' is-saved' : item.lastError ? ' is-error' : ''}`;
      ui.previewStatus.innerHTML = `${uiIcon(status.icon, status.spin ? 'is-spinning' : '')}<span>${uiEsc(status.text)}</span>`;
    }
    ui.previewArtwork.href = isNovel
      ? novelPageUrl(novelIdFromKey(item.id))
      : `https://www.pixiv.net/artworks/${encodeURIComponent(String(item.id ?? ''))}`;
    if (isNovel) {
      ui.previewExternal.hidden = true;
      ui.previewExternal.href = '';
    } else {
      ui.previewExternal.hidden = false;
      ui.previewExternal.href = originalUrl || thumbUrl || '';
    }
  }

  function uiPreviewIndex(visible) {
    return visible.findIndex((item) => uiItemKey(item) === ui.previewItemId);
  }

  function uiScrollPreviewThumb(button) {
    const track = ui.previewFilmstripTrack;
    if (!button || !track) return;
    const trackRect = track.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const center = (buttonRect.left - trackRect.left) + track.scrollLeft + buttonRect.width / 2;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const left = Math.max(0, Math.min(maxScroll, center - track.clientWidth / 2));
    const reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof track.scrollTo === 'function' && !reduceMotion) {
      track.scrollTo({ left, behavior: 'smooth' });
    } else {
      track.scrollLeft = left;
    }
  }

  function uiSyncPreviewFilmstrip() {
    const track = ui.previewFilmstripTrack;
    if (!track) return;
    const map = ui.previewThumbMap;
    const previous = ui.previewFilmstripActive;
    const next = (ui.previewItemId && map) ? (map.get(ui.previewItemId) || null) : null;
    if (previous && previous !== next) {
      previous.classList.remove('is-current');
      previous.removeAttribute('aria-current');
      if (previous.tabIndex !== -1) previous.tabIndex = -1;
    }
    if (next) {
      if (!next.classList.contains('is-current')) next.classList.add('is-current');
      if (next.getAttribute('aria-current') !== 'true') next.setAttribute('aria-current', 'true');
      if (next.tabIndex !== 0) next.tabIndex = 0;
    }
    let stop = next;
    if (!stop) {
      const first = track.querySelector('.preview-thumb');
      if (first) {
        if (first.tabIndex !== 0) first.tabIndex = 0;
        stop = first;
      }
    }
    const previousStop = ui.previewFilmstripTabStop;
    if (previousStop && previousStop !== stop && previousStop.isConnected && previousStop.tabIndex !== -1) previousStop.tabIndex = -1;
    ui.previewFilmstripTabStop = stop;
    if (next && next !== previous) uiScrollPreviewThumb(next);
    ui.previewFilmstripActive = next;
  }

  function uiRenderPreviewFilmstrip(visible) {
    const track = ui.previewFilmstripTrack;
    if (!track) return;
    const signature = visible.map((item) => uiItemKey(item)).join('|');
    let hadFocus = false;
    if (ui.previewFilmstripSignature !== signature) {
      hadFocus = Boolean(ui.previewFilmstrip && ui.previewFilmstrip.contains(ui.shadow.activeElement));
      ui.previewFilmstripSignature = signature;
      ui.previewFilmstripActive = null;
      ui.previewFilmstripTabStop = null;
      track.innerHTML = visible.map((item, index) => `
        <button class="preview-thumb" type="button" data-action="preview-jump" data-id="${uiEsc(uiItemKey(item))}" tabindex="-1" aria-label="${uiEsc(u('previewThumbAria', { index: index + 1, title: item.title }))}" title="${uiEsc(item.title)}">
          <img src="${uiEsc(item.previewUrl || item.url)}" alt="" loading="lazy" decoding="async">
        </button>
      `).join('');
      const map = new Map();
      for (const button of track.children) map.set(button.dataset.id, button);
      ui.previewThumbMap = map;
    }
    if (ui.previewFilmstrip) ui.previewFilmstrip.hidden = visible.length === 0;
    uiSyncPreviewFilmstrip();
    if (hadFocus) {
      const replacement = ui.previewFilmstripActive || ui.previewFilmstripTabStop || ui.previewDialog;
      uiFocus(replacement);
    }
  }

  function uiUpdatePreviewNav(visible = uiPreviewVisibleItems()) {
    if (!ui.previewPrev || !ui.previewNext) return;
    const total = visible.length;
    const index = uiPreviewIndex(visible);
    const navigable = total > 1;
    ui.previewPrev.disabled = !navigable;
    ui.previewNext.disabled = !navigable;
    if (ui.previewCounter) {
      ui.previewCounter.hidden = index < 0;
      if (index >= 0) {
        const current = index + 1;
        ui.previewCounter.textContent = u('previewCounter', { index: current, total });
        ui.previewCounter.setAttribute('aria-label', u('previewCounterAria', { index: current, total }));
      }
    }
    uiRenderPreviewFilmstrip(visible);
  }

  function uiSelectPreviewItem(item, options = {}) {
    if (!item) return;
    const previousActive = ui.shadow.activeElement;
    const focusWasThumb = Boolean(previousActive && previousActive.classList && previousActive.classList.contains('preview-thumb'));
    ui.previewItemId = uiItemKey(item);
    uiResetPreviewZoom();
    uiPopulatePreview(item);
    uiUpdatePreviewNav();
    if (options.focusThumb || focusWasThumb) {
      const active = ui.previewFilmstripActive || ui.previewFilmstripTabStop;
      if (active) uiFocus(active);
    }
  }

  function uiStepPreview(delta) {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return;
    const visible = uiPreviewVisibleItems();
    if (!visible.length) return;
    const current = uiPreviewIndex(visible);
    const next = current < 0
      ? (delta > 0 ? 0 : visible.length - 1)
      : (current + delta + visible.length) % visible.length;
    if (next === current) return;
    uiSelectPreviewItem(visible[next]);
  }

  function uiRestoreTempPreviewFocus(target) {
    if (target && target.isConnected && !target.disabled) {
      const entry = Array.from(state.thumbActionItems.values()).find((item) => item.eyeBtn === target);
      if (entry && entry.root && !entry.root.classList.contains('is-visible') && state.thumbActionsEnabled
        && entry.target && entry.target.isConnected && pickerElementVisible(entry.target)) {
        setThumbActionHoverTarget(entry.target);
      }
      uiFocus(target);
      return true;
    }
    const fallback = ui.panelHidden ? ui.launcher : ui.collectBtn;
    if (fallback && fallback.isConnected) {
      uiFocus(fallback);
      return true;
    }
    return false;
  }

  function uiOpenTempPreview(items, opener = null) {
    if (!Array.isArray(items) || !items.length) return false;
    if (ui.previewOverlay && !ui.previewOverlay.hidden && !uiPreviewIsTemp()) return false;
    uiHoverZoomHide();
    if (ui.managerOverlay && !ui.managerOverlay.hidden) uiCloseManager(false);
    ui.tempPreviewItems = items.slice();
    const first = ui.tempPreviewItems[0];
    ui.previewItemId = uiItemKey(first);
    ui.previewReturnFocus = opener || null;
    uiResetPreviewZoom();
    uiPopulatePreview(first);
    ui.previewOverlay.hidden = false;
    ui.previewOverlay.inert = false;
    uiUpdatePreviewNav(ui.tempPreviewItems);
    uiFocus(ui.previewDialog);
    return true;
  }

  function uiOpenPreview(id, opener = null) {
    uiHoverZoomHide();
    const item = uiItemByKey(id);
    if (!item) return;
    if (item.tempPreview) {
      uiOpenTempPreview(ui.tempPreviewItems.slice(), opener);
      return;
    }
    ui.tempPreviewItems = [];
    ui.tempPreviewRequest += 1;
    ui.previewItemId = item.uiKey;
    ui.previewReturnFocus = opener || ui.shadow.activeElement;
    uiResetPreviewZoom();
    uiPopulatePreview(item);
    ui.previewOverlay.hidden = false;
    ui.previewOverlay.inert = false;
    ui.managerOverlay.inert = true;
    uiUpdatePreviewNav();
    uiFocus(ui.previewDialog);
  }

  function uiRefreshPreviewIfOpen() {
    if (!ui.previewOverlay || ui.previewOverlay.hidden || !ui.previewItemId) return;
    const item = uiItemByKey(ui.previewItemId);
    if (!item) {
      uiClosePreview(false);
      return;
    }
    uiPopulatePreview(item);
    uiUpdatePreviewNav();
  }

  function uiClosePreview(restoreFocus = true) {
    if (!ui.previewOverlay || ui.previewOverlay.hidden) return;
    const itemId = ui.previewItemId;
    const wasTemp = uiPreviewIsTemp();
    const target = ui.previewReturnFocus;
    ui.previewOverlay.hidden = true;
    ui.previewItemId = null;
    ui.previewFilmstripSignature = '';
    ui.previewFilmstripActive = null;
    ui.previewFilmstripTabStop = null;
    ui.previewThumbMap = new Map();
    if (ui.previewFilmstripTrack) ui.previewFilmstripTrack.replaceChildren();
    ui.tempPreviewRequest += 1;
    if (wasTemp) {
      ui.tempPreviewItems = [];
    } else {
      ui.managerOverlay.inert = false;
    }
    if (ui.previewObjectUrl) uiReleasePreviewBlob();
    uiClearPreviewPreload();
    uiClearPreviewImageLoad();
    uiSetPreviewLoading(false);
    uiResetPreviewZoom();
    ui.previewPopulatedKey = null;
    ui.previewDisplayedSource = '';
    ui.previewDisplayedMode = '';
    ui.previewLoadToken += 1;
    ui.previewReturnFocus = null;
    if (restoreFocus) {
      if (wasTemp) {
        uiRestoreTempPreviewFocus(target);
      } else if (target && target.isConnected) {
        uiFocus(target);
      } else {
        const fallbackCard = itemId ? ui.shadow.querySelector(`[data-card-id="${itemId}"]`) : null;
        if (fallbackCard) uiExpandCardGroup(fallbackCard);
        const cardButton = fallbackCard ? fallbackCard.querySelector('.media-button') : null;
        uiFocus(cardButton || ui.managerDialog);
      }
    }
  }

  function uiHoverZoomSupported() {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia(HOVER_ZOOM_MEDIA_QUERY).matches;
    } catch {
      return false;
    }
  }

  function uiHoverZoomContextReady() {
    if (!ui.managerOverlay || ui.managerOverlay.hidden || ui.managerOverlay.inert) return false;
    for (const overlay of [ui.previewOverlay, ui.confirmOverlay, ui.settingsOverlay, ui.bookmarkOverlay, ui.idOverlay]) {
      if (overlay && !overlay.hidden) return false;
    }
    return true;
  }

  function uiHoverZoomSources(item) {
    if (!item) return [];
    const pick = (value) => (typeof value === 'string' && value.trim() ? value.trim() : '');
    if (item.type === 'novel') {
      return [pick(item.thumbnailUrl), pick(item.previewUrl)].filter(Boolean);
    }
    return [pick(item.regularUrl), pick(item.previewUrl), pick(item.thumbnailUrl)].filter(Boolean);
  }

  function uiHoverZoomCancelTimer() {
    if (ui.hoverZoomTimer) {
      clearTimeout(ui.hoverZoomTimer);
      ui.hoverZoomTimer = null;
    }
  }

  function uiHoverZoomHide() {
    uiHoverZoomCancelTimer();
    ui.hoverZoomCard = null;
    ui.hoverZoomActiveCard = null;
    ui.hoverZoomCandidates = [];
    ui.hoverZoomCandidateIndex = 0;
    ui.hoverZoomToken += 1;
    if (ui.hoverZoomImg) {
      ui.hoverZoomImg.onload = null;
      ui.hoverZoomImg.onerror = null;
      if (ui.hoverZoomImg.getAttribute('src')) ui.hoverZoomImg.removeAttribute('src');
    }
    if (ui.hoverZoom) {
      ui.hoverZoom.classList.remove('is-open');
      ui.hoverZoom.hidden = true;
      ui.hoverZoom.setAttribute('aria-hidden', 'true');
    }
    ui.hoverZoomVisible = false;
  }

  function uiHoverZoomCardAt(target) {
    if (!(target instanceof Element)) return null;
    const card = target.closest('.art-card[data-card-id]');
    if (!card || !ui.grid || !ui.grid.contains(card)) return null;
    return card;
  }

  function uiHoverZoomPosition() {
    const el = ui.hoverZoom;
    const card = ui.hoverZoomActiveCard;
    if (!el || !card || !card.isConnected) return;
    const vw = Math.max(0, window.innerWidth || document.documentElement.clientWidth || 0);
    const vh = Math.max(0, window.innerHeight || document.documentElement.clientHeight || 0);
    const margin = HOVER_ZOOM_MARGIN;
    const gap = HOVER_ZOOM_GAP;
    const rect = card.getBoundingClientRect();
    const maxAvailable = Math.max(0, vw - margin * 2);
    const preferred = Math.min(HOVER_ZOOM_MAX_WIDTH, Math.max(HOVER_ZOOM_MIN_WIDTH, HOVER_ZOOM_PREFERRED_WIDTH));
    let width = Math.min(preferred, maxAvailable);
    const rightSpace = vw - margin - (rect.right + gap);
    const leftSpace = rect.left - gap - margin;
    let left = margin;
    let side = 'right';
    let origin = 'left center';
    if (rightSpace >= width) {
      left = rect.right + gap;
      side = 'right';
      origin = 'left center';
    } else if (leftSpace >= width) {
      left = rect.left - gap - width;
      side = 'left';
      origin = 'right center';
    } else {
      const preferRight = rightSpace >= leftSpace;
      const sideSpace = preferRight ? rightSpace : leftSpace;
      if (sideSpace >= 220) {
        width = Math.min(width, sideSpace);
        left = preferRight ? rect.right + gap : rect.left - gap - width;
        side = preferRight ? 'right' : 'left';
        origin = preferRight ? 'left center' : 'right center';
      } else {
        width = Math.min(width, maxAvailable);
        left = Math.max(margin, Math.min(Math.max(margin, vw - margin - width), rect.left + (rect.width - width) / 2));
        side = 'overlay';
        origin = 'center center';
      }
    }
    el.style.width = `${Math.round(width)}px`;
    el.style.setProperty('--hover-zoom-origin', origin);
    el.dataset.side = side;
    const height = el.offsetHeight;
    let top = rect.top + (rect.height - height) / 2;
    if (side === 'overlay') {
      const below = rect.bottom + gap;
      const above = rect.top - gap - height;
      if (below + height <= vh - margin) top = below;
      else if (above >= margin) top = above;
    }
    const maxTop = Math.max(margin, vh - margin - height);
    top = Math.max(margin, Math.min(maxTop, top));
    left = Math.max(margin, Math.min(Math.max(margin, vw - margin - width), left));
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  function uiHoverZoomLoadCandidate() {
    const img = ui.hoverZoomImg;
    if (!img) return;
    const src = ui.hoverZoomCandidates[ui.hoverZoomCandidateIndex];
    if (!src) {
      uiHoverZoomHide();
      return;
    }
    const token = ++ui.hoverZoomToken;
    img.onload = () => {
      if (token !== ui.hoverZoomToken || !ui.hoverZoomVisible) return;
      uiHoverZoomPosition();
    };
    img.onerror = () => {
      if (token !== ui.hoverZoomToken || !ui.hoverZoomVisible) return;
      ui.hoverZoomCandidateIndex += 1;
      if (ui.hoverZoomCandidateIndex < ui.hoverZoomCandidates.length) {
        uiHoverZoomLoadCandidate();
      } else {
        uiHoverZoomHide();
      }
    };
    img.src = src;
    if (img.complete && img.naturalWidth > 0) uiHoverZoomPosition();
  }

  function uiHoverZoomShow(card) {
    if (!ui.hoverZoom || !ui.hoverZoomImg) return;
    if (!uiHoverZoomContextReady() || !state.hoverZoomEnabled) return;
    const item = card && (card.__pudItem || uiItemByKey(card.dataset.cardId));
    if (!item) return;
    const sources = uiHoverZoomSources(item);
    if (!sources.length) return;
    ui.hoverZoomActiveCard = card;
    ui.hoverZoomCandidates = sources;
    ui.hoverZoomCandidateIndex = 0;
    const title = item.title || '';
    const artist = item.artist || u('unknownArtist');
    const caption = `${title} · ${artist}`;
    if (ui.hoverZoomCaption) {
      ui.hoverZoomCaption.textContent = caption;
      ui.hoverZoomCaption.title = caption;
    }
    ui.hoverZoom.classList.remove('is-open');
    ui.hoverZoom.hidden = false;
    ui.hoverZoom.setAttribute('aria-hidden', 'true');
    ui.hoverZoomVisible = true;
    uiHoverZoomLoadCandidate();
    uiHoverZoomPosition();
    void ui.hoverZoom.offsetWidth;
    ui.hoverZoom.classList.add('is-open');
  }

  function uiHoverZoomHandlePointerOver(event) {
    if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    if (!uiHoverZoomSupported()) {
      if (ui.hoverZoomTimer || ui.hoverZoomVisible || ui.hoverZoomCard) uiHoverZoomHide();
      return;
    }
    if (!state.hoverZoomEnabled || !uiHoverZoomContextReady()) return;
    const card = uiHoverZoomCardAt(event.target);
    if (!card || ui.hoverZoomCard === card) return;
    uiHoverZoomHide();
    ui.hoverZoomCard = card;
    ui.hoverZoomTimer = setTimeout(() => {
      ui.hoverZoomTimer = null;
      if (ui.hoverZoomCard !== card) return;
      if (!state.hoverZoomEnabled || !uiHoverZoomSupported()) { uiHoverZoomHide(); return; }
      if (!card.isConnected || !ui.grid || !ui.grid.contains(card)) { uiHoverZoomHide(); return; }
      if (!uiHoverZoomContextReady()) { uiHoverZoomHide(); return; }
      uiHoverZoomShow(card);
    }, HOVER_ZOOM_DELAY_MS);
  }

  function uiHoverZoomHandlePointerOut(event) {
    const card = uiHoverZoomCardAt(event.target);
    if (!card) return;
    const related = event.relatedTarget;
    if (related && card.contains(related)) return;
    if (ui.hoverZoomCard === card || ui.hoverZoomActiveCard === card) uiHoverZoomHide();
  }

  function uiHoverZoomHandlePointerDown() {
    if (ui.hoverZoomTimer || ui.hoverZoomVisible || ui.hoverZoomCard) uiHoverZoomHide();
  }

  function uiHoverZoomHandleScroll() {
    if (ui.hoverZoomTimer || ui.hoverZoomVisible || ui.hoverZoomCard) uiHoverZoomHide();
  }

  function uiHoverZoomHandleResize() {
    if (ui.hoverZoomTimer || ui.hoverZoomVisible || ui.hoverZoomCard) {
      if (!state.hoverZoomEnabled || !uiHoverZoomSupported() || !uiHoverZoomContextReady()) { uiHoverZoomHide(); return; }
      const card = ui.hoverZoomActiveCard || ui.hoverZoomCard;
      if (!card || !card.isConnected || !ui.grid || !ui.grid.contains(card)) { uiHoverZoomHide(); return; }
      if (ui.hoverZoomVisible) uiHoverZoomPosition();
    }
  }

  function uiHoverZoomRevalidate() {
    if (!ui.hoverZoomCard && !ui.hoverZoomVisible && !ui.hoverZoomTimer) return;
    const active = ui.hoverZoomActiveCard;
    const hovered = ui.hoverZoomCard;
    if (active && (!active.isConnected || !ui.grid || !ui.grid.contains(active))) { uiHoverZoomHide(); return; }
    if (hovered && (!hovered.isConnected || !ui.grid || !ui.grid.contains(hovered))) uiHoverZoomHide();
  }

  function uiOpenDeleteConfirm(items, kind, opener = null) {
    const removable = items.filter((item) => item && !isLocked(item));
    if (!removable.length) return;
    uiHoverZoomHide();
    ui.confirmItems = removable;
    ui.confirmKind = kind;
    ui.confirmReturnFocus = opener || ui.shadow.activeElement;
    uiApplyConfirmCopy();
    ui.confirmOverlay.hidden = false;
    ui.managerOverlay.inert = true;
    uiFocus(ui.confirmCancel);
    uiAnnounce(ui.confirmTitle.textContent);
  }

  function uiOpenHistoryClearConfirm(opener = null) {
    if (!state.downloadHistory.size) return;
    uiHoverZoomHide();
    ui.confirmItems = [];
    ui.confirmKind = 'history';
    ui.confirmReturnFocus = opener || ui.shadow.activeElement;
    uiApplyConfirmCopy();
    ui.confirmOverlay.hidden = false;
    if (ui.settingsOverlay && !ui.settingsOverlay.hidden) ui.settingsOverlay.inert = true;
    else ui.managerOverlay.inert = true;
    uiFocus(ui.confirmCancel);
    uiAnnounce(ui.confirmTitle.textContent);
  }

  function uiCloseConfirm(restoreFocus = true) {
    if (!ui.confirmOverlay || ui.confirmOverlay.hidden) return;
    const kind = ui.confirmKind;
    ui.confirmOverlay.hidden = true;
    ui.confirmItems = [];
    ui.confirmKind = null;
    if (kind === 'history') {
      if (ui.settingsOverlay && !ui.settingsOverlay.hidden) ui.settingsOverlay.inert = false;
      else ui.managerOverlay.inert = false;
    } else {
      ui.managerOverlay.inert = false;
    }
    const target = ui.confirmReturnFocus;
    ui.confirmReturnFocus = null;
    if (restoreFocus) {
      if (target && target.isConnected) uiFocus(target);
      else uiFocus(kind === 'history' ? ui.settingsDialog : ui.managerDialog);
    }
  }

  function uiConfirmDelete() {
    if (ui.confirmKind === 'history') {
      uiCloseConfirm(false);
      clearDownloadHistory();
      uiFocus(ui.settingsOverlay && !ui.settingsOverlay.hidden ? ui.settingsDialog : ui.managerDialog);
      uiAnnounce(u('historyCleared'));
      return;
    }
    if (!ui.confirmItems.length) return;
    const items = ui.confirmItems.slice();
    const kind = ui.confirmKind;
    uiCloseConfirm(false);
    const singleSaved = items.length === 1 && items[0].status === 'saved';
    for (const item of items) removeReviewItem(item, { deferRender: true, silent: true });
    if (items.length > 1) log(t('logRemovedBatch', { n: items.length }), 'info');
    else if (items.length === 1) log(t(singleSaved ? 'logRemovedSaved' : 'logRemovedPending', { name: items[0].filename }), 'info');
    uiFocus(ui.managerDialog);
    uiAnnounce(kind === 'batch' ? u('recordsRemoved', { n: items.length }) : u('recordRemoved'));
    uiRefreshFromState();
  }

  function uiRequestDeleteSelected() {
    const selected = getFilteredReviewItems().filter((item) => item.selected && !isLocked(item));
    if (selected.length) uiOpenDeleteConfirm(selected, 'batch', ui.batchDeleteButton);
  }

  function uiResetAdvancedFilters() {
    state.reviewAdvancedFilters = uiDefaultAdvancedFilters();
    persistSettings();
    uiSyncFilterControls();
    log(t('logFiltersReset'), 'info');
    uiRenderManager();
  }

  function uiTogglePause() {
    state.paused = !state.paused;
    log(t(state.paused ? 'pausedLog' : 'resumedLog'), 'info');
    uiRefreshFromState();
    if (!state.paused) pump();
    uiFocus(ui.taskZone.querySelector('[data-action="toggle-pause"]'));
  }

  function uiSetPanelHidden(hidden) {
    ui.panelHidden = hidden;
    if (hidden) {
      if (ui.panelDrag) uiCancelPanelDrag();
      uiCancelPanelSnap(false);
      uiResetPanelInlineStyles();
      uiApplyPanelCorner();
    }
    if (hidden && ui.settingsOpen) uiCloseSettings(false);
    if (hidden && ui.idOverlay && !ui.idOverlay.hidden) uiCloseIdDialog(false);
    uiRenderMainActions();
    uiFocus(hidden ? ui.launcher : ui.collectBtn);
  }

  function hotkeyPlatformIsMac() {
    let platform = '';
    try { platform = String(navigator.platform || ''); } catch { platform = ''; }
    if (!platform) {
      try { platform = String((navigator.userAgentData && navigator.userAgentData.platform) || ''); } catch { platform = ''; }
    }
    if (platform) return /mac|iphone|ipad|ipod/i.test(platform);
    try { return /macintosh|mac os x/i.test(String(navigator.userAgent || '')); } catch { return false; }
  }

  function hotkeyDisplayKey() {
    return hotkeyPlatformIsMac() ? '⌥P' : 'Alt+P';
  }

  function pickerHotkeyCodeAllowed(code) {
    if (typeof code !== 'string' || !code) return false;
    if (PICKER_HOTKEY_MODIFIER_CODES.has(code)) return false;
    if (/^Key[A-Z]$/.test(code)) return true;
    if (/^Digit[0-9]$/.test(code)) return true;
    if (/^Numpad[0-9]$/.test(code)) return true;
    if (PICKER_HOTKEY_FUNCTION_RE.test(code)) return true;
    return PICKER_HOTKEY_NAMED_CODES.has(code);
  }

  function pickerHotkeyCanonical(modifiers, code) {
    const mods = PICKER_HOTKEY_MODIFIER_ORDER.filter((name) => modifiers.includes(name));
    return [...mods, code].join('+');
  }

  function normalizePickerHotkey(value) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 80) return null;
    const parts = trimmed.split('+');
    if (parts.length > PICKER_HOTKEY_MODIFIER_ORDER.length + 1) return null;
    const code = parts[parts.length - 1];
    const mods = parts.slice(0, -1);
    if (!pickerHotkeyCodeAllowed(code)) return null;
    if (mods.some((name) => !PICKER_HOTKEY_MODIFIER_ORDER.includes(name))) return null;
    if (new Set(mods).size !== mods.length) return null;
    if (!PICKER_HOTKEY_FUNCTION_RE.test(code) && mods.length === 0) return null;
    const canonical = pickerHotkeyCanonical(mods, code);
    if (canonical === PANEL_HOTKEY) return null;
    return canonical;
  }

  function pickerHotkeyFromKeyboardEvent(event) {
    const code = typeof event.code === 'string' ? event.code : '';
    if (!pickerHotkeyCodeAllowed(code)) return null;
    const mods = [];
    if (event.altKey) mods.push('Alt');
    if (event.ctrlKey) mods.push('Ctrl');
    if (event.metaKey) mods.push('Meta');
    if (event.shiftKey) mods.push('Shift');
    if (!PICKER_HOTKEY_FUNCTION_RE.test(code) && mods.length === 0) return null;
    return [...mods, code].join('+');
  }

  function pickerHotkeyKeyLabel(code, mac) {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad[0-9]$/.test(code)) return 'Num' + code.slice(6);
    if (PICKER_HOTKEY_FUNCTION_RE.test(code)) return code;
    const macLabels = {
      Space: 'Space', Enter: '↩', Backspace: '⌫', Delete: '⌦', Tab: '⇥',
      ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
      Minus: '−', Equal: '=', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`',
      BracketLeft: '[', BracketRight: ']',
    };
    const labels = {
      Space: 'Space', Enter: 'Enter', Backspace: 'Backspace', Delete: 'Delete', Tab: 'Tab',
      ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
      Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
      Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`',
      BracketLeft: '[', BracketRight: ']',
      IntlBackslash: '\\', IntlRo: '\\', IntlYen: '¥',
      NumpadAdd: 'Num+', NumpadSubtract: 'Num-', NumpadMultiply: 'Num*', NumpadDivide: 'Num/', NumpadDecimal: 'Num.', NumpadEnter: 'NumEnter', NumpadEqual: 'Num=',
      PrintScreen: 'PrtSc', Pause: 'Pause', ContextMenu: 'Menu',
    };
    if (mac && macLabels[code]) return macLabels[code];
    return labels[code] || code;
  }

  function pickerHotkeyDisplay(canonical = state.pickerHotkey) {
    const normalized = normalizePickerHotkey(canonical) || DEFAULT_PICKER_HOTKEY;
    const parts = normalized.split('+');
    const code = parts[parts.length - 1];
    const mods = parts.slice(0, -1);
    const mac = hotkeyPlatformIsMac();
    const keyLabel = pickerHotkeyKeyLabel(code, mac);
    if (mac) {
      const symbols = { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Meta: '⌘' };
      const macOrder = ['Ctrl', 'Alt', 'Shift', 'Meta'];
      return macOrder.filter((name) => mods.includes(name)).map((name) => symbols[name]).join('') + keyLabel;
    }
    return [...mods, keyLabel].join('+');
  }

  function uiViewportSize() {
    const root = document.documentElement;
    const width = Math.max(0, Number(root && root.clientWidth) || window.innerWidth || 0);
    const height = Math.max(0, Number(root && root.clientHeight) || window.innerHeight || 0);
    return { width, height };
  }

  function uiPrefersReducedMotion() {
    try {
      return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }

  function uiIsNarrowViewport() {
    try {
      if (typeof window.matchMedia === 'function' && window.matchMedia(`(max-width: ${PANEL_NARROW_MAX_WIDTH}px)`).matches) return true;
    } catch { /* ignore */ }
    return window.innerWidth <= PANEL_NARROW_MAX_WIDTH;
  }

  function uiApplyPanelCorner(corner = state.panelCorner) {
    const value = PANEL_CORNER_VALUES.includes(corner) ? corner : DEFAULT_PANEL_CORNER;
    if (state.panelCorner !== value) state.panelCorner = value;
    if (ui.panel && ui.panel.dataset.corner !== value) ui.panel.dataset.corner = value;
    if (ui.launcher && ui.launcher.dataset.corner !== value) ui.launcher.dataset.corner = value;
  }

  function uiResetPanelInlineStyles() {
    if (!ui.panel) return;
    ui.panel.style.left = '';
    ui.panel.style.top = '';
    ui.panel.style.right = '';
    ui.panel.style.bottom = '';
    ui.panel.style.transform = '';
    ui.panel.classList.remove('is-dragging', 'is-snapping');
  }

  function uiCancelPanelSnap(clearStyles = false) {
    if (ui.panelSnap) {
      if (ui.panelSnap.raf) cancelAnimationFrame(ui.panelSnap.raf);
      ui.panelSnap = null;
    }
    if (ui.panel) ui.panel.classList.remove('is-snapping');
    if (clearStyles) uiResetPanelInlineStyles();
  }

  function uiSetPanelDragCursor(active, drag) {
    try {
      if (active) {
        drag.cursorPrev = document.documentElement.style.cursor;
        document.documentElement.style.cursor = 'grabbing';
      } else if (drag && drag.cursorPrev !== undefined) {
        document.documentElement.style.cursor = drag.cursorPrev;
      }
    } catch { /* ignore */ }
  }

  function uiCancelPanelDrag() {
    const drag = ui.panelDrag;
    if (!drag) return;
    if (drag.raf) cancelAnimationFrame(drag.raf);
    drag.raf = 0;
    ui.panelDrag = null;
    uiSetPanelDragCursor(false, drag);
    try {
      if (drag.header && typeof drag.header.hasPointerCapture === 'function' && drag.header.hasPointerCapture(drag.pointerId)) {
        drag.header.releasePointerCapture(drag.pointerId);
      }
    } catch { /* ignore */ }
    if (drag.panel) drag.panel.classList.remove('is-dragging');
  }

  function uiPanelDragClamp(drag, clientX, clientY) {
    const viewport = uiViewportSize();
    const maxX = Math.max(0, viewport.width - drag.width);
    const maxY = Math.max(0, viewport.height - drag.height);
    const x = Math.min(maxX, Math.max(0, clientX - drag.grabX));
    const y = Math.min(maxY, Math.max(0, clientY - drag.grabY));
    return { x, y };
  }

  function uiPanelDragApply(drag) {
    const pos = uiPanelDragClamp(drag, drag.clientX, drag.clientY);
    drag.x = pos.x;
    drag.y = pos.y;
    drag.panel.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
  }

  function uiPanelDragFrame() {
    const drag = ui.panelDrag;
    if (!drag) return;
    drag.raf = 0;
    uiPanelDragApply(drag);
  }

  function uiPanelHeaderPointerDown(event) {
    if (!ui.panel || !ui.panelHeader) return;
    if (uiIsNarrowViewport()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('button, a, input, select, textarea, label, [role="button"], [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]')) return;
    if (ui.panelDrag) return;
    uiCancelPanelSnap(false);
    const panel = ui.panel;
    const rect = panel.getBoundingClientRect();
    const startX = rect.left;
    const startY = rect.top;
    panel.classList.remove('is-snapping');
    panel.style.left = '0px';
    panel.style.top = '0px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
    const drag = {
      pointerId: event.pointerId,
      header: ui.panelHeader,
      panel,
      grabX: event.clientX - startX,
      grabY: event.clientY - startY,
      x: startX,
      y: startY,
      width: rect.width,
      height: rect.height,
      clientX: event.clientX,
      clientY: event.clientY,
      startClientX: event.clientX,
      startClientY: event.clientY,
      raf: 0,
      moved: false,
      samples: [{ t: performance.now(), x: event.clientX, y: event.clientY }],
    };
    ui.panelDrag = drag;
    ui.panelDragClickSuppressUntil = 0;
    panel.classList.add('is-dragging');
    try { ui.panelHeader.setPointerCapture(event.pointerId); } catch { /* synthetic events may not have an active pointer */ }
    uiSetPanelDragCursor(true, drag);
    if (event.cancelable) event.preventDefault();
  }

  function uiPanelHeaderPointerMove(event) {
    const drag = ui.panelDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.clientX = event.clientX;
    drag.clientY = event.clientY;
    if (Math.abs(event.clientX - drag.startClientX) > 2 || Math.abs(event.clientY - drag.startClientY) > 2) drag.moved = true;
    drag.samples.push({ t: performance.now(), x: event.clientX, y: event.clientY });
    while (drag.samples.length > 8) drag.samples.shift();
    if (!drag.raf) drag.raf = requestAnimationFrame(uiPanelDragFrame);
    if (event.cancelable) event.preventDefault();
  }

  function uiPanelReleaseVelocity(drag) {
    const samples = drag.samples || [];
    if (samples.length < 2) return { vx: 0, vy: 0 };
    const now = performance.now();
    const last = samples[samples.length - 1];
    if (now - last.t > 100) return { vx: 0, vy: 0 };
    let first = last;
    for (let i = samples.length - 2; i >= 0; i -= 1) {
      if (last.t - samples[i].t <= 120) first = samples[i];
      else break;
    }
    const dt = (last.t - first.t) / 1000;
    if (dt < 0.004) return { vx: 0, vy: 0 };
    const clampV = (v) => Math.max(-PANEL_MAX_RELEASE_VELOCITY, Math.min(PANEL_MAX_RELEASE_VELOCITY, v));
    return { vx: clampV((last.x - first.x) / dt), vy: clampV((last.y - first.y) / dt) };
  }

  function uiNearestPanelCorner(x, y, width, height, vw, vh) {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const leftCenter = PANEL_EDGE_MARGIN + width / 2;
    const rightCenter = vw - PANEL_EDGE_MARGIN - width / 2;
    const topCenter = PANEL_EDGE_MARGIN + height / 2;
    const bottomCenter = vh - PANEL_EDGE_MARGIN - height / 2;
    const candidates = [
      ['tl', leftCenter, topCenter],
      ['tr', rightCenter, topCenter],
      ['bl', leftCenter, bottomCenter],
      ['br', rightCenter, bottomCenter],
    ];
    let best = DEFAULT_PANEL_CORNER;
    let bestDist = Infinity;
    for (const [corner, ccx, ccy] of candidates) {
      const dx = cx - ccx;
      const dy = cy - ccy;
      const dist = dx * dx + dy * dy;
      if (dist < bestDist) { bestDist = dist; best = corner; }
    }
    return best;
  }

  function uiPanelCornerTarget(corner, width, height, vw, vh) {
    const maxX = Math.max(0, vw - width);
    const maxY = Math.max(0, vh - height);
    const left = Math.min(maxX, PANEL_EDGE_MARGIN);
    const right = Math.min(maxX, Math.max(0, vw - PANEL_EDGE_MARGIN - width));
    const top = Math.min(maxY, PANEL_EDGE_MARGIN);
    const bottom = Math.min(maxY, Math.max(0, vh - PANEL_EDGE_MARGIN - height));
    return {
      x: corner === 'tl' || corner === 'bl' ? left : right,
      y: corner === 'tl' || corner === 'tr' ? top : bottom,
    };
  }

  function uiAnimatePanelSnap(panel, fromX, fromY, toX, toY, vx, vy, width, height, onDone) {
    const omega = (2 * Math.PI) / PANEL_SNAP_RESPONSE;
    const dx0 = fromX - toX;
    const dy0 = fromY - toY;
    const bx = vx + omega * dx0;
    const by = vy + omega * dy0;
    const start = performance.now();
    const token = {};
    const settle = () => {
      if (ui.panelSnap && ui.panelSnap.token === token) ui.panelSnap = null;
      panel.classList.remove('is-snapping');
      panel.style.transform = `translate3d(${toX}px, ${toY}px, 0)`;
      onDone();
    };
    const tick = () => {
      if (!ui.panelSnap || ui.panelSnap.token !== token) return;
      const t = Math.max(0, (performance.now() - start) / 1000);
      const decay = Math.exp(-omega * t);
      const ax = (dx0 + bx * t) * decay;
      const ay = (dy0 + by * t) * decay;
      const vdx = (vx - omega * bx * t) * decay;
      const vdy = (vy - omega * by * t) * decay;
      if ((Math.abs(ax) < 0.5 && Math.abs(ay) < 0.5 && Math.abs(vdx) < 8 && Math.abs(vdy) < 8) || t * 1000 > PANEL_SNAP_MAX_MS) {
        settle();
        return;
      }
      const viewport = uiViewportSize();
      const maxX = Math.max(0, viewport.width - width);
      const maxY = Math.max(0, viewport.height - height);
      const px = Math.min(maxX, Math.max(0, toX + ax));
      const py = Math.min(maxY, Math.max(0, toY + ay));
      panel.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      ui.panelSnap.raf = requestAnimationFrame(tick);
    };
    ui.panelSnap = { token, raf: requestAnimationFrame(tick) };
  }

  function uiFinishPanelDrag(drag, allowSnap = true) {
    if (!drag) return;
    if (drag.raf) cancelAnimationFrame(drag.raf);
    drag.raf = 0;
    if (ui.panelDrag === drag) ui.panelDrag = null;
    if (drag.moved) ui.panelDragClickSuppressUntil = performance.now() + 300;
    uiSetPanelDragCursor(false, drag);
    try {
      if (drag.header && typeof drag.header.hasPointerCapture === 'function' && drag.header.hasPointerCapture(drag.pointerId)) {
        drag.header.releasePointerCapture(drag.pointerId);
      }
    } catch { /* ignore */ }
    drag.panel.classList.remove('is-dragging');
    const panel = drag.panel;
    if (!allowSnap) {
      uiResetPanelInlineStyles();
      uiApplyPanelCorner();
      return;
    }
    const viewport = uiViewportSize();
    const previousCorner = state.panelCorner;
    const corner = uiNearestPanelCorner(drag.x, drag.y, drag.width, drag.height, viewport.width, viewport.height);
    if (!drag.moved && corner === previousCorner) {
      uiResetPanelInlineStyles();
      uiApplyPanelCorner(corner);
      return;
    }
    const target = uiPanelCornerTarget(corner, drag.width, drag.height, viewport.width, viewport.height);
    const velocity = uiPanelReleaseVelocity(drag);
    state.panelCorner = corner;
    persistSettings();
    uiApplyPanelCorner(corner);
    if (uiPrefersReducedMotion()) {
      uiResetPanelInlineStyles();
      return;
    }
    panel.classList.add('is-snapping');
    uiAnimatePanelSnap(panel, drag.x, drag.y, target.x, target.y, velocity.vx, velocity.vy, drag.width, drag.height, () => {
      if (ui.panelDrag) return;
      if (ui.panel !== panel) return;
      uiResetPanelInlineStyles();
      uiApplyPanelCorner(corner);
    });
  }

  function uiPanelHeaderPointerUp(event) {
    const drag = ui.panelDrag;
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    if (event && typeof event.clientX === 'number') {
      drag.clientX = event.clientX;
      drag.clientY = event.clientY;
      drag.samples.push({ t: performance.now(), x: event.clientX, y: event.clientY });
      while (drag.samples.length > 8) drag.samples.shift();
    }
    uiPanelDragApply(drag);
    uiFinishPanelDrag(drag, true);
  }

  function uiPanelHeaderPointerCancel(event) {
    const drag = ui.panelDrag;
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    uiPanelDragApply(drag);
    uiFinishPanelDrag(drag, true);
  }

  function uiPanelHeaderLostCapture(event) {
    const drag = ui.panelDrag;
    if (!drag || (event && event.pointerId !== drag.pointerId)) return;
    uiPanelDragApply(drag);
    uiFinishPanelDrag(drag, true);
  }

  function uiHandleDragClickCapture(event) {
    if (ui.panelDrag) {
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (ui.panelDragClickSuppressUntil && performance.now() < ui.panelDragClickSuppressUntil) {
      ui.panelDragClickSuppressUntil = 0;
      if (event.cancelable) event.preventDefault();
      event.stopPropagation();
    }
  }

  function uiHandleWindowResize() {
    if (!ui.panel) return;
    if (uiIsNarrowViewport()) {
      if (ui.panelDrag) uiCancelPanelDrag();
      uiCancelPanelSnap(false);
      uiResetPanelInlineStyles();
      uiApplyPanelCorner();
      return;
    }
    if (ui.panelDrag) {
      const drag = ui.panelDrag;
      const rect = ui.panel.getBoundingClientRect();
      drag.width = rect.width;
      drag.height = rect.height;
      uiPanelDragApply(drag);
      return;
    }
    if (ui.panelSnap) {
      uiCancelPanelSnap(false);
      uiResetPanelInlineStyles();
      uiApplyPanelCorner();
      return;
    }
    const rect = ui.panel.getBoundingClientRect();
    const viewport = uiViewportSize();
    const outOfBounds = rect.left < -0.5 || rect.top < -0.5 || rect.right > viewport.width + 0.5 || rect.bottom > viewport.height + 0.5;
    if (outOfBounds) {
      uiResetPanelInlineStyles();
      uiApplyPanelCorner();
    }
    uiApplyPanelCorner();
  }

  function uiBindPanelDrag() {
    if (!ui.panel || !ui.panelHeader) return;
    ui.panelHeader.addEventListener('pointerdown', uiPanelHeaderPointerDown);
    ui.panelHeader.addEventListener('pointermove', uiPanelHeaderPointerMove);
    ui.panelHeader.addEventListener('pointerup', uiPanelHeaderPointerUp);
    ui.panelHeader.addEventListener('pointercancel', uiPanelHeaderPointerCancel);
    ui.panelHeader.addEventListener('lostpointercapture', uiPanelHeaderLostCapture);
    ui.panel.addEventListener('dragstart', (event) => event.preventDefault());
  }

  function deepActiveElement() {
    let active = document.activeElement;
    while (active && active.shadowRoot && active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
    return active;
  }

  function uiHandleHotkeyKeydown(event) {
    if (ui.pickerHotkeyRecording) return;
    if (state.hotkeyEnabled === false) return;
    if (event.code !== 'KeyP' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.repeat) return;
    if (!ui.panel || !ui.confirmOverlay) return;
    if (uiTopOpenLayer()) return;
    if (uiIsEditableTarget(deepActiveElement())) return;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    for (const node of path) {
      if (node && typeof Element !== 'undefined' && node instanceof Element && uiIsEditableTarget(node)) return;
    }
    event.preventDefault();
    event.stopPropagation();
    uiSetPanelHidden(!ui.panelHidden);
  }

  let panelHotkeyBound = false;
  function uiBindPanelHotkey() {
    if (panelHotkeyBound) return;
    panelHotkeyBound = true;
    window.addEventListener('keydown', uiHandleHotkeyKeydown, true);
    document.addEventListener('keydown', uiHandleHotkeyKeydown, true);
  }

  function uiSyncPickerHotkeyControl() {
    if (!ui.pickerHotkeyBtn) return;
    const recording = Boolean(ui.pickerHotkeyRecording);
    const display = pickerHotkeyDisplay(state.pickerHotkey);
    const label = recording ? u('pickerHotkeyRecord') : display;
    if (ui.pickerHotkeyBtn.textContent !== label) ui.pickerHotkeyBtn.textContent = label;
    ui.pickerHotkeyBtn.classList.toggle('is-recording', recording);
    ui.pickerHotkeyBtn.dataset.recording = recording ? 'true' : 'false';
    uiSetAttr(ui.pickerHotkeyBtn, 'aria-label', recording ? u('pickerHotkeyRecordingAria') : u('pickerHotkeyAria', { key: display }));
    if (ui.pickerHotkeyHelp) uiSetText(ui.pickerHotkeyHelp, u('pickerHotkeyHelp', { key: display }));
    if (ui.pickerHotkeyReset) uiSetAttr(ui.pickerHotkeyReset, 'aria-label', u('pickerHotkeyResetAria', { key: pickerHotkeyDisplay(DEFAULT_PICKER_HOTKEY) }));
    if (ui.pickerHotkeyError && !ui.pickerHotkeyError.hidden) {
      uiShowPickerHotkeyError(ui.pickerHotkeyError.dataset.kind || 'modifier');
    }
  }

  function uiClearPickerHotkeyError() {
    if (!ui.pickerHotkeyError) return;
    ui.pickerHotkeyError.hidden = true;
    ui.pickerHotkeyError.textContent = '';
    delete ui.pickerHotkeyError.dataset.kind;
  }

  function uiShowPickerHotkeyError(kind) {
    if (!ui.pickerHotkeyError) return;
    const normalized = kind === 'conflict' ? 'conflict' : 'modifier';
    const message = normalized === 'conflict'
      ? u('pickerHotkeyErrorConflict', { key: hotkeyDisplayKey() })
      : u('pickerHotkeyErrorModifier');
    ui.pickerHotkeyError.dataset.kind = normalized;
    if (ui.pickerHotkeyError.textContent !== message) ui.pickerHotkeyError.textContent = message;
    ui.pickerHotkeyError.hidden = false;
  }

  function uiStartPickerHotkeyRecording() {
    if (!ui.pickerHotkeyBtn) return;
    ui.pickerHotkeyRecording = true;
    ui.pickerHotkeyChordUsed = false;
    uiClearPickerHotkeyError();
    uiSyncPickerHotkeyControl();
    uiFocus(ui.pickerHotkeyBtn);
  }

  function uiCancelPickerHotkeyRecording({ restoreFocus = false } = {}) {
    if (!ui.pickerHotkeyRecording) return;
    ui.pickerHotkeyRecording = false;
    ui.pickerHotkeyChordUsed = false;
    uiClearPickerHotkeyError();
    uiSyncPickerHotkeyControl();
    if (restoreFocus && ui.pickerHotkeyBtn && ui.pickerHotkeyBtn.isConnected) uiFocus(ui.pickerHotkeyBtn);
  }

  function uiResetPickerHotkeyRecording() {
    ui.pickerHotkeyRecording = false;
    ui.pickerHotkeyChordUsed = false;
    if (ui.pickerHotkeyError) {
      ui.pickerHotkeyError.hidden = true;
      ui.pickerHotkeyError.textContent = '';
      delete ui.pickerHotkeyError.dataset.kind;
    }
  }

  function uiTogglePickerHotkeyRecording() {
    if (ui.pickerHotkeyRecording) uiCancelPickerHotkeyRecording({ restoreFocus: true });
    else uiStartPickerHotkeyRecording();
  }

  function uiApplyPickerHotkey(canonical) {
    const next = normalizePickerHotkey(canonical) || DEFAULT_PICKER_HOTKEY;
    state.pickerHotkey = next;
    ui.pickerHotkeyRecording = false;
    ui.pickerHotkeyChordUsed = false;
    uiClearPickerHotkeyError();
    persistSettings();
    uiSyncPickerHotkeyControl();
    if (ui.pickerHotkeyBtn && ui.pickerHotkeyBtn.isConnected) uiFocus(ui.pickerHotkeyBtn);
  }

  function uiResetPickerHotkey() {
    if (ui.pickerHotkeyRecording) uiCancelPickerHotkeyRecording();
    state.pickerHotkey = DEFAULT_PICKER_HOTKEY;
    uiClearPickerHotkeyError();
    persistSettings();
    uiSyncPickerHotkeyControl();
  }

  function uiHandlePickerHotkeyKeydown(event) {
    if (ui.pickerHotkeyRecording) return;
    if (event.repeat) return;
    const canonical = pickerHotkeyFromKeyboardEvent(event);
    if (!canonical || canonical !== state.pickerHotkey) return;
    if (!ui.panel || !ui.confirmOverlay) return;
    if (uiTopOpenLayer()) return;
    if (uiIsEditableTarget(deepActiveElement())) return;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    for (const node of path) {
      if (node && typeof Element !== 'undefined' && node instanceof Element && uiIsEditableTarget(node)) return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
    setPickerActive(!state.pickerActive);
  }

  function uiHandlePickerHotkeyRecordKeydown(event) {
    if (!ui.pickerHotkeyRecording) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
    if (event.repeat) return;
    const code = typeof event.code === 'string' ? event.code : '';
    if (code === 'Escape' || event.key === 'Escape') {
      uiCancelPickerHotkeyRecording({ restoreFocus: true });
      return;
    }
    if (PICKER_HOTKEY_MODIFIER_CODES.has(code)) return;
    ui.pickerHotkeyChordUsed = true;
    const candidate = pickerHotkeyFromKeyboardEvent(event);
    if (!candidate) {
      uiShowPickerHotkeyError('modifier');
      return;
    }
    if (candidate === PANEL_HOTKEY) {
      uiShowPickerHotkeyError('conflict');
      return;
    }
    uiApplyPickerHotkey(candidate);
  }

  function uiHandlePickerHotkeyRecordKeyup(event) {
    if (!ui.pickerHotkeyRecording) return;
    const code = typeof event.code === 'string' ? event.code : '';
    const anyHeld = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (!PICKER_HOTKEY_MODIFIER_CODES.has(code)) {
      if (!anyHeld) ui.pickerHotkeyChordUsed = false;
      return;
    }
    if (anyHeld) return;
    const chordUsed = ui.pickerHotkeyChordUsed;
    ui.pickerHotkeyChordUsed = false;
    if (!chordUsed) uiShowPickerHotkeyError('modifier');
  }

  function uiHandlePickerHotkeyDismiss(event) {
    if (!ui.pickerHotkeyRecording) return;
    const btn = ui.pickerHotkeyBtn;
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (btn && (event.target === btn || path.includes(btn))) return;
    uiCancelPickerHotkeyRecording();
  }

  function uiHandlePickerHotkeyFocusOut(event) {
    if (!ui.pickerHotkeyRecording) return;
    if (event.relatedTarget && event.relatedTarget === ui.pickerHotkeyBtn) return;
    uiCancelPickerHotkeyRecording();
  }

  function uiHandlePickerHotkeyButtonBlur() {
    if (ui.pickerHotkeyRecording) uiCancelPickerHotkeyRecording();
  }

  function uiHandlePickerHotkeyWindowBlur() {
    if (ui.pickerHotkeyRecording) uiCancelPickerHotkeyRecording();
  }

  let pickerHotkeyBound = false;
  function uiBindPickerHotkey() {
    if (pickerHotkeyBound) return;
    pickerHotkeyBound = true;
    window.addEventListener('keydown', uiHandlePickerHotkeyKeydown, true);
    document.addEventListener('keydown', uiHandlePickerHotkeyKeydown, true);
    window.addEventListener('keydown', uiHandlePickerHotkeyRecordKeydown, true);
    document.addEventListener('keydown', uiHandlePickerHotkeyRecordKeydown, true);
    window.addEventListener('keyup', uiHandlePickerHotkeyRecordKeyup, true);
    document.addEventListener('pointerdown', uiHandlePickerHotkeyDismiss, true);
    document.addEventListener('click', uiHandlePickerHotkeyDismiss, true);
    document.addEventListener('focusout', uiHandlePickerHotkeyFocusOut, true);
    window.addEventListener('blur', uiHandlePickerHotkeyWindowBlur);
  }

  let panelViewportBound = false;
  function uiBindPanelViewport() {
    if (panelViewportBound) return;
    panelViewportBound = true;
    window.addEventListener('resize', uiHandleWindowResize);
  }

  function uiClearLog() {
    ui.logHistory.length = 0;
    if (state.log) state.log.replaceChildren();
    uiRenderLogHistory();
  }

  function autoCollectDocumentHeight() {
    return Math.max(
      document.documentElement ? document.documentElement.scrollHeight : 0,
      document.body ? document.body.scrollHeight : 0,
    );
  }

  function autoCollectScrollToBottom() {
    const top = autoCollectDocumentHeight();
    try {
      window.scrollTo({ top, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, top);
    }
  }

  function autoCollectElementVisible(element) {
    if (!element || !element.isConnected) return false;
    if (element.hidden || element.disabled) return false;
    if (typeof element.getAttribute === 'function' && element.getAttribute('aria-hidden') === 'true') return false;
    const style = typeof getComputedStyle === 'function' ? getComputedStyle(element) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0')) return false;
    if (typeof element.getClientRects === 'function' && element.getClientRects().length === 0) return false;
    return true;
  }

  function autoCollectLoadMoreAllowed(node) {
    if (!node) return false;
    const tag = String(node.tagName || '').toUpperCase();
    const role = typeof node.getAttribute === 'function' ? node.getAttribute('role') : '';
    if (tag === 'A') {
      const rawHref = typeof node.getAttribute === 'function' ? node.getAttribute('href') : null;
      if (rawHref == null) return true;
      const href = String(rawHref).trim();
      if (!href || href.startsWith('#') || /^javascript:/i.test(href)) return true;
      try {
        const target = new URL(href, location.href);
        const current = new URL(location.href);
        return target.origin === current.origin && target.pathname === current.pathname && target.search === current.search;
      } catch {
        return false;
      }
    }
    return tag === 'BUTTON' || role === 'button';
  }

  function autoCollectFindLoadMore(skipSet) {
    const nodes = document.querySelectorAll('button, a, [role="button"]');
    for (const node of nodes) {
      if (skipSet && skipSet.has(node)) continue;
      if (!autoCollectElementVisible(node)) continue;
      if (!autoCollectLoadMoreAllowed(node)) continue;
      const text = String(node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (!text) continue;
      if (AUTO_COLLECT_LOAD_MORE_TEXTS.some((phrase) => text === phrase || text.includes(phrase))) return node;
    }
    return null;
  }

  function autoCollectHasNewLinks(found) {
    const ids = collectVisibleArtworkIds();
    for (const id of ids) {
      if (!found.has(id)) return true;
    }
    return false;
  }

  function autoCollectWaitForNewContent(runId, startUrl, found, baselineHeight) {
    return new Promise((resolve) => {
      let settled = false;
      let observer = null;
      let timer = null;
      let poll = null;
      const alive = () => autoCollect.active && autoCollect.runId === runId;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        if (observer) observer.disconnect();
        clearTimeout(timer);
        clearInterval(poll);
        if (autoCollect.wake === wake) autoCollect.wake = null;
        resolve(result);
      };
      const check = () => {
        if (!alive()) { finish('stopped'); return; }
        if (location.href !== startUrl) { finish('navigated'); return; }
        if (autoCollectHasNewLinks(found)) { finish('links'); return; }
        if (autoCollectDocumentHeight() > baselineHeight + 1) { finish('content'); return; }
      };
      const wake = () => finish('stopped');
      autoCollect.wake = wake;
      try {
        if (typeof MutationObserver === 'function') {
          observer = new MutationObserver(check);
          observer.observe(document.documentElement, { childList: true, subtree: true });
        }
      } catch { /* polling still covers DOM and height changes */ }
      poll = setInterval(check, AUTO_COLLECT_POLL_MS);
      timer = setTimeout(() => finish('timeout'), AUTO_COLLECT_WAIT_MS);
      check();
    });
  }

  function finishAutoCollect(reason) {
    if (!autoCollect.active) return;
    autoCollect.active = false;
    const total = autoCollect.found.size;
    if (reason === 'limit') log(t('logAutoCollectStopLimit', { limit: autoCollect.limit }), 'success');
    else if (reason === 'nomore') log(t('logAutoCollectStopNoMore', { total }), 'info');
    else if (reason === 'navigated') log(t('logAutoCollectStopNavigated', { total }), 'warning');
    else if (reason === 'user') log(t('logAutoCollectStopUser', { total }), 'info');
    const wake = autoCollect.wake;
    autoCollect.wake = null;
    if (typeof wake === 'function') wake();
    uiRenderMainActions();
  }

  async function runAutoCollect(runId) {
    const found = autoCollect.found;
    const startUrl = autoCollect.startUrl;
    const limit = autoCollect.limit;
    const clickedLoadMore = new WeakSet();
    let staleRounds = 0;
    let round = 0;
    const alive = () => autoCollect.active && autoCollect.runId === runId;
    try {
      while (alive()) {
        if (location.href !== startUrl) { finishAutoCollect('navigated'); break; }
        round += 1;
        const ids = collectVisibleArtworkIds();
        const newIds = [];
        for (const id of ids) {
          if (found.has(id)) continue;
          if (found.size >= limit) break;
          found.add(id);
          newIds.push(id);
        }
        if (newIds.length) uiRenderMainActions();
        const pendingIds = newIds.filter((id) => !artworkSeenInList(id));
        for (let index = 0; index < pendingIds.length; index += 1) {
          if (!alive()) break;
          if (location.href !== startUrl) break;
          await readAndEnqueue(pendingIds[index]);
          if (!alive()) break;
          if (index < pendingIds.length - 1) await sleep(AUTO_COLLECT_READ_GAP_MS);
        }
        if (!alive()) break;
        if (location.href !== startUrl) { finishAutoCollect('navigated'); break; }
        log(t('logAutoCollectRound', { round, added: newIds.length, total: found.size }), 'info');
        uiRenderMainActions();
        if (found.size >= limit) { finishAutoCollect('limit'); break; }
        if (newIds.length > 0) staleRounds = 0;
        else staleRounds += 1;
        if (staleRounds >= AUTO_COLLECT_STALE_ROUNDS) { finishAutoCollect('nomore'); break; }
        const baselineHeight = autoCollectDocumentHeight();
        autoCollectScrollToBottom();
        let result = await autoCollectWaitForNewContent(runId, startUrl, found, baselineHeight);
        if (!alive()) break;
        if (location.href !== startUrl) { finishAutoCollect('navigated'); break; }
        if (result === 'links') continue;
        const loadMore = autoCollectFindLoadMore(clickedLoadMore);
        if (loadMore) {
          clickedLoadMore.add(loadMore);
          const beforeClickHeight = autoCollectDocumentHeight();
          try { loadMore.click(); } catch { /* ignore click errors */ }
          result = await autoCollectWaitForNewContent(runId, startUrl, found, beforeClickHeight);
          if (!alive()) break;
          if (location.href !== startUrl) { finishAutoCollect('navigated'); break; }
          if (result === 'links' || result === 'content') continue;
        } else if (result === 'content') {
          continue;
        }
      }
    } catch (error) {
      if (autoCollect.active && autoCollect.runId === runId) {
        log(t('logAutoCollectError', { reason: error?.message || String(error) }), 'error');
        finishAutoCollect('error');
      }
    }
  }

  function uiStartAutoCollect() {
    if (autoCollect.active) return true;
    if (isWorkDetailPage()) return false;
    const ids = collectVisibleArtworkIds();
    if (!ids.length) {
      log(t('noWorks'), 'warning');
      return false;
    }
    autoCollect.runId += 1;
    autoCollect.active = true;
    autoCollect.found = new Set();
    autoCollect.startUrl = location.href;
    autoCollect.limit = state.autoCollectLimit;
    autoCollect.wake = null;
    const runId = autoCollect.runId;
    log(t('logAutoCollectStart', { limit: autoCollect.limit }), 'info');
    uiRenderMainActions();
    runAutoCollect(runId);
    return true;
  }

  function uiToggleAutoCollect() {
    if (autoCollect.active) {
      finishAutoCollect('user');
      return false;
    }
    return uiStartAutoCollect();
  }

  async function uiCollectFromPage() {
    ui.collectInFlight += 1;
    uiRenderMainActions();
    try {
      const novelId = novelIdFromUrl(location.href);
      if (novelId) {
        await readNovelAndEnqueue(novelId);
        return;
      }
      const id = artworkIdFromUrl(location.href);
      if (id) await addCurrentArtwork();
      else await addVisibleWorks();
    } finally {
      ui.collectInFlight = Math.max(0, ui.collectInFlight - 1);
      uiRenderMainActions();
    }
  }

  async function uiDownloadCurrentArtwork() {
    const novelId = novelIdFromUrl(location.href);
    if (novelId) {
      const key = novelReviewKey(novelId);
      if (!state.reviewItems.some((item) => String(item.id) === key)) await readNovelAndEnqueue(novelId);
      const items = state.reviewItems.filter((item) => String(item.id) === key && (item.status === 'pending' || item.status === 'saved'));
      if (!items.length) {
        log(t('logDirectDownloadEmpty', { id: novelId }), 'warning');
        return;
      }
      log(t('logNovelDirectStart', { id: novelId }), 'info');
      await manualSavePending(items);
      return;
    }
    const id = artworkIdFromUrl(location.href);
    if (!id) {
      log(t('logDirectDownloadNoArtwork'), 'warning');
      return;
    }
    if (!artworkIsInReview(id)) await readAndEnqueue(id);
    const items = state.reviewItems.filter((item) => String(item.id) === String(id) && (item.status === 'pending' || item.status === 'saved'));
    if (!items.length) {
      log(t('logDirectDownloadEmpty', { id }), 'warning');
      return;
    }
    log(t('logDirectDownloadStart', { id, n: items.length }), 'info');
    await manualSavePending(items);
  }

  function uiUpdateFilterGroup(target) {
    const group = target.dataset.filterGroup;
    if (!group || !Array.isArray(state.reviewAdvancedFilters[group])) return;
    const numeric = group === 'contentRatings';
    const value = numeric ? Number(target.dataset.value) : target.dataset.value;
    const next = new Set(state.reviewAdvancedFilters[group]);
    if (target.checked) next.add(value);
    else next.delete(value);
    state.reviewAdvancedFilters[group] = Array.from(next);
    if (numeric) state.reviewAdvancedFilters[group].sort((a, b) => a - b);
    persistSettings();
    uiRenderManager();
  }

  function uiHandleClick(event) {
    if (ui.pickerHotkeyRecording) {
      const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
      const onRecorder = Boolean(ui.pickerHotkeyBtn && (event.target === ui.pickerHotkeyBtn || path.includes(ui.pickerHotkeyBtn)));
      if (!onRecorder) uiCancelPickerHotkeyRecording();
    }
    if (event.target === ui.managerOverlay) { uiCloseManager(true); return; }
    if (event.target === ui.bookmarkOverlay) { uiCloseBookmarkDialog(true); return; }
    if (event.target === ui.previewOverlay) { uiClosePreview(true); return; }
    if (event.target === ui.confirmOverlay) { uiCloseConfirm(true); return; }
    if (event.target === ui.settingsOverlay) { uiCloseSettings(true); return; }
    if (event.target === ui.idOverlay) { uiCloseIdDialog(true); return; }
    const node = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!node) return;
    const action = node.dataset.action;
    switch (action) {
      case 'hide-panel': uiSetPanelHidden(true); break;
      case 'show-panel': uiSetPanelHidden(false); break;
      case 'toggle-picker': setPickerActive(!state.pickerActive); break;
      case 'record-picker-hotkey': uiTogglePickerHotkeyRecording(); break;
      case 'reset-picker-hotkey': uiResetPickerHotkey(); break;
      case 'collect': uiCollectFromPage(); break;
      case 'toggle-auto-collect': uiToggleAutoCollect(); break;
      case 'download-current': uiDownloadCurrentArtwork(); break;
      case 'open-id-dialog': uiOpenIdDialog(node); break;
      case 'cancel-id-dialog': uiCloseIdDialog(true); break;
      case 'confirm-id-dialog': uiConfirmIdDialog(); break;
      case 'save': uiSaveSelectedItems(); break;
      case 'toggle-pause': uiTogglePause(); break;
      case 'open-manager': uiOpenManager(node.dataset.targetId || null, node); break;
      case 'close-manager': uiCloseManager(true); break;
      case 'open-bookmark-dialog': uiOpenBookmarkDialog(node); break;
      case 'cancel-bookmark-dialog': uiCloseBookmarkDialog(true); break;
      case 'confirm-bookmark-dialog': uiConfirmBatchBookmark(); break;
      case 'open-settings': uiOpenSettings('settings', node); break;
      case 'close-settings': uiCloseSettings(true); break;
      case 'set-settings-tab': {
        const tab = node.dataset.value === 'log' ? 'log' : 'settings';
        if (ui.settingsTab === tab) break;
        ui.settingsTab = tab;
        uiSyncSettingsTab();
        uiFocus(node);
        break;
      }
      case 'clear-log': uiClearLog(); break;
      case 'clear-history': uiOpenHistoryClearConfirm(node); break;
      case 'set-status-filter':
        state.reviewFilter = node.dataset.value;
        persistSettings();
        uiRenderManager();
        uiFocus(ui.tabButtons.find((button) => button.dataset.value === state.reviewFilter));
        break;
      case 'set-view-mode': {
        const mode = node.dataset.value;
        if (!REVIEW_VIEW_VALUES.includes(mode) || mode === state.reviewView) break;
        state.reviewView = mode;
        persistSettings();
        uiRenderManager();
        break;
      }
      case 'toggle-group': {
        const id = node.dataset.groupId;
        if (!id) break;
        if (ui.groupExpanded.has(id)) ui.groupExpanded.delete(id);
        else ui.groupExpanded.add(id);
        const groupEl = ui.gridGroups.get(id);
        if (groupEl) uiApplyGroupExpanded(groupEl, id);
        uiSyncViewControls();
        uiFocus(node);
        break;
      }
      case 'toggle-expand-all': {
        const groups = state.reviewView === 'grouped'
          ? uiGroupEntries(getFilteredReviewItems()).filter((entry) => entry.isGroup)
          : [];
        if (!groups.length) break;
        const allExpanded = groups.every((entry) => ui.groupExpanded.has(entry.id));
        for (const entry of groups) {
          if (allExpanded) ui.groupExpanded.delete(entry.id);
          else ui.groupExpanded.add(entry.id);
        }
        for (const [id, groupEl] of ui.gridGroups) uiApplyGroupExpanded(groupEl, id);
        uiSyncViewControls();
        break;
      }
      case 'select-all': changeVisibleSelection('all'); break;
      case 'invert': changeVisibleSelection('invert'); break;
      case 'clear-selection': changeVisibleSelection('clear'); break;
      case 'delete-selected': uiRequestDeleteSelected(); break;
      case 'toggle-advanced':
        ui.advancedOpen = !ui.advancedOpen;
        uiUpdateFilterMeta();
        break;
      case 'close-advanced':
        ui.advancedOpen = false;
        uiUpdateFilterMeta();
        uiFocus(ui.filterToggle);
        break;
      case 'reset-advanced': uiResetAdvancedFilters(); break;
      case 'open-preview': uiOpenPreview(node.dataset.id, node); break;
      case 'preview-prev': uiStepPreview(-1); break;
      case 'preview-next': uiStepPreview(1); break;
      case 'preview-jump': {
        const item = uiItemByKey(node.dataset.id);
        if (item) uiSelectPreviewItem(item, { focusThumb: true });
        break;
      }
      case 'delete-one': {
        const item = uiItemByKey(node.dataset.id);
        if (item && !isLocked(item)) {
          removeReviewItem(item, { deferRender: true });
          uiFocus(ui.managerDialog);
          uiAnnounce(u('recordRemoved'));
          uiRefreshFromState();
        }
        break;
      }
      case 'cancel-one': {
        const item = uiItemByKey(node.dataset.id);
        if (item) cancelTask(item);
        break;
      }
      case 'retry-one': {
        const item = uiItemByKey(node.dataset.id);
        if (item && retryFailedItems([item])) uiFocusManagerCard(uiItemKey(item));
        break;
      }
      case 'retry-failed': {
        const failedItems = state.reviewItems.filter(isFailedItem);
        if (failedItems.length) {
          retryFailedItems(failedItems);
          const target = ui.managerOverlay && !ui.managerOverlay.hidden ? ui.managerDialog : (ui.taskRefs && ui.taskRefs.pauseButton);
          uiFocus(target);
        }
        break;
      }
      case 'close-preview': uiClosePreview(true); break;
      case 'cancel-confirm': uiCloseConfirm(true); break;
      case 'confirm-delete': uiConfirmDelete(); break;
      default: break;
    }
  }

  function uiHandleChange(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.matches('[data-card-select]')) {
      const item = uiItemByKey(target.dataset.cardSelect);
      if (!item || isLocked(item)) return;
      item.selected = target.checked;
      scheduleReviewPersist();
      uiRefreshFromState();
      const replacement = ui.shadow.querySelector(`[data-card-select="${target.dataset.cardSelect}"]`);
      uiFocus(replacement);
      uiAnnounce(item.selected ? u('recordKept', { title: item.title }) : u('recordUnkept', { title: item.title }));
      return;
    }
    if (target.matches('[data-filter-group]')) {
      uiUpdateFilterGroup(target);
      return;
    }
    if (target.matches('[data-filter="keywordMode"]')) {
      state.reviewAdvancedFilters.keywordMode = target.value;
      persistSettings();
      uiRenderManager();
      return;
    }
    if (target.matches('[data-filter="aiFilter"]')) {
      const next = REVIEW_AI_FILTER_VALUES.includes(target.value) ? target.value : 'all';
      state.reviewAdvancedFilters.aiFilter = next;
      target.value = next;
      persistSettings();
      uiRenderManager();
      return;
    }
    if (target.matches('[data-filter]') && target.tagName !== 'SELECT') {
      const key = target.dataset.filter;
      if (['minBookmarks', 'maxBookmarks', 'startDate', 'endDate'].includes(key)) {
        state.reviewAdvancedFilters[key] = target.value;
        persistSettings();
        uiRenderManager();
        return;
      }
    }
    const setting = target.dataset.setting;
    if (setting === 'autoBookmark') {
      state.autoBookmark = target.checked;
      log(t(state.autoBookmark ? 'logAutoBookmarkOn' : 'logAutoBookmarkOff'), 'info');
    } else if (setting === 'privateBookmark') {
      state.bookmarkPrivate = target.checked;
      log(t('logBookmarkPrivacy', { privacy: state.bookmarkPrivate ? t('privacyPrivateShort') : t('privacyPublicShort') }), 'info');
    } else if (setting === 'autoDownloadOnLike') {
      state.autoDownloadOnLike = target.checked;
      persistSettings();
      log(state.autoDownloadOnLike ? u('likeSettingOn') : u('likeSettingOff'), 'info');
    } else if (setting === 'skipDownloaded') {
      state.skipDownloaded = target.checked;
      persistSettings();
      log(state.skipDownloaded ? u('logSkipDownloadedOn') : u('logSkipDownloadedOff'), 'info');
    } else if (setting === 'autoResumeDownloads') {
      state.autoResumeDownloads = target.checked === true;
      if (ui.autoResumeDownloadsCheck) ui.autoResumeDownloadsCheck.checked = state.autoResumeDownloads;
      persistSettings();
      log(state.autoResumeDownloads ? u('logAutoResumeDownloadsOn') : u('logAutoResumeDownloadsOff'), 'info');
    } else if (setting === 'templateSubfolders') {
      state.templateSubfolders = target.checked === true;
      if (ui.templateSubfoldersToggle) ui.templateSubfoldersToggle.checked = state.templateSubfolders;
      persistSettings();
      refreshQueuedFilenames();
      uiUpdateTemplatePreviews();
      uiRefreshFromState();
    } else if (setting === 'autoCollectLimit') {
      const next = Number(target.value);
      state.autoCollectLimit = AUTO_COLLECT_LIMITS.includes(next) ? next : DEFAULT_AUTO_COLLECT_LIMIT;
      if (ui.autoCollectLimitSelect) ui.autoCollectLimitSelect.value = String(state.autoCollectLimit);
      persistSettings();
      log(t('logAutoCollectLimitSet', { n: state.autoCollectLimit }), 'info');
    } else if (setting === 'ugoiraMode') {
      const next = UGOIRA_MODES.includes(target.value) ? target.value : DEFAULT_UGOIRA_MODE;
      state.ugoiraMode = next;
      if (ui.ugoiraModeSelect) ui.ugoiraModeSelect.value = next;
      persistSettings();
      refreshQueuedFilenames();
      uiUpdateTemplatePreviews();
      log(t('logUgoiraModeSet', { mode: next === 'gif' ? u('ugoiraModeGif') : u('ugoiraModeZip') }), 'info');
      uiRefreshFromState();
    } else if (setting === 'ugoiraGifMaxSize') {
      const next = Number(target.value);
      state.ugoiraGifMaxSize = UGOIRA_GIF_MAX_SIZES.includes(next) ? next : DEFAULT_UGOIRA_GIF_MAX_SIZE;
      if (ui.ugoiraGifMaxSizeSelect) ui.ugoiraGifMaxSizeSelect.value = String(state.ugoiraGifMaxSize);
      persistSettings();
      log(t('logUgoiraGifMaxSizeSet', { size: state.ugoiraGifMaxSize > 0 ? state.ugoiraGifMaxSize + ' px' : u('ugoiraGifMaxSizeOriginal') }), 'info');
    } else if (setting === 'downloadSize') {
      const next = DOWNLOAD_SIZE_VALUES.includes(target.value) ? target.value : DEFAULT_DOWNLOAD_SIZE;
      state.downloadSize = next;
      if (ui.downloadSizeSelect) ui.downloadSizeSelect.value = next;
      persistSettings();
      refreshQueuedFilenames();
      log(t('logDownloadSizeSet', { size: next === 'regular' ? u('downloadSizeRegular') : u('downloadSizeOriginal') }), 'info');
      uiRefreshFromState();
    } else if (setting === 'maxConcurrent') {
      state.maxConcurrent = Math.max(1, Math.min(MAX_CONCURRENT_LIMIT, Number(target.value) || DEFAULT_CONCURRENT));
      persistSettings();
      log(isSafariBrowser() ? t('logConcurrencySetSafari', { n: state.maxConcurrent, actual: Math.min(2, state.maxConcurrent) }) : t('logConcurrencySet', { n: state.maxConcurrent }), 'info');
      pump();
      if (ui.concurrencyHelp) ui.concurrencyHelp.textContent = uiConcurrencyHelpText();
      uiRefreshFromState();
    } else if (setting === 'sort') {
      state.reviewSort = target.value;
      persistSettings();
      uiRenderManager();
    } else if (setting === 'theme') {
      const next = THEME_VALUES.includes(target.value) ? target.value : DEFAULT_THEME;
      state.theme = next;
      if (ui.themeSelect) ui.themeSelect.value = next;
      persistSettings();
      applyTheme();
    } else if (setting === 'language') {
      const next = LANGUAGE_VALUES.includes(target.value) ? target.value : DEFAULT_LANGUAGE;
      state.languageSetting = next;
      if (ui.languageSelect) ui.languageSelect.value = next;
      persistSettings();
      uiApplyLanguagePreference();
    } else if (setting === 'hotkeyEnabled') {
      state.hotkeyEnabled = target.checked === true;
      if (ui.hotkeyToggle) ui.hotkeyToggle.checked = state.hotkeyEnabled;
      persistSettings();
    } else if (setting === 'hoverZoomEnabled') {
      state.hoverZoomEnabled = target.checked === true;
      if (ui.hoverZoomEnabledToggle) ui.hoverZoomEnabledToggle.checked = state.hoverZoomEnabled;
      persistSettings();
      if (!state.hoverZoomEnabled) uiHoverZoomHide();
    } else if (setting === 'thumbActionsEnabled') {
      state.thumbActionsEnabled = target.checked === true;
      if (ui.thumbActionsToggle) ui.thumbActionsToggle.checked = state.thumbActionsEnabled;
      persistSettings();
      if (state.thumbActionsEnabled) {
        bindThumbActionObservers();
        refreshThumbActions();
      } else {
        clearThumbActions();
      }
    }
  }

  function uiHandleInput(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.matches('[data-setting="templateSingle"], [data-setting="templateMulti"]')) {
      const single = target.dataset.setting === 'templateSingle';
      const fallback = single ? DEFAULT_TEMPLATE_SINGLE : DEFAULT_TEMPLATE_MULTI;
      const nextTemplate = target.value.trim();
      if (!nextTemplate) {
        if (single) state.filenameTemplateSingle = fallback;
        else state.filenameTemplateMulti = fallback;
        target.value = fallback;
      } else if (single) {
        state.filenameTemplateSingle = nextTemplate;
      } else {
        state.filenameTemplateMulti = nextTemplate;
      }
      uiUpdateTemplatePreviews();
      persistSettings();
      uiDebounce('template', 150, refreshQueuedFilenames);
      return;
    }
    if (!target.matches('[data-filter]') || target.tagName === 'SELECT') return;
    const key = target.dataset.filter;
    if (key === 'keywords') {
      state.reviewAdvancedFilters.keywords = target.value;
    } else if (['minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'minBookmarks', 'maxBookmarks', 'startDate', 'endDate'].includes(key)) {
      state.reviewAdvancedFilters[key] = target.value;
    } else {
      return;
    }
    persistSettings();
    uiDebounce('filters', 160, uiRenderManager);
  }

  function uiTopOpenLayer() {
    if (!ui.confirmOverlay.hidden) return ui.confirmOverlay;
    if (!ui.previewOverlay.hidden) return ui.previewOverlay;
    if (ui.bookmarkOverlay && !ui.bookmarkOverlay.hidden) return ui.bookmarkOverlay;
    if (!ui.settingsOverlay.hidden) return ui.settingsOverlay;
    if (ui.idOverlay && !ui.idOverlay.hidden) return ui.idOverlay;
    if (!ui.managerOverlay.hidden) return ui.managerOverlay;
    return null;
  }

  function uiIsEditableTarget(element) {
    if (!element || element === ui.shadow || element === ui.host) return false;
    if (element.isContentEditable) return true;
    if (typeof element.closest !== 'function') return false;
    return Boolean(element.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'));
  }

  function uiFocusedManagerCard() {
    const active = ui.shadow && ui.shadow.activeElement;
    if (!active || typeof active.closest !== 'function') return null;
    const card = active.closest('.art-card[data-card-id]');
    if (!card || !ui.grid || !ui.grid.contains(card)) return null;
    return card;
  }

  function uiRemoveFocusedCard(item) {
    const visible = getFilteredReviewItems();
    const key = uiItemKey(item);
    const index = visible.findIndex((entry) => uiItemKey(entry) === key);
    removeReviewItem(item, { deferRender: true });
    uiAnnounce(u('recordRemoved'));
    uiRefreshFromState();
    const remaining = getFilteredReviewItems();
    if (remaining.length) {
      const next = remaining[Math.min(index < 0 ? 0 : index, remaining.length - 1)];
      if (uiFocusManagerCard(uiItemKey(next), true)) return;
    }
    uiFocus(ui.gridViewport || ui.managerDialog);
  }

  function uiGroupedFocusTargets() {
    const targets = [];
    const entries = uiGroupEntries(getFilteredReviewItems());
    for (const entry of entries) {
      if (!entry.isGroup) {
        const card = ui.gridCards.get(entry.key);
        const el = card ? card.querySelector('.media-button') : null;
        if (el) targets.push({ kind: 'card', key: entry.key, el });
        continue;
      }
      const groupEl = ui.gridGroups.get(entry.id);
      const toggle = groupEl ? groupEl.querySelector('.group-toggle') : null;
      if (toggle) targets.push({ kind: 'group', id: entry.id, el: toggle });
      if (!ui.groupExpanded.has(entry.id)) continue;
      for (const item of entry.items) {
        const card = ui.gridCards.get(uiItemKey(item));
        const el = card ? card.querySelector('.media-button') : null;
        if (el) targets.push({ kind: 'card', key: uiItemKey(item), el });
      }
    }
    return targets;
  }

  function uiHandleManagerKeydown(event) {
    if (event.isComposing) return false;
    const active = ui.shadow.activeElement;
    if (uiIsEditableTarget(active)) return false;
    const key = event.key;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && String(key).toLowerCase() === 'a') {
      event.preventDefault();
      changeVisibleSelection('all');
      return true;
    }
    if (!event.ctrlKey && !event.metaKey && !event.altKey && key === '/') {
      event.preventDefault();
      if (!ui.advancedOpen) {
        ui.advancedOpen = true;
        uiUpdateFilterMeta();
      }
      if (ui.filterKeyword) {
        uiFocus(ui.filterKeyword);
        try { ui.filterKeyword.select(); } catch { /* ignore */ }
      }
      return true;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return false;
    const card = uiFocusedManagerCard();
    const cardItem = card ? uiItemByKey(card.dataset.cardId) : null;
    const nativeControl = Boolean(active && active !== card && typeof active.matches === 'function' && active.matches('button, a[href]') && !active.classList.contains('media-button'));
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      if (state.reviewView === 'grouped') {
        const targets = uiGroupedFocusTargets();
        if (!targets.length) return false;
        event.preventDefault();
        const activeEl = ui.shadow.activeElement;
        let index = targets.findIndex((target) => target.el === activeEl || target.el.contains(activeEl));
        if (index < 0 && card) index = targets.findIndex((target) => target.kind === 'card' && target.key === card.dataset.cardId);
        let next;
        if (index < 0) next = 0;
        else if (key === 'ArrowRight') next = (index + 1) % targets.length;
        else next = (index - 1 + targets.length) % targets.length;
        const target = targets[next];
        if (target.kind === 'group') {
          target.el.scrollIntoView({ block: 'nearest' });
          uiFocus(target.el);
        } else {
          uiFocusManagerCard(target.key, true);
        }
        return true;
      }
      const visible = getFilteredReviewItems();
      if (!visible.length) return false;
      event.preventDefault();
      let index = -1;
      if (card) {
        const cardId = card.dataset.cardId;
        index = visible.findIndex((item) => uiItemKey(item) === cardId);
      }
      let next;
      if (index < 0) next = 0;
      else if (key === 'ArrowRight') next = (index + 1) % visible.length;
      else next = (index - 1 + visible.length) % visible.length;
      uiFocusManagerCard(uiItemKey(visible[next]), true);
      return true;
    }
    if (key === 'Enter') {
      if (!card || !cardItem || nativeControl) return false;
      event.preventDefault();
      uiOpenPreview(cardItem.uiKey, card.querySelector('.media-button') || active || null);
      return true;
    }
    if (key === ' ' || key === 'Spacebar' || event.code === 'Space') {
      if (!card || !cardItem || nativeControl) return false;
      event.preventDefault();
      if (isLocked(cardItem)) return true;
      cardItem.selected = !cardItem.selected;
      scheduleReviewPersist();
      uiRefreshFromState();
      uiAnnounce(cardItem.selected ? u('recordKept', { title: cardItem.title }) : u('recordUnkept', { title: cardItem.title }));
      return true;
    }
    if (key === 'Delete' || key === 'Backspace') {
      if (!card || !cardItem) return false;
      event.preventDefault();
      if (isLocked(cardItem)) return true;
      uiRemoveFocusedCard(cardItem);
      return true;
    }
    return false;
  }

  function uiHandleKeydown(event) {
    const top = uiTopOpenLayer();
    if (!top) return;
    if (event.key === 'Escape') {
      if (ui.hoverZoomVisible) {
        event.preventDefault();
        uiHoverZoomHide();
        return;
      }
      event.preventDefault();
      if (top === ui.confirmOverlay) uiCloseConfirm(true);
      else if (top === ui.previewOverlay) uiClosePreview(true);
      else if (top === ui.bookmarkOverlay) uiCloseBookmarkDialog(true);
      else if (top === ui.settingsOverlay) uiCloseSettings(true);
      else if (top === ui.idOverlay) uiCloseIdDialog(true);
      else if (top === ui.managerOverlay) uiCloseManager(true);
      return;
    }
    if (top === ui.settingsOverlay && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && ui.settingsTabButtons && ui.settingsTabButtons.length) {
      const activeTab = ui.shadow.activeElement;
      if (activeTab && activeTab.getAttribute && activeTab.getAttribute('role') === 'tab') {
        event.preventDefault();
        const index = Math.max(0, ui.settingsTabButtons.indexOf(activeTab));
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextTab = ui.settingsTabButtons[(index + delta + ui.settingsTabButtons.length) % ui.settingsTabButtons.length];
        ui.settingsTab = nextTab.dataset.value === 'log' ? 'log' : 'settings';
        uiSyncSettingsTab();
        uiFocus(nextTab);
        return;
      }
    }
    if (top === ui.previewOverlay && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        uiSavePreviewItem();
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        uiTogglePreviewZoom();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        uiStepPreview(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        uiStepPreview(1);
        return;
      }
      if (event.key === 'Home' || event.key === 'End') {
        const active = ui.shadow.activeElement;
        if (active && active.classList && active.classList.contains('preview-thumb')) {
          const visible = uiPreviewVisibleItems();
          if (visible.length) {
            event.preventDefault();
            uiSelectPreviewItem(visible[event.key === 'Home' ? 0 : visible.length - 1], { focusThumb: true });
          }
          return;
        }
      }
    }
    if (top === ui.managerOverlay && uiHandleManagerKeydown(event)) return;
    if (event.key !== 'Tab') return;
    const focusable = uiFocusable(top);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = ui.shadow.activeElement;
    if (!top.contains(active) || !focusable.includes(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  }

  restoreReviewItemsFromStorage().catch(() => {});
  window.addEventListener('pagehide', flushPersistedState);
  window.addEventListener('beforeunload', flushPersistedState);
  state.language = LANGUAGE;
  installLikeBookmarkHook();
  window.addEventListener('pagehide', clearBlobCache);

  boot();
  window.addEventListener('popstate', () => {
    if (ui.panel) uiSyncDirectButton();
  });
  setInterval(() => {
    if (!document.getElementById('pud-root') || state.observerBody !== document.body) {
      boot();
    }
    uiSyncDirectButton();
  }, 1200);
})();
