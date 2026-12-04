# 经营分布、层级与关系

先定读者要看哪一段分布、哪一个分支或哪一条连接。用原记录 ID、共同尺度和同源读数，把主图、标注和交互接在一起。

| 问题 | 成品入口与字段 |
| --- | --- |
| 总量从渠道分到地区以后，各层占多少 | [旭日图](../examples/specialty-figures/index.html#sunburst)按互斥可加的叶级量分角度。要沿路径对账，选[冰柱图](../examples/structure-density/index.html#icicle)。 |
| 哪些团队经常一起处理事项 | [定量弦图](../examples/specialty-figures/index.html#weighted-chord)用同单位配对量表达双边强度。要看实际去向，可用[流向或网络](decision-atlas.md)。 |
| 门店成本和营收在什么范围一起变 | [散点与双边际频数](../examples/specialty-figures/index.html#marginal-scatter)保留配对关系。[回归与边际密度](../examples/specialty-figures/index.html#regression-marginal)只描述样本。三项以上按需用[散点矩阵](../examples/specialty-figures/index.html#scatter-matrix)。 |
| 哪些批次的质量表现相近 | [聚类热力矩阵](../examples/specialty-figures/index.html#cluster-heatmap)保留原分数。各项同尺度时可按欧氏距离与平均连接聚类，不同量纲先说明标准化。 |
| 一天的哪些时段总是拥堵 | 真实周期用[环形热图](../examples/specialty-figures/index.html#polar-heatmap)。若要逐项精确对照，用[行列合计的时序矩阵](../examples/structure-density/index.html#matrix-totals)。 |
| 哪些地区长时间偏离目标 | 时间轴统一，用[地平线图](../examples/specialty-figures/index.html#horizon)看多组偏差。要投屏读出具体差额，优先[逐期目标偏差](../examples/comparison-patterns/index.html#target-gap)。 |
| 试点提升能否达到推广门槛 | [点区间图](../examples/decision-atlas/index.html#research)同屏给估计值、区间、零线和门槛。区间含义与计算依据随数据提供。 |

## 复杂组合的制作入口

| 读者要做什么 | 数据和样例 |
| --- | --- |
| 复核两组客群重叠，或比较多个渠道的交集 | 同一对象的成员关系。[两组定量维恩](../examples/specialty-figures/index.html#set-pair)看交叠面积，[多组交集矩阵](../examples/specialty-figures/index.html#set-intersections)看每个互斥组合的真实人数。 |
| 看各品牌中大件的归属，或用实物单位比较开店 | [层级圆堆](../examples/specialty-figures/index.html#circle-pack)按面积读规模。实物数量可等量分解时用[图标计数条](../examples/specialty-figures/index.html#unit-bars)。 |
| 找客户评论的主题，再核对频次 | 按同一分词、同义和去重规则统计。[关键词图与精确频次](../examples/specialty-figures/index.html#keyword-counts)允许直接核对排序和真实次数。 |
| 同期核对价格与交易量，或投入与结果 | [量价同轴](../examples/specialty-figures/index.html#price-volume)和[双轨趋势](../examples/specialty-figures/index.html#period-pair)共用日期位置，各用自己的单位。 |
| 定位重复高峰和连续波动 | [日历与趋势](../examples/specialty-figures/index.html#calendar-trend)择日联动，分清无观测与零。 |
| 验工期偏差与进度 | [计划和实际工期](../examples/specialty-figures/index.html#schedule-variance)读完成日差，有依赖与工期再看[关键路径网络](../examples/diagram-atlas/index.html#schedule-network)。 |
| 核对区域覆盖与重点站点 | [点面叠图](../examples/specialty-figures/index.html#site-overlay)按区域率着色、按点位量设符号面积，可沿同一地区核对。 |

## 原始经营记录怎样长成图和版面

1. 用下面的行选出生意问题。先核对对象 ID、出现期间和原始记录能支持哪一步计算，明确缺报及单位。相同来源生成一份派生数据，主标题、图形和点击读数都从它取值。
2. 按证据占用的空间构图。连续日期和工期优先横铺，小规模矩阵与关键读数并列。地图以实际轮廓作主图。门店数、周期数或标签增加时，给主证据扩幅。标题用本次数值重算。
3. 运行 `python scripts/build_specialty_gallery.py input.json output.html --evidence evidence.json`。单个对象可直接出一页。把核数文件留在工作目录，成品只显示有用的标题、图、读数与来源。核对把一项原数据改掉以后，结论、形状和点击读数一起更新。

| 问题 | 原始字段与输出 |
| --- | --- |
| 哪批库存先到期，哪些应收逾期 | 每笔余额、批次或客户、截止日和入库或到期日。[临期](../examples/specialty-figures/index.html#aging-profile) · [库龄](../examples/specialty-figures/index.html#stock-age-profile) · [应收](../examples/specialty-figures/index.html#receivables-profile)。 |
| 哪天会缺货，哪批到货能恢复 | 期初、逐日到货和需求、安全库存和实际截止日。[可用库存](../examples/specialty-figures/index.html#available-inventory)把实绩、预测与缺报分开。 |
| 门店升档、降档、新入和退出多少 | 双期同一门店 ID 及有序档位。[状态迁移](../examples/specialty-figures/index.html#migration-matrix)逐格联查，false 为范围外，null 为未报。 |
| 工单积压最多卡在哪个阶段 | 同范围期初、新开、结案、取消和净调入，每日阶段快照可选。[工单积压及累计流](../examples/specialty-figures/index.html#work-backlog)复算未结量。有齐全的阶段记录时显示各阶段在办带。 |
| 活跃净增来自首次、回流还是转沉默 | 同口径完整活动历史、各期活跃 ID。[会员生命周期](../examples/specialty-figures/index.html#lifecycle-balance)复算互斥成员与各期净增。 |
| 哪些价格和销量达到利润线 | 单价选项、销量选项、单位变动成本、固定成本、利润目标。[情景矩阵](../examples/specialty-figures/index.html#scenario-grid)逐格按同一公式算。 |
| 哪些站点在通行范围内 | 真实出发点、同一出行方式的预先计算轮廓、站点坐标。[商圈等时圈](../examples/specialty-figures/index.html#catchment-map)本地统计覆盖。 |
| 逐项核对两期原值 | 对象和两期同口径度量，用[精确对账表](../examples/question-figure/exact-lookup.html)的输入。复用 `fromQuestion` 和 `intent:"lookup"`。 |

可复算的数据变换参考 [Microsoft Data Formulator](https://www.microsoft.com/en-us/research/blog/data-formulator-exploring-how-ai-can-help-analysts-create-rich-data-visualizations/) 的做法。每次比较候选时保留共同的来源和计算口径，再按图的比例、文字长度和阅读顺序定整页布局。

## 换数据

在技能目录用 `python scripts/build_specialty_gallery.py input.json output.html` 生成独立 HTML。按[输入示例](../examples/specialty-figures/source.json)保留单位、对象名和来源，替换合成数据。

地图接入实际边界及区域 ID，用[底图、色阶与符号](geospatial-maps.md#联动地图)处理定位。交互变动时保留参照和源单位。先在原尺寸检查主图与读数，再试选中、清除、减少动态和 SVG 下载。
