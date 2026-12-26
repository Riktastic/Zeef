/* Zeef - does the title of a YouTube video call its own content AI? */
(function (root) {
  // "AI songs", "AI-generated cover", "made with Suno", "(AI)": the title of a video calls its own content AI.
  const TITLE_SAYS = [
    /\b(?:ai|a\.i\.)[- ]?(?:hits|generated|made|songs?|music|covers?|vocals?|animations?|films?|movies?|trailers?|muziek|liedjes?|nummers?|gegenereerd)\b/i,
    /\b(?:made|created|generated|gemaakt|gegenereerd) (?:with|by|using|met|door) (?:ai|suno|udio|sora|veo|kling)\b/i,
    /[[(]\s*ai\s*[\])]/i
  ];
  // Words that show that a title is ABOUT the subject, so that a person may well be talking: "Is AI music ruining Spotify?",
  // "This AI song just went number 1", "10 best AI music generators". Missing a video is better than hiding a person.
  const TITLE_ASKS = new RegExp(
    '[?]|\\b(?:' +
      'how|why|what|who|is|are|was|will|can|should|vs|versus|not|no|this|these|that|we|i|my|just|' +
      'ban\\w*|ruin\\w*|kill\\w*|destroy\\w*|replac\\w*|problem\\w*|truth|crisis|death|end|future|war|danger\\w*|fake|scam|' +
      'detect\\w*|spot|react\\w*|review\\w*|explain\\w*|tutorial|course|learn|guide|tips|lawsuit|copyright|against|stop|debate|podcast|interview|documentary|' +
      'news|industry|company|companies|generators?|tools?|apps?|software|websites?|make|making|create|prompts?|' +
      'hoe|waarom|wat|wie|niet|geen|deze|dit|uitleg|nieuws|maken|reactie' +
      ')\\b',
    'i'
  );
  /** Does the title of a video call its own content AI? */
  const titleSaysAI = title => TITLE_SAYS.some(re => re.test(title)) && !TITLE_ASKS.test(title);

  root.Zeef = Object.assign(root.Zeef || {}, { titleSaysAI });
})(globalThis);
