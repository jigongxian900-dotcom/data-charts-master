# 同一数据的组合入口

[打开 12 周零售的交互图集](../examples/chart-combinations/index.html)。先选关心的关系，再选主图与旁证。24 个数据视图可组出 221 对彼此不同的读法。每一对由两条有联系的证据组成，反过来摆和换配色仍按同一组合计算。

## 先选读法

| 读者要看清 | 命令选项 | 先看什么，再看什么 |
| --- | --- | --- |
| 关键转折发生在哪期 | `trend` | 看同口径合计的时序，再定位对象、结构或变化来源 |
| 哪个对象大，差多少 | `scale` | 看共尺原量和排序，再追变化或分布 |
| 总量由谁组成 | `mix` | 看同一分母的份额或分项，再核对组间变动和稳定性 |
| 两期为什么不同 | `change` | 看首末原量、正负贡献、对账桥，再把差距放回全期分布 |
| 各期和各组是否有一致模式 | `spread` | 先看箱线、分面、矩阵、同基期走势或同期散点，再对照不同证据 |

## 生成与选稿

1. 用 [retail.json](../examples/chart-combinations/retail.json) 的字段。给出 `title`、`unit`、`source`、按时间顺序等粒度的 `periods`、互斥的 `groups` 和 `rows`。用 `measure` 给总量的文字表述写具体指标名。当前入口接收 4–16 期、2–6 组，原数为非负或 `null`。每行按组序排。缺报期留断口。缺了哪一期的有效分母或原量，就不生成依赖它的组合。跨单元的对账保持单位一致。
2. 运行下方候选命令。检查标题指向本题的主事实。优先试主事实相同、形状不同的两稿。候选用两种共享版式，沿用同一数据、单位、画幅和配色。
3. 打开两个实页，遮住标题试着从主图复述结论。再看第二图实际补了什么。容易误读的编码直接换掉。然后看原速首拍、关键证据出现和终态，按[首屏双构图](first-draft.md)的实页口径内部选稿。需要解释第二个问题时，才把它纳入同屏或放下沿。需要 KPI 时接[主图与补充小图](kpi-trend-composition.md#主图与补充小图)。
4. 准备正式成品时走适用的[制作入口](production-routes.md)。留不依赖标题的大数和基准，把多余标题、重复数字和次要色退到后面。技术校验与视觉评审沿用各自证据。

`--drafts` 同时给出候选 HTML 与对应的报告 JSON。有两份候选时，用 JSON 填进[首屏复核计划](first-draft.md#输入与命令)，直接核对主图必须出现的日期、读数与单位。只有一份适配的图时，可用同一主图试另一种版式，仍保留同一证据。

```sh
node scripts/build_combinations.cjs series.json explorer.html
node scripts/build_combinations.cjs series.json drafts --drafts trend
node scripts/build_combinations.cjs series.json report.html --intent change
node scripts/build_combinations.cjs series.json report.html --recipe total-line--absolute-change
```

探索价值得从数据来。其他关系从已有实现取形，参考[流程与流向](decision-atlas.md)、[地图](geospatial-maps.md)、[经营分布与关系](specialty-figures.md)和[同一组对象的构成变形](../examples/composed-evidence/README.md)。例如轨迹要有顺序，流向要有边和权重，地图要有区域键，区间图要有误差或区间。按条件选用真实单位、连接、分面、分段、嵌套和叠加，再校验边界及标尺。[GoFish 的可组合操作](https://vis.csail.mit.edu/pubs/gofish/) · [Vega-Lite 的多视图组织](https://vega.github.io/vega-lite/docs/composition.html)
