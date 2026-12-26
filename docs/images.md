# AI marks in pictures and videos

A mark is strong evidence. No mark proves nothing: most AI pictures carry none, or lost it when they were shared.

| Mark | How Zeef finds it | Survives sharing? |
|---|---|---|
| Text in the file (Content Credentials, IPTC, Stable Diffusion settings) | Reads the file | Rarely. Most social sites remove it |
| Hidden watermark of Stable Diffusion 1 and 2, SDXL and FLUX | Reads one bit per 8 × 8 pixels and compares the repeated message | No. Any resizing or JPEG compression destroyed it in our tests |
| Google's four-pointed star | Compares the bottom right corner with a drawn star at about 20 sizes. It must also fit better than circles, squares, diamonds and plus signs | Yes, unless somebody crops it off |

Zeef checks a picture when you right-click it. In feeds it only does so after you switch it on in the settings. YouTube is left out on purpose: an AI thumbnail says nothing about who made the video.

A video must show the star at three different moments.

### Content Credentials (C2PA)

Zeef looks for the statement in the file that says how the picture was made (`trainedAlgorithmicMedia` or `compositeWithTrainedAlgorithmicMedia`). Tested with JPG, PNG and WebP files signed with the official library: AI and AI-edited pictures are recognised, and a signed camera photo isn't flagged.

What it doesn't do:

- **Check the signature.** Somebody could add a false statement. That would need the official library, which is several megabytes.
- **Follow credentials that are stored online** in place of in the file.
- **Videos and sound.**

Saving the picture again removes the statement, unless the program keeps it.

Zeef also recognises pictures loaded straight from the website of an AI generator, such as hotpot.ai. It also looks at the address of the page, because such websites often keep their pictures at another address. The list is in `src/anywhere/generators.js`.

## Measurements

Tested with 19 photos, marked by us, and 252 versions of 21 unmarked photos (resized, cropped, turned and compressed).

| Test | Found |
|---|---|
| Hidden watermark, original PNG | 76 of 76 |
| Hidden watermark after JPEG 95 | 2 of 38 |
| Hidden watermark after JPEG 85 or 75, or at half size | 0 of 114 |
| Star, as made | 15 of 19 |
| Star after JPEG 75, and at half size with JPEG 80 | 15 of 19 each |
| Star at 30% size | 14 of 19 |
| Star at a lower brightness | 11 of 19 |
| Wrong alarms on unmarked photos | 0 of 252 |
| Wrong alarms on a circle, square, diamond, plus, ring or glow in the corner (used to set the limits) | 0 of 414 |

The star was **our own drawing**, not a real Gemini picture, because those weren't available for testing. The real one may differ in shape, brightness or distance to the corner. Try some before you rely on it, and adjust `STAR` and the limit in `src/marks/pixels.js`. The set of photos is small, so a real wrong-alarm rate can't be given.

## Your own database

Pictures you mark as AI are recognised by a fingerprint of 128 bits: 64 about coarse shapes, 64 about where the picture gets lighter. Two pictures count as the same when at most 8 and 9 of those bits differ. Tested with 21 pictures:

| Copy | Recognised |
|---|---|
| Half size, JPEG 70 | 21 of 21 |
| 260 pixels, JPEG 50 | 21 of 21 |
| Brighter | 20 of 21 |
| 3% cut off on each side | 11 of 21 |
| 12% cut off on each side, or mirrored | 0 of 21 |
| Different pictures confused | 0 of 5,460 pairs |

### Texts

A text needs at least 80 characters. Capitals, punctuation, links and emoji don't matter. A text also counts as a copy when roughly 58% or more of its groups of three words are the same. Each changed word breaks three groups, so this is stricter than it sounds.

Tested with 1,500 English paragraphs, replacing random words:

| Words changed | 15 to 30 words | 30 to 80 words | More than 80 words |
|---|---|---|---|
| 2% | 96% recognised | 99% | 100% |
| 5% | 85% | 87% | 95% |
| 10% | 62% | 53% | 51% |
| 25% | 14% | 2% | 0% |

With an own first and last line added, 69% was still recognised. Among 7.9 million pairs of different paragraphs, 166 matched. Those we looked at were nearly the same text: documentation is full of repeated paragraphs.

This doesn't recognise a translation or a text that was rewritten completely. For languages without spaces between words, only exact copies are recognised.

## Not included

- **SynthID**, the invisible mark of Google, OpenAI and others. See below.
- **Logos of other tools**, such as Sora or Kling. Each needs real examples to test with.

## Experimental: SynthID and other invisible patterns

Switch it on under *Settings*, *Experiments*. Right-clicking a picture then has an extra choice, which opens a page with two checks.

**1. On your own computer.** Zeef uses [Rinne414's pattern detector](https://github.com/Rinne414/SynthID-detector) (MIT). Pictures from Google's and OpenAI's generators share a faint, fixed pattern. The detector compares a picture with six known patterns. It doesn't read SynthID itself, and sends nothing anywhere.

Results published by its maker, for pictures that weren't used to build it (December 2026):

| Picture | Google | GPT Image 2 | GPT Image 1 and 1.5 |
|---|---|---|---|
| Original file | 97% found | 85% | 89% |
| Saved as JPEG 75 | 94% | 85% | 89% |
| Screenshot, JPEG 85 | 85% | 78% | 0% |

Wrongly found: 2 of 450 checks of real photos, and 4 of 400 checks of pictures from other AI.

We also tried it on 19 ordinary photos and 92 cut, resized, mirrored or compressed copies: no wrong finds. That's too few to confirm the numbers above. We had no real Google or OpenAI pictures to test with.

**2. At Google.** For certainty. The page saves the original picture and opens <https://synthid.com>, where you sign in and add the picture yourself. Zeef doesn't do that for you, because the terms of that website don't allow programs to send pictures. Google then receives the picture. According to synthid.com (December 2026), files are deleted right after the check, and a digital signature of the file is kept for 24 hours to count your checks.

**Why this doesn't hide pictures in a feed:** at 1 mistake in about 200 photos, somebody who scrolls past a thousand photos would miss several real ones. The search also takes seconds for each picture. And the detector is only a few days old. So it informs, and you decide.

**By itself in a feed (off by default).** The second switch checks the pictures that you scroll past on social media, one at a time. It uses only the detector's quick search, which finds whole pictures, also when the website made them smaller, but not cut ones. A post with a pattern gets the mark "Maybe an AI picture by Google", and stays visible. Measured on a computer with two processor cores: 0.8 seconds for each picture, and no mistakes in 272 versions of 17 ordinary photos. That's too few photos to promise anything.

**YouTube thumbnails (off by default).** A third switch does the same for the thumbnails you see. It downloads the largest version from YouTube, because the pattern is lost in the small one: the same picture that is found at 1280 pixels wide isn't found at 720. We tried 7 real thumbnails, scaled to 1249 pixels: 3 of the 4 that look like AI were found, 2 by Google and 1 by OpenAI, and none of the 3 others. We don't know for certain how any of them was made. The mark says nothing about the video itself.

**Why it stays an experiment:** a new AI model can have another pattern, which the detector then misses. A newer version can be copied to `src/vendor/pattern-detector/`; the README there says how.
