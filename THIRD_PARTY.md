# Libraries and sources

The full licence texts are in [`licenses/`](licenses). `scripts/build.mjs` copies them into every download, because the licences ask for that.

## Included

| Part | Licence | Files |
|---|---|---|
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1, Microsoft | MIT | `src/vendor/onnxruntime/` |
| [Silero VAD](https://github.com/snakers4/silero-vad) 6.3 | MIT | `src/checks/voice/model/vad.onnx` |
| [XLS-R 300M](https://huggingface.co/facebook/wav2vec2-xls-r-300m), Meta AI: the first layers, reduced to 8 bits, with our own classifier added | Apache 2.0 | `src/checks/voice/model/model.*.bin` |
| [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), Braille Institute | SIL OFL 1.1 | `src/assets/fonts/` |
| [Pattern detector](https://github.com/Rinne414/SynthID-detector) `1ea506e`, Rinne414. Its patterns are averages of public picture sets (Apache 2.0 and CC BY 4.0, [listed by its maker](https://github.com/Rinne414/SynthID-detector/blob/main/results/DATASETS.md)) | MIT | `src/vendor/pattern-detector/` |
| [tokenizers.js](https://github.com/huggingface/tokenizers.js) 0.3.0, Hugging Face | Apache 2.0 | `src/vendor/tokenizers/` |
| [SlopTotal](https://huggingface.co/sloptotal/multilingual-fast-ai-detector-small) small multilingual model, version `78d0234`, based on [mmBERT](https://huggingface.co/jhu-clsp/mmBERT-small) | MIT | not included; downloaded by users who ask for it |
| [Soul Over AI](https://github.com/xoundbyte/soul-over-ai), version of 11 March 2026: only the artists who say themselves that they use AI | CC BY 4.0 | `src/sites/music/known-artists.js`, made by `tools/music/from_soul_over_ai.py` |
| [Huge AI Blocklist](https://github.com/laylavish/uBlockOrigin-HUGE-AI-Blocklist), laylavish and contributors, version of 2 October 2025: about 50 websites for AI pictures, picked by hand | CC0 1.0 | `src/anywhere/generators.js` |
| [AI artists](https://github.com/gounetmusic/loved-music-ai-artists) of [loved.music](https://loved.music) | CC BY 4.0 | not included; downloaded by each user |
| [Stevo's AI Blocklist](https://github.com/Stevoisiak/Stevos-AI-Blocklist), Stevoisiak. Its maintainer doesn't want AI agents to work with the list, so the lines themselves are only read by Zeef in the user's browser | MIT | not included; downloaded by each user |
| [AiSList](https://github.com/Override92/AiSList), Override92 and contributors | CC BY-NC 4.0 | not included; downloaded by each user |

## Photos on the website

Only in `website/photos/`, not in the extension. They come with scikit-image and scikit-learn.

| Photo | By | Licence |
|---|---|---|
| `coffee` | Rachel Michetti, Pikolo Espresso Bar | CC0 1.0 |
| `cat` | Stefan van der Walt | CC0 1.0 |
| `rocket` | SpaceX | Public domain |
| `flower`, and `ai-flower` with other colours | [vultilion](https://www.flickr.com/photos/vultilion/6056698931/) | CC BY 2.0 |
| `ai-palace` and `ai-temple`, with another sky and other colours | [danielbuechele](https://www.flickr.com/photos/danielbuechele/6061409035/) | CC BY 2.0 |

The three with "ai" in their name are ordinary photos, edited to look like AI pictures.

## Methods

- [XLS-R](https://arxiv.org/abs/2111.09296) (Babu and others, 2021): the speech model itself.

The names of the blocks with AI answers on five search engines come from [AI Off](https://github.com/joecool1493/aioff) (MIT, `licenses/aioff-MIT.txt`), version of 14 October 2026.

The labels of eBay come from [its own design guide](https://playbook.ebay.com/foundations/generative-ai).

The hidden watermark is read with our own code, following the method of
[invisible-watermark](https://github.com/ShieldMnt/invisible-watermark) (MIT). The star is our own drawing; no logo files are included.

### Voice model

The layers come from [Meta's original XLS-R 300M](https://huggingface.co/facebook/wav2vec2-xls-r-300m), revision `1a640f3`, Apache 2.0. `tools/voice/from_meta.py` takes the first five, reduces them to 8 bits and adds our own classifier.

The idea of using the first layers with a simple classifier comes from [*Detecting Audio Deepfakes on the Edge*](https://arxiv.org/abs/2606.30780) (Pascu, Oneata, Cucu, Müller, 2026). Nothing of that project is included.

## Training the voice check

None of this is included. The licences are those named by each source.

| Real recordings and noise | From | Licence |
|---|---|---|
| Audiobooks and noise | [DNS Challenge](https://github.com/microsoft/DNS-Challenge), Microsoft. The speech comes from [LibriVox](https://librivox.org) | LibriVox: public domain. Noise: mixed, see their list |
| VCTK (Edinburgh) speech | [MS-SNSD](https://github.com/microsoft/MS-SNSD), Microsoft | See their list |
| Acted emotions | [CREMA-D](https://github.com/CheyneyComputerScience/CREMA-D) | ODbL 1.0 |
| Business calls | [Earnings-21 and Earnings-22](https://github.com/revdotcom/speech-datasets), Rev | See their pages |

The AI voices were made with [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache 2.0) and its ready-made models: Kitten TTS, Kokoro, Matcha, Piper (LibriTTS, Ryan, Alan and Nathalie), Pocket TTS, Supertonic, Coqui CSS10 and VITS VCTK. `tools/voice/generate.py` has their exact names.

The scripts use NumPy, SciPy, scikit-learn, SoundFile, ONNX and ONNX Runtime for Python.

## Testing

Only needed by developers: [ESLint](https://eslint.org) and [Prettier](https://prettier.io) for JavaScript, [Ruff](https://docs.astral.sh/ruff/) for Python, [c2pa-python](https://github.com/contentauth/c2pa-python) for signed test pictures, [Playwright](https://playwright.dev/python/) for Chromium, [Selenium](https://www.selenium.dev) for Firefox, and Mozilla's [addons-linter](https://github.com/mozilla/addons-linter).

## Lists we looked at and don't use

- [Spotify AI Blocker](https://github.com/CennoxX/spotify-ai-blocker) (MIT) has five times as many artists, but one automatic check above 50% is enough to be added. Zeef only hides what is certain.
- The other artists of Soul Over AI are suspicions, without a statement by the artist.
- The rest of the Huge AI Blocklist also has ordinary websites, chatbots and tools.

## Adding something

Prefer writing a few lines ourselves. Otherwise only use well-known projects: from an established organisation or with many users, kept up to date for at least a year, and with a clear licence. The pattern detector and SlopTotal don't meet this. The owner of Zeef chose them as experiments, on two conditions: they start switched off, and they never hide anything by themselves.

1. Check that its licence allows sharing it in an MIT project.
2. Add it to the table above, with its version.
3. Put the licence text in `licenses/`.
