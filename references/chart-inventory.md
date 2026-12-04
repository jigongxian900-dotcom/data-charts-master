# 图表与组合选型索引

主索引沿用 AntV 的九类数据关系，每种图按主要用途归入一类。KPI、迷你图、复杂图和组合图是制作形式，可在网页目录中横向筛选。

[浏览可搜索的图表目录](../catalog.html#inventory) · [业务选图规则](chart-catalog.md) · [生成新组合](composition-reasoning.md)

## 按业务问题找图

| 读者要判断什么 | 数据条件 | 可打开的示例 |
| --- | --- | --- |
| 先看哪些经营指标 | 每个数带期间和单位。有可比历史、目标或分母时，再配相应的小图。 | [独立大数卡](../examples/kpi-brief/overview.html) · [读数与趋势卡](../examples/dashboard-atlas/atlas.html#kpi-spark) · [同期与上期对照卡](../examples/dashboard-atlas/atlas.html#kpi-compare) · [阈值与达标卡](../examples/report-kpis/market.html) · [分子分母卡](../examples/report-kpis/states.html) |
| 谁更高，前后差多少 | 完整非负的两期原量可并列；同对象怎么移动看端点连线，先找净增净减看共零线。原值核对用对齐表。 | [同表比三种画法](../examples/question-figure/paired-readings.html) · [零基条形图](../examples/dashboard-atlas/atlas.html#rankedbar) · [分组柱图](../examples/dashboard-atlas/atlas.html#grouped-bars) · [成对位置图](../examples/dashboard-atlas/atlas.html#dumbbell) · [蝴蝶图](../examples/dashboard-atlas/atlas.html#butterfly) · [图标计数条](../examples/specialty-figures/index.html#unit-bars) |
| 何时转向，是否持续 | 沿真实时间排列。同比需要相同窗口，缺报要留断点。 | [折线图](../examples/dashboard-atlas/atlas.html#line) · [共享尺小多图](../examples/dashboard-atlas/atlas.html#smallmultiples) · [原值与同基期指数](../examples/comparison-patterns/index.html#index-compare) · [状态条码](../examples/comparison-patterns/index.html#status-strip) · [投入与结果双轨趋势](../examples/specialty-figures/index.html#period-pair) · [K 线与成交量](../examples/specialty-figures/index.html#price-volume) · [日历热力与连续趋势](../examples/specialty-figures/index.html#calendar-trend) |
| 离目标或预警线还有多远 | 使用同期目标或经核实的阈值。预测区间与已发生的实绩分开。 | [子弹图](../examples/dashboard-atlas/atlas.html#bullet) · [单目标达成弧](../examples/dashboard-atlas/atlas.html#attainment-ring) · [逐期实际与偏差](../examples/comparison-patterns/index.html#target-gap) · [实绩与预测区间](../examples/dashboard-atlas/atlas.html#actual-forecast) · [试点效果区间图](../examples/dashboard-atlas/atlas.html#forest) |
| 哪一块占得多 | 分项要互斥并能对上总体。跨期要同时交代总体变化。 | [同表看份额与分母](../examples/expressive-forms/index.html) · [饼图与构成环](../examples/dashboard-atlas/atlas.html#donut) · [比例堆叠](../examples/dashboard-atlas/atlas.html#percentstack) · [矩形树图](../examples/dashboard-atlas/atlas.html#treemap) · [冰柱图](../examples/structure-density/index.html#icicle) · [规模柱与占比线](../examples/report-kpis/market.html#volume-share) · [层级圆堆](../examples/specialty-figures/index.html#circle-pack) |
| 谁拉动，谁拖累 | 看分项大小用共零线条形。能从期初对到期末时，才用瀑布接起来。 | [零基条形图](../examples/dashboard-atlas/atlas.html#rankedbar) · [增减瀑布图](../examples/dashboard-atlas/atlas.html#waterfall) · [构成与组内变化解释桥](../examples/evidence-bridge/index.html) · [指标分解树](../examples/dashboard-atlas/atlas.html#arithmetic-tree) |
| 多数门店怎样，长尾多长 | 按真实记录比较。各组用同一尺度和统计定义，样本量随图给出。 | [直方图](../examples/dashboard-atlas/atlas.html#histogram) · [箱线图](../examples/dashboard-atlas/atlas.html#box) · [蜂群点图](../examples/distribution-and-network/swarm.html#flipper-length) · [经验累计分布](../examples/dashboard-atlas/atlas.html#ecdf) |
| 哪些因素一起变 | 配对在同一个对象与期间。点太密时用固定分箱。因果另找证据。 | [散点图](../examples/dashboard-atlas/atlas.html#scatter) · [散点与双边际频数](../examples/specialty-figures/index.html#marginal-scatter) · [六边形分箱](../examples/structure-density/index.html#hexbin) · [时序矩阵与边际合计](../examples/structure-density/index.html#matrix-totals) · [多组交集矩阵](../examples/specialty-figures/index.html#set-intersections) · [关键词图与精确频次](../examples/specialty-figures/index.html#keyword-counts) |
| 哪期新客更容易留下 | 按入组后经过的时间对齐。未成熟、缺报和实测零分别显示。 | [分群留存曲线](../examples/dashboard-atlas/atlas.html#retention-curves) · [同期群三角](../examples/dashboard-atlas/atlas.html#cohort-triangle) · [会员活跃净增与生命周期](../examples/specialty-figures/index.html#lifecycle-balance) · [双期状态迁移矩阵](../examples/specialty-figures/index.html#migration-matrix) |
| 卡在哪一步，又去了哪 | 同批次看漏斗，有实测边和流量看流带，有责任或真实连接看流程与网络。 | [同批漏斗](../examples/dashboard-atlas/atlas.html#funnel) · [定量流带](../examples/dashboard-atlas/atlas.html#sankey) · [逐条归属轨迹](../examples/common-charts/trace.html) · [泳道图](../examples/dashboard-atlas/atlas.html#swimlane) · [关系网络](../examples/distribution-and-network/dependencies.html) · [服务蓝图](../examples/diagram-atlas/index.html#blueprint) · [工单积压与阶段累计流](../examples/specialty-figures/index.html#work-backlog) |
| 哪里最需要覆盖 | 用真实边界作底图。区域比例用色阶，总量用面积，方向用实测起终点。 | [分级设色地图](../examples/geospatial/index.html#coverage-rate) · [比例符号地图](../examples/geospatial/story.html#volume) · [双变量分级地图](../examples/geospatial/story.html#both) · [定量地理流向图](../examples/geospatial/story.html#routes) · [区域分级与点位叠图](../examples/specialty-figures/index.html#site-overlay) · [商圈与配送等时圈](../examples/specialty-figures/index.html#catchment-map) |
| 要对账，还要跟踪变化 | 对账给表，查总体模式给图。互相联动时用同一对象、期间和筛选范围。 | [排名与行内趋势](../examples/dashboard-atlas/atlas.html#rank-spark-table) · [规模与利润率](../examples/dashboard-atlas/atlas.html#margin-scale) · [时序矩阵与边际合计](../examples/structure-density/index.html#matrix-totals) · [经营看板组合](../examples/dashboard-atlas/atlas.html#operating-overview) · [两期精确对账表](../examples/question-figure/exact-lookup.html) |
| 项目会晚几天 | 同一日轴比计划与已完成日期，关键路径另用真实依赖确认。 | [甘特图](../examples/diagram-atlas/index.html#gantt) · [计划与实际工期对照](../examples/specialty-figures/index.html#schedule-variance) · [项目关键路径网络](../examples/diagram-atlas/index.html#schedule-network) · [需求与验收追踪矩阵](../examples/diagram-atlas/index.html#requirement-traceability) |
| 库存和回款哪一块需要处理 | 用批次和截止日核库龄、临期或账龄。预计可用量由期初、到货与需求重算。 | [库龄、临期与应收账龄](../examples/specialty-figures/index.html#aging-profile) · [可用库存与补货时间轴](../examples/specialty-figures/index.html#available-inventory) |
| 价格和销量怎样组合才达标 | 用同一利润公式逐格计算，保留假设和共同目标线。 | [双变量利润情景矩阵](../examples/specialty-figures/index.html#scenario-grid) |

## 比较

谁更高，差多少，谁推动了变化

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 独立大数卡 | 本期值、单位、期间与范围清楚。适用于只需看当前读数的指标。 | [独立大数卡](../examples/kpi-brief/overview.html) · [主次指标带](../examples/figure-forms/index.html#milestones) |
| 同期与上期对照卡 | 本期、上期、同期范围可比；百分比、百分点和绝对差分别计算。 | [同期与上期对照卡](../examples/dashboard-atlas/atlas.html#kpi-compare) |
| 迷你两期条 | 同单位两项原量，适合在大数下就地读基期差，两个原值都显示。 | [迷你两期条](../examples/report-kpis/final.html) |
| 零基条形图 | 同单位的类别量或有符号差额。长名称用横条，少量有序类别用竖柱。 | [零基条形图](../examples/dashboard-atlas/atlas.html#rankedbar) |
| 分组柱图 | 少量对象和少量系列，同一度量、同一零基线。 | [分组柱图](../examples/dashboard-atlas/atlas.html#grouped-bars) · [同表比原量、移动与净差](../examples/question-figure/paired-readings.html) |
| 位置点图 | 一组可比观测，点的位置读数，适合看窄幅差异。 | [位置点图](../examples/dashboard-atlas/atlas.html#dot) |
| 成对位置图 | 同对象的两期或两种测量，共尺保留两端。按对象读差用哑铃，按两期读走向用斜率。 | [成对位置图](../examples/dashboard-atlas/atlas.html#dumbbell) · [斜率图](../examples/dashboard-atlas/atlas.html#slope) · [同表比原量、移动与净差](../examples/question-figure/paired-readings.html) |
| 蝴蝶图 | 互相对应的两组量，共用行和数轴，读左右相对大小。 | [蝴蝶图](../examples/dashboard-atlas/atlas.html#butterfly) |
| 绝对量堆叠 | 每个对象都有互斥可加的构成；读总量及各分项。 | [绝对量堆叠](../examples/dashboard-atlas/atlas.html#stacked) |
| 环形分组柱 | 各组同尺度非负数，径向长度编码读数，角宽等分，组内并列比较。 | [环形分组柱](../examples/specialty-figures/index.html#grouped-radial-bar) |
| 雷达图 | 少量共同定义、同向且同范围的指标；看轮廓，精确值另直标。 | [雷达图](../examples/diagram-atlas/index.html#radar) |
| 增减瀑布图 | 可加的分项把起点推到终点，起止总柱从零起，解释正负抵消。 | [增减瀑布图](../examples/dashboard-atlas/atlas.html#waterfall) |
| 逐期实际与偏差 | 同期目标，差值可按期复算。差值用零线，缺报不猜成达标。 | [逐期实际与偏差](../examples/comparison-patterns/index.html#target-gap) |
| 帕累托组合 | 可加类别数量，从大到小排；柱读原量，累计线读覆盖份额。 | [帕累托组合](../examples/dashboard-atlas/atlas.html#pareto) |
| 构成与组内变化解释桥 | 有各组样本分母和组内率。给出固定权重，分项可代数回加。 | [构成与组内变化解释桥](../examples/evidence-bridge/index.html) |
| 规模与利润率 | 同一对象有绝对规模和对应率；比较规模和效率时各有自己的刻度。 | [规模与利润率](../examples/dashboard-atlas/atlas.html#margin-scale) |
| 排名与行内趋势 | 同对象的当期排名及同口径可比时段，迷你线接着行名读。 | [排名与行内趋势](../examples/dashboard-atlas/atlas.html#rank-spark-table) |
| 指标分解树 | 父子是可核对的确定运算，公式和单位保持一致。 | [指标分解树](../examples/dashboard-atlas/atlas.html#arithmetic-tree) |
| 经营看板组合 | 同范围的关键结果、变化、驱动与证据，标题和图表随筛选一起变。 | [经营看板组合](../examples/dashboard-atlas/atlas.html#operating-overview) |
| 图标计数条 | 每个图形对应固定整数单位。用相同符号和单元尺度比较多期或多组实物数量。 | [图标计数条](../examples/specialty-figures/index.html#unit-bars) |
| 关键词图与精确频次 | 同一语料和统一分词规则得到真实次数。词图读主题，右侧按精确次数排序。 | [关键词图与精确频次](../examples/specialty-figures/index.html#keyword-counts) |
| 加权决策矩阵 | 有候选、逐项评分尺度与明确权重。用行对齐总分和分项结果，保留权重来源。 | [加权决策矩阵](../examples/diagram-atlas/index.html#decision-matrix) |
| 双变量利润情景矩阵 | 从同一利润公式逐格计算两项假设。用共同目标线标示达标组合，保留各格原值。 | [双变量利润情景矩阵](../examples/specialty-figures/index.html#scenario-grid) |
| 两期精确对账表 | 保留同一对象的两期原值、差额和缺报说明。读者需要找精确数或逐行核对时使用。 | [两期精确对账表](../examples/question-figure/exact-lookup.html) |

## 分布

样本在哪里集中，长尾和例外在哪里

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 直方图 | 逐条观测或有边界的原始分箱。箱宽不等时，柱面积代表频数。 | [直方图](../examples/dashboard-atlas/atlas.html#histogram) |
| 箱线图 | 比较分组的样本分布，说明分位数、须和离群点规则。 | [箱线图](../examples/dashboard-atlas/atlas.html#box) |
| 蜂群点图 | 一条观测一个点。共用纵尺，同组横向避让，可查原值。 | [蜂群点图](../examples/distribution-and-network/swarm.html#flipper-length) · [逐记录点阵](../examples/figure-forms/index.html#field) |
| 经验累计分布 | 各组有原始观测，使用阶梯累计；按各自有效样本量归一。 | [经验累计分布](../examples/dashboard-atlas/atlas.html#ecdf) |
| 山脊分布 | 多个组的连续分布，共用横轴和估计规则；避免遮掉峰与尾。 | [山脊分布](../examples/dashboard-atlas/atlas.html#ridgeline) |
| 六边形分箱 | 大量真实配对点重叠；固定同一分箱网格及数值域。 | [六边形分箱](../examples/structure-density/index.html#hexbin) |
| 热力矩阵 | 两项离散维度及单元格读数，矩阵零值和缺报分开。 | [热力矩阵](../examples/dashboard-atlas/atlas.html#heatmap) |
| 发散李克特图 | 共同有序量表；中立和缺答分别处理，显示样本数。 | [发散李克特图](../examples/dashboard-atlas/atlas.html#likert) |
| 风玫瑰图 | 真实方位与风速档，固定分档、方向起点和统计分母。 | [风玫瑰图](../examples/figure-forms/index.html#wind) |
| 迷你计数刻痕 | 少量真实的整数对象；每一笔对应一项，够空间时才用。 | [迷你计数刻痕](../examples/report-kpis/states.html) |
| 时序矩阵与边际合计 | 纵横两个维度，可加的单元格量值和覆盖范围。由格子追查合计与异常。 | [时序矩阵与边际合计](../examples/structure-density/index.html#matrix-totals) |
| 库龄、临期与应收账龄 | 逐笔未结余额或当前在库批次，先定截止日和日期口径，再按金额分桶，缺日期单列。 | [库龄、临期与应收账龄](../examples/specialty-figures/index.html#aging-profile) · [库存库龄](../examples/specialty-figures/index.html#stock-age-profile) · [应收账龄](../examples/specialty-figures/index.html#receivables-profile) |

## 流程

沿哪一步推进，由谁经手，最后去了哪里

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 同批漏斗 | 同批对象、去重、阶段分母，归因流失须能核对这些对象。 | [同批漏斗](../examples/dashboard-atlas/atlas.html#funnel) · [同批余量漏斗](../examples/figure-forms/index.html#funnel) |
| 定量流带 | 有真实连接边和量。对每个节点验带宽守恒，缺去向单列。 | [定量流带](../examples/dashboard-atlas/atlas.html#sankey) · [双侧定量流带](../examples/figure-forms/index.html#flow) |
| 逐条归属轨迹 | 逐条记录与已知归属，线对应真实一条记录，可停在单条核对。 | [逐条归属轨迹](../examples/common-charts/trace.html) |
| 流程图 | 有明确状态或步骤及允许的转移；规则关系可与实际计数分开。 | [流程图](../examples/dashboard-atlas/atlas.html#process) |
| 泳道图 | 有阶段顺序、任务归属及跨岗交接。 | [泳道图](../examples/dashboard-atlas/atlas.html#swimlane) |
| 流程规则与实际路径 | 有规则、角色和真实穿过各步的对象。规则和观测各自清楚。 | [流程规则与实际路径](../examples/workflow/index.html) |
| 服务蓝图 | 同一阶段有客户动作、前台接触和后台支持。明确责任与可见分界。 | [服务蓝图](../examples/diagram-atlas/index.html#blueprint) |
| 顾客旅程图 | 按真实阶段归纳任务、接触点和证据。只有实际调研支持时才画情绪或满意度。 | [顾客旅程图](../examples/diagram-atlas/index.html#journey) |
| 文件流转规程图 | 每个文件有提交人、处理动作和下一责任。路径来自实际规程或记录。 | [文件流转规程图](../examples/diagram-atlas/index.html#procedure-chart) |
| 工单积压与阶段累计流 | 按期初余额、新开、完工、取消和净调入对账。阶段快照齐全时呈现各状态积压。 | [工单积压与阶段累计流](../examples/specialty-figures/index.html#work-backlog) |

## 地图

位置、范围、覆盖和去向是否改变判断

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 分级设色地图 | 可核对的地区边界及率或密度。同一量度用同一分级阈值。 | [分级设色地图](../examples/geospatial/index.html#coverage-rate) |
| 比例符号地图 | 可核对的点位和非负总量，符号面积成比例。 | [比例符号地图](../examples/geospatial/story.html#volume) |
| 区域分级与点位叠图 | 区域率须有分母和边界，点位需要稳定 ID 和有效经纬度。色阶读区域率，符号面积读点位规模。 | [区域分级与点位叠图](../examples/specialty-figures/index.html#site-overlay) |
| 双变量分级地图 | 同一地理 ID 有两项实测数，各自固定分档；联合图例区分组合，缺一项单独标记。 | [双变量分级地图](../examples/geospatial/story.html#both) |
| 定量地理流向图 | 实测起点、终点、方向与正流量；线宽对应流量。没有坐标轨迹时用区域代表点。 | [定量地理流向图](../examples/geospatial/story.html#routes) |
| 格网地图 | 地区 ID 可稳定映射到格子。每区一格，优先保证易读和可辨。 | [格网地图](../examples/dashboard-atlas/atlas.html#cartogram) |
| 商圈与配送等时圈 | 提供同一出发点、通行方式和路网轮廓。将带坐标的站点分到最先可达的时间圈。 | [商圈与配送等时圈](../examples/specialty-figures/index.html#catchment-map) |

## 占比

总量怎么拆，每部分占哪个整体

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 饼图与构成环 | 单个有效总量和少量互斥分项；读整体份额，直标数值。 | [饼图与构成环](../examples/dashboard-atlas/atlas.html#donut) · [薄环构成](../examples/figure-forms/index.html#ring) |
| 比例堆叠 | 每组分母已知且各自闭合；同一 0–100% 尺比较结构。 | [比例堆叠](../examples/dashboard-atlas/atlas.html#percentstack) |
| 方格构成图 | 已知分子和分母。说明每格代表人数，或说明归一化后的比例单位。 | [方格构成图](../examples/dashboard-atlas/atlas.html#waffle) · [小比例人数图](../examples/figure-forms/index.html#counted-share) |
| 分子分母卡 | 分项确实属于总体；从分项与总量复算份额并保留原值。 | [分子分母卡](../examples/report-kpis/states.html) |
| 迷你比例带 | 一项占已知总体；按 0–100% 绘制并直标原分子和分母。 | [迷你比例带](../examples/report-kpis/states.html) |
| 矩形树图 | 互斥、可加的非负叶级值和父子关系。以面积读份额。 | [矩形树图](../examples/dashboard-atlas/atlas.html#treemap) · [计数面积拼版](../examples/figure-forms/index.html#tiles) |
| 多层旭日图 | 互斥的正权重叶节点，内外环共享父层角域；看层级归属及总体份额。 | [多层旭日图](../examples/specialty-figures/index.html#sunburst) |
| 冰柱图 | 多级父子归属可守恒；同一层按长度对比，支持逐层找贡献。 | [冰柱图](../examples/structure-density/index.html#icicle) |
| 层级圆堆 | 互斥的正数叶项。叶圆面积编码实际量，外轮廓标归属。需要准确比较相近的量时用条形图。 | [层级圆堆](../examples/specialty-figures/index.html#circle-pack) |
| 双变量扇区 | 指标可拆为份额与强度。角度和着墨面积各承担可复算的数量。 | [双变量扇区](../examples/figure-forms/index.html#weighted-sector) |
| 马赛克矩形图 | 两维交叉总量；组宽表示组规模，组内分段面积代表联合数量。 | [马赛克矩形图](../examples/dashboard-atlas/atlas.html#marimekko) |
| 规模柱与占比线 | 各期子集和总体可核对。共用时间轴，量与占比各有单位和参照。 | [规模柱与占比线](../examples/report-kpis/market.html#volume-share) |

## 区间

离目标多远，哪些值落在界限以内

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 子弹图 | 同单位下比较实际、目标与有依据的区间。比较多对象时对齐量尺。 | [子弹图](../examples/dashboard-atlas/atlas.html#bullet) · [多指标子弹组](../examples/dashboard-atlas/atlas.html#multi-bullet) |
| 单目标达成弧 | 同单位实际和正目标，或单比例。超额时显示原数，留出合理量程。 | [单目标达成弧](../examples/dashboard-atlas/atlas.html#attainment-ring) · [径向达成刻度](../examples/dashboard-atlas/atlas.html#radial-progress) · [留口达成弧](../examples/figure-forms/index.html#meter) |
| 阈值与达标卡 | 当前值、对照阈值和业务方向已知。状态文字和数值一起读。 | [阈值与达标卡](../examples/report-kpis/market.html) |
| KPI 目标趋势卡 | 实际与目标都有可对齐的期间和单位，终点与目标差直接显示。 | [KPI 目标趋势卡](../examples/dashboard-atlas/atlas.html#kpi-target-trend) |
| 迷你目标条 | 单项实际对明确的阈值；目标短刻和实际条共享尺度，贴单位。 | [迷你目标条](../examples/report-kpis/market.html) |
| 试点效果区间图 | 对照口径一致的效果估计、区间和样本。零线与推广门槛分别标明。 | [试点效果区间图](../examples/dashboard-atlas/atlas.html#forest) |
| 实绩与预测区间 | 实际终点、预测起点与情景界限明确，未来区间单独区分。 | [实绩与预测区间](../examples/dashboard-atlas/atlas.html#actual-forecast) |
| 趋势与控制界限 | 同口径时序和可解释的控制界限，必要时标注过程变更。 | [趋势与控制界限](../examples/dashboard-atlas/atlas.html#control-chart) |

## 关联

哪些量同向，哪些对象相连或同时出现

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 散点图 | 每个对象有两项配对数值，可对齐到共同坐标。 | [散点图](../examples/dashboard-atlas/atlas.html#scatter) |
| 气泡散点图 | 配对的两项坐标加上第三项非负规模，圆面积与规模成正比。 | [气泡散点图](../examples/dashboard-atlas/atlas.html#bubble) |
| 定量四象限 | 两项配对坐标和有来源的两条阈值。额外规模可用面积编码。 | [定量四象限](../examples/dashboard-atlas/atlas.html#quadrant-layered) |
| 散点与双边际频数 | 每行的两项数可配对，主图看关系，边际频数单独看量值的分布。 | [散点与双边际频数](../examples/specialty-figures/index.html#marginal-scatter) |
| 散点回归与双边际密度 | 同批配对值可画样本拟合，边际密度报告估计方法。拟合只支持样本内描述。 | [散点回归与双边际密度](../examples/specialty-figures/index.html#regression-marginal) |
| 散点矩阵 | 同一批样本每行对齐多项连续特征，逐对比较关系和单项分布。 | [散点矩阵](../examples/specialty-figures/index.html#scatter-matrix) |
| 聚类树与热力矩阵 | 行列各有同尺度数值向量，明确距离与连接算法，再依树叶排序。 | [聚类树与热力矩阵](../examples/specialty-figures/index.html#cluster-heatmap) |
| 平行坐标 | 同对象有多维可对齐值；明示每根轴的单位和归一化规则。 | [平行坐标](../examples/dashboard-atlas/atlas.html#parallel-coordinates) |
| 轨迹散点 | 同对象在连续时点的双变量配对；标转向和时间，缺项断开。 | [轨迹散点](../examples/dashboard-atlas/atlas.html#connected-scatter) |
| 定量弦图 | 同一单位的双边成对数量，外弧按组内全部关系，连接带按配对量。 | [定量弦图](../examples/specialty-figures/index.html#weighted-chord) |
| 关系网络 | 有稳定节点与真实边。可按箭头看直接上游下游，或查无向关联。 | [关系网络](../examples/distribution-and-network/dependencies.html) · [依赖弧图](../examples/diagram-atlas/index.html#arc-diagram) · [树状归属](../examples/diagram-atlas/index.html#tree) |
| 多组交集矩阵 | 同一批对象有稳定 ID 和完整成员关系。按互斥交集统计，保留同时未进入各组的对象。 | [多组交集矩阵](../examples/specialty-figures/index.html#set-intersections) · [两组定量维恩](../examples/specialty-figures/index.html#set-pair) |
| 同对象换轴追踪 | 稳定对象 ID；不同投影所需维度各有原值，切换时保留选中对象。 | [同对象换轴追踪](../examples/axis-transition/index.html) |
| 需求与验收追踪矩阵 | 需求、实现和验收记录以 ID 关联。保留缺少验收或无证据的格子。 | [需求与验收追踪矩阵](../examples/diagram-atlas/index.html#requirement-traceability) |
| 双期状态迁移矩阵 | 按稳定对象 ID 连接两期档位，升档、降档、新入、退出和缺报分别计数。 | [双期状态迁移矩阵](../examples/specialty-figures/index.html#migration-matrix) |

## 时间

什么时候发生，工期如何排，某个周期内哪里集中

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 甘特图 | 任务、起止日期与计划或实际状态；未完任务标明观察截止。 | [甘特图](../examples/diagram-atlas/index.html#gantt) |
| 计划与实际工期对照 | 每项都有计划起止日，有实绩时记录实际起止日。按共同日期对齐，直接标完成日差。 | [计划与实际工期对照](../examples/specialty-figures/index.html#schedule-variance) |
| 项目关键路径网络 | 输入任务、工期和真实前置关系。核对无环，并区分关键路径与有余量的任务。 | [项目关键路径网络](../examples/diagram-atlas/index.html#schedule-network) |
| 上线时间扇 | 对象有可核实的上线时间与可加规模，位置/面积分别承担两项信息。 | [上线时间扇](../examples/common-charts/fan.html) |
| 24 小时事件环 | 每项真实记录有同一时区的时刻。角度读时钟时间，复核重复事件。 | [24 小时事件环](../examples/common-charts/clock.html) |
| 等角玫瑰图 | 等宽周期区间的观测量；按扇区面积编码强弱。 | [等角玫瑰图](../examples/figure-forms/index.html#rose) · [时点玫瑰](../examples/figure-forms/index.html#clock) |
| 日历热力图 | 实际日期及日级值。同一日历槽位，日期缺报可见。 | [日历热力图](../examples/dashboard-atlas/atlas.html#calendar) |
| 日历热力与连续趋势 | 带日期的经营量。按自然日保留缺报，日历查重复规律，折线看连续变化。 | [日历热力与连续趋势](../examples/specialty-figures/index.html#calendar-trend) |
| 环形热力图 | 角度是确实有周期的有序维度，圈层是比较对象；颜色读值，缺报单列。 | [环形热力图](../examples/specialty-figures/index.html#polar-heatmap) |
| 迷你事件带 | 少量有时间戳的离散事件，位置按时距。保留观测起止。 | [迷你事件带](../examples/report-kpis/final.html) |
| 状态条码 | 等间隔日期、状态阈值和观测完整性；达标、未达标与缺报分开。 | [状态条码](../examples/comparison-patterns/index.html#status-strip) |
| 表内热度条 | 少量等粒度同单位的有序位置，色阶固定；原值在本行可读。 | [表内热度条](../examples/structure-density/index.html#matrix-totals) |

## 趋势

一个读数随时间怎么变，何时转折或换位

| 图型 | 读法与数据条件 | 样例 |
| --- | --- | --- |
| 折线图 | 按真实时距排序的连续观测；多序列共单位，缺报处断线。 | [折线图](../examples/dashboard-atlas/atlas.html#line) |
| 面积图 | 同单位非负连续量，面积从零起，适合读规模随时间变化。 | [面积图](../examples/dashboard-atlas/atlas.html#area) |
| 读数与趋势卡 | 最后一期的读数配可比时段轨迹。连续水平选迷你线，离散期间量选迷你柱。 | [读数与趋势卡](../examples/dashboard-atlas/atlas.html#kpi-spark) |
| 迷你折线 | 短时序的形状、转折和末期；留起止日期，缺报断开。 | [迷你折线](../examples/report-kpis/retail.html) |
| 迷你柱 | 离散期间的量。正负偏差共零，实测零与缺报各保留符号。 | [迷你柱](../examples/report-kpis/market.html) |
| 名次轨迹 | 同批对象有连续报告期；缺报、并列与真实零分开。 | [名次轨迹](../examples/dashboard-atlas/atlas.html#bump) |
| 开高低收图 | 每期有开、高、低、收，数值有一致单位且满足高低边界。 | [开高低收图](../examples/common-charts/candles.html) |
| K 线与成交量 | 统一交易期，开高低收和成交量逐期对齐。上图看价格，下图看量，并查同一期原值。 | [K 线与成交量](../examples/specialty-figures/index.html#price-volume) |
| 堆叠面积图 | 按真实时间排序的完整互斥系列。零基读总量，居中河流形读组间波动。 | [堆叠面积图](../examples/common-charts/stream.html) |
| 地平线图 | 多组同尺度时序偏差共享折叠带宽，色相标方向、深浅标幅度。 | [地平线图](../examples/specialty-figures/index.html#horizon) |
| 共享尺小多图 | 同类对象、同轴域和顺序。分面留足图幅，季节比较先对齐季节位置。 | [共享尺小多图](../examples/dashboard-atlas/atlas.html#smallmultiples) · [季节性小多图](../examples/dashboard-atlas/atlas.html#seasonal-smallmultiples) · [同构柱图](../examples/figure-forms/index.html#same-periods) |
| 实际与目标轨迹 | 每期都能对齐实际和目标，两者单位相同；目标不插补。 | [实际与目标轨迹](../examples/dashboard-atlas/atlas.html#actual-target) |
| 累计实绩与计划 | 相同起算点、期间和单位，可加的期间量与累计计划。 | [累计实绩与计划](../examples/dashboard-atlas/atlas.html#cumulative-plan) |
| 原值与同基期指数 | 有正的同一基期；各组自己的基值为 100，保留独立原量和单位。 | [原值与同基期指数](../examples/comparison-patterns/index.html#index-compare) |
| 区间轨迹与端点对照 | 有真实时间戳与观测，用两个有效点回答指定时窗内怎样变。 | [区间轨迹与端点对照](../examples/time-window/g17.html) |
| 状态阶梯与观测点 | 有状态生效范围和带日期的独立观测，在正确的状态区间上比较。 | [状态阶梯与观测点](../examples/variants/index.html#chart-1) |
| 同期群三角 | 随入组后的月龄对齐；分别说明未成熟、缺报和实际为零。 | [同期群三角](../examples/dashboard-atlas/atlas.html#cohort-triangle) |
| 分群留存曲线 | 批次和月龄一致、各期分母可查。比较共同成熟窗口。 | [分群留存曲线](../examples/dashboard-atlas/atlas.html#retention-curves) |
| 投入与结果双轨趋势 | 两个指标有相同的真实日期，各写单位和刻度。选择一期同时读两项，缺报保留断点。 | [投入与结果双轨趋势](../examples/specialty-figures/index.html#period-pair) |
| 可用库存与补货时间轴 | 由期初库存、逐日到货和需求重算。区分实绩与预计，保留安全库存和已知下穿日期。 | [可用库存与补货时间轴](../examples/specialty-figures/index.html#available-inventory) |
| 会员活跃净增与生命周期 | 同口径活动记录按稳定成员 ID 去重。首次活跃、持续活跃、回流、转沉默分别计数，与活跃净增对平。 | [会员活跃净增与生命周期](../examples/specialty-figures/index.html#lifecycle-balance) |
