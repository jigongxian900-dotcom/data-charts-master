# 图形样式与整页选样

选好能回答业务问题的图，再决定要展示哪一种标记。默认成稿用选定的一种。比较风格时用同一组数据，固定尺度、对象、样本范围与计量单位。区别体现在读数顺序、标记轮廓和报告版式。先从商务、艺术、研究三个方向推荐候选，允许继续探索。

[浏览同数据选样](../examples/chart-shapes/index.html) · [整页报告选样](../examples/chart-shapes/index.html#reports) · [Lieflat 整页参考](../examples/chart-shapes/index.html#references)。

[图形库](../examples/chart-shapes/index.html)内的「成套方向」提供商务钢蓝、研究纸墨、艺术靛朱、展讯深梅和监控夜场。先用组合预览，再试独立的图形、配色和图标。检查纸面明度、色温和强调角色能否拉开距离。

## 按数据关系浏览

用 Tableau 的 Visual Vocabulary 关系入口。先选读者想比较的关系，再看具体图形和艺术取向。一个图形可服务多个关系，入口按本次信息任务归类。

| 关系 | 问题 | 同数据实物 |
|---|---|---|
| 偏差 | 距参照偏了多少 | 各物种中位体重与全体中位数的有符号差 |
| 相关 | 两个量是否一起变化 | 体重与鳍长的 342 条成对观测 |
| 排名 | 谁在前，是否并列 | 三个物种中位体重，共零线与有效样本量 |
| 分布 | 个体集中在哪里，有多少重叠 | 342 个实际观测点；按体重定位，纵向只避让 |
| 时间变化 | 在哪些时段记录多少 | 三年记录量；图注说明样本随年份变化 |
| 部分与整体 | 总体由哪些部分组成 | 同一批次的 344 条记录，三个物种互斥可加 |
| 量级 | 某组有多大 | 三个物种的原始样本量，共零线且保留组序 |
| 空间 | 不同位置看到怎样的组合 | 岛屿与物种计数矩阵；缺坐标时按地区核对，坐标齐全用[地图](geospatial-maps.md) |
| 流向 | 同一对象由哪里去往哪里 | 需要真实连边或跨期身份。该数据没有路径，图形库链接到独立流向专题 |

## 图形、配色、图标与版式

- **商务首推瑞士商务**。共用对齐线，强调焦点与直接标注。图表中的线有实际职责，用白空间组织阅读。[MoMA 瑞士平面设计作品](https://www.moma.org/artists/4154-josef-muller-brockmann)
- **艺术首推木版套色**。用平涂轮廓、不对称留白和少量方向性；位置信息下的每个标记仍对应一个观测。[大都会艺术博物馆木版印刷](https://www.metmuseum.org/ja/essays/woodblock-prints-in-the-ukiyo-e-style)
- **第三种首推自然志图谱**。让细标记和旁注承载细节，边界、缺失、并列在读者需要它们的位置出现。
- 另有包豪斯几何、装饰艺术、极简点线、构成主义、风格派网格、水墨册页、多边形拼嵌、新艺术曲线。分别迁移字形、构图、色面或二维标记；图中有尺度的形状保持同一比例。[包豪斯德绍](https://bauhaus-dessau.de/en/exhibitions/sbstz/) · [V&A 装饰艺术](https://www.vam.ac.uk/articles/an-introduction-to-art-deco) · [MoMA 构成主义](https://www.moma.org/collection/terms/constructivism) · [MoMA 风格派](https://www.moma.org/collection/terms/de-stijl) · [大都会艺术博物馆中国手卷](https://www.metmuseum.org/ko/essays/chinese-handscrolls) · [伊斯兰几何](https://www.metmuseum.org/pt/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-three/primary-characteristics-of-islamic-geometric-decoration) · [V&A 新艺术](https://www.vam.ac.uk/articles/art-nouveau-an-international-style)
- 单独试配色与图标。色板有纸面、正文、辅助文字、边界、强调和类别角色。图标用于导航或提示。数量编码交给带计量说明的真实标记。整页先选主图职责、阅读顺序、版心和密度，再选合适的配色和图标。

## 逐条记录与证据动效

1. 为每条观测保留可回查的 ID、原值、单位、来源和缺失状态。一个标记等于一条记录时，在图注直接写明。使用样本文件行码时说明它是行标识。
2. 量级图给共用零线，趋势给真实时间轴，点图锁定真实数值位置。可以转置构图，同时明确标注轴名和单位。避让可使用未承载度量的方向，在图旁说明。汇总标记旁留分母或有效样本量，重复纹理不得冒充计数。
3. 让证据按有意义的次序进场。样本依实际数值或分组展开，再出现中位数。端点跟随条形完成；等读数落稳后给足停留。静态与减少动效下保留完整证据。
4. 验收同一条记录能从标记和编号回到完全相同的原值。缺失仍在原始表中，在不支持的量轴上不画点。核对色板对比度、主图尺寸与全部标注，再验播放、重放和报告版式。

用 `node scripts/build_chart_studio.cjs examples/chart-shapes/penguins.csv examples/chart-shapes/index.html` 重建本套实物。输入是 [Palmer Penguins 的原始 CSV](https://github.com/allisonhorst/palmerpenguins/blob/main/inst/extdata/penguins.csv)，可离线重建。数值域与标题服务该案例；新题按上述步骤选择相应生成器或自定义实现。

## 基础出图接口

[原图形参数样例](../examples/chart-shapes/legacy.html)保留 SVG 下载。下表记录基础生成器可直接枚举的选项。

| 图型与阅读任务 | 内置选项 |
|---|---|
| 排名与差额，横条或竖柱 | 实心柱 `solid`、端点杆 `pin`、刻痕柱 `notched` |
| 观测随时间变化 | 折线 `solid`、观测点 `observations`、刻点折线 `ticks` |
| 观测在两维尺度的分布 | 圆点 `solid`、透底圆环 `rings`、菱形点 `diamonds` |
| 显示可加增量、净变动和小计 | 实块瀑布 `solid`、线框瀑布 `frame`、刻痕桥 `notched` |
| 组内部分与总量 | 色块拼合 `solid`、线框分段 `frame`、刻痕分段 `notched` |
| 样本密度和分位位置 | 箱体 `solid`、四分位粗轨 `rail`、四分位括号 `brackets` |

差额柱三种都守住零线和负值方向。观测点与折线共享支撑范围，折线跳过缺测。散点保留中心坐标，若大小承担第三变量，改形状时核对面积标尺。瀑布、构成和分位区间保留原来的两端。刻痕不代表独立观测。

自定义图可以比较实带、细描边带和带内明暗标注等做法，宽度和端点关系保持一致。用版式、注释或交互辅助读数时，给出读者能感知的差别。需要选样时同时推荐一款，单独保留选样，正式成稿统一应用选定款。

`python scripts/build_chart_shape_gallery.py --input spec.json --output choices.html` 用同一输入生成内置图型的选样页。各款 SVG 可单独下载。在普通出图或报告合同的图对象上设置 `shape` 使用该样式。柱图可用 `orientation: "vertical"`；长标签或类别多时用横条。
