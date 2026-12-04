# 见数 Dashboard 模式

用一份数据回答一串相连的判断。首屏看结果、比较基准和重点。点开后定位时间或对象，核对同口径明细，再回到总览。共享筛选与局部聚焦的影响范围明确可见。

## 入口和实际例子

| 读者任务 | 默认首图 | 查看或操作 |
| --- | --- | --- |
| 谁的规模最大 | 用同一期各对象的原值排序。柱长表示人数、金额或件数 | 读第一名及本期原值。再切上期，看最大的对象是否更换 |
| 谁贡献了最多净增，或谁拖累了总数 | 先对每一对象算本期减上期，用同一零线的正负条直接画差额。单位随条标注，本期规模放在馆名、店名或产品名旁 | 盖住标题与明细表，还能从条尾读出增减最多的对象和差多少。切期后核对正负方向，互斥完整分组的差额之和应等于总差 |
| 经营复盘 | KPI、比较期与差额来源 | [Costco 归因看板](../examples/cross-topic/retail.html)可换三个财年组合、切地区、看对账并恢复总览。[旺季经营看板](../examples/retail-kpi/index.html)演示四周窗口与量级趋势 |
| 指标监测 | 当前值、目标或约束、需要关注的指标 | [园区充电看板](../examples/kpi-operations/index.html)使用合成数据演示换期与异常优先。未越线的期间可转到同排监测 |
| 问题诊断 | 异常对象、对照组、诊断入口 | [配送准点率](../examples/linked-route-motion/reviewed.html)使用合成数据演示聚焦、固定、明细核查和恢复 |
| 按主题找可复用图件 | 业务问题及可用数据字段 | [看板图谱](../examples/dashboard-atlas/atlas.html)提供可开样例。查看每个图件自己的输入边界 |

## 离线联动看板

读者要比较两年或两期时，用就绪数据生成一份离线联动 HTML。先对账两期总量与分项。点月份时保留整段走势，同时更新指标、构成和明细。点类别时保留其他类别作为参照。两期原值、差额、完整范围和导出参数由同一份记录计算。[两期联动作品](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/latest/port-of-los-angeles-dashboard.html)

需要持续刷新或账户权限时，接入可用的工作台制作能力。复用已有指标定义、颜色语义与选择动作。

## 制作顺序

**差额图制作入口。** 在[共用图形绘制器](../scripts/editorial-charts.cjs)调用 `draw({kind:'bar', signed:true, data: rows.map(r => [r.name, r.current-r.previous])})`。它返回带符号读数的 HTML，将其放到图题和单位下方，并复用[条形样式](../assets/editorial-canvas.css)的 `.ed-bars`、`.ed-bar` 和 `.direct-bars`。例如两组各增加 142,785 和 105,171 人次；转换为万人次后，条尾显示 +14.28、+10.52，前者更长。两期齐全、单位相同时才计算差额；缺报显示缺哪一期，跨年换币种或换范围先处理口径。净变化为零时保留正负原数，省去贡献占比。两种问题同页时，把标题要解释的量放在主图，另一种放行旁。

1. 写清读者、使用频率、经营问题和下一步动作。只读历史文件时，以 HTML 看板为交付。需要持续刷新、权限或办理时，接入正式应用，见数负责指标表述、图型、细节排版和证据动效。
2. 确定时间、对象 ID、单位、比较窗、分子、分母和未知状态。输入为准备好的 CSV、Excel 转出的表或 JSON。计算口径和聚合先核实，再绑定图、趋势、摘要和明细。缺测与零分别显示。
3. 先布置首屏主判断，再加分解、对照或明细。共享期间和主值的口径在同一阅读层。留白分开阅读任务，相关证据相邻。需要跨栏和侧注时以本页主关系为由。[KPI 与多趋势方法](kpi-trend-composition.md) · [视觉规则](design-language.md)
4. 定义每类交互的目标。全局筛选重算所有受影响区域。局部聚焦保留总览参照，说明图和表各自范围。下钻要能复核真实行，清空及返回能恢复可读状态。空结果给出可操作的恢复路径。导出说明是当前范围还是全量。
5. 常规离线多图使用已核对的就绪数据。现有 HTML 沿用原渲染路线。复杂组合或需要新图型时从[看板常用图](dashboard-chart-patterns.md)和[自定义图件](custom-renderers.md)选，只添加能帮助作判断的动作。
6. 按真实桌面尺寸实看首屏；验默认、全局换期、单项聚焦、清空、缺测、导出、键盘和减少动态。数据接入与生产权限在实际环境另验。

## 从总览到证据

- 默认打开最近完整且可比的期间，读得到本期、参照期和单位。期间长度不同时标明口径，完整期和预测分开。主数、决定性证据和进入明细的动作尽量同屏。
- 共享筛选靠近标题，局部视图的筛选放入本区工具条。命中对象后说明受影响区域，保留合计或原参照作为上下文。地区和时间各自可见，返回总览保留当时日期。
- 一次选区让指标带换成行业或区域原值时，把选区名直接写在指标带旁，同帧更新。保留全行业排行时，图题指明该范围。可切换的共单位差额需要跨状态比较时，用共同的尺度并在零点两侧标量级。按变化重新排序时同步更新视觉顺序与键盘顺序，恢复后复核焦点和各处口径。
- 多期比较维持同尺度和对象身份。切换用同一状态生成条形、数字、摘要和明细。标签跟不上几何时直接切到新稳态。仅在另外播放对账或追踪时分阶段呈现数据。
- 局部选月时保留全年历史图节点，更新选中标记和该月读数。布局或选中样式更新后，已有历史仍完整可见。实看连续选两个月、恢复全年，在每次切换的第一帧检查旧选择已撤下，全年历史仍可读。
- 正负条形看板可内联 [筛选动效](../assets/dashboard-evidence.js)。用 `JeeDashboardEvidence.update(图表容器, 更新当前视图, 同一组对象且单位与刻度相同)` 包住一次同步更新。切期间时同一项从旧值走到新值，换分组时按新零点入场，读数跟到条尾。类别重名时使用稳定的 `data-evidence-key`。连续切换和减少动态都要能直接读到最后一次选择。
- 正文和图端重复出现的同一个金额用同一单位。汇总要当场对账时，按来源原值聚合，选择读者能直接加回总数的精度。原表用 [金额对齐样式](../assets/dashboard-evidence.css)，给表设 `data-evidence-table`，给金额的表头、分项和合计格设 `data-number`。展开合计行，沿同一列末位数字往上核对。
- 指标卡从读者要做的判断选择表现。目标卡需要真实目标，趋势卡保留时间窗，比较卡清楚交代差额的分母。为每一条可点路径核对从来源、聚合到明细。

当前产品资料以发布时间和实际版本为准。火山引擎 DataWind 2026-09-22 版完善了冻结列与横向滚动、度量与维度独立对齐、轴类图点大小。宽表应保留关键维度及数字对齐。美团 BI 2026-03-20 的实践强调同环比、时间窗和占比共用指标语义。阿里巴巴 2026-03-27 的商家工具介绍体现了从店铺分析到巡检的任务衔接，资料用于工作流判断。视觉和操作仍按真实成品检查。 [DataWind V2.107.0](https://docs.volcengine.com/docs/Datawindprivatization/v2-107-0?lang=zh) · [美团 BI](https://tech.meituan.com/2026/03/20/Busniness-Intelligence-practice-in-meituan.html) · [淘天 TopTalk 2026](https://www.alibabagroup.com/zh-HK/document-1975267612359131136)

## Flerlage 目录里可复用的机制

2026-11-21 核对 [Kevin Flerlage 的 Tableau Public 工作簿](https://public.tableau.com/app/profile/kevin.flerlage/viz/TheTableauChartCatalog/TableauChartExamples)公开下载件，读取工作簿设置与数据提取。提取包含 100 个不同图型名称、74 位作者及 100 个不同原作链接。工作簿记录四列可变网格、按图型搜索、点选调用原作链接，以及图型和作者计数。它把目录装配成可追溯索引，为每个例子保留来源与身份。[作者原文](https://www.flerlagetwins.com/2019/08/the-tableau-chart-catalog_97.html)

看过目录及五件链接原作的 Tableau Public 官方画面。NFL 体测将六类成绩分别组织成大数、小趋势和同项排名。NHL 上座将球队走势排成可扫描的面板。生日热力矩阵旁放前十和后十，便于看完聚集区后核对日期。订阅流失将变动瀑布、分部趋势和月度表相邻摆放。求职申请流向用阶段与去向连接记录。这些是画面观察。工作簿动作定义和另一个页面的实际交互分别验证。

| 从索引核对到的实例 | 看板里值得采用的读法 | 数据门槛与见数入口 |
| --- | --- | --- |
| [Spencer Baucke 的 Sparklines](https://public.tableau.com/app/profile/spencer.baucke/viz/NFLCombine_1/NFLCombine) | 在对象旁带近期变化，首屏大数提供当前对比 | 同一对象与同时间粒度。缺一段留断口。[经营 KPI](../examples/retail-kpi/index.html) |
| [Andy Kriebel 的 Panel Charts](https://public.tableau.com/app/profile/andy.kriebel/viz/NHLAttendance_3/MM1) 与 [Jeff Shaffer 的 Index Chart](https://public.tableau.com/app/profile/jeffrey.shaffer/viz/TheBillionViewsClub/ABillionViews) | 降低同时读多条线的负担。分面共享绝对轴，指数用于比较相对速度 | 绝对读数同单位，指数需正基期与实际原值。[四市场多趋势](../examples/retail-kpi/index.html#compare) |
| [Andy Kriebel 的 Highlight Table](https://public.tableau.com/app/profile/andy.kriebel/viz/MostCommonBirthdays/MostCommonBirthdays) | 用矩阵找集中发生在哪些时间和对象，再查单元原值 | 对齐两维与分母。零、未知、无适用不能混用。[时序矩阵](../examples/structure-density/index.html#matrix-totals) |
| [Craig Wortman 的 Win Loss / Barcode](https://public.tableau.com/app/profile/craig.wortman/viz/MLB_BarCode_2015_Published/MLBBarCode-LongFormat) | 扫一眼见到哪些期间偏离，然后看连续性 | 每期实际值与各期基准；情况相同也可用文字枚举。[达标条码](../examples/comparison-patterns/index.html#status-strip) |
| [Steve Wexler 的 Waterfall](https://public.tableau.com/app/profile/swexler/viz/CH24_BBOD_ChurnTurnover/SubscriberChurnAnalysis) | 看起点如何经过加减项到终值 | 分项同单位、互斥可加、终值闭合。[市场增量桥接](../examples/retail-kpi/index.html#drivers) |
| [Ivett Kovács 的垂直 Sankey](https://public.tableau.com/app/profile/yvette/viz/JobApplicationProcess_15520359515640/JobApplicationFlow) | 在诊断区找去向，并追到实际路径 | 有可验证的逐段连边或对象全路径。独立阶段总量用对齐条。[路径实物](../examples/decision-atlas/index.html#route) |

实例名、作者和链接来自工作簿提取。表中对看板的使用建议是见数的迁移判断。练习看板联动时可对照 Tableau 的来源、目标、触发和清空策略。[Tableau Filter Actions](https://help.tableau.com/current/pro/desktop/en-us/actions_filter.htm)
