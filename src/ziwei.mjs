import crypto from "node:crypto";
import { astro } from "iztro";
import { calculateTrueSolarTime } from "@openfate/true-solar-time";
import { resolveCity } from "./cities.mjs";

export const ZIWEI_ENGINE = {
  package: "iztro",
  version: "2.6.0",
  profile_id: "iztro.default",
  config: {
    yearDivide: "normal",
    horoscopeDivide: "normal",
    ageDivide: "normal",
    dayDivide: "forward",
    algorithm: "default",
  },
};

export const ZIWEI_TIME_LABELS = [
  "早子时", "丑时", "寅时", "卯时", "辰时", "巳时",
  "午时", "未时", "申时", "酉时", "戌时", "亥时", "晚子时",
];

const MUTAGEN_LABELS = ["禄", "权", "科", "忌"];

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

function sha256(value) {
  return crypto.createHash("sha256").update(stableStringify(value)).digest("hex");
}

export function ziweiTimeIndexFromClock(timeStr) {
  const m = String(timeStr ?? "").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/u);
  if (!m) throw new Error("ziwei_time_invalid: expected HH:MM");
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("ziwei_time_invalid: hour 0-23, minute 0-59");
  }
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

export function normalizeClockTime(timeStr) {
  const m = String(timeStr ?? "12:00").trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/u);
  if (!m) throw new Error("ziwei_time_invalid: expected HH:MM");
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("ziwei_time_invalid: hour 0-23, minute 0-59");
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Validate True Solar Time for Ziwei Dou Shu and explicitly flag if correction crosses
 * a Shichen (two-hour) or solar date boundary instead of silently altering the user's chart.
 */
export function validateZiweiTrueSolarTime({
  solarDate,
  localClockTime,
  longitude,
  currentTimeIndex,
  timeZoneId = "Asia/Shanghai",
}) {
  const dm = String(solarDate ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/u);
  if (!dm) throw new Error("ziwei_solar_date_invalid: expected YYYY-MM-DD");
  const clockTime = normalizeClockTime(localClockTime);
  const [hour, minute] = clockTime.split(":").map(Number);
  const lon = Number(longitude);
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new Error("ziwei_longitude_invalid");
  }

  const detail = calculateTrueSolarTime(
    {
      year: Number(dm[1]),
      month: Number(dm[2]),
      day: Number(dm[3]),
      hour,
      minute,
      timeZoneId,
      disambiguation: "compatible",
    },
    { longitude: lon, algorithm: "meeus" },
  );

  const correctedDate = detail.trueSolarDateTime.slice(0, 10);
  const correctedTime = detail.trueSolarTime.slice(0, 5);
  const correctedTimeIndex = ziweiTimeIndexFromClock(correctedTime);
  const idx = Number.isInteger(currentTimeIndex) ? currentTimeIndex : ziweiTimeIndexFromClock(clockTime);
  const requiresRecalculation = correctedDate !== solarDate || correctedTimeIndex !== idx;

  return {
    schema_version: "xuanqing.ziwei-time-validation.v1",
    status: requiresRecalculation ? "crossed_shichen_boundary" : "verified_same_shichen",
    original: {
      solar_date: solarDate,
      local_clock_time: clockTime,
      time_index: idx,
      time_label: ZIWEI_TIME_LABELS[idx],
    },
    corrected: {
      solar_date: correctedDate,
      true_solar_time: correctedTime,
      time_index: correctedTimeIndex,
      time_label: ZIWEI_TIME_LABELS[correctedTimeIndex],
    },
    correction: {
      longitude_minutes: Number(detail.longitudeCorrectionMinutes.toFixed(2)),
      equation_of_time_minutes: Number(detail.equationOfTimeMinutes.toFixed(2)),
      dst_minutes: Number(detail.dstOffsetMinutes.toFixed(2)),
      total_minutes: Number(detail.totalCorrectionMinutes.toFixed(2)),
      longitude: lon,
      standard_meridian: Number(detail.standardMeridian.toFixed(2)),
      time_zone_id: timeZoneId,
      algorithm: detail.algorithm,
    },
    crossed_shichen_boundary: requiresRecalculation,
  };
}

function formatStar(star) {
  return {
    name: String(star.name ?? "").trim(),
    brightness: String(star.brightness ?? "").trim() || null,
    mutagen: String(star.mutagen ?? "").trim() || null,
  };
}

/**
 * Cast a deterministic Ziwei Dou Shu chart with explicit True Solar Time cross-shichen guard
 * and stable fact_registry.
 */
export function castZiweiChart(input) {
  const calendarType = input?.calendar === "lunar" ? "lunar" : "solar";
  const dateStr = String(input?.date ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(dateStr)) {
    throw new Error("ziwei_date_invalid: expected YYYY-MM-DD");
  }
  const gender = input?.gender === "female" ? "female" : input?.gender === "male" ? "male" : null;
  if (!gender) throw new Error("ziwei_gender_invalid: expected male or female");

  const isLeapMonth = calendarType === "lunar" && Boolean(input?.is_leap_month);
  const clockTime = input?.time ? normalizeClockTime(input.time) : null;
  let baseTimeIndex = Number.isInteger(input?.time_index)
    ? input.time_index
    : clockTime
      ? ziweiTimeIndexFromClock(clockTime)
      : 6; // default 午时
  if (baseTimeIndex < 0 || baseTimeIndex > 12) {
    throw new Error("ziwei_time_index_invalid: expected 0..12");
  }

  const cityInfo = input?.city ? resolveCity(input.city) : null;
  const longitude = Number.isFinite(Number(input?.longitude))
    ? Number(input.longitude)
    : cityInfo?.longitude ?? null;
  const timeZoneId = input?.time_zone_id || cityInfo?.timeZoneId || "Asia/Shanghai";
  const applyTrueSolarTime = input?.true_solar_time !== false;

  let solarTimeCheck = null;
  let effectiveDate = dateStr;
  let effectiveTimeIndex = baseTimeIndex;
  let timeBasis = "local_clock_time";

  if (calendarType === "solar" && clockTime && longitude !== null) {
    solarTimeCheck = validateZiweiTrueSolarTime({
      solarDate: dateStr,
      localClockTime: clockTime,
      longitude,
      currentTimeIndex: baseTimeIndex,
      timeZoneId,
    });
    if (applyTrueSolarTime) {
      effectiveDate = solarTimeCheck.corrected.solar_date;
      effectiveTimeIndex = solarTimeCheck.corrected.time_index;
      timeBasis = "true_solar_time";
    }
  }

  const chart = astro.withOptions({
    type: calendarType,
    dateStr: effectiveDate,
    timeIndex: effectiveTimeIndex,
    gender: gender === "male" ? "男" : "女",
    isLeapMonth,
    fixLeap: true,
    language: "zh-CN",
    config: ZIWEI_ENGINE.config,
    astroType: "heaven",
  });

  const palaces = chart.palaces.map((p) => ({
    index: p.index,
    name: p.name,
    heavenly_stem: p.heavenlyStem,
    earthly_branch: p.earthlyBranch,
    is_body_palace: Boolean(p.isBodyPalace),
    is_original_palace: Boolean(p.isOriginalPalace),
    major_stars: (p.majorStars ?? []).map(formatStar),
    minor_stars: (p.minorStars ?? []).map(formatStar),
    adjective_stars: (p.adjectiveStars ?? []).map((s) => s.name).filter(Boolean),
    decadal_range: p.decadal?.range ?? null,
  }));

  const transformations = [];
  for (const p of palaces) {
    for (const s of [...p.major_stars, ...p.minor_stars]) {
      if (s.mutagen) {
        transformations.push({
          star: s.name,
          mutagen: `化${s.mutagen}`,
          palace: p.name,
          branch: p.earthly_branch,
        });
      }
    }
  }

  const decadals = (chart.decadalList?.() ?? []).map((d, seq) => ({
    sequence: seq + 1,
    palace_name: d.palaceName,
    age_range: d.ageRange,
    year_range: d.yearRange,
    heavenly_stem: d.heavenlyStem,
    earthly_branch: d.earthlyBranch,
    mutagens: (d.mutagen ?? []).map((star, idx) => ({
      star,
      transformation: `化${MUTAGEN_LABELS[idx] ?? ""}`,
    })),
  }));

  const lifePalace = palaces.find((p) => p.name === "命宫") ?? palaces[0];
  const bodyPalace = palaces.find((p) => p.is_body_palace) ?? null;

  const factRegistry = [
    { fact_id: "ziwei.fact.birth.solar_date", label: "公历日期", value: chart.solarDate, scope: "birth" },
    { fact_id: "ziwei.fact.birth.lunar_date", label: "农历日期", value: chart.lunarDate, scope: "birth" },
    { fact_id: "ziwei.fact.birth.time", label: "排盘时辰", value: `${chart.time}（${chart.timeRange}，依据:${timeBasis}）`, scope: "birth" },
    { fact_id: "ziwei.fact.five_elements_class", label: "五行局", value: chart.fiveElementsClass, scope: "natal" },
    { fact_id: "ziwei.fact.soul_palace", label: "命宫", value: `${lifePalace.heavenly_stem}${lifePalace.earthly_branch} · 主星:${lifePalace.major_stars.map((s) => s.name).join("、") || "无主星（借对宫）"}`, scope: "natal" },
    { fact_id: "ziwei.fact.body_palace", label: "身宫", value: bodyPalace ? `${bodyPalace.name}（${bodyPalace.heavenly_stem}${bodyPalace.earthly_branch}）` : chart.earthlyBranchOfBodyPalace, scope: "natal" },
    { fact_id: "ziwei.fact.natal_transformations", label: "本命四化", value: transformations.map((t) => `${t.star}${t.mutagen}@${t.palace}`).join("；") || "无", scope: "natal" },
    ...palaces.map((p) => ({
      fact_id: `ziwei.fact.palace.${String(p.index).padStart(2, "0")}`,
      label: `${p.name}（${p.heavenly_stem}${p.earthly_branch}）`,
      value: p.major_stars.length
        ? p.major_stars.map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ""}${s.mutagen ? `化${s.mutagen}` : ""}`).join("、")
        : "无十四主星",
      scope: "palace",
    })),
  ];

  const payload = {
    schema_version: "xuanqing.ziwei-chart.v1",
    engine: ZIWEI_ENGINE,
    input: {
      calendar: calendarType,
      date: dateStr,
      time: clockTime,
      time_index: baseTimeIndex,
      effective_date: effectiveDate,
      effective_time_index: effectiveTimeIndex,
      time_basis: timeBasis,
      gender,
      city: cityInfo?.name ?? (input?.city || null),
      longitude,
      time_zone_id: timeZoneId,
    },
    solar_time_check: solarTimeCheck,
    summary: {
      gender: chart.gender,
      solar_date: chart.solarDate,
      lunar_date: chart.lunarDate,
      chinese_date: chart.chineseDate,
      time: chart.time,
      time_range: chart.timeRange,
      zodiac: chart.zodiac,
      five_elements_class: chart.fiveElementsClass,
      soul_palace_branch: chart.earthlyBranchOfSoulPalace,
      body_palace_branch: chart.earthlyBranchOfBodyPalace,
      soul_star: chart.soul,
      body_star: chart.body,
      life_palace_major_stars: lifePalace.major_stars.map((s) => s.name),
      body_palace_name: bodyPalace?.name ?? null,
    },
    transformations,
    palaces,
    decadals,
    fact_registry: factRegistry,
    boundaries: [
      "Deterministic astrolabe facts computed by iztro; classical interpretation must cite verified primary texts separately.",
      "When true solar time crosses a shichen boundary, explicitly confirm birth clock accuracy and location before interpreting.",
    ],
  };

  return {
    ...payload,
    facts_sha256: sha256(payload),
  };
}
