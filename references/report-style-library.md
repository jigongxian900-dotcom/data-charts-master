# 风格、版式和图形如何一起选

新专题先定证据与用途，再自由组合风格、版式、图形、配色和动效。同一系列延续已经采用的字形与颜色职责。用户给定的样式或布局优先。[按用途在目录看实物](../catalog.html#style-shelf)

| 选择什么 | 去哪里选 | 跟随什么变化 |
| --- | --- | --- |
| 整页的字形和阅读节奏 | 自读报告见下表；现场汇报查[演示风格](presentation-style-selection.md) | 决策、叙事、展陈、核对 |
| 标题、数字、图与短注怎么摆 | [整页](../report-catalog.md) · [演示](../presentation-catalog.md) | 一屏所需的证据、图幅和章法 |
| 图表形态与业务关系 | [图形组合与变形](expressive-forms.md) · [图型目录](chart-catalog.md) · [图形实物](../catalog.html) | 数据关系、所需比较、读数精度和题材 |
| 底色、重点与参照角色 | [配色表](color-system.md) | 对比关系、题材及品牌 |
| 证据何时出现 | [动效风格](motion-catalog.md#动效风格表) | 一眼扫读、随真实时间走、跟踪路径或看关键停顿 |

## 自读报告的四个可运行起点

| 字段 `reportStyle` | 风格 | 首屏构图 |
| --- | --- | --- |
| `signal` | 决策版 | 黑体题名和短结论在左，右侧是可立即核对的主图。优先试两期数据、增速和偏离目标 |
| `chronicle` | 纪事版 | 衬线标题在上，时间轴通栏展开，转折和末点接下文。优先试连续变化 |
| `folio` | 图录版 | 数据形态先占图幅，下沿用题签式标题和短注解释。优先试构成、样本或专题 |
| `survey` | 研究版 | 标题收拢，图的题注与原量沿窄侧栏排，主图留宽。优先试分布、排名与实测 |

在报告计划写 `evidenceSpread: true` 与 `readingTask`，如 `decide`、`explain`、`diagnose`。使用 `reportStyle: "auto"` 时，生成器根据任务和首图推荐。起稿时从推荐的两套实际输出中选适配的一套，也可以试第三套或自行制作特别合适的布局。

```sh
node scripts/build_editorial_report.cjs report.json --styles
node scripts/build_editorial_report.cjs report.json report.html
```

比较整页排版时，固定真实数据、色义、证据焦点和来源。用[整页双构图入口](first-draft.md)按任务试两种图文位置，先看主图的占幅与阅读起点，再按证据顺序看动效。纪事版和研究版的阅读起点都在通栏题名，直接比较主要构图时，从左文右图或先图后文的版式中挑另一份。单独试图形时，共用现有构图。宽屏用报告的实际尺寸查看，窄屏看主证据、辅助指标与来源能否顺读。自包含 HTML 断网重开一次。

风格入口可从 [report-style-profiles.json](../assets/report-style-profiles.json) 改。空间与字阶在 [report-style-profiles.css](../assets/report-style-profiles.css)。各自复用现有底层图形和[见数读数同拍](evidence-spread.md)。
