import { castBaziChart } from "./bazi.mjs";
import { castZiweiChart } from "./ziwei.mjs";

/**
 * Cast both BaZi and Ziwei Dou Shu charts for the same birth profile,
 * check True Solar Time consistency across engines, align life cycles
 * (BaZi DaYun vs Ziwei DaXian) on a shared age/year timeline, and
 * generate targeted classical verification queries without conflating traditions.
 */
export function crossVerifyCharts(input) {
  const bazi = castBaziChart(input);
  const ziwei = castZiweiChart(input);

  // Align BaZi DaYun cycles with overlapping Ziwei Decadal (大限) periods
  const alignedTimeline = bazi.da_yun.cycles.slice(0, 8).map((dy) => {
    const overlappingDecadals = ziwei.decadals
      .filter((dx) => {
        const [dStart, dEnd] = dx.age_range ?? [0, 0];
        return dStart <= dy.end_age && dEnd >= dy.start_age;
      })
      .map((dx) => ({
        palace_name: dx.palace_name,
        stem_branch: `${dx.heavenly_stem}${dx.earthly_branch}`,
        age_range: dx.age_range,
        mutagens: dx.mutagens.map((m) => `${m.star}${m.transformation}`),
      }));
    return {
      age_window: `${dy.start_age}-${dy.end_age}岁`,
      year_window: `${dy.start_year}-${dy.end_year}`,
      bazi_dayun: {
        gan_zhi: dy.gan_zhi,
        stem_ten_god: dy.stem_ten_god,
        branch_ten_god: dy.branch_ten_god,
      },
      overlapping_ziwei_decadals: overlappingDecadals,
    };
  });

  const solarConsistency = {
    bazi_crossed_shichen: Boolean(bazi.solar_time_check?.crossed_shichen_boundary),
    ziwei_crossed_shichen: Boolean(ziwei.solar_time_check?.crossed_shichen_boundary),
    warning:
      bazi.solar_time_check?.crossed_shichen_boundary || ziwei.solar_time_check?.crossed_shichen_boundary
        ? "真太阳时校正跨越了时辰或日期边界，双盘排盘结果高度依赖出生地经度与原始钟表时间准确性，解盘前必须向当事人复核。"
        : "双盘真太阳时校验一致，未跨越时辰边界。",
  };

  // Suggest targeted classical lookup queries grounded in actual chart features
  const suggestedQueries = [
    ...new Set([
      ...bazi.interactions.map((i) => i.type_zh),
      ...(bazi.pillars.month.branch && ["辰", "戌", "丑", "未"].includes(bazi.pillars.month.branch) ? ["墓库"] : []),
      ...ziwei.summary.life_palace_major_stars.slice(0, 2),
      ...(ziwei.transformations.length ? ["四化"] : []),
    ]),
  ].slice(0, 6);

  return {
    schema_version: "xuanqing.dual-cross-verify.v1",
    tradition_isolation_rule:
      "BaZi (子平八字) and Ziwei Dou Shu (紫微斗数) are two independent traditional systems. Present deterministic facts and classical citations for each system separately before discussing structural parallels.",
    solar_consistency: solarConsistency,
    bazi_summary: {
      four_pillars: bazi.summary.four_pillars,
      day_master: `${bazi.summary.day_master}（${bazi.summary.day_master_polarity}${bazi.summary.day_master_element}）`,
      month_command: bazi.summary.month_command,
      interactions: bazi.interactions.map((i) => `${i.type_zh}:${i.branches.join("")}`),
      facts_sha256: bazi.facts_sha256,
    },
    ziwei_summary: {
      five_elements_class: ziwei.summary.five_elements_class,
      life_palace: `${ziwei.summary.soul_palace_branch}宫 · 主星: ${ziwei.summary.life_palace_major_stars.join("、") || "无主星"}`,
      body_palace: ziwei.summary.body_palace_name,
      transformations: ziwei.transformations.map((t) => `${t.star}${t.mutagen}@${t.palace}`),
      facts_sha256: ziwei.facts_sha256,
    },
    aligned_timeline: alignedTimeline,
    suggested_classical_queries: suggestedQueries,
    bazi_chart: bazi,
    ziwei_chart: ziwei,
  };
}
