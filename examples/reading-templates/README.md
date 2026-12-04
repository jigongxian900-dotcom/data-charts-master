# 五份换题可重建的见数样例

从技能根目录运行 `node scripts/build_reading_templates.cjs examples/reading-templates/样例.json 成品.html`。图解制作端使用 Playwright Chromium。浏览器路径可用 `JEE_BROWSER_PATH` 指定。

| 样例输入 | 成品 | 资料 |
|---|---|---|
| [apple-growth.json](apple-growth.json) | 两期总量、带方向的增量与最大贡献项原值 | [Apple 2026 财年结果](https://images.apple.com/newsroom/pdfs/fy2026q4/FY26_Q4_Consolidated_Financial_Statements.pdf) |
| [retail-shift.json](retail-shift.json) | 美国零售、电商两条同基期走势，可切换实际金额 | [美国人口普查局 2025 年第四季度发布版](https://www2.census.gov/retail/releases/historical/ecomm/25q4.pdf) |
| [time-use.json](time-use.json) | 用整体色带和逐项读数呈现每日时间分配 | [美国劳工统计局 2025 年时间使用调查](https://www.bls.gov/news.release/atus.htm) |
| [nyc311.json](nyc311.json) | 市政服务请求的责任泳道 | [NYC311 官方说明](https://portal.311.nyc.gov/article/?kanumber=KA-02498) |
| [dyfi.json](dyfi.json) | 地震体感问卷进入社区烈度地图的消息时序 | [USGS 体感地图说明](https://earthquake.usgs.gov/data/dyfi/background.php) |

换题时按[输入条件和检验方法](../../references/reading-templates.md)提供本题的真实证据，复算文案后重建。
