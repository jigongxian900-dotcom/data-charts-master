---
name: jee-charts
description: 当用户要把表格、论文、PDF、截图或网页中的数据做成图表、流程图、连续 HTML 报告、16:9 HTML 演示、看板或信息图时使用。支持用图表解释技术评测、经营变化及其他数据问题。不用于纯取数、纯文字分析或已有 PPTX 的常规编辑。
metadata:
  version: "5.83.3"
  keywords:
    - jee-charts
    - 见数
    - data charts master
---

# jee-charts

## 先定成品

| 用户要完成什么 | 交付 |
| --- | --- |
| 给了材料，只说「帮我看看」或要求完整分析报告 | 交[连续自读 HTML](references/professional-reports.md)。开头给最重要的发现，按材料和证据展开完整章节，目录可跳转。 |
| 要做年度复盘、经营年报或全年分析 | 走[年度复盘](references/annual-review.md)。先交代两期规模和走势，再拆同环比、结构与例外。 |
| 要做周报或月报 | 按[周期报告](references/report-layouts.md#经营周报与月报)起稿。先按指标关系排并列卡或主指标卡，再展开本期的变化、差距及复核事项。 |
| 要读模型技术报告、评估模型能力或算推理成本 | 走[模型技术报告](references/model-technical-report.md)。写清技术问题、实验条件、结果、复测口径和来源。 |
| 要做商业经营报告、公司复盘或行业比较 | 走[商业报告](references/professional-reports.md#商业报告)。先讲结果，再从原值追到分部、成因、影响与后续观察。 |
| 要上台讲或做 HTML 演示 | 走[完整 16:9 HTML 演示](references/professional-reports.md#完整-html-演示)。按讲述需要分配页，讲者翻页，口径和明细在附页。 |
| 明确要一页纸或简报 | 按[一页简报](references/report-layouts.md)在一页内交代判断和证据。 |
| 要按时间或对象反复查看 | 走[看板入口](references/dashboard-mode.md)。就绪数据用离线联动看板。持续刷新、权限和业务操作走工作台。 |
| 指定单图、流程图、简报、社媒或 PPTX | 按指定形式走[制作入口](references/production-routes.md)。给 PPT 插图时交可用图件。 |

## 从材料到成品

1. **定证据。** 核对来源、期间、单位、范围和分母。缺报和真零分开。缺口会改变判断、手头又补不齐时，只问一个关键问题。报告和演示按[数据叙事工作流](references/data-story-and-insights.md#数据叙事工作流)定主线，每组关键图配一句能复核的解释。按[图文分工](references/data-story-and-insights.md#标题正文和图注)安排原值、解释和口径。[整理材料](references/start-from-materials.md)
2. **定表达。** 按读者此刻要判断结果、理解过程或核对原值，先选[读法](references/design-language.md#三种读法共用一条视觉主线)，再用[图、表和组合](references/chart-choice.md#先选图还是先选表)决定主证据。[先辨横轴](references/chart-choice.md#先辨横轴再选柱线)是类别、时间还是实测量。两期同口径时看[同表候选](references/chart-choice.md#同一张两期表怎么选图)，其余从[九类索引](catalog.html#inventory)或[业务问题目录](catalog.html#business-tasks)找实物。核对字段和尺度，需要新图式时按数据关系组合。候选都成立时，同源同幅实看，选最清楚、最适合交付尺寸的一种。
3. **定版。** 按[整篇读法](references/professional-reports.md#先定整篇的读法)定开场、证明顺序、结尾和附表，再按每章的任务选图、对照、旁注或表。按[审美约束](references/art-direction.md#起稿的审美约束)、[风格实物](catalog.html#style-shelf)与[配色表](references/color-system.md#首稿默认候选)定构图、字级和颜色角色，走[制作入口](references/production-routes.md)。长报告和演示各试[两套读法](references/first-draft.md)或[讲法](references/briefing-production.md#整套演示选稿)。主图和读数在原幅同时可见，直接比较时共尺。
4. **定动作。** 按[证据表](references/motion-catalog.md#按证据编排动画)写首帧、关键变化和落点。参照先到，图形到位时显示对应读数；解释两组证据时先定谁先读。按真实记录接续形变，换口径说明新尺子。入页自动一次，关键读数可停留，最后留整图。连续操作停在最新选择，支持减少动态。
5. **实看再交。** 从[首稿实渲](references/first-draft.md)或[演示实渲](references/briefing-production.md#整套演示选稿)选稿。先遮住标题和分析，从主图指出对象、比较基准和差距，再通读整套并复算。按[视觉验收清单](references/art-direction.md#视觉验收清单)查主次、字级和留白。**禁用难读小字和绘图区网格线。** 走[成品验收](references/production-gate.md)，原速试入场、期间切换、跳页、返回和原值。交付可直接打开的文件、一句发现和必要来源。

## 专项制作

库存、门店转档、工单、活跃净增、情景测算与等时圈走[经营图表制作入口](references/specialty-figures.md#原始经营记录怎样长成图和版面)。从同一组计算结果提取题目、主图和读数，给日期、矩阵或地图留足画幅。分布、层级和关系也从[经营专项图](references/specialty-figures.md)找样例。区域比率、点位总量和地理流向按[地图制作](references/geospatial-maps.md#联动地图)核对边界、尺度和地理口径。流程和关系按[图解索引](references/diagram-atlas.md)选图。

## 缺少合适做法时

选图、构图或动效卡住时，在技能目录运行 `node scripts/inspiration.cjs find "<具体制作问题>"`。按返回的数据条件挑一条做法，从见数的制作入口起稿。需要读原作时按 [灵感库](references/inspiration-use.md)取公开源码，做完用自己的数据回查。

## 跑一次

在技能目录运行 `node scripts/build_editorial_report.cjs examples/professional-reports/microsoft-report.json out/report.html`。打开首章并读到对账附表。其他体例从[成品入口](references/professional-reports.md#运行和核对)起稿。
