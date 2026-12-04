# 自读报告用同一来源试两套完整读法

适用于从新材料制作、且没有指定既有骨架的一页 HTML 简报和连续自读报告。先按[成品与体例](professional-reports.md)确定完整章节，再实渲比较首屏和章节构图。报告是最终交付，制作目录留两种实渲及选稿依据。

连续复盘按材料覆盖和判断所需的深度展开。用目录和章节保留一条清楚的阅读顺序，完整呈现时间变化、分组交叉、例外和行动。多月或跨年时，按[跨期核对与制作](annual-review.md#跨期核对与制作)确定能比较的原值、同环比与累计。

1. **定阅读顺序。** 沿[数据叙事工作流](data-story-and-insights.md#数据叙事工作流)写受众、一句话发现和证据。用一行串起开场问题、能证明它的主图和读者接着会问什么。把下一问变成下一节。选图前确定哪些期间、数值和比较对象必须一起出现。
2. **先写分析，再排版。** 按[经营文案句式](data-story-and-insights.md#经营文案句式)写好判断、对照与差额。标题给发现，正文补对照或解释，图让读者直接看到关系。每一节增加一条证据或回答一个新问题。比较两稿时固定来源、口径、画幅和色义。有两条都成立的讲法时，分别试开头用哪组证据、各章怎么接，用[两条阅读顺序](#两条阅读顺序)。结论只有一条合适的阅读顺序时，保留顺序，试两种主图构图或编码。
3. **先顺读，再验图。** 用实际尺寸和正常动效从头读到尾。第一遍只看报告，记下记住了什么、证据在哪里、哪里要回看图例或翻段找数。然后核对主图、字号、间距、配色与数据。把首读出现的断点改回引起它的文字、证据或版面。
4. **用 `select` 交稿。** 记录两稿实看后的取舍。程序复制选中实渲文件并记录散列。首稿从此固定。

## 输入与命令

**一份报告起两稿。** 把主证据放进 `source.json` 的 `figures`，在 `source.label` 写出处，可附 `source.url`。在 `brief.json` 填 `primaryFigure` 指向该图的 id，`report` 指向一份含标题、导语、可选 `headerMetrics` 和正文的报告计划。报告计划的 `figures` 放配套图。填 `readingTask` 表示读者任务，具体值见[风格库](report-style-library.md#自读报告的四个可运行起点)。

```json
{
  "claim": "甲线本周返工工时下降",
  "source": "source.json",
  "primaryFigure": "rework",
  "report": "report.json",
  "evidence": [{"id": "line-a", "tokens": ["一线", "19", "11", "小时"]}]
}
```

程序用同一色板，按任务和图形挑第一套版式，再挑一个图文位置不同的版式。只有一种合适的图时，两份都绑定这张图。先给结论的稿保留首屏数字，先读图的稿在图形到位后带出配套数字。减少动态时直接显示完整证据。实渲检查图文位置、主图与关键字是否可见。选稿时在 `decision.json` 加 `"comparison": {"a": "实页观察", "b": "实页观察"}`，写每份怎样引导读者。

在关键图的 `analysis` 写一段[证据解释](data-story-and-insights.md#标题正文和图注)。程序按正文字级放在图后，`note` 放范围、单位或读法。两种编码都使用同一段已核对的分析。

手头只有两期原表时，填 `comparisonTables`，用 `kind:"fromQuestion"` 指明表和要回答的问题。[两期原表与问法](chart-catalog.md#同一张表换个问法)

讲两期差额、增减来源或位置变化时，先逐期把互斥且完整的分项与来源总额对平。对平后，主图上沿并排展示基期、本期和带符号的净变化。各分项保留两期原值。总额缺失、分项缺报、不可加总或无法对账时，用已核实的分项证据写结论。

用共零点差额条时，净变化总额先可读，分项读数在对应条形到位时出现。条形与读数共用一项时长。首稿实渲核对首屏三个读数及差额标签的到场顺序。

程序按数据关系筛出下表可画的图，把候选读法与淘汰原因写到 `drafts/plan.json` 的 `encodingSelection`。

| 共用原图 | 可选读法 | 何时选哪一张 |
| --- | --- | --- |
| `kind:"paired"`，给出两个期间、单位、各类别的前后值 | `connected-pair` / `delta-bars` / `paired-bars` | 位置用连线，净变化用零点条，完整非负的两期原量用并列柱。主问题先读两期原量时设 `pairStyle:"bars"`，先试双柱，再与共尺端点比。缺一期的对象保留原值 |
| `kind:"composition"`，给出互斥分项、同一单位、`whole` 和 `wholeLabel` | `part-band` / `part-bars` | 先看合起来有多大时看连续分段；逐项比长短时看共基准条。先复算各项是否组成同一个总体 |

主图与证据的 JSON 写法见[可复用输入](../examples/briefing/encoding-deck.json)。命令沿用下方 `prepare → render → select`。程序在实渲时回读两份 HTML，逐项核对主图是否来自源图。其他图、正文及派生结论仍按来源复算。

默认正文按图幅排证据。已开启 `evidenceSpread` 且没有指定 `order` 时，给回答同一问题的相邻短条图填同一个 `evidenceGroup`，程序在标签和条数能容纳时并排。日期序列、长标签和逐条路径留全宽。实看标题、数值和单位是否同屏，再决定是否需要加设页序或单列。

并排比较同指标的两种拆法时，先核对期间、单位和总体，再填同一个 `evidenceGroup`。符合条件的同单位正负条共用零点、范围和绘图区宽度。手排或自定域时给两图同一 `scaleMin`、`scaleMax`，实看相同差值是否一样长。正文图需要就近核对两期总量时，填已验算的 `comparisonTotals` 及其独立 `unit`，并设 `showTotals: true`。例如累计量用「单」，逐日图用「单 / 日」。

**指定试稿。** 已有固定模板、要只比较图形、或要改变正文编排时，用 `candidates` 代替 `report`。分别写 `id`、`file`、`composition`，需要时加 `encoding` 和 `reportStyle`。保留 `primaryFigure` 可以绑定同一张原图。要指定两个图形时，两边都填各自的 `encoding`。两期输入和构成分别核验配对与总量。

### 两条阅读顺序

用 `compareReadingOrder: true` 和 `candidates`。共同来源在 `source.figures` 给出已核对的图形。每份候选在自己的报告 JSON 中填 `figureRefs`（来源里的图形 ID 列表）、`heroChart`（开篇图）和 `order`（正文顺序）。各候选的 `evidence` 填该首屏必须可见的对象、期间、数字或单位。沿用 `prepare → render → select`。

在 `decision.firstRead` 按候选 ID 记 `takeaway`（读完能复述的发现）、`evidence`（哪张图的哪组读数能证明）和 `interruptions`（需要回找或重读的地方，实看时没有则用空列表）。选稿核对两份实页的证据出现顺序，确认证据来自共同来源。单屏或只有两种图形画法的任务沿用共用主图入口。

### 其他指定候选

已有独立报告 JSON 时，也可以省略 `primaryFigure` 和 `encoding`，各自指定主图。这种用法保留共同来源的散列，由制作者核对各页主图与源表。

先 `prepare` 再 `render`。候选的 `file` 填报告 JSON。把日期、读数和单位写进 `evidence`，核对它们确实出现在主图内。

自定义 HTML 直接用同一结构写 `plan.json`，候选的 `file` 填已生成的 HTML。路径相对当前文件。

要查看手选构图，运行 `node scripts/build_editorial_report.cjs report.json --styles`。为各候选填 `reportStyle` 和相同的 `palette`。自行构图也保留同一数据和读数。

```json
{
  "claim": "同一个分项在两个整体里的份额差距",
  "source": "source.json",
  "evidence": [
    {"id": "metric-a", "tokens": ["甲类", "48.0%", "万台"]},
    {"id": "metric-b", "tokens": ["乙类", "26.0%", "万份"]}
  ],
  "candidates": [
    {"id": "a", "file": "a.html", "composition": "两组证据并置"},
    {"id": "b", "file": "b.html", "composition": "主图通栏，端点与正文同列"}
  ]
}
```

给图形区加 `data-draft-primary`。给对应的可见读数、单位加 `data-draft-evidence="对应 id"`，可分布在几个独立标签上。用 `data-draft-region` 标出主要构图区，便于核对区域差异。给可被遮住的文字导语加 `data-draft-intro`。提供 `source` 时两页均带相同的 `<script id="draft-source" type="application/json">` 数据。

```sh
node scripts/first_draft.cjs render plan.json shots/
node scripts/first_draft.cjs select plan.json shots/ decision.json report.html
```

共享构建器的第一条命令为 `node scripts/first_draft.cjs prepare brief.json drafts/`。复核与选稿使用 `drafts/plan.json`。如果指定的关键日期或数字只出现在标题，先在图上补真实刻度或贴图读数，再生成候选。选另一稿前先看缺项是否也改变该稿的结论。

打开候选的 `hierarchy.png`（灰度）、`screen.png`（彩图）、`proof.png`（遮去标题、正文和解释）和首屏原速关键画面。先看遮题图，从图内读出对象、基期、变化方向和数量。长于一屏的报告还会保存正文与页尾的 `reading-*.png`，包含滚入和稍作停留的两帧。按证据的实际到场时刻补看，关键图滚到原页操作一次。`render.json` 记录视口、读数、脚本错误与取样位置。制作 Agent 按实页取舍并交选中的报告。

成对端点、差额条或对照表按对象排列时，为关键数字在 `evidence` 加 `row`，填图内对象名。比如 `{"id":"east-gap","row":"东区","tokens":["42.0","+6.0"]}`。程序在遮题图的该行查对象和数字，核对归属。正负差额写符号。成对图或差额条可填 `measure`，把指标准确名称和单位留在图旁。断言通过后再判断选图、阅读顺序和构图。

对比两个份额时，把各自分母和关键原量留在比例带旁，两条带同宽。时间走势若以基年差距作结，将差距读数靠近末点。需要合读「集中多少」和「集中在哪几项」时，让总体构成和关键名次并列，各自保留分母和尺度。

## 整份成品怎么验

从成品找到每项的证据。共享构建器走 `prepare` 时，选稿记录采用下表的字段。局部改动复验受影响的项。发现问题回到产生它的阶段，重看实际成品。

| 字段 | 看什么 | 失手时改哪里 |
| --- | --- | --- |
| `data` | 逐个复算决定判断的数字，核对单位、样本、期间和分母 | 数据、派生公式或编发口径 |
| `evidence` | 遮标题，指出主图中的对象、差异和参照 | 图型、同尺、焦点或图内直接标签 |
| `composition` | 灰度先看主次，彩图看色义与题材，整套缩略后仍有共同字阶和用色；最密处按实际字号读 | 图幅、空间、字级或共享样式 |
| `story` | 一句话说清开场问题、关键发现和结尾；正文各章增加一条证据或一个动作 | 标题、证据顺序或结尾动作 |
| `motion` | 原速看起点、关键读数到场与终态；减少动态时读到同样的结论。纯静态交付记录终态 | 出场顺序、停留或跨页接续 |
| `interaction` | 用真实控件做一次切换再恢复，核对图、单位、标题与焦点。纯阅读稿说明适用范围 | 选中状态、联动或格式本身的验证 |

演示检查封面、最密页、关键翻页和结尾。看板实走过滤、反向切换和无数据状态。社媒用分享宽度检查主图与单位。原生 PPTX 检查编辑后保存、重开。入口见[制作入口总表](production-routes.md)。声称换题稳定前，保存多道未用于调模板的题目的首稿，由独立评审逐件看原速和成品，并分别记录各维度与最低表现。

## 借鉴

baoyu-infographic 先从材料明确读者要理解的关系，再把信息布局和视觉风格作为两个独立选择。见数把这个分工用在首屏任务上。数据与读数由 HTML/SVG 根据来源绘制，同一组信息的不同构图在目标画幅下实渲比较。 [baoyu-infographic 原始工作流](https://github.com/JimLiu/baoyu-skills/blob/main/skills/baoyu-infographic/SKILL.md)

Oil UI 用首屏主任务决定视觉中心，以实页检查排版，并分别评价外观与任务完成情况。见数把视觉中心落实到可核对的证据，优先用图幅、间距和字级排主次。局部样式改动回到共享组件，复看受影响的图和相邻读数。 [Oil UI 的制作流程](https://github.com/oil-oil/oil-ui/blob/main/references/light-path.md) · [视觉语言](https://github.com/oil-oil/oil-ui/blob/main/references/visual-language.md)
