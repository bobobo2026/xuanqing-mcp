import test from "node:test";
import assert from "node:assert/strict";
import { castBaziChart, castZiweiChart, crossVerifyCharts, validateZiweiTrueSolarTime } from "../src/index.mjs";

test("castBaziChart computes deterministic four pillars, true solar time, and detects Urumqi cross-shichen", () => {
  const chart = castBaziChart({
    date: "1990-05-15",
    time: "14:30",
    gender: "male",
    city: "乌鲁木齐",
    true_solar_time: true,
  });

  assert.equal(chart.schema_version, "xuanqing.bazi-chart.v1");
  assert.equal(chart.pillars.year.gan_zhi, "庚午");
  assert.equal(chart.pillars.month.gan_zhi, "辛巳");
  assert.equal(chart.pillars.day.gan_zhi, "庚辰");
  // Urumqi 87.62°E shifts 14:30 civil time (~-126m) back to ~12:24 (午时: 壬午)
  assert.equal(chart.pillars.hour.gan_zhi, "壬午");
  assert.equal(chart.solar_time_check.crossed_shichen_boundary, true);
  assert.equal(chart.solar_time_check.civil_shichen, "未时");
  assert.equal(chart.solar_time_check.calculation_shichen, "午时");
  assert.ok(chart.facts_sha256.length === 64);
  assert.ok(chart.fact_registry.some((f) => f.fact_id === "bazi.fact.day_master"));
});

test("castBaziChart handles LiChun boundary accurately", () => {
  const before = castBaziChart({ date: "2000-02-04", time: "18:00", gender: "male", longitude: 120, true_solar_time: false });
  const after = castBaziChart({ date: "2000-02-04", time: "22:00", gender: "male", longitude: 120, true_solar_time: false });
  assert.equal(before.pillars.year.gan_zhi, "己卯");
  assert.equal(after.pillars.year.gan_zhi, "庚辰");
});

test("castZiweiChart flags cross-shichen True Solar Time boundary and outputs 12 palaces", () => {
  const validation = validateZiweiTrueSolarTime({
    solarDate: "1990-05-15",
    localClockTime: "14:30",
    longitude: 87.6168,
    currentTimeIndex: 7,
  });
  assert.equal(validation.crossed_shichen_boundary, true);
  assert.equal(validation.original.time_label, "未时");
  assert.equal(validation.corrected.time_label, "午时");

  const chart = castZiweiChart({
    date: "1990-05-15",
    time: "14:30",
    gender: "male",
    city: "乌鲁木齐",
  });
  assert.equal(chart.palaces.length, 12);
  assert.equal(chart.solar_time_check.crossed_shichen_boundary, true);
  assert.ok(chart.facts_sha256.length === 64);
  assert.ok(chart.fact_registry.some((f) => f.fact_id === "ziwei.fact.soul_palace"));
});

test("crossVerifyCharts aligns BaZi DaYun with Ziwei Decadals without conflating traditions", () => {
  const res = crossVerifyCharts({
    date: "1995-08-22",
    time: "09:15",
    gender: "female",
    city: "北京",
  });
  assert.equal(res.schema_version, "xuanqing.dual-cross-verify.v1");
  assert.ok(res.aligned_timeline.length >= 6);
  assert.ok(res.bazi_summary.facts_sha256.length === 64);
  assert.ok(res.ziwei_summary.facts_sha256.length === 64);
  assert.ok(res.tradition_isolation_rule.includes("independent"));
});
