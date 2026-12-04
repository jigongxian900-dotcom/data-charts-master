# 按阅读任务选制作方式

先核对数据粒度、比较集、期间、单位、分母和缺失，再决定读者要快速判断、顺序审读还是自行追踪关系。阅读节奏和文件格式可独立选择。散点可用于快查越界、深读分布，也可支持探索对象。同一报告可以混合阅读节奏，跨视图保持关键对象的视觉语义。

| 读者需要 | 起稿重点 | 制作入口 |
|---|---|---|
| 速览变化 | 首屏同看重点、基准和差值。精确数字靠近对象。 | [KPI 首屏实物](../examples/kpi-operations/index.html)、[指标卡制作](../scripts/kpi-builder/README.md)。 |
| 深读证据 | 让读者依次看到记录、分组、范围、例外和来源。优先将真实记录或真实单位画入图，注释贴近对应证据。 | [纽约出港图鉴](../examples/flight-atlas/index.html)、[组合推理](composition-reasoning.md)。 |
| 精修单图 | 柱、线、点、环等先落实图表自己的刻度、标签、基准和空间分配。让主图在没有色块和大号标题的情况下也能独立读。 | [图形表现样例](../examples/chart-shapes/index.html)、[基础图制作](html-delivery.md)。 |
| 探索关系 | 默认全景。可聚焦、固定和恢复。只有边际总量时用矩阵、分面或表。真实关系才连边。 | [配送路线实物](../examples/linked-route-motion/reviewed.html)、[自定义图](custom-renderers.md)。 |
| 整页报告 | 主结论、直接证据、细看或行动。每图先回答一个主要问题。 | [报告样例](../report-catalog.md)、[合成报告](composed-outputs.md)。 |
| 现场演示 | 每页突出一个比较。必要单位、基准和来源可见。 | [19 页 HTML 演示](../examples/presentation-editorial/index.html)、[演示入口](../presentation-catalog.md)、[PPTX 按承诺层验证](capability-evidence.md)。 |

## KPI和核查表

KPI 卡先明确读者要读规模、目标差、同比环比还是走势，再加入对应辅图。缺时间序列时只显现值及可用基准；变化率缺可比口径时交代原因。多张卡用于同一判断时对齐数据显示位置。参考 [20 ways to design your KPIs](https://public.tableau.com/app/profile/gbolahan.adebayo/viz/20waystodesignyourKPIs/Dashboard1)。

任务要求读准每行时让表成为主视觉。表头写单位，数字按量级或小数位对齐。一格通常用精确数值加一种支持判断的编码，例如同基准的差额色或等期间的微趋势。缺失、零和不适用保留独立文本，打印时保留必要键值、单位和基准。参考 [Adrian Zinovei 的九种表格](https://public.tableau.com/app/profile/adrian.zinovei/viz/TablesTypes/TABLES)。

需要快速找到待办对象时，以稳定键把记录层和阅读层关联。阅读层按对象、状态和等待期组织，表头与正文用轻分隔；核查视图或导出保留原字段及精度。相对时间须说明截止时刻，缺少字段时展示未知。参考 [Tables Rules and Tips](https://public.tableau.com/app/profile/nastengraph/viz/TablesRulesandTips/Basic) 和 [Oops to Better — Tables](https://public.tableau.com/app/profile/ludovic.tavernier/viz/OopstoBetter-Tables/table)。

## 刻度、配色和动效

- 重复标记如果承担计量，要写明一格是一单还是五单。余数用可辨比例标记或连续尺度，不能凑成整数格。缺报、无资格和零分开。流动标记须对应已知对象。只用于区分类别的纹理不计数。
- 先用灰阶检查比较、基准、顺序和分组。位置、长度、文本、线型或标记形状须保住主要读法。灰阶难分时用直接标签、分面或有区分度的分类色。看[配色候选](color-system.md)区分顺序、类别、发散和单重点。
- 品牌色优先承担焦点。基准、分类、正负、缺失继续保持各自的编码。基础 HTML、报告和演示可用 `--brand-accent` 指定精确色，在石墨底上验证页面、图面和打印底。选了其他底色或绘制自定义图后，仍需检查实际相邻颜色。
- 快读时让读者主动播放一次关键变化。深读可以按章推进。探索时用稳定 ID 保持对象身份。筛选改写分母时，更新读数和基准后再呈现，禁止把两个范围画成连续观测。必须一起比较的时点留在同一画面。
- 两期端点必须同时可读且任务需要数据过渡时，把两期实数留在原位，另用同轴标记跟踪同一对象的长度或位置变化。比如并列库存缺口与分项时，用紧邻真实图条的描边轨迹收缩，明确它是播放示意。只给两个读数依次高亮可用于引导阅读，不能作为数据几何过渡的证据。
- 同屏并列绝对量和比例时，按对象对齐，各用自己的标尺。时间和编码在共同图例说明一次，数值列标题只说明对应度量。若播放只解释比例或排序，按钮应直接说清它播放什么。
