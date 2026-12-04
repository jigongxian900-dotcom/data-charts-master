---
name: jee-charts
description: 当用户要把表格、PDF、截图或网页中的经营数据做成图表、流程图、HTML 报告、16:9 演示、看板或社媒信息图时使用。支持改进现有数据可视化。不用于纯取数、纯文字分析或已有 PPTX 的常规编辑。
metadata:
  version: "5.81.1"
  keywords:
    - Jee Charts
    - 见数
    - data charts master
---

# Jee Charts

## 先定成品

| 用户要完成什么 | 交付 |
| --- | --- |
| 给了材料，只说「帮我看看」 | 完整的自读 HTML 报告。开头给最重要的发现，接着展示证据。 |
| 要做年度复盘、经营年报或全年分析 | 走[年度复盘](references/annual-review.md)。先交代两期规模和走势，再拆同环比、结构与例外。 |
| 要做周报或月报 | 按[周期报告](references/report-layouts.md#经营周报与月报)起稿。先按指标关系排并列卡或主指标卡，再展开本期的变化、差距及复核事项。 |
| 要上台讲 | 完整 16:9 演示。每页讲一件事，讲者翻页。 |
| 要反复跟踪状态 | 看板。当前范围的读数、图和判断随筛选一起变。 |
| 指定单图、流程图、简报、社媒或 PPTX | 按指定形式走[制作入口](references/production-routes.md)。给 PPT 插图时交可用图件。 |

## 从材料到成品

1. **定证据。** 核对来源、期间、单位、范围和分母。缺报和真零分开。缺口会改变判断、手头又补不齐时，只问一个关键问题。报告和演示按[数据叙事工作流](references/data-story-and-insights.md#数据叙事工作流)定主线，每组关键图配一句能复核的解释。按[图文分工](references/data-story-and-insights.md#标题正文和图注)安排原值、解释和口径。[整理材料](references/start-from-materials.md)
2. **定表达。** 按读者此刻要判断结果、理解过程或核对原值，先选[读法](references/design-language.md#三种读法共用一条视觉主线)，再用[图、表和组合](references/chart-choice.md#先选图还是先选表)决定主证据。两期同口径时先看[同表候选](references/chart-choice.md#同一张两期表怎么选图)。其余题目从[AntV 九类索引](catalog.html#inventory)或[业务问题目录](catalog.html#business-tasks)找可运行实物。打开能承载这个比较的图，按[AntV 选图做法](references/chart-choice.md#按-antv-的思路找商业图)核对字段和尺度。需要新图式时按数据关系组合。候选都成立时，同源同幅实看，选最清楚、最适合交付尺寸的一种。
3. **定版。** 按[审美约束](references/art-direction.md#起稿的审美约束)定首眼证据和本页图文位置，用[风格实物](catalog.html#style-shelf)和[配色表](references/color-system.md#首稿默认候选)定构图、字级和颜色角色，再走[制作入口](references/production-routes.md)。新做自读报告试[两套完整读法](references/first-draft.md)，演示试[两套完整讲法](references/briefing-production.md#整套演示选稿)。主图与读数在原幅能同时看到，跨页直接比较时共尺。[图表引擎](references/chart-engines.md)
4. **定动作。** 按[证据表](references/motion-catalog.md#按证据编排动画)写首帧、关键变化和落点。参照先到，图形到位时显示对应读数；解释两组证据时先定谁先读。按真实记录接续形变，换口径说明新尺子。入页自动一次，关键读数可停留，最后留整图。连续操作停在最新选择，支持减少动态。
5. **实看再交。** 从[首稿实渲](references/first-draft.md)或[演示实渲](references/briefing-production.md#整套演示选稿)选稿。先遮住标题和分析，从主图指出对象、比较基准和差距，再通读整套并复算。按[视觉验收清单](references/art-direction.md#视觉验收清单)查主次、字级和留白。**禁用难读小字和绘图区网格线。** 走[成品验收](references/production-gate.md)，原速试入场、期间切换、跳页、返回和原值。交付可直接打开的文件、一句发现和必要来源。

## 专项制作

库存、门店转档、工单、活跃净增、情景测算与等时圈走[经营图表制作入口](references/specialty-figures.md#原始经营记录怎样长成图和版面)。从同一组计算结果提取题目、主图和读数，给日期、矩阵或地图留足画幅。分布、层级和关系也从[经营专项图](references/specialty-figures.md)找样例。区域比率、点位总量和地理流向按[地图制作](references/geospatial-maps.md#联动地图)核对边界、尺度和地理口径。流程和关系按[图解索引](references/diagram-atlas.md)选图。

## 缺少合适做法时

选图、构图或动效卡住时，在技能目录运行 `node scripts/inspiration.cjs find "<具体制作问题>"`。按返回的数据条件挑一条做法，从见数的制作入口起稿。需要读原作时按 [灵感库](references/inspiration-use.md)取公开源码，做完用自己的数据回查。

## 跑一次

在技能目录运行 `node scripts/comparison-editions.cjs examples/question-figure/two-readings.json out`。打开 `out/report.html` 或 `out/deck.html`，看同一份材料怎样按用途改变排法。
