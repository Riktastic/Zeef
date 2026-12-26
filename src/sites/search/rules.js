/* Zeef - where the AI answers are on search engines. What the names mean is in ../sites.js.
 *
 * Only blocks that certainly hold an AI answer. The names inside Bing, DuckDuckGo, Brave, Yahoo and Ecosia come from AI Off
 * (https://github.com/joecool1493/aioff, MIT), version of 14 October 2026. Its wider rules, which also hide things such as
 * calculators, are left out. */
globalThis.Zeef.addSites(
  'search',
  {
    id: 'google',
    name: 'Google Search',
    hosts: ['google.com', 'google.nl', 'google.be', 'google.de', 'google.fr', 'google.co.uk', 'google.es', 'google.it'],
    sub: 'www', // not Gmail, Docs, ...
    heads: [
      'ai overview',
      'ai overviews',
      'ai-overzicht',
      'ai-overzichten',
      'overzicht met ai',
      'übersicht mit ki',
      'aperçu ia',
      'visión general creada por ia',
      'vista creada con ia',
      "overview dell'ai"
    ],
    headStop: '#rcnt, #center_col, #search, #rso, #botstuff, #main, #cnt, body', // never hide these or anything around them
    headResult: 'a h3', // an ordinary search result
    tiles: 'div[data-lpage]'
  },
  {
    id: 'bing',
    name: 'Bing',
    hosts: ['bing.com'],
    sub: 'www',
    answers: '.b_ans:has(> #copans_container), #copans_container, .b_ans.b_top:has(> .cht_container)',
    tiles: '.iuscp, .imgpt:not(.iuscp .imgpt)'
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    hosts: ['duckduckgo.com'],
    answers: 'li:has([data-testid="duckassist-answer-content"]), [data-react-module-id="wikinlp"], [data-layout="wikinlp"]'
  },
  { id: 'brave', name: 'Brave Search', hosts: ['search.brave.com'], answers: '#llm-snippet, div.ai-digest' },
  {
    id: 'yahoo',
    name: 'Yahoo Search',
    hosts: ['search.yahoo.com'],
    answers: '#web li:has(> .genAiDD), .genAiDD, .summary-container:has(> .ai-summary)'
  },
  {
    id: 'ecosia',
    name: 'Ecosia',
    hosts: ['ecosia.org'],
    sub: 'www',
    answers: '[data-test-id="mainline-result-aiOverview"], [data-test-id="ai-overview"], .ai-overview__card'
  }
);
