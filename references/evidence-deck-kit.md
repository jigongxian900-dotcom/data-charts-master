# 见数可运行演示版式

从问题到事实、从事实到页面职责、从页面职责到版式。执行同一份页计划可重建完整的 16:9 演示，也可在三个成稿风格之间切换。

[三套原创风格与版式样张](../examples/evidence-deck/index.html) · [样张的页计划](../examples/evidence-deck/plan.json)

| 风格 | 适配 | 视觉与动效 |
| --- | --- | --- |
| 朱印 | 商务演示、决策汇报 | 朱红色场承载主数，暖白底承载主图，用粗字和实心宽条突出幅度。 |
| 夜潮 | 讲述专题、视觉作品集 | 深墨、暖白和低饱和青。封面长幅轨迹托起叙事，排名用细杆与亮点。 |
| 经纬 | 数据复盘、质询答辩 | 冷白与群青，页侧保留索引，账页与刻线端点对齐。 |

## 选型编号与页角色

| 编号 | 读者任务 | 图形 | 动效 |
| --- | --- | --- | --- |
| poster | 看见题目和样本范围 | 宽度受控的轨迹 | 路径描绘，主数在证据到场时出现 |
| trajectory | 找到趋势、峰值或转折 | 共用时间与数量尺度 | 先铺轨迹，关键点与读数同拍 |
| compare | 比两至六组或时段 | 共零基线横条 | 条形沿原点展开，端点落数 |
| bridge | 看前值、变化和最终值 | 桥接图 | 依次访问前值、增量和最终值 |
| parallel | 比两个或三个异单位指标的增幅 | 同基期变化图 | 保留前后原值，按同一百分比标尺展开 |
| rank | 排序与取舍 | 排名横条 | 依比较顺序展开，强调值随条到场 |
| structure | 识别可加的构成 | 份额带与附读数 | 先出现分段，稳定后展示份额解释 |
| ledger | 查看记录数量、单位或缺失 | 消弱底线的行式账页 | 行和同一行读数一起进入 |
| decision | 回答开场、给后续动作 | 大读数、两至三个步骤 | 短出现，保留阅读时间 |

## 一键生成完整 HTML

1. 从原始数据计算事实。用一个事实键绑定主数、单位、图上数据和注释。
2. 每页只突出一个主数和一句判断。读者要判断覆盖风险时优先突出占比，金额留在证据旁，明确当期分母。同一布局连用时，检查观众是否仍需要比较同一个对象。区分记账金额、订单和商品件数的峰值，再写履约动作。
3. 从样张页计划起稿。顶层提供 `title`、`style`、`source`、`facts`、`charts`、`pages`。结论由素材推导；下列命令按页计划渲染。

```bash
node scripts/build_evidence_deck.cjs plan.json result.html
node scripts/validate_evidence_deck.cjs result.html
```

- `source` 包含 `label`、HTTPS `url`、范围和单位 `note`。
- `facts` 各项用字段 `value`、`format`、`label`、`unit`。格式是 `int`、`number`、`rate` 或 `delta`。百分比以 0–100 输入，百分点用 `delta`，单位填到对应字段。
- `charts` 各项给 `kind`（`trend`、`bars`、`bridge`、`paired`、`share`、`ledger`），给 `rows:[{label,fact},…]`，可加 `mark` 指向应该强调的一行。桥接用前值、变化项、后值的行顺序并核对闭合。同基期图给两个 `periods` 和每组两行同名同单位的数值，前值必须为正。份额带要求构成可加，账页每行自带单位。
- 日期有间隔时，给每一行递增的 `x` 和同单位的 `interval`。例如日趋势使用日期序号和 `interval:1`，超过预期步长的位置留断线，未记录日不填零。
- `pages` 各项给 `layout`、`topic`、一句 `title`、短 `note`、主数 `fact`、证据 `chart`。标题需按词组跨行时，用 `titleLines` 分行，拼接后等于标题。最后一页用 `decision` 和 `actions`。首末页之间按素材安排事实。

放映中方向键翻页、R 重播、O 总览，底部「数据与版式」提供数据来源和三套风格。六位及以上的英镑主数以万英镑显示，原值留在对应图表和主数的悬停说明里。验证脚本检查可复建和主数、结构、运行依赖。用浏览器看实际画幅，检查主数与标题是否碰撞、长标签是否压图、动效结束后是否能一眼校对读数。题材换了，仍需检查标题是否被图和数据支撑。

设计参考借其方法。同一材料由阅读任务选表达，参照 [FT Visual Vocabulary](https://github.com/Financial-Times/chart-doctor/tree/main/visual-vocabulary)；叙事按证据先后编排，参照 [The Pudding 的结构叙事](https://pudding.cool/2018/02/stand-up/)；核查版参照 [英国 ONS 的图表标注指南](https://service-manual.ons.gov.uk/data-visualisation/guidance)；按页面职责选择版式，参照 [归藏的瑞士版式工作流](https://github.com/op7418/guizang-ppt-skill/blob/main/references/layouts-swiss.md)。见数的图形、布局、配色和动画代码随本项目维护。
