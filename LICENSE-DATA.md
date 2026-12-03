# Data License & Attribution (`data/`)

This repository separates **software code** (licensed under MIT, see [`LICENSE`](LICENSE)) from **classical text excerpts** bundled in `data/` (licensed under **CC BY-SA 4.0**).

## Classical Excerpt Sources (CC BY-SA 4.0)

All classical primary-text short excerpts (`<= 180` Unicode code points per entry, `full_text_included: false`) in `data/bazi-entries.jsonl` and `data/ziwei-entries.jsonl` are derived from Chinese Wikisource (`zh.wikisource.org`) digital transcriptions of centuries-old public-domain Chinese classical works. Chinese Wikisource text is licensed under [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/):

1. 《渊海子平大全》 — https://zh.wikisource.org/wiki/%E6%B7%B5%E6%B5%B7%E5%AD%90%E5%B9%B3
2. 《三命通会》卷二 — https://zh.wikisource.org/wiki/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83/%E5%8D%B7%E4%BA%8C
3. 《三命通会》卷三 — https://zh.wikisource.org/wiki/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83/%E5%8D%B7%E4%B8%89
4. 《三命通会》（四库全书本）卷五 — https://zh.wikisource.org/wiki/%E4%B8%89%E5%91%BD%E9%80%9A%E6%9C%83_(%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC)/%E5%8D%B705
5. 《滴天髓阐微》 — https://zh.wikisource.org/wiki/%E6%BB%B4%E5%A4%A9%E9%AB%93%E9%97%A1%E5%BE%AE
6. 《紫微斗数全书》卷一至卷三 — https://zh.wikisource.org/wiki/%E7%B4%AB%E5%BE%AE%E6%96%97%E6%95%B8%E5%85%A8%E6%9B%B8

When redistributing or adapting `data/bazi-entries.jsonl` or `data/ziwei-entries.jsonl`, you must retain each entry's `source.attribution`, `source.url`, `source.license`, and `source.license_url`, and share derivatives under CC BY-SA 4.0.

## Deterministic Reference Tables & Engines

- Deterministic charting uses MIT-licensed open-source dependencies (`@openfate/bazi-engine`, `@openfate/true-solar-time`, `iztro`).
- `data/reference-tables.json` contains deterministic stem/branch/ten-god/nayin/interaction lookup tables and public classical frameworks; no proprietary course transcripts, private birth archives, or unverified web articles are included.

## Usage Boundary

All materials and tools in this repository are provided strictly for traditional cultural research, deterministic calendar computation, and AI hallucination auditing. They do not constitute scientific prediction, medical, legal, financial, or personal life advice.
