/* Zeef - AI that somebody uses on purpose. Zeef isn't against AI: it leaves these alone. */
(function (root) {
  /** AI that is part of a website, and that somebody may use or pay for. "sites": the websites it works in. */
  const OWN_AI = [
    { id: 'gemini', name: 'Gemini', where: 'Google, YouTube', sites: ['google', 'youtube'] },
    { id: 'copilot', name: 'Copilot', where: 'Bing', sites: ['bing'] },
    { id: 'duckduckgo', name: 'Search Assist', where: 'DuckDuckGo', sites: ['duckduckgo'] },
    { id: 'brave', name: 'Brave AI', where: 'Brave Search', sites: ['brave'] },
    { id: 'yahoo', name: 'Yahoo AI', where: 'Yahoo Search', sites: ['yahoo'] },
    { id: 'ecosia', name: 'Ecosia AI', where: 'Ecosia', sites: ['ecosia'] },
    { id: 'grok', name: 'Grok', where: 'X', sites: ['x'] },
    { id: 'meta', name: 'Meta AI', where: 'Facebook, Instagram, Threads', sites: ['facebook', 'instagram', 'threads'] }
  ];
  /** Does somebody use the AI of this website on purpose? */
  const usesAi = (cfg, site) => OWN_AI.some(ai => cfg.ownAi.includes(ai.id) && ai.sites.includes(site));

  // Websites where you talk to an AI yourself. You know that it is AI there, so a warning would only be in the way.
  const ASSISTANTS = [
    'gemini.google.com',
    'notebooklm.google.com',
    'chatgpt.com',
    'claude.ai',
    'copilot.microsoft.com',
    'm365.cloud.microsoft',
    'perplexity.ai',
    'chat.mistral.ai',
    'grok.com',
    'meta.ai',
    'duck.ai',
    'chat.deepseek.com',
    'poe.com'
  ];
  const isAssistant = host => ASSISTANTS.some(name => `.${host}`.endsWith(`.${name}`));

  root.Zeef = Object.assign(root.Zeef || {}, { OWN_AI, usesAi, isAssistant });
})(globalThis);
