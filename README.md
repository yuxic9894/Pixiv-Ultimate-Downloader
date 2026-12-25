# Pixiv Ultimate Downloader

A Tampermonkey userscript for downloading original Pixiv illustration and manga pages that are available to your signed-in account.

**Status: early MVP (0.1.0).** This is an initial implementation, not a feature-complete replacement for Powerful Pixiv Downloader.

## Supported in this version

- Floating control panel on Pixiv.
- Download all pages of the currently opened illustration/manga.
- Scan artwork links currently present in the page DOM (for example, loaded search results or a user profile) and enqueue their original pages.
- Two concurrent downloads, queue status, pause/resume, duplicate URL suppression, and basic failure logging.
- Uses Pixiv's same-origin page data endpoint and the original image URL returned by Pixiv.

## Not yet implemented

Bookmarks/favorites pagination, automatic infinite-scroll harvesting, rankings pagination, ugoira conversion (the original ugoira ZIP is a future target), novels, persistent download history, configurable filename templates, and a full retry/task-management interface.

## Install

1. Install Tampermonkey for Safari from its official distribution and enable it for pixiv.net.
2. Open the raw userscript file in this repository: [pixiv-ultimate-downloader.user.js](./pixiv-ultimate-downloader.user.js).
3. Use Tampermonkey's install prompt.
4. Open Pixiv while signed in. The panel appears at the lower-right corner.

Safari support depends on the current Safari and Tampermonkey versions. This project avoids Chrome-only extension APIs, but Safari's download prompts, filename handling, and userscript-manager permissions must be validated on the target machine. If downloads are blocked, check Tampermonkey's website access and download permissions first.

## Usage

- **Download current work**: on an artwork page, retrieves the page list and queues every available original page.
- **Scan current page**: finds artwork links already present in the DOM and queues each work's pages. Scroll/load more content first if you want more results.
- **Pause / resume**: pauses starting new queue items; an already-running download may finish.
- **Hide**: removes the panel until the page is reloaded.

## Privacy and safety

- No Pixiv cookies, session tokens, or account data are transmitted to any third-party server.
- Requests are made directly to Pixiv using the browser's existing signed-in session.
- Downloads use the original image URLs provided by Pixiv for content visible to the signed-in account.
- No paywall, access-control, or account-permission bypass is implemented.
- Keep concurrency low and use the tool in accordance with Pixiv's terms and applicable law.

## Development

The userscript is intentionally dependency-free. The initial implementation uses browser Fetch, MutationObserver, DOM APIs, and Tampermonkey's `GM_download` grant.

Issues and pull requests are welcome.
