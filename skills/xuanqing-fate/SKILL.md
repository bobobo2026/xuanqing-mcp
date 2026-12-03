---
name: xuanqing-fate
description: Verifiable BaZi (四柱八字) & Ziwei Dou Shu (紫微斗数) deterministic charting, True Solar Time cross-shichen guard, CC BY-SA classical provenance verification, 4-tier anti-hallucination reading audit, and Ink-Gold chart poster generation. Use when users ask to cast a BaZi/Ziwei chart, cross-verify both systems, fact-check a classical metaphysics claim (e.g. 子卯害 / 墓库开库 / 命宫四化), or render a shareable Chinese ink-style chart poster.
---

# Xuanqing Fate — Verifiable BaZi & Ziwei Agent Skill

Never calculate Four Pillars, solar terms, True Solar Time, or 12-Palace stars by LLM mental math, and never fabricate classical book quotes.

## Two-Line Defense (双防线原则)

1. **Zero Charting Hallucination**: Always call `xuanqing-mcp` tools (or CLI fallback) for deterministic BaZi & Ziwei calculations and True Solar Time boundary validation.
2. **Zero Citation Hallucination**: Always verify classical terms, relations, and quotes with `verify_classical_claim`, preserve cross-classic conflicts side by side, and audit your draft with `audit_reading_response`.

## Standard Workflow

1. **Collect Birth Inputs (when casting a chart)**:
   - Calendar (`solar` or `lunar`, leap month if lunar), date (`YYYY-MM-DD`), local clock time (`HH:MM`), gender (`male` / `female`), birth city or longitude.
   - Ask briefly if city/time is missing; explain why longitude matters for True Solar Time.
2. **Cast Deterministically**:
   - BaZi only → `cast_bazi_chart` (or CLI: `npx -y github:bobobo2026/xuanqing-mcp bazi --date ... --time ... --gender ... --city ...`).
   - Ziwei only → `cast_ziwei_chart`.
   - Both / comprehensive → `cross_verify_charts`.
   - **Cross-Shichen Guard**: If `crossed_shichen_boundary: true`, explicitly alert the user before interpreting and confirm clock time & birthplace.
3. **Verify Classical Grounding**:
   - Call `verify_classical_claim` for key chart interactions, concepts, or any user-supplied proverb (e.g. `"子卯害"`, `"墓库开库"`, `"杀印相生"`, `"四化"`).
   - If status is `table_contradiction`, clearly report the deterministic table correction.
   - If status is `conflict_detected`, present **all classical positions side by side** with attribution and URLs—never flatten disagreements into one dogmatic rule.
   - If status is `unverified_in_public_corpus`, explicitly state that the public CC BY-SA 4.0 snapshot cannot verify the claim; **do not invent classical passages**.
4. **Enforce 4-Tier Output Separation**:
   - Validate structured readings with `audit_reading_response` (passing `valid_fact_ids` and `valid_entry_ids`).
   - Clearly separate:
     - **[排盘事实 / Deterministic Facts]** — bound to `fact_id`
     - **[古籍出处 / Classical Excerpts]** — verbatim short excerpt + book title + Wikisource URL + `entry_id`
     - **[条件推演 / Conditional Interpretation]** — explicitly list preconditions (`met` / `unmet` / `unknown`)
     - **[未确认 / Unverified Boundaries]** — items lacking direct support or involving non-generalizable cases
5. **Optional Visual Artifact**:
   - When the user wants a shareable chart card or visual overview, call `render_chart_poster` (`mode: "dual" | "bazi" | "ziwei"`) and save the self-contained New-Chinese Ink-Gold HTML/SVG poster.

## Safety & Cultural Research Boundary

- Keep BaZi and Ziwei facts separated before discussing structural parallels.
- Never issue deterministic medical diagnoses, lifespan predictions, guaranteed wealth/investment advice, or absolute marriage/fertility decrees.
- Always retain CC BY-SA 4.0 attribution and URLs when quoting classical excerpts.
