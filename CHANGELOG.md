# Changes

## 0.26.0
- Everything Zeef draws takes the background, text colour and letters of the website. A bar is now dark on a dark website, also when your computer is in light mode.
- The "AI" mark and the messages at the bottom use the same quiet colours. Blurred posts have round corners.

## 0.25.1
- Repair: with *Remove*, removed videos no longer leave holes on YouTube's home page. The next videos move up.

## 0.25.0
- Experiment: looks for the invisible patterns of Google and OpenAI in YouTube thumbnails, and puts a mark on the video. Off until you switch it on, and it never hides anything.

## 0.24.1
- Repair: a blurred or folded AI answer no longer covers the menus and search suggestions of the website.

## 0.24.0
- Zeef is now officially in beta.
- Privacy: a page under *More* that says when Zeef uses the internet and what it saves, a switch to never use the internet by itself, and a button that deletes everything.
- Privacy: in a private window Zeef no longer saves statistics, labelled videos or voices.
- One file for Chrome, Edge, Brave, Opera and Vivaldi (`zeef-chromium`), and a first file for Safari that still has to be tested.
- New tests watch all network traffic, and check the rules of the stores.

## 0.23.0
- The four choices for AI posts each have a small drawing of what you will see.
- Experiment: looks for the invisible patterns of Google and OpenAI by itself in the pictures of your feed, and puts a mark on the post. Off until you switch it on, and it never hides anything.
- Links to GitHub in the settings: suggest an idea, or report a problem.
- A website with a live demo that runs Zeef's own code (`website/`).

## 0.22.0
- *AI you use yourself*: do you use or pay for Gemini, Copilot, Grok or another AI in a website? Choose it in the settings or in the popup, and Zeef leaves its answers and buttons alone. AI posts and videos by others stay hidden.
- The check of every page stays silent on websites where you talk to an AI yourself, such as ChatGPT and Gemini.
- Music and shopping share one folded part in the settings.

## 0.21.0
- Simpler settings: four pages in the menu instead of eight, and what people rarely need is folded up. Each folded part says how much of it is on.
- The database shows the first few items, and more when you ask. Channels, accounts and pictures you hid are only there now, and no longer in a second place.

## 0.20.0
- *Give back*: suggest the AI channels and artists you hid to the makers of the lists, or report a mistake on a list. Zeef fills in their own form, with evidence, and you send it yourself.
- The same page names everybody who makes the lists that Zeef uses.

## 0.19.0
- Statistics: how many videos, posts, texts, AI answers, summaries, pictures and songs Zeef caught today, in 7 days and in total. Only numbers, on your own device.
- Right-click a video, a post or selected text to add it to your database. Pictures already had this.
- The popup can add the video that is open. This also works on phones.

## 0.18.0
- A page with everything in your database, under *Settings, Database*. Search it, see why something is hidden, and remove it.
- The same page searches the downloaded lists of AI channels and artists, and can always show somebody who is on them by mistake.
- From now on Zeef remembers the first words of a text you mark, the title of a video with YouTube's label, and the name of an artist, so you can recognise them. Only on your own device.

## 0.17.0
- Zeef also speaks German, French and Spanish. It follows the language of the browser.
- A video is no longer hidden because of AI in its title. Who wants that can switch it on in the settings.

## 0.16.1
- A new logo: a round sieve that has caught an AI sparkle. The button in the popup matches it.

## 0.16.0
- Uses Stevo's AI Blocklist, which hides more AI summaries and AI buttons on the websites Zeef knows. You can remove it under *Your lists*.
- Extra filter lists: add a list on GitHub that was made for uBlock Origin, under *Your lists*. Zeef updates it every day and uses the lines that hide something on the websites it knows.

## 0.15.0
- Google and Bing: hides pictures from websites for AI pictures, such as Midjourney and Civitai, when you search for pictures.
- Amazon and eBay: hides summaries written by AI. The reviews that people wrote stay.
- The websites of Spotify and YouTube Music: hides songs, albums and artists of known AI artists, and says so when one plays. Uses the list of loved.music, and artists who say themselves that they use AI.
- Pictures and cards that stand next to each other are blurred when you choose "Fold up", because a bar would break the row.

## 0.14.0
- Hides AI answers in Bing, DuckDuckGo, Yahoo, Brave Search and Ecosia, and in Google in more countries.
- The source is split into websites that Zeef knows (`sites/`, one folder for each kind), websites that it doesn't know (`anywhere/`), and ways to recognise AI that both use (`checks/`).

## 0.13.1
- Setting up takes two questions: a slider for how much Zeef should block, and what should happen to AI posts.
- The settings have a menu with five parts: look, what to look for, your lists, experiments and updates. Related settings are together, and "For advanced users" is gone.

## 0.13.0
- Experiment: guesses whether a text was written by AI, with the model of SlopTotal. An optional download of 597 MB, for English and Dutch. It marks long posts and helps "Is this text written by AI?", and never hides anything.
- The offline check for invisible patterns, such as SynthID, is back as an experiment.

## 0.12.1
- The voice model is built again from Meta's original. Zeef no longer uses a file from a small project without a clear licence.

## 0.12.0
- Only well-known projects from now on. The offline pattern detector from 0.10.0 is gone: it was a few days old and hardly known. The check on Google's own website stays.

## 0.11.0
- YouTube search results and recommendations: hides videos whose title says they are AI, and videos where YouTube showed its AI label when you opened them.
- Recommendations beside a video: finds hidden channels again. YouTube no longer links to the channel there.
- Shorts in lists are checked too.

## 0.10.1
- Websites for AI pictures, such as Civitai and Midjourney, are recognised by the address of the page. The popup, both picture checks and the check of every page now say so.
- A message on YouTube when the title of a video calls its own content AI, such as "Top 10 AI songs".
- Finds YouTube's own AI label in its new places: in the player, and on top of Shorts.

## 0.10.0
- Experiment: looks for the invisible patterns of Google's and OpenAI's picture AI, such as SynthID, on your own computer. It also helps with the official check at Google.
- An edition without the voice check: about 2 MB in place of 91 MB.
- The source is sorted into folders by task, with one list of what loads where.
- Stricter tests, checks of the code style, and pictures for the tests that everybody may use.
- Texts and pictures for the stores.

## 0.9.1
- No internet: Zeef tries again every half hour, and the settings say when an update failed.
- A damaged setting no longer stops Zeef. It gets its standard value back.
- Downloads that never finish are given up, so they don't hold up other checks.
- A picture that can't be opened is no longer reported as "no signs of AI".
- One strange post no longer stops the check of a page.
- Clear messages when saving fails or a window can't open.
- Licence texts of all libraries are included. New guides: how it works, and failures.

## 0.9.0
- New popup: one large sieve switches Zeef on or off and shows how many AI items it caught.
- New settings in plain words, which save themselves, and a short welcome page.
- Two new looks: blur, and a small "AI" mark.
- "Hide or report a post" replaces "Zeef got this wrong", with one button for each choice. "Show this post" also takes its account or channel off your list.
- Dutch next to English.

## 0.8.0
- Recognises near-copies of texts you marked as AI.

## 0.7.0
- Your own database of known AI pictures and texts, with export and import.
