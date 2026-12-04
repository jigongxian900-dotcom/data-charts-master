# 报告目录

先选读者如何使用报告，再按数据关系选图。[技能入口](SKILL.md) · [图表目录](catalog.html) · [演示目录](presentation-catalog.md)

同一张经营表要回答两个问题时，例如「哪一类卖得最多，哪一类涨得最快」，可用[同表两问](references/production-routes.md#同表两问)直接生成简报或长文。[沃尔玛年报输入](examples/question-figure/two-readings.json)

**开始制作**　从下表找到主问题，打开实物确定阅读顺序，再取[对应输入与制作命令](examples/editorial-series/README.md)。例如同一群体经历筛选、随后并入更大总体时，先用连续复盘串起去向，再用[阶段图与总体分解](references/figure-forms.md#圆环kpi-与漏斗的分工)填主图，独立的人群分类留到篇末。

[增量、趋势与整体构成](references/reading-templates.md)各有一套完整可重建报告。先按读者问题选，填入同口径数据和复算文案后生成，三种布局与动效随数据关系变化。

[固定画幅与可重建报告](examples/editorial-series/README.md)包含一页稿、专栏和连续报告的输入计划。先用主图定版，再在标准字号与放大字号实看。

[Costco 利润复盘](examples/jee-identity/costco-report.html)使用[见数视觉规范](references/visual-identity.md)组织连续自读稿，和 16:9 演示共用真实数据与图形实现。

[五种整页构图](examples/editorial-series/visual-report-plans.json)可重建里程碑、年度数据、运营月报、产品年鉴与调研。按读者首先要查的证据选版。[选版与验收](references/editorial-composition.md#按阅读顺序排整页)

[按排名、趋势和构成起稿](references/design-calibration.md#三种起稿与审美实看)提供自动选择章法和首屏检查。[三种新题输入](examples/editorial-series/design-editions.json)

[同数据的八种整页选样](examples/chart-shapes/index.html#reports)提供商务决策简报、编辑部专题、研究图版、数据艺术海报、样本监测台、田野年鉴、展览图录、证据说明书。用整页内容验证章法和图表主次。[Lieflat 的十二套原作索引](examples/chart-shapes/index.html#references)可逐个查看原页、截图和源文件。

| 报告 | 适合的阅读任务 | 页面骨架与动效 | 实物与制作入口 |
| --- | --- | --- | --- |
| 决策一页纸 | 迅速确认取舍、原因和下一步 | 结论、关键证据及行动并置。用观察阈值、差距或达成显示本次判断。必要时展开原值。 | [场站决策简报](examples/report-layouts/brief.html) · [报告排版](references/report-layouts.md#从数据到版面) |
| 指标简报 | 在同一期间查看实际、目标与基期 | 一个主指标领读，次指标分层。切换期间时同步更新口径、读数和基准。 | [可换期指标简报](examples/kpi-brief/index.html) · [指标起稿](references/kpi-dashboard-routing.md) |
| 经营周报 | 快速读清本周变化和要关注的时点 | 同级指标多时用并列卡。单指标可让大数和短趋势同读。正文展开本周改变判断的证据。 | [多指标库存周报](examples/period-reports/operations-weekly.html) · [单指标柴油周报](examples/period-reports/weekly.html) |
| 经营月报 | 核对当月结果、主要差距和累计方向 | 主卡领读，辅助卡给对照或累计，再用主要分项解释本月差距。 | [蔚来交付月报](examples/period-reports/operations-monthly.html) · [预测差额样板](examples/period-reports/monthly.html) · [原件与制作](examples/period-reports/README.md) |
| 双年同窗月度简报 | 判断哪月实绩最高、哪月同比增量最大，以及这一月对累计的影响 | 同月用一个主读数。异月用并置读数和共享月轴，播放沿实际趋势定位峰值，再将同期原值的间距接到差额。并列用整窗概览。 | [异月光伏](examples/editorial-monthly/solar.html) · [同月餐饮](examples/editorial-monthly/food.html) · [复建](examples/editorial-monthly/README.md) |
| 连续复盘 | 先读判断，再追到差额、时点和对象 | 主图建立全景，后续章节按关系换构图，保留重点对象与邻组对照。 | [园区充电](examples/report-layouts/report.html) · [章节与联动](references/report-layouts.md#每章要证明的关系决定构图) |
| 专业长报告 | 连续读完技术评测或经营复盘，跳到可复核的证据 | 技术报告按机制、条件、测量和复测展开。商业报告按结果、分部、利润和现金展开。 | [可重建的技术长稿、商业长稿和演示](references/professional-reports.md#运行和核对) |
| 规模与增量 | 先辨认主要分项，再看哪些分项拉动当期 | 封面用可对账的结构，正文切换两期原值与正负增量，末章回看同一对象的时间轨迹。 | [美国电力结构](examples/source-change/power.html) · [输入与制作](examples/source-change/README.md) |
| 深读与核查 | 需要从主结论回查边界、对象或原始资料 | 先列证据及范围，旁注解释条件，按章节回到相应主图。 | [晚间自助柜](examples/report-layouts/editorial-pickup.html) · [整篇对标](references/report-layouts.md#整篇报告对标) |

基础图合成走[组合输出](references/composed-outputs.md)。特殊路径、情形替换和真实记录联动，按[自定义图件](references/custom-renderers.md)与[动效](references/html-motion-playbook.md)选择实现。按题目选择普通网页宽度或纸面尺寸，按实际读法验收。

## 按开头、正文与结尾选整页

同一数据可以承担不同的阅读任务。选一条结构，先试主证据处的字级、图幅和实际读数。如果首要任务改变，重新安排整个阅读顺序。

| 首要任务 | 开头 → 正文 → 结尾 | 复用入口或组合原则 |
| --- | --- | --- |
| 周期异常快读 | 期间与变化 → 同口径对照或主要异常 → 动作与下次复查依据 | [指标简报](examples/kpi-brief/index.html)。主要趋势需要日期细节时给全宽 |
| 两期走势和差额 | 一句判断 → 原值与差额同屏 → 累计和单位来源 | [光伏](examples/editorial-monthly/solar.html)按月轴连续读，两个峰同月用[餐饮](examples/editorial-monthly/food.html) |
| 解释发生了什么 | 一个问题和主证据 → 按证据改用通栏或并置 → 回答问题、给适用边界 | [园区充电连续报告](examples/report-layouts/report.html) |
| 调研与人群 | 样本范围和分母 → 主发现、对照与有影响的方法 → 结论与来源 | 从[研究图版与调查样板](examples/chart-shapes/index.html#reports)起稿。方法有多处依赖时考虑固定侧注 |
| 年度变化或长期记录 | 稳定时间索引 → 时间对照与关键证据分组 → 变化、适用范围或下一步目标 | 从[田野年鉴](examples/chart-shapes/index.html#reports)起构图。可靠的同对象 ID 才能跨章追踪 |
| 定尺转述 | 一个结论与直标值 → 一张主图及必要旁证 → 一行来源与样本 | 采用[社媒信息图](references/social-posters.md)的制作路线，按最终画布验字级与裁切 |
| 数据总览 | 当前状态与首要指标 → 一组能回答不同问题的图 → 可达的核查或处理入口 | 汇览参考[报告实样](examples/chart-shapes/index.html#reports)，涉及筛选和处置走[看板模式](references/dashboard-mode.md) |

[十二套原页逐套研读](references/report-template-study.md)记录了各模板的图文顺序、密度、动效和可迁移边界。

[同题十二种经营报告](examples/report-formats/README.md)提供可重建的月报、长篇复盘、一页简报和其他九种阅读方式。输入契约为同版预测、当月与累计、各业务方式及已核验月度实绩。重建后从同屏入口比较读者首眼、正文和结尾。
