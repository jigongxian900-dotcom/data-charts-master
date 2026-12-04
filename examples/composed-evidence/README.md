# 同一份数据的三种读法

适用于分项互斥且加回总量，又需要在看构成、精确对照和组间差额之间切换的自读报告。每个分项用稳定 ID 保持名称和角色色。

```sh
node scripts/build_composed_evidence.cjs examples/composed-evidence/day.json day.html
node scripts/build_composed_evidence.cjs examples/composed-evidence/heritage.json heritage.html
```

1. 用 [时间使用](day.json) 或 [世界遗产](heritage.json) 复制字段。为每组给齐 2–6 个同单位的非负分项。用 `pair` 指定差额的被减组与减数组，下标从 0 起。只有每组都闭合为 24 小时才设 `clock: true`。
2. 用圆盘表达整体。展开直尺时，同一组分项顺序、颜色、总量和数值保留，整条中心线弯曲或拉直，每段所占比例在中间帧仍可检查。组间总量相同时，在下方同尺画其他组。总量不等时，各构成视图按所选组分母画，旁边保留绝对读数。
3. 用有符号差额回答组间差异。此步骤换数据含义，直接换到共同零点和原值对照，不把占比长度插值为差额。看三个状态是否各有一个能独立回答的读图问题。
4. 切换数据组、快速折返切换、打开减少动态。确认标题、单位、数值与当前图形匹配。构成按真实量级，差额能核对方向。

## 可迁移的做法

| 原作或方法 | 迁移到见数 |
| --- | --- |
| GoFish 把堆叠、分布、包含和连接定义为图形关系，实例有极坐标带、嵌套格和散点饼。 [论文](https://vis.csail.mit.edu/pubs/gofish/) · [作者示例](https://gofish.graphics/) | 先选阅读动作，再组合图形与坐标。套餐构成可先成盘再展为直带，流向、时序或地理并不需要增加一套固定风格。 |
| The Pudding 的《This is a teenager》用同一批可追踪的人串起不同年龄和问题。 [原作](https://pudding.cool/2024/03/teenagers/) · [2024 IIB 奖项](https://www.informationisbeautifulawards.com/news/680-announcing-the-2024-winners) | 另起一个读图问题时，先说明读者还在看谁。换组、换章或换图时，稳定 ID 和词汇继续跟着同一对象。 |
| Gemini² 将复杂动效拆成有语义的操作，再安排关键帧与时序。 [作者论文](https://idl.uw.edu/papers/gemini2) | 同一量的图形可连续变形。换分母、轴义或计算方法时，引入新基准，再读新图。较长动作要确保第一帧已有上下文，落定后可以停看。 |
