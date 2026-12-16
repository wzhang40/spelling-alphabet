# Security

Spelling Alphabet shows a table and spells typed text, and does nothing else with it.

## What it protects against

- **Typed or pasted text running as code.** Text is only read with `.value` and written with `.textContent`, never as HTML. As a second lock, the Content Security Policy (line 5 of `index.html`) lets only the page's own script and styles run, matched by SHA-256 fingerprint, and `require-trusted-types-for 'script'` makes Chrome and Edge refuse to turn text into HTML. The browser tests type HTML-looking text and check that nothing runs or loads.
- **Text leaving the device.** `default-src 'none'` blocks every request, and `form-action 'none'` blocks form submission. Spell-check, autocomplete, autocorrect and writing suggestions are off, because some browsers send text to a server to check it. The browser tests check that the only request is for the page itself. The source links open the source sites only when clicked, and send no referrer.
- **Text left behind.** Nothing is saved: no storage, no cookies, no downloads, no clipboard. Text is not put in the address bar.
- **Unwanted permissions.** None are asked for. `npm test` checks the script for sound, storage, clipboard and network use.
- **Changed dependencies.** The page has none. The test tool (Playwright) is pinned to an exact version with an integrity hash in `package-lock.json`, and the GitHub workflow pins its actions to commit SHAs, with read-only permissions.

## What it can't protect against

- **Anyone who can see the screen or hear the call.** Spelling aloud is the point.
- **The device's keyboard.** On phones, the on-screen keyboard (especially a third-party one) may learn from or send what you type.
- **The browser and everything with power over it:** extensions, screen recorders, a compromised computer.
- **A changed copy.** Someone could host a modified `index.html`, for example with wrong words. Compare the file with the one in this repository.
- **Framing.** A web page can't forbid other sites from showing it inside a frame without a server header (`frame-ancestors`), which GitHub Pages doesn't send.

## Reporting a problem

Please report security problems privately. On GitHub, open this repository's **Security** tab and choose **Report a vulnerability**. If that option isn't there, open an issue asking for a private contact, and leave out the details of the problem.
