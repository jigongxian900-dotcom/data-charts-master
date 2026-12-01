---
name: jee-charts
description: 按业务或研究问题设计数据图表、KPI、看板、流程与架构图、交互 HTML 报告、16:9 演示和社媒信息图。用于把数据关系做成清楚、好读的成品。
metadata:
  version: "5.66.30"
---

# Jee Charts

1. **先定交付。** 现场汇报默认 16:9（1600 × 900，约 5–8 分钟），自读稿按需要用一页简报或连续报告，社媒默认 3:4。看板聚焦读者需要筛选和采取的动作。按[制作路线](#制作路线)打开对应入口。
2. **先核数据。** 写下读者要回答的问题以及对象、期间、单位、基准、分母。把缺测、实际为零、目标和预测各自标明。缺报会改变判断时，算清变化到哪一点会改变决定。分项归因先对账，路径和漏斗先确认同批及真实去向。[业务选图](references/business-question-selection.md)
3. **让图先说出关系。** 指定一个标记代表什么、哪个属性编码数值、比较用哪把尺。先用真数画可读的主图。两种表达都适合时，用同一份数据做两个读法不同的候选，遮标题检查哪一个更容易读出比较。再按图的轮廓、占幅和直接标注排标题、主数与导语。[图型目录](references/chart-catalog.md) · [复杂组合](references/composition-reasoning.md)
4. **整套有统一的视觉语言。** 内容决定图形与构图。全套沿用字级、数字与单位的关系、颜色的职责和相同对象的笔触。先看封面和最密的证据页，再检查通栏、分栏、主辅图和收尾的阅读节奏。图表使用贴图读数、短刻度与必要基准线，关闭绘图区背景网格。[风格与构图](references/briefing-style-library.md) · [配色](references/color-system.md)
5. **跟着证据走。** 先让人认清对象与标尺，再让读数随图形落定。双图先解释、后补证时依次出现。同尺直接对比时同步。翻到重点页自动播一次，最后保持完整画面，由观众翻页。需要按记录查证时，用稳定 ID 同步所选图形、标签和明细。[动效](references/interaction-motion-design.md) · [原始点追踪](references/structure-density.md)
6. **实看再交。** 正常速度打开成品，从首屏看完。检查标题是否能由主图验证，主数字、单位和必要口径是否读得出。试关键操作、反向操作、无结果、离线和减少动态。交付只留观点、证据、必要来源和行动。保留输入与复算资料，换题验证可复用做法。[验收](references/production-gate.md)

## 制作路线

| 成品或问题 | 从哪里做 |
|---|---|
| 单图、图组和独立 SVG | [查图谱](docs/index.html)后按[基础图生成](references/html-delivery.md)、[同题不同图形](references/chart-shapes.md)或[自定义图](references/custom-renderers.md)制作 |
| KPI 首屏与经营看板 | [KPI 与组合](references/dashboard-chart-patterns.md) · [可重建案例](examples/dashboard-atlas/README.md) |
| 16:9 现场汇报 | [主辅图、两期封面、跨页和选稿](references/briefing-production.md) · [演示与输入](examples/briefing/README.md) |
| 一页简报、连续报告 | [整页版式](references/report-layouts.md) · [同源组合构建](references/composed-outputs.md) |
| 流程、架构与动效图解 | [图形和动效图谱](references/diagram-atlas.md) · [流程制作](references/workflow-diagrams.md) |
| 密集点、层级、时序矩阵 | [分布与记录](references/structure-density.md) · [可操作实物](examples/structure-density/index.html) |
| 科研与高密度数据 | 先核样本、统计量、单位和区间，再按[图型目录](references/chart-catalog.md)与[渲染器选法](references/chart-engines.md)制作 |

原生 PowerPoint 需要能输出 PPTX 的生产工具。按需要保持形状或数据可编辑，在 PowerPoint 修改副本、保存并重开验证。[格式验收](references/capability-evidence.md)

已有 jee-charts-master 或 data-charts-master 安装时，按[安装迁移](docs/usage.md#从旧技能名迁移)切到 `jee-charts`。
