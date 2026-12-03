import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("MCP stdio server exposes all 6 tools, 2 resources, and executes end-to-end tool calls", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(repoRoot, "bin", "cli.mjs")],
  });
  const client = new Client({ name: "xuanqing-mcp-test-client", version: "0.1.0" });

  await client.connect(transport);
  try {
    const toolsList = await client.listTools();
    const names = toolsList.tools.map((t) => t.name).sort();
    assert.deepEqual(names, [
      "audit_reading_response",
      "cast_bazi_chart",
      "cast_ziwei_chart",
      "cross_verify_charts",
      "render_chart_poster",
      "verify_classical_claim",
    ]);

    const baziRes = await client.callTool({
      name: "cast_bazi_chart",
      arguments: { date: "1990-05-15", time: "14:30", gender: "male", city: "乌鲁木齐" },
    });
    const baziData = JSON.parse(baziRes.content[0].text);
    assert.equal(baziData.pillars.hour.gan_zhi, "壬午");
    assert.equal(baziData.solar_time_check.crossed_shichen_boundary, true);

    const verifyRes = await client.callTool({
      name: "verify_classical_claim",
      arguments: { query: "子卯害" },
    });
    const verifyData = JSON.parse(verifyRes.content[0].text);
    assert.equal(verifyData.status, "table_contradiction");

    const crossRes = await client.callTool({
      name: "cross_verify_charts",
      arguments: { date: "1995-08-22", time: "09:15", gender: "female", city: "北京" },
    });
    const crossData = JSON.parse(crossRes.content[0].text);
    assert.ok(crossData.aligned_timeline.length >= 6);

    const posterRes = await client.callTool({
      name: "render_chart_poster",
      arguments: { date: "1995-08-22", time: "09:15", gender: "female", city: "北京", mode: "dual" },
    });
    const posterData = JSON.parse(posterRes.content[0].text);
    assert.ok(posterData.html.includes("四柱地支关系场"));

    const resOverview = await client.readResource({ uri: "xuanqing://corpus/overview" });
    const overview = JSON.parse(resOverview.contents[0].text);
    assert.equal(overview.counts.total_excerpts, 278);
  } finally {
    await client.close();
  }
});
