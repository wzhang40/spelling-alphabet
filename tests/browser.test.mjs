// Checks the page in real browser engines, driven by Playwright.
// Run: npm install && npx playwright install && npm run test:browser
// Choose engines with ENGINES=chromium,firefox,webkit (default: all three).
// CHROMIUM_PATH=/path/to/chrome uses an installed Chrome instead of Playwright's own.
//
// What the page shows is compared with tests/tables.json, typed separately from the sources.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as playwright from "playwright";

const PAGE_PATH = fileURLToPath(new URL("../index.html", import.meta.url));
const ENGINES = (process.env.ENGINES || "chromium,firefox,webkit").split(",");
const FILE_URL = pathToFileURL(PAGE_PATH).href;
const SOURCES = JSON.parse(readFileSync(new URL("tables.json", import.meta.url), "utf8"));
const LETTERS = Object.keys(SOURCES.letters);
const DIGITS = Object.keys(SOURCES.digits);

// A small local web server that serves only the page, and remembers every request.
const serverRequests = [];
const server = http.createServer((request, response) => {
  serverRequests.push(request.url);
  if (request.url === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(readFileSync(PAGE_PATH));
  } else {
    response.writeHead(404);
    response.end();
  }
});
let HTTP_URL;
before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  HTTP_URL = `http://127.0.0.1:${server.address().port}/`;
});
after(() => server.close());

// Runs in the page before its own script: records policy violations.
function initScript() {
  window.__problems = [];
  document.addEventListener("securitypolicyviolation", (e) => {
    if (!e.blockedURI.endsWith("/favicon.ico")) window.__problems.push(`policy: ${e.violatedDirective} ${e.blockedURI}`);
  });
}

async function openPage(browser, { url = FILE_URL, viewport = { width: 400, height: 800 }, colorScheme = "light" } = {}) {
  const context = await browser.newContext({ viewport, colorScheme });
  const page = await context.newPage();
  await page.addInitScript(initScript);
  const problems = [];
  const requests = [];
  const faviconBlocked = (text) => text.includes("FaviconLoader") && text.includes("/favicon.ico");
  page.on("console", (m) => { if (m.type() === "error" && !faviconBlocked(m.text())) problems.push("console: " + m.text()); });
  page.on("pageerror", (e) => problems.push("error: " + e.message));
  page.on("dialog", (d) => { problems.push("dialog: " + d.message()); d.dismiss(); });
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(url);
  const finish = async () => {
    problems.push(...(await page.evaluate(() => window.__problems)));
    await context.close();
    return { problems, requests };
  };
  return { page, finish };
}

// The spelled rows as "shown word say" strings; a space between words shows as "/".
const spelledRows = (page) => page.$$eval("#spelled li", (rows) => rows.map((li) =>
  li.classList.contains("gap") ? "/" : [...li.children].map((s) => s.textContent).filter(Boolean).join(" ")));

// The table as { character: "word say" }.
const tableRows = (page) => page.$$eval("#table div", (rows) => Object.fromEntries(rows.map((div) =>
  [div.querySelector("dt").textContent, [div.querySelector("dd").firstChild.textContent, div.querySelector(".say")?.textContent].filter(Boolean).join(" ")])));

// What the table should show for a style pair: keys as displayed ("Ch", "Sch", "point").
function expectedTable(letters, digits) {
  const label = (k) => (k === "." ? "point" : k.length > 1 ? k[0] + k.slice(1).toLowerCase() : k);
  return Object.fromEntries([...Object.entries(SOURCES.letters[letters]), ...Object.entries(SOURCES.digits[digits])].map(([k, v]) => [label(k), v]));
}

for (const engine of ENGINES) {
  describe(engine, () => {
    let browser;
    before(async () => {
      const options = engine === "chromium" && process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
      browser = await playwright[engine].launch(options);
    });
    after(async () => { await browser?.close(); });

    for (const [how, url] of [["from a file", () => FILE_URL], ["from a web server", () => HTTP_URL]]) {
      test(`opens ${how} with no errors and no requests beyond the page`, async () => {
        serverRequests.length = 0;
        const { page, finish } = await openPage(browser, { url: url() });
        await page.fill("#text", "Hi 42");
        assert.deepEqual(await spelledRows(page), ["H Hotel hoh-TELL", "i India IN-dee ah", "/", "4 Four FOW-er", "2 Two TOO"]);
        const { problems, requests } = await finish();
        assert.deepEqual(problems, []);
        // Firefox does not report the request for a page opened from a file, so nothing else may be requested.
        assert.deepEqual(requests.filter((r) => r !== url()), []);
        if (how === "from a web server") assert.deepEqual(requests, [url()]);
        if (how === "from a web server") assert.deepEqual(serverRequests.filter((r) => r !== "/favicon.ico"), ["/"]);
      });
    }

    test("shows the international table by default, and every style pair exactly as in the sources", async () => {
      const { page, finish } = await openPage(browser);
      assert.deepEqual(await tableRows(page), expectedTable("icao", "icao"));
      for (const letters of LETTERS) {
        for (const digits of DIGITS) {
          await page.selectOption("#letters", letters);
          await page.selectOption("#digits", digits);
          assert.deepEqual(await tableRows(page), expectedTable(letters, digits), `${letters} + ${digits}`);
        }
      }
      const { problems } = await finish();
      assert.deepEqual(problems, []);
    });

    test("spells every character of every style, one at a time, typed in lower case", async () => {
      const { page, finish } = await openPage(browser);
      for (const letters of LETTERS) {
        await page.selectOption("#letters", letters);
        for (const [ch, words] of Object.entries(SOURCES.letters[letters])) {
          const typed = ch === "ß" ? ch : ch.toLowerCase();
          await page.fill("#text", typed);
          assert.deepEqual(await spelledRows(page), [`${typed} ${words}`], `${letters} ${ch}`);
        }
      }
      for (const digits of DIGITS) {
        await page.selectOption("#digits", digits);
        for (const [ch, words] of Object.entries(SOURCES.digits[digits])) {
          if (ch === ".") continue;
          await page.fill("#text", ch);
          assert.deepEqual(await spelledRows(page), [`${ch} ${words}`], `${digits} ${ch}`);
        }
      }
      await finish();
    });

    test("names characters with no word, and never runs typed HTML", async () => {
      const { page, finish } = await openPage(browser);
      await page.fill("#text", '<img src=x onerror="document.title=1">');
      const rows = await spelledRows(page);
      assert.equal(rows[0], "< (say as is)");
      assert.equal(await page.textContent("#message"), 'No word for: < = " . > (say as is)');
      assert.equal(await page.title(), "Spelling Alphabet");
      assert.equal(await page.locator("img").count(), 0);
      await page.fill("#text", "ok");
      assert.equal(await page.textContent("#message"), "");
      const { problems } = await finish();
      assert.deepEqual(problems, []);
    });

    test("changing the style respells the text", async () => {
      const { page, finish } = await openPage(browser);
      await page.fill("#text", "Ö7");
      assert.deepEqual(await spelledRows(page), ["Ö Oscar as O, OSS-cah", "7 Seven SEV-en"]);
      await page.selectOption("#letters", "din2022");
      await page.selectOption("#digits", "zh");
      assert.deepEqual(await spelledRows(page), ["Ö Umlaut Offenbach", "7 拐 guǎi"]);
      await page.fill("#text", "STRA\u1e9eE");
      assert.equal((await spelledRows(page))[4], "\u1e9e Eszett");
      await finish();
    });

    test("refuses text beyond 100 characters", async () => {
      const { page, finish } = await openPage(browser);
      await page.focus("#text");
      await page.keyboard.insertText("e".repeat(150));
      assert.equal((await page.inputValue("#text")).length, 100);
      assert.equal(await page.locator("#spelled li").count(), 100);
      await finish();
    });

    test("works in dark mode and on a narrow phone screen without sideways scrolling", async () => {
      const { page, finish } = await openPage(browser, { viewport: { width: 320, height: 568 }, colorScheme: "dark" });
      await page.fill("#text", "x".repeat(100));
      for (const letters of LETTERS) {
        await page.selectOption("#letters", letters);
        await page.selectOption("#digits", "itu");
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 0, `${overflow} px wider than the screen with ${letters}`);
      }
      await finish();
    });

    test("the whole default table fits on one laptop screen, and printing hides the text box", async () => {
      const { page, finish } = await openPage(browser, { viewport: { width: 1280, height: 800 } });
      const bottom = await page.evaluate(() => document.getElementById("table").getBoundingClientRect().bottom);
      assert.ok(bottom <= 800, `the table ends at ${bottom} px`);
      await page.emulateMedia({ media: "print" });
      assert.equal(await page.isHidden("#text"), true);
      assert.equal(await page.isVisible("#table"), true);
      await finish();
    });
  });
}
