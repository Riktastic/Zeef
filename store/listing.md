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
Private: everything stays on your device. No account, no tracking, no adverts, no server. One button deletes everything Zeef saved.
Honest: Zeef only hides something when there is a clear sign. It will miss AI that nobody labelled.
Open: the source code is on GitHub.
Beta: Zeef works, but you can still find mistakes. Please report them on GitHub.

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
Privé: alles blijft op je eigen apparaat. Geen account, geen tracking, geen reclame, geen server. Met één knop verwijder je alles wat Zeef bewaart.
Eerlijk: Zeef verbergt alleen iets als er een duidelijk teken is. AI die niemand heeft gemarkeerd, kan Zeef missen.
Open: de broncode staat op GitHub.
Bèta: Zeef werkt, maar je kunt nog fouten tegenkomen. Meld ze op GitHub.

Zeef is niet tegen AI-hulpmiddelen. Het filtert alleen wat ze als informatie publiceren.

## Answers for the review

The stores ask nearly the same questions. Copy these.

**Category:** Productivity (Chrome, Edge, Opera), Privacy & Security or Other (Firefox), Utilities (Apple).

**Single purpose:** Hiding or marking AI-made content on websites.

**Privacy policy:** `https://github.com/Riktastic/Zeef/blob/main/PRIVACY.md`. The repository must be public first.

**Does it collect or send personal data?** No. In Chrome's form: tick none of the kinds of data, and tick the three statements below them. Edge: **No**. Firefox reads it from the manifest (`data_collection_permissions: none`). Apple: **Data Not Collected**.

**Remote code:** No. All code is in the package, readable and not minified, except for unchanged libraries in `vendor/`. Zeef downloads data files: lists of channels and artists, filter lists of which only simple CSS selectors are used, and rules for websites. When somebody asks for it, it also downloads an AI model for text from Hugging Face: numbers that the included ONNX Runtime calculates with. Everything is checked before use.

**WebAssembly (`wasm-unsafe-eval`):** For ONNX Runtime of Microsoft, which runs the models, and for `vendor/pattern-detector/kernel.wasm`, which looks for invisible patterns in a picture when somebody switches that on. Its source is included as `kernel.ts`.

| Permission | Why |
|---|---|
| Access to the supported websites | To find and hide AI-made posts, videos, answers and summaries there. This is the single purpose |
| Access to `raw.githubusercontent.com` | To download the lists and the rules for websites, once a day |
| `storage`, `unlimitedStorage` | Settings, the list of channels with more than 180,000 lines, and the optional text model |
| `alarms` | One update a day |
| `contextMenus` | Hiding a channel, post or account, and checking a picture, with a right-click |
| `activeTab`, `scripting` | Checking the text of the open page, and showing the answer for a picture, when somebody asks |
| `offscreen` | Checking pictures, texts and voices without slowing the page. Not in Firefox and Safari |
| All websites (optional) | Only asked when somebody checks a picture, or switches on the check of every page |

**How to test:** open Google and search for something that gives an AI answer: it folds up to a bar. On Reddit, a post with #midjourney in the title does the same. Click the bar to see the post. No account is needed.

## Pictures

`npm run build && python3 store/make.py` makes them from the real extension, in `store/screenshots/`:

| File | Size | For |
|---|---|---|
| `en-1` to `en-3`, `nl-1` to `nl-3` | 1280 × 800 | Chrome, Edge, Firefox |
| `opera-1` to `opera-3` | 612 × 408 | Opera |
| `tile` | 440 × 280 | Chrome (needed), Edge |
| `marquee` | 1400 × 560 | Chrome (optional), Edge |
| `logo-300` | 300 × 300 | Edge |
| `logo-1024` | 1024 × 1024 | Apple |

The icon of 128 pixels is `src/assets/icon128.png`. `store/logo.svg` is for print.
