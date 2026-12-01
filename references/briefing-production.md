# 现场经营汇报

默认走固定 1600 × 900 的单文件 HTML，正常讲约 5–8 分钟。用户指定 PPTX 或其他格式时走对应路径。对不同专题分配适合数据的字形、配色和构图，同一份内部保持一致，系列月报优先读上一期。

## 整套演示选稿

封面追问集团营业利润为何变化时，首张归因页用通栏 `profitBridge`。图里一次讲全期初、正负驱动、期末。顶端主数字由两期原数算出。随后按业务对象把结果和能核对的驱动并到同页，紧贴主图读数。只有新证据会改变判断或责任时再拆页。

`profitBridge: {before:["上年利润",13.65], after:["本年利润",21.98], unit:"亿欧元", drivers:[["订阅毛利",6.71],["广告毛利",1.01],["营业费用减少",0.61]], note:"资料口径或主要原因"}`。分项必须与两期差额对账，已知差额的其余影响按实际口径命名。只有原数仍无法核清时，分别列出已知驱动和未解释额。

桥图拆解毛利、调整后 EBITDA 或其他同口径金额时，用 `measureLabel` 明写指标，图名和变化读数会一起采用。

1. **先写逐页读法。** 给每一页一句判断、第一眼应读到的对象或数字、核对它所需的一张图或一个数。封面同时追问收入和利润时，逐项标出正文哪一页给净变化和主要来源，附表留给逐项复算。先排证据顺序，再定整套字形、底色、强调色和正负色。沿用这组设计决定换构图。
2. **试两种整套构图。** 用一个演示输入保存文案、数字和图。两方向要有不同的阅读起点或空间关系，例如大数领读和通栏对账、对称双图和主辅双图。新题可在候选里另定 `styleProfile`、`face` 和 `palette`，每个方向内部贯穿同一组决定。比较要跨页共尺的证据沿用同一构图。
3. **先由代表页定版。** 看封面和最密的证据页。记录两处真正改变读法的差异，例如读数落点、标题与图的相对位置、证据次序。用 [跨页取景](briefing-style-library.md#跨页取景) 串成全套。打开生成目录的 `review.html` 顺着页序看实渲，再放大关键数值、单位和图间留白，原速翻页观察落点。
4. **选择完整成稿。** 将决定和取舍写入 JSON，执行 `select` 固定实际渲染过的文件。越界或离线错误先修。看图判断版面，程序记录尺寸和运行情况。

输入 `draft.json`。每个 `page` 从 1 起数，对应原计划的页位置。可改 `layout`、`chartFirst`、`leadPlacement`。每页的数据和图来自同一 `deck`。

```json
{
  "deck": "deck-plan.json",
  "motionPages": [1, 2, 4],
  "directions": [
    {"id": "throughline", "pages": [{"page": 2, "layout": "result"}]},
    {"id": "wide", "pages": [{"page": 2, "layout": "feature", "leadPlacement": "below"}]}
  ]
}
```

数值领读填 `layout:"result"`、`readout`、`readoutLabel`，并在 `figures` 放一张能核对它的图。也可引用 `metrics` 中的真实指标。只有一项汇总值时沿用 `number`。

封面的问题来自两项指标同向或背离时，两项都需要读清。两项同比可用 `evidencePair` 共尺并列，填 `signed:true` 明标正负，每项同时带起值、终值和单位。紧接一页交代集团层面的两条答案。收入和利润各有一个归因时，用两张独立图并排，每张的 `briefAnswer:{before,after,unit,digits}` 由两期原数生成主数字。图下文顺着引出先讲的分部。开场只问一个问题时，允许单主视觉贯穿。

双图铺开独立证据时，按 DOM 顺序阅读。带两项 `briefAnswer` 的页面默认顺播。其他双图需顺播时填 `figureRelation:"sequence"`。两个标题和主数先可读，图二的标记动画在图一最后一拍结束后留 200ms 再开始。两图共尺同读时用 `figureRelation:"compare"`。后者同步，减少动态直接显示终态。

两图页后接一张轻量图时，默认入口可用 `focus`，让汇报文字居左、单图在较宽的右栏集中起来，整组垂直对齐。类别多、长标题或需横向对账时用 `full`。一张单图的候选可指定 `briefingFrame:"focus"` 或 `"full"`。章首负责提问或提出反差，独立结论页优先给主图一整片，收尾用行动与复核数。以实际渲染复查组内距离是否小于组间间隔、读数和图是否同一视线带。

单图同时承担业务结果与驱动时，试 `briefingFrame:"exhibit"`。标题和一句可核对的判断放在图上方，直接标签贴图，必要的口径或解释用 `figure.note` 跟在图后。实渲时优先用空白加宽主图、放大关键读数，封面和短收尾才用大留白放缓阅读。

**同一对象的两个时点。** 当观众同时需要看清「从哪到哪」和「差多少」，让哑铃图、斜率图与共尺并列柱进入候选。重点单图可用 `kind:"paired", pairStyle:"direct", labels:["上期","本期"], unit:"%", digits:1, data:[["对象",24.2,18.7]]`。空心端是前值，实心端是后值，端点直接标数。差值列共用零刻度，长度比较变动幅度，率的变化读成百分点。起稿入口会给带两期标签的简洁单图试用这个布局；填 `pairStyle:"classic"` 继续使用紧凑图。参照 [Datawrapper 的配对范围图](https://www.datawrapper.de/docs/how-to-create-a-range-plot) 和 [FT 视觉词汇](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary)，按读者要完成的比较选图。

**连讲两张分部桥。** 想跨页直接比金额时，对两个 `waterfall` 图填相同的 `domain:[0,上限]`，图幅也相同。各自的起止值与单位仍贴图。集团桥后按分部证据接着解释；营收背景若只用于开题，可在封面给出，详细口径放附页。短行动按优先级排，三项各有可复核基准时可用 `actionLayout:"agenda"`，左边讲下次复盘要点，右边把动作与基准贴在同一行。参考 [Oil Slide 的整套取景与变化](https://github.com/oil-oil/oil-slide/blob/main/references/art-directions.md) 和 [Reuters Graphics 的读数规范](https://reuters-graphics.github.io/newsroom-datawrapper-guide/next-steps/dos-and-donts/)。

选择整套风格时，先查看[演示风格与构图](briefing-style-library.md)。选一组字形、笔触、色彩职责贯穿；每页按证据任务选择不同取景。

主数是降额贡献时用 `resultRatio:{part,total,unit,partLabel,totalLabel}`。页面由同单位原量计算比例，把两个金额贴在主数下面，再用邻图解释分子。用正的降额作为分子和分母，标签写清「降额」；若有其他分项正向抵消，贡献可超过 100%。普通全体构成继续选构成图。

```sh
node scripts/briefing_drafts.cjs render draft.json drafts/
node scripts/briefing_drafts.cjs select drafts/ decision.json briefing.html
```

用各方向的 `page-*.png` 看全套，打开所选关键页的 `gray`、`entry` 和 `rest`，再实际放映。决定文件采用 `{"selected":"throughline","reason":"按具体页说明最终取舍"}`。

方法来源：[Baoyu 信息图](https://github.com/JimLiu/baoyu-skills/blob/main/skills/baoyu-infographic/SKILL.md) 先锁信息和读者任务再定布局，[Oil Slide](https://github.com/oil-oil/oil-slide) 用全套画面查统一性和构图变化，[Oil UI](https://github.com/oil-oil/oil-ui/blob/main/references/design-direction.md) 用成对实物判断方向差异，[Anthropic Frontend Design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) 从题材选字形与视觉重心。

收尾有两条并列的短行动、各有负责人和真实复核基准时，`actions` 自动用左右分栏，每栏从对象读到基准再到动作。用 `baseline: {value, unit, label}` 让字号区分数字与单位。三条、长行动或明确标出优先项时沿用逐行阅读，需要延续原版式可指定 `actionLayout: "rows"`。在原画幅和放大字号各看一遍末页，确认两栏都能读完，打开总览核对封面、分栏页和末页的缩略图与放映画面一致。

## 主辅图构图

一页先讲一个判断。主图回答「发生了什么」，小图补一条会改变判断的证据，例如主图显示各地区的增量，小图用同一重点地区显示利润率。用 `layout:"feature", figureComposition:"lead-support", figures:[主图,辅图]`。辅图可用紧凑的区间、短趋势、构成或前后值。两张图各带自己的单位，读数都贴近几何。进页先落定主图，停约 0.38 秒，再显示辅图的证据。

需要观众直接逐项比较两张图时，选等宽双图和同尺同步。两个结论同样重要且各自需要空间时，分成连续两页。第二图若只有第一图已经说明的数字，把它从正文删掉。

选稿时用 `figureComposition:"equal"` 对看同一组图的等宽版，动效关系也可在候选中指定。缩到总览尺寸时，先读得到主图结论，再看得到辅图提供的区别。原速看两拍，确认第二张图没有抢读。窄栏读不全的标注改用更少、能核对的读数，或改成分两页。

借鉴 [澎湃美数课的铁路报道](https://www.thepaper.cn/newsDetail_forward_28849415) 用小口径和具体对象承接主叙事，[Searching for Birds](https://searchingforbirds.visualcinnamon.com/) 按章节切换观察范围与图形，以及 [Baoyu](https://github.com/JimLiu/baoyu-skills/blob/main/skills/baoyu-infographic/SKILL.md)、[Oil UI](https://github.com/oil-oil/oil-ui) 和[花叔 Design](https://github.com/alchaincyf/huashu-design/blob/master/README.en.md) 分离信息结构与视觉方向、用实际样张比较。

## 主题封面与换尺

先把封面标题里的数值关系转成读数。若标题说收入升、毛利率持平，第一视觉区就给收入增幅与毛利率变化各自的数值和单位；新增毛利来自哪里留到正文展开。两项量纲不同时分别给两期读数，适合共尺的变化再放进同一张图。

两条主读数跨同一期间、各用自己的量纲时，可在 `layout:"cover"` 填 `openingFacts:{periods,rows}`，每项写 `{label,before,after,unit,change,digits,originalDigits}`。用 `relative` 计算相对增减，用 `amount` 读原量差，用 `points` 比两个百分率。大字直接给变化，贴下面给各自两期原值。把标题最关心的一项放第一位。一个问题已有能独立说清楚的主图时，优先让主图做封面。

主题有可辨认的物件时，先问它的形状能编码哪项真数。例如，唱片的圆周可以切成互斥的收入份额。封面先给轮廓和问题，下一页沿用同一组扇区，补齐直标与总量。各部分无需加总或观众要比较微小差异时，改用共尺的位置或长度。

先定跨页保留什么，再定哪里动。同一数据从封面进入正文，可以移动或缩放整图。换分母时，写清新的整体。比较同一批对象的数量和收入时，两页沿用对象顺序、字形与强调色，让旧刻度退场，显示新单位，再揭示数值。观众应当能跟住对象，同时看清尺已经换了。

若问题是「按数量比和按收入比，差距如何变」，两张 `paired` 图可以分别指定同一 `compareTo` 对象。每页先用本页同口径原数相除，基准对象固定在 1 倍，连续两页共用倍率尺。翻页只移动另一个对象的倍率端点，两期绝对读数及原单位留在旁边。基准为零或缺报时，回到原数比较。用根级 `categoryColors` 记录跨页对象颜色，特别核对从整体拆到局部后仍在讲的那个对象。

## 封面与证据页共用主图

现场专题可用 `presentationLook: 'feature-story'`。从第一条关键证据里选一张真实图，把图形写在 `sharedFigures`。封面和相邻正文页分别引用 `figures: [{ reuse: '图形键' }]`，由制作器在两页之间移动同一个图形。这两页仍可写不同的标题。换了单位、范围或数据时，用另一张图，避免给人同一证据的错觉。

- **封面给一个问题和一个证据。** 优先把图的关键形状放到能够在远处辨认的尺寸。主标题可按意群分行。副文只补充题目范围或有用的比较背景。
- **正文用标题交代判断。** 给主图完整的阅读空间。比较同一尺度的对象，位置与读数尽量靠近。讲另一个判断时，按内容切换通栏、并置或短收束页，沿用整套的笔触和颜色角色。
- **标题、图形和留白按页分工。** 通栏证据页把长标题放到图上方，短数字页允许视觉重心偏左或偏右。先看缩略总览里的主次，再用 640 × 360 看标题、数字和图名能否同时读到。
- **跨页动效保留读者已经认出的对象。** 相邻页给共同图形连续过渡，标题露出时图形走出其阅读范围。同一页停住后图和读数都可辨认。检查正反翻、目录跳转、首次打开和减少动态。

预览封面标题实际断行。手工换行时，一行写一组完整意思。标题列先按真字宽分配；两列挤不下时，让标题占满宽度或将问题缩短。接下来的证据页至少加入一个新读数、口径或判断。若封面完整交代了算式，下一页应接着回答算式解释不了的事。
