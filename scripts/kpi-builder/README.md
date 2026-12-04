# KPI 构建器

该入口位于技能真源，只呈现**已按业务口径聚合**的指标，不自行查数、聚合、选题或保证审美。生成的 HTML 自包含；页面是否适合业务问题仍须实看和核数。

[看板首屏](../../examples/kpi-brief/overview.html)以同一行快速浏览主 KPI 与两个支撑指标。[签收简报](../../examples/kpi-brief/index.html)给主指标更大的证据区。两版使用同一份[可替换数据](../../examples/kpi-brief/source.json)。

## 生成与验证

在工作区根目录运行（也可用可用的 Python 替代 `uv run --no-project python`）：

```powershell
uv run --no-project python shared/skills/jee-charts-master/scripts/kpi-builder/kpi_builder.py <输入.json> <输出.html>
uv run --no-project python shared/skills/jee-charts-master/scripts/kpi-builder/kpi_builder.py <输入.json> <输出.html> --layout overview
uv run --no-project python -m unittest discover -s shared/skills/jee-charts-master/scripts/kpi-builder -p test_builder.py -v
node shared/skills/jee-charts-master/scripts/kpi-builder/verify.cjs <空的可写验证目录>
```

浏览器验证依赖 Playwright 与无头浏览器；`PLAYWRIGHT_MODULE` 指定已安装模块，`BROWSER_CHANNEL` 可指定浏览器，`KPI_PYTHON` 可指定 Python。验证输出写入调用者提供的目录；若该目录包含同名生成文件，脚本会停止，避免误读旧证据。`verify.cjs` 检查趋势输入顺序、不等间隔日期、缺报/零、跨状态和部分键盘行为；它不能证明所有场景、审美或真实读屏器可用。

## 数据契约

输入 `title, scope, source, states[]`；每个 state 有 `id,label,metrics[]`。不同状态保留相同指标身份、顺序、单位与方向。每个 metric 包含 `id,label,value,unit,kind,polarity,period,definition`；`kind` 为 `number|percent`，百分数以 5.1 表示 5.1%，不是 0.051；`polarity` 为 `higher|lower|neutral`；`value` 是有限数或 `null`。

顶部可选 `primaryMetric` 指向已有指标 ID。设置后该指标占主要版面；未设置时为同级指标。顶部 `theme` 使用见数配色 ID，默认 `ruby`。
顶部可选 `layout` 为 `brief` 或 `overview`，CLI 的 `--layout` 优先。简报将主证据与次指标分栏。看板首屏要在同一指标带扫读，主卡兼有趋势和目标时，优先在数字旁直标目标并保留一条趋势；原值详情仍可核对目标。

指标可选 `precision`（0–6）、`comparison:{label,value}` 或 `comparisons:[{label,value}]`（一至两项，标签唯一）、`trend:[{date,value}]` 与 `trendLabel`、`target` 与同期间 `targetPeriod`。

- 有 target 时呈现目标；未知或零目标说明原因，负目标和跨期目标拒绝。`lower` 的目标是上限，显示低于、达到或超过；`neutral` 只标参照差。率类直接报告目标差的百分点，正目标的数量指标可同时给达成率。
- trend 非空时呈现趋势。有当期目标时，趋势和子弹图分别显示。`null` 是缺报并断线，真实零保留。按来源标出确实缺报的期间，不从未提供的期间推断缺报或零。
- 率类比较使用百分点；非正基期不计算常规增幅。显示精度不会改写详情和下载中的原始数值。

### 趋势时间顺序与间隔

趋势按输入顺序表达时间，构建前必须**严格升序**；乱序、重复日期和同一条趋势混用时间粒度会报错，不静默排序或生成错误图。支持同一条趋势内统一使用：`YYYY-MM-DD` 日、`YYYY-MM` 月、`YYYY-Q1` 至 `YYYY-Q4` 季、ISO `YYYY-Www` 周，或纯数字期次字符串。无效日期与不存在的 ISO 周会拒绝。跨年和不等间隔按时间实际距离定位，不会当成等间距。

对没有年份的“1月”“周一”或自定义阶段等**无法独立确定时间先后的文本**，每个点必须提供有限数值 `order`，并以该顺序严格递增。例如 `[{"date":"阶段甲","order":0,"value":2},{"date":"阶段乙","order":2,"value":4}]`；横轴按 `order` 的相对间距定位。`order` 由调用者根据业务提供，不会自动猜年份、周序或周期；字符串与可解析日期不在同一条趋势里混用。单个自定义点无先后关系，可不提供 `order`。

**兼容变化**：以往任意文本标签在没有时间序号时会按数组顺序画线；现在多点此类输入必须显式提供 `order`，旧的乱序及混合粒度数据会被拒绝。已有正确升序的标准时间、数字期次输入不需修改。数据需保持真实口径；代码只验证格式与顺序，不证明趋势分母、日期来源或业务数据正确。

修订只影响之后重新生成的 HTML；此前已生成的单文件不会自动更新，应重新生成并核验。

## 交互与动效边界

支持键盘切换期间、打开/关闭详情，Escape 后焦点回到触发按钮。换期间时，期间、真实读数、比较和目标差一起切换，图形只做短淡入。初始和运行中减少动态、打印和导出均使用完整读数。

支持的指标和状态数量、极端数值、目标及校验以 `kpi_builder.py` 的实际契约为准。旧候选阶段的截图和浏览器结果保留在工作区原候选目录，它们不自动证明当前文件质量；本版本应运行上面的验证命令并保留本次结果。
