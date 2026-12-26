# How Zeef works

```mermaid
flowchart LR
  subgraph page [In the web page]
    content[page/content.js: finds and hides posts]
    listen[sites/youtube/listen.js: takes sound samples]
    feed[page/pictures.js: looks at pictures]
  end
  subgraph ext [In the extension]
    background[background/: lists and settings]
    voice[checks/voice/worker.js: AI voice model]
    marks[checks/marks/worker.js: marks in pictures]
    text[checks/text/worker.js: optional AI text model]
  end
  store[(Storage on your device)]
  github[GitHub: lists of channels and artists, site rules]
  content <--> background
  listen --> background --> voice
  feed --> background --> marks
  content --> background --> text
  background <--> store
  github -- once a day --> background
```

## The route of a post

1. The website adds a post. A `MutationObserver` in `page/content.js` notices, and waits 0.2 seconds so that many changes become one check.
2. `scan()` finds all posts with the selector for that site in `sites/`.
3. For each post it looks for a reason to hide it, and stops at the first one:
   1. an account you hide
   2. a text you marked as AI, or a near copy of it
   3. a YouTube channel on your list, on the community list, or with an AI voice
   4. an AI label from the site, chatbot text left in the post, an AI author, or an AI hashtag
   5. an AI mark in a picture or video, if you switched that on
4. A reason becomes two attributes on the post: `data-zeef` (the look) and `data-zeef-why` (the reason). `page/content.css` does the rest. No element is moved or removed.
5. The result is remembered. A post is only checked again when its content changes, because sites reuse elements while you scroll.

A list you allow always wins over the community list and the voice check.

## Known and unknown websites

| | Websites Zeef knows | All other websites |
|---|---|---|
| Folder | `sites/` and `page/` | `anywhere/` |
| Knows where things are? | Yes, from the `rules.js` of that website | No. It looks for the article with what most websites share |
| Works | Always | When somebody asks, or on every page if that is switched on |
| Does | Hides the AI post, video or answer | Only tells what it found, and hides nothing |

Both use the same checks from `checks/`, which know nothing about websites.

`page/content.js` does what all known websites need. What only one kind needs is in its `page.js`, called an *adapter*: YouTube has channels, social media have accounts, search engines have an answer above the results and pictures, web shops have summaries, and music websites have artists.

Larger extensions split their source in the same way. We compared these in December 2026:

| Project | Known websites | Unknown websites | What we share with it |
|---|---|---|---|
| [Autoconsent](https://github.com/duckduckgo/autoconsent), DuckDuckGo | `rules/` as data, `lib/cmps/` for what needs code | `lib/heuristics.ts` | Data first, code only when needed, and a base that does nothing by itself |
| [Dark Reader](https://github.com/darkreader/darkreader) | `src/config/` with fixes for each website | `src/generators/`, `src/inject/` | A general method, with exceptions for each website in separate files |
| [AI Off](https://github.com/joecool1493/aioff) | One data file for each website | | Rules that are data, and names that show which website they belong to |

## Three places where code runs

| Place | Files | Can do | Can't do |
|---|---|---|---|
| The web page, separate from the site's own scripts | `sites/`, `page/`, `anywhere/` | Read and mark posts | Download from other sites |
| The background, stopped by the browser when idle | `background/` | Downloads, lists, menus | Remember things in variables. Everything lasting is in storage |
| Threads | `checks/voice/worker.js`, `checks/marks/worker.js`, `checks/text/worker.js` | Heavy work without slowing a page | Reach the page or storage |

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
| `ownAi` | AI that somebody uses on purpose, by its name in `sites/own-ai.js` |
| `aiVideos` | IDs of videos with YouTube's AI label |
| `aiText` | Is the optional text model downloaded? Its files are in the browser's Cache Storage |
| `heard` | Voice results: up to ten video IDs for each channel |
| `knownTexts`, `knownImages`, `knownThumbs` | Fingerprints of what you marked, and tiny previews |
| `videos` | IDs of YouTube videos you marked |
| `shared` | Suggestions somebody opened or doesn't want to share |
| `stats` | How many of each kind were caught: in total and for each day |
| `names` | Readable names for the database: first words, titles and names of artists |
| `listText`, `listArtists`, `artistNames`, `listInfo`, `listFailed` | The lists of channels and artists, how long they are and when they arrived, and when an update last failed |
| `filterLists`, `filters` | Addresses of extra filter lists, and the lines from them that Zeef can use |
| `rules`, `rulesAt` | Downloaded site rules |
| `warned` | When Zeef last told you that a site changed, so it does so once a day |

## Why it is built this way

- **Attributes instead of removing posts.** Sites such as Facebook break when elements disappear.
- **Exact labels instead of words in a text.** A post that discusses AI isn't an AI post, so a label must be the complete text of an element.
- **Never hide because of writing style.** Such detectors make mistakes. The optional [text check](text.md) only adds a mark.
- **Shops by their own sentence.** Names inside a page differ for each country and change often. The sentence "AI-generated from the text of customer reviews" has to stay. Zeef hides the block around it, stops before a review, a price or the next heading, and does nothing if it would only hide the sentence itself.
- **Artists by their id, never by name.** AI projects often take the name of a real artist.
- **No framework.** Nothing to update, and anybody can read the code in a browser.
- **Rules as data.** `rules.json` can repair a site within a day, and can't contain code. `sites/update.js` refuses everything it doesn't expect.
