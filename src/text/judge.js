/* Zeef - turns the scores of the AI text model into a careful answer. No browser needed, so it is easy to test.
 *
 * The model gives a number: higher means "more like AI". On our test texts (docs/text.md) the limits below called 1 of
 * 675 English and 0 of 60 Dutch texts by people "AI". The price is that most AI texts are missed. So "not sure" never
 * means "written by a person", and Zeef never hides anything because of this check. */
(function (root) {
  const LIMITS = { en: 2, nl: 0.2 }; // other languages were not measured, so they get no answer
  const MIN_WORDS = 80, // below this the model often accuses people
    PIECE = 350; // words per piece; about the 512 tokens that we measured with

  // Small words that are common in one language and don't exist in the other.
  const COMMON = {
    en: new Set('the and of to that it for with this you are was have from they which would there their what about'.split(' ')),
    nl: new Set('de het een en van dat niet ik je voor met zijn aan ook maar naar deze wordt worden heeft bij uit nog'.split(' '))
  };

  /** 'en', 'nl', or '' for everything else. */
  function language(words) {
    const share = {};
    for (const [name, common] of Object.entries(COMMON)) share[name] = words.filter(w => common.has(w.toLowerCase())).length / words.length;
    const [best, other] = Object.keys(share).sort((a, b) => share[b] - share[a]);
    return share[best] > 0.12 && share[best] > 3 * share[other] ? best : '';
  }

  /** Prepares a text: { language, pieces }. A long text gives three pieces: its start, middle and end. */
  function textPieces(text) {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length < MIN_WORDS) return { why: 'short', pieces: [] };
    const lang = language(words);
    if (!lang) return { why: 'language', pieces: [] };
    const last = words.length - PIECE;
    const starts = last <= 0 ? [0] : last < 2 * PIECE ? [0, last] : [0, Math.round(last / 2), last];
    return { language: lang, pieces: starts.map(at => words.slice(at, at + PIECE).join(' ')) };
  }

  /** Is this probably AI? Of a longer text, at least two pieces must agree. */
  function soundsWritten(scores, lang) {
    const over = scores.filter(s => s > LIMITS[lang]).length;
    return over >= Math.min(2, scores.length) && over > 0;
  }

  root.Zeef = Object.assign(root.Zeef || {}, { textPieces, soundsWritten });
})(globalThis);
