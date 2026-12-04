# 从交付类型到可运行样板

已明确要讲什么时，按交付物只读一行，打开对应样板。尚未整理数据时，先[从材料起步](start-from-materials.md)。主图决定所需图幅与读数位置。修改既有报告时沿用原骨架。

新做 16:9 汇报、自读报告和同系列图组时，从[见数视觉规范](visual-identity.md)取共享图形和排版。复建既有成品时沿用原输入和原风格。

新做 HTML 简报和自读报告，从[首屏双构图入口](first-draft.md)起稿后，再按下表选生成器和正文骨架。

现场汇报默认 1600 × 900，按 5–8 分钟的内容安排，讲者控制翻页。社媒默认 1080 × 1440。同系列沿用已经选定的画幅与风格。缺报会改变决定、手头资料又补不齐时，只问一个会改变决定的问题。复算时保留原数、期间和分母。[自由组合图形](chart-combinations.md) · [图形主视觉](evidence-stage.md) · [成稿实看](first-draft.md#整份成品怎么验)

| 交付 | 可运行起点 | 页面职责 | 交付前实看 |
| --- | --- | --- | --- |
| 单图或小组图 | [图表目录](../catalog.html)选形状。六种基础图用 [`chart_html.py build --audience formal`](html-delivery.md)。时间对照参看[两站曲线](../examples/adaptive-series/README.md) | 图题、必要刻度、直接标签、单位和来源 | 换数据后形状、轴域、单位和标题同步。目标尺寸检查字体与直标 |
| 一页简报 | [匹配主图的整页骨架](../report-catalog.md)。双年同窗用[制作入口](../examples/editorial-monthly/README.md)或 `matched-months-brief` | 主判断、主图、关键数字与一行来源。按同月、异月或并列换构图 | 首屏看出结果、跟谁比和差多少。正常速播放有证据变化，成品无技术或原始表入口 |
| 经营周报或月报 | [周期报告排版](report-layouts.md#经营周报与月报) · [两份可重建实样](../examples/period-reports/README.md) | 周报将本周、对照和异常并读。月报从结果走到差距、主要分项和复核 | 核对整周与整月口径。看首屏读数、证据到场和下期要查的指标 |
| 连续分析 | [专业长报告](professional-reports.md)先排章节，从[报告目录](../report-catalog.md)取相应做法。市场目标、增长来源及同店数据符合字段时，用 [`build_dynamic_report.py --audience formal`](report-layouts.md) | 开篇提出问题，各章以结论和图举证，结尾给答案或动作 | 从首章读到末章，核查跳转及图表。完整数据与来源可追溯 |
| 密集时间序列 | [密集趋势页面和输入](../examples/dense-trend/README.md) | 总览看变化，年份缩放后查原数 | 缩放前后极值、缺口和日期对应一致 |
| 大模型技术报告 | [性能条件与自动选图](model-technical-report.md) | 参数口径、同条件能力、部署速度与 API 成本 | 切两种条件并点原值，复算换缓存和时段后的估算 |
| 连续分析 · 规模与增量 | [规模与增量实物和构建命令](../examples/source-change/README.md) | 题眼、真实结构、两期差额、长期背景。保留同一分项在每幕的身份 | 检查有符号的增量、两期原值、三个图的焦点联动和换期后的总数 |
| 连续分析 · 双占比的变化与对照 | [交互样例、输入与命令](../examples/two-measure-story/README.md) | 两条真实曲线构成主视觉，同一年再看各地对照 | 扫年份时同步图上落点、两项读数与各地比较；换地区时核对上图刻度，保留下方共尺 |
| 自读 · 看整体、展开共尺、比较差额 | [三种读法的输入与构建](../examples/composed-evidence/README.md) | 同一批分项从闭合盘展开成直尺，换到差额时另建零线 | 检查分项 ID、总量、动效中间帧和可核对的原值 |
| 16:9 演示 | 新整套走[演示选稿](briefing-production.md#整套演示选稿)，续期与单稿用 `build_editorial_deck.cjs`。其他用途查[演示目录](../presentation-catalog.md) | 封面问题、逐页单主证据、经营行动或结尾答案 | 真实窗口中翻页、重播、越界、字级和关键停顿。另有原生 PPTX 路线 |
| 决策看板 | [看板路由](dashboard-mode.md)与[可重建零售样例](kpi-trend-composition.md) | 先判断状态，再按业务关系提供少量可用入口 | 期间、对象、空状态和视图联动正确。明细用于该项操作 |
| 独立图解 | [单页 SVG 图解构建器](workflow-diagrams.md#独立说明图) | 决策、系统、时序或归属由关系决定构图。一句话定阅读目标 | 终态核对节点、边、分组和出界，播放时关系或时间顺序能读出来 |
| 社媒图文 | [信息图选型](social-posters.md) · [同题实物](../examples/social-posters/style-directions/index.html)及[输入](../examples/social-posters/style-directions/source.json) | 3:4；一张转发出去仍能读懂数据关系 | 在分享宽度停一帧，日期、主图、单位能一起读 |
| 独立 SVG | 取源数据及图形几何，保留独立 SVG 的 viewBox、文字、单位与来源；用 [SVG 检查程序](../scripts/validate_svg.py)验文件 | 静态终态在独立查看器可读 | 打开实际 .svg，核对文字和图形。涉及 HTML 的标签换成 SVG 文字后再次实看 |
| 原生 PowerPoint | 见数完成选图与页稿，再交给可用的原生演示制作入口。[对象与数据编辑验收](capability-evidence.md) | 按要求选择可编辑对象或保留精细图形 | 在 PowerPoint 打开副本，修改所需对象或数据，保存、重开、复读关键数字 |
| 复建既有图组 | 已有 `compose_html.py` 的输入或制作记录，沿用[原组合入口和命令](composed-outputs.md) | 保留原项目的图、页序和用户已选样式 | 打开同一输入重建的页面，按原入口核对读数与操作 |

## 同表两问

一张两期业务表同时问「谁卖得最多」和「谁涨得最快」，两项判断可能落在不同对象上。把原数放在一张 `comparisonTables` 里，在 `questions` 写两项要读的关系。分别选择[问法](chart-catalog.md#同一张表换个问法)，题材本身可以是销售、人口或其他可比数量。

简报把两项结果并排，共用对象行。连续报告先给结论，再按每项问题铺开证据。16:9 用封面、两个证据页和收尾组织阅读。`coverTitle` 与 `coverLead` 可单独给演示写开场问题和短导语；自读用 `title` 和 `lead`。用[真实题输入](../examples/question-figure/two-readings.json)一次生成三个可离线打开的文件。

本入口用同一份原数选择图形。小规模、可对平的正向构成可用共尺双带做封面。规模与增速用点的横纵位置；增量同向且对平时用增量构成。各项增减能对平时，用净增额桥收束。末页需要说明某一组贡献时，`closing.focus` 填 `which: "net-share"`、组名 `label` 和准确对象名列表 `members`，从全表计算份额。强调唯一下降项时填 `{"intent":"rate","which":"only-negative"}`。

演示的双期构成、本期柱列和规模–增速图都能用本期原值识别对象。按相邻页翻阅时，对得上的标记会继续移动，落地后显示该页的读数。增量占比的分母另建，图表按自身证据次序出现。[翻页动作与检查](motion-catalog.md#翻页时跟住同一项)

没有可对平的总数，按现有证据使用名次对照或共尺读数。`comparisonBasis: "magnitude"` 优先直接比量。并列、缺报或点位太挤时保留原值和缺口。总量口径由数据决定。已编排的报告和演示沿用自身输入。

```sh
node scripts/comparison-editions.cjs examples/question-figure/two-readings.json output
```

在已有报告中只需一项比较时，沿用所在页的主图和字号，只生成所需图形。指定品牌色时查[配色表](color-system.md#品牌色进入报告和演示)。

## 自读报告里追一条记录

先让汇总图回答数量和去向，再给需要查证的读者一幅逐条路径。两个端点从同一条实际记录取值。有中间节点和稳定记录 ID 时，才可以连接中间过程。只知道起终站时，线表示两端的对应。

在 `build_editorial_report.cjs` 的报告计划里用 `kind:"requests"` 和 `traceRecords:true`。每条 `data` 为 `[显示名, 去向键, {id, reading}]`。联动用唯一的 `id`，用 `reading` 写已知起终点、时间、范围和单位。去向键为 `null` 的记录进入缺报区。抽样时设 `recordScope:"sample"`，标题标明样本，图注说明取样方法。路径图末端显示去向，完整汇总由全量数据图承担。实看悬停亮线、键盘聚焦、点选固定、离开及 Esc 恢复。设计参考 [Lieflat 的路径原件](https://github.com/larashero3-dotcom/lieflat-charts/blob/main/templates/big-threads.html)。

## 按证据找专项做法

| 材料或读者要做的事 | 打开哪一处 | 完成后能看见什么 |
| --- | --- | --- |
| 两期规模、单价或增速要同屏对比 | [KPI 组合与增速](kpi-trend-composition.md) · [规模与来源实物](../examples/source-change/README.md) | 每项的原值及单位仍可查，差额和百分点有明确参照 |
| 同一组分项既要看总量又要看彼此差距 | [同数据三种读法](../examples/composed-evidence/README.md) · [图形组合](expressive-forms.md) | 以总量为参照的构成和以零为参照的差额保留同一批对象 |
| 两条线靠近，要看哪一边在动 | [渠道接近与分部相抵](briefing-production.md#渠道接近与分部相抵) · [同周期双图联动](design-calibration.md#同周期双图联动) · [双指标走势](../examples/two-measure-story/README.md) | 选一个期间，两条线、原值及相对值能对上 |
| 缺报、换分母或路径不完整 | [分母与包含关系](evidence-decisions.md) · [缺报时的决策](decision-under-missing.md) · [复杂选图](decision-atlas.md) | 能判断上、下界是否改变行动；只有实际发生过的去向才有连线 |
| 要追一条记录、一个点或一个节点 | [密集点与层级](structure-density.md) · [真实路径的动效](../examples/semantic-motion/README.md) · [图解](workflow-diagrams.md) | 从聚合回到指定对象，名称、单位和选择状态可追踪 |
| 地理覆盖或经营分布 | [地图](geospatial-maps.md) · [经营专项图](specialty-figures.md) | 数量、强度或误差采用适当标尺。位置和面积的含义可读 |
| 要自行重组图形和版面 | [基础视觉标记](figure-forms.md#从基础图形组合) · [选图](business-question-selection.md) · [版面校准](design-calibration.md) | 改变笔触、构图或阅读次序后，面积、长度与单位仍真实 |
| 要看交集、量价、工期、日期规律或点面叠置 | [复杂组合制作入口](specialty-figures.md#复杂组合的制作入口) | 检查共同 ID 或日期、独立单位和两层读数 |
| 要把观察变成动效或多步互动 | [多步动效](motion-composition-library.md) · [手绘 SVG 场景](../scripts/scene-builder/SCENE-README.md) | 正常速度和减少动态均能得到同一结论 |
| 调整共用规则或借鉴成熟作品 | [入口与渲染工具](entry-details.md) · [设计原作拆解](award-teardown.md) · [共享实现](visual-identity.md#从哪里改) · [自主迭代](autonomous-quality-loop.md) | 更新对应真源，运行 `node scripts/check_skill_routes.cjs`，换题实看 |

### 容易走错的三个入口

题材换了还像上一份时，看[按题材选视觉](adaptive-art-direction.md)；同一故事兼做会场和社媒时，看[两种画幅怎样取舍](commercial-presentations.md)。图里同时有金额和责任人时，看[流程与数量如何分工](diagrams-and-data.md)。交互需要筛完一行还认得它时，用[保持原值的排行](retained-rows.md)；已有规则明确的目标差、排名或指标卡可走[参数化动效](motion-builder.md)。

| 第一眼看着都合适 | 靠哪项证据选 | 从哪里做 |
|---|---|---|
| KPI 总览 / 增速比较 | 几个数分别监测时用指标带；问“谁增长快”时，两项增长率共一把尺，两期原值留在各自旁边 | [增速比较输入与制作](kpi-trend-composition.md) |
| 利润瀑布 / 增减贡献条 | 起点能经每个可加变动到终点，选瀑布；只问哪个分项拉动最多，就用共零点的差额 | [投屏模板](briefing-production.md) · [自读报告与可加条件](reading-templates.md) |
| 交接 / 决策分支 | 交接要看到谁接手，分支要看到满足哪个条件才走哪条路；只有事件总数时不连个人路径 | [角色与输入](reading-templates.md) · [分支图源模型](../examples/editorial-diagram/source.json) |

在工作记录中写下所用样板、关键读数对应输入和预期动效。字体、字级、画布和来源各有职责。题材或证据改变时更换合适的骨架、图形和视觉层级。同题复建检查输入与产物，浏览器检查读数及运行，成品实看检查第一眼主次和中文读法。源数据与复核记录留在制作资料。

## 先锁定三项成品约定

同一个题先决定读者怎么读，再在自己的可运行骨架中选。选择记录各写一行，存制作资料里。

| 约定 | 起稿时写什么 | 实看什么 |
| --- | --- | --- |
| 交付与版式 | 读者是谁、第一眼要看到哪条结论、选择的固定画幅与整页骨架 | 首屏、最密页和结尾。统一字级、色彩角色和间距，相邻两页按阅读任务改变图的位置、占幅和留白 |
| 证据与图形 | 比较对象、数值、单位和分母，图形上的直接证据和备选图 | 表述从图里读得出。绝对值与归一化可在原值视图与相对视图各自展示。画幅内支持核对实数 |
| 动效与交互 | 哪根线、哪个点或哪段路径先出现，哪个读数随它落下，在哪里停 | 原速观察一次。起帧可定位，读数出现和几何一致，等待证据时无需猜画面含义。必要时支持回看和跳过 |

整页构建器已有不同的首屏构图。快读先并置结论和读数，窄栏连贯叙事让主图占一整行，研究图文并读给证据更宽，单图由图形本身做主角。沿用已有视觉语言，替换同一骨架内的真实图文内容。用户指定的模板和字号设置按指定口径使用。

重复使用同一份数据的皮肤只验证配色与字型。要评价自主稳定性，再换题材、数据粒度或关系重做一次，并保留首次出稿。源文件和冻结作品用于还原失败，已修复的稿用来单独比较设计。

### 可复用的制作方法

Lieflat Charts 的整页版式和图形实现各自有明确职责。见数在正式报告里先定主问题、再锁一个实际模板，把数据、读数口径和主视觉放进相应槽位。原值与指数视图使用同一份原始序列，标题是否说「规模」或「变化速度」决定开场。见[原值与同基期走势](chart-catalog.md#原值与同基期走势)。[参考报告 R05](https://larashero3-dotcom.github.io/lieflat-charts/templates/reports/report-05.zh.html)

Lieflat Diagrams 先有完整的可读图，然后揭示关系。见数先交完整 SVG，动态过程重用同一几何。写明哪个判断需要停顿，相关分支同拍出现，后续等前置点已可读再出现。见[独立说明图](workflow-diagrams.md#独立说明图)。[参考决策图](https://lieflat.work/skills/diagrams/examples/decision-en)
