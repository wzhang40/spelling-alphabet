# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** a one-file web page showing how to spell letters and digits aloud on a noisy phone call (the ICAO/ITU/NATO alphabet by default, other styles as options), and spelling typed text. Live at https://wzhang40.github.io/spelling-alphabet/
- **Files:**
  - `index.html`: the whole tool, plain ASCII
  - `TUTORIAL.md`: how it works, with excerpts by line number
  - `tests/tables.json`: every table, typed separately from its source
  - `tests/page.test.mjs`: safety rules, the tables, spelling, README and tutorial excerpts (Node only)
  - `tests/browser.test.mjs`: the tables and spelling shown in real browsers, and safety (Playwright)
  - `tests/page-check.mjs`: copied from workbench/tools/page-check at commit 062ded3 (14 December 2026)
- **Where to test:** on this project's own test computer and on GitHub's (read results through GitHub's REST API). Don't use the person's own computers or browsers. Locally, `CHROMIUM_PATH=$(which google-chrome) ENGINES=chromium npm run test:browser` if Playwright's browsers can't be downloaded.
- **Before every commit:** `npm test` passes, and `npm run test:browser` passes in every engine available. After editing the script or style block, run `node tests/page-check.mjs index.html --fix-fingerprints`. After any edit to `index.html`, update TUTORIAL.md's line numbers and excerpts.
- **Must stay true:**
  - Every table is exactly its source, as typed in `tests/tables.json`, and every source is named in the README and on the page.
  - The international style is the default.
  - The page loads nothing, sends nothing, saves nothing, and never turns text into HTML.
  - The README's limits and "What has been checked" table match the code and what has actually been run.
