# Security

## Reporting a leak

Please don't open a public issue. Use **Security**, **Report a vulnerability** on this GitHub project. Say what you did, what happened, and which version and browser you used.

Only the newest version gets repairs.

## What protects users

- **No remote code.** Everything that runs is in the download. What Zeef downloads is data, and is checked before use. `test/unit/privacy.test.js` refuses code that could send something.
- **`rules.json` can only say where to look.** `src/sites/update.js` refuses the whole file when it has anything else, and refuses selectors that could turn into other CSS. The worst a bad file can do is hide too much or too little.
- **Text from web pages never becomes HTML.** Zeef only uses `textContent`.
- **Few permissions.** Access to all websites is optional, and is only asked when you use something that needs it. See [PRIVACY.md](PRIVACY.md).
- **Reports hold no private text.** `test/browser/test_report.py` checks this.

## For maintainers

Protect the `main` branch and use two-step sign-in on GitHub. Whoever can change `rules.json` on `main` can change what every user sees hidden.
