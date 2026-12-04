# 两年同窗月度简报

[同数据柱形对照与六套可点开成品](styles.html) · [搭配选择与准入规则](../../references/brief-styles.md)。输入中设置 `style` 可复用一套成品搭配。`barShape` 可单独选择柱体表现形式。

- [美国住宅光伏](solar.html) · [输入数据](solar.json)。实绩最高与同比多发最多分属两个月。7 月发电量和 5 月同比增量分别落在走势和差额图上。播放沿 2026 年走势停在 7 月，再由 5 月两期原值之间的距离接到同比差额，随后停驻。
- [美国餐饮销售](food.html) · [输入数据](food.json)。两项第一同时落在 10 月。首屏用左侧单月焦点集中实绩、同比增量与同期贡献，右侧双折线与对齐的差额条核对。

版式先看两类峰值的关系，图型按量级和趋势幅度另外选择。并列或各月同比持平用整窗概览。首次打开已有完整图形，符合条件时自动播放一遍，在实绩点和差额条各停一拍，亦可用播放按钮重看。点击或键盘选月时就地显示两期原值与同比差额。正式页只保留一行来源和必要口径。

输入须为连续两年、从 1 月起的 2–12 个匹配月份，同一指标、单位、统计范围，完整非负整数。同窗发布累计可选填。`source.displayNote` 用于提供简明的正式口径。出现正负抵消时保留有符号差额。数据超出此范围时先回到[选型与可复用起板](../../references/reproducibility-and-provenance.md)。

在见数技能目录运行。生成文件可直接离线打开。

```bash
node scripts/build_editorial_monthly.cjs examples/editorial-monthly/solar.json examples/editorial-monthly/solar.html
node scripts/build_editorial_monthly.cjs examples/editorial-monthly/food.json examples/editorial-monthly/food.html
node scripts/build_brief_styles.cjs examples/editorial-monthly/styles.html
```

画面和交互为见数独立实现，使用系统字体和内联 SVG。原始来源随数据文件和页面保存。 [EIA 住宅电力月报](https://www.eia.gov/electricity/monthly/epm_table_grapher.php?t=epmt_1_02_e) · [美国人口普查局 FRED RSFSDP](https://fred.stlouisfed.org/series/RSFSDP)
