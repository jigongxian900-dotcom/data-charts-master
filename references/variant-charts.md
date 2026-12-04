# 图型变体的输入与生成

[变体库](../examples/variants/index.html) 的三个图可直接换数据。用 [源数据](../examples/variants/source.json) 看实际字段，再用模板验证。

```powershell
uv run --no-project python shared/skills/jee-charts-master/scripts/variant_charts.py spec.json --out chart.html --theme cobalt
```

输出为独立离线 HTML，内嵌原始数据。日期浏览可按键盘操作；色彩开关只调整图内角色。交互直接读同一个输入。示例使用合成数据，效果适用于声明的数据条件。

内联共享动效。时间图沿真实时间轴揭示已知状态、观测或差带，定位游标连续移动，日期读数始终对应被选中的已知记录。分布换统计口径时先更新轴，再揭示新形状；相互不可比的纵轴量纲保持独立。阈值线可移动，分子和分母从目标阈值的原始样本计算。减少动态时直接显示稳定状态。

| kind | 输入 | 读者能做什么 | 使用边界 |
|---|---|---|---|
| `step` | `series` 两个名称，`rows: [[ISO日期, 生效状态, 实测], ...]`，`end` 为最后一个状态的结束日期（不含当日）。 | 沿实际日期核对生效值、观测和超限；逐期播放只走已给记录。 | 第一列值需已知从此时生效并持续到下一行。没有证据的区间写 `null`，不能用上次值补齐。仅有离散观测时用普通点或时间线。 |
| `gap` | `series` 两个名称，`rows: [[ISO日期, A值, B值], ...]`，两系列须同单位、同口径。 | 放大观察哪组领先，查真实日期读数；正负区用颜色加纹理。 | 单边缺报保持另一条独立观测，但无双线差带。交叉位置按相邻点线性插值，不能当作真实发生日期。多系列优先小多图或分组。 |
| `distribution` | 两个 `groups: [{label,values},...]`，每组为完整原始样本；`bins` 至少三个严格递增、覆盖全部样本的边界。 | 比共箱频数、组内比例或经验累计比例；输入任意覆盖域内阈值，查两组不超过该值的记录占比。 | 箱界左闭右开，最后一箱包含右端。箱宽不等时高度为密度，面积才对应数量或比例。小样本查原始点，空组或汇总率不能反推分布。 |

每个图都应写 `title`、`question`、`unit`、`source`（包括观察范围和口径）。同份输入支持 1–3 图；时间数组有 2–120 个严格递增日期；组数据上限 3000，边界上限 25。时间状态、实际读数和缺报分别标记。选用 `contrast` 前仍要确认主题是否提供可辨认的第二色相。已验证的交付格式为离线 HTML。独立 SVG、PPTX 或更复杂业务仍按各自入口制作。

样例机制来自 [Big Book of Line Charts](https://public.tableau.com/app/profile/robbin.vernooij/viz/BigBookofLineCharts/BBLC11)、[Line Dancing](https://public.tableau.com/app/profile/jeffrey.shaffer/viz/LineDancingThemeandVariationsonaLineChart/LineDancing) 及 [From Data to Viz 的分箱反例](https://www.data-to-viz.com/caveat/bin_size.html)。图型、样例数据和代码均为独立设计。
