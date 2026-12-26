# Contributing

Thank you for helping. The most useful contributions are fixes in `src/sites/` when a website changes, exact AI label texts in other languages, and reports of real content that was hidden by mistake.

## Getting started

```bash
npm install          # tools that check the code, nothing for the extension itself
npm run build        # writes dist/chromium and dist/firefox
npm test             # unit tests, a few seconds
npm run lint         # mistakes and layout; "npm run format" repairs the layout
```

Load `dist/chromium` in Edge (`edge://extensions`, **Load unpacked**), or `dist/firefox/manifest.json` in Firefox (`about:debugging`). After a change: build again and click *Reload*.

## Where things are

```
src/
  sites/        websites that Zeef knows. In each folder: rules.js (where things are) and page.js (what only they need)
    youtube/    channels, video titles, YouTube's own AI label, taking sound samples
    social/     Facebook, Instagram, Threads, TikTok, X, Reddit, LinkedIn and Pinterest
    search/     AI answers in Google, Bing, DuckDuckGo, Yahoo, Brave and Ecosia, and pictures from AI websites
    shops/      AI summaries on Amazon and eBay
    music/      AI artists on Spotify and YouTube Music
    update.js   downloads newer rules
  page/         what those websites share: checking, hiding, marking and reporting posts
  anywhere/     websites that Zeef does not know: finding the article, and websites that make AI pictures
  checks/       ways to recognise AI. They know nothing about websites, so everything above can use them
    words.js    AI labels and hashtags
    evidence.js what a text says about itself, and forgotten chatbot text
    prints.js   fingerprints of texts and pictures you marked
    marks/      marks in picture files and pixels
    voice/      the voice check, with its model
    text/       the optional check of written text
  background/   lists, downloads, menus, pictures
  ui/           popup, settings, welcome page and the SynthID check
  shared/       settings and threads, used everywhere
  vendor/       code by others, never edited
  assets/       icons and font
  _locales/     every text people see, one folder for each language
scripts/        building, packaging, checking the channel list
test/unit/      quick tests, without a browser
test/browser/   tests in real browsers
test/fixtures/  pictures and videos for the tests, drawn by make.py
tools/voice/    training and measuring the voice model
tools/text/     measuring the text model
docs/           guides
store/          texts and pictures for the stores
licenses/       licence texts of the libraries
```

`scripts/files.mjs` decides which file loads where and in which order. Add a new file there.

| To change... | Look in |
|---|---|
| where Zeef finds posts on a website | `rules.js` in that website's folder in `src/sites/` |
| something that only one kind of website needs | `page.js` in the same folder |
| what happens on websites Zeef doesn't know | `src/anywhere/` |
| the wording of AI labels and hashtags | `src/checks/words.js` |
| the list of websites for AI pictures | `src/anywhere/generators.js` |
| a setting | `DEFAULTS` in `src/shared/settings.js` |
| how hidden posts look | `src/page/content.css` |
| a text | `src/_locales/` |
| what the background can do for a page | `handlers` in `src/background/background.js` |

## Repairing a site

1. Somebody reports a mistake with **Report a mistake**. The report shows the post's structure.
2. Change the site's `rules.js` in `src/sites/` (or a label in `src/checks/words.js`) and raise `RULES_VERSION` in `src/sites/sites.js` by one.
3. Update the copy of the page in `test/browser/pages.py`, run `npm run build` and the tests.
4. Commit everything, **including `rules.json`**. Installed copies pick it up within a day.

`rules.json` can only change where Zeef looks and which labels it knows. `src/sites/update.js` refuses everything else, so new websites, permissions or code still need a new version. Because this file reaches everyone, protect the main branch and review every change to it: a wrong rule can hide too much.

## Adding a website

- **Another list of channels or artists:** add its maker to `MAKERS` in `src/ui/share.js`, and follow their own rules for suggestions. Don't add a way to send many at once: the makers check everything by hand.
- **A filter list for everybody:** put its address in `filterLists` in `src/shared/settings.js`, and its name and licence in `THIRD_PARTY.md` and the README. Only lines that hide something with ordinary CSS on a known website are used, see `src/sites/filters.js`.
- **A social website or search engine:** add it to `rules.js` in `src/sites/social/` or `src/sites/search/`, with a small copy of its page in `test/browser/pages.py`. Nothing else is needed.
- **Another kind of website:** make a folder in `src/sites/` with a `rules.js` and a `page.js`, and list both in `scripts/files.mjs`. The top of `src/page/content.js` explains what `page.js` can do.

A test fails when `page/`, `anywhere/` or `checks/` mention a website by name. That keeps the split clear.

## Texts and languages

Every text is in `src/_locales/<language>/messages.json`. Code and HTML only use its name: `Z.t('isOn')` or `data-t="isOn"`.

- **Change a text:** edit it in each language.
- **Add a language:** copy the `en` folder to, for example, `it`, and translate the `message` parts. Keep `$1` and `$2`; Zeef fills them in. Nothing else has to change.
- `npm test` fails when a text is missing in a language, when nothing uses it, or when `$1` was lost.

Write for people who rarely use a computer: short sentences, say what a button does, no technical words.

## Upkeep

| What | How often | Who |
|---|---|---|
| The channel list | Daily | By itself |
| Is the channel list still readable? | Weekly | GitHub runs `.github/workflows/weekly.yml` and mails you when it fails |
| Is the text model still at its address? | Weekly | The same |
| A site changed its layout | When somebody reports it | "Repairing a site" above |
| A new version | When needed | Add it to `CHANGELOG.md`, raise `version` in `package.json`, push a tag such as `v0.9.0` |

`THIRD_PARTY.md` lists the few parts by others, with their versions. None of them has to be kept up to date to keep working.

## Rules we follow

Rule zero: **keep it small.** A new check has to catch a lot, be easy to explain, and need no unknown project. The two exceptions are in [THIRD_PARTY.md](THIRD_PARTY.md).

1. **Hiding something human is worse than missing something AI.** Every new rule needs a test that shows what it does *not* match.
2. **Filter information, not tools.** No rules that hide AI buttons or menus.
3. **Nothing leaves the device.** No analytics and no online checks.
4. **Only set attributes on the page.** Moving or removing elements breaks websites.
5. **A failure shows the post.** "Couldn't check" is never "no signs of AI". See [docs/failures.md](docs/failures.md).
6. Comments explain *why*.

## Tests

```bash
npm test                                     # unit tests
pip install -r test/requirements.txt && playwright install chromium
npm run test:browser                         # everything your computer can run, with a summary
python3 test/browser/run.py feeds pictures   # only some
```

| Test | What it checks | Needs |
|---|---|---|
| `without_voice` | The edition without the voice check | |
| `feeds` | Hiding on copies of all supported sites, and speed | |
| `settings` | Popup, welcome page, settings, all languages, dark mode | |
| `report` | Hiding and reporting a post, rule updates | |
| `failures` | No internet, damaged settings, full disk, missing files | |
| `pictures` | Marks, your own database, the SynthID check | |
| `text` | The optional text check, with a tiny stand-in for its model | |
| `voice` | An AI voice and a real one | `CLIP_AI` and `CLIP_HUMAN`: two webm videos |
| `firefox` | The main things again in Firefox | `GECKODRIVER`, and `FIREFOX` if it isn't in its usual place |
| `voice_firefox` | Voices in Firefox | all of the above and a sound device |

When a browser test fails, look in `test/browser/screenshots/`. `test/browser/pages.py` holds small copies of page structures. When a site changes, update that copy and the site's `rules.js` together.

GitHub runs the unit tests, the lint and the Chromium tests for every change.
