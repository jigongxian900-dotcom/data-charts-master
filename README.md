# Jee Charts

**从第一张图到完整报告，把数据讲到可以做决定。**

[![城市节律：沿出行时钟查看早高峰、午间、晚高峰和夜间](docs/showcase/motion/rhythm.gif)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/motion/rhythm.html)

**旗舰动效｜一座城市的晚高峰。** 24 小时、三种出行方式。切换时间，亮起的扇区和累计读数一起变。[进入可操作作品 ↗](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/motion/rhythm.html)

[打开完整作品集 ↗](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/) · [看动效案例](#会动的证据) · [图表图谱](https://jigongxian900-dotcom.github.io/data-charts-master/diagram-atlas.html) · [安装](#安装与第一次使用) · [English](README.en.md)

## 会动的证据

点开画面，试试改变周次、固定权重或追踪分支。

| 01 · 订单怎么回落 | 02 · 为什么合计反而上涨 | 03 · 旧衣最后去了哪 |
| --- | --- | --- |
| [![五周订单，重点跟着周次走](docs/showcase/motion/retail.gif)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/motion/?scene=retail) | [![固定权重，拆开结构反转](docs/showcase/motion/shares.gif)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/motion/?scene=shares) | [![切换分支，追查100件旧衣](docs/showcase/motion/flow.gif)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/motion/?scene=flow) |
| 移动周次，焦点与读数一起走；11 月 21 日是 616 单。 | 固定 1 月渠道权重，核对 2 月 32.8% 与实际 44.4%。 | 切换四条去向，分母固定为同一批 100 件。 |

GIF 是实物界面录制。点任一画面进入可操作页面；下面三案可在同一入口连续切换。订单为公开 UCI Online Retail 数据集的示例汇总；结构和路由为示例数据。

## 打开成品

[![《晚餐晚到了，支援先去哪？》19 页经营演示](docs/showcase/media/dispatch-1.jpg)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/dispatch-deck.html)

**晚餐晚到了，支援先去哪？** 19 页 16:9 动态演示。从晚高峰延迟读数一路推到有条件的改派规则。第 13 页可以改动补传单数，观察该留在北城还是换到东岸。[看完整演示](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/dispatch-deck.html) · [核对源数据](docs/showcase/dispatch-data.json)


### 交互作品选集

| 旧衣去哪儿了 · 流向 | 售后工单 · 分布与层级 |
| --- | --- |
| [![旧衣流向案例](docs/showcase/media/routes.jpg)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/routes.html) | [![售后工单分布案例](docs/showcase/media/density.jpg)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/density.html) |
| 沿路径查看去处与在途差额。 | 下钻六边形密集区，再看支出层级。 |

[![动态演示选段](docs/showcase/media/launch-motion.gif)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/#film)


| 场景 | 成品 | 可以做什么 |
| --- | --- | --- |
| 一页简报 | [两处水尺](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/brief.html) | 找到上下游回线的时间差 |
| 连续报告 | [八天晨读](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/report.html) | 展开逐日读数和观测过程 |
| 经营看板 | [园区充电周报](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/kpi.html) | 在首屏对照峰值、周趋势和服务指标 |
| 归因 | [两条渠道都降，总激活率却升了](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/bridge.html) | 固定渠道占比，拆开渠道内变化和结构贡献 |
| 关系和流程 | [旧衣去哪儿了](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/routes.html) | 沿流向查询去处与在途差额 |
| 分布和层级 | [售后工单与支出](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/density.html) | 从六边形分箱定位密集区域，再在冰柱图查看层级 |
| 缺报下决策 | [校园设施报修复盘](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/repairs.html) | 用待回传范围判断何时改派 |

案例使用模拟数据。

## 同一组数据，两种读法

**开会先看变化，复盘再看原因。** 固定五周订单、比较基准、颜色与来源；只换主图的空间和辅助证据的出场顺序。

| A · 研究版：主图与辅助证据同屏 | B · 决策版：放大关键变化 |
| --- | --- |
| [![研究版，主图和两项辅助指标](docs/showcase/retail-style/retail-study.png)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/retail-style/study.html) | [![决策版，通栏订单趋势](docs/showcase/retail-style/retail-decision.png)](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/retail-style/decision.html) |
| 订单量、每单件数、商品件数放在一次扫读中。 | 主图比研究版宽 27%，看最后两周的变化更直接。 |

[下载练习题和输入](docs/showcase/retail-style/brief.md) · [查看 A/B 方法与数据出处](docs/showcase/retail-style/method.md) · [下载图表计划 JSON](docs/showcase/retail-style/retail-plan.json)

## Jee Charts 5.83.3

[打开最新作品 ↗](https://jigongxian900-dotcom.github.io/data-charts-master/showcase/#latest) · [浏览九类 121 个图表条目 ↗](https://jigongxian900-dotcom.github.io/data-charts-master/chart-library/catalog.html#inventory)

新增连续技术报告入口。用同条件对照模型能力、部署速度和推理费用，五个有序推理档位用独立柱呈现，关键读数可点选。新作品包括 MiniMax M4、DeepSeek V4.1 Flash、微软 FY2026 经营复盘与动态演示，以及洛杉矶港经营看板与年度复盘。

[模型技术报告](references/model-technical-report.md) · [本地图表目录](catalog.html) · [报告版式](report-catalog.md) · [演示版式](presentation-catalog.md)


## 安装与第一次使用

在项目根目录运行安装命令，再选择你正在用的 Agent。

```sh
npx skills add jigongxian900-dotcom/data-charts-master --skill jee-charts
```

也可以用 Git 安装整个技能目录。

**Codex**

```sh
git clone https://github.com/jigongxian900-dotcom/data-charts-master.git .agents/skills/jee-charts
```

**Claude Code**

```sh
git clone https://github.com/jigongxian900-dotcom/data-charts-master.git .claude/skills/jee-charts
```

把数据交给 Agent，在 Codex 中点名 `$jee-charts`，在 Claude Code 中使用 `/jee-charts`。也可以直接把下面的请求和数据一起交给 Agent。

```text
用 Jee Charts 把这份运营数据做成带交互的 16:9 HTML 演示。
开场回答一个经营问题，两期原值和走势先给全，再拆主要变化。
最后给出动作和复核时点。
```

[安装、更新和排错](docs/usage.md) · [技能入口](SKILL.md)

## 配置与依赖

查看单文件 HTML 用现代浏览器，无需额外配置。制作入口使用 Node.js 或 Python，按所选入口准备。自动比较报告或演示首稿需要 Playwright 和 Chromium，可用 `JEE_BROWSER_PATH` 指定浏览器。可编辑 PPTX 交给原生演示工具制作并保存复核。

## 图表与制作索引

| 入口 | 可以找到什么 |
| --- | --- |
| [在线图表目录](https://jigongxian900-dotcom.github.io/data-charts-master/) · [选图依据](docs/catalog.md) | KPI、比较、趋势、分布、结构、关系和目标达成 |
| [图形与动效图谱](https://jigongxian900-dotcom.github.io/data-charts-master/diagram-atlas.html) · [交互示例](https://jigongxian900-dotcom.github.io/data-charts-master/motion-gallery.html) | 路径、时序、状态、区间和对象连续变换 |
| [同数据多种图形](https://jigongxian900-dotcom.github.io/data-charts-master/chart-shapes.html) | 同一比较关系用不同形态表达，可下载 SVG |
| [报告与演示版式](references/report-layouts.md) | A4 单页、连续阅读和会议演示的制作入口 |

从判断任务、口径和缺失值开始。每张图承载一个需要证据的问题，页面负责把这些问题串起来。动效跟着数据关系走，交互用于切换比较、展开明细和追踪对象。

<a id="autonomous-examples"></a>

## 复杂业务案例

[应收交叉核对](https://jigongxian900-dotcom.github.io/data-charts-master/desktop/receivables-reconciliation.html) · [租户与房源匹配](https://jigongxian900-dotcom.github.io/data-charts-master/desktop/tenant-unit-allocation.html) · [市政请求与工作量](https://jigongxian900-dotcom.github.io/data-charts-master/desktop/civic-request-overlap.html) · [六个回归案例及输入](examples/regression/README.md)

## 范围与许可

现行原创新增与修改使用 [PolyForm Noncommercial 1.0.0](LICENSE)，商用另行授权。已有 MIT 授权范围见 [历史授权边界](LICENSE-SCOPE.md)。[商用说明](COMMERCIAL.md) · [贡献指南](CONTRIBUTING.md)
