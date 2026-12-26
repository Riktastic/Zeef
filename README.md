# Zeef

**A browser extension that hides posts, videos and answers made by AI.**

They can look real and still be wrong. Zeef (Dutch for *sieve*) takes them out while you browse, on YouTube, social media, search engines, music websites and web shops.

![The same page without and with Zeef: a fake flower is folded up to one line](docs/img/demo.webp)

> **Beta.** Zeef works, but you can still find mistakes. Please [report them](../../issues/new/choose).

- **Clear reasons only.** Zeef hides something because of a label, a tag, a known AI channel or something you marked. When it isn't sure, the post stays.
- **One click brings it back.** Fold posts up, blur them, only mark them, or remove them.
- **Private.** Everything is checked on your own device. No account, no tracking, no server. [Every connection it makes](PRIVACY.md)
- **Not against AI.** Do you use Gemini, Copilot or Grok yourself? Zeef can leave it alone.

It misses AI that nobody labelled. [What it finds, and what it can't do](docs/guide.md)

## Install

Download the file for your browser from [Releases](../../releases).

**Chrome, Edge, Brave, Opera, Vivaldi:** unzip it, open `chrome://extensions`, switch on **Developer mode**, choose **Load unpacked** and pick the folder.

**Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick the file. Firefox forgets it when you close the browser, until Zeef is in the Firefox store.

## Build it yourself

```bash
npm install
npm run build    # writes dist/chromium, dist/firefox and dist/safari (not tested yet)
npm test
```

Start with [Contributing](CONTRIBUTING.md) and [How it works](docs/how-it-works.md).

## Thanks

Zeef uses lists that others keep up to date for free: [AiSList](https://github.com/Override92/AiSList), [loved.music](https://github.com/gounetmusic/loved-music-ai-artists), [Soul Over AI](https://github.com/xoundbyte/soul-over-ai), [Stevo's AI Blocklist](https://github.com/Stevoisiak/Stevos-AI-Blocklist) and the [Huge AI Blocklist](https://github.com/laylavish/uBlockOrigin-HUGE-AI-Blocklist). [All libraries, sources and licences](THIRD_PARTY.md)

[MIT licence](LICENSE). AiSList is only for non-commercial use.
