# Spelling Alphabet

How to spell letters and digits aloud on a noisy phone call: one word for each letter or digit, as radio operators, pilots and call centres do. Shows the whole table on one screen, and spells any text you type. One HTML file that works offline.

Live: https://wzhang40.github.io/spelling-alphabet/ (or download `index.html` and open it in a browser).

- **One file, no dependencies.** Plain HTML, CSS and JavaScript, with the device's own fonts.
- **Private and safe by design.** A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint. The page loads nothing from other sites, sends nothing anywhere, saves nothing, and never turns text into HTML.
- **The standard tables, with their sources.** The default is today's international civilian standard. Other styles are options.

## How to use it

The table under the text box shows every letter and digit with its word and, in the international style, how to say it (stressed syllables in capitals). Type a name, a booking code or a number in **Spell this** to get one word per character, in order, to read out. Choose other styles with the **Letters** and **Digits** menus; they change the table and the spelling together. Printing the page prints the table only.

## Styles and sources

| Menu | Style | Source |
| --- | --- | --- |
| Letters | International (ICAO, ITU, NATO), the default | ICAO Annex 10, Volume II, 5.2.1.3; the same words are in the ITU Radio Regulations, Appendix 14, and used by NATO. Pronunciations as printed in [FAA Order JO 7110.65, Table 2-4-1](https://www.faa.gov/air_traffic/publications/atpubs/atc_html/chap2_section_4.html) |
| Letters | German, DIN 5009:2022 | [DIN 5009:2022-06](https://www.dinmedia.de/de/norm/din-5009/352073096): city names (Aachen, Berlin, Chemnitz), "Umlaut Aachen" for Ä |
| Letters | German, traditional (DIN 5009 before 2022) | The name table (Anton, Berta, Cäsar) of DIN 5009 until 2022, still used by German emergency services radio and by many people. It has single words for Ch (Charlotte) and Sch (Schule) |
| Digits | International (ICAO), the default | ICAO Annex 10, Volume II, 5.2.1.4 (Zero, WUN, TOO, TREE, FOW-er, FIFE, ..., NIN-er; Decimal), as printed in FAA Order JO 7110.65, Table 2-4-1 |
| Digits | Maritime (ITU figure code) | [ITU Radio Regulations](https://www.itu.int/pub/R-REG-RR), Appendix 14: Nadazero, Unaone, Bissotwo, ... |
| Digits | Chinese radio | 洞 幺 两 三 四 五 六 拐 八 九, the reading used in Chinese air traffic radio, as in [空中交通管制员无线电陆空通话](https://www.tup.tsinghua.edu.cn/upload/books/yz/095871-01.pdf), table 1-9 (Tsinghua University Press) |

## Limits

- **Characters.** Letters and digits in the chosen styles. A letter with an accent that the style has no word for is spelled as the plain letter, and says so ("as E"). The capital ẞ, as in all-capital German, is spelled like ß. A point between two digits is said as "Decimal" (点 in Chinese). Anything else is shown as it is, and the page says so: "No word for: # (say as is)". Spaces between words show as a gap.
- **Length.** At most 100 characters.
- **Pronunciations** are given only for the international styles, as the sources give them. The German and Chinese styles show the words only, with pinyin for Chinese.
- **Not included.** Older and other alphabets (the 1940s "Able, Baker", police alphabets, other national tables), and punctuation words, which the international standard doesn't define. Each can be added as another style.
- **Nothing is saved.** Reloading clears the text and goes back to the default styles, on purpose.

## What has been checked, and how

Every check here runs on computers anyone can use: this project's own test computer (Linux) and GitHub's, from the tests in `tests/` and the workflow in `.github/workflows/test.yml`. None was run on a personal device.

| Claim | How it is known |
| --- | --- |
| The tables match their sources | `npm test` compares every table with `tests/tables.json`, typed separately from the sources on 16 December 2026. The international letters and digits were read from the FAA table; the ITU figure code and ICAO "Decimal" from Wikipedia's quotation of the ITU and ICAO documents, not the documents themselves; the German tables from Wikipedia, checked against a second table published by Heinrich Heine University Düsseldorf; the Chinese digits from the Tsinghua textbook |
| Typed text is spelled right | Tested automatically, without a browser: 15 texts (spaces, case, decimal points, accents, Ä Ö Ü ß, Ch and Sch, Chinese, HTML-looking text) |
| The page shows every table and spells every character in a browser | Tested automatically in Chrome for Testing on 16 December 2026: all 9 pairs of styles, and every character of every style typed one at a time |
| Loads nothing and sends nothing, from a file or a web server; typed HTML never runs | Tested automatically |
| Fits a 320-pixel phone screen without sideways scrolling, in light and dark mode; the default table fits a 1280 × 800 laptop screen | Tested automatically |
| The tests catch real faults | Faults put in on purpose, and each made the tests fail: a wrong word (Juliet for Juliett), no decimal rule, no Sch rule, the menu default changed |
| Firefox and Safari's engine (WebKit) | Run on GitHub after each push; see [Actions](https://github.com/wzhang40/spelling-alphabet/actions) |
| How it looks on real phones | Not tried |

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole tool |
| `TUTORIAL.md` | How it works, step by step, with excerpts of the code |
| `SECURITY.md` | What it protects against, and what it can't |
| `DECISIONS.md`, `LESSONS.md` | Why it is built this way, and what was learned |
| `tests/` | The tests, and `tables.json`, the tables typed separately from the sources |

## How to edit it

Edit `index.html` in any text editor. To add a style, add it to `LETTER_STYLES` or `DIGIT_STYLES`, add an `<option>` with the same name to the menu, and add its table to `tests/tables.json` and its source here. Keep the file plain ASCII: write other characters as `ä` in the script and `&#228;` in the HTML. After changing the script or the style block, update the fingerprints in the security policy, or the browser will refuse to run them:

```bash
node tests/page-check.mjs index.html --fix-fingerprints
```

Then update the line numbers and excerpts in TUTORIAL.md (the tests check them), and run the tests.

## How to test it

With Node.js 18 or later:

```bash
npm test                                   # safety rules, tables, spelling, README and tutorial; no browser needed
npm install && npx playwright install      # once: the browser test tool, pinned to one version
npm run test:browser                       # in Chromium, Firefox and WebKit
ENGINES=chromium npm run test:browser      # one engine only
```

## Licence

MIT, copyright wzhang40. See `LICENSE`. The spelling tables are from the standards named above.
