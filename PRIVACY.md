# Privacy

**Everything stays on your device.** Zeef has no server, no account, no tracking and no adverts. It collects nothing, sells nothing and shares nothing. Nobody can see what you watch, read or hide, and that includes the maker of Zeef.

You can check this yourself: all code is open, nothing in it is made unreadable, and [automatic tests](test/browser/test_privacy.py) watch every connection.

## When Zeef uses the internet

Every connection is a download. Zeef adds nothing about you, and sends no cookies, no login and not the address of the page you're on. The server at the other side sees your IP address, as with every download.

| When | From | What |
|---|---|---|
| Once a day (every half hour after a failure) | GitHub | The lists of AI channels and AI artists, the filter lists under *More*, and Zeef's own rules for websites |
| On YouTube, when a list doesn't say whose video it is | YouTube itself | The name of the channel. YouTube already knows which videos it put on your page |
| When you ask Zeef to check a picture | The website that shows the picture | The same picture again |
| When you switch on a check of the pictures in your feed, or of YouTube thumbnails (off at first) | The same servers that show you the pictures | The same pictures again, sometimes in a larger size |
| When you download the text model (off at first) | Hugging Face | The model, once. After that the check needs no internet |

**Don't use the internet by itself**, under *Settings*, *More*, *Privacy*, stops the first two and the checks in your feed.

Two things only happen when **you** do them: Google gets a picture if you add it on Google's own SynthID website, and the makers of the lists get a suggestion if you send it from the page *Give back*. What you post on GitHub is public.

## What Zeef saves on your device

You can see it under *Settings*, *Database*, and delete all of it with one button under *Settings*, *More*, *Privacy*.

- Your settings and lists, including the accounts, channels and artists you hide.
- The downloaded lists.
- Texts and pictures you marked: a fingerprint, the first 100 characters of the text, and a tiny preview of the picture. An exported file contains only the fingerprints. They can't be turned back into the text or picture, but somebody who has the same picture can tell that it's in the file.
- Videos you marked, and videos where YouTube showed its AI label while you watched: the ID and title, at most 3,000.
- For each YouTube channel that the voice check judged: the name and up to ten video IDs.
- Statistics: how many things of each kind Zeef caught on each day, for 400 days. Not what they were or where you saw them. To count nothing twice, short codes stay in the browser's memory until you close it.
- Which suggestions you opened under *Give back*, so that Zeef doesn't ask again.

Zeef doesn't save which pages you visit, what you search, buy or play, or what you type. Sound is held in memory for a few seconds and never saved.

**Private windows.** Zeef only works there if you allow it in your browser. It then saves no statistics, videos or voices. What you hide or mark yourself is saved, because you ask for it.

**Your browser** may copy settings of extensions to your other devices or to a backup. Zeef doesn't ask it to: it uses the storage that stays on this device (`storage.local`).

## Reports

"Report a mistake" sends nothing. It shows the technical structure of one post, and you copy it yourself. Text, names, links, pictures and long numbers are left out. Look it over before you share it.

## Permissions

| Permission | Why |
|---|---|
| The supported websites | To find and hide AI there |
| Four addresses on `raw.githubusercontent.com` | To download the lists and the rules |
| Storage, unlimited storage | For your settings and the lists |
| Alarms | For the daily update |
| Context menus | For the right-click options |
| Active tab, scripting | To check a page, or show the answer for a picture, when you ask |
| Offscreen (not in Firefox and Safari) | To run the checks of voices, pictures and texts on your computer |
| Other websites (optional) | Only asked when you use something that needs it: checking a picture, the pictures in your feed, or every page |

## For the stores

Zeef's use of information received from browser APIs follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including the Limited Use requirements. No data is transferred to anybody, used for adverts or credit, or read by people.

Questions? [Open an issue](https://github.com/Riktastic/Zeef/issues), or for a leak, see [SECURITY.md](SECURITY.md). Changes to this page are visible in its history on GitHub.
