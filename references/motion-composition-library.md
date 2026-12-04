# 动效组合的来源与应用

这组参考用于确定进入、停留、变形、焦点和阅读顺序。先写每一步给读者增加哪条证据，再选几何和时序。对照同题时固定数据、结论和画布，用实际首屏、半帧与停留状态验收。

| 参考 | 能迁移的机制 | 边界 |
|---|---|---|
| [Lieflat Charts 商业展示](https://lieflat.work/skills/charts/) | 代表图同时展示标记、线构成和分阶段编排，以相近视觉语言组织不同图。商业页给代表图区提供低干扰重播入口。 | 学阅读节奏与层次。画面模板、图形资产和源码不随见数分发。页面宣称的图型数量不能替代能力验收。 |
| [Lieflat Diagrams 商业展示](https://lieflat.work/skills/diagrams/) | 按决策、流程、系统等阅读问题分组。先读节点和线，再读小主题。HTML、SVG、PNG各有交付代价。 | 流程节点表示规则或关系。只有数据支持时才在连线视觉里引入数量。 |
| [Flourish 对 John Burn-Murdoch 的作品拆解](https://flourish.studio/blog/masters-reveal-line-john-burn-murdoch/) | 用早期数据先建立常态基准，再加入当前证据。标题、标注与主对象按故事阶段到场。 | 轴与观察窗改变要明确标示。仅有一个时点时留静态比较，不补造历史。 |
| [Apache ECharts Universal Transition](https://echarts.apache.org/handbook/en/basics/release-note/5-2-0/#universal-transition) | 用对象和群组对应做跨图形变化，帮助读者追踪去向。 | 数据身份不明、分母改变、缺失和不可比量纲分别处理。几何可转场不等于语义上可插值。 |
| [Gemini · UW Interactive Data Lab](https://idl.uw.edu/papers/gemini) 和 [Heer／Robertson](https://vis.stanford.edu/papers/animated-transitions.html) | 把轴、标记、图例按有意义的阶段编排，必要时留一个读者能看懂的中间状态。 | 是可迁移的设计方法。时间和视觉选择须在当前成品与读者任务重新验证。 |
| [gganimate](https://gganimate.com/reference/transition_states.html) | 区分稳定状态、过渡和停留。保留跨状态参照。 | 中间帧明确为过渡。结束后不用跳回开头或一直循环来掩盖结论。 |
| [The Pudding](https://pudding.cool/process/responsive-scrollytelling/) | 把长叙事拆成可直接进入的章；根据读者是否真正需要跟随变化选择滚动、逐步或静态。 | 相邻证据只需直接比较时优先同屏，避免用滚动增加读取成本。 |

制作入口见 [HTML 动效](html-motion-playbook.md) 和 [两组动效组合样例](../examples/motion-composition/index.html)。两组做法：

1. **身份→坐标→结论。** 个体点保留稳定 ID，按同一横轴移动到分箱。过渡时暂收纵轴，并明确中间帧。稳定后恢复计数与箱界，再高亮越线样本，保持原分母和可回查原值。
2. **拓扑→数量→聚焦。** 一份流程骨架保留位置；实际边的统计取自完整路径，逐段叠加。聚焦分支时保留其他节点供定向，摘要写明分母。按角色画的流程未发生时也能存在，不能用画线代替实绩。

自主生成时先约定：哪些标记保留身份，哪些阶段切换坐标/尺度，哪些只是视线引导，在哪一帧更换标题、单位与说明。手动改变角度应中断自动角度推进；快速反向从当前帧接续。减少动态、打印、长按向前跳转需要直接到达稳定目标。

## 关键读数到达后停驻

每个重要标记指定证据出现时刻和停止条件。用普通速度看中间帧。终值只在相应端点到位时显现。标签在形状内时，让字和形状共用遮罩，或在底色到位后显字。切期、过滤和回到总览时取消旧时间线，并立即核对新值、单位、尺度和当前对象。

月份、地区等选中态属于离散身份。背景跨过中间对象的过渡不得显示成那个对象已被选定。图元、选中标记和读数同时更新，动画在选定对象内解释实际差段。用户手动选择时停止旧回放。2026 年住宅光伏实测发现，终态正确仍可能在普通速度短暂错拍。对照[同窗两种峰值](../examples/same-month-peaks/index.html)，在不同月份之间切换焦点，在同一月份内动差额。

| 情境 | 动效安排 | 可打开成品 |
| --- | --- | --- |
| 给合计对账 | 合计先可读，共用金额尺度。分项按贡献出现，每段到位更新原值和累计。这个次序解释加法 | [Costco 经营看板](../examples/cross-topic/retail.html) |
| 还原一段真实路径 | 移动强调层沿已知相邻线段，位置游标和读数只在到达原始记录后更新。地图、列表和读数一起停在关键事件 | [大西洋飓风观测](../examples/cross-topic/paths.html) |
| 演示转折 | 先推进到真实反转年份，显示前后差额及两个原值，留出一拍再延伸。对照条的终值到位才出现 | [美国发电 10 页演示](../examples/cross-topic/deck.html) |

停多久用正常速度阅读验证。逐条查数用步进、定位和静态明细。频繁筛选保留及时反馈，长演示由用户触发。

## 逐步显示业务变化

先设定读者需要看清的那一处变化，写下每一步对比的真实关系。用完整静态状态作为参照，再决定过渡该移动视线、标记对象还是交代一个业务运算。各步可直接到达，并显示当前的稳定读数。

| 关系 | 每一步该改变什么 | 边界 |
|---|---|---|
| 可对账的增减或抵消 | 起点、终点与轴先可读。沿已核对的累计位置依次强调连接线、带符号分项和下一个稳定累计值；造成反向的分项保持可辨，结束停在终值 | 缺分项时保留已知值及对账缺口。小计不二次累加。它是解释顺序，只有数据确有真实时间才表现为连续发生。 |
| 有方向的判断、交接或回退 | 保留完整结构作定位。突出刚发生或正在解释的一段边，再点亮接手节点并就近标条件或状态 | 用事件或可连接路径证明实际交接。只有设计规则时可显现选中分支并标「规则」，边宽、经过数量和耗时不从动画推断。 |
| 聚焦和查看详情 | 同一对象维持位置与标识；就近打开其子证据，图面保持整体参照。切范围时同步换口径和摘要 | 若需要同时比较两个状态，保留并置。无从对应的对象或统计口径使用清楚的分阶段或静态切换。 |

优先复用[按步骤核算瀑布](playback-and-styles.md#四个实现)和[已有组合样例](../examples/motion-composition/index.html)。对同数据做一次静态读法核对，只有动作能解释分组、抵消、方向或对象去向时才保留分段。华盛顿大学[聚合动效实验](https://idl.uw.edu/papers/animated-aggregate-operations)在所测任务中发现分段可提高对聚合方式的识别，部分情形读得更慢。

数字触发后续处置或改变关键路径时，从同一事实状态更新图形和流程出口。试验、模拟和已发生的记录使用不同的语义标记。见[图表与流程组合](chart-workflow-combinations.md)的接法与反例。

## 显现、变换与编辑排版的来源证据

已有做法保证了首帧有数据、结束可查询。下面记录本轮实见的增量，重点核对读者能否看到变化，以及何时该停下来。

| 来源与已核范围 | 观察与可迁移做法 | 边界 |
| --- | --- | --- |
| [Lieflat 设计说明](https://larashero3-dotcom.github.io/lieflat-charts/#design)与[共享视觉定义](https://github.com/larashero3-dotcom/lieflat-charts/blob/main/mono-tokens.js) | 先根据快读或深读分配版面。反复使用同一套文字层级、线重、留白和配色角色，让各图能采用不同的显现方式。 | 易读来自层级与规模。纸色、模板比例和字体可按见数任务重新定。 |
| [青瓷峰会逐日图](https://larashero3-dotcom.github.io/lieflat-charts/templates/reports/report-09.zh.html#dayline) | 1440 × 900 实页点击重播，观察到线沿时间显现，点和峰值标注随后出现。迁移时让运动方向说明横轴。 | 刊头的三道弧线是流程造型，弧长由布局给定。它可作为版式参考，不能拿来量化关系。 |
| [椰林深水区请求与漏斗](https://larashero3-dotcom.github.io/lieflat-charts/templates/reports/report-06.zh.html#converge) | 实页重播中，48 条线逐批到真实主题；漏斗按层出现，右边全程转化先可读。迁移时可先给结果，再把过程按实际层次显形。 | 漏斗间示意线每层固定根数，不能当人级路径。精确核查须留真实单位、直接标签和稳定端点。 |
| [Heer／Robertson](https://jheer.org/publications/2007-AnimatedTrans-InfoVis.pdf)与 [Gemini²](https://idl.cs.washington.edu/files/2021-Gemini2-VIS.pdf) | 先按类别位移，再换编码几何。筛选再聚合时先处理退出集合，再移动保留对象。新旧范围应在换态时明确。 | 同名、不同分母、缺报或不同单位不擅自建立对象对应。对比动作分段后检查不交叠、不误读。 |
| [The Pudding 编辑指南](https://pudding.cool/process/how-to-make-dope-shit-part-3/)与 [Film or Digital?](https://pudding.cool/2018/08/filmordigital/) | 各段可以独立到达。同图有递进关系才揭示下一层，独立论点用新图。实开作者作品并检索导演后才显示所选路径。 | 读者若要同时看两组结果，直接并置更省查找成本。 |
| [IBM Carbon Motion](https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview) | 区分常用控件反馈与需强调的关键转场。控件速度、方向与距离共用规则，减少动态仍可完成相同任务。 | 产品控件的毫秒数是试值。报告主动作按能否说出关系验收。 |

[Robertson 等人的跨期对照研究](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tvcg2008-trendvis.pdf)中，动态散点在所测自助任务更有趣，小多图却更快且更准。下一次迁移可用同数据询问三个任务：找到对象、比出最大差、说明一个对象的来处与落点。按正常速度记答案和用时，再决定该保留多大运动。该研究的具体用时不外推到见数样例。
