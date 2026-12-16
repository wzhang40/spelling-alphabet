// Checks index.html's safety rules, its tables against tests/tables.json, the spelling of typed
// text, and that the README and TUTORIAL still match the code. No browser needed.
// Run from the project folder: npm test  (or: node --test tests/page.test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { checkPage } from "./page-check.mjs";

const read = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const html = read("index.html");
const readme = read("README.md");
const tutorial = read("TUTORIAL.md");
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const setting = (name) => Number(script.match(new RegExp(`const ${name} = (\\d+);`))[1]);
const SOURCES = JSON.parse(read("tests/tables.json"));

// Runs the page's data and spell() in a sandbox, with no page around them.
const sandbox = vm.runInNewContext(
  script.slice(0, script.indexOf("const text = document")) +
  script.match(/function spell[\s\S]*?\n}\n\nfunction item[\s\S]*?\n}\n/)[0] +
  "({ LETTER_STYLES, DIGIT_STYLES, spell })");
const { LETTER_STYLES, DIGIT_STYLES, spell } = sandbox;
const flat = (words) => Object.fromEntries(Object.entries(words).map(([k, v]) => [k, v.join(" ")]));
const said = (input, letters = "icao", digits = "icao") =>
  spell(input, LETTER_STYLES[letters].words, DIGIT_STYLES[digits].words).items.map((i) => (i.gap ? "/" : i.word || `[${i.shown}]`)).join(" ");

test("the page passes every page-check rule, with nothing allowed as an exception", () => {
  const failed = checkPage(html, []).filter((r) => !r.ok);
  assert.deepEqual(failed, []);
});

test("the policy has no directive beyond the strict set", () => {
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
  const directives = policy.split(";").map((d) => d.trim().split(" ")[0]).sort();
  assert.deepEqual(directives, ["base-uri", "default-src", "form-action", "require-trusted-types-for", "script-src", "style-src"]);
});

test("the script asks the browser for nothing: no sound, storage, clipboard or network", () => {
  const found = script.match(/Audio|speechSynthesis|localStorage|sessionStorage|indexedDB|document\.cookie|clipboard|vibrate|getUserMedia|geolocation|Notification|download|fetch|location/g);
  assert.equal(found, null);
});

test("the text box has spell-check, autocomplete and autocorrect off, and the limit in the HTML matches the code", () => {
  const tag = html.match(/<input id="text"[^>]*>/)[0];
  for (const attribute of ['spellcheck="false"', 'autocomplete="off"', 'autocorrect="off"', 'autocapitalize="off"']) assert.ok(tag.includes(attribute), attribute);
  assert.ok(tag.includes(`maxlength="${setting("MAX_CHARACTERS")}"`));
});

test("every table is exactly the one typed separately from its source", () => {
  for (const [kind, styles] of [["letters", LETTER_STYLES], ["digits", DIGIT_STYLES]]) {
    assert.deepEqual(Object.keys(styles).sort(), Object.keys(SOURCES[kind]).sort(), kind);
    for (const [name, style] of Object.entries(styles)) assert.deepEqual(flat(style.words), SOURCES[kind][name], `${kind} ${name}`);
  }
  assert.equal(Object.keys(LETTER_STYLES.icao.words).length, 26);
  assert.equal(Object.keys(LETTER_STYLES.din2022.words).length, 30); // 26 letters, 3 umlauts and ß
  assert.equal(Object.keys(LETTER_STYLES.din1950.words).length, 32); // and Ch, Sch
});

test("every style named in the page's menus exists in the code, and the first is the default", () => {
  for (const [id, styles] of [["letters", LETTER_STYLES], ["digits", DIGIT_STYLES]]) {
    const menu = html.match(new RegExp(`<select id="${id}">([\\s\\S]*?)</select>`))[1];
    const values = [...menu.matchAll(/value="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(values, Object.keys(styles));
    assert.match(menu, /<option value="icao" selected>/);
  }
});

test("spells typed text: spaces, case, decimal points, accents, digraphs and unknown characters", () => {
  const cases = [
    ["Zhang", "icao", "icao", "Zulu Hotel Alfa November Golf"],
    ["  a  b ", "icao", "icao", "Alfa / Bravo"],
    ["3.14", "icao", "icao", "Three Decimal One Four"],
    ["v3.", "icao", "icao", "Victor Three [.]"],
    ["1.2", "icao", "itu", "Unaone Decimal Bissotwo"],
    ["2007", "icao", "zh", "两 洞 洞 拐"],
    ["Café", "icao", "icao", "Charlie Alfa Foxtrot Echo"],
    ["Müller", "din2022", "icao", "München Umlaut Unna Leipzig Leipzig Essen Rostock"],
    ["Straße", "din2022", "icao", "Salzwedel Tübingen Rostock Aachen Eszett Essen"],
    ["Schach", "din1950", "icao", "Schule Anton Charlotte"],
    ["STRA\u1e9eE", "din2022", "icao", "Salzwedel T\u00fcbingen Rostock Aachen Eszett Essen"],
    ["\u1e9e", "din1950", "icao", "Eszett"],
    ["\u1e9e", "icao", "icao", "[\u1e9e]"],
    ["Schach", "din2022", "icao", "Salzwedel Chemnitz Hamburg Aachen Chemnitz Hamburg"],
    ["a#b!", "icao", "icao", "Alfa [#] Bravo [!]"],
    ["张", "icao", "icao", "[张]"],
    ["<b>", "icao", "icao", "[<] Bravo [>]"],
    ["", "icao", "icao", ""],
  ];
  for (const [input, letters, digits, expected] of cases) assert.equal(said(input, letters, digits), expected, JSON.stringify(input));
  const accent = spell("é", LETTER_STYLES.icao.words, DIGIT_STYLES.icao.words).items[0];
  assert.equal(accent.say, "as E, ECK-oh");
  assert.deepEqual([...spell("a##", LETTER_STYLES.icao.words, DIGIT_STYLES.icao.words).missing], ["#"]);
});

test("the README states the limits and messages the code uses", () => {
  assert.ok(readme.includes(`${setting("MAX_CHARACTERS")} characters`));
  assert.ok(readme.includes("No word for: "));
  assert.ok(script.includes("`No word for: ${missing.join(' ')} (say as is)`"));
  for (const style of [...Object.values(LETTER_STYLES), ...Object.values(DIGIT_STYLES)]) {
    assert.ok(readme.includes(style.title), `README should name "${style.title}"`);
  }
});

test("every code excerpt in TUTORIAL.md matches the lines of index.html it names", () => {
  // "..." alone on a line stands for any number of lines; inside a line, for anything on that line.
  const lines = html.split("\n");
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = /\*\*Lines (\d+)-(\d+)[^\n]*\*\*\n\n```\w*\n([\s\S]*?)\n```/g;
  let excerpts = 0;
  for (const [, from, to, code] of tutorial.matchAll(pattern)) {
    excerpts++;
    const actual = lines.slice(from - 1, to).join("\n");
    const expected = new RegExp("^" + code.split("\n").map((line) =>
      line === "..." ? "(?:[^\\n]*\\n)*?[^\\n]*" : line.split("...").map(escape).join("[^\\n]*")).join("\\n") + "$");
    assert.match(actual, expected, `TUTORIAL.md excerpt for lines ${from}-${to}`);
  }
  assert.ok(excerpts >= 6, `only ${excerpts} excerpts found`);
});
