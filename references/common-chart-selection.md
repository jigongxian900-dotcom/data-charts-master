# 常用图从哪里起稿

先读业务问题，确认观察单位、基准和缺报情况，再选符合下表的输入。选好关系就到[原图表目录](../catalog.html#library)打开对应样板，沿用其表现形式。表里的编号用于复核本轮对照范围，生产代码和样板都由见数提供。

|要回答的问题|见数首选与输入|对照 Lieflat 的图形或适用边界|
|---|---|---|
|分类高低、一个孤立的数|分类条形 categories；单值 actual|F1/F5、G3；单独人数保留数字和单位|
|各期怎样变化|折线 periods；强调非负存量的走势加 volume|F2/F3；缺期填 null，让折线断开；相邻时间等距或先补齐周期|
|几部分合成总体|构成带 categories + exhaustive；二项可加分组用 pairs + partsOfWhole|F4/F7、G4；总和必须有意义，多选率分别比较|
|两组或同对象前后差多少|哑铃 pairs + labels|F6/F12；固定同一量纲与对象，一行两个端点|
|一项占比或达成、警戒线、多人对标|actual 与 denominator 或 target 选环；增加 thresholds 选仪表；多对象 targets 选子弹|F11；纯总数或无有效分母退主数字|
|净额怎样形成|opening 与有序 changes 选瀑布|F9；分项可加，总和核对期末|
|两个数如何相关|points + 两轴名称选散点|F8；一行是同一对象的成对观测|
|两类维度哪个格子高|cells 选矩阵|F10/L16；缺格留白，0 必须明确提供|
|分布密度或分位数|连续边界和频数 bins 选直方；fiveNumbers 选五数箱线|F14/F15；不等宽组距用面积编码频数，箱线须说明须端定义|
|层级各占多少|hierarchy 的父、子和正权重选矩形树图|F13；仅有归属关系时改用逐条归属|
|构成随期变化|seriesTotals 与 labels 选堆叠面积|F16；期间对齐、分项可加、类别身份稳定|
|一段内的开高低收|ohlc 选开高低收图|F17；缺任何一值先补证据|
|哪一步流失|stages + 同批 cohort + nested 为真，选连续漏斗|L13；人数应逐级不增。独立阶段事件只显示各自计数|
|一天中什么时间发生|events 与 zone 选 24 小时事件环|对照年度海报的循环时间；看跨日时长改用线性时间轴|
|何时上线、现在多大|launches 的名称、日期、同单位现值选时间扇|L1；角度编码上线日期，从同一内圈量起的线长编码现值。日期太密转线性图|
|单条记录归到哪里|assignments 的记录 ID / 组别选逐条归属|L5/B3 的追踪任务；一条记录一个终点。多段真实流向走原有[路径入口](workflow-diagrams.md)|

## 制作

从技能根目录运行。单个业务关系输入参考 samples.json 中相应一项。多图传 title、scope、source 与 observations 数组。
以两组 × 多对象 × 成功／其余的完整计数表出分析稿时，使用 berkeley.json 的 counts 契约，每行五项依次为对象、甲成功、甲其余、乙成功、乙其余。分母从两项相加得到，零分母的对象不进入比率对比。输入无需图名、版式或颜色。

```sh
node scripts/build_common_report.cjs examples/common-charts/berkeley.json report.html
node scripts/build_catalog_supplements.cjs
```

## 见数的版面与动效

根据所选原样板确定字体、字级和色彩角色。多组比较时优先保持同组同色。图例、读数和单位靠近图。条从共同起点展开，连线沿去向显现，分布和时刻图按观测顺序出现。读数在终态保留。关系图允许键盘定位和点选后持续显示单条去向。

风格研究取自 [Claude Artisan](https://github.com/ara-mkr/claude-artisan/tree/main/design-language) 的跨组件一致性检查，以及 [Awesome Design MD](https://github.com/VoltAgent/awesome-design-md) 的字体、字级和颜色角色分工。图形按本技能的数据契约绘制。时空地图、网络、履约分布及复杂路径继续从[完整目录](../catalog.html)起稿。
