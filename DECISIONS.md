# Decisions

Major decisions in this project, newest last. Small, obvious choices don't need an entry. Principles: https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md

## D1. The international table by default, a few cited styles as options (16 December 2026)

- **Context:** The request: a reference for spelling words and numbers on a noisy phone call, defaulting to the current civilian style, with other styles as options, and one static table on screen if it fits.
- **Options:** (a) the ICAO/ITU/NATO table only; (b) that, plus a few current, citable national or service styles; (c) many alphabets, historical ones included.
- **Decision:** (b). Letters: international (default), German DIN 5009:2022, and the traditional German names (still in wide use). Digits: international ICAO (default), the ITU maritime figure code, and Chinese radio digits (洞 幺 两 拐). Letters and digits are chosen separately, so any letter style can go with any digit style.
- **Trade-offs:** No historical alphabets (Able, Baker), police alphabets or other countries' tables. Each is one more entry in the code and in `tests/tables.json`, and can be added when a source is at hand.

## D2. Pronunciations as the FAA prints them (16 December 2026)

- **Context:** ICAO Annex 10 itself is sold, not free to read. The FAA's air traffic control order reprints the ICAO table with pronunciations, as a free US government document.
- **Decision:** Use the FAA's respellings (stressed syllable in capitals) for international letters and digits, and ICAO's "Decimal" (DAY-SEE-MAL). ICAO also allows SHAR-lee for Charlie and OO-nee-form for Uniform; the page shows only the first, as the FAA does.
- **Trade-offs:** A few respellings look odd ("ECK-sray", "YAN-gkey"), but they are the source's.

## D3. Spelling typed text, not only a table (16 December 2026)

- **Context:** The table answers "what is the word for Q". Spelling a whole booking code or name at once saves looking up each letter.
- **Decision:** A text box, at most 100 characters, spelled as you type: one row per character, a gap per space. A point between digits is "Decimal". An accented letter the style lacks is spelled as its plain letter, with a note. Anything else is shown as it is.
- **Trade-offs:** No sound: reading aloud is the person's job on the call, and sound would need more permissions (see morse-code D2).
