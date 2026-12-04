# 获奖作品如何用图讲故事

用于中文数据故事、专题报告、作品集和需要形成原创主视觉的投屏页。按当前读者任务选一个机制，用本题数据重建。最近核验 2026-11-29。

## 中文作品

### 《古诗里的爱情 如一场漫长的雨》

厦门大学陈善玉作品，2026 年中国数据内容年度案例征集网页交互类杰出案例。浏览器实看了开场和下滚转场，核对了逐条雨滴、意象矩阵与流带的页面说明。

墨灰水岸留出标题带，细字和低对比水面给古诗阅读定了速度。进入样本后，雨滴才成为诗作的读图入口。先看一类情感，再追它与其他情感如何相遇，阅读范围从一类推广到全样本。每滴与一首诗关联的部分可追到名称和作者，流带则用宽度表示同一统计口径下的诗篇数。区分视觉引子、逐条编码和聚合图，读者就知道什么时候是在看气氛，什么时候可以按量读。

**制作入口。** 有真实记录时用[图形样式](figure-forms.md)选单位图，给每个标记写下它代表什么、能追到哪条记录。先做一处关键聚集或分路，再加全样本参照。只有聚合量时，用真实份额、面积或流量编码。按[组合选图](decision-atlas.md)检查一条记录是否可能计入多类，分别写分母。长篇可留呼吸页，投屏把等待缩到与关键读数有关的一拍。 [获奖名单](https://awards.data-viz.cn/view/prize.html) · [作者原作](https://yuki11ii.github.io/ancient-love-poetry/)

### 《“言”之有物：从数据看中国电影的答案》

汕头大学丁心怡团队作品，同届网页交互类及中国故事杰出案例。浏览器从开场下滚至产区比较，看到电影点云转为按五个产区和分数定位的画面。

开场把样本范围放进画面，用一句话告诉读者一个点对应一部电影。保持暗底和旧金色的片头气氛，进入证据时让分数、参照和区域标签高于背景点云。先看整体，再改变比较角度，读者知道重排后的点还是同一批电影。正文再区分总均分、低分比例和年代换向。不同判断分别选尺度和标注，避免把全期均值误当各年代都成立。

**制作入口。** 同一对象可追踪且数量可读时，用稳定 ID 复用标记，画出范围或排序改变。首帧露出编码含义和对象范围，关键帧只强调当下结论有关的组，详情在本章就近打开。切到不同分母或样本后在图旁改口径。浏览器需要逐条操作时沿[保留对象与范围切换](html-motion-playbook.md)接入；同一几何跨页可用[共享主图](briefing-production.md#封面与证据页共用主图)。 [获奖名单](https://awards.data-viz.cn/view/prize.html) · [作者原作](https://xinyd.github.io/Data-Journalism-Dialect-Films/frontend/index.html)

两期、同一对象的对比，先保住看图时的参照。澎湃美数课《140万条铁路数据，见证中国黄金周出行变迁》把北京出发、五小时和同一地图范围留给两期，16 和 102 跟着地图读。正文换城市时仍沿用这套读法。[原作](https://www.thepaper.cn/newsDetail_forward_28849415) · [年度杰出案例名单](https://awards.data-viz.cn/2025/view/prize.html)

## 国际竞赛作品

The Pudding《Is the Love Song Dying?》第 4–7 步先交代一首歌一个点，再保留同类歌曲的颜色，把点铺到时间轴，最后用同一类颜色读占比。读者每步只多学一个关系。做自读报告时，先确定这一章要补哪层证据，再决定是否让图重排或累积。[互动原作](https://pudding.cool/2024/11/love-songs/) · [最佳美感奖](https://www.informationisbeautifulawards.com/news/680-announcing-the-2024-winners)

### Ann Pregler《Genre Mash-Up Madness》

2026 年 Tableau Iron Viz 冠军。实看 Tableau Public 的开场画面和可见控件，详细分析方法来自 Tableau 官方冠军评述。

用手绘书页和故事句式把选择角色与情节的控件嵌进读者已经懂的语境。边缘保留插画，主要问题和选项居于视觉中心。接下来的题材组合分析使用关系图和棒棒糖图，交互有明确出口。插画可以建立画面气质，分析图的形状和读数仍要服从证据。

**制作入口。** 封面先写读者真正要回答的问题，把操作写成业务动作，用对象名、期间和比较关系命名。制作时先保证一个入口能找到分类关系或变化证据，再按[交互做法](html-motion-playbook.md)安排次级控制。让长报告保留一条稳定的阅读主线，让不同章节各用合适的图。经营投屏可由一句结论和会被验证的关键数字开场。 [官方冠军公告](https://www.tableau.com/blog/iron-viz-2026-iron-viz-championship) · [冠军原作](https://public.tableau.com/app/profile/ann.pregler/viz/GenreMash-UpMadness-IronViz26/Opener)

### Moody’s《Office Vacancies Data Story》

获 2024 年 Information is Beautiful Awards 商业分析金奖。浏览器实看 GDUSA 公开四格预览。

亮灯的写字楼外立面让读者先认识分析对象；转入城市详情，背景变浅，空置率、百分点变化和短趋势进入同一组。地图给地域背景，时间图呈现长期基线。深靛青的总览按趋势安排主次，浅底详情用灰和锈橙区分地图的范围与重点。同一题目的封面和分析用不同密度，由语义和颜色承担连贯性。

**制作入口。** 有可授权、贴题的照片时给封面提供地点或情境，分析页把同对象的主数、基期、小图放在一个阅读区。地理图回答位置，时间图回答变化。进入城市详情由同一个城市标识联动 [KPI 组合](kpi-trend-composition.md)与[地图选图](geospatial-maps.md)。如果只有一份汇总结果，适合保留主数及对照，照片与地图按材料适配。 [金奖名单](https://www.informationisbeautifulawards.com/news/680-announcing-the-2024-winners) · [获奖图样](https://gallery.gdusa.com/project/office-vacancies-data-story)

### Lindsey Poulter《How do we compare?》

2023 年 Information is Beautiful Awards 商业分析金奖。选择国家、区域或收入层后，其他同类对象继续作为参照。可以先找对象再跨指标查看，同一个焦点会延续到后续视图。迁移时给对象稳定 ID，选择一次贯穿封面标注、变化图和趋势；以相同口径保留其他对象作参照。 [获奖名单](https://www.informationisbeautifulawards.com/news/636-information-is-beautiful-awards-2023-the-winners) · [作品与交互说明](https://iibawards.herokuapp.com/showcase/6559-how-do-we-compare)

### Voilà《The star of our work》

2022 年 Information is Beautiful Awards 商业分析金奖。团队的年度回顾把各项目编进同一件图形作品，作者试过多种布局后用蜘蛛网安排信息。迁移时先找真正能决定图形尺寸或位置的字段，用同一数据几何做封面，图旁给出读法。需要精准并排比较时再换成共尺图。 [获奖名单](https://www.informationisbeautifulawards.com/news/593-information-is-beautiful-awards-2022-the-winners) · [作者制作说明](https://www.informationisbeautifulawards.com/showcase/4880-the-star-of-our-work)

### Jerónimo Martins《Fast. Forward.》

2026 年 ARC 交互年报金奖，专业零售组。原作先给销售额、利润等集团主数；进入业绩章，再按品牌拆销售增长、列经营原因，深入查询另有图表入口。迁移时让全篇先回答总量，再给同口径分项贡献，最后给长期或对象证据；控件留在需要探索的章节。[获奖名单](https://www.mercommawards.com/arc/awardwinners/categoryWinners/interactive.htm) · [原作总览](https://reports.jeronimomartins.com/annual-report/2025/) · [业绩章](https://reports.jeronimomartins.com/annual-report/2025/management-report/group-performance/focus-on-profitable-growth.html)

这三个做法汇入[规模与增量样板](../examples/source-change/README.md)。选色、章节构图与图形在同一份输入里重建，电力样例与零售换数使用同一个制作入口。

## 转成中文商业交付

### 同一组数怎样长出不同主图

Ferdio 的《1 dataset, 100 visualizations》固定六个数和一套视觉风格，让读者按故事、编码属性或形状筛选。三个国家的图可以用堆叠条讲总数 22 到 33，可以用位置和连线讲丹麦、挪威换位，也可以用同形符号逐处计数。切换问题会改变图形的组合，图形的基本尺度仍能复核。见数先写“一个标记是什么”，再从[基础图形组合](figure-forms.md#从基础图形组合)选一两个等尺候选。 [Ferdio 原作](https://100.datavizproject.com/) · [2023 IIB 入围](https://www.informationisbeautifulawards.com/showcase/6223-1-dataset-100-visualizations) · [图形语法](https://link.springer.com/book/10.1007/978-1-4757-3100-2)

Pew 的时间使用图把抽象的小时数落到读者会读的计时表上。迁移到全天构成时，保留 24 小时分母，在同一角度尺标出 12 小时；起点和角度只表达累计用时。NASA 对 TRAPPIST-1 的官方比较图清楚标记所比的参照与实际含义。迁移到周期与半径共图时，在同图放入一个同尺度、带原值的地球参考圆，给每个行星同时保留两项原数。[Pew 原作](https://www.pewresearch.org/social-trends/feature/how-do-u-s-men-and-women-spend-their-time/) · [NASA 原作](https://science.nasa.gov/asset/webb/trappist-1-system-orbit-comparison/)

### 先设计数据主视觉，再决定互动

2026 Webby 公众票选《Searching for Birds》把鸟类搜索分类画成有题材辨识度的鸟巢，再以季节走势回答另一问。专业奖《Blue Corridors》让迁徙路径保留在同一框架，读者可以换威胁与保护层。迁移时先画一个从数据长出的形状，再找读者值得动手的一次比较。双指标按年变化时，试[双指标走势与对照](../examples/two-measure-story/README.md)：两项离得远，用通栏看差距；末端换位时，把原值和百分点放到图旁。年份只选一次，图、数字与全地区读数同时换。[鸟类原作](https://searchingforbirds.visualcinnamon.com/) · [迁徙原作](https://bluecorridors.org/) · [公众票选与评审奖](https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-data-visualization)

The Pudding 的 IIB 金奖《Is the Love Song Dying?》把主题拆到单条歌曲及其时代，再使用气泡图呈现作品。作者的制作说明把原图形的构造讲到可用表格复做。借用这个方法，起稿先画出数据对应的几何和可以被核对的读数，画面放大后仍能复算。长期差距入口把两条曲线间实际距离直接量出来，入场依次读起期和所选年。 [金奖名单](https://www.informationisbeautifulawards.com/news/680-announcing-the-2024-winners) · [原作](https://pudding.cool/2024/11/love-songs/) · [作者制作说明](https://pudding.cool/process/no-code-charts/)

### 大众读得懂的两层比较

Our World in Data 的《Does the news reflect what we die from?》位列其 2025 年度阅读量第二。它用一组同题图先让读者比较实际分布和报道分布，再用相对倍数解释反差。见数可先给两组可同读的关键数，再给原值与不同统计范围。把自查细节留到正文，让主图直接处理读者面对的反差。[年度阅读排行](https://ourworldindata.org/top-of-the-charts-2025#articles) · [文章与图表](https://ourworldindata.org/does-the-news-reflect-what-we-die-from)

同一阅读榜首《The baby boom in seven charts》用小多图摆开各国的同一问题，再在后续图里换角度。做「两项指标同比反向，历史位置也不同」的报告，先用零线画上下行，再用两条共享日期的原值小趋势给历史位置。各自标单位。首屏能同读三个事实时，正文展开完整趋势供复核。[图文原作](https://ourworldindata.org/baby-boom-seven-charts)

Our World in Data 的年度互动图浏览榜首是二氧化碳排放。Grapher 设计说明区分两件事：看单国细节可以按本国范围缩放，跨国横比需要对齐纵轴。见数把这两个读图动作分到同一页上下两章。上图为相邻两期换位保留细尺和图上读数，下图固定共尺供同年跨地区比较。用切年与切地区核对两个尺度各自的职责。 [互动图排行](https://ourworldindata.org/top-of-the-charts-2025#charts) · [Grapher 设计说明](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)

### AI 作品如何把主张放进图里

Data2Story 的时间日记用一天的真实总量组织文章。Claude 的 Koyna 水库案例用同一容量把首屏大数、蓄水曲线和去向相连。迁移时先从本题选出一个能贯穿的真实参照，把主标题、首屏大数和主图放到同一证据上。可互相核对的数回到同一个尺度；贡献比例、存量份额及总体平均各写清分母或范围。[Data2Story 原作](https://data2story.github.io/new/mtus/blog_opus47_0525_1248/viewer.html) · [Koyna 原作](https://satejp10.github.io/claude-works/works/koyna-monsoon-dashboard.html)

标题要说清原因或反差时，先试用一个构造把关系画完整。分项抵消可用上下同尺横带，先画可加部分，再把抵消量留成可读的缺口；每条真实观测用一个点，时间聚集与孤点同时可见。交互只换焦点和对应原值，刻度与未选数据留在画面上。参照可看 DHL 如何把读数放在真实主题旁、The Pudding 如何保留逐条记录。[DHL 制作案例](https://somethingbig.co.uk/our-work/dhl-ecommerce-industry-trends-report/) · [The Pudding 原作](https://pudding.cool/2026/06/love-story/) · [见数可运行样板](../examples/editorial-evidence/README.md)

提取 AI 案例时同时留一条它失手的证据。PolicyViz 的 Claude 改作与 iMEdD 的公共调查看板都报告过初稿需要复核的数值、地图或布局问题。技术验数与正常速审美各自出证据；技术通过后仍检查标题在讲的关系是否真是首屏最容易看到的那一个。[PolicyViz 实录](https://jschwabish.substack.com/p/i-replicated-two-tableau-dashboards) · [iMEdD 实录](https://lab.imedd.org/en/i-vibe-coded-a-complex-data-visualization-and-analysis-dashboard-heres-what-i-learned/)

选参考时优先用有受众证据的实页。社区票选《A Flight Less Travelled》先让读者做一次有意义的选择；专业获奖的《Sizing Chaos》用读者熟悉的实物轮廓理解数据差异。作品的传播、专业评价和任务适配分别核对。产生一个可复用的图形或阅读顺序，再用另一组真实数据实做。[Iron Viz 评选与社区结果](https://www.tableau.com/blog/iron-viz-2025-where-data-took-flight) · [Sizing Chaos 原作](https://pudding.cool/2026/02/womens-sizing/) · [专业获奖记录](https://www.press.org/newsroom/pudding-journalists-awarded-2026-pamela-tobey-award-excellence-visual-storytelling)

### 路径和快照采用不同推进方式

Circular Brackets 让读者选定一支队伍，再从对阵中找到该队的实际终点。见数用共享队色连起本轮比分、上游连线和详情，把停驻放在比分可读的地方。[原作](https://circularbrackets.app/football/world-cup/2022)

F/m 的历史收益率曲线在播放时锁定纵轴，供读者逐期限比较日期。见数让同一期限始终落在相同的横坐标上，并在新曲线落定时一起显示观察日和已发布读数。CAST+ 把同场到达的元素组织为可编辑的关键帧组；可用来安排同拍读数和停驻。[收益率曲线原作](https://tools.fminvest.com/curve-time.html) · [IEEE VIS 2025 CAST+](https://ieeevis.org/year/2025/program/paper_d997f9c2-6bfc-421f-bfe6-26e0072cbe76.html)

见[路径与曲线样板](../examples/semantic-motion/README.md)。路径题先确认逐步关系，快照题先确认共用横轴和单位。

### 首屏把结论和分项证据放一起

adidas 2025 年报总览把净销售额、增长口径与解释放在同一项；市场章节并列地区名字、增速、销售额，再链接分部。取其同读关系，把判断、两期总量以及能解释结果的关键分项留在第一屏。不同数字采用不同口径时，就地写明各自单位和分母。 [adidas 2025 年报总览](https://www.report.adidas-group.com/2025/en/services/dashboard.html)

《Dithering — Part I》将原始灰度、二值化与密度重建按同一像素展开，动效让读者看明白信息转换。迁移到比较报告时，同一年与同一分项跨原值、占比始终可追踪，新分母随视图出现，数字在已到达的形状上读。 [获奖名单](https://pudding.cool/pudding-cup/) · [作者原作](https://visualrambling.space/dithering-part-1/)

执行与验收见 [规模与增量](../examples/source-change/README.md)。

封面的一次视觉选择服务题眼。内容页按证据密度改构图，阅读先到结论和主图，随后找到前后两期、单位与例外。目录和导航用任务对象命名；一页需要多种读法时分别给总览、对照和逐条查看。字号按中文短语断行及后排读数检验。诗词水墨、电影暗底和手绘书页是各题自己的材料，迁移的是主体、数据和空间的组织方式。

## 验证有没有学到

作品集和参赛候选可按 [Information is Beautiful 官方评分说明](https://new.datavisualizationsociety.org/iib-awards-faqs/) 核对读数准确、创新、可用、有效和美感。先写下看完应该记住的一张图、一个事实，再把图与标题缩到评审预览大小。回来用正常速度看，记下每次进页第一次出现的新证据。检查静止后的画面也能完整阅读。若构成图的次要标签抢主图，可按同一分母合并次要项，在就近附表补足。若放大后仍是同一解读，改成在到位后加一个真实比较或发现。顺序可借鉴 [Visualizing Neglect 作者的制作记录](https://www.visualcinnamon.com/portfolio/visualizing-neglect/) 中从整体、对象到历史证据的安排。投屏执行见[主图占幅和跨页接续](briefing-production.md)。

先给本题三样东西：标题与读者问题、每个主标记对应的数据、下一幕要追的对象。把已成立的做法做成能换数的图形或路由。证据关系改变时改形态，图中的尺度、对象和可读信息一起核对。用另一题从同一制作入口生成首稿，保留生成输入和实际尺寸的画面。机制复现、视觉评价、独立盲评分别记录。
