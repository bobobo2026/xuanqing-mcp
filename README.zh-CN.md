<div align="center">

# 玄清 MCP（`xuanqing-mcp`）

### 首个「排盘零幻觉 × 断语可溯源」的八字与紫微斗数双引擎 MCP Server & Agent Skill

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md)

[![CI](https://github.com/bobobo2026/xuanqing-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/bobobo2026/xuanqing-mcp/actions/workflows/ci.yml)
[![npm 版本](https://img.shields.io/npm/v/xuanqing-mcp.svg?color=9E2F26)](https://www.npmjs.com/package/xuanqing-mcp)
[![代码许可: MIT](https://img.shields.io/badge/Code-MIT-2D6A4F.svg)](LICENSE)
[![古籍数据许可: CC BY-SA 4.0](https://img.shields.io/badge/Classical%20Excerpts-CC%20BY--SA%204.0-B08946.svg)](LICENSE-DATA.md)
[![Node >= 22](https://img.shields.io/badge/Node-%3E%3D22-1B1917.svg)](package.json)

[**在线免安装 Playground ↗**](https://bobobo2026.github.io/xuanqing-mcp/) · [**npm 包主页 ↗**](https://www.npmjs.com/package/xuanqing-mcp) · [**完整版 Web 体验（道可道）↗**](https://daokedaoai.com/) · [**iOS 离线版：道友录 ↗**](https://apps.apple.com/app/id6844408932) · [**iOS 经典版：道可道 ↗**](https://apps.apple.com/app/id6791975516) · [**古籍语料与幻觉评测集 ↗**](https://github.com/bobobo2026/xuanqing-tianji-knowledge) · [**通用书籍蒸馏框架 ↗**](https://github.com/bobobo2026/evidence-distill)

</div>

---

市面上大多数八字 / 紫微 MCP 与 Agent Skill 已经解决了**「排盘算错」**，但排完盘之后依然放任大模型**伪造古籍引文**、**把「子卯相刑」瞎说成「子卯相害」**、**把不同流派的相反观点强行和稀泥**。

**`xuanqing-mcp`** 为 AI 命理研究补齐第二道防线：

1. **双引擎确定性排盘 + 真太阳时跨时辰边界预警**：整合 `@openfate/bazi-engine`、`@openfate/true-solar-time` 与 `iztro@2.6.0`，自动检测乌鲁木齐/北京/全球经度校正是否跨越时辰或日期，并为每条排盘事实生成稳定 `fact_id` 与 `facts_sha256`。
2. **古籍断语验真器（`verify_classical_claim`）**：内置 **8 卷中文维基文库 CC BY-SA 4.0 公版古籍（278 条短引文，覆盖《渊海子平》《三命通会》《滴天髓阐微》《紫微斗数全书》）+ 13 张脱敏确定性查表**：
   - 自动拦截基础关系错误（输入 `"子卯害"` → 立即提示实际为 **相刑**）；
   - 自动并列呈现跨典籍冲突（输入 `"墓库开库"` → 并列返回《三命通会》与《滴天髓阐微》不同口径）；
   - 公开快照查不到时明确返回 `unverified_in_public_corpus`，严禁 AI 补编古籍。
3. **四层反幻觉回答审计器（`audit_reading_response`）**：把 AI 解读强制拆分为 `[排盘事实]` / `[古籍出处]` / `[条件推演]` / `[未确认]` 四层，拦截伪造引用 ID、阻断把古籍个案泛化成通则、降级绝对化医疗/暴富/婚育断语。
4. **新中式水墨金笺关系场海报（`render_chart_poster`）**：零外链生成可离线保存的单文件 HTML/SVG 图笺，含**四柱地支关系场动态弧线图**与**传统十二宫紫微星盘**（支持 `--no-branding` 关闭页脚署名）。

<p align="center">
  <img src="docs/assets/playground-preview.png" alt="玄清在线交互 Playground 与断语验真器" width="88%" />
</p>

<details>
<summary><b>点击展开：新中式水墨金笺双盘 + 四柱地支关系场海报实拍效果</b></summary>
<p align="center">
  <img src="docs/assets/ink-poster-preview.png" alt="玄清新中式水墨金笺双盘海报" width="82%" />
</p>
</details>

---

## 30 秒快速上手

### 1. 接入 MCP（Claude Desktop / Cursor / Windsurf / Cline）

```json
{
  "mcpServers": {
    "xuanqing": {
      "command": "npx",
      "args": ["-y", "xuanqing-mcp"]
    }
  }
}
```

### 2. 安装 Agent Skill（Claude Code / OpenClaw / TypingMind / Codex）

```bash
npx skills add https://github.com/bobobo2026/xuanqing-mcp --skill xuanqing-fate
```

或直接将 [`skills/xuanqing-fate/SKILL.md`](skills/xuanqing-fate/SKILL.md) 复制到你的 Agent `skills/` 目录。

### 3. 命令行直接体验（无需配置）

```bash
# 体验基础关系表拦截（子卯为相刑而非相害）
npx -y xuanqing-mcp verify "子卯害"

# 体验跨典籍冲突并列（《三命通会》vs《滴天髓阐微》墓库口径）
npx -y xuanqing-mcp verify "墓库开库"

# 体验乌鲁木齐真太阳时跨时辰预警（民用未时 → 真太阳时午时）
npx -y xuanqing-mcp bazi --date 1990-05-15 --time 14:30 --gender male --city 乌鲁木齐

# 一键生成新中式水墨双盘 + 关系场 HTML/SVG 海报
npx -y xuanqing-mcp poster --date 1995-08-22 --time 09:15 --gender female --city 北京 --mode dual --out poster.html
```

---

## 玄清开源生态与完整产品体验

| 项目 | 定位 | 适用人群 |
|---|---|---|
| **[`xuanqing-mcp`](https://github.com/bobobo2026/xuanqing-mcp)**（本仓） | 八字+紫微双引擎 MCP、Agent Skill、断语核验与水墨关系场海报 | Claude Code / Cursor / OpenClaw 用户与 AI 开发者 |
| **[`xuanqing-tianji-knowledge`](https://github.com/bobobo2026/xuanqing-tianji-knowledge)** | 双体系 CC BY-SA 4.0 证据语料库 + **`Fate-Hallucination-Bench` 60 题大模型幻觉评测集** | 传统文化研究者、RAG 工程师、大模型评测人员 |
| **[`evidence-distill`](https://github.com/bobobo2026/evidence-distill)** | 通用可审计书籍与长语料蒸馏框架（防注入、多流派隔离、释放门禁、概念增量重建） | 法律/医疗/研报/古籍等高可靠性知识工程团队 |
| **[道可道在线 Web](https://daokedaoai.com/)** | 免配置移动端/桌面端完整体验：159 页可溯源参考库、长期命盘档案管理、专题深度问答 | 不想折腾命令行的普通用户与长期自研爱好者 |

---

## 版权与使用边界

- **代码**：MIT 协议（见 [`LICENSE`](LICENSE)）。
- **古籍短引文（`data/*.jsonl`）**：全部来自中文维基文库（**CC BY-SA 4.0**，见 [`LICENSE-DATA.md`](LICENSE-DATA.md)），每条均严格限制在 180 Unicode 码点以内并保留维基文库固定修订链接与 SHA-256；**不包含任何未授权课程转写、个人命盘档案或运行日志**。
- **边界声明**：本工具仅用于传统文化资料检索、历法计算与大模型幻觉审计，不构成现代科学预测、医疗、法律、投资或人生决策建议。
