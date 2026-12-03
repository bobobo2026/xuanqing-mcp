import { castBaziChart } from "./bazi.mjs";
import { castZiweiChart } from "./ziwei.mjs";

const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const ELEMENT_COLOR = {
  木: "#2D6A4F",
  火: "#A63429",
  土: "#8C6239",
  金: "#9E7B3B",
  水: "#264E70",
};

const RELATION_STYLE = {
  COMBINATION_2: { color: "#2D6A4F", dash: "", label: "六合" },
  TRINE: { color: "#1E6F5C", dash: "", label: "三合" },
  DIRECTIONAL: { color: "#285E61", dash: "", label: "三会" },
  CLASH: { color: "#A63429", dash: "6,4", label: "六冲" },
  PUNISHMENT: { color: "#B85D19", dash: "4,3", label: "相刑" },
  HARM: { color: "#6B4E71", dash: "3,3", label: "相害" },
  DESTRUCTION: { color: "#5C677D", dash: "2,3", label: "相破" },
};

function renderRelationSvg(bazi) {
  const pillarOrder = ["year", "month", "day", "hour"];
  const labels = { year: "年支", month: "月支", day: "日支", hour: "时支" };
  const xs = { year: 110, month: 270, day: 430, hour: 590 };
  const baseY = 128;

  const interactions = bazi.interactions ?? [];
  const arcs = interactions
    .map((it, idx) => {
      const style = RELATION_STYLE[it.type] ?? { color: "#666", dash: "", label: it.type_zh };
      const pList = (it.pillars ?? []).filter((p) => p in xs);
      if (pList.length < 2) return "";
      const xCoords = pList.map((p) => xs[p]).sort((a, b) => a - b);
      const x1 = xCoords[0];
      const x2 = xCoords[xCoords.length - 1];
      const span = Math.abs(x2 - x1);
      const peakY = Math.max(18, baseY - 34 - span * 0.14 - (idx % 3) * 18);
      const midX = (x1 + x2) / 2;
      const d = `M ${x1} ${baseY - 22} Q ${midX} ${peakY} ${x2} ${baseY - 22}`;
      const badgeText = `${it.branches.join("")}${style.label}`;
      return `
        <path d="${d}" fill="none" stroke="${style.color}" stroke-width="2.2" ${style.dash ? `stroke-dasharray="${style.dash}"` : ""} opacity="0.88" />
        <rect x="${midX - 36}" y="${peakY + 12}" width="72" height="22" rx="11" fill="#F7F3EA" stroke="${style.color}" stroke-width="1.2" />
        <text x="${midX}" y="${peakY + 27}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${style.color}">${esc(badgeText)}</text>
      `;
    })
    .join("");

  const nodes = pillarOrder
    .map((k) => {
      const p = bazi.pillars[k];
      const x = xs[k];
      const col = ELEMENT_COLOR[p.branch_element] ?? "#1B1917";
      return `
        <circle cx="${x}" cy="${baseY}" r="22" fill="#FBF8F1" stroke="${col}" stroke-width="2.2" />
        <text x="${x}" y="${baseY + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${col}">${esc(p.branch)}</text>
        <text x="${x}" y="${baseY + 40}" text-anchor="middle" font-size="11" fill="#6F675E">${labels[k]} · ${esc(p.branch_element)}</text>
      `;
    })
    .join("");

  const emptyNote = !interactions.length
    ? `<text x="350" y="64" text-anchor="middle" font-size="12.5" fill="#7A7267">原局四柱地支无基础合冲刑害破直接关系（仅检测确定性出现）</text>`
    : "";

  return `
    <svg viewBox="0 0 700 182" class="relation-svg" role="img" aria-label="四柱地支关系场">
      <line x1="70" y1="${baseY}" x2="630" y2="${baseY}" stroke="#DED5C5" stroke-width="1" stroke-dasharray="3,4" />
      ${emptyNote}
      ${arcs}
      ${nodes}
    </svg>
  `;
}

function renderBaziSection(bazi) {
  const order = ["year", "month", "day", "hour"];
  const pillarCards = order
    .map((k) => {
      const p = bazi.pillars[k];
      const stemColor = ELEMENT_COLOR[p.stem_element] ?? "#1B1917";
      const branchColor = ELEMENT_COLOR[p.branch_element] ?? "#1B1917";
      const hidden = p.hidden_stems
        .map((hs) => `<span class="hidden-pill">${esc(hs.stem)}<small>${esc(hs.ten_god)}</small></span>`)
        .join("");
      return `
        <div class="pillar-card ${k === "day" ? "pillar-day" : ""}">
          <div class="pillar-head">
            <span>${esc(p.label)}</span>
            <span class="ten-god-badge">${esc(p.ten_god)}</span>
          </div>
          <div class="ganzhi-stack">
            <div class="glyph" style="color:${stemColor}">${esc(p.stem)}<span class="elem-tag">${esc(p.stem_polarity)}${esc(p.stem_element)}</span></div>
            <div class="glyph" style="color:${branchColor}">${esc(p.branch)}<span class="elem-tag">${esc(p.branch_element)}</span></div>
          </div>
          <div class="hidden-row">${hidden}</div>
          <div class="meta-line"><span>纳音</span><strong>${esc(p.na_yin)}</strong></div>
          <div class="meta-line"><span>长生</span><strong>${esc(p.growth_stage)}</strong></div>
        </div>
      `;
    })
    .join("");

  const elemBars = Object.entries(bazi.elements.visible_eight_chars_zh)
    .map(([el, count]) => {
      const pct = Math.round((count / 8) * 100);
      const col = ELEMENT_COLOR[el] ?? "#555";
      return `
        <div class="elem-bar-item">
          <div class="elem-bar-label"><span style="color:${col};font-weight:700">${esc(el)}</span><span>${count}</span></div>
          <div class="elem-bar-track"><div class="elem-bar-fill" style="width:${pct}%;background:${col}"></div></div>
        </div>
      `;
    })
    .join("");

  const dayunStrip = bazi.da_yun.cycles
    .slice(0, 8)
    .map(
      (c) => `
      <div class="dayun-chip">
        <div class="dayun-age">${c.start_age}岁 · ${c.start_year}</div>
        <div class="dayun-gz">${esc(c.gan_zhi)}</div>
        <div class="dayun-tg">${esc(c.stem_ten_god)}</div>
      </div>`,
    )
    .join("");

  const shenshaTags = bazi.shensha.length
    ? bazi.shensha
        .slice(0, 10)
        .map((s) => `<span class="tag">${esc(s.name)} · ${esc(s.matched_pillar_label)}(${esc(s.matched_branch)})</span>`)
        .join("")
    : `<span class="muted">基础神煞子集未命中</span>`;

  return `
    <section class="panel">
      <div class="section-title">
        <h2>子平四柱 · 确定性原局</h2>
        <span class="section-sub">日主 ${esc(bazi.summary.day_master)}（${esc(bazi.summary.day_master_polarity)}${esc(bazi.summary.day_master_element)}）· 月令 ${esc(bazi.summary.month_command)} · ${esc(bazi.da_yun.start_age)}岁${esc(bazi.da_yun.direction)}</span>
      </div>
      <div class="pillars-grid">${pillarCards}</div>
      <div class="sub-block">
        <h3>四柱地支关系场（Presence Only · 不自动判定合化）</h3>
        ${renderRelationSvg(bazi)}
      </div>
      <div class="two-col">
        <div class="sub-block">
          <h3>显干支五行分布（仅计出现次数）</h3>
          <div class="elem-bars">${elemBars}</div>
        </div>
        <div class="sub-block">
          <h3>基础神煞查表命中</h3>
          <div class="tag-list">${shenshaTags}</div>
        </div>
      </div>
      <div class="sub-block">
        <h3>大运排布（前八步）</h3>
        <div class="dayun-grid">${dayunStrip}</div>
      </div>
    </section>
  `;
}

// Traditional 4x4 Ziwei square-ring grid mapping by earthly branch
const ZIWEI_GRID_BRANCHES = [
  ["巳", "午", "未", "申"],
  ["辰", null, null, "酉"],
  ["卯", null, null, "戌"],
  ["寅", "丑", "子", "亥"],
];

function renderZiweiSection(ziwei) {
  const byBranch = new Map(ziwei.palaces.map((p) => [p.earthly_branch, p]));

  const cells = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const br = ZIWEI_GRID_BRANCHES[r][c];
      if (r === 1 && c === 1) {
        cells.push(`
          <div class="zw-center">
            <div class="seal-mark">玄清天纪</div>
            <div class="zw-center-title">紫微斗数十二宫</div>
            <div class="zw-center-meta">${esc(ziwei.summary.five_elements_class)} · 命主 ${esc(ziwei.summary.soul_star)} · 身主 ${esc(ziwei.summary.body_star)}</div>
            <div class="zw-center-meta">公历 ${esc(ziwei.summary.solar_date)} · ${esc(ziwei.summary.time)}</div>
            <div class="zw-center-meta">农历 ${esc(ziwei.summary.lunar_date)}</div>
            ${
              ziwei.solar_time_check?.crossed_shichen_boundary
                ? `<div class="warn-pill">真太阳时跨时辰：${esc(ziwei.solar_time_check.original.time_label)} → ${esc(ziwei.solar_time_check.corrected.time_label)}</div>`
                : ""
            }
          </div>
        `);
        continue;
      }
      if (!br) continue; // covered by 2x2 center span
      const p = byBranch.get(br);
      if (!p) continue;
      const isLife = p.name === "命宫";
      const majorHtml = p.major_stars.length
        ? p.major_stars
            .map(
              (s) =>
                `<span class="zw-major">${esc(s.name)}${s.brightness ? `<sup>${esc(s.brightness)}</sup>` : ""}${s.mutagen ? `<em class="sihua">${esc(s.mutagen)}</em>` : ""}</span>`,
            )
            .join("")
        : `<span class="zw-empty">无主星</span>`;
      const minorHtml = p.minor_stars
        .slice(0, 6)
        .map((s) => `<span class="zw-minor">${esc(s.name)}${s.mutagen ? `<em class="sihua-sm">${esc(s.mutagen)}</em>` : ""}</span>`)
        .join("");

      cells.push(`
        <div class="zw-cell ${isLife ? "zw-life" : ""}">
          <div class="zw-stars">${majorHtml}</div>
          <div class="zw-minors">${minorHtml}</div>
          <div class="zw-foot">
            <span class="zw-palace-name">${esc(p.name)}${p.is_body_palace ? "·身" : ""}</span>
            <span class="zw-gz">${esc(p.heavenly_stem)}${esc(p.earthly_branch)}</span>
          </div>
        </div>
      `);
    }
  }

  return `
    <section class="panel">
      <div class="section-title">
        <h2>紫微斗数 · 确定性星盘</h2>
        <span class="section-sub">命宫 ${esc(ziwei.summary.soul_palace_branch)} · ${esc(ziwei.summary.five_elements_class)} · 引擎 iztro@${esc(ziwei.engine.version)}</span>
      </div>
      <div class="zw-grid">${cells.join("")}</div>
    </section>
  `;
}

/**
 * Render a self-contained New-Chinese Ink-Gold HTML/SVG poster.
 */
export function renderChartPoster({
  mode = "dual",
  title = "玄清 · 命盘结构与关系场图笺",
  baziChart = null,
  ziweiChart = null,
  birthInput = null,
  noBranding = false,
}) {
  const includeBazi = mode === "bazi" || mode === "dual";
  const includeZiwei = mode === "ziwei" || mode === "dual";

  const bazi = includeBazi ? baziChart ?? castBaziChart(birthInput) : null;
  const ziwei = includeZiwei ? ziweiChart ?? castZiweiChart(birthInput) : null;

  const metaParts = [];
  if (bazi) {
    metaParts.push(`公历 ${bazi.input.date} ${bazi.input.time}`);
    if (bazi.input.city) metaParts.push(`${bazi.input.city}（东经 ${bazi.input.longitude}°）`);
    if (bazi.solar_time_check?.enabled) {
      metaParts.push(`真太阳时 ${bazi.solar_time_check.true_solar_time}`);
    }
    metaParts.push(bazi.input.gender === "male" ? "乾造（男）" : "坤造（女）");
  } else if (ziwei) {
    metaParts.push(`公历 ${ziwei.summary.solar_date} ${ziwei.summary.time}`);
    metaParts.push(ziwei.input.gender === "male" ? "男命" : "女命");
  }

  const hashLine = [
    bazi ? `bazi_sha256: ${bazi.facts_sha256.slice(0, 16)}` : null,
    ziwei ? `ziwei_sha256: ${ziwei.facts_sha256.slice(0, 16)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const solarBanner =
    bazi?.solar_time_check?.crossed_shichen_boundary || ziwei?.solar_time_check?.crossed_shichen_boundary
      ? `<div class="alert-banner">⚠ 真太阳时校正跨越时辰/日期边界，请核对出生钟表时间与出生地经度后再做文献解读。</div>`
      : "";

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(title)}</title>
<style>
  :root {
    --paper: #F7F3EA;
    --card: #FBF8F1;
    --ink: #1B1917;
    --muted: #6F675E;
    --line: #DFD6C5;
    --vermilion: #A63429;
    --gold: #B58E4C;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 28px 18px 40px;
    background: radial-gradient(circle at 20% 0%, #FDFBF6 0%, #EFE8D8 100%);
    color: var(--ink);
    font-family: "Songti SC", "Noto Serif SC", "PingFang SC", Georgia, serif;
    line-height: 1.55;
  }
  .canvas {
    max-width: 820px;
    margin: 0 auto;
    background: var(--paper);
    border: 1px solid #D5C8B1;
    border-radius: 14px;
    padding: 28px 28px 22px;
    box-shadow: 0 18px 48px rgba(38, 28, 16, 0.10);
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 1.5px solid var(--line);
    padding-bottom: 16px;
    margin-bottom: 20px;
    gap: 16px;
  }
  .kicker {
    font-size: 11px;
    letter-spacing: 0.18em;
    color: var(--gold);
    text-transform: uppercase;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  h1 { margin: 4px 0 6px; font-size: 24px; font-weight: 700; letter-spacing: 0.04em; }
  .subtitle { font-size: 13px; color: var(--muted); }
  .seal {
    border: 2px solid var(--vermilion);
    color: var(--vermilion);
    font-size: 13px;
    font-weight: 700;
    padding: 6px 10px;
    border-radius: 6px;
    letter-spacing: 0.18em;
    white-space: nowrap;
  }
  .alert-banner {
    background: #FBF0EC;
    border: 1px solid #E5B4AA;
    color: var(--vermilion);
    padding: 10px 14px;
    border-radius: 8px;
    font-size: 13px;
    margin-bottom: 18px;
  }
  .panel {
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 18px 20px;
    margin-bottom: 18px;
  }
  .section-title {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
    border-bottom: 1px dashed var(--line);
    padding-bottom: 8px;
  }
  .section-title h2 { margin: 0; font-size: 17px; }
  .section-sub { font-size: 12px; color: var(--muted); }
  .pillars-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
  }
  .pillar-card {
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px;
    text-align: center;
  }
  .pillar-day { border-color: var(--gold); box-shadow: inset 0 0 0 1px rgba(181,142,76,0.3); }
  .pillar-head {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    color: var(--muted);
    margin-bottom: 8px;
  }
  .ten-god-badge {
    background: #EFE7D6;
    color: #5E4826;
    padding: 1px 6px;
    border-radius: 4px;
    font-weight: 600;
  }
  .ganzhi-stack { margin: 6px 0 10px; }
  .glyph { font-size: 32px; font-weight: 700; line-height: 1.2; position: relative; }
  .elem-tag { font-size: 10.5px; color: var(--muted); margin-left: 4px; font-weight: 400; vertical-align: middle; }
  .hidden-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; margin: 8px 0; min-height: 22px; }
  .hidden-pill {
    font-size: 11px;
    background: #F4EFE4;
    border: 1px solid #E3DAC8;
    border-radius: 4px;
    padding: 1px 5px;
  }
  .hidden-pill small { color: var(--muted); margin-left: 2px; }
  .meta-line {
    display: flex;
    justify-content: space-between;
    font-size: 11.5px;
    color: var(--muted);
    border-top: 1px dotted #E5DCCB;
    padding-top: 4px;
    margin-top: 4px;
  }
  .meta-line strong { color: var(--ink); font-weight: 600; }
  .sub-block { margin-top: 16px; }
  .sub-block h3 { margin: 0 0 8px; font-size: 13px; color: #524A40; font-weight: 600; }
  .relation-svg { width: 100%; height: auto; display: block; background: #FAF6EC; border: 1px solid #EAE1CF; border-radius: 8px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .elem-bars { display: flex; flex-direction: column; gap: 7px; }
  .elem-bar-label { display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 2px; }
  .elem-bar-track { height: 7px; background: #EAE2D1; border-radius: 99px; overflow: hidden; }
  .elem-bar-fill { height: 100%; border-radius: 99px; }
  .tag-list { display: flex; flex-wrap: wrap; gap: 6px; }
  .tag {
    font-size: 11.5px;
    background: #F3ECE0;
    border: 1px solid #DFD3BC;
    border-radius: 6px;
    padding: 3px 8px;
  }
  .dayun-grid { display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
  .dayun-chip {
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 6px 4px;
    text-align: center;
  }
  .dayun-age { font-size: 10px; color: var(--muted); }
  .dayun-gz { font-size: 16px; font-weight: 700; margin: 2px 0; }
  .dayun-tg { font-size: 10.5px; color: #7C5C2B; }
  .zw-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    grid-template-rows: repeat(4, minmax(110px, auto));
    gap: 6px;
  }
  .zw-cell {
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .zw-life { border: 1.5px solid var(--vermilion); background: #FDF6F2; }
  .zw-center {
    grid-column: 2 / span 2;
    grid-row: 2 / span 2;
    background: linear-gradient(145deg, #FAF5E8 0%, #F2E9D5 100%);
    border: 1px solid #D9C9AA;
    border-radius: 10px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 6px;
  }
  .seal-mark {
    border: 1.5px solid var(--vermilion);
    color: var(--vermilion);
    padding: 2px 8px;
    font-size: 11px;
    letter-spacing: 0.2em;
    border-radius: 4px;
  }
  .zw-center-title { font-size: 17px; font-weight: 700; }
  .zw-center-meta { font-size: 11.5px; color: var(--muted); }
  .warn-pill { background: #FBEAE6; color: var(--vermilion); padding: 3px 8px; border-radius: 6px; font-size: 11px; margin-top: 4px; }
  .zw-stars { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 4px; }
  .zw-major { font-size: 13px; font-weight: 700; color: var(--vermilion); }
  .zw-major sup { font-size: 9.5px; color: var(--muted); margin-left: 1px; }
  .zw-empty { font-size: 11.5px; color: #9C9386; }
  .zw-minors { display: flex; flex-wrap: wrap; gap: 3px; font-size: 10.5px; color: #4A443D; }
  .sihua, .sihua-sm {
    font-style: normal;
    background: var(--vermilion);
    color: #fff;
    border-radius: 3px;
    padding: 0 3px;
    font-size: 9.5px;
    margin-left: 2px;
  }
  .zw-foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px dotted #E2D8C4;
    padding-top: 4px;
    margin-top: 6px;
    font-size: 11px;
  }
  .zw-palace-name { font-weight: 700; color: var(--ink); }
  .zw-gz { color: var(--muted); }
  .footer {
    border-top: 1px solid var(--line);
    padding-top: 12px;
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 11px;
    color: var(--muted);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }
  .footer a { color: var(--gold); text-decoration: none; font-weight: 600; }
  .muted { font-size: 12px; color: var(--muted); }
  @media (max-width: 680px) {
    .pillars-grid { grid-template-columns: repeat(2, 1fr); }
    .two-col { grid-template-columns: 1fr; }
    .dayun-grid { grid-template-columns: repeat(4, 1fr); }
  }
</style>
</head>
<body>
  <main class="canvas">
    <header class="header">
      <div>
        <div class="kicker">XUANQING DETERMINISTIC CHART · PROVENANCE VERIFIED</div>
        <h1>${esc(title)}</h1>
        <div class="subtitle">${esc(metaParts.join(" · "))}</div>
      </div>
      <div class="seal">玄清验真</div>
    </header>
    ${solarBanner}
    ${bazi ? renderBaziSection(bazi) : ""}
    ${ziwei ? renderZiweiSection(ziwei) : ""}
    <footer class="footer">
      <span>确定性排盘事实 · ${esc(hashLine)} · 仅供传统文化研究，非科学预测或医疗/投资建议</span>
      ${
        noBranding
          ? ""
          : `<span>Powered by <a href="https://github.com/bobobo2026/xuanqing-mcp">xuanqing-mcp</a> · 在线体验 <a href="https://spacebit.qzz.io/dao/guide">道可道</a></span>`
      }
    </footer>
  </main>
</body>
</html>`;

  return {
    schema_version: "xuanqing.poster.v1",
    mode,
    facts_sha256: bazi?.facts_sha256 ?? ziwei?.facts_sha256 ?? null,
    byte_length: Buffer.byteLength(html, "utf8"),
    html,
  };
}
