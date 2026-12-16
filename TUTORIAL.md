# Tutorial: how Spelling Alphabet works

The whole tool is `index.html`: a security policy, a style block, a little HTML, and one script. This walks through it in order. Each excerpt names the lines of `index.html` it comes from; `...` stands for lines or text left out. The tests check that every excerpt still matches.

## 1. The security policy

**Lines 5-5: what the page may load and run**

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-...'; style-src 'sha256-...'; form-action 'none'; base-uri 'none'; require-trusted-types-for 'script'">
```

`default-src 'none'` blocks every image, font, frame and request. The script and the style block may run only if their SHA-256 fingerprints match the ones listed, so an edited or injected script is refused. `require-trusted-types-for 'script'` makes Chrome and Edge refuse any attempt to turn text into HTML. After editing the script or styles, `node tests/page-check.mjs index.html --fix-fingerprints` writes the new fingerprints in.

The next line of interest, line 8, `<meta name="referrer" content="no-referrer">`, keeps the source links from telling the source sites where the visitor came from.

## 2. The menus and the text box

**Lines 43-59: two menus, and the text to spell**

```html
<div class="styles">
<label>Letters<br>
<select id="letters">
<option value="icao" selected>International (ICAO, ITU, NATO)</option>
...
<select id="digits">
<option value="icao" selected>International (ICAO)</option>
<option value="itu">Maritime (ITU figure code)</option>
<option value="zh">Chinese radio (&#27934;&#24186;&#20004;&#25296;)</option>
</select></label>
</div>
<div class="noprint">
<label for="text">Spell this</label>
<input id="text" type="text" maxlength="100" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" writingsuggestions="false" placeholder="a name, a code, a number">
```

Each `value` is the name of a style in the script. The international styles are `selected`, so they are the default. The file is plain ASCII, so the Chinese characters are written as `&#27934;` and so on. Spell-check, autocorrect and suggestions are off because some browsers send text to a server to check it. `noprint` hides the text box when printing, so a printout is just the table.

## 3. The tables

**Lines 85-95: a letter style maps each letter to a word and how to say it**

```js
// Each style maps a character to [word, how to say it]. The README names the source of each.
const LETTER_STYLES = {
  icao: { title: 'International (ICAO, ITU, NATO)', words: {
    A: ['Alfa', 'AL-fah'], B: ['Bravo', 'BRAH-voh'], C: ['Charlie', 'CHAR-lee'], D: ['Delta', 'DELL-tah'],
...
    Y: ['Yankee', 'YAN-gkey'], Z: ['Zulu', 'ZOO-loo'],
  } },
```

The words and pronunciations are exactly as printed in the FAA's copy of the ICAO table: stressed syllables in capitals. The German styles give only a word (`A: ['Aachen']`), and the traditional one also has entries for `CH` and `SCH`. The tests compare every table with `tests/tables.json`, which was typed separately from the sources.

**Lines 111-116: digit styles work the same way, with '.' for the decimal point**

```js
const DIGIT_STYLES = {
  icao: { title: 'International (ICAO)', words: {
    0: ['Zero', 'ZE-ro'], 1: ['One', 'WUN'], 2: ['Two', 'TOO'], 3: ['Three', 'TREE'], 4: ['Four', 'FOW-er'],
    5: ['Five', 'FIFE'], 6: ['Six', 'SIX'], 7: ['Seven', 'SEV-en'], 8: ['Eight', 'AIT'], 9: ['Nine', 'NIN-er'],
    '.': ['Decimal', 'DAY-SEE-MAL'],
  } },
```

"TREE", "FIFE" and "NIN-er" are on purpose: they are harder to mishear than "three", "five" and "nine".

## 4. Spelling text

**Lines 139-147: one item per character, and one gap per run of spaces**

```js
function spell(input, letters, digits) {
  const items = [];
  const missing = [];
  const chars = [...input];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (items.length && !items.at(-1).gap) items.push({ gap: true });
      continue;
```

`[...input]` splits text into whole characters, so an emoji or a rare Chinese character is one item, not two halves.

**Lines 149-156: two- and three-letter words, and the decimal point**

```js
    // Traditional German spells "sch" and "ch" with one word each.
...
    if (letters.SCH && three === 'SCH') { items.push(item(chars.slice(i, i + 3).join(''), letters.SCH)); i += 2; continue; }
    if (letters.CH && two === 'CH') { items.push(item(chars.slice(i, i + 2).join(''), letters.CH)); i += 1; continue; }
    // A decimal point is a point between two digits.
    const isDigit = (c) => c !== undefined && c >= '0' && c <= '9';
    if (ch === '.' && isDigit(chars[i - 1]) && isDigit(chars[i + 1])) { items.push(item(ch, digits['.'])); continue; }
```

Only the traditional German style has `SCH` and `CH`, so other styles spell them letter by letter. A point at the end of a sentence is not a decimal point, so it is shown as it is.

**Lines 157-162: looking up a letter or digit**

```js
    const upper = ch === '\u00df' || ch === '\u1e9e' ? '\u00df' : ch.toUpperCase();
    // A letter with an accent the style has no word for is spelled as the plain letter.
    const plain = upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const entry = isDigit(ch) ? digits[ch] : letters[upper] || (/^[A-Z]$/.test(plain) ? letters[plain] : undefined);
    if (entry) items.push(item(ch, entry, upper !== plain && !letters[upper] ? plain : ''));
    else { items.push({ shown: ch, word: '', say: '' }); if (!missing.includes(ch)) missing.push(ch); }
```

`'ß'.toUpperCase()` is `'SS'`, so ß is kept as it is, and the capital ẞ (used in all-capital German, such as STRAẞE) is looked up as ß. `normalize('NFD')` splits `é` into `e` and an accent mark, and the `replace` drops the mark, so `é` is spelled as E in the international style, with a note. In the German styles `Ä` has its own word and is found first. Anything else goes on the `missing` list.

## 5. Showing it, safely

**Lines 172-178: every element is made with text, never HTML**

```js
// Makes an element with the given class and text. Text is never read as HTML.
function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}
```

Typed text only ever reaches the page through `textContent`, so `<img onerror=...>` shows as the characters `<`, `i`, `m`, `g` and so on, and never runs.

**Lines 180-189: the spelled rows**

```js
function showSpelling() {
  const letters = LETTER_STYLES[lettersChoice.value].words;
  const digits = DIGIT_STYLES[digitsChoice.value].words;
  const { items, missing } = spell(text.value, letters, digits);
  spelled.replaceChildren(...items.map((it) => {
    if (it.gap) return element('li', 'gap', '');
    const row = element('li', '', '');
    row.append(element('span', 'ch', it.shown), element('span', 'word', it.word || '(say as is)'), element('span', 'say', it.say));
    return row;
  }));
```

`replaceChildren` swaps the old rows for the new ones in one step.

**Lines 193-198: the table, letters in German alphabetical order, then digits**

```js
function showTable() {
  const letterStyle = LETTER_STYLES[lettersChoice.value];
  const digitStyle = DIGIT_STYLES[digitsChoice.value];
  tableTitle.textContent = `Letters: ${letterStyle.title}. Digits: ${digitStyle.title}`;
  const rows = [...Object.entries(letterStyle.words), ...Object.entries(digitStyle.words)];
  rows.sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b, 'de'));
```

JavaScript lists number-like keys (`0` to `9`) before other keys, so the rows are sorted: `order` puts letters first, and `localeCompare(b, 'de')` puts Ä after A and Sch after S.

**Lines 218-221: what happens when**

```js
text.addEventListener('input', showSpelling);
lettersChoice.addEventListener('change', update);
digitsChoice.addEventListener('change', update);
update();
```

Typing respells the text. Changing a menu redraws the table and respells. `update()` draws the default table when the page opens.

## 6. Adding a style

1. Add the table to `LETTER_STYLES` or `DIGIT_STYLES`, with a `title`.
2. Add an `<option>` with the same `value` to the menu.
3. Type the table again, separately, into `tests/tables.json`, from the source.
4. Name the source in the README's table and in the page's Sources list, and add the title to the README.
5. Run `node tests/page-check.mjs index.html --fix-fingerprints`, update this tutorial's line numbers, and run the tests.
