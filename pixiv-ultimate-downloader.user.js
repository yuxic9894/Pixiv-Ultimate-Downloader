// ==UserScript==
// @name         Pixiv Ultimate Downloader
// @namespace    https://github.com/yuxic9894/Pixiv-Ultimate-Downloader
// @version      0.1.0
// @description  Download original Pixiv illustrations and manga pages from pages you can access.
// @author       yuxic9894
// @match        https://www.pixiv.net/*
// @run-at       document-idle
// @grant        GM_download
// @grant        GM_xmlhttpRequest
// @connect      pximg.net
// @connect      pixiv.net
// @license      GPL-3.0-only
// ==/UserScript==

(() => {
  'use strict';

  const VERSION = '0.1.0';
  const PREFIX = '[Pixiv Ultimate Downloader]';
  const MAX_CONCURRENT = 2;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const state = {
    queue: [],
    active: 0,
    done: 0,
    failed: 0,
    paused: false,
    seen: new Set(),
    panel: null,
    status: null,
    progress: null,
    log: null,
    observer: null,
  };

  const log = (message) => {
    console.info(PREFIX, message);
    if (state.log) {
      const line = document.createElement('div');
      line.textContent = message;
      state.log.prepend(line);
      while (state.log.childElementCount > 80) state.log.lastChild.remove();
    }
  };

  const safeName = (value) => String(value || 'pixiv')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 150) || 'pixiv';

  const artworkIdFromUrl = (url) => {
    try {
      const match = new URL(url, location.href).pathname.match(/\/artworks\/(\d+)/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  };

  async function pixivJson(url) {
    const response = await fetch(url, {
      credentials: 'include',
      headers: { 'Accept': 'application/json' },
    });
    if (!response.ok) throw new Error('Pixiv 请求失败：HTTP ' + response.status);
    const data = await response.json();
    if (data.error) throw new Error(data.message || 'Pixiv 返回错误');
    return data.body;
  }

  function getPageTitle() {
    const title = document.querySelector('meta[property="og:title"]')?.content
      || document.title.replace(/\s*\|\s*pixiv.*$/i, '');
    return safeName(title);
  }

  async function getArtworkTasks(id) {
    const body = await pixivJson('/ajax/illust/' + encodeURIComponent(id) + '/pages');
    if (!Array.isArray(body) || body.length === 0) throw new Error('未取得作品页面数据');
    return body.map((page, index) => {
      const urls = page?.urls || {};
      const original = urls.original || urls.regular || urls.small;
      if (!original) throw new Error('第 ' + (index + 1) + ' 页没有可用图片地址');
      const ext = (original.match(/\.([a-zA-Z0-9]+)(?:\?|$)/) || [])[1] || 'jpg';
      return {
        url: original,
        filename: safeName(getPageTitle()) + '_' + id + (body.length > 1 ? '_p' + String(index + 1).padStart(2, '0') : '') + '.' + ext,
      };
    });
  }

  function collectVisibleArtworkIds() {
    const ids = new Set();
    document.querySelectorAll('a[href*="/artworks/"]').forEach((anchor) => {
      const id = artworkIdFromUrl(anchor.href);
      if (id) ids.add(id);
    });
    const current = artworkIdFromUrl(location.href);
    if (current) ids.add(current);
    return [...ids];
  }

  function downloadWithGM(task) {
    return new Promise((resolve, reject) => {
      if (typeof GM_download !== 'function') {
        reject(new Error('当前脚本管理器未提供 GM_download'));
        return;
      }
      GM_download({
        url: task.url,
        name: task.filename,
        saveAs: false,
        onload: () => resolve(),
        onerror: (error) => reject(new Error(error?.error || '下载失败')),
        ontimeout: () => reject(new Error('下载超时')),
      });
    });
  }

  async function downloadFallback(task) {
    const response = await fetch(task.url, { credentials: 'omit' });
    if (!response.ok) throw new Error('图片下载失败：HTTP ' + response.status);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = task.filename;
      anchor.style.display = 'none';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      await sleep(800);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function downloadTask(task) {
    try {
      if (typeof GM_download === 'function') await downloadWithGM(task);
      else await downloadFallback(task);
      state.done += 1;
      log('已下载：' + task.filename);
    } catch (error) {
      state.failed += 1;
      log('失败：' + task.filename + '（' + error.message + '）');
    }
    renderStatus();
  }

  function renderStatus() {
    if (!state.status) return;
    state.status.textContent = '队列 ' + state.queue.length + ' · 下载中 ' + state.active
      + ' · 成功 ' + state.done + ' · 失败 ' + state.failed
      + (state.paused ? ' · 已暂停' : '');
    if (state.progress) {
      const total = state.queue.length + state.active + state.done + state.failed;
      const finished = state.done + state.failed;
      state.progress.textContent = total ? Math.round(finished / total * 100) + '%' : '0%';
    }
  }

  async function pump() {
    while (!state.paused && state.active < MAX_CONCURRENT && state.queue.length) {
      const task = state.queue.shift();
      state.active += 1;
      renderStatus();
      downloadTask(task).finally(() => {
        state.active -= 1;
        renderStatus();
        pump();
      });
    }
    renderStatus();
  }

  function enqueue(tasks) {
    let added = 0;
    for (const task of tasks) {
      if (!task?.url || state.seen.has(task.url)) continue;
      state.seen.add(task.url);
      state.queue.push(task);
      added += 1;
    }
    log('加入队列：' + added + ' 个文件');
    pump();
  }

  async function addCurrentArtwork() {
    const id = artworkIdFromUrl(location.href);
    if (!id) {
      log('当前页面不是作品详情页。');
      return;
    }
    try {
      const tasks = await getArtworkTasks(id);
      enqueue(tasks);
    } catch (error) {
      log('读取作品失败：' + error.message);
    }
  }

  async function addVisibleWorks() {
    const ids = collectVisibleArtworkIds();
    if (!ids.length) {
      log('当前页面未发现可下载的作品链接。');
      return;
    }
    log('发现 ' + ids.length + ' 个作品，正在读取页面信息……');
    for (const id of ids) {
      try {
        const tasks = await getArtworkTasks(id);
        enqueue(tasks);
        await sleep(250);
      } catch (error) {
        log('作品 ' + id + ' 读取失败：' + error.message);
      }
    }
  }

  function createButton(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    Object.assign(button.style, {
      border: '1px solid #777', borderRadius: '7px', padding: '7px 9px',
      background: '#333', color: '#fff', cursor: 'pointer', fontSize: '12px',
    });
    return button;
  }

  function mountPanel() {
    if (state.panel || !document.body) return;
    const panel = document.createElement('section');
    panel.id = 'pud-panel';
    Object.assign(panel.style, {
      position: 'fixed', right: '18px', bottom: '18px', zIndex: '2147483647',
      width: '280px', maxHeight: '55vh', overflow: 'hidden',
      background: '#171717', color: '#f5f5f5', border: '1px solid #555',
      borderRadius: '12px', boxShadow: '0 4px 24px #0008',
      font: '13px/1.5 -apple-system,BlinkMacSystemFont,sans-serif',
    });

    const header = document.createElement('div');
    header.textContent = 'Pixiv Ultimate Downloader · v' + VERSION;
    Object.assign(header.style, { padding: '10px 12px', fontWeight: '700', borderBottom: '1px solid #444' });
    const controls = document.createElement('div');
    Object.assign(controls.style, { display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '10px 12px' });
    const status = document.createElement('div');
    status.style.padding = '0 12px 8px';
    const progress = document.createElement('span');
    const logBox = document.createElement('div');
    Object.assign(logBox.style, {
      padding: '8px 12px', borderTop: '1px solid #444', maxHeight: '140px',
      overflowY: 'auto', overflowWrap: 'anywhere', color: '#ccc', fontSize: '11px',
    });

    controls.append(
      createButton('下载当前作品', addCurrentArtwork),
      createButton('扫描当前页', addVisibleWorks),
      createButton('暂停 / 继续', () => { state.paused = !state.paused; renderStatus(); if (!state.paused) pump(); }),
      createButton('清空日志', () => { logBox.replaceChildren(); }),
      createButton('隐藏', () => { panel.remove(); state.panel = null; }),
    );
    status.append(progress);
    panel.append(header, controls, status, logBox);
    document.body.append(panel);
    Object.assign(state, { panel, status, progress, log: logBox });
    renderStatus();
    log('脚本已启动。Safari 下载行为需以实际 Tampermonkey 版本测试为准。');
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

  boot();
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      state.seen.clear();
      log('检测到页面导航：' + location.pathname);
    }
    if (!state.panel) mountPanel();
  }, 1200);
})();
