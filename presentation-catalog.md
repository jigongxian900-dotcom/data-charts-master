# 演示目录

先选讲述型或查阅型，再按页确定证据、容量、尺寸和动作。[技能入口](SKILL.md) · [图表目录](catalog.html) · [报告目录](report-catalog.md)

**开始制作**　先写每一页观众要带走的一句话，用下表找到对应骨架和[生成命令](examples/editorial-series/README.md)。连续两页讲同一对象时，用同一个名词和强调色接续，翻页后保留观众认得的参照。最后一排看不清的弧段或折点，在图旁就地标出读数。

## 整套入口

**同表两问**　同一组对象需要换一个指标再看一遍时，开场先呈现两个答案，随后把每项证据放大。用[一条命令](references/production-routes.md#同表两问)重建[沃尔玛商品比较](examples/question-figure/two-readings.json)。

**见数默认风格**　[Costco 利润复盘 6 页](examples/jee-identity/costco.html) · [Spotify 广告及订阅 6 页](examples/jee-identity/spotify.html)。看同一笔触如何随图承担净变化、时间、份额和差额。[选型及制作](references/visual-identity.md)。

**同题三种风格**　[现代派](examples/deck-style-profiles/spotify-modernist.html) · [展览图录](examples/deck-style-profiles/spotify-exhibition.html) · [工程期刊](examples/deck-style-profiles/spotify-technical.html)。默认选型看[演示风格表](references/presentation-style-selection.md)；换到 [ASML](examples/deck-style-profiles/asml-auto.html) 看自动选择，打开 [Levi Strauss](examples/deck-style-profiles/levi-continuity.html) 看同一图形跨页接续。

**时间序列**　[展览图录三年趋势](examples/deck-style-profiles/exhibition-sequence.html#4)，标题和叙述移到图侧，显示三个财年的同一比率。

| 需求 | 实物 | 从哪里制作 |
| --- | --- | --- |
| 经营汇报，正文约 5–8 分钟 | [利润现金、铁路达标、筹款拉新](examples/briefing/README.md) | [现场汇报成稿](references/briefing-production.md) |
| 有题材特征的封面、构成拆读、同组对象换尺 | [《声音的两面》7 页](examples/editorial-series/record-folio.html) | [主题封面与换尺](references/briefing-production.md#主题封面与换尺) · [制作输入](examples/editorial-series/record-folio.json) |
| 公布读数相同、精确记录可区分的竞速与计时分析 | [《终点线上的五毫秒》6 页](examples/editorial-series/finish-line.html) | [同值判读与分段追踪](references/briefing-production.md#同值判读与分段追踪) · [制作输入](examples/editorial-series/finish-line.json) |
| 两个渠道逐年接近，分部正负相抵 | [《直营离批发还有多远》6 页](examples/editorial-series/channel-balance.html) | [渠道接近与分部相抵](references/briefing-production.md#渠道接近与分部相抵) · [制作输入](examples/editorial-series/channel-balance.json) |
| 封面上的主图在翻页后接着讲同一证据 | [Spotify 经营复盘 6 页](examples/editorial-series/spotify-feature-story.html) | [专题演示模板](references/briefing-production.md#封面与证据页共用主图) · [制作输入](examples/editorial-series/spotify-feature-story.json) |
| 几项增减合成一个净变化，开头和末页呼应 | [Spotify 成品](examples/editorial-series/signature-spotify.html) · [Levi Strauss 成品](examples/editorial-series/signature-levi.html) | [开头与结尾](references/briefing-production.md#用数据贯穿开头和结尾) · [Spotify 输入](examples/editorial-series/signature-spotify.json) · [Levi Strauss 输入](examples/editorial-series/signature-levi.json) |
| 现场讲述，完整固定 16:9 | [《港湾两班车》19 页](examples/presentation-19/index.html) | [固定舞台、导航与动效](references/presentation-stage.md) |
| 19 页整套复建，舞台固定且字号可调 | [同题输入计划](examples/editorial-series/README.md) | 用 `build_editorial_deck.cjs` 按封面、通栏证据、并置和转场编排 |
| 从长期结构到转折，再解释贡献 | [《美国的电》10 页](examples/cross-topic/deck.html) | [转折停驻和端点读数](references/motion-composition-library.md#关键读数到达后停驻) |
| 同一视觉语言内变换版式，并排四项 KPI | [《技术工作在变》19 页](examples/presentation-editorial/index.html) · [第 4 页 KPI](examples/presentation-editorial/index.html#4) | [整套视觉节奏](references/presentation-stage.md#统一纸墨和字级构图随证据换) |
| 少量经营证据，现场讲出取舍 | [园区充电五页](examples/report-layouts/slides.html) | [先编排全套](references/presentation-and-report.md#先编排全套再做单页) |
| 关键数据页需要可直接起稿的构图 | [峰值、份额与临界点三张动态页](examples/editorial-evidence/index.html) | [选图、字级与分拍](references/editorial-evidence.md#运行样张与复用) |
| 多张基础图需要带目录的查阅演示 | [组合输出示例与命令](references/composed-outputs.md) | [数据和叙事合同](references/composed-outputs.md#narrative-contract) |
| 指定原生 PowerPoint | [可编辑层级与验收证据](references/capability-evidence.md) | 走原生 PPTX 路线，按实际编辑要求在 Office 中保存与重开 |

[演示实验主题与可运行版式](references/evidence-deck-kit.md)提供朱印、夜潮、经纬的同题样张和生成命令。

## 逐页版式

| 观众要看什么 | 版式选择 | 可打开的页面 |
| --- | --- | --- |
| 主题及其最有辨识度的事实 | 数据封面，从一组真实标记长出主视觉 | [双向借还](examples/presentation-19/index.html#1) |
| 长趋势、峰值和时点 | 通栏走势或双轨比较，日期和主读数靠近标记 | [通栏趋势](examples/presentation-19/index.html#3) · [双轨峰时](examples/editorial-evidence/index.html#1) |
| 两组份额或区间 | 通栏共用尺度，差额直接连两端，分子与分母就地标 | [份额差](examples/editorial-evidence/index.html#2) · [时长分布](examples/presentation-19/index.html#7) |
| 哪项贡献把期初推到期末 | 通栏单张瀑布。单位贴图题，正负贡献依次出现，讲到决定性分项时停一拍 | [利润与现金的输入](examples/briefing/cash.json) · [通栏生成与实测](references/briefing-production.md#运行与验收) |
| 同一批对象在两个总体中各占多少，或两项可比量有多大 | 两个大读数共用标尺，各自带原始数量。按 R 重播，第一项停驻后再出现第二项 | [MIT 延期申请者](examples/briefing/evidence-pair.html#2) · [可换数据的输入](examples/briefing/evidence-pair.json) |
| 地点、同一对象或去向 | 大幅位置图、同对象连接或实际路径，必要时旁列读数 | [站点聚焦](examples/presentation-19/index.html#9) · [换向](examples/presentation-19/index.html#11) · [路径](examples/presentation-19/index.html#12) |
| 何时改变行动 | 同一标尺并列两个可行状态，精确显示触发读数 | [派班临界点](examples/editorial-evidence/index.html#3) |
| 换章、执行与复核 | 主问题留一幕，执行用时间窗，复核用安静的结构化横栏 | [换章](examples/presentation-19/index.html#14) · [执行](examples/presentation-19/index.html#17) · [复核](examples/presentation-19/index.html#18) |
| 会后先做哪件事 | 行动页把责任对象、动作与复核写在一起，其余安排和支持数字收为次级 | [行动页字段与投屏检查](references/briefing-production.md#运行与验收) |
