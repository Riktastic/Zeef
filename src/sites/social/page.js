/* Zeef - what only social media need: hiding everything from an account.
 * What an adapter can do is described in ../../page/content.js. */
(function () {
  const Z = globalThis.Zeef;
  let hidden = new Set(); // accounts you hide on this site

  /** The account that wrote a post, as "x:/name". */
  function whose(post) {
    const { site } = Z.page,
      link = site.account && post.querySelector(site.account);
    return link ? Z.accountKey(site.id, link.getAttribute('href')) : '';
  }
  const isHidden = post => hidden.size > 0 && hidden.has(whose(post));

  (Z.adapters ??= {}).social = {
    load(cfg) {
      hidden = new Set(cfg.accounts.filter(a => a.startsWith(`${Z.page.site.id}:`)));
    },
    print: post => String(isHidden(post)),
    reason: post => (isHidden(post) ? ['whyAccount'] : null),
    whose,
    hideAll: key => ({ type: 'account', key }),
    showAgain: (post, why) => (why === 'whyAccount' ? { type: 'unaccount', key: whose(post) } : null)
  };
})();
