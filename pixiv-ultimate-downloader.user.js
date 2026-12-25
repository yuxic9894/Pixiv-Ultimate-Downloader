// ==UserScript==
// @name         Pixiv Ultimate Downloader
// @namespace    https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @version      0.2.9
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

  const VERSION = '0.2.9';
  const PREFIX = '[Pixiv Ultimate Downloader]';
  const MAX_CONCURRENT = 2;
  const LANG_KEY = 'pud-language';
  const TEXT = {
    en: {
      title: 'Pixiv Ultimate Downloader',
      collect: 'Add works to download list',
      start: 'Download list ({n})',
      clearCart: 'Clear list',
      pause: 'Pause / Resume',
      clear: 'Clear log',
      hide: 'Hide',
      language: '中文',
      ready: 'Ready. Sign in to Pixiv before downloading.',
      notArtwork: 'This is not an artwork page.',
      noWorks: 'No artwork links found in the currently loaded page.',
      scanning: 'Found {n} works. Reading work details…',
      added: 'Added {n} file(s) to queue.',
      status: '清单 {c} · 待下载 {q} · 下载中 {a} · 成功 {d} · 失败 {f}',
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
      start: '开始下载（{n}）',
      clearCart: '清空清单',
      pause: '暂停 / 继续',
      clear: '清空日志',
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
    staged: [], queue: [], active: 0, done: 0, failed: 0, paused: false,
    seen: new Set(), reading: new Set(), pendingSave: [], manualSaveButton: null, collectButton: null, startButton: null, panel: null, status: null, progress: null,
    log: null, language: 'en', observer: null, running: false,
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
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
    return pages.map((page, index) => {
      const urls = page?.urls || {};
      const original = urls.original || urls.regular || urls.small;
      if (!original) throw new Error(t('noImage', { page: index + 1 }));
      let ext = 'jpg';
      try {
        const pathname = new URL(original).pathname;
        ext = pathname.match(/\.([a-zA-Z0-9]+)$/)?.[1] || ext;
      } catch { /* retain jpg fallback */ }
      const suffix = pages.length > 1 ? '_p' + String(index + 1).padStart(2, '0') : '';
      return {
        id,
        url: original,
        filename: safeName(artist + ' - ' + title + ' - ' + id + suffix) + '.' + ext,
      };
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
    if (!state.manualSaveButton) return;
    state.manualSaveButton.textContent = '保存下一张（' + state.pendingSave.length + '）';
    state.manualSaveButton.disabled = state.pendingSave.length === 0;
    state.manualSaveButton.style.opacity = state.pendingSave.length ? '1' : '0.55';
  }

  function manualSavePending() {
    const item = state.pendingSave[0];
    if (!item) {
      log('[手动保存] 当前没有等待保存的图片。');
      return;
    }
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
      state.pendingSave.shift();
      log('[手动保存] 已触发 Safari 原生保存：' + item.filename);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 120000);
      renderSaveQueue();
      item.resolve();
    } catch (error) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      log('[手动保存] 触发失败，图片仍保留在队列：' + (error?.message || String(error)));
    }
  }

  function saveBlob(blob, filename) {
    if (isSafariBrowser()) {
      return new Promise((resolve) => {
        state.pendingSave.push({ blob, filename, resolve });
        log('[保存队列] 已暂存：' + filename + '。请点击“保存下一张”触发 Safari 原生保存。');
        renderSaveQueue();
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
        onload: () => finish(resolve, undefined, '[保存] GM_download onload：下载完成。'),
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
    return new Promise((resolve, reject) => {
      // Support both Tampermonkey's legacy and namespaced GM APIs.
      const gmXhr = typeof GM_xmlhttpRequest === 'function'
        ? GM_xmlhttpRequest
        : (typeof GM !== 'undefined' && typeof GM.xmlHttpRequest === 'function'
          ? GM.xmlHttpRequest.bind(GM)
          : null);
      if (!gmXhr) {
        reject(new Error(t('noXHR')));
        return;
      }
      // Pixiv's image CDN applies hotlink protection and expects a Pixiv Referer.
      log('[下载] 开始请求原图：' + task.filename);
      gmXhr({
        method: 'GET',
        url: task.url,
        responseType: 'blob',
        headers: { Referer: 'https://www.pixiv.net/artworks/' + encodeURIComponent(task.id) },
        // Safari Tampermonkey can use its alternate native XHR transport.
        // This avoids the fetch-based transport's header limitations.
        fetch: false,
        timeout: 60000,
        onload: async (response) => {
          log('[下载] 原图请求返回：HTTP ' + response.status + '。');
          if (response.status < 200 || response.status >= 300) {
            reject(new Error('图片服务器 HTTP ' + response.status + (response.statusText ? ' ' + response.statusText : '')));
            return;
          }
          const blob = response.response;
          if (!blob || typeof blob.size !== 'number' || typeof blob.slice !== 'function' || blob.size === 0) {
            reject(new Error(t('emptyImage')));
            return;
          }
          log('[下载] Blob 接收完成：' + (blob.size / 1024).toFixed(1) + ' KB。');
          try {
            await saveBlob(blob, task.filename);
            resolve();
          } catch (error) {
            reject(error);
          }
        },
        onerror: (response) => {
          log('[下载] 图片请求 onerror：HTTP ' + (response?.status || '未知') + '。');
          reject(new Error('Image request failed' + (response?.status ? ' (HTTP ' + response.status + ')' : '')));
        },
        ontimeout: () => {
          log('[下载] 图片请求达到 60 秒超时。');
          reject(new Error('Image request timed out'));
        },
      });
    });
  }

  function renderStatus() {
    if (!state.status) return;
    state.status.textContent = t('status', {
      c: state.staged.length, q: state.queue.length, a: state.active, d: state.done, f: state.failed,
    }) + (state.paused ? t('paused') : '');
    if (state.startButton) {
      state.startButton.textContent = t('start', { n: state.staged.length });
      state.startButton.disabled = state.staged.length === 0;
      state.startButton.style.opacity = state.staged.length ? '1' : '0.55';
    }
    renderSaveQueue();
    const total = state.queue.length + state.active + state.done + state.failed;
    const finished = state.done + state.failed;
    state.progress.textContent = t('progress', { p: total ? Math.round(finished / total * 100) : 0 });
  }

  async function runTask(task) {
    try {
      await download(task);
      state.done += 1;
      log(t('downloaded', { name: task.filename }));
    } catch (error) {
      state.failed += 1;
      // Failed tasks become retryable; successful URLs remain suppressed.
      state.seen.delete(task.url);
      log(t('failed', { name: task.filename, reason: error.message }));
    }
    renderStatus();
  }

  function pump() {
    if (state.running || state.paused) return;
    state.running = true;
    (async () => {
      try {
        while (!state.paused && state.active < MAX_CONCURRENT && state.queue.length) {
          const task = state.queue.shift();
          state.active += 1;
          renderStatus();
          runTask(task).finally(() => {
            state.active -= 1;
            renderStatus();
            state.running = false;
            pump();
          });
        }
      } finally {
        if (state.active === 0 || state.paused) state.running = false;
        renderStatus();
      }
    })();
  }

  function enqueue(tasks) {
    let added = 0;
    let skipped = 0;
    for (const task of tasks) {
      if (!task?.url || state.seen.has(task.url)) { skipped += 1; continue; }
      state.seen.add(task.url);
      state.staged.push(task);
      added += 1;
    }
    log('已将 ' + added + ' 个文件加入下载清单。' + (skipped ? '（跳过重复或已在清单/队列中的 ' + skipped + ' 项）' : ''));
    renderStatus();
  }

  function startCartDownloads() {
    if (!state.staged.length) return;
    const count = state.staged.length;
    state.queue.push(...state.staged);
    state.staged = [];
    log('开始下载清单中的 ' + count + ' 个文件。');
    renderStatus();
    pump();
  }

  function clearCart() {
    const count = state.staged.length;
    for (const task of state.staged) state.seen.delete(task.url);
    state.staged = [];
    log('已从下载清单移除 ' + count + ' 个待下载文件。');
    renderStatus();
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
      enqueue(tasks);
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
      border: '1px solid #777', borderRadius: '7px', padding: '7px 9px',
      background: '#333', color: '#fff', cursor: 'pointer', fontSize: '12px',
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
      width: '300px', maxHeight: '58vh', overflow: 'hidden',
      background: '#171717', color: '#f5f5f5', border: '1px solid #555',
      borderRadius: '12px', boxShadow: '0 4px 24px #0008',
      font: '13px/1.5 -apple-system,BlinkMacSystemFont,sans-serif',
    });

    const header = document.createElement('div');
    header.textContent = t('title') + ' · v' + VERSION;
    Object.assign(header.style, { padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #444' });
    const controls = document.createElement('div');
    Object.assign(controls.style, { display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '10px 12px' });
    const status = document.createElement('div');
    status.style.padding = '0 12px 4px';
    const progress = document.createElement('div');
    progress.style.padding = '0 12px 8px';
    const logBox = document.createElement('div');
    Object.assign(logBox.style, {
      padding: '8px 12px', borderTop: '1px solid #444', maxHeight: '145px',
      overflowY: 'auto', overflowWrap: 'anywhere', color: '#ccc', fontSize: '11px',
    });

    const saveNextButton = button('保存下一张（0）', manualSavePending);
    saveNextButton.disabled = true;
    saveNextButton.style.opacity = '0.55';
    state.manualSaveButton = saveNextButton;
    controls.append(
      saveNextButton,
      (() => {
        const collect = button(t('collect'), async () => {
          const id = artworkIdFromUrl(location.href);
          if (id) await addCurrentArtwork();
          else await addVisibleWorks();
        });
        state.collectButton = collect;
        return collect;
      })(),
      (() => {
        const start = button(t('start', { n: state.staged.length }), startCartDownloads);
        state.startButton = start;
        start.disabled = true;
        start.style.opacity = '0.55';
        return start;
      })(),
      button(t('clearCart'), clearCart),
      button(t('pause'), () => {
        state.paused = !state.paused;
        log(t(state.paused ? 'pausedLog' : 'resumedLog'));
        renderStatus();
        if (!state.paused) pump();
      }),
      button(t('clear'), () => logBox.replaceChildren()),
      button(t('hide'), () => { panel.remove(); state.panel = null; }),
    );
    status.append(progress);
    panel.append(header, controls, status, logBox);
    document.body.append(panel);
    Object.assign(state, { panel, status, progress, log: logBox });
    renderStatus();
    log('[诊断] 浏览器类型：' + (isSafariBrowser() ? 'Safari 原生保存队列' : 'GM_download') + '。');
    log(t('started'));
    log(t('safari'));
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
