# 密集趋势

打开 [夏威夷二氧化碳日值](index.html)。选择年份后可在图内指向日期，也可用逐日滑块和方向键查看原数。总览按屏宽保留每段的首值、尾值、最小值和最大值。选择同一个范围时，继续以同一纵轴读数。

```sh
node scripts/build_dense_trend.cjs examples/dense-trend/noaa.json out.html
```

从技能根目录运行。浏览器打开 HTML 即可使用。

输入包含标题、单位、`rows` 日期及值、来源。日期按 `YYYY-MM-DD` 唯一排序，缺测填 `null`。已知采样间隔时设置 `expectedDays`，图线在超出间隔时断开。`areas` 可标出换站或口径区间，区间边界分段。`compare` 用两个有数据的日期生成头部差值。

样例从 NOAA 2026-11-30 发布文件提取 2020—2025 日值，共 1,871 条观测。按日历记录 321 个无日值日期，保留原文件对 2022 年底至 2023 年中替代观测站的说明。只把 2020 与 2025 年元旦两个实测读数用于 +13.09 ppm 的比较。[原始日值](https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_daily_mlo.txt) · [数据说明](https://gml.noaa.gov/ccgg/trends/data.html)
