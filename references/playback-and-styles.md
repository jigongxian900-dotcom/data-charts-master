# 见数的经营图表与播放

用一个可以复述的经营判断组织页面。首屏显示两期实数、基准与适用范围，播放时着重揭示“越过哪里、由哪些项组成、哪段没有随整体改善”。结束后，读者仍能核对原始记录，并知道下一步查什么。建议动作取决于可用证据。

## 三套构图与配色

| 风格 / 主题 ID | 可采用的排法 | 颜色取样与作用 |
|---|---|---|
| 酒红经营简报 `wine-brief` | 左侧结论、右侧关键实数，横向比较和目标放在同一图中，图下给下一步 | 取 Paul Tol Muted 的酒红 `#882255` 和靛蓝 `#332288`。酒红突出实测结果，靛蓝描边标记播放位置。 |
| 紫墨编辑复盘 `violet-editorial` | 宋体标题、宽主图、窄边注。重大数字、单位和判断边界靠近证据图 | 取 ColorBrewer PuOr 的 `#542788`、`#B2ABD2`、`#FDB863`。本例颜色区分期点、增加和减少，配有符号和高低方向。 |
| 苔绿运营监测 `moss-monitor` | 跨区汇总放第一行，同刻度小多图横向排布。用一条时间游标并排核查多个对象 | 取 ColorBrewer YlGn 的 `#D9F0A3` 和 `#ADDD8E`。样例用明度区分读数与活动游标，屏幕版深底。报告生成器打印用浅底，仍需看实际输出。 |

基础图和报告的 `--theme` 接受上表 ID。报告可把酒红主题和 `--reading brief` 配用，把紫墨和 `--reading editorial` 配用。[成品页](../examples/motion-styles/index.html)的整页布局由题材决定，使用主题参数只应用颜色。先按数据角色和阅读环境选构图，必要时替换颜色或重排。

色值来源：[Paul Tol 的 Muted](https://sronpersonalpages.nl/~pault/)和 [ColorBrewer](https://colorbrewer2.org/)。使用少量色值和角色设计，出处随交付保留。[Datawrapper 设计师 Lisa Charlotte Muth](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)区分必须精确保留的色值、只需保留色相的语义色和可以替换的分类色。检查相邻色、字号、背景与投影照度。

## 四个实现

1. **越过目标**。固定实测两端、目标线和共同尺度。让描边标记跟着同一渠道从基期走到本期。低于目标但改善的对象保持可见。
2. **按步骤核算瀑布**。先画完整起终点和可加分项，再依次复现增减。正负从实际前项累计值开始。在必须共同理解两个分项时可同期呈现。
3. **同步追踪**。小多图保留每个原始点和完整趋势，统一游标确定同一日。遇到缺报让点与线断开；别把定期快照之间的描边当新增观测。
4. **总体与分层反转**。总体、各层、同权重对照固定在图。单独开示意轨道，在同一帧更新权重分布和比较标记。假设结果始终标明使用的共同权重。

制作参考 [D3 的过渡生命周期](https://d3js.org/d3-transition/control-flow)、[Gemini 的分阶段过渡](https://idl.uw.edu/papers/gemini)、[Apache ECharts Universal Transition](https://echarts.apache.org/handbook/en/basics/release-note/5-2-0/) 和 [The Pudding 的交互工具](https://pudding.cool/resources/)。吸收阶段、对象身份、读者可控节奏与中断语义；样例实现内嵌原创 JavaScript。

## 接入可拖动播放

同一比较口径有清楚端点时，先渲染可离线读的实数图，再内联 `assets/chart-motion.js` 和 `assets/chart-playback.js`。用 `ChartPlayback.create({steps, stepMs, initial, draw})`，由 `draw` 根据 `position, from, to, fraction, keyframe, moving, reason` 更新示意图元。索引范围为 0 到 steps−1，`keyframe` 只在整步有效。把控制按钮接到 `play(1)`、`play(-1)`、`pause()`、`seek(position)`。卸载调用 `destroy()`。默认步长 460 ms，可按实际图面适度调。

飞快切换时从最后可见帧接续。首次和运行中减少动效使用现有运行时，控制层隐藏示意图元。若页面允许暂停和手动定位到中点，打印时隐藏临时图层，保留完整静态实数。色块、读数、权重与图形的业务映射仍由生产者负责。本示例是四组固定合成数据，换题需重算口径、结论、尺度、标注和检验，不当作任意数据渲染器。
