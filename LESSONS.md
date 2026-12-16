# Lessons

What building this taught, especially surprises and mistakes. Lessons marked **(general)** are also in https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

## Standards and sources

- **(general) The standard is not always free to read; an official reprint can be.** ICAO Annex 10 is sold. The FAA's air traffic control order reprints its spelling table, as a free government document, and is a citable source.
- **(general) A web page reader may refuse to quote a table word for word.** Asking for the rows one by one, as data, worked for a public-domain document.
- **DIN 5009:2022 replaced names with cities,** and dropped the special words for Ch and Sch. The older name table is still used by German emergency services radio.

## Code

- **(general) `'ß'.toUpperCase()` is `'SS'`.** Looking letters up in a table by upper case needs a special case for ß. The capital ẞ (U+1E9E, official since 2017) is its own character, and `'ẞ'.toUpperCase()` stays `'ẞ'`, so it needs mapping to ß too. A reviewer caught this.
- **(general) Sorting German letters needs a German comparison.** `localeCompare(b, 'de')` puts Ä after A and Sch after S.

## Testing

- **(general) Run the page's own functions in Node with `vm`.** The spelling logic is tested without a browser by running the script's data and functions in a sandbox, which is fast and catches most faults before the browser tests.
- **(general) Firefox reports no `request` event for a page opened from a file.** A test that expects exactly one request (the page itself) must allow none when the page is a `file:` URL; it passed in Chromium and WebKit and failed only on GitHub's Firefox run.
