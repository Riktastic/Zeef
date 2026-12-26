# Privacy

Zeef collects nothing and has no server.

**Connections Zeef makes**
- Once a day it downloads the lists of AI channels and AI artists from `raw.githubusercontent.com`. If that fails, it tries again every half hour. GitHub sees your IP address, as with any download. You can turn this off in the settings.
- Once a day it downloads new site rules (`rules.json`) from this project on GitHub. You can turn this off in the settings.
- YouTube doesn't always say in a list which channel made a video. Zeef then asks YouTube itself, without your login. YouTube already knows which videos it put on your page.
- If you right-click an image and ask Zeef to check it, Zeef downloads that image again from the site it came from.
- If you switch on "AI marks in pictures", Zeef downloads the pictures in your feed again from the same servers, without your login.
- The experimental SynthID check downloads the picture you chose, from the site it came from, and checks it on your computer. If you also want Google's answer, **you** add the picture on Google's website, and Google receives it from you. Zeef sends nothing.

- If you download the text check, it comes from `huggingface.co`, which then sees your IP address. After that the check needs no internet, and the texts stay on your computer.

- Once a day it downloads the filter lists under *Your lists* from GitHub: Stevo's AI Blocklist, and any list you add yourself. You can remove them there.

**Shops and music**

On Amazon, eBay, Spotify and YouTube Music, Zeef reads the page to find AI summaries and artists. What you buy, search or play isn't saved or sent.

**Sharing with the makers of the lists**

Zeef never shares anything by itself. On the page *Give back*, you choose one channel or artist and fill in a short form. Zeef then opens GitHub or your email program with that text, and **you** send it. What you post on GitHub is public. Zeef remembers which suggestions you opened, so it doesn't ask again.

**What stays on your device**

You can see and delete all of this in the settings, under *Database* and *Statistics*.

- Statistics: how many things of each kind Zeef caught on each day, for 400 days. Not what they were or where you saw them. To count nothing twice, short codes of what was counted stay in the browser's memory until you close it. You can switch this off.
- IDs of videos you marked as AI.
- To make the database readable: the first words (at most 100 characters) of texts you marked, the titles of videos with YouTube's AI label, and the names of artists on your lists. An exported file doesn't contain these.
- The IDs of videos where YouTube showed its AI label while you watched, at most 3,000. You can clear them in the settings.
- Your settings, your lists (including accounts you hide), and for each YouTube channel the voice check judged: the channel name and up to ten video IDs. "Forget these results" in the settings deletes these.
- Sound is held in memory for a few seconds and then discarded. It is never saved or sent.

- Your database of known AI content: fingerprints of the pictures and texts you marked, and tiny previews of the pictures. An exported file contains only the fingerprints, which can't be turned back into the picture or text. Somebody who has the same picture can tell that it's in the file.

**Reports**

"Report a mistake" sends nothing. It shows a report of one post's technical structure, and you copy it yourself. It contains element names, technical names such as `class`, and AI labels you tick. Other text, names, links, pictures and long numbers are left out. Look it over before you share it.

**Permissions**

| Permission | Why |
|---|---|
| The supported sites | To find and hide AI posts there |
| `raw.githubusercontent.com/Override92` | To download the list of AI channels |
| `raw.githubusercontent.com/gounetmusic` | To download the list of AI artists |
| `raw.githubusercontent.com/Stevoisiak` | To download Stevo's AI Blocklist |
| `raw.githubusercontent.com`, this project | To download new site rules |
| Storage, unlimited storage | For your settings and the list |
| Alarms | For the daily update |
| Context menus | For the right-click options |
| Active tab, scripting | To check a page or show an image result when you ask |
| Offscreen (Edge only) | To run the voice, picture and text checks outside the page |
| Picture servers of the social sites (optional) | Only asked if you switch on the picture check for feeds |
| All websites (optional) | Only asked if you check an image or switch on "Articles written by AI" |
