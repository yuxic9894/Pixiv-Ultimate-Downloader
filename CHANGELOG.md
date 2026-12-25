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
