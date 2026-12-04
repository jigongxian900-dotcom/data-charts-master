# Tableau案例的可借之处

2026-11-12研究实际图面后提炼。以下是具体默认状态的观察，不是对作品全部交互、手机或统计口径的认证。作品认可身份与借鉴价值分开记录。

| 具体来源 | 借鉴 | 不能直接照搬 |
|---|---|---|
| [Super Sample Superstore](https://www.tableau.com/data-insights/dashboard-showcase/superstore)；[实际图](https://public.tableau.com/views/SuperSampleSuperstore/SuperDescriptive?:showVizHome=no) | 同一指标的当前值、比较、趋势和区域分组沿同宽列阅读；当前深色、历史浅色 | 看到的细线是Prior Period，不是目标；区域选择不是主要问题时不必加地图 |
| [Big Numbers KPI Dashboard](https://public.tableau.com/views/BigNumbersKPIDashboard/SalesKPIDashboard?:showVizHome=no) | 大值与变化量邻近，当前线与历史面积双重区分 | 不因标题标签就称获奖；百分比与百分点仍须明确，不照搬省略单位 |
| [Airline Alliance](https://public.tableau.com/views/AirlineAllianceActivityDashboard/AlliancePage?:showVizHome=no)；[官方VOTD介绍](https://www.tableau.com/data-insights/dashboard-showcase) | KPI—12期趋势—同类分组的同一行阅读链；多指标同行比较 | 官方已说明是虚构联盟，不能当真实经营成果；vs PM不是目标，密集桌面页不能整体压成手机小字 |
| [Finance Dashboard](https://public.tableau.com/views/FinanceDashboard_17885229519660/Dashboard1?:showVizHome=no)；[官方分类页](https://public.tableau.com/app/discover/business-dashboards) | 实际目标对比采用相邻标注与共享尺度，颜色重点克制 | 构成环不能当目标达成环；官方分类收录不等于VOTD，雷达也不是多指标默认首选 |
| [官方精选作品集](https://www.tableau.com/data-insights/dashboard-showcase)中的Shipping KPIs、Telecommunications、Customer Satisfaction、Sales Commission | 紧凑KPI与分解图建立不同密度，比较线、区间与类别身份分工 | 只看到官方预览的部分不能声称交互已验；两侧不同单位的并列图不能当共同轴蝴蝶图 |

## 采用到新图的六条规则

1. 当前值、同比/环比、趋势、分组贡献连成阅读链，保留各自单位与比较期间。
2. 品牌重点色与有利/不利状态分开，历史基线降低强调但仍可读。
3. 每条基准线写清是目标、上期还是去年，不因线长得一样就混称。
4. 单项达成环交代实际、目标、率与超额；多对象精确比较优先排序子弹或条形。
5. 蝴蝶两侧同单位同尺度，类目居中、绝对值与差值可查；不把布局负坐标说成负值。
6. 组合页按问题组织，手机重排成连续阅读链，图表筛选和KPI分母共享状态。

## 2026-11-19 从图鉴到制作

核对了五份作者公开图面的默认状态。链接保留作教学来源。以下做法已有见数实现或明确的制作路由。

| 原作与当次看到的图面 | 见数采用在哪里 |
|---|---|
| [Andy Kriebel《Visual Vocabulary》](https://public.tableau.com/app/profile/andy.kriebel/viz/VisualVocabulary/VisualVocabulary) 把偏离、排名和大小分成不同关系，偏离围绕目标或零展开 | 单期问差多少用子弹或哑铃。逐期问哪几段漏目标改用零基线的逐期偏差，同时给各期原值和目标。 |
| [Kevin Flerlage《The Tableau Chart Catalog》](https://public.tableau.com/app/profile/kevin.flerlage/viz/TheTableauChartCatalog/TableauChartExamples) 收录指数、点带、嵌套柱及胜负条码；目录缩图连到具体作品 | 把共享基期指数和达标条码做成新实页；把已有蜂群连接到目录。嵌套柱用在前后同尺度且可辨相遮的场景；目标用刻线更直接时走子弹图。 |
| [Thiago Lima《Data Visualization Best Practices Handbook》](https://public.tableau.com/app/profile/mlima.thiago/viz/DataVisualizationBestPracticesHandbook/DataVisualizationBestPracticesHandbook) 的同题柱图减去重复刻度，子弹图注明只留参照线的条件，迷你线直标最新水平 | [签收指标简报](../examples/kpi-brief/index.html) 用数字和细线建立层级。只有真实上限或目标使用刻线，正负色只承担有利或不利的变化。 |
| [Gbóláhàn Adébáyò 与 Idris Akilapa《20 Ways to Design Your KPIs》](https://public.tableau.com/app/profile/gbolahan.adebayo/viz/20waystodesignyourKPIs/Dashboard1) 第一版面 1–10 项使用对照线、逐月刻线、分类条、分组迷你趋势等 | 将目标和趋势从互斥改为可组合，把同比和环比紧贴当前值。有分期目标时优先画 [逐期目标偏差](../examples/comparison-patterns/index.html#target-gap)；只有当期目标时单独画当期子弹图。 |
| [Shane Turbeville《The Tableau Chart Guide》](https://public.tableau.com/app/profile/shanetville/viz/TheTableauChartGuide/TableauChartGuide) 把条形的方向与轮廓变体分列，也区分进度、发散条和分组柱 | 轮廓变化继续用[图形表现库](chart-shapes.md)选样；比例、方向或比较关系变化才增加独立图型入口。 |

[Craig Wortman 的条码构造](https://dataplusscience.com/MLBbarcode.html)提供逐事件上下位置。见数加入明确的缺报框和连续区段复算。原作的交互及全部页签不作为本次验证结果。

## 五个业务作品的追加核对

逐张看默认公开图面和已给的旧图鉴，用「新的读者判断、所需数据、可复验操作」筛选增量。公开图面上的按钮和提示只说明入口存在。联动验证记录对应见数实页。

| 业务原作 | 可复用机制及验证边界 |
|---|---|
| [Pradeep Kumar G · Sample Superstore Sales Performance](https://public.tableau.com/app/profile/pradeepkumar.g/viz/SampleSuperstore-SalesPerformance/viz_) | 子类格阵接右侧累计条，保持同一个行键。见数新增[时序矩阵与行列合计](../examples/structure-density/index.html#matrix-totals)，补上列合计和缺报覆盖。原作顶部总范围和比较标签使用不同文字，迁移时逐项注明各自期间。 |
| [Nastengraph · KPI Cards Visual](https://public.tableau.com/app/profile/nastengraph/viz/KPICardsVisual/KPICards) | 先给期间、当前值和比较，再选相符证据。精选末期柱、淡历史和真实基准线；往期原值缺失时给可读的缺失提示。落到[见数看板首屏](../examples/kpi-brief/overview.html)的指标同行。 |
| [Gandes Goldestan · HR Dashboard Overview](https://public.tableau.com/app/profile/gandes.goldestan/viz/HRDashboard_16284874251120/Overview) | 全局范围可见，部门支持下钻到职务。迁移到冰柱时保留路径、绝对值、全局占比和可返回入口。截图无法确认不同人力指标的期间一致。 |
| [Pradeep Kumar G · Web Traffic Cockpit](https://public.tableau.com/app/profile/pradeepkumar.g/viz/WebTrafficDashboardRedesign/Cockpit) | 用业务问题命名各区。渠道一行保留趋势、实际值与参考期刻线。沿用已有 KPI 和分组趋势入口，标记参考期间和真实目标的区别。 |
| [Kajal Kadam · 16 Different Ideas to Visualize Your KPIs](https://public.tableau.com/app/profile/kajalkadam/viz/V2_1_KPITracking/KPIDashboard) | 同一值可有上年、业务基期、目标等比较。主 KPI 把目标值和实际缺口留在前排，已有明显文字时少放一张重复进度图。默认图面的一处销售与利润差额归属对不上其他卡，换期首帧也须由同一记录生成。 |

旧图鉴继续作为选型和视觉核对。Andy 的关系分类用于判断是否需要分箱、父子构成、按时序看偏离。Kevin 的目录补齐实际几何实现；见数现在可查[六边形分箱](../examples/structure-density/index.html#hexbin)和[冰柱图](../examples/structure-density/index.html#icicle)。Thiago 的直接标记应用到读数层，去除重复刻度时仍保留共同参照。七套主题和布局语法沿用见数。几何与数据条件复核见 [Ken Flerlage 的六边形分箱拆解](https://www.flerlagetwins.com/2019/09/hexbin-scatterplot.html)及 [D3 Partition 文档](https://d3js.org/d3-hierarchy/partition)。

外部原图只作研究依据，不复制成新图资产。新样例使用合成数据，是否更好以新图实际阅读、口径与交互证据判断，不靠“Tableau风格”名称加分。
