# Publishing

## Which edition?

`npm run package` makes the files in `release/`:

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
4. To release: raise `version` in `package.json`, describe it in `CHANGELOG.md` and push. Then open *Actions*, choose **release** and click **Run workflow**. GitHub runs all tests and makes a release with the files for Chromium and Firefox, marked as beta. The file for Safari stays out until it's tested.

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

## The stores

First make the repository public: the privacy policy, the rules that repair websites and the links to GitHub need that. Then run `npm run package`. The texts, answers and pictures are in [`store/`](../store/listing.md). Start with the edition **without-voice**.

| Store | Also for | File | Account |
|---|---|---|---|
| [Chrome Web Store](https://chrome.google.com/webstore/devconsole) | Brave, Vivaldi and other browsers based on Chromium | `zeef-chromium-…-without-voice.zip` | Google, with a small payment once |
| [Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) | | the same file | Microsoft, free |
| [Opera add-ons](https://addons.opera.com/developer/) | Opera GX | the same file | Opera, free |
| [Firefox Add-ons](https://addons.mozilla.org/developers/) | Firefox on Android | `zeef-firefox-…-without-voice.zip` | Mozilla, free |
| [App Store](https://appstoreconnect.apple.com/) | Mac, iPhone, iPad | `zeef-safari-…-without-voice.zip` | Apple Developer Program, paid every year |

`test/unit/privacy.test.js` checks the rules of the stores that a computer can check: the length of names and descriptions, the icons, the permissions, and that no text names another browser, which Edge doesn't allow.

### Chrome

Fill in *Store listing*, *Privacy* and *Distribution*. The small tile (440 × 280) is needed too. Choose the visibility *Unlisted* for a beta that only people with the link can install.

### Edge

Under *Availability* you can hide the extension from search while it is a beta. Every language in the package needs a description and a logo of 300 × 300.

### Opera

People who can't wait can install Zeef from the Chrome Web Store in Opera too. The review is by hand and can take long.

### Firefox, including Android

Firefox only keeps add-ons that Mozilla signed.

1. Choose **On this site** to list it publicly. That's also the way to Android.
2. Tick **Firefox for Android** only after you tested on a real phone.
3. Mozilla asks whether the code was changed by a tool. Answer **no**: the files are copied as they are. The files in `vendor/` are unchanged files from their makers. The source of `kernel.wasm` is next to it, with the command that builds it.

`npm run lint:firefox` runs Mozilla's own check first. It should report 0 errors.

### Safari

**Not tested yet.** The package follows Apple's rules on paper, but nobody has run it in Safari. Test it before you offer it to anyone.

1. Make an app record in App Store Connect.
2. Upload the zip with the [Safari Web Extension Packager](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect). This needs no Mac.
3. Try it yourself with TestFlight, on a Mac and an iPhone, with the checklist above.
4. Only then send it in for review.
