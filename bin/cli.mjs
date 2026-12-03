#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import {
  castBaziChart,
  castZiweiChart,
  crossVerifyCharts,
  verifyClassicalClaim,
  renderChartPoster,
  runStdioServer,
} from "../src/index.mjs";

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i += 1;
      }
    } else {
      positional.push(token);
    }
  }
  return { flags, positional };
}

function printHelp() {
  console.log(`xuanqing-mcp v0.1.0 — Verifiable BaZi & Ziwei MCP Server and CLI

Usage:
  xuanqing-mcp                              Start stdio MCP server (for Claude / Cursor / Cline)
  xuanqing-mcp bazi   --date YYYY-MM-DD --time HH:MM --gender male|female [--city 乌鲁木齐]
  xuanqing-mcp ziwei  --date YYYY-MM-DD --time HH:MM --gender male|female [--city 成都]
  xuanqing-mcp cross  --date YYYY-MM-DD --time HH:MM --gender male|female [--city 北京]
  xuanqing-mcp verify "<claim or term>" [--domain all|bazi|ziwei] [--limit 6]
  xuanqing-mcp poster --date YYYY-MM-DD --time HH:MM --gender male|female [--mode dual|bazi|ziwei] [--out chart.html] [--no-branding]

Examples:
  xuanqing-mcp verify "子卯害"
  xuanqing-mcp verify "墓库开库"
  xuanqing-mcp bazi --date 1990-05-15 --time 14:30 --gender male --city 乌鲁木齐
  xuanqing-mcp poster --date 1990-05-15 --time 14:30 --gender male --city 北京 --out poster.html
`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "serve" || cmd === "mcp") {
    await runStdioServer();
    return;
  }
  if (cmd === "--help" || cmd === "-h" || cmd === "help") {
    printHelp();
    return;
  }

  const { flags, positional } = parseFlags(rest);
  const birthInput = {
    date: flags.date,
    time: flags.time ?? "12:00",
    gender: flags.gender,
    calendar: flags.calendar ?? "solar",
    is_leap_month: Boolean(flags["leap-month"]),
    city: flags.city,
    longitude: flags.longitude !== undefined ? Number(flags.longitude) : undefined,
    timezone: flags.timezone !== undefined ? Number(flags.timezone) : 8,
    true_solar_time: flags["no-true-solar-time"] ? false : true,
    day_boundary: flags["day-boundary"] ?? "23:00",
  };

  if (cmd === "bazi") {
    console.log(JSON.stringify(castBaziChart(birthInput), null, 2));
    return;
  }
  if (cmd === "ziwei") {
    console.log(JSON.stringify(castZiweiChart(birthInput), null, 2));
    return;
  }
  if (cmd === "cross") {
    console.log(JSON.stringify(crossVerifyCharts(birthInput), null, 2));
    return;
  }
  if (cmd === "verify") {
    const query = flags.query || positional.join(" ");
    console.log(
      JSON.stringify(
        verifyClassicalClaim({
          query,
          domain: flags.domain ?? "all",
          limit: flags.limit ? Number(flags.limit) : 6,
        }),
        null,
        2,
      ),
    );
    return;
  }
  if (cmd === "poster") {
    const poster = renderChartPoster({
      mode: flags.mode ?? "dual",
      title: flags.title || "玄清 · 命盘结构与关系场图笺",
      birthInput,
      noBranding: Boolean(flags["no-branding"]),
    });
    if (flags.out) {
      const outPath = path.resolve(flags.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, poster.html, "utf8");
      console.log(JSON.stringify({ ok: true, out: outPath, bytes: poster.byte_length, facts_sha256: poster.facts_sha256 }, null, 2));
    } else {
      process.stdout.write(poster.html);
    }
    return;
  }

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  process.exitCode = 2;
}

main().catch((err) => {
  console.error(err?.message ?? err);
  process.exitCode = 1;
});
