# Publishing

## Which edition?

`npm run package` makes four files in `release/`:

| Edition | Size | For |
|---|---|---|
| **without-voice** | 6 MB | The stores. A small download, and quicker to review |
| complete | 90 MB | People who also want the check for AI voices |

Both may be shared: all parts have a clear licence, see [THIRD_PARTY.md](../THIRD_PARTY.md). Starting a store with the small edition is easier. You can add the voice check in a later version: settings stay as they are.

The list of AI channels (AiSList) is for non-commercial use only. Zeef must stay free, without paid extras or adverts, or use another list.

## On GitHub

1. Push to `main`. GitHub runs the tests.
2. `package.json` has your project under `zeef.github`. Installed copies download `rules.json` from there, so **that only works when the repository is public**.
3. Protect `main` (*Settings*, *Rules*): that file reaches every user.
4. To release: describe the version in `CHANGELOG.md`, raise `version` in `package.json`, and push a tag such as `v0.10.0`. GitHub makes a release with the four files.

## The website

`website/` is a page with a live demo, which runs the same files as the extension. `npm run website` writes it to `dist/website`; open it with a small web server, such as `npx serve dist/website`.

To put it online: *Settings*, *Pages*, *Source*: **GitHub Actions**. Then start *website* once under *Actions*. After that, every change on `main` updates it. The address becomes `https://<owner>.github.io/<project>/`. GitHub only offers this for public repositories, or for private ones with a paid plan. The website itself is always public.

## Checklist before every release

The automatic tests use small copies of each site. They can't notice that a site changed, so check by hand, signed in:

- [ ] YouTube, on a computer and a phone: a listed channel is hidden on the home page and in search
- [ ] Facebook, Instagram, Threads, TikTok, X, Reddit, LinkedIn, Pinterest: a post labelled as AI is hidden, its neighbours aren't
- [ ] Google: an AI answer is hidden, and all normal results are visible
- [ ] A real Gemini picture is recognised by its star, with a right-click and in a feed
- [ ] The popup and settings on an Android phone
- [ ] Only the complete edition: an AI voice pauses the video, a real voice doesn't, and the sound is never interrupted

## Edge

1. Register at <https://partner.microsoft.com/dashboard/microsoftedge>.
2. Upload `zeef-edge-<version>-without-voice.zip`.
3. Copy the texts, permission answers and pictures from [`store/`](../store/listing.md).

## Firefox, including Android

Firefox only keeps add-ons that Mozilla signed.

1. Sign in at <https://addons.mozilla.org/developers/> and submit `zeef-firefox-<version>-without-voice.zip`.
2. Choose **On this site** to list it publicly. That's also the way to Android.
3. Tick **Firefox for Android** only after you tested on a real phone.
4. Mozilla asks whether the code was changed by a tool. Answer **no**: the files are copied as they are. The files in `vendor/` are unchanged files from their makers. The source of `kernel.wasm` is next to it, with the command that builds it.

`npm run lint:firefox` runs Mozilla's own check first. It should report 0 errors.

## Chrome

The Edge file also works in Chrome. The same texts can be used at <https://chrome.google.com/webstore/devconsole>.
