# Using Zeef

## What it finds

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
| Any image, as an experiment | Whether it has the invisible pattern of Google's or OpenAI's picture AI, checked on your own computer. If you switch it on, also by itself in your feed and for YouTube thumbnails, with a mark |

## Use

Zeef works as soon as it is installed. The first page asks two things, and both already have a good answer:

1. **How much should Zeef block?** A slider with three steps: only when certain, balanced, or as much as possible.
2. **What should happen to AI posts?** Fold up, blur, only mark or remove.

Zeef's button opens a small window:

![Zeef's popup: a sieve with the number of AI items it caught](img/popup.png)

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

- **A mistake?** Click Zeef's button and choose **Hide or report a post**. Pick the post, choose **Report a mistake**, check what will be copied, and paste it in a [new issue](../../../issues/new/choose). Names, messages, links and pictures are left out.
- **A site changed?** If Zeef finds no posts on a page that should have them, it tells you.
- **Repairs arrive by themselves.** Zeef checks once a day for new site rules, so most repairs don't need a new version.

## What it can't do

Please read this before you trust it.

- **It misses things.** Unlabelled AI posts and pictures stay visible.
- **AI voices: careful, not complete.** In our tests it recognised a little over half (56%) of the short samples from voice generators it learned from, and fewer from generators it didn't know. It flagged none of 60 recorded business calls. Popular paid services such as ElevenLabs were not tested. [All numbers](voice.md).
- **Pictures: only marked ones.** Most AI pictures carry no mark that survives sharing. An experiment under *More* in the settings also looks for the invisible patterns of Google and OpenAI, such as SynthID. That check is sometimes wrong, so it never hides anything by itself. [Details](images.md).
- **Text: evidence first.** Zeef only hides a text for a clear sign, such as a label or forgotten chatbot text. An optional experiment also guesses from the writing. In our test it found 13% of English and 47% of Dutch AI texts. It can be wrong, so it only adds a mark. "No signs found" doesn't mean a person wrote it. [Details](text.md).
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

[How Zeef handles failures](failures.md) describes every case, for developers.
