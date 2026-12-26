/* Zeef - looks inside an image file for marks that AI tools leave behind.
 *
 * Tools from Adobe, OpenAI, Google and others write a standard text in the file (IPTC "digital source type",
 * often signed with Content Credentials / C2PA). Stable Diffusion programs write their settings in it.
 * These marks are reliable when present, but anybody can remove them and most social sites do.
 * So "no marks" never means "this is a real photo". Signatures are not verified: a mark can in theory be forged.
 */
(function (root) {
  const MARKS = [
    // [text in the file, kind, who says so]. The first match wins; the text for edited images comes first.
    ['compositeWithTrainedAlgorithmicMedia', 'edited', 'markFile'],
    ['digitalsourcetype/trainedAlgorithmicMedia', 'made', 'markFile'],
    ['digitalsourcetype/trainedAlgorithmicData', 'made', 'markFile'],
    ['Made with Google AI', 'made', 'markFile'],
    ['Edited with Google AI', 'edited', 'markFile']
  ];

  /** @param {Uint8Array} bytes  @returns {{kind: ''|'made'|'edited', why: string}} */
  function imageMarks(bytes) {
    // Latin-1 keeps every byte as one character, so plain text inside a binary file can be searched quickly.
    const text = new TextDecoder('latin1').decode(bytes);
    for (const [mark, kind, why] of MARKS) if (text.includes(mark)) return { kind, why };
    // PNG files from Stable Diffusion programs: both words must be there, one alone could be ordinary text.
    if (text.startsWith('\u2030PNG')) {
      if (/tEXtparameters\0/.test(text) && /Steps: \d+/.test(text) && text.includes('Sampler')) return { kind: 'made', why: 'markFile' };
      if (/tEXt(prompt|workflow)\0/.test(text) && text.includes('"class_type"')) return { kind: 'made', why: 'markFile' };
      if (/tEXtSoftware\0NovelAI/.test(text)) return { kind: 'made', why: 'markFile' };
    }
    return { kind: '', why: '' };
  }
  root.Zeef = Object.assign(root.Zeef || {}, { imageMarks });
})(globalThis);
