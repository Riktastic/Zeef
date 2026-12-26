# How Zeef works

## The route of a post

1. The website adds a post. A `MutationObserver` in `page/content.js` notices, and waits 0.2 seconds so that many changes become one check.
2. `scan()` finds all posts with the selector for that site in `shared/sites.js`.
3. For each post it looks for a reason to hide it, and stops at the first one:
   1. an account you hide
   2. a text you marked as AI, or a near copy of it
   3. a YouTube channel on your list, on the community list, or with an AI voice
   4. an AI label from the site, chatbot text left in the post, an AI author, or an AI hashtag
   5. an AI mark in a picture or video, if you switched that on
4. A reason becomes two attributes on the post: `data-zeef` (the look) and `data-zeef-why` (the reason). `page/content.css` does the rest. No element is moved or removed.
5. The result is remembered. A post is only checked again when its content changes, because sites reuse elements while you scroll.

A list you allow always wins over the community list and the voice check.

## Three places where code runs

| Place | Files | Can do | Can't do |
|---|---|---|---|
| The web page, separate from the site's own scripts | `page/`, `voice/listen.js`, `marks/feed.js` | Read and mark posts | Download from other sites |
| The background, stopped by the browser when idle | `background/` | Downloads, lists, menus | Remember things in variables. Everything lasting is in storage |
| Threads | `voice/worker.js`, `marks/worker.js`, `text/worker.js` | Heavy work without slowing a page | Reach the page or storage |

Edge doesn't let a background script start threads. There, a hidden page (`background/engine.html`) does that. Firefox starts them from the background directly.

## Messages

Parts talk with `runtime.sendMessage({ type, ... })`. Each `type` is a function in `handlers` in `background/background.js`. When a handler fails, the answer is `null`, except for `hear`, which returns `{ error }`. Handlers that change your data wait for each other, so two tabs can't overwrite each other's change.

## What is saved

All of it is in `storage.local`, on your device only. The standard values are in `DEFAULTS` in `shared/settings.js`. Always read with `Z.read('name')`, which repairs damaged values.

| Name | What |
|---|---|
| `enabled`, `mode`, `channels`, `labels`, ... | Settings |
| `blocked`, `allowed`, `accounts` | Your lists |
| `extraLabels`, `extraHashtags`, `trustedSites`, `sitesOff` | Your additions and exceptions |
| `aiVideos` | IDs of videos with YouTube's AI label |
| `aiText` | Is the optional text model downloaded? Its files are in the browser's Cache Storage |
| `heard` | Voice results: up to ten video IDs for each channel |
| `knownTexts`, `knownImages`, `knownThumbs` | Fingerprints of what you marked, and tiny previews |
| `listText`, `listInfo`, `listFailed` | The community list, when it arrived, and when an update last failed |
| `rules`, `rulesAt` | Downloaded site rules |
| `warned` | When Zeef last told you that a site changed, so it does so once a day |

## Why it is built this way

- **Attributes instead of removing posts.** Sites such as Facebook break when elements disappear.
- **Exact labels instead of words in a text.** A post that discusses AI isn't an AI post, so a label must be the complete text of an element.
- **Never hide because of writing style.** Such detectors make mistakes. The optional [text check](text.md) only adds a mark.
- **No framework.** Nothing to update, and anybody can read the code in a browser.
- **Rules as data.** `rules.json` can repair a site within a day, and can't contain code. `shared/rules.js` refuses everything it doesn't expect.
