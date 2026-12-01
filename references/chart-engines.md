# 图表引擎怎么选

### 什么时候借用外部图表能力

先检查现有图能否回答题目，然后按实际操作、数据量或几何缺口选择。只把所需部件接到同一份数据与选中状态。正式报告仍用共享标题、数字、标注和色彩角色。

| 遇到的缺口 | 借用方法 | 交付前核对 |
|---|---|---|
| 点很密，用户点不到某条记录 | [D3 最近点](https://d3js.org/d3-delaunay/delaunay)。先试[原始点追踪](structure-density.md#从热点查一条记录)，规模增大后再用空间索引 | 屏幕距离、稳定 ID、重合点及键盘选择 |
| 复杂看板需要缩放、连续刷新或跨视图联动 | [ECharts 事件](https://echarts.apache.org/handbook/en/concepts/event/)；共用一份状态保存时间、筛选和选中 ID | 换期后图、KPI、摘要一致；切换单位时说明新尺 |
| 同组数据要在不同维度分面，或转去透视和地图 | [AntV 分面](https://g2.antv.antgroup.com/en/manual/core/composition/facet-rect/)的组合方式。现有项目按需走 S2 或 L7 | 面板的共同尺度与样本范围，地理底图和数据来源 |
| 科研需要刷选样本、保留观察窗口 | [Plotly 交互状态](https://plotly.com/javascript/uirevision/)；统计和呈现各自留原样本、分位数或区间定义 | 同口径刷新可保留视域，改变量或单位后复位 |
| React 业务页的多张趋势有缺报 | [Recharts 同步](https://recharts.github.io/api/ComposedChart/)；按实际日期值对齐 | 缺报不会被挪用成邻期，空值和零分开 |
| 同一数据需要更合适的外形 | 看 [Nivo 样张](https://nivo.rocks/components/)，拿已有候选做同尺实渲 | 比较从图上读得出什么，保持内容与主题一致 |
| 高频监控折线太密、绘图卡顿 | [Chart.js 降采样](https://www.chartjs.org/docs/latest/configuration/decimation.html) 的显示策略 | 峰值、缺口和精确查询回到原始记录；Canvas 补可访问读数 |

各引擎的技术样例用于参考。离线交付在断网下检查图和操作，另查稳定终态、减少动态和所需的导出格式。
