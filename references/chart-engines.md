# 什么时候需要图表引擎

先用[数据关系选图](chart-choice.md)。没有框架要求时，用[见数的离线成品](production-routes.md)。已有应用先沿用它的技术栈。只有真实的数据量、任务或部署条件需要时，再接下面的能力。

| 读者要做什么 | 成熟能力 | 交付要验什么 |
| --- | --- | --- |
| 多图共用一份数据，筛选后一起变 | Apache ECharts [dataset](https://echarts.apache.org/handbook/en/concepts/dataset/) 管数据，事件传筛选。跨图变形可用 [Universal Transition](https://echarts.apache.org/handbook/en/basics/release-note/5-2-0/#universal-transition)。 | 图、指标和标题使用同一状态。只有同一对象同一量才能连续变形。 |
| 营运记录量大，散点有严重遮挡 | 先用[六边形分箱](../examples/structure-density/index.html#hexbin)。现有 Plotly.js 应用可沿用其[二维分箱](https://plotly.com/javascript/2d-histogram/)。 | 分箱边界固定，逐格能查记录，保留缺报和样本量。 |
| 用同一份量尺分面，框选后查另一张图 | AntV G2 的[标记](https://g2.antv.antgroup.com/en/manual/core/mark/overview)和[框选过滤](https://g2.antv.antgroup.com/en/manual/core/interaction/brush-filter)。已采用 AntV 的应用可按任务使用 S2 或 L7。 | 框选的是原记录 ID，重置能回到同一份全量数据。分面的比较单位一致。 |
| React 业务页按容器排图，几张图按日期同步 | Recharts [容器适配](https://recharts.github.io/en-US/guide/sizes/)和 [ComposedChart](https://recharts.github.io/api/ComposedChart/) 的同步设置。 | 尺寸变化后仍看得清，按实际日期配对，空值不滑到邻期。 |
| 在 React 里快速比较不同密度的样图 | Nivo [图表组件](https://nivo.rocks/components/)和[热力图 SVG/Canvas](https://nivo.rocks/heatmap/)。 | 需要文本和矢量时验 SVG。换 Canvas 后也保留可用的原数读取。 |
| 图形要按真实关系自由组合，选中对象保持身份 | D3 [数据绑定](https://d3js.org/d3-selection/joining)、[最近点](https://d3js.org/d3-delaunay/delaunay)和[过渡控制](https://d3js.org/d3-transition/control-flow)。 | 同一 ID 才能接续，打断从当前画面继续，图例和读数随选择移动。 |
| 高频趋势在当前窗里挤成细带 | Chart.js [降采样](https://www.chartjs.org/docs/latest/configuration/decimation.html)提供保峰思路。离线可用[见数密集趋势](../examples/dense-trend/README.md)。 | 总览保峰和缺口，放大后能查每条原数。切换时间范围时上下图量尺明确。 |

在作品里只保留需要的库。交付要求离线时，用可内联资源并在断网下实测。运行统计和数据变换留在可复算的输入里。一并检查键盘操作、减少动态和导出，以实际使用的宿主为准。

## 用本地 ECharts 生成单文件

当图需要特定坐标体系、实时应用集成或引擎自定义能力时，使用 [ECharts 系列选项](https://echarts.apache.org/en/llms.txt)组织数据。输入 JSON 保留 `title`、`description`、`source` 和 `option`。地图另以 `maps` 按名称提供 GeoJSON。对照读数由输入定义，引擎负责绘制。

```text
node scripts/build_engine_figure.cjs input.json output.html echarts.min.js
node scripts/build_engine_figure.cjs input.json output.html echarts.min.js --renderers renderers.js
```

自定义系列另给经审阅的本地脚本，在 `window.JeeEChartsRenderers` 注册具名绘制函数，并在系列中填写对应的 `renderer`。引擎要使用有权使用的本地发行包，并核对实际版本。建页后检查一次图形与原值、一次更新、下载、绘图区网格和减少动态。
