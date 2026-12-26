/* Zeef - turns links and names of YouTube channels into keys that can be compared. */
(function (root) {
  /** Turns "@Name", a channel URL or path, or "UC..." into one comparable key, or '' when it is no channel. */
  function channelKey(input) {
    let s = (input || '').trim();
    try {
      s = decodeURIComponent(s);
    } catch {
      /* keep the raw text */
    }
    let m = s.match(/(?:^|\/channel\/)(UC[\w-]{22})(?![\w-])/);
    if (m) return m[1]; // ids are case sensitive
    m = s.match(/(?:^|youtube\.com\/|^\/)@([^\s/?#,|;"'<>]+)/i);
    return m ? '@' + m[1].normalize('NFC').toLowerCase() : '';
  }

  /** One channel per line. Comments and lines that are no channel are skipped. */
  function parseList(text) {
    const out = new Set();
    for (const line of (text || '').split(/\r?\n/)) {
      if (/^\s*(#|!|\/\/|$)/.test(line)) continue;
      const k = channelKey(line);
      if (k) out.add(k);
    }
    return out;
  }

  root.Zeef = Object.assign(root.Zeef || {}, { channelKey, parseList });
})(globalThis);
