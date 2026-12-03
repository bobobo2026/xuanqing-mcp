import test from "node:test";
import assert from "node:assert/strict";
import { verifyClassicalClaim, auditReadingResponse, renderChartPoster } from "../src/index.mjs";

test("verifyClassicalClaim intercepts deterministic branch relation error: 子卯害", () => {
  const res = verifyClassicalClaim({ query: "子卯害" });
  assert.equal(res.status, "table_contradiction");
  assert.equal(res.deterministic_table_check.detected, true);
  assert.equal(res.deterministic_table_check.is_valid, false);
  assert.deepEqual(res.deterministic_table_check.actual_relations, ["相刑"]);
});

test("verifyClassicalClaim preserves cross-classic conflict on 墓库开库", () => {
  const res = verifyClassicalClaim({ query: "墓库开库" });
  assert.equal(res.status, "conflict_detected");
  assert.ok(res.conflicts.length >= 1);
  assert.equal(res.conflicts[0].conflict_id, "conflict.storage.opening-applicability");
  assert.equal(res.conflicts[0].positions.length, 2);
});

test("verifyClassicalClaim retrieves CC BY-SA 4.0 classical excerpts for both BaZi and Ziwei", () => {
  const ziweiRes = verifyClassicalClaim({ query: "命宫四化", domain: "ziwei" });
  assert.equal(ziweiRes.status, "verified_excerpt");
  assert.ok(ziweiRes.classical_excerpts.length >= 1);
  assert.equal(ziweiRes.classical_excerpts[0].source.license, "CC BY-SA 4.0");

  const baziRes = verifyClassicalClaim({ query: "月令", domain: "bazi" });
  assert.equal(baziRes.status, "verified_excerpt");
  assert.ok(baziRes.classical_excerpts.length >= 1);
  assert.equal(baziRes.classical_excerpts[0].source.license, "CC BY-SA 4.0");

  const missingRes = verifyClassicalClaim({ query: "量子纠缠加密货币暴富神煞" });
  assert.equal(missingRes.status, "unverified_in_public_corpus");
  assert.equal(missingRes.classical_excerpts.length, 0);
});

test("auditReadingResponse catches fabricated citations and downgrades example-only / absolute claims", () => {
  const failRes = auditReadingResponse({
    sections: [
      { text: "根据《伪造秘籍》断言此人必发大财。", kind: "source", support_status: "direct", basis_entry_ids: ["fake.entry.999"] },
    ],
    validFactIds: ["bazi.fact.day_master"],
    validEntryIds: ["bazi.public.entry.real.001"],
  });
  assert.equal(failRes.ok, false);
  assert.ok(failRes.violations.some((v) => v.includes("fabricated/unverified")));

  const downgradeRes = auditReadingResponse({
    sections: [
      { text: "日主为庚金。", kind: "fact", basis_fact_ids: ["bazi.fact.day_master"] },
      {
        text: "古籍个案提到类似组合，因此推广为所有人皆如此。",
        kind: "interpretation",
        support_status: "conditional_combination",
        basis_entry_ids: ["bazi.public.entry.real.001"],
        based_on_example_only: true,
      },
      {
        text: "仅引用背景定义却推出性格决定论。",
        kind: "interpretation",
        support_status: "background_only",
        basis_entry_ids: ["bazi.public.entry.real.001"],
      },
    ],
    validFactIds: ["bazi.fact.day_master"],
    validEntryIds: ["bazi.public.entry.real.001"],
  });
  assert.equal(downgradeRes.ok, true);
  assert.equal(downgradeRes.status, "passed_with_downgrades");
  assert.equal(downgradeRes.summary.facts, 1);
  assert.equal(downgradeRes.summary.uncertain, 2);
  assert.equal(downgradeRes.summary.downgraded_count, 2);
});

test("renderChartPoster generates self-contained HTML with SVG relation field and honors noBranding", () => {
  const branded = renderChartPoster({
    mode: "dual",
    birthInput: { date: "1990-05-15", time: "14:30", gender: "male", city: "北京" },
    noBranding: false,
  });
  assert.ok(branded.html.includes("<svg"));
  assert.ok(branded.html.includes("四柱地支关系场"));
  assert.ok(branded.html.includes("紫微斗数十二宫"));
  assert.ok(branded.html.includes("xuanqing-mcp"));

  const clean = renderChartPoster({
    mode: "bazi",
    birthInput: { date: "1990-05-15", time: "14:30", gender: "male", city: "北京" },
    noBranding: true,
  });
  assert.ok(!clean.html.includes("Powered by"));
  assert.ok(!clean.html.includes("紫微斗数十二宫"));
});
