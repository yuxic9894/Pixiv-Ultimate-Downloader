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
