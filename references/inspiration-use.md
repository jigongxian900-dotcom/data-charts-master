# 选图与制作灵感库

## 调用开源样例

在技能目录运行 `node scripts/inspiration.cjs find "类别太多，趋势挤在一起"`。用明确的读图问题找做法。返回最多三条，每条给出数据条件、失效情形、官方源码、许可和本地制作入口。

1. 用 `get <id>` 取一条完整做法，或用 `list` 查看全部。先按 `when` 和 `avoid` 核对自己的数据。
2. 要读原作时用 `fetch <id>` 取源码正文。该命令只读取登记的公开源码。网络受限时用网页读取工具打开输出的 `source.url`。无网络时直接读 `apply` 和 `local`。
3. 在本地样板上验证读数和动效。引用适用的机制和来源。需要复用具体代码时查看所列许可证，示例所引第三方数据另查授权。

例如「两期比较，数字要贴在条尾」会找到条形与直标共享坐标的示例。「只有节点总数，路径断了」会提示先核对逐段记录，再决定用流向图或分阶段比较。

开源调用索引由 [open-inspiration.json](open-inspiration.json) 提供。下面继续保留可供研读的案例出处。

## 按任务读代表作品

先定卡在哪一步。读表中对应的一行。看原作如何支持一个真实判断，回到自己的数据验证后，再用这里列出的制作入口。

| 卡在哪一步 | 读哪份原作 | 带回见数的做法和入口 |
| --- | --- | --- |
| 同一张表能画很多种图 | [Financial Times Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary) 与 [Tableau Visual Vocabulary](https://public.tableau.com/app/profile/andy.kriebel/viz/VisualVocabulary/VisualVocabulary) | 把「看起来哪个好」改成一个读图问题。看高低、看偏差、看构成会有不同候选。先用[数据关系选图](chart-choice.md)筛真能回答问题的图，再用真数试主图。 |
| 两种口径的波动看上去不同 | [英国 ONS 季节调整实务](https://www.ons.gov.uk/economy/economicoutputandproductivity/output/articles/economicactivityandsocialchangeintheukrealtimeindicatorsseasonaladjustment/2025-06-25)与[美国 Census 零售电商发布表](https://www2.census.gov/retail/releases/historical/ecomm/25q4.pdf) | 两条同单位的序列可同尺并排或叠放。用实际日期对齐，名称直接标在图旁。口径变化能解释读法，事件原因需要另查。走[时序选图](chart-choice.md#3-在时间上找变化周期或事件)和[并排证据](briefing-production.md)。 |
| 类别太多，趋势叠在一起 | [Observable Plot 的分面实例](https://observablehq.com/plot/features/facets) | 一行一个对象，用相同单位和刻度。要读个体细节，可留局部阅读入口。若需要不同的纵轴，先标尺再谈相似度。用[多期与多维图](business-question-selection.md)安排共尺小图。 |
| 题材好，图和正文仍各讲各的 | [The Pudding 的亚裔选角数据作品](https://pudding.cool/2025/05/aapi-casting/) | 先读它怎样从一组可识别的角色进入统计，再用读者能复查的分组解释差异。迁移读图顺序。视觉标记用本题真实对象，文字落在对应证据旁。[构图](editorial-composition.md) · [逐条记录样例](../examples/editorial-series/milestone-rail.html) |
| 文字多、主图说不出关键读数 | [Thiago Lima 的同题正反对照](https://public.tableau.com/app/profile/mlima.thiago/viz/DataVisualizationBestPracticesHandbook/DataVisualizationBestPracticesHandbook) | 看标题里的对象、数值和变化能否在图中直接指到。保留关键直标和少量参照，把次要信息移到下钻或附页。[标签与图例](art-direction.md#标签与图例的位置) |
| 动画好看，却不帮助理解计算 | [华盛顿大学 IDL 的聚合动效研究](https://idl.uw.edu/papers/animated-aggregate-operations) | 先让读者知道对象在哪，再展示聚合后的归属、规模或净变化。保留关键中间读数与终态。按[证据动效](motion-catalog.md)选择揭示、接续或短反馈。 |

每次只取能解决当前问题的做法。写明使用条件和落地样板。交付时打开成品，用原始数据核对效果。

[inspiration-library.json](inspiration-library.json)是案例元数据真源。按本次业务的比较关系、组合操作和阅读问题筛选，再打开相关原作；不要只按行业或图型名称匹配。原作不可访问时，沿已核验的精选预览阅读，并保留访问层级，不把文章介绍等同于实际交互。

打开 [可视化灵感索引](../examples/tableau-inspiration/index.html) 按数据关系或关键词筛查。为自动选图读取 JSON 中 `tableau.relations` 的输入条件和退路，再用 `case_relations` 或 `additional_cases` 找一至两条机制。关系入口没有匹配案例时，仍按数据条件独立设计。

用 [Andy Kriebel](https://public.tableau.com/app/profile/andy.kriebel/viz/VisualVocabulary/VisualVocabulary) 按关系划定候选。用 [Kevin Flerlage](https://public.tableau.com/app/profile/kevin.flerlage/viz/TheTableauChartCatalog/TableauChartExamples) 找变体并核对个案条件。用 [Thiago Lima](https://public.tableau.com/app/profile/mlima.thiago/viz/DataVisualizationBestPracticesHandbook/DataVisualizationBestPracticesHandbook) 的同题对照复核排版、标签、颜色和首屏判断。收藏量可帮助发现原作，使用场景和实测决定取舍。

[Flerlage 工作簿取证和看板用法](dashboard-mode.md#flerlage-目录里可复用的机制)保存从原始案例索引到看板制作、数据条件和见数实物的映射。

图表和主题像两套语言、互动像另一个工具栏时，查[获奖作品拆解](award-teardown.md)。先从题材选一个能承担真实数据的图形，再用作品中可复用的阅读顺序安排首屏与章节。

原三本之外，`tableau.extended_collections` 收录同一类业务反复对照的图鉴和手册。按要作的决定直达对应参考：

| 此时需要决定什么 | 先读哪里 |
|---|---|
| 时间横轴该服务水平、周期、结构还是偏差 | [时序选图](business-question-selection.md#时间轴先明确读法) |
| 点选该保留全图、展开一段，还是换比较范围 | [交互触发](html-motion-playbook.md#区分聚焦下钻与筛选) |
| 首屏应该是一张图、数字卡还是核对表 | [阅读与证据形式](reading-modes.md#kpi和核查表) |
| 标签、图例、格式在实际尺寸下能否读清 | [视觉检查](art-direction.md#标签与图例的位置) |

## 按制作疑问查教程

[Tableau 五类图指南](https://www.tableau.com/blog/build-your-data-analytics-portfolio-these-5-essential-chart-types) 把读者引到具体作品。[优阅达的 11 件作品解读](https://www.dkmeco.com/community/visual/detail-898) 可作为中文发现入口，榜单采用 Tableau 2024 年发布的历史收藏记录。遇到新做法优先看作者原作和反例。JSON 的 `learning_collections` 记录作者、原作、可迁移做法和实际看到的证据。用过的做法须在当前数据上说明适用条件。用同一份数据先试一种朴素表达，再判断变形能否回答更多问题，或让一个关键判断更容易读。

| 遇到的问题 | 制作入口 |
|---|---|
| 只有两个时点、需要看名次，或变量只在变更时跳动 | [时序选图](business-question-selection.md#时间轴先明确读法) |
| 想找站点×时间的聚集，又需核对数量和率 | [二维矩阵](business-question-selection.md#二维矩阵先定单元和图例) |
| 分箱、样本量或区间会改变读者结论 | [分布与区间](business-question-selection.md#分布与区间) |
| 明细像数据库导出，读者找不到需要处理的对象 | [核查表](reading-modes.md#kpi和核查表) |
| 有多个阅读步骤，考虑加滚动动效 | [并置、逐步和滚动](html-motion-playbook.md#并置逐步和滚动) |
| 同一份报告每章长得一样，图旁很难放证据 | [按章节判断选构图](report-layouts.md#每章要证明的关系决定构图) |
| 读者看见异常后还需追问来源，或想读懂加减、交接 | [异常下钻](html-motion-playbook.md#异常下钻保留原证据)、[逐步显示业务变化](motion-composition-library.md#逐步显示业务变化) |

每条机制卡区分：

- **作品身份**：题名、作者、原作与发现入口，认可身份仅引用已查证来源。
- **业务用途**：读者要作什么判断，依赖哪些数据关系。
- **组合/变形机制**：共享了什么对象、坐标、尺度或层级；新增标记承担什么信息。
- **迁移边界**：数据条件不满足、单位/分母不同、手机或静态不便读时怎样退化。
- **观察证据**：正文读过、原作预览看过、实际交互操作过分开记录，并写核验日期。

应用时选真正相关的一两条机制即可；有必要才扩大检索。说明借了什么、为何对当前数据成立，再独立实现，不把作者外观或控件数量当业务理由。没有适合案例时，按[组合推理](composition-reasoning.md)直接生成方案；库的长度与当前图的能力上限无关。

如果已有卡片不能回答当前问题，可从[优阅达可视化作品库](https://www.dkmeco.com/community/visual)、[Tableau Public](https://public.tableau.com/app/discover)及[Tableau官方精选](https://www.tableau.com/data-insights/dashboard-showcase)按需继续寻找具体原作。网站入口、文章评价、作者原作和实际操作各自保留来源，不将搜索摘要写成实物观察。

公开分发仅保留链接、元数据和原创机制分析。第三方截图、工作簿、代码和模板须另核许可；有下载按钮不等于可再分发。新案例不能静默覆盖既有核验记录，失效链接标记状态并保留来源身份。

新增卡片后，运行 `python examples/tableau-inspiration/build.py` 刷新离线索引。
