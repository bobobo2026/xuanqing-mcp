import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { calculateBaziChart } from "@openfate/bazi-engine";
import { resolveCity } from "./cities.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataRoot = path.resolve(__dirname, "..", "data");

export const BAZI_ENGINE = {
  package: "@openfate/bazi-engine",
  version: "1.1.2",
  true_solar_package: "@openfate/true-solar-time",
  true_solar_version: "4.0.2",
};

const ELEMENT_ZH = {
  wood: "木",
  fire: "火",
  earth: "土",
  metal: "金",
  water: "水",
};

const INTERACTION_ZH = {
  CLASH: "六冲",
  COMBINATION_2: "六合",
  TRINE: "三合",
  DIRECTIONAL: "三会",
  PUNISHMENT: "相刑",
  DESTRUCTION: "相破",
  HARM: "相害",
};

let cachedRefTables = null;
function loadRefTables() {
  if (!cachedRefTables) {
    cachedRefTables = JSON.parse(fs.readFileSync(path.join(dataRoot, "reference-tables.json"), "utf8"));
  }
  return cachedRefTables;
}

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

function parseDate(dateStr) {
  const m = String(dateStr ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/u);
  if (!m) throw new Error("bazi_date_invalid: expected YYYY-MM-DD");
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error("bazi_date_out_of_range: supported 1900-2100");
  }
  return { year, month, day };
}

function parseTime(timeStr) {
  const m = String(timeStr ?? "12:00").trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/u);
  if (!m) throw new Error("bazi_time_invalid: expected HH:MM");
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("bazi_time_invalid: hour 0-23, minute 0-59");
  }
  return { hour, minute };
}

function lookupShenSha(pillars) {
  const tables = loadRefTables().tables ?? [];
  const shenshaTable = tables.find((t) => t.table_id === "ref.shensha.core-lookups");
  if (!shenshaTable?.entries) return [];

  const rules = shenshaTable.entries;
  const pillarList = [
    ["year", "年柱", pillars.year],
    ["month", "月柱", pillars.month],
    ["day", "日柱", pillars.day],
    ["hour", "时柱", pillars.hour],
  ];

  const hits = [];
  const dayStem = pillars.day.stem;
  const yearStem = pillars.year.stem;
  const dayBranch = pillars.day.branch;
  const yearBranch = pillars.year.branch;

  function checkStemRule(name, map, anchorType, stem) {
    for (const [group, targetBranches] of Object.entries(map)) {
      if (!group.includes(stem)) continue;
      for (const [key, label, p] of pillarList) {
        if (targetBranches.includes(p.branch)) {
          hits.push({
            name,
            anchor_basis: `${anchorType}(${stem})`,
            matched_pillar: key,
            matched_pillar_label: label,
            matched_branch: p.branch,
            note: "仅返回确定性查表命中，吉凶与优先级依来源与全局而定",
          });
        }
      }
    }
  }

  function checkBranchGroupRule(name, map, anchorType, anchorBranch) {
    for (const [group, targetBranch] of Object.entries(map)) {
      if (!group.includes(anchorBranch)) continue;
      for (const [key, label, p] of pillarList) {
        if (p.branch === targetBranch) {
          hits.push({
            name,
            anchor_basis: `${anchorType}(${anchorBranch})`,
            matched_pillar: key,
            matched_pillar_label: label,
            matched_branch: p.branch,
            note: "仅返回确定性查表命中，不同资料对以年支或日支起查存在口径差异",
          });
        }
      }
    }
  }

  checkStemRule("天乙贵人", rules.tianyi_by_stem, "日干", dayStem);
  if (yearStem !== dayStem) checkStemRule("天乙贵人", rules.tianyi_by_stem, "年干", yearStem);
  checkStemRule("太极贵人", rules.taiji_by_stem, "日干", dayStem);
  checkBranchGroupRule("驿马", rules.yima_by_branch_group, "年支", yearBranch);
  if (dayBranch !== yearBranch) checkBranchGroupRule("驿马", rules.yima_by_branch_group, "日支", dayBranch);
  checkBranchGroupRule("咸池（桃花）", rules.xianchi_by_branch_group, "年支", yearBranch);
  if (dayBranch !== yearBranch) checkBranchGroupRule("咸池（桃花）", rules.xianchi_by_branch_group, "日支", dayBranch);
  checkBranchGroupRule("华盖", rules.huagai_by_branch_group, "年支", yearBranch);
  if (dayBranch !== yearBranch) checkBranchGroupRule("华盖", rules.huagai_by_branch_group, "日支", dayBranch);
  checkBranchGroupRule("劫煞", rules.jiesha_by_branch_group, "年支", yearBranch);
  checkBranchGroupRule("灾煞", rules.zaisha_by_branch_group, "年支", yearBranch);

  // Deduplicate identical hits
  const seen = new Set();
  return hits.filter((h) => {
    const k = `${h.name}:${h.anchor_basis}:${h.matched_pillar}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function countElements(pillars) {
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  const hiddenCounts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const key of ["year", "month", "day", "hour"]) {
    const p = pillars[key];
    if (p.element in counts) counts[p.element] += 1;
    if (p.branchElement in counts) counts[p.branchElement] += 1;
    for (const hs of p.hiddenStems ?? []) {
      if (hs.element in hiddenCounts) hiddenCounts[hs.element] += 1;
    }
  }
  return {
    visible_eight_chars: counts,
    visible_eight_chars_zh: Object.fromEntries(Object.entries(counts).map(([k, v]) => [ELEMENT_ZH[k], v])),
    hidden_stems_count: hiddenCounts,
    note: "仅统计显干支与藏干出现次数，不等同于旺衰强弱或喜用神结论。",
  };
}

function shichenFromHour(hour) {
  const labels = ["早子时", "丑时", "寅时", "卯时", "辰时", "巳时", "午时", "未时", "申时", "酉时", "戌时", "亥时", "晚子时"];
  if (hour === 0) return labels[0];
  if (hour === 23) return labels[12];
  return labels[Math.floor((hour + 1) / 2)];
}

/**
 * Cast a deterministic BaZi chart with True Solar Time check, core ShenSha lookups,
 * element counts, branch interactions, DaYun cycles, and a stable fact_registry.
 */
export function castBaziChart(input) {
  const { year, month, day } = parseDate(input?.date);
  const { hour, minute } = parseTime(input?.time ?? "12:00");
  const gender = input?.gender === "female" ? "female" : input?.gender === "male" ? "male" : null;
  if (!gender) throw new Error("bazi_gender_invalid: expected male or female");

  const calendarType = input?.calendar === "lunar" ? "lunar" : "solar";
  const isLeapMonth = calendarType === "lunar" && Boolean(input?.is_leap_month);
  const dayBoundaryMode = input?.day_boundary === "00:00" ? "00:00" : "23:00";

  let cityInfo = null;
  if (input?.city) {
    cityInfo = resolveCity(input.city);
  }
  const longitude = Number.isFinite(Number(input?.longitude))
    ? Number(input.longitude)
    : cityInfo?.longitude ?? 120;
  const timezone = Number.isFinite(Number(input?.timezone))
    ? Number(input.timezone)
    : 8;
  const enableTrueSolarTime = input?.true_solar_time !== false;

  const raw = calculateBaziChart({
    year,
    month,
    day,
    hour,
    minute,
    gender,
    calendarType,
    isLeapMonth,
    longitude,
    timezone,
    enableTrueSolarTime,
    dayBoundaryMode,
  });

  const pillarKeys = ["year", "month", "day", "hour"];
  const pillarLabels = { year: "年柱", month: "月柱", day: "日柱", hour: "时柱" };
  const pillars = Object.fromEntries(
    pillarKeys.map((k) => {
      const p = raw.pillars[k];
      return [
        k,
        {
          label: pillarLabels[k],
          gan_zhi: p.ganZhi,
          stem: p.stem,
          branch: p.branch,
          stem_element: ELEMENT_ZH[p.element] ?? p.element,
          stem_polarity: p.stemPolarity === "yang" ? "阳" : "阴",
          branch_element: ELEMENT_ZH[p.branchElement] ?? p.branchElement,
          ten_god: k === "day" ? "日主" : p.stemTenGod,
          hidden_stems: (p.hiddenStems ?? []).map((hs) => ({
            stem: hs.stem,
            element: ELEMENT_ZH[hs.element] ?? hs.element,
            ten_god: hs.tenGod,
            is_main: Boolean(hs.isMain),
          })),
          na_yin: p.naYin,
          growth_stage: p.growthStage,
          xun: p.xun,
          void_branches: p.voidBranches ?? [],
        },
      ];
    }),
  );

  const interactions = (raw.interactions ?? []).map((it, idx) => ({
    id: `bazi.fact.interaction.${idx + 1}`,
    type: it.type,
    type_zh: INTERACTION_ZH[it.type] ?? it.type,
    branches: it.branches,
    pillars: it.pillars,
    result_element: it.resultElement ? (ELEMENT_ZH[it.resultElement] ?? it.resultElement) : null,
    description: it.description,
    scope: "presence_only_not_transformation_verdict",
  }));

  const shensha = lookupShenSha(raw.pillars);
  const elements = countElements(raw.pillars);

  const civilShichen = shichenFromHour(hour);
  const calcHour = raw.calendar?.calculationSolar?.hour ?? hour;
  const calcShichen = shichenFromHour(calcHour);
  const crossedShichen = enableTrueSolarTime && (
    civilShichen !== calcShichen ||
    raw.solarTimeInfo?.solarDate !== `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  );

  const daYun = {
    start_age: raw.daYun.startAge,
    start_year: raw.daYun.startYear,
    direction: raw.daYun.isForward ? "顺排" : "逆排",
    cycles: (raw.daYun.cycles ?? []).map((c) => ({
      index: c.index,
      gan_zhi: c.ganZhi,
      stem: c.stem,
      branch: c.branch,
      start_age: c.startAge,
      end_age: c.endAge,
      start_year: c.startYear,
      end_year: c.endYear,
      stem_ten_god: c.stemTenGod,
      branch_ten_god: c.branchTenGod,
    })),
  };

  // Build deterministic fact_registry for provenance auditing
  const factRegistry = [
    { fact_id: "bazi.fact.four_pillars", label: "四柱干支", value: pillarKeys.map((k) => pillars[k].gan_zhi).join(" "), scope: "natal" },
    { fact_id: "bazi.fact.day_master", label: "日主（日元）", value: `${raw.dayMaster.char}（${raw.dayMaster.polarity === "yang" ? "阳" : "阴"}${ELEMENT_ZH[raw.dayMaster.element]}）`, scope: "natal" },
    { fact_id: "bazi.fact.month_command", label: "月令", value: pillars.month.branch, scope: "natal" },
    ...pillarKeys.map((k) => ({
      fact_id: `bazi.fact.pillar.${k}`,
      label: pillarLabels[k],
      value: `${pillars[k].gan_zhi}（十神:${pillars[k].ten_god}，纳音:${pillars[k].na_yin}，长生:${pillars[k].growth_stage}）`,
      scope: "natal",
    })),
    ...interactions.map((it) => ({
      fact_id: it.id,
      label: `地支关系·${it.type_zh}`,
      value: `${it.branches.join("")}（柱位:${it.pillars.join("/")}，仅检测出现，不自动判定合化成功）`,
      scope: "presence_only",
    })),
    {
      fact_id: "bazi.fact.true_solar_time",
      label: "真太阳时校验",
      value: enableTrueSolarTime
        ? `民用 ${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}(${civilShichen}) -> 真太阳时 ${raw.solarTimeInfo?.trueSolarTime ?? ""}(${calcShichen})，经度 ${longitude}°`
        : "未启用真太阳时校正",
      scope: "solar_time",
    },
    {
      fact_id: "bazi.fact.dayun_start",
      label: "起运信息",
      value: `${daYun.start_age}岁（${daYun.start_year}年）起运，${daYun.direction}`,
      scope: "timing",
    },
  ];

  const payload = {
    schema_version: "xuanqing.bazi-chart.v1",
    engine: BAZI_ENGINE,
    input: {
      calendar: calendarType,
      date: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      gender,
      city: cityInfo?.name ?? (input?.city || null),
      longitude,
      timezone,
      true_solar_time: enableTrueSolarTime,
      day_boundary: dayBoundaryMode,
    },
    solar_time_check: {
      enabled: enableTrueSolarTime,
      civil_time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
      civil_shichen: civilShichen,
      true_solar_time: raw.solarTimeInfo?.trueSolarTime ?? null,
      true_solar_datetime: raw.solarTimeInfo?.trueSolarDateTime ?? null,
      calculation_shichen: calcShichen,
      longitude_correction_minutes: raw.solarTimeInfo ? Number(raw.solarTimeInfo.longitudeCorrectionMinutes.toFixed(2)) : 0,
      equation_of_time_minutes: raw.solarTimeInfo ? Number(raw.solarTimeInfo.equationOfTimeMinutes.toFixed(2)) : 0,
      crossed_shichen_boundary: crossedShichen,
    },
    summary: {
      four_pillars: pillarKeys.map((k) => pillars[k].gan_zhi).join(" "),
      day_master: raw.dayMaster.char,
      day_master_element: ELEMENT_ZH[raw.dayMaster.element] ?? raw.dayMaster.element,
      day_master_polarity: raw.dayMaster.polarity === "yang" ? "阳" : "阴",
      month_command: pillars.month.branch,
      zodiac: raw.calendar?.zodiac ?? null,
      lunar_date: raw.calendar?.lunar
        ? `${raw.calendar.lunar.year}年${raw.calendar.lunar.isLeapMonth ? "闰" : ""}${raw.calendar.lunar.month}月${raw.calendar.lunar.day}日`
        : null,
    },
    pillars,
    elements,
    interactions,
    shensha,
    da_yun: daYun,
    fact_registry: factRegistry,
    boundaries: [
      "Deterministic calendar & lookup facts only; not a strength score, useful-god verdict, or deterministic life prediction.",
      "Branch interactions report presence only; whether a combination transforms depends on classical preconditions.",
    ],
  };

  return {
    ...payload,
    facts_sha256: sha256(payload),
  };
}
