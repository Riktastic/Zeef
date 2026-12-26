# The check of written text

An experiment, off until somebody downloads the model: *Settings*, *Experiments*. Computers only.

It uses the small multilingual model of [SlopTotal](https://github.com/pablocaeg/sloptotal) (MIT), a young project with few users. The owner of Zeef chose it knowing that. It gives long posts the mark "Probably AI text", and adds a line to *Is this text written by AI?* in the popup. **It never hides anything.**

## How it works

1. `ui/options.js` downloads two files (597 MB) straight from the makers on [Hugging Face](https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small), always the same version. A file that differs from the expected SHA-256 fingerprint is refused. They stay in the browser's own storage.
2. `checks/text/judge.js` skips texts under 80 words and languages other than English and Dutch. It cuts a longer text into pieces of 350 words: the start, the middle and the end.
3. `checks/text/worker.js` gives every piece a score, in a separate thread: [tokenizers.js](https://github.com/huggingface/tokenizers.js) of Hugging Face makes numbers of the words, and ONNX Runtime runs the model.
4. `checks/text/judge.js` says "AI" when the score is over the limit of that language. Of a longer text, two pieces must agree.

`page/guess.js` checks one post at a time, and only posts on the screen. The text never leaves the computer.

## What it finds

Measured in December 2026 with the extension itself, in Chromium on a GitHub computer, on 1,619 public texts of SlopTotal's own test set. "Wrong" means that a text by a person got the answer "AI".

| Texts | AI found | Wrong |
|---|---|---|
| English | 84 of 630 (13%) | 1 of 675, a text that AI had polished |
| Dutch | 35 of 74 (47%) | 0 of 60 |
| English AI text, rewritten to avoid detection | 9 of 90 | |
| English text by people, polished or continued by AI | | 0 of 90 |

It differs much per kind of text: 26 of 45 AI essays in the style of language learners were found, and none of 45 AI posts from Reddit.

Please keep in mind:
- We chose the limits on these same texts, so real mistakes will be more frequent than this table shows. 60 Dutch texts are too few to promise anything.
- The makers of the model made this test set too.
- New AI models write differently. "No clear answer" never means that a person wrote it.

## Time and memory

About 1.5 seconds for each piece of text, and 3 to 7 seconds to start. The browser used about 2.2 GB while starting, 0.9 GB while working, and gave that back after three quiet minutes.

Without `checks/text/outline.js` it used over 3 GB, because ONNX Runtime then keeps all numbers of the model twice.

## Why this one

We ran three detectors on the same texts, with the limit for each set so that 1% of the English texts by people were called AI:

| Detector | English AI found | Dutch | Seconds per text |
|---|---|---|---|
| [Desklib](https://huggingface.co/desklib/ai-text-detector-v1.01), large | 40% | Hardly better than chance at a useful limit | 2.7 |
| **SlopTotal**, small | 31% | Works, with its own limit | 0.4 |
| [Fakespot](https://huggingface.co/fakespot-ai/roberta-base-ai-text-detection-v1) | 24% | Doesn't work | 0.7 |

Zeef's limits are stricter than 1%, so it finds less than this table shows.

## Measuring again

Do this before you change the version of the model in `checks/text/model.js`.

```bash
git clone https://github.com/pablocaeg/sloptotal /tmp/sloptotal     # for its test texts; we used version b1b45bd
npm run build
python3 tools/text/in_browser.py /tmp/sloptotal result.json         # the extension itself, takes about 1.5 hours
python3 tools/text/compare.py /tmp/sloptotal desklib desklib.json   # another detector; needs torch and transformers
```
