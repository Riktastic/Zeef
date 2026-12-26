# Zeef

**Hides AI-made videos, posts and answers while you browse.** For Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Firefox on Android.

> **Beta.** Zeef works, but you can still find mistakes. Please [report them](../../issues/new/choose).

AI-made content can contain false information that looks real. Zeef (Dutch for *sieve*) takes it out of your feeds, so more of what you read and hear comes from people. It isn't against AI tools: it leaves them alone and only filters what they publish as information.

**Everything stays on your device.** There is no account, no server, no tracking and no adverts, and nothing about you is ever sent. [Privacy](PRIVACY.md) names every connection that Zeef makes, and automatic tests watch them.

[Install](#install) | [Use](#use) | [What it can't do](#what-it-cant-do) | [If something goes wrong](#if-something-goes-wrong) | [How it works](#how-it-works) | [Libraries and sources](#libraries-and-sources) | [For developers](#for-developers)

## What it does

| Where | What Zeef hides or tells you |
|---|---|
| YouTube | Channels on a community list of AI channels, channels you choose, and YouTube's own AI video summaries |
| YouTube, search results and recommendations | Videos where you saw YouTube's AI label before. If you switch it on, also videos whose title says they are AI |
| YouTube, the open video | A message when YouTube labels it as AI |
| YouTube, while you watch | Listens to a few seconds and pauses the video if the voice sounds like AI |
| Facebook, Instagram, Threads, TikTok, X, Reddit, LinkedIn, Pinterest | Posts the site labels as AI, posts by Grok, and posts with hashtags such as #aiart |
| The same social sites | Every post from an account you choose to hide, and posts with chatbot text left in them |
| Google, Bing, DuckDuckGo, Yahoo, Brave Search and Ecosia | AI answers above the results |
| Google and Bing, searching for pictures | Pictures from websites for AI pictures, such as Midjourney and Civitai |
| Amazon and eBay | Summaries written by AI. The reviews of people stay |
| The websites of Spotify and YouTube Music | Songs, albums and artists of known AI artists, with a message when one plays |
| Your own database | Copies of pictures and texts you marked as AI, also when a picture was resized or a few words were changed. You can export and import it |
| Any website, when you ask | Whether the **text** shows signs of AI |
| Long posts and texts, as an experiment | Whether the writing looks like AI, in English and Dutch. Needs a download of 597 MB |
| Social feeds, if you switch it on | Pictures with an AI mark, and videos with Google's AI star in the corner |
| Any image, when you ask | Whether the file or its pixels carry an AI mark, including Content Credentials (C2PA) |
| Any image, as an experiment | Whether it has the invisible pattern of Google's or OpenAI's picture AI, checked on your own computer. If you switch it on, also by itself in your feed, with a mark on the post |

You choose what happens to an AI post:

| Choice | What you see |
|---|---|
| **Fold up** (standard) | A thin bar with the reason. Click it to see the post |
| **Blur** | The post keeps its size but can't be read. Click it to see it |
| **Only mark** | Everything stays readable, with a small "AI" mark at the top right |
| **Remove** | The post is gone |

![Zeef's popup: a sieve with the number of AI items it caught](docs/img/popup.png)

Zeef speaks English, Dutch, German, French and Spanish, and follows the language of your browser. It also follows its light or dark mode.

## Install

Zeef isn't in the stores yet. Download the file for your browser from the *Releases* page.

**Chrome, Edge, Brave, Opera or Vivaldi**
1. Unzip `zeef-chromium-<version>.zip` in a folder you will keep.
2. Open `chrome://extensions` (your browser changes the address by itself) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

**Firefox on a computer**
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and choose `zeef-firefox-<version>.zip`.

Firefox removes temporary add-ons when it closes. To keep Zeef, and to use it on Android, it must be signed by Mozilla first. See [Publishing](docs/publishing.md).

Zeef needs Firefox 149 or newer, or a browser based on Chromium 116 or newer. There is also a file for **Safari**, which still has to be tested: see [Publishing](docs/publishing.md).

## Use

Zeef works as soon as it is installed. The first page asks two things, and both already have a good answer:

1. **How much should Zeef block?** A slider with three steps: only when certain, balanced, or as much as possible.
2. **What should happen to AI posts?** Fold up, blur, only mark or remove.

Zeef's button opens a small window:

- Click the **sieve** to switch Zeef on or off.
- **I use Gemini** (or Copilot, Grok, ...): on a website with its own AI. Zeef then shows its answers and buttons.
- **Hide or report a post**: pick a post on the page, then hide it (and its copies), hide the whole account, or show it again.
- **Is this text written by AI?** checks the page you're on.

**Settings** has four pages, and saves every change at once. What people rarely need is folded up:

| Page | What you can do there |
|---|---|
| Blocking | Move the slider, choose what happens to AI posts, or switch each check on or off yourself |
| Database | Search everything Zeef saved and the downloaded lists, see why something is hidden, and remove it. Also the statistics |
| Give back | Suggest what you hid to the makers of the lists, or report a mistake on a list |
| More | Privacy, updates, experiments (computers only), filter lists made for uBlock Origin, extra words to look for, and links to suggest an idea or report a problem |

On a computer you can also right-click a video, post, picture or selected text to add it to your database, and a channel or account to hide it.

On phones, listening for AI voices starts switched off, because it uses more battery and about 500 MB of memory while it works.

### AI you use yourself

Zeef isn't against AI. If you use or pay for Gemini, Copilot, Search Assist, Brave AI, Yahoo AI, Ecosia AI, Grok or Meta AI, choose it under *Settings, Blocking, AI you use yourself*. Zeef then doesn't hide its answers and buttons, and doesn't use filter lists on its websites. AI posts and videos by others stay hidden. Zeef never touches separate AI websites such as ChatGPT.

## When something is wrong

- **A mistake?** Click Zeef's button and choose **Hide or report a post**. Pick the post, choose **Report a mistake**, check what will be copied, and paste it in a [new issue](../../issues/new/choose). Names, messages, links and pictures are left out.
- **A site changed?** If Zeef finds no posts on a page that should have them, it tells you.
- **Repairs arrive by themselves.** Zeef checks once a day for new site rules, so most repairs don't need a new version.

## What it can't do

Please read this before you trust it.

- **It misses things.** Unlabelled AI posts and pictures stay visible.
- **AI voices: careful, not complete.** In our tests it recognised a little over half (56%) of the short samples from voice generators it learned from, and fewer from generators it didn't know. It flagged none of 60 recorded business calls. Popular paid services such as ElevenLabs were not tested. [All numbers](docs/voice.md).
- **Pictures: only marked ones.** Most AI pictures carry no mark that survives sharing. An experiment under *More* in the settings also looks for the invisible patterns of Google and OpenAI, such as SynthID. That check is sometimes wrong, so it never hides anything by itself. [Details](docs/images.md).
- **Text: evidence first.** Zeef only hides a text for a clear sign, such as a label or forgotten chatbot text. An optional experiment also guesses from the writing. In our test it found 13% of English and 47% of Dutch AI texts. It can be wrong, so it only adds a mark. "No signs found" doesn't mean a person wrote it. [Details](docs/text.md).
- **A site built with AI is fine.** Zeef looks at the content and not at how the page was designed.
- **AI artists: only on websites.** An extension can't change the Spotify app. The list for Spotify is updated every day. The one for YouTube Music is short and no longer grows, so much AI music stays visible there.
- **Shops: found by their own sentence.** Zeef recognises a summary by the line that says AI made it. If a shop doesn't say so, the summary stays. We couldn't test this on the real websites of Amazon and eBay yet.
- **AI doesn't mean false, and human doesn't mean true.** Zeef only tells you where something came from.
- **Sites change.** When one changes its layout, that part can stop working until the site rules are updated.

## If something goes wrong

Zeef follows one rule: **when in doubt, show the post.** A fault may never hide something by accident, and "I couldn't check this" is never shown as "no signs of AI".

| What you see | What to do |
|---|---|
| Zeef's button is missing | Click the puzzle piece in your browser and then the pin (Edge) or eye next to Zeef |
| Nothing is hidden on a website | Open Zeef's button: is the sieve on, and is Zeef on for this website? Reload the page |
| "Zeef can't find any posts" | The website changed. Use **Report a mistake**. Everything stays visible until it's repaired |
| "The last update didn't work" | Check your internet connection. Zeef keeps the old list and tries again every half hour |
| "That didn't save" | Your disk may be full. Free some space and try again |
| "Listening didn't work" | Reload the page. The voice check needs about 500 MB of free memory |
| "Zeef couldn't open this picture" | The website doesn't let Zeef download it, or it's too large |
| "The writing could not be checked" | Close some tabs: the text check needs about 2 GB of free memory to start. Or remove the download in the settings and download it again |
| Zeef pauses videos too often | Settings, *Blocking*, *YouTube*, *Pause a video that sounds like AI* |

[How Zeef handles failures](docs/failures.md) describes every case, for developers.

## How it works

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

The only regular downloads are a few text files from GitHub. Nothing about you or the pages you visit is sent. [How it works](docs/how-it-works.md) follows one post from page to verdict.

## Libraries and sources

**Included in Zeef**

| What | Used for | Version | Licence |
|---|---|---|---|
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), Microsoft | Runs the voice and text models in your browser | 1.31.1 | MIT |
| [Silero VAD](https://github.com/snakers4/silero-vad), Silero Team | Hears whether somebody is speaking | 6.3 | MIT |
| [XLS-R 300M](https://huggingface.co/facebook/wav2vec2-xls-r-300m), Meta AI | First five layers: turns speech into numbers for our own classifier | | Apache 2.0 |
| [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), Braille Institute | The letters in the popup and settings | | SIL OFL 1.1 |
| [Pattern detector](https://github.com/Rinne414/SynthID-detector), Rinne414 | Experiment: finds invisible patterns of Google's and OpenAI's picture AI | 25 December 2026 | MIT |
| [tokenizers.js](https://github.com/huggingface/tokenizers.js), Hugging Face | Experiment: turns words into numbers for the text model | 0.3.0 | Apache 2.0 |

**Lists that come with Zeef**

| What | Used for | Version | Licence |
|---|---|---|---|
| [Soul Over AI](https://github.com/xoundbyte/soul-over-ai) | Artists on Spotify and YouTube Music who say themselves that they use AI | 11 March 2026, a selection | CC BY 4.0 |
| [Huge AI Blocklist](https://github.com/laylavish/uBlockOrigin-HUGE-AI-Blocklist), laylavish and contributors | Websites for AI pictures | 2 October 2025, a selection | CC0 |

**Downloaded by your browser**

| What | Used for | Licence |
|---|---|---|
| [AiSList](https://github.com/Override92/AiSList), Override92 and contributors | List of AI channels on YouTube | CC BY-NC 4.0: not for commercial use |
| [AI artists](https://github.com/gounetmusic/loved-music-ai-artists), [loved.music](https://loved.music) | List of AI artists on Spotify, checked by hand | CC BY 4.0 |
| [Stevo's AI Blocklist](https://github.com/Stevoisiak/Stevos-AI-Blocklist), Stevoisiak | More AI summaries and AI buttons to hide, on the websites Zeef knows. You can remove it under *More* | MIT |
| [SlopTotal, small multilingual model](https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small) | Experiment: guesses whether a text was written by AI. Only when you click *Download* | MIT |

The pattern detector and SlopTotal are young projects with few users. That is why both are experiments, start switched off, and never hide anything.

**Methods and research we built on**

- [AI Off](https://github.com/joecool1493/aioff) (MIT): the names of the blocks with AI answers in Bing, DuckDuckGo, Brave, Yahoo and Ecosia.
- [invisible-watermark](https://github.com/ShieldMnt/invisible-watermark): how the hidden watermark of Stable Diffusion is made. Zeef reads it with its own code.
- [Detecting Audio Deepfakes on the Edge](https://arxiv.org/abs/2606.30780) (Pascu, Oneata, Cucu and Müller, 2026): a few layers of a speech model with a simple classifier.
- [XLS-R](https://arxiv.org/abs/2111.09296) (Babu and others, 2021): the speech model itself.

Everything else is written for Zeef and uses no framework. The recordings used for training, the tools for testing and all remarks about licences are in [THIRD_PARTY.md](THIRD_PARTY.md). The full licence texts are in [`licenses/`](licenses) and travel with every download.

## For developers

You need [Node.js](https://nodejs.org) 22.2 or newer. The extension itself has no dependencies; `npm install` only fetches the tools that check the code.

```bash
npm run build           # writes dist/chromium, dist/firefox and dist/safari
npm test                # quick tests
npm run website         # writes the website with the live demo to dist/website
npm run package         # makes the files for the stores, in release/
```

| Guide | About |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | Where things are, repairing a site, adding a language, all tests |
| [How it works](docs/how-it-works.md) | The route of a post, messages, saved data, design choices |
| [Failures](docs/failures.md) | What can go wrong and what Zeef does then |
| [Voices](docs/voice.md) | The voice check and its measurements |
| [Pictures and texts](docs/images.md) | Marks, fingerprints and their measurements |
| [Written text](docs/text.md) | The optional text check and its measurements |
| [Publishing](docs/publishing.md) | GitHub, the website and the stores of all browsers |
| [Store texts](store/listing.md) | Descriptions, permission answers and screenshots for the stores |
| [Security](SECURITY.md) | Reporting a leak, and what protects users |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each version |

## Licence

Zeef's own code has the [MIT licence](LICENSE). The channel list may not be used commercially, so a commercial version of Zeef needs another list. [Privacy](PRIVACY.md) explains what stays on your device.
