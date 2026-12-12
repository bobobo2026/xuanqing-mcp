<div align="center">

# 玄清 MCP（`xuanqing-mcp`）

### 首個「排盤零幻覺 × 斷語可溯源」的八字與紫微斗數雙引擎 MCP Server & Agent Skill

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md)

[![CI](https://github.com/bobobo2026/xuanqing-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/bobobo2026/xuanqing-mcp/actions/workflows/ci.yml)
[![npm 版本](https://img.shields.io/npm/v/xuanqing-mcp.svg?color=9E2F26)](https://www.npmjs.com/package/xuanqing-mcp)
[![程式碼授權: MIT](https://img.shields.io/badge/Code-MIT-2D6A4F.svg)](LICENSE)
[![古籍資料授權: CC BY-SA 4.0](https://img.shields.io/badge/Classical%20Excerpts-CC%20BY--SA%204.0-B08946.svg)](LICENSE-DATA.md)

[**線上免安裝 Playground ↗**](https://bobobo2026.github.io/xuanqing-mcp/) · [**npm 套件主頁 ↗**](https://www.npmjs.com/package/xuanqing-mcp) · [**完整版 Web 體驗（道可道）↗**](https://daokedaoai.com/) · [**iOS 離線版：道友錄 ↗**](https://apps.apple.com/app/id6844408932) · [**iOS 經典版：道可道 ↗**](https://apps.apple.com/app/id6791975516) · [**古籍語料與幻覺評測集 ↗**](https://github.com/bobobo2026/xuanqing-tianji-knowledge) · [**通用書籍蒸餾框架 ↗**](https://github.com/bobobo2026/evidence-distill)

</div>

---

市面上多數八字 / 紫微 AI Skill 僅解決了「排盤算錯」，排完盤後仍放任大語言模型**編造古籍原文**、**混淆地支刑害**、並將不同流派的相反見解混為一談。

**`xuanqing-mcp`** 提供雙重防線：

1. **雙引擎確定性排盤＋真太陽時跨時辰預警**：結合 `@openfate/bazi-engine`、`@openfate/true-solar-time` 與 `iztro@2.6.0`（內建台北、台中、高雄、香港、澳門、北京及全球主要城市經度表），當真太陽時校正跨越時辰或日期邊界時明確預警，並輸出穩定 `fact_id` 與 `SHA-256`。
2. **古籍斷語驗真器**：內建 **8 卷中文維基文庫 CC BY-SA 4.0 公版古籍（278 條短引文，涵蓋《淵海子平》《三命通會》《滴天髓闡微》《紫微斗數全書》）＋ 13 張確定性查表**；自動攔截「子卯害」等基礎關係錯誤、並列呈現《三命通會》與《滴天髓》等跨典籍分歧、查無出處則拒絕編造。
3. **四層防幻覺審計器**：將 AI 解盤嚴格分為「排盤事實 / 古籍出處 / 條件推演 / 未確認」四層。
4. **新中式水墨金箋雙盤海報**：零外鏈生成單檔 HTML/SVG 四柱關係場弧線圖與傳統紫微十二宮星盤。

## 30 秒快速接入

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

```bash
# 安裝 Agent Skill（Claude Code / OpenClaw / Cursor）
npx skills add https://github.com/bobobo2026/xuanqing-mcp --skill xuanqing-fate

# 體驗台北立春邊界與紫微雙盤海報
npx -y xuanqing-mcp poster --date 2000-02-04 --time 21:30 --gender male --city 台北 --mode dual --out poster.html
```

完整文件與工具參數請參閱 [English README](README.md) 或 [简体中文 README](README.zh-CN.md)。資料來源與 CC BY-SA 4.0 授權請見 [`LICENSE-DATA.md`](LICENSE-DATA.md)。
