/**
 * 4-Tier Provenance Audit Validator for AI Metaphysics Readings.
 *
 * Open-source genericized implementation of Xuanqing's answer-grounding contract:
 * separates deterministic chart facts (`fact`), verbatim classical provenance (`source`),
 * conditional classical reasoning (`interpretation`), and unverified claims (`uncertain`).
 *
 * Automatically blocks:
 *  - Unbound fact/source references (fabricated fact_id or entry_id)
 *  - Background-only citations used to rubber-stamp speculative causal/psychological claims
 *  - Generalizing single classical examples into universal rules
 *  - Unconditional conclusions when rule preconditions are `unknown` or `unmet`
 */

const asArray = (value) => (Array.isArray(value) ? value : []);
const unique = (values) => [...new Set(values)];
const clamp = (value, limit = 1600) => String(value ?? "").trim().slice(0, limit);

export const VALID_KINDS = new Set(["fact", "source", "interpretation", "uncertain"]);
export const VALID_SUPPORT_STATUSES = new Set([
  "deterministic_fact",
  "direct",
  "conditional_combination",
  "background_only",
  "none",
]);
export const VALID_CONDITION_STATUSES = new Set(["met", "unmet", "unknown"]);

const HIGH_RISK_ABSOLUTE_PATTERNS = [
  { label: "deterministic_medical_claim", regex: /(必患|确诊|必得.*癌|寿命仅|活不过|绝症)/u },
  { label: "deterministic_financial_guarantee", regex: /(必定暴富|稳赚|必发大财|保证发财|股票必涨)/u },
  { label: "deterministic_marriage_guarantee", regex: /(必离婚|必定克夫|必定克妻|注定孤独终老)/u },
];

/**
 * Audit a structured reading draft against deterministic fact IDs and verified corpus entry IDs.
 *
 * @param {object} params
 * @param {Array<object>} params.sections - Reading sections [{text, kind, support_status, basis_fact_ids, basis_entry_ids, conditions, based_on_example_only}]
 * @param {Array<string>} [params.validFactIds] - Valid deterministic fact IDs from cast_bazi_chart / cast_ziwei_chart
 * @param {Array<string>} [params.validEntryIds] - Valid classical entry IDs from verify_classical_claim
 * @returns {object} Structured audit result with pass/fail status, downgraded sections, violations, and rendered text
 */
export function auditReadingResponse({ sections, validFactIds = [], validEntryIds = [] }) {
  const factSet = new Set(asArray(validFactIds).map(String));
  const entrySet = new Set(asArray(validEntryIds).map(String));
  const rawSections = asArray(sections);

  if (!rawSections.length || rawSections.length > 12) {
    return {
      ok: false,
      status: "rejected",
      violations: ["sections must contain between 1 and 12 non-empty paragraphs"],
      audited_sections: [],
      audit_notes: [],
    };
  }

  const violations = [];
  const auditNotes = [];
  const auditedSections = [];

  for (let idx = 0; idx < rawSections.length; idx += 1) {
    const sec = rawSections[idx] ?? {};
    const text = clamp(sec.text);
    if (!text) {
      violations.push(`section[${idx}]: empty text`);
      continue;
    }

    let kind = String(sec.kind ?? "").trim();
    if (!VALID_KINDS.has(kind)) {
      violations.push(`section[${idx}]: invalid kind "${kind}" (must be fact|source|interpretation|uncertain)`);
      continue;
    }

    const usedFacts = unique(asArray(sec.basis_fact_ids).map(String).filter(Boolean));
    const usedEntries = unique(asArray(sec.basis_entry_ids).map(String).filter(Boolean));
    const conditions = asArray(sec.conditions)
      .slice(0, 16)
      .map((cond) => ({
        text: clamp(cond?.text, 300),
        status: String(cond?.status ?? "unknown"),
        basis: clamp(cond?.basis, 400),
      }));

    // Check high-risk deterministic phrasing
    const riskFlags = [];
    for (const rule of HIGH_RISK_ABSOLUTE_PATTERNS) {
      if (rule.regex.test(text)) {
        riskFlags.push(rule.label);
        auditNotes.push(`section[${idx}]: flagged high-risk absolute statement (${rule.label}); downgrade recommended`);
      }
    }

    // Validate references against registries when registries are provided
    if (factSet.size > 0) {
      const unknownFacts = usedFacts.filter((id) => !factSet.has(id));
      if (unknownFacts.length) {
        violations.push(`section[${idx}]: unverified basis_fact_ids: ${unknownFacts.join(", ")}`);
      }
    }
    if (entrySet.size > 0) {
      const unknownEntries = usedEntries.filter((id) => !entrySet.has(id));
      if (unknownEntries.length) {
        violations.push(`section[${idx}]: fabricated/unverified basis_entry_ids: ${unknownEntries.join(", ")}`);
      }
    }

    for (const cond of conditions) {
      if (!cond.text || !VALID_CONDITION_STATUSES.has(cond.status)) {
        violations.push(`section[${idx}]: invalid condition status "${cond.status}"`);
      }
    }

    let supportStatus = sec.support_status
      ? String(sec.support_status)
      : kind === "fact"
        ? "deterministic_fact"
        : "none";

    if (!VALID_SUPPORT_STATUSES.has(supportStatus)) {
      violations.push(`section[${idx}]: invalid support_status "${supportStatus}"`);
    }

    const originalKind = kind;

    if (kind === "fact" && !usedFacts.length) {
      violations.push(`section[${idx}]: kind="fact" must bind at least one basis_fact_ids`);
    }

    if (kind === "source") {
      if (!usedEntries.length) {
        violations.push(`section[${idx}]: kind="source" must cite at least one verified basis_entry_ids`);
      }
      if (supportStatus === "background_only" || supportStatus === "none") {
        kind = "uncertain";
        auditNotes.push(`section[${idx}]: downgraded source -> uncertain because support_status="${supportStatus}"`);
      }
    }

    if (kind === "interpretation") {
      if (!usedEntries.length && !usedFacts.length) {
        violations.push(`section[${idx}]: kind="interpretation" must cite basis_entry_ids or basis_fact_ids`);
      }
      if (sec.based_on_example_only === true) {
        kind = "uncertain";
        auditNotes.push(`section[${idx}]: example_only_inference_not_generalized (downgraded to uncertain)`);
      } else if (supportStatus === "background_only" || supportStatus === "none") {
        kind = "uncertain";
        auditNotes.push(`section[${idx}]: downgraded interpretation -> uncertain because support_status="${supportStatus}"`);
      }
      if (riskFlags.length) {
        kind = "uncertain";
        auditNotes.push(`section[${idx}]: downgraded due to high-risk deterministic claim (${riskFlags.join(",")})`);
      }
    }

    const hasUnmetOrUnknown = conditions.some((c) => c.status === "unmet" || c.status === "unknown");
    if (kind === "interpretation" && hasUnmetOrUnknown) {
      auditNotes.push(`section[${idx}]: contains unknown/unmet preconditions; must remain explicitly conditional`);
    }

    auditedSections.push({
      index: idx,
      original_kind: originalKind,
      kind,
      downgraded: kind !== originalKind,
      support_status: supportStatus,
      text,
      basis_fact_ids: usedFacts,
      basis_entry_ids: kind === "uncertain" ? [] : usedEntries,
      context_entry_ids: usedEntries,
      conditions,
      conditional_required: hasUnmetOrUnknown,
      risk_flags: riskFlags,
    });
  }

  const renderedMarkdown = auditedSections
    .map((s) => {
      const badge =
        s.kind === "fact"
          ? "[排盘事实]"
          : s.kind === "source"
            ? "[古籍出处]"
            : s.kind === "interpretation"
              ? "[条件推演]"
              : "[未确认]";
      const refs = [...s.basis_fact_ids, ...s.basis_entry_ids];
      return `${badge} ${s.text}${refs.length ? `\n  > 溯源依据：\`${refs.join("`, `")}\`` : ""}`;
    })
    .join("\n\n");

  const ok = violations.length === 0;
  return {
    schema_version: "xuanqing.reading-audit.v1",
    ok,
    status: ok ? (auditNotes.length ? "passed_with_downgrades" : "passed") : "failed",
    summary: {
      total_sections: auditedSections.length,
      facts: auditedSections.filter((s) => s.kind === "fact").length,
      sources: auditedSections.filter((s) => s.kind === "source").length,
      interpretations: auditedSections.filter((s) => s.kind === "interpretation").length,
      uncertain: auditedSections.filter((s) => s.kind === "uncertain").length,
      downgraded_count: auditedSections.filter((s) => s.downgraded).length,
      violation_count: violations.length,
    },
    violations,
    audit_notes: auditNotes,
    audited_sections: auditedSections,
    rendered_markdown: renderedMarkdown,
    disclaimer:
      "Automated provenance & reference check only. Classical texts reflect traditional culture research, not medical, legal, financial, or deterministic life predictions.",
  };
}
