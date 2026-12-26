/* Zeef - looks for evidence that the TEXT of a web page was written by AI. Works on any website.
 *
 * Three kinds of evidence count:
 *   says    the page itself says so, in words or in its hidden data
 *   left    remains of a chatbot that somebody forgot to remove
 *   hint    weak signs that prove nothing alone, such as links copied from ChatGPT
 *
 * Two things deliberately do NOT count:
 *   - how the site was built. A designer may use AI for the layout while a person wrote every word.
 *   - writing style. That is a guess at best. The optional check in text/ makes such a guess, and never hides anything.
 */
(function (root) {
  const AI =
    '(?:AI|A\\.I\\.|artificial intelligence|kunstmatige intelligentie|ChatGPT|GPT-?\\d\\S*|Gemini|Claude|Copilot|a (?:large )?language model|een taalmodel)';
  const THING = '(?:article|post|page|story|text|content|summary|blog(?: ?post)?|review|report)';
  const DING = '(?:artikel|bericht|pagina|tekst|verhaal|inhoud|samenvatting|blog(?:post)?|recensie|verslag)';

  // Only "this article ...", never "the article ...": otherwise news ABOUT an AI article would be flagged.
  const SAYS = [
    new RegExp(
      `\\bthis ${THING}\\b[^.!?]{0,60}\\b(?:written|generated|created|produced|drafted|composed)\\b[^.!?]{0,30}\\b(?:by|with|using|via|through)\\b[^.!?]{0,25}\\b${AI}(?![\\w-])[^.!?]{0,60}`,
      'i'
    ),
    new RegExp(`\\bthis ${THING}\\b[^.!?]{0,20}\\b(?:is|was)\\b[^.!?]{0,15}\\bAI[- ](?:generated|written|created)\\b[^.!?]{0,60}`, 'i'),
    new RegExp(
      `\\b(?:dit|deze) ${DING}\\b[^.!?]{0,60}\\b${AI}(?![\\w-])[^.!?]{0,30}\\b(?:geschreven|gemaakt|gegenereerd|opgesteld|samengesteld)\\b`,
      'i'
    ),
    new RegExp(
      `\\b(?:dit|deze) ${DING}\\b[^.!?]{0,60}\\b(?:geschreven|gemaakt|gegenereerd|opgesteld|samengesteld)\\b[^.!?]{0,40}\\b${AI}(?![\\w-])`,
      'i'
    )
  ];
  const DENIED = /\b(?:not|never|without|no|niet|nooit|zonder|geen)\b/i; // "this text was not written by AI"

  // People and teams: "written by Claude Dupont", "written by our AI team".
  const PERSON =
    /\b(?:Claude|Gemini) (?!AI\b)[A-ZÀ-Ý]|\bAI[- ](?:team|researcher|engineer|expert|editor|reporter|correspondent|lab|company|specialist|onderzoeker|redacteur)/;

  const CODES = [/:?contentReference\[oaicite:\d+\]/, /\boaicite\b/, /\boai_citation\b/, /\bturn\d+(?:search|news|view)\d+\b/];
  const LEFT = [
    /\bas an AI (?:language )?model,? I\b[^.!?]{0,80}/i,
    /\bals (?:een )?AI[- ](?:taal)?model (?:kan|heb|ben) ik\b[^.!?]{0,80}/i,
    ...CODES,
    /\bmy (?:last )?knowledge (?:cutoff|update)\b[^.!?]{0,60}/i,
    /\b(?:certainly|sure|of course)! here(?:'s|’s| is| are) (?:a|an|the|your)\b[^.!?]{0,80}\b(?:article|version|draft|summary|post|text|rewrite)\b/i
  ];

  /** Pure function, so the tests can use it without a browser. Each result is { kind, text, quote }: "text" is a name in messages.json. */
  function pageSigns({ text, links = [], meta = '', authors = [] }) {
    const out = [],
      add = (kind, text, quote = '') => out.push({ kind, text, quote: quote.replace(/\s+/g, ' ').trim().slice(0, 160) });
    for (const re of SAYS) {
      const m = text.match(re);
      if (m && !DENIED.test(m[0]) && !PERSON.test(m[0])) {
        add('says', 'signSays', m[0]);
        break;
      }
    }
    if (/trainedAlgorithmicMedia/i.test(meta)) add('says', 'signMeta');
    const bot = authors.find(a => new RegExp(`^(?:by |door )?${AI}(?: (?:writer|assistant|editor|redactie))?$`, 'i').test(a.trim()));
    if (bot) add('says', 'signAuthor', bot);
    for (const re of LEFT) {
      const m = text.match(re);
      if (m) {
        add('left', 'signLeft', m[0]);
        break;
      }
    }
    const copied = links.filter(l => /[?&]utm_source=(?:chatgpt\.com|openai|copilot\.com|perplexity)/i.test(l)).length;
    if (copied) add('hint', 'signLinks');
    return out;
  }

  /** For short texts such as posts. A chatbot's sentence only counts at the very start: people also quote those for fun. */
  function leftover(text) {
    return CODES.some(re => re.test(text)) || LEFT.some(re => text.trimStart().search(re) === 0);
  }

  /** Collects what pageSigns() needs. Quotes, code and comments are skipped: those are not the author's words. */
  function readPage(doc = document) {
    const main = doc.querySelector('article, main, [role="main"]') || doc.body;
    const skip = 'script, style, noscript, code, pre, blockquote, q, textarea, nav, [class*="comment" i], [id*="comment" i], #zeef-note, #zeef-image';
    const walk = doc.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    let text = '';
    for (let n; (n = walk.nextNode()) && text.length < 400000;) if (n.nodeValue.trim() && !n.parentElement.closest(skip)) text += n.nodeValue + ' ';
    // Hidden page data (schema.org) and the author's name.
    const json = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent);
    const authors = [...doc.querySelectorAll('meta[name="author"], meta[property="article:author"]')]
      .map(m => m.content)
      .concat(
        [...main.querySelectorAll('[rel="author"], [itemprop="author"], [class*="byline" i], [class*="author" i]')]
          .slice(0, 5)
          .map(e => e.textContent)
      );
    for (const j of json) for (const m of j.matchAll(/"author"\s*:\s*[[{\s]*[^\]]*?"name"\s*:\s*"([^"]{1,80})"/g)) authors.push(m[1]);
    // digitalSourceType on an image says something about that image and not about the text.
    const meta =
      json.filter(j => !/"@type"\s*:\s*"ImageObject"/.test(j)).join(' ') +
      [...doc.querySelectorAll('meta[name*="digitalsourcetype" i]')].map(m => m.content).join(' ');
    return { text: text.replace(/\s+/g, ' '), links: [...main.querySelectorAll('a[href]')].map(a => a.href), meta, authors };
  }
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

  root.Zeef = Object.assign(root.Zeef || {}, { pageSigns, readPage, leftover, titleSaysAI });
})(globalThis);
