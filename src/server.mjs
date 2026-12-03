import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { castBaziChart } from "./bazi.mjs";
import { castZiweiChart } from "./ziwei.mjs";
import { crossVerifyCharts } from "./cross.mjs";
import { verifyClassicalClaim, loadCorpusStore } from "./corpus.mjs";
import { auditReadingResponse } from "./audit.mjs";
import { renderChartPoster } from "./poster.mjs";

export function createXuanqingServer() {
  const server = new McpServer({
    name: "xuanqing-mcp",
    version: "0.1.0",
  });

  // Tool 1: Deterministic BaZi Chart
  server.tool(
    "cast_bazi_chart",
    "Cast a deterministic BaZi (Four Pillars of Destiny / 八字排盘) chart with True Solar Time correction, cross-shichen boundary detection, core ShenSha lookups, branch interactions (presence-only), DaYun cycles, and a stable fact_registry + SHA-256 hash.",
    {
      date: z.string().describe("Birth date in YYYY-MM-DD format"),
      time: z.string().default("12:00").describe("Birth local clock time in HH:MM (24-hour)"),
      gender: z.enum(["male", "female"]).describe("Gender for DaYun direction"),
      calendar: z.enum(["solar", "lunar"]).default("solar").describe("Calendar system"),
      is_leap_month: z.boolean().default(false).describe("Whether lunar month is a leap month"),
      city: z.string().optional().describe("Birth city name (e.g. 北京, 成都, 乌鲁木齐, Taipei, Singapore, New York)"),
      longitude: z.number().optional().describe("Birth longitude in degrees (-180..180); overrides city lookup"),
      timezone: z.number().default(8).describe("UTC offset in hours (default 8 for Asia/Shanghai)"),
      true_solar_time: z.boolean().default(true).describe("Apply True Solar Time correction"),
      day_boundary: z.enum(["23:00", "00:00"]).default("23:00").describe("Day-pillar boundary convention"),
    },
    async (args) => {
      const chart = castBaziChart(args);
      return { content: [{ type: "text", text: JSON.stringify(chart, null, 2) }] };
    },
  );

  // Tool 2: Deterministic Ziwei Dou Shu Chart
  server.tool(
    "cast_ziwei_chart",
    "Cast a deterministic Ziwei Dou Shu (紫微斗数) 12-palace astrolabe via iztro with explicit True Solar Time cross-shichen boundary validation, natal transformations (四化), decadal cycles (大限), and stable fact_registry.",
    {
      date: z.string().describe("Birth date in YYYY-MM-DD format"),
      time: z.string().optional().describe("Birth local clock time in HH:MM (24-hour)"),
      time_index: z.number().int().min(0).max(12).optional().describe("Shichen index 0 (早子) .. 12 (晚子); optional if time is given"),
      gender: z.enum(["male", "female"]).describe("Gender"),
      calendar: z.enum(["solar", "lunar"]).default("solar").describe("Calendar system"),
      is_leap_month: z.boolean().default(false).describe("Whether lunar month is a leap month"),
      city: z.string().optional().describe("Birth city for True Solar Time boundary validation"),
      longitude: z.number().optional().describe("Birth longitude in degrees"),
      time_zone_id: z.string().optional().describe("IANA timezone ID (default Asia/Shanghai)"),
      true_solar_time: z.boolean().default(true).describe("Apply True Solar Time when longitude is available"),
    },
    async (args) => {
      const chart = castZiweiChart(args);
      return { content: [{ type: "text", text: JSON.stringify(chart, null, 2) }] };
    },
  );

  // Tool 3: Dual-System Cross-Verification
  server.tool(
    "cross_verify_charts",
    "Cast BOTH BaZi and Ziwei Dou Shu charts for the same birth profile, verify True Solar Time consistency across engines, align BaZi DaYun and Ziwei DaXian timelines without conflating traditions, and suggest classical verification queries.",
    {
      date: z.string().describe("Birth date in YYYY-MM-DD"),
      time: z.string().default("12:00").describe("Birth local clock time HH:MM"),
      gender: z.enum(["male", "female"]).describe("Gender"),
      calendar: z.enum(["solar", "lunar"]).default("solar"),
      city: z.string().optional().describe("Birth city name"),
      longitude: z.number().optional().describe("Birth longitude"),
      timezone: z.number().default(8),
      true_solar_time: z.boolean().default(true),
      day_boundary: z.enum(["23:00", "00:00"]).default("23:00"),
    },
    async (args) => {
      const result = crossVerifyCharts(args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
  );

  // Tool 4: Classical Claim Verifier & Conflict Preserver
  server.tool(
    "verify_classical_claim",
    "Verify a BaZi or Ziwei claim/concept against 278 CC BY-SA 4.0 Wikisource excerpts (8 classical volumes: 渊海子平/三命通会/滴天髓阐微/紫微斗数全书) and 13 deterministic reference tables. Catches factual traps (e.g. 子卯害 -> actual 相刑), surfaces cross-classic conflicts side by side (e.g. 墓库开库), and refuses to fabricate citations.",
    {
      query: z.string().describe("Claim, term, or classical phrase to verify (e.g. '子卯害', '墓库开库', '贪狼化忌', '命宫四化')"),
      domain: z.enum(["all", "bazi", "ziwei"]).default("all").describe("Corpus domain filter"),
      limit: z.number().int().min(1).max(20).default(6).describe("Max classical excerpts returned"),
    },
    async (args) => {
      const result = verifyClassicalClaim(args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    },
  );

  // Tool 5: 4-Tier Provenance Reading Auditor
  server.tool(
    "audit_reading_response",
    "Audit an AI-generated BaZi/Ziwei reading draft against deterministic fact IDs and verified corpus entry IDs. Enforces 4-tier separation (fact / source / interpretation / uncertain), blocks fabricated citations, downgrades background_only or example-only generalizations, and flags high-risk absolute medical/financial/marriage claims.",
    {
      sections: z.array(
        z.object({
          text: z.string(),
          kind: z.enum(["fact", "source", "interpretation", "uncertain"]),
          support_status: z.enum(["deterministic_fact", "direct", "conditional_combination", "background_only", "none"]).optional(),
          basis_fact_ids: z.array(z.string()).default([]),
          basis_entry_ids: z.array(z.string()).default([]),
          based_on_example_only: z.boolean().optional(),
          conditions: z
            .array(
              z.object({
                text: z.string(),
                status: z.enum(["met", "unmet", "unknown"]),
                basis: z.string().optional(),
              }),
            )
            .default([]),
        }),
      ),
      valid_fact_ids: z.array(z.string()).default([]).describe("Fact IDs from cast_bazi_chart / cast_ziwei_chart"),
      valid_entry_ids: z.array(z.string()).default([]).describe("Entry IDs from verify_classical_claim"),
    },
    async (args) => {
      const audit = auditReadingResponse({
        sections: args.sections,
        validFactIds: args.valid_fact_ids,
        validEntryIds: args.valid_entry_ids,
      });
      return { content: [{ type: "text", text: JSON.stringify(audit, null, 2) }] };
    },
  );

  // Tool 6: Self-Contained New-Chinese Ink-Gold Chart & Relation Field Poster
  server.tool(
    "render_chart_poster",
    "Generate a self-contained New-Chinese Ink-Gold HTML + SVG chart poster featuring Four Pillars, SVG Branch Relation Field arcs, Five-Element distribution, DaYun strip, and optional 12-Palace Ziwei astrolabe.",
    {
      date: z.string().describe("Birth date YYYY-MM-DD"),
      time: z.string().default("12:00").describe("Birth local clock time HH:MM"),
      gender: z.enum(["male", "female"]),
      mode: z.enum(["dual", "bazi", "ziwei"]).default("dual"),
      city: z.string().optional(),
      longitude: z.number().optional(),
      title: z.string().optional(),
      no_branding: z.boolean().default(false).describe("Omit footer attribution link"),
    },
    async (args) => {
      const poster = renderChartPoster({
        mode: args.mode,
        title: args.title || "玄清 · 命盘结构与关系场图笺",
        birthInput: args,
        noBranding: args.no_branding,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                schema_version: poster.schema_version,
                mode: poster.mode,
                facts_sha256: poster.facts_sha256,
                byte_length: poster.byte_length,
                html: poster.html,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // Resources
  server.resource("corpus-overview", "xuanqing://corpus/overview", async () => {
    const store = loadCorpusStore();
    return {
      contents: [
        {
          uri: "xuanqing://corpus/overview",
          mimeType: "application/json",
          text: JSON.stringify(
            {
              license_code: "MIT",
              license_classical_excerpts: "CC BY-SA 4.0 (Chinese Wikisource)",
              counts: {
                total_excerpts: store.entries.length,
                bazi_excerpts: store.baziEntries.length,
                ziwei_excerpts: store.ziweiEntries.length,
                canonical_concepts: store.concepts.length,
                reference_tables: store.refTables.length,
                reviewed_conflicts: store.conflicts.length,
              },
              boundary: "Short excerpts (<=180 code points) with Wikisource permalinks and SHA-256 hashes only.",
            },
            null,
            2,
          ),
        },
      ],
    };
  });

  server.resource("reference-tables-index", "xuanqing://reference-tables/index", async () => {
    const store = loadCorpusStore();
    return {
      contents: [
        {
          uri: "xuanqing://reference-tables/index",
          mimeType: "application/json",
          text: JSON.stringify(
            store.refTables.map((t) => ({
              table_id: t.table_id,
              title: t.title,
              data_kind: t.data_kind,
              caveat: t.caveat ?? null,
            })),
            null,
            2,
          ),
        },
      ],
    };
  });

  // Prompts
  server.prompt(
    "verifiable_dual_reading",
    "Run a 4-tier provenance-audited BaZi + Ziwei reading (Facts -> Classical Excerpts -> Conditional Analysis -> Unverified Boundaries).",
    {
      date: z.string(),
      time: z.string(),
      gender: z.enum(["male", "female"]),
      city: z.string().optional(),
      question: z.string().optional(),
    },
    async ({ date, time, gender, city, question }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `请使用 xuanqing-mcp 对出生信息（公历 ${date} ${time}，性别 ${gender}${city ? `，城市 ${city}` : ""}）执行可审计双体系排盘与核验：`,
              `1. 先调用 cross_verify_charts 获取确定性八字与紫微事实、真太阳时跨时辰检查与 fact_registry；`,
              `2. 围绕用户问题（${question || "综合结构与大运/大限对照"}）调用 verify_classical_claim 核对相关古籍短引文与流派冲突；`,
              `3. 将草稿传入 audit_reading_response 校验，确保严格区分 [排盘事实] / [古籍出处] / [条件推演] / [未确认]，绝不编造古籍原文或下绝对化医疗/投资/婚育定论。`,
            ].join("\n"),
          },
        },
      ],
    }),
  );

  return server;
}

export async function runStdioServer() {
  const server = createXuanqingServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
