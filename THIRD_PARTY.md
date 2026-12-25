# Libraries and sources

The full licence texts are in [`licenses/`](licenses). `scripts/build.mjs` copies them into every download, because the licences ask for that.

## Included

| Part | Licence | Files |
|---|---|---|
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) 1.31.1, Microsoft | MIT | `src/vendor/onnxruntime/` |
| [Silero VAD](https://github.com/snakers4/silero-vad) 6.3 | MIT | `src/voice/model/vad.onnx` |
| [XLS-R 300M](https://huggingface.co/facebook/wav2vec2-xls-r-300m), Meta AI: the first layers, reduced to 8 bits, with our own classifier added | Apache 2.0 | `src/voice/model/model.*.bin` |
| [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), Braille Institute | SIL OFL 1.1 | `src/assets/fonts/` |
| [AiSList](https://github.com/Override92/AiSList), Override92 and contributors | CC BY-NC 4.0 | not included; downloaded by each user |

## Methods

The hidden watermark is read with our own code, following the method of
[invisible-watermark](https://github.com/ShieldMnt/invisible-watermark) (MIT). The star is our own drawing; no logo files are included.

### Voice model: still to settle

The idea of using the first layers of XLS-R with a simple classifier comes from
[*Detecting Audio Deepfakes on the Edge*](https://arxiv.org/abs/2606.30780) (Pascu, Oneata, Cucu, Müller, 2026).
Our copy of the layers was taken from the ONNX file in the
[authors' plugin](https://github.com/OctavianPascu97/Audio-Deepfakes-Browser-Plugin), which contains Meta's unchanged weights according to
the paper. That repository has no licence of its own, so **before a store release, ask the authors or export the layers again from Meta's
original**, or publish the edition without the voice check. Their code and their classifier are not used.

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

## Adding something

Prefer writing a few lines ourselves. Otherwise only use well-known projects: from an established organisation or with many users, kept up to date for at least a year, and with a clear licence.

1. Check that its licence allows sharing it in an MIT project.
2. Add it to the table above and to the README, with its version.
3. Put the licence text in `licenses/`.
