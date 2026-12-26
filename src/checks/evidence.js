/* Zeef - looks for evidence in written text that AI wrote it. For whole pages and for single posts, on any website.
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

  root.Zeef = Object.assign(root.Zeef || {}, { pageSigns, leftover });
})(globalThis);
