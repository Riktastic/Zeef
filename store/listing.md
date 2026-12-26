# Store texts

Copy these to the store. The name and short description come from `src/_locales/`, so change them there.

## English

**Name:** Zeef: hide AI-made content

**Short description:** Hides AI-made videos, posts and answers while you browse. Everything is checked on your own device.

**Description:**

AI-made posts, videos and answers can contain false information that looks real. Zeef (Dutch for "sieve") filters them out while you browse, so more of what you see comes from people.

What Zeef hides:
- Posts that Facebook, Instagram, Threads, TikTok, X, Reddit, LinkedIn or Pinterest label as AI
- YouTube channels on a list of AI channels, kept by volunteers
- AI answers above the results of Google, Bing, DuckDuckGo, Yahoo, Brave and Ecosia
- Pictures from AI websites when you search in Google or Bing
- AI summaries on Amazon and eBay
- Known AI artists on the websites of Spotify and YouTube Music
- Posts with hashtags such as #aiart
- Accounts, posts and pictures you choose yourself

You decide what happens: fold a post up, blur it, only mark it, or remove it. One click always brings it back.

Simple: one big button switches Zeef on or off.
Private: no account, no tracking, no server. Everything is checked on your own device.
Honest: Zeef only hides something when there is a clear sign. It will miss AI that nobody labelled.
Open: the source code is on GitHub.

Zeef isn't against AI tools. It only filters what they publish as information.

## Nederlands

**Beschrijving:**

Berichten, video's en antwoorden die met AI zijn gemaakt, kunnen onjuiste informatie bevatten die echt lijkt. Zeef filtert ze weg terwijl je op internet bent. Zo komt meer van wat je ziet van mensen.

Wat Zeef verbergt:
- Berichten die Facebook, Instagram, Threads, TikTok, X, Reddit, LinkedIn of Pinterest een AI-label geven
- YouTube-kanalen op een lijst met AI-kanalen die vrijwilligers bijhouden
- AI-antwoorden boven de resultaten van Google, Bing, DuckDuckGo, Yahoo, Brave en Ecosia
- Foto's van AI-websites als je zoekt in Google of Bing
- AI-samenvattingen bij Amazon en eBay
- Bekende AI-artiesten op de websites van Spotify en YouTube Music
- Berichten met hashtags zoals #aiart
- Accounts, berichten en foto's die je zelf kiest

Jij bepaalt wat er gebeurt: een bericht inklappen, vervagen, alleen markeren of weghalen. Met één klik zie je het weer.

Eenvoudig: met één grote knop zet je Zeef aan of uit.
Privé: geen account, geen tracking, geen server. Alles wordt op je eigen apparaat gecontroleerd.
Eerlijk: Zeef verbergt alleen iets als er een duidelijk teken is. AI die niemand heeft gemarkeerd, kan Zeef missen.
Open: de broncode staat op GitHub.

Zeef is niet tegen AI-hulpmiddelen. Het filtert alleen wat ze als informatie publiceren.

## Answers for the review

**Single purpose:** hiding or marking AI-made content on websites.

**Remote code:** no. Zeef downloads a few data files (lists of channels and artists, and site rules). When somebody asks for it, it also downloads an AI model for text from Hugging Face: numbers that the included ONNX Runtime calculates with. Everything is checked, and nothing of it is code.

**Data collection:** none.

**WebAssembly (`wasm-unsafe-eval`):** for ONNX Runtime of Microsoft, which runs the voice and text models, and for `vendor/pattern-detector/kernel.wasm`, which looks for invisible patterns in one picture when somebody asks. Its source is included as `kernel.ts`.

| Permission | Why |
|---|---|
| Access to the supported websites | To find and hide AI posts there |
| Access to `raw.githubusercontent.com` | To download the channel list and the site rules |
| `storage`, `unlimitedStorage` | Settings and the channel list, which has more than 180,000 lines |
| `alarms` | One update a day |
| `contextMenus` | Hiding a channel or account, and checking a picture, with a right-click |
| `activeTab`, `scripting` | Checking the text of the open page, and showing the answer for a picture, when somebody asks |
| `offscreen` (Edge) | Checking pictures without slowing the page |
| All websites (optional) | Only asked when somebody checks a picture or switches on the check of every page |

**How to test:** open Google and search for something that gives an AI answer: it folds up to a bar. On Reddit, a post with #midjourney in the title does the same. Click the bar to see the post.

## Pictures

In `store/screenshots/`, 1280 by 800 pixels, made by `store/make.py`. The icon is `src/assets/icon128.png`, made by `tools/logo/make.py`, with a version for print in `store/logo.svg`.

**Privacy policy:** link to `PRIVACY.md` on GitHub.
