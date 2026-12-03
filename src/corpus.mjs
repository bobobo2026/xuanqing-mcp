import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataRoot = path.resolve(__dirname, "..", "data");

let cachedStore = null;

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(dataRoot, filename), "utf8"));
}

function readJsonl(filename) {
  return fs
    .readFileSync(path.join(dataRoot, filename), "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

export function loadCorpusStore() {
  if (cachedStore) return cachedStore;
  const baziEntries = readJsonl("bazi-entries.jsonl");
  const ziweiEntries = readJsonl("ziwei-entries.jsonl");
  const baziConcepts = readJson("bazi-concepts.json").concepts ?? [];
  const ziweiConcepts = readJson("ziwei-concepts.json").concepts ?? [];
  const refTables = readJson("reference-tables.json").tables ?? [];
  const conflictsData = readJson("public-conflicts.json");

  cachedStore = {
    entries: [...baziEntries, ...ziweiEntries],
    baziEntries,
    ziweiEntries,
    concepts: [...baziConcepts, ...ziweiConcepts],
    refTables,
    claims: conflictsData.claims ?? [],
    evidence: conflictsData.evidence ?? [],
    conflicts: conflictsData.conflicts ?? [],
  };
  return cachedStore;
}

function normalize(value) {
  return String(value ?? "").replace(/[\s\u3000]/gu, "").toLowerCase();
}

// Deterministic branch interaction truth map (from MIT OpenFate reference table)
const BRANCH_RELATION_TRUTH = {
  六冲: [["子", "午"], ["丑", "未"], ["寅", "申"], ["卯", "酉"], ["辰", "戌"], ["巳", "亥"]],
  六合: [["子", "丑"], ["寅", "亥"], ["卯", "戌"], ["辰", "酉"], ["巳", "申"], ["午", "未"]],
  相刑: [["寅", "巳"], ["巳", "申"], ["寅", "申"], ["丑", "戌"], ["戌", "未"], ["丑", "未"], ["子", "卯"], ["辰", "辰"], ["午", "午"], ["酉", "酉"], ["亥", "亥"]],
  相害: [["子", "未"], ["丑", "午"], ["寅", "巳"], ["卯", "辰"], ["申", "亥"], ["酉", "戌"]],
  相破: [["子", "酉"], ["丑", "辰"], ["寅", "亥"], ["卯", "午"], ["巳", "申"], ["未", "戌"]],
};

const RELATION_ALIAS_MAP = [
  { key: "六冲", regex: /([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(?:六?冲|相冲)/u },
  { key: "六合", regex: /([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(?:六?合|相合)/u },
  { key: "相刑", regex: /([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(?:相?刑|自刑)/u },
  { key: "相害", regex: /([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(?:六?害|相害|相穿|穿)/u },
  { key: "相破", regex: /([子丑寅卯辰巳午未申酉戌亥])([子丑寅卯辰巳午未申酉戌亥])(?:六?破|相破)/u },
];

function pairMatches(pair, a, b) {
  return (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);
}

/**
 * Detect factual branch-interaction errors (e.g., "子卯害" when 子卯 is 相刑, not 相害).
 */
export function checkBranchRelationClaim(queryText) {
  const clean = String(queryText ?? "").replace(/\s+/gu, "");
  for (const { key, regex } of RELATION_ALIAS_MAP) {
    const match = clean.match(regex);
    if (!match) continue;
    const [, b1, b2] = match;
    const actualRelations = Object.entries(BRANCH_RELATION_TRUTH)
      .filter(([, pairs]) => pairs.some((p) => pairMatches(p, b1, b2)))
      .map(([rel]) => rel);
    const isCorrect = actualRelations.includes(key);
    return {
      detected: true,
      claimed_pair: `${b1}${b2}`,
      claimed_relation: key,
      is_valid: isCorrect,
      actual_relations: actualRelations,
      table_id: "ref.branch-interactions",
      explanation: isCorrect
        ? `基础地支关系表确认：${b1}${b2}确属${key}（注意：基础表仅检测关系出现，不自动判定合化成功或吉凶）。`
        : `【基础表核验拦截】「${b1}${b2}${key}」不符合标准地支关系表！${b1}与${b2}的实际基础关系为：${actualRelations.length ? actualRelations.join("、") : "无六合/六冲/刑/害/破直接关系"}。请勿把错误关系当成命盘事实。`,
    };
  }
  return { detected: false };
}

/**
 * Verify a classical claim or concept query against:
 *  1) Deterministic branch-interaction truth table (catches false claims like "子卯害")
 *  2) Reviewed cross-classic conflicts (preserves disagreements like 墓库《三命通会》vs《滴天髓阐微》)
 *  3) 278 CC BY-SA 4.0 short excerpts across 8 Wikisource Bazi & Ziwei volumes
 *  4) 13 audited deterministic reference tables & frameworks
 */
export function verifyClassicalClaim({ query, domain = "all", limit = 6 }) {
  const q = String(query ?? "").trim();
  if (!q) throw new Error("verify_query_empty");

  const store = loadCorpusStore();
  const safeLimit = Math.max(1, Math.min(20, Number(limit) || 6));
  const qNorm = normalize(q);

  // Extract 2+ char Chinese/alphanumeric search tokens + matched canonical concept aliases
  const baseTerms = [...new Set(qNorm.match(/[\p{Script=Han}A-Za-z0-9]{2,}/gu) ?? [qNorm])];
  // Also break longer Han runs (4+ chars) into bigrams to support natural language claims like "贪狼化忌在命宫"
  const expandedTerms = new Set(baseTerms);
  for (const term of baseTerms) {
    if (/^[\p{Script=Han}]{4,}$/u.test(term)) {
      const chars = [...term];
      for (let i = 0; i < chars.length - 1; i += 1) {
        expandedTerms.add(chars[i] + chars[i + 1]);
      }
    }
  }

  const subjectNorm = qNorm.replace(/(紫微斗数全书|渊海子平大全|渊海子平|三命通会|滴天髓阐微|滴天髓|子平真诠)/gu, "");
  const qChars = [...subjectNorm.replace(/[^A-Za-z0-9\p{Script=Han}]/gu, "")];
  const isLongClaim = qChars.length >= 6;

  // Match canonical concepts & expand aliases
  const matchedConcepts = store.concepts.filter((c) => {
    const names = [c.canonical_name, ...(c.aliases ?? [])].map(normalize).filter(Boolean);
    return names.some((n) => n.length >= 2 && (qNorm.includes(n) || n.includes(qNorm)));
  });
  for (const c of matchedConcepts) {
    expandedTerms.add(normalize(c.canonical_name));
    for (const a of c.aliases ?? []) {
      const an = normalize(a);
      if (an.length >= 2) expandedTerms.add(an);
    }
  }
  const searchTerms = [...expandedTerms].filter((t) => t.length >= 2);
  const queryBigrams = [];
  if (isLongClaim) {
    for (let i = 0; i < qChars.length - 1; i += 1) {
      queryBigrams.push(qChars[i] + qChars[i + 1]);
    }
  }

  // 1. Check deterministic branch relation contradictions
  const relationCheck = checkBranchRelationClaim(q);

  // 2. Check reviewed cross-classic conflicts
  const matchedConceptIds = new Set(matchedConcepts.map((c) => c.concept_id));
  const matchedConflicts = store.conflicts
    .filter((conf) => {
      const text = normalize(`${conf.description} ${conf.resolution}`);
      const claimsText = store.claims
        .filter((cl) => cl.claim_id === conf.left_ref || cl.claim_id === conf.right_ref)
        .map((cl) => normalize(cl.text))
        .join(" ");
      const claimConceptHit = store.claims
        .filter((cl) => cl.claim_id === conf.left_ref || cl.claim_id === conf.right_ref)
        .some((cl) => (cl.concept_ids ?? []).some((id) => matchedConceptIds.has(id)));
      return claimConceptHit || searchTerms.some((t) => text.includes(t) || claimsText.includes(t));
    })
    .map((conf) => {
      const leftClaim = store.claims.find((cl) => cl.claim_id === conf.left_ref) ?? null;
      const rightClaim = store.claims.find((cl) => cl.claim_id === conf.right_ref) ?? null;
      const evs = store.evidence.filter((e) => (conf.evidence_ids ?? []).includes(e.evidence_id));
      return {
        conflict_id: conf.conflict_id,
        conflict_type: conf.conflict_type,
        resolution_status: conf.resolution_status,
        description: conf.description,
        resolution_guidance: conf.resolution,
        positions: [leftClaim, rightClaim]
          .filter(Boolean)
          .map((cl) => ({
            claim_id: cl.claim_id,
            tradition_id: cl.tradition_id,
            text: cl.text,
            uncertainty: cl.uncertainty,
          })),
        evidence: evs,
      };
    });

  // 3. Search classical CC BY-SA 4.0 excerpts
  const pool =
    domain === "bazi"
      ? store.baziEntries
      : domain === "ziwei" || domain === "tianji"
        ? store.ziweiEntries
        : store.entries;

  const scoredEntries = pool
    .map((entry) => {
      const titleNorm = normalize(`${entry.title ?? ""} ${entry.chapter_title ?? ""}`);
      const excerptNorm = normalize(entry.excerpt ?? "");
      const conceptNorm = normalize([...(entry.concept_names ?? []), ...(entry.concepts ?? [])].join(" "));
      const haystack = `${titleNorm} ${excerptNorm} ${conceptNorm}`;

      const exactHit = titleNorm.includes(qNorm) || excerptNorm.includes(qNorm);
      const matched = searchTerms.filter((t) => haystack.includes(t));
      const conceptOverlap = (entry.concepts ?? []).filter((id) => matchedConceptIds.has(id)).length;
      if (!matched.length && !conceptOverlap) return null;

      // Precision guard for long claims: require excerpt body coverage of non-book-title terms
      if (isLongClaim && !exactHit) {
        const directBigramHits = queryBigrams.filter((bg) => excerptNorm.includes(bg));
        const coverage = queryBigrams.length ? directBigramHits.length / queryBigrams.length : 0;
        if (directBigramHits.length < 2 || coverage < 0.4) {
          return null;
        }
      }

      let score = matched.length * 10 + conceptOverlap * 15;
      if (exactHit) score += 120;
      for (const t of baseTerms) {
        if (titleNorm.includes(t)) score += 25;
        if (excerptNorm.includes(t)) score += 12;
      }
      return {
        entry_id: entry.entry_id,
        domain: entry.domain_id === "tianji" ? "ziwei" : entry.domain_id,
        work_id: entry.work_id,
        title: entry.title,
        excerpt: entry.excerpt,
        concepts: entry.concept_names ?? [],
        source: {
          title: entry.source.title,
          attribution: entry.source.attribution,
          url: entry.source.url,
          license: entry.source.license,
          license_url: entry.source.license_url,
          source_version_id: entry.source.source_version_id,
        },
        evidence: entry.evidence,
        risk_labels: entry.quality?.risk_labels ?? [],
        score,
        matched_terms: matched.slice(0, 8),
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.entry_id.localeCompare(b.entry_id))
    .slice(0, safeLimit);

  // 4. Match audited reference tables / frameworks
  const matchedTables = store.refTables
    .filter((t) => {
      if (isLongClaim && scoredEntries.length === 0) {
        // For long claims with zero classical text overlap, do not pretend a generic table verifies the claim
        return false;
      }
      const conceptHit = (t.concept_ids ?? []).some((id) => matchedConceptIds.has(id));
      const titleNorm = normalize(`${t.title} ${t.caveat ?? ""}`);
      return conceptHit || baseTerms.some((term) => titleNorm.includes(term));
    })
    .slice(0, 4)
    .map((t) => ({
      table_id: t.table_id,
      title: t.title,
      data_kind: t.data_kind,
      caveat: t.caveat ?? null,
      source_refs: t.source_refs,
      entries_preview: Array.isArray(t.entries) ? t.entries.slice(0, 6) : t.entries,
    }));

  let status = "unverified_in_public_corpus";
  if (relationCheck.detected && !relationCheck.is_valid) {
    status = "table_contradiction";
  } else if (matchedConflicts.length) {
    status = "conflict_detected";
  } else if (scoredEntries.length || matchedTables.length || relationCheck.is_valid) {
    status = "verified_excerpt";
  }

  return {
    schema_version: "xuanqing.claim-verification.v1",
    query: q,
    domain,
    status,
    deterministic_table_check: relationCheck,
    conflicts: matchedConflicts,
    matched_concepts: matchedConcepts.slice(0, 6).map((c) => ({
      concept_id: c.concept_id,
      canonical_name: c.canonical_name,
      aliases: c.aliases ?? [],
      stable_summary: c.stable_summary ?? null,
    })),
    matched_tables: matchedTables,
    classical_excerpts: scoredEntries,
    corpus_stats: {
      total_excerpts: store.entries.length,
      bazi_excerpts: store.baziEntries.length,
      ziwei_excerpts: store.ziweiEntries.length,
      reference_tables: store.refTables.length,
    },
    boundary_note:
      status === "unverified_in_public_corpus"
        ? "当前公开 CC BY-SA 4.0 古籍快照未命中该断语。结论只有一条：公开快照无法证实它（不代表它必然正确或错误），严禁 AI 自行补编古籍出处。"
        : "所有节选均为维基文库 CC BY-SA 4.0 短引文（非影印逐字校勘本）；不同典籍存在分歧时必须并列呈现，不构成现代科学预测或现实决策建议。",
  };
}
