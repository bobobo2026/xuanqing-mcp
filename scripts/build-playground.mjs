#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  crossVerifyCharts,
  verifyClassicalClaim,
  renderChartPoster,
  loadCorpusStore,
} from "../src/index.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsRoot = path.join(repoRoot, "docs");
fs.mkdirSync(docsRoot, { recursive: true });

const demoProfiles = [
  {
    id: "demo-urumqi-cross-shichen",
    short_label: "乌鲁木齐 · 真太阳时跨时辰",
    title: "乌鲁木齐真太阳时跨时辰双盘示例",
    subtitle: "公历 1990-05-15 14:30 · 乌鲁木齐（87.62°E）· 乾造 · 民用未时 → 真太阳时午时（-125.8 分钟）",
    keywords: ["乌鲁木齐", "真太阳时", "跨时辰", "1990"],
    input: { date: "1990-05-15", time: "14:30", gender: "male", city: "乌鲁木齐", true_solar_time: true },
  },
  {
    id: "demo-beijing-dual",
    short_label: "北京 · 四柱关系场双盘",
    title: "北京标准双盘与四柱关系场示例",
    subtitle: "公历 1995-08-22 09:15 · 北京（116.41°E）· 坤造 · 含申亥相害、辰酉六合与紫微四化",
    keywords: ["北京", "关系场", "1995", "申亥", "辰酉"],
    input: { date: "1995-08-22", time: "09:15", gender: "female", city: "北京", true_solar_time: true },
  },
  {
    id: "demo-taipei-lichun",
    short_label: "台北 · 立春换年边界",
    title: "台北立春换年边界校验示例",
    subtitle: "公历 2000-02-04 21:30 · 台北（121.57°E）· 乾造 · 立春交节后精确切换庚辰年柱",
    keywords: ["台北", "立春", "换年", "2000"],
    input: { date: "2000-02-04", time: "21:30", gender: "male", city: "台北", true_solar_time: true },
  },
];

const demos = demoProfiles.map((p) => {
  const cross = crossVerifyCharts(p.input);
  const poster = renderChartPoster({
    mode: "dual",
    title: `玄清 · ${p.title}`,
    baziChart: cross.bazi_chart,
    ziweiChart: cross.ziwei_chart,
  });
  return {
    id: p.id,
    short_label: p.short_label,
    title: p.title,
    subtitle: p.subtitle,
    keywords: p.keywords,
    bazi_summary: cross.bazi_summary,
    ziwei_summary: cross.ziwei_summary,
    solar_consistency: cross.solar_consistency,
    aligned_timeline: cross.aligned_timeline.slice(0, 5),
    poster_html: poster.html,
  };
});

const presetQueries = [
  "子卯害",
  "子午合",
  "墓库开库",
  "刑害破",
  "杀印相生",
  "贪狼化忌",
  "命宫四化",
  "十二长生",
  "月令",
];
const presetVerifications = Object.fromEntries(
  presetQueries.map((q) => [q, verifyClassicalClaim({ query: q, limit: 5 })]),
);

const store = loadCorpusStore();
const compactEntries = store.entries.map((e) => ({
  id: e.entry_id,
  d: e.domain_id === "tianji" ? "ziwei" : "bazi",
  t: e.title,
  x: e.excerpt,
  u: e.source.url,
  a: e.source.attribution,
  c: e.concept_names ?? [],
}));

const payload = {
  generated_at: new Date().toISOString(),
  stats: {
    bazi_excerpts: store.baziEntries.length,
    ziwei_excerpts: store.ziweiEntries.length,
    total_excerpts: store.entries.length,
    concepts: store.concepts.length,
    reference_tables: store.refTables.length,
    conflicts: store.conflicts.length,
  },
  demos,
  preset_verifications: presetVerifications,
  conflicts: store.conflicts,
  claims: store.claims,
  entries: compactEntries,
};

fs.writeFileSync(
  path.join(docsRoot, "playground-data.js"),
  `window.XUANQING_PLAYGROUND = ${JSON.stringify(payload)};\n`,
  "utf8",
);

console.log(
  JSON.stringify(
    {
      ok: true,
      out: "docs/playground-data.js",
      demos: demos.length,
      entries: compactEntries.length,
    },
    null,
    2,
  ),
);
