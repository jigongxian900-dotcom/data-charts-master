# 同题样品制作入口

样品以一套输入制作整页报告、19 页演示和独立图形。按原 [图表目录](../../catalog.html#library) 选择数据关系，再使用这里的输入计划。

| 想制作什么 | 示例计划 | 示例编号 |
| --- | --- | --- |
| 一页简报、连续专题、经营月报或图文手记 | [整页报告](report-plans.json) | 01–12、FNC、LENNY |
| 时间轴、同构年度页、运营月报、产品年鉴或密集调研 | [五份排版更新后的报告](visual-report-plans.json) | 02、03、04、06、07 |
| 等距年份轴、逐条时钟 | [发行纪录输入](milestone-rail.json) · [发布时点输入](event-clock.json) | [年份轴实物](milestone-rail.html) · [逐条时钟实物](event-clock.html) |
| 选榜周，同时比较两季观看量和相对首个完整榜周的衰减 | [同周期双图输入](linked-period.json) | [影视数据故事](linked-period.html) |
| 从数据封面到结尾的 19 页演示 | [固定舞台演示](deck-plans.json) | MONO、LENNY19、PALM、PORCELAIN、WIRE |
| 端点对照、带宽路径、定比分箱或逐条记录 | [独立图形](figure-plans.json) | F12、G22、F14、L5 |

从技能根目录运行。下例分别生成一页报告、固定舞台演示和路径图。

```powershell
node scripts/build_editorial_report.cjs examples/editorial-series/visual-report-plans.json report.html --id 06
node scripts/build_editorial_deck.cjs examples/editorial-series/deck-plans.json deck.html --id MONO
node scripts/build_editorial_report.cjs examples/editorial-series/figure-plans.json chart.html --id G22
```

HTML 内含样品数据，断网可打开。用同一输入计划重建后，正文和图形可单独调整字号。换题时先复算主要数字和范围，再换标题、图形与动效。按 [由图定版](../../references/editorial-composition.md) 核对图形、单位和最终尺寸。

报告输入的 `order` 决定章节与图的阅读位置。用 `["@aside",标题,正文]` 在七列图旁放五列说明。窄屏时图与说明按顺序落到上下两行。

PORCELAIN、PALM 和 WIRE 的第 8 页用同线 KPI 概览。收入、注册、流量和目标有各自的图形。按[现场汇报成稿](../../references/briefing-production.md)复用零基线柱、带端点的趋势、四部分占比环和目标进度弧。

计划保留参考地址。它们是同题选型与构图的样品，也包括需要继续提高的例子。采用前实看所需尺寸。

## 产品档案

[产品档案计划](product-archive.json)用出版式专题组织 19 页。第 8 页总览与第 16、17 页用同一份指标定义。第 16 页展开目标弧，第 17 页展开套餐柱与注册走势。第 13 页用 51% 作主数字，第 18 页将独立的事故样例切到暗场。

```powershell
node scripts/build_editorial_deck.cjs examples/editorial-series/product-archive.json product-archive.html
```
