# The AI voice check

## How it works

1. While a YouTube video plays with sound at normal speed, `src/sites/youtube/listen.js` takes up to ten samples of four seconds.
2. `src/checks/voice/worker.js` skips samples without enough speech (Silero VAD).
3. The first five layers of XLS-R, a speech model from Meta, turn the sound into 1,024 numbers. A small classifier turns those into one score.
4. With four speech samples, the average decides. A clearly human voice is recognised after two.
5. AI voice: the video pauses and you choose. Two different AI-sounding videos hide the channel, unless more of its videos sound human.

The verdict usually takes 20 to 50 seconds, because Zeef has to hear the video first. The model loads only when needed and closes after three minutes.

## Measurements

Every sample is four seconds, compressed like online video. Half of the samples also got background sound, echo or a poorer quality.

The limit was chosen so that **2% of single real samples** were flagged, when the model had never heard that *kind* of recording. Of 60 recorded business calls, judged on several samples each, **none** were flagged.

Share of single AI samples recognised at that limit:

| Voice generator | New recordings, generator known | Generator unknown to the model |
|---|---|---|
| Kitten TTS | 84% | 78% |
| Kokoro | 73% | 52% |
| Piper, LibriTTS voices | 74% | 4% |
| Pocket TTS (cloned voices) | 46% | 28% |
| Supertonic | 46% | 8% |
| Piper, Nathalie (Dutch) | 50% | 0% |
| Piper, Alan | 44% | 0% |
| Matcha | 33% | 0% |
| Coqui CSS10 (Dutch) | 33% | 0% |
| VITS VCTK | 10% | 0% |
| Piper, Ryan | 0% | 0% |

Known generators average about 56%, weighted by the number of samples.

**What this means:** the check is built to leave real people alone, and it pays for that by missing many AI voices, above all from generators it never heard. Not tested: ElevenLabs and other paid services, singing, voices changed by effects, and real YouTube videos. The test set is small, so treat every number as rough.

## Where the model comes from

`tools/voice/from_meta.py` builds it from Meta's original layers and our classifier. The measurements above were made with an earlier 8-bit version of the same layers. On 23 pieces of sound, speech scores differed by at most 0.24 from that version, where the limit for AI is 2.51. So the numbers still hold roughly.

## Making it better

The scripts are in `tools/voice`. More kinds of real recordings and more voice generators help most. If you have clips you may share, open an issue.

1. Put real speech in `real/<source>/`, background noise in `noise/`, and generated speech in `fake/` as `<generator>__0001.wav` (`generate.py` shows how).
2. `voc.py` makes re-synthesised copies. They are only used for testing.
3. `feat.py <0|1> <0|1>` computes features: half of the files, and real (0) or fake (1). Run all four.
4. `export.py` trains, prints the measurements and writes the model. `unseen_engines.py` measures the last column.

Always look at the "unknown" numbers. The "known" ones look better than reality.
