# 波托马克河日流量

| 样例 | 读者任务 |
| --- | --- |
| [小瀑布站监测](monitor.html) | 在暗场快速读末次测量，并核对窗口峰值 |
| [两站对照](compare.html) | 在同一时间轴和流量尺度上比较两个站点 |
| [品牌色打印布局](print.html) | 用示例强调色保留双站比较，可通过浏览器预览打印布局 |

来源为美国地质调查局的[岩石角](https://waterdata.usgs.gov/monitoring-location/USGS-01638500/)和[小瀑布站](https://waterdata.usgs.gov/monitoring-location/USGS-01646500/)。2024-09-01 至 2024-10-31，共 61 个日期，逐日平均流量，单位立方英尺／秒。源读数在[数据文件](potomac.json)。两站各自峰值日期相隔一天，可直接从日值核对。

从技能根目录重建。三个 brief 文件只声明媒介、任务及可选视觉条件。

```bash
node scripts/build_adaptive_series.cjs examples/adaptive-series/potomac.json examples/adaptive-series/monitor.json examples/adaptive-series/monitor.html
node scripts/build_adaptive_series.cjs examples/adaptive-series/potomac.json examples/adaptive-series/compare.json examples/adaptive-series/compare.html
node scripts/build_adaptive_series.cjs examples/adaptive-series/potomac.json examples/adaptive-series/print.json examples/adaptive-series/print.html
```
