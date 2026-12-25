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

Zeef also recognises pictures loaded straight from the website of an AI generator, such as hotpot.ai. It also looks at the address of the page, because such websites often keep their pictures at another address. The list is in `src/shared/generators.js`.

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

## Experimental: checking SynthID with Google

Switch it on under *Settings*, *For advanced users*, *Experiments*. Right-clicking a picture then has an extra choice. It opens a page that:

1. saves the original picture to your computer
2. opens <https://synthid.com>, where you sign in and add the picture yourself
3. remembers the picture as AI when you say that Google found a mark

**Why not automatic?** The terms of synthid.com don't allow programs to send pictures. Google has a service for developers, but it needs approval and a secret key, which a public extension can't hold. There are unofficial detectors that work offline. They are made by unknown projects and have to guess the pattern, so Zeef doesn't include one.

**What Google receives:** the picture, because you add it there. Zeef itself sends nothing. According to synthid.com (December 2026), files are deleted right after the check, and a digital signature of the file is kept for 24 hours to count your checks.
