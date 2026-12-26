# What can go wrong

Four rules decide what Zeef does when something fails:

1. **Show the post.** A fault never hides anything.
2. **"Couldn't check" is not "no signs of AI".** A failed check never gives a verdict.
3. **Keep what works.** An old list is better than none, and one bad post or setting doesn't stop the rest.
4. **Tell people when they can do something.** Otherwise write a line to the browser's console, starting with `Zeef`.

## All cases

| What fails | What Zeef does | What people see | Tested |
|---|---|---|---|
| No internet, or GitHub is down | Keeps the old list, tries again every 30 minutes (alarm `retry`) | A line under *Updates* in the settings | yes |
| Computer was off for days | Downloads new lists when the browser starts | Nothing | |
| The downloaded list is nearly empty | Refuses it and keeps the old one | The same line | |
| Downloaded site rules are strange | Refuses the whole file and keeps the old rules | Nothing | yes |
| A server accepts the connection but never answers | Gives up: 15 seconds for a picture, 30 for rules, 60 for a list | Pictures: "couldn't open" | yes |
| Saved settings are damaged | Damaged values get their standard value, the others stay (`clean` in `shared/settings.js`) | Nothing | yes |
| Saving fails, for example because the disk is full | Nothing is lost that was saved before | "That didn't save" | yes |
| The popup or settings can't start | | A message in place of an empty window | |
| Something strange in one post | Leaves that post visible and checks the others | Nothing | yes |
| A site changed its layout | Notices after 20 seconds without posts and looks for new rules | A message once a day, and "!" on the button | yes |
| A picture can't be downloaded or opened, or is too large | No verdict | "Zeef couldn't open this picture" | yes |
| The picture thread crashes or hangs | Stops it, and starts a new one for the next picture | The same message | yes |
| The voice model is damaged or there's too little memory | No verdict, and the video keeps playing. After two failures it stops trying on that page | "Listening didn't work" in the popup | yes |
| The text model doesn't arrive completely, or differs from what we expect | Refuses it. The check stays off | "The download didn't finish" | yes |
| The text check can't start, for example with too little memory | No verdict and no mark | "The writing could not be checked" | |
| Zeef is updated or removed while a page is open | The old script stops quietly. Hidden posts can still be opened | Nothing. Reload to use the new version | yes |
| A file that isn't from Zeef is imported | Refuses it and changes nothing | "This isn't a list from Zeef" | yes |
| The SynthID page can't load a picture | Hides the save button | How to save the picture by hand | yes |
| The offline pattern check can't start | No verdict. The check at Google still works | "This check didn't work" | yes |
| No permission for pictures or every page | The switch goes back to off | The switch | |

"Tested" means that an automatic test breaks this on purpose. Most are in `test/browser/test_failures.py`; the others are in `test_report.py` and `test_pictures.py`.

## For code you add

- Download with `Z.download(url, seconds)`. It gives up in time and throws when the server reports an error.
- Read settings with `Z.read(...)`, never straight from storage.
- In the popup and settings, save with `store.set(...)`. It returns `false` and shows a message when saving fails.
- In a page, talk to the background with `send(...)`. It returns `null` when that fails.
- An empty `catch` needs a comment that says why nothing has to happen.

## Finding the cause

1. **On a website:** press F12, open *Console*, and search for `Zeef`.
2. **In the background, Edge:** open `edge://extensions`, find Zeef, and click *service worker*.
3. **In the background, Firefox:** open `about:debugging#/runtime/this-firefox` and click *Inspect*.
