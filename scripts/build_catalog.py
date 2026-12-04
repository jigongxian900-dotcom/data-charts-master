"""Build the offline browser index from the packaged chart examples."""

import json
from collections import defaultdict
from html import escape
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ATLAS = ROOT / "examples/dashboard-atlas"
GROUPS = {
    "指标": ("目标与指标", "进度到了哪里，和目标或基期差多少？"),
    "比较": ("大小与差距", "谁领先、谁落后，差距有多大？"),
    "变化": ("趋势与变化", "什么时候转向、换位或跨线？"),
    "构成": ("构成与占比", "总量由什么组成，各部分怎么变？"),
    "贡献": ("增减与贡献", "哪些项目解释差距，各贡献多少？"),
    "分布": ("分布与区间", "样本集中在哪，差异和不确定性多大？"),
    "关系": ("关系与矩阵", "哪些变量同向，哪些组合值得追查？"),
    "留存": ("批次与留存", "换了批次、月龄或分母之后，结论还成立吗？"),
    "流程": ("流程与流向", "对象实际经过哪几步，由谁接手？"),
    "空间": ("地点与日期", "哪些地方或日期集中？"),
    "综合": ("组合与总览", "哪些证据需要一起看才能采取行动？"),
}

# A motion suggestion describes a reading operation on this chart, independently
# of whether the linked example has an animated implementation.
MOTION = {
    "指标": "先摆当前值、单位和目标，再呈现趋势或差距。目标标记保持固定。",
    "比较": "保留共同基线、名称和读数。重排时按对象 ID 移位，新对象独立显现。",
    "变化": "沿真实时间顺序显现；固定日期、单位和参照，缺报处保持断开。",
    "构成": "先摆总量或分母，再显现构成。同一构成项保持顺序和身份。",
    "贡献": "按可复算的增减顺序显现。起点、基准和终点可直接核对。",
    "分布": "先亮出共同尺度、样本量和分组，再显示分布。切换统计定义时分步换帧。",
    "关系": "固定轴和坐标域，先定位选中的点、行或列，再提供精确值。",
    "留存": "保留批次 ID；同一记录可重排，分母和可比窗随状态明示。",
    "流程": "保持起终点和责任定位，按已知路径逐段点亮；停下来可以核对。",
    "空间": "地图范围或日历位置固定，只聚焦变化地区、日期或度量。",
    "综合": "按读者的检查顺序呈现主指标、解释和明细；保持筛选范围同步。",
}
SPECIAL_MOTION = {
    "bullet": "先让目标刻线和量尺可读，再显现实际条。不同指标只在有共同尺度时比长度。",
    "attainment-ring": "目标刻度固定，单方向揭示实际弧。超额数值用直标或换子弹图。",
    "kpi-compare": "当前值直接可读；依次聚焦同比、环比，分别保留其比较期间。",
    "butterfly": "固定中心类别和两侧同尺度；两侧同步呈现，便于逐行对照。",
    "connected-scatter": "按周期连接同一对象在双变量坐标中的位置，同步标注日期；遇缺报停笔。",
    "forest": "估计值和原区间同步可读。探索实用门槛时只移动门槛，保留零线。",
    "funnel": "阶段条按同批次顺序呈现；保留阶段间比例及其分母。",
    "sankey": "只追踪可证明的路径；合流后保留开始与结束节点，停帧能查到路径。",
    "cohort-triangle": "同一批次移到新坐标时保留其身份；未成熟、未上报和实测零分别显示。",
    "waterfall": "一项一项接到上一个累计点，保留中间和与固定基准。",
    "bump": "按相同对象 ID 沿真实报告期换位。名次与实际量分开读。",
    "stacked": "总量口径稳定时按类别移动边界；分母或测量定义变更就给出独立状态。",
    "actual-forecast": "在最近一次观测处停留，再分段显现情景与区间；保留日期断点。",
}
BASIC = {"rankedbar", "line", "stacked", "percentstack", "waterfall", "box", "scatter"}
ANIMATED = {
    "rankedbar": "ranking", "line": "trend",
    "bullet": "bullet", "waterfall": "waterfall", "percentstack": "stack",
    "donut": "donut", "treemap": "treemap", "sankey": "flow",
    "scatter": "scatter", "heatmap": "heat", "forest": "interval",
}
ALIASES = {
    "rankedbar": "横向条形图|排名图|横条图",
    "grouped-bars": "分组柱图|并列柱状图",
    "funnel": "漏斗图|转化漏斗|阶段转化",
    "bullet": "目标子弹图|子弹条|实际对目标",
    "kpi-spark": "KPI趋势卡|指标卡|迷你图",
    "kpi-compare": "同环比|同比环比|KPI对比卡",
    "attainment-ring": "达成环|目标完成率|进度环",
    "donut": "环图|构成圆环",
    "cohort-triangle": "同期群|同期群留存|队列留存",
    "forest": "试点效果区间|点区间图|置信区间",
    "heatmap": "热力图|矩阵图",
    "connected-scatter": "连线散点|轨迹散点",
}

FIGURE_FORMS = [
    ("same-periods", "同构柱图", "小倍数柱|并排柱状图|三年对比|同尺度对比", "同一个时间顺序比较多项指标。期末直标，量纲一致时共用尺度。"),
    ("milestones", "主次指标带", "KPI|看板首屏|指标卡|里程碑", "首要或当前指标带视觉重心，其余节点有顺序和关系。"),
    ("clock", "时点玫瑰", "玫瑰图|径向图|时段分布", "角度对应时间，扇区面积对应数量。标记有特殊事件的时段。"),
    ("rose", "等角玫瑰", "玫瑰图|周期分布|扇区图", "等角扇区表达重复周期，每瓣面积按区间数量变化。"),
    ("wind", "风玫瑰", "风玫瑰图|方向分布|风向|风速", "罗盘方向定位风向，扇区面积表达频数，分层表达风速档。"),
    ("weighted-sector", "双变量扇区", "份额|强度|极坐标|双编码", "用角度看占比，用着墨面积看该类对总量的贡献，旁列每组的单位强度。"),
    ("ring", "薄环构成", "圆环图|圆环变形|分段环|结构占比", "各项共享分母，环侧直标。把构成和正文放在同一阅读区。"),
    ("meter", "留口达成弧", "仪表图|半圆图|单目标|进度环", "实际对目标或单项占整体。弧线旁保留真实分母。"),
    ("flow", "双侧定量流带", "流向图|桑基图|流带图|去向|分流", "带宽守恒，两端写合计，细路径仍能查到实际值。"),
    ("funnel", "同批余量漏斗", "漏斗图|转化漏斗|阶段流失|转化率", "比较同批对象的阶段余量，单列上一步相比的留存率及流失数。"),
    ("tiles", "计数面积拼版", "矩形树图|面积图|提及人数|构成", "同口径的提及次数决定面积，直接写人数和任务。"),
    ("field", "逐记录点阵", "单位点阵|逐条记录|点图|人群分布", "每个点代表一条真实记录，用组间留白代替背景网格。"),
    ("counted-share", "小比例人数图", "个体|逐人|小分支|候补|低占比|countedShare", "看清少数人占多少。每格一人，分组布局保留实际总数。"),
]

CASE_LINKS = [
    ("看清小额差异", "两年都显示同一个数，原表差多少？", "相同统计口径和货币、显示单位换算及舍入规则。", "在写明范围的局部刻度上直接读两期原值和差额。", "examples/comparison-patterns/cd-revenue.html"),
    ("跨视角追踪", "换一把尺，刚才的产品去了哪里？", "每项有稳定身份、两项坐标和可加的规模。", "固定一个产品，沿同一标记切换散点、排名与份额。", "examples/axis-transition/index.html"),
    ("跨期换位", "哪一季、哪一项超过了原先的领先者？", "各期的对象及名次或原始量，缺报保留缺口。", "停在换位发生的两期，用键盘逐期核对。", "examples/editorial-series/rank-timeline.html"),
    ("区间追读", "换个时段后，起止值和差额是多少？", "真实观测位置、单位、允许的缺失。", "拖选或用键盘选择任意两个有效端点。", "examples/time-window/g17.html"),
    ("服务依赖", "一个服务与谁直接相连？", "每条箭头按已知转发关系绘制。", "查直接上游、下游，拖动或用键盘微调，再恢复全图。", "examples/distribution-and-network/dependencies.html"),
    ("缺报与双变量", "等待和负荷何时分离？", "周、负荷、等待、阈值。每周两项齐全才连轨迹，时序图各留各的缺口。", "按周定位同一对点，观察缺失边界。", "examples/decision-atlas/index.html#capacity"),
    ("状态阶梯与观测", "哪些观测超过当时的上限？", "状态起止区间、状态值、带时间戳的观测。未知状态单独留白。", "先显有效区间，再落观测点。", "examples/variants/index.html#chart-1"),
    ("批次与分母变化", "留存变了，还是比较的批次变了？", "入组日期、批次人数和各月回访数。先圈定两端均成熟并上报的共同批次。", "月龄与日历月换位时保留批次身份，新口径显示相应分母。", "examples/decision-atlas/index.html#cohort"),
    ("完整路径与终态", "从当前环节到哪一个终态？", "完整路径计数或贯穿阶段的对象 ID；只有阶段量时画阶段条。", "先保留对象和节点，再点亮它确实走过的边。", "examples/decision-atlas/index.html#route"),
    ("同箱分布与累计", "样本量不同时怎样比较分布？", "观测值、组别和共同分箱。区分频数、组内比率与累计比例。", "切换统计量时保留横轴，明确切换后的度量。", "examples/variants/index.html#chart-3"),
    ("流程图与实绩", "谁决定下一步，实际卡在哪？", "规则、责任、真实事件与对象 ID。规则图与实测结果标明各自含义。", "先交代规则和责任，再逐段追踪实际事件。", "examples/workflow/index.html"),
    ("指数对照", "规模不同的对象，谁相对同一基期增长更快？", "对象、期间、原值。基期统一，分对象计算指数；缺少正基值时只展示原值。", "保留日期轴，以轻显区分换基后的整组读数。", "examples/comparison-patterns/index.html#index-compare"),
    ("逐期目标偏差", "哪些期间低于各期自己的目标？", "各期同口径实际与目标。统一零线与差值单位，缺报留空。", "只移动当前期焦点，保留整段偏差。", "examples/comparison-patterns/index.html#target-gap"),
    ("达标条码", "未达标是偶发，还是连续出现？", "日期、观测和阈值。用位置与符号区分达标、未达标、缺报，持续长度按实际日期。", "切换对象时保留日期与三类状态的位置。", "examples/comparison-patterns/index.html#status-strip"),
    ("蜂群点图", "各组的原始观测在哪些区间重叠？", "一条记录一个点。横向避让保留真实纵坐标。", "点选或键盘查记录名、分组与原值。", "examples/distribution-and-network/swarm.html#flipper-length"),
    ("六边形分箱", "响应慢的工单，集中在哪些区间？", "逐条配对的响应分钟数、解决小时数及工单 ID。固定网格和计数尺度，分开未配对记录。", "原点和分箱在固定坐标下淡入；点选一格，查到对应工单。", "examples/structure-density/index.html#hexbin"),
    ("冰柱图", "能否从总支出逐层找到造成大头的原因？", "真实父子键和互斥、可加的叶级金额。逐层核对合计。", "沿同一节点 ID 展开分支；切换范围时标出分母并保留返回路径。", "examples/structure-density/index.html#icicle"),
    ("时序矩阵与行列合计", "哪类问题在某周积压，它平时的规模多大？", "按队列和周汇总的同口径计数。合计使用已知值并交代覆盖。", "轻移行列焦点到选中的格子，固定所有数值和尺度。", "examples/structure-density/index.html#matrix-totals"),
]
CASE_PREVIEWS = {
    "六边形分箱": "structure-density/hexbin.png",
    "冰柱图": "structure-density/icicle.png",
    "时序矩阵与行列合计": "structure-density/matrix-totals.png",
    "指数对照": "comparison-patterns/index-plot.png",
    "逐期目标偏差": "comparison-patterns/gap-plot.png",
    "达标条码": "comparison-patterns/strip-plot.png",
    "站点巡检覆盖率": "geospatial/coverage-rate.png",
    "签收量比例符号": "geospatial/delivery-volume.png",
}
CASE_ALIASES = {
    "六边形分箱": "hexbin|六边形散点|密度散点|双变量分箱",
    "冰柱图": "icicle|层级分区|分层构成",
    "时序矩阵与行列合计": "边际矩阵|热力矩阵合计|矩阵边际合计",
    "站点巡检覆盖率": "地图|行政区|分级设色|choropleth",
    "签收量比例符号": "地图|比例符号地图|点位|气泡地图",
}
MAPS = [
    ("站点巡检覆盖率", "哪个区域的覆盖较低？", "区域边界、稳定区域 ID、巡检站点数与应检站点数。分级阈值固定。", "点选区域时保持边界和色阶，只强调对应区域与原值。", "examples/geospatial/index.html#coverage-rate"),
    ("签收量比例符号", "签收总量集中在什么位置？", "区域总量、经核对的坐标或明确标注的代表位置。圆面积与总量成正比。", "选择国家时图表定位保持不变，完整显示零和缺报。", "examples/geospatial/index.html#delivery-volume"),
]

SUPPLEMENTS = [
    ("空间", "clock", "24 小时事件环", "交接集中在一天的几点？", "事件环|时刻|交班|昼夜"),
    ("变化", "fan", "上线时间扇", "各项目何时上线，如今各有多大？", "发布扇|时间扇|上线日期"),
    ("流程", "trace", "逐条归属", "每一条请求最终由谁负责？", "归类|去向|责任组"),
    ("变化", "candles", "开高低收", "期间内报价怎样波动？", "K线|蜡烛图|OHLC"),
    ("构成", "stream", "堆叠面积", "渠道构成和总量怎样一起变化？", "堆叠面积图|分项趋势"),
]


def validate_local_example(href):
    file = href.partition("#")[0]
    if not file or not (ROOT / file).is_file():
        raise FileNotFoundError(href)


def render_business_tasks(tasks, rows, paths):
    charts = {key: (name, paths.get(target, target)) for key, name, _, target, _ in rows}
    html, md = [], []
    for question, condition, keys, *extra in tasks:
        examples = [charts[key] for key in keys]
        if extra:
            same_source = list(extra[0].items())
            for _, href in same_source:
                validate_local_example(href)
            examples = same_source + examples
        links = "".join(f'<a href="{escape(href)}">{escape(name)}</a>' for name, href in examples)
        html.append(f'<li><h3>{escape(question)}</h3><p>{escape(condition)}</p><div class="business-links">{links}</div></li>')
        md_links = " · ".join(f"[{name}](../{href})" for name, href in examples)
        md.append(f"| {question} | {condition} | {md_links} |")
    return "".join(html), md


def render_inventory(charts):
    inventory = json.loads((ASSETS / "chart-inventory.json").read_text(encoding="utf-8"))
    sections = inventory["sections"]
    atlas = {chart["id"]: f'examples/dashboard-atlas/atlas.html#{chart["id"]}' for chart in charts}
    supplement = {key: f"examples/common-charts/{key}.html" for _, key, *_ in SUPPLEMENTS}
    forms = {key: f"examples/figure-forms/index.html#{key}" for key, *_ in FIGURE_FORMS}
    paths = {f"#chart-{key}": href for key, href in (atlas | supplement).items()}
    paths.update({f"#form-{key}": href for key, href in forms.items()})
    rows = [row for section in sections for _, entries in section["topics"] for row in entries]
    ids = {row[0] for row in rows}
    if len(ids) != len(rows):
        raise ValueError("Chart inventory lists an entry twice")
    indexed = {row[0]: (section["id"], row) for section in sections for _, entries in section["topics"] for row in entries}
    relation_ids = [key for group in inventory["relations"] for key in group["charts"]]
    if len(relation_ids) != len(ids) or set(relation_ids) != ids:
        raise ValueError("Assign every chart to one primary AntV category")
    local_variants = inventory.get("example_variants", {})
    if not local_variants.keys() <= ids:
        raise ValueError("Every additional example needs an existing chart")

    atlas_variants = inventory["atlas_variants"]
    form_variants = inventory["form_variants"]
    for registry, ownership in [(atlas, atlas_variants), (forms, form_variants)]:
        used = [key for variants in ownership.values() for key in variants]
        if not set(ownership) <= ids or len(used) != len(set(used)) or not set(used) <= registry.keys():
            raise ValueError("A chart variant has an invalid or duplicate owner")
    if set(atlas) != ids.intersection(atlas) | {key for sub in atlas_variants.values() for key in sub}:
        raise ValueError("Update the chart inventory to cover every atlas entry")
    if any(key in ids for sub in atlas_variants.values() for key in sub):
        raise ValueError("An atlas variant is also an independent entry")
    if set(forms) != {key for sub in form_variants.values() for key in sub}:
        raise ValueError("Register every published form under its chart relationship")
    if not supplement.keys() <= ids:
        raise ValueError("Register the supplemental charts in the chart inventory")

    tasks, task_md = render_business_tasks(inventory["business_tasks"], rows, paths)
    html = []
    md = [
        "# 图表与组合选型索引",
        "",
        "主索引沿用 AntV 的九类数据关系，每种图按主要用途归入一类。KPI、迷你图、复杂图和组合图是制作形式，可在网页目录中横向筛选。",
        "",
        "[浏览可搜索的图表目录](../catalog.html#inventory) · [业务选图规则](chart-catalog.md) · [生成新组合](composition-reasoning.md)",
    ]
    md.extend([
        "", "## 按业务问题找图", "",
        "| 读者要判断什么 | 数据条件 | 可打开的示例 |", "| --- | --- | --- |", *task_md,
    ])
    for group in inventory["relations"]:
        items = []
        md.extend(["", f'## {group["name"]}', "", group["intro"], "",
                   "| 图型 | 读法与数据条件 | 样例 |", "| --- | --- | --- |"])
        for entry in group["charts"]:
            kind, (key, name, reading, target, aliases) = indexed[entry]
            href = paths.get(target, target)
            variants = [(label, atlas[variant]) for variant, label in atlas_variants.get(key, {}).items()]
            variants += [(label, forms[variant]) for variant, label in form_variants.get(key, {}).items()
                         if forms[variant] != href]
            variants += list(local_variants.get(key, {}).items())
            links = [(name, href), *variants]
            for _, url in links:
                validate_local_example(url)
            md_links = " · ".join(f"[{label}](../{url})" for label, url in links)
            md.append(f"| {name} | {reading} | {md_links} |")
            variant_links = "".join(f'<a href="{escape(url)}">{escape(label)} ↗</a>' for label, url in variants)
            search_names = "|".join([name, aliases, *[label for label, _ in variants]])
            items.append(
                f'<li data-inventory-item="{key}" data-kind="{kind}" data-names="{escape(search_names)}">'
                f'<a class="inventory-name" href="{escape(href)}">{escape(name)} ↗</a><p>{escape(reading)}</p>'
                + (f'<div class="inventory-variants">{variant_links}</div>' if variant_links else "") + "</li>"
            )
        html.append(
            f'<details class="inventory-shelf" id="inventory-{group["id"]}"><summary>'
            f'<strong>{escape(group["name"])}</strong><span data-category-count>{len(items)} 种</span></summary>'
            f'<p>{escape(group["intro"])}</p><div class="inventory-topic"><ul>{"".join(items)}</ul></div></details>'
        )
    (ROOT / "references/chart-inventory.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"{len(rows)} distinct entries, {len(atlas)} atlas records, {len(forms)} forms")
    return "\n".join(html), tasks, len(rows)


def render_style_shelf():
    profiles = json.loads((ASSETS / "report-style-profiles.json").read_text(encoding="utf-8"))["profiles"]
    report_links = {
        "signal": "examples/expressive-forms/switch-exact.html",
        "chronicle": "examples/report-kpis/market.html",
        "folio": "examples/report-kpis/states.html",
        "survey": "examples/report-kpis/retail.html",
    }
    groups = [
        ("自读报告", [(profile["name"], profile["intent"], report_links[key]) for key, profile in profiles.items()]),
        ("一页简报", [
            ("版式与柱形试排", "同一份数据上试黑白报刊、酒红出版、海军蓝、松绿年鉴、陶棕图录与深夜蓝。", "examples/editorial-monthly/styles.html"),
        ]),
        ("16:9 演示", [
            ("现代编辑", "以标题和阅读顺序组织证据。", "examples/deck-style-profiles/spotify-modernist.html"),
            ("展陈叙事", "把图形和大数作为画面主体。", "examples/deck-style-profiles/spotify-exhibition.html"),
            ("技术核查", "让尺度、层级与比较位置沿页保持一致。", "examples/deck-style-profiles/spotify-technical.html"),
        ]),
        ("数据形成版面", [
            ("横幅证据", "连续日期占满横宽，库存轨迹和每天的到货、需求对齐。", "examples/specialty-figures/index.html#available-inventory"),
            ("图数并置", "矩阵与关键读数并列，可看到档位、人数和共同对象。", "examples/specialty-figures/index.html#migration-matrix"),
            ("地图主构图", "由覆盖轮廓与坐标组织画面，把站点数字贴到地图旁。", "examples/specialty-figures/index.html#catchment-map"),
            ("精确对账", "单位贴表，齐行比较两期金额与差值。", "examples/question-figure/exact-lookup.html"),
        ]),
        ("数据看板与社媒", [
            ("经营看板", "先看指标的职责，再选首屏布局。", "examples/kpi-operations/index.html"),
            ("社媒信息图", "按内容选择单幅的主图和文字方向。", "examples/social-posters/style-directions/index.html"),
        ]),
    ]
    previews = {"自读报告":"report","一页简报":"brief","16:9 演示":"decks",
                "数据形成版面":"data","数据看板与社媒":"dashboard"}
    cards = []
    for group, entries in groups:
        links = []
        for name, intent, href in entries:
            validate_local_example(href)
            links.append(f'<li><a href="{href}">{escape(name)} ↗</a><p>{escape(intent)}</p></li>')
        image = f'assets/style-previews/{previews[group]}.jpg'
        preview = (f'<a class="style-shot" href="{escape(entries[0][2])}" aria-label="打开{escape(entries[0][0])}实物">'
                   f'<img src="{image}" alt="" loading="lazy" width="1440" height="980"></a>'
                   if (ROOT / image).is_file() else "")
        cards.append(f'<article>{preview}<h3>{group}</h3><ul>{"".join(links)}</ul></article>')
    return "\n".join(cards)


def render_palette_shelf(palettes, period):
    values, limit = period["dailyPeak"], period["limit"]
    peak = max(values)
    low, high = min(*values, limit), max(peak, limit)
    span = max(1, high - low)
    coords = [
        (6 + 128 * index / max(1, len(values) - 1), 36 - 28 * (value - low) / span)
        for index, value in enumerate(values)
    ]
    peak_x, peak_y = coords[values.index(peak)]
    line = " ".join(f"{x:.1f},{y:.1f}" for x, y in coords)
    guide = 36 - 28 * (limit - low) / span
    graph = (
        '<svg class="palette-plot" viewBox="0 0 142 42" aria-hidden="true">'
        f'<line class="reference" x1="6" x2="136" y1="{guide:.1f}" y2="{guide:.1f}"/>'
        f'<polyline class="actual" points="{line}"/>'
        f'<circle class="peak" cx="{peak_x:.1f}" cy="{peak_y:.1f}" r="3.5"/></svg>'
    )
    tiles = []
    for theme in palettes:
        colors = {role: theme[role] for role in ("paper", "ink", "accent", "accent2", "grid")}
        colors["mark"] = theme.get("accentMark", theme["accent"])
        token = ";".join(f"--chip-{role}:{value}" for role, value in colors.items())
        tiles.append(
            f'<button type="button" class="palette-card" style="{escape(token)}" '
            f'data-palette-card="{escape(theme["id"])}" aria-label="使用{escape(theme["name"])}" aria-pressed="false">'
            f'<span class="palette-label">{escape(theme["name"])}</span>'
            f'<span class="palette-reading" aria-hidden="true"><strong>{peak:g}</strong><small>kW</small></span>'
            f'{graph}'
            f'<span class="palette-sample" aria-hidden="true"><i></i><i></i><i></i></span>'
            '</button>'
        )
    return "".join(tiles)


def render_card(chart, index, motion_types):
    key, family = chart["id"], chart["family"]
    preview = f"examples/dashboard-atlas/svg/{index:02d}-{key}.svg"
    demo = f"examples/dashboard-atlas/atlas.html#{key}"
    if not (ROOT / preview).is_file():
        raise FileNotFoundError(preview)
    production = "html-delivery" if key in BASIC else (
        "workflow-diagrams" if key in {"process", "swimlane"}
        else "dashboard-chart-patterns" if family in {"指标", "留存", "综合"}
        else "chart-catalog"
    )
    name = escape(chart["name"])
    motion_link = ""
    if key in ANIMATED:
        motion_id = ANIMATED[key]
        label = escape(motion_types[motion_id]["type"])
        anchor = "hero-chart" if motion_id == "flow" else motion_id
        motion_link = f'<a class="sample" href="examples/motion-gallery/index.html#{anchor}">动效 · {label} <span aria-hidden="true">↗</span></a>'
    if key == "waterfall":
        motion_link += '<a class="sample" href="examples/evidence-bridge/index.html">动效 · 反转解释桥 <span aria-hidden="true">↗</span></a>'
        motion_link += '<a class="sample" href="examples/briefing/cash.json">投屏瀑布输入</a>'
    if key == "funnel":
        motion_link += '<a class="sample" href="examples/evidence-shapes/index.html">动效 · 连续漏斗与比例环 <span aria-hidden="true">↗</span></a>'
    return f'''<article class="chart" id="chart-{key}" data-aliases="{escape(ALIASES.get(key, ""))}">
  <a class="preview" href="{demo}" aria-label="打开{name}样例"><img src="{preview}" alt="" loading="lazy" width="1200" height="820"></a>
  <div class="chart-text">
    <h3>{name}</h3>
    <p>{escape(chart["question"])}</p>
    <details>
      <summary>数据与动效</summary>
      <dl>
        <dt>示例字段</dt><dd>{escape("、".join(chart["columns"]))}</dd>
        <dt>怎么读</dt><dd>{escape(chart["why"])}</dd>
        <dt>动效建议</dt><dd>{escape(SPECIAL_MOTION.get(key, MOTION[family]))}</dd>
      </dl>
    </details>
    <div class="card-links"><a class="sample" href="{demo}">打开样例 <span aria-hidden="true">↗</span></a><a class="sample" href="references/{production}.md">制作说明</a>{motion_link}</div>
  </div>
</article>'''


def render_cases(items):
    cards = []
    order = {name: index for index, name in enumerate(CASE_PREVIEWS)}
    for name, question, data, motion, path in sorted(items, key=lambda case: order.get(case[0], len(order))):
        preview = ""
        if name in CASE_PREVIEWS:
            image_path = f"examples/{CASE_PREVIEWS[name]}"
            preview = f'<a class="case-image" href="{path}" aria-label="打开{name}"><img src="{image_path}" alt="" loading="lazy"></a>'
        cards.append(
            f'<article data-aliases="{CASE_ALIASES.get(name, "")}">{preview}<h3>{name}</h3><p><strong>{question}</strong></p><p>{data}</p><p>{motion}</p>'
            f'<a href="{path}">打开交互样例 <span aria-hidden="true">↗</span></a></article>'
        )
    return "\n".join(cards)


def render_figure_forms():
    cards = []
    for key, name, aliases, question in FIGURE_FORMS:
        stem = "examples/figure-forms"
        preview = f"{stem}/previews/{key}.jpg"
        if not (ROOT / preview).is_file():
            raise FileNotFoundError(preview)
        demo = f"{stem}/index.html#{key}"
        cards.append(
            f'<article class="chart" id="form-{key}" data-aliases="{escape(aliases)}">'
            f'<a class="preview" href="{demo}" aria-label="打开{escape(name)}">'
            f'<img src="{preview}" alt="" loading="lazy"></a><div class="chart-text">'
            f'<h3>{escape(name)}</h3><p>{escape(question)}</p><div class="card-links">'
            f'<a class="sample" href="{demo}">打开动效样例 ↗</a></div></div></article>'
        )
    return "\n".join(cards)


def script_data(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def build():
    charts = json.loads((ATLAS / "source-data.json").read_text(encoding="utf-8-sig"))["charts"]
    motion_file = ROOT / "examples/motion-gallery/data.json"
    motion_types = json.loads(motion_file.read_text(encoding="utf-8-sig"))["cases"]
    cards = defaultdict(list)
    for index, chart in enumerate(charts, 1):
        cards[chart["family"]].append(render_card(chart, index, motion_types))
    # Supplement the relevant shelves without renumbering the original atlas.
    for family, key, title, question, aliases in SUPPLEMENTS:
        stem = f"examples/common-charts/{key}"
        if not all((ROOT / (stem + ext)).is_file() for ext in (".html", ".svg")):
            raise FileNotFoundError(f"Run node scripts/build_catalog_supplements.cjs for {key}")
        cards[family].append(
            f'<article class="chart" id="chart-{key}" data-aliases="{aliases}">'
            f'<a class="preview" href="{stem}.html" aria-label="打开{title}"><img src="{stem}.svg" '
            f'width="1200" height="820" loading="lazy" alt=""></a><div class="chart-text">'
            f'<h3>{title}</h3><p>{question}</p><div class="card-links"><a class="sample" '
            f'href="{stem}.html">打开动效样例 ↗</a></div></div></article>')
    if set(cards) != set(GROUPS):
        raise ValueError(f"Update the catalog groups for {set(cards) ^ set(GROUPS)}")
    nav, sections = [], []
    # Place the production KPI preview in its own business section.
    kpi_preview = '''<article class="spotlight">
      <h3>看板首屏 KPI</h3>
      <div class="spotlight-links"><a href="examples/kpi-operations/index.html">对比三版首屏</a><a href="examples/kpi-brief/overview.html">查看基础指标带</a><a href="examples/evidence-shapes/index.html">单项比例环</a><a href="references/kpi-dashboard-routing.md">按指标职责选版</a></div>
    </article>'''
    for family_index, (family, (name, question)) in enumerate(GROUPS.items(), 1):
        anchor = f"group-{family_index}"
        nav.append(f'<a href="#{anchor}">{name}</a>')
        spotlight = kpi_preview if family == "指标" else ""
        sections.append(
            f'<section class="group" id="{anchor}"><header><h2>{name}</h2><p>{question}</p></header>'
            f'{spotlight}<div class="cards">{"".join(cards[family])}</div></section>'
        )
    colors = json.loads((ASSETS / "color-system.json").read_text(encoding="utf-8-sig"))
    themes = {theme["id"]: theme for theme in colors["themes"]}
    visible_palette_ids = colors["priority_theme_ids"]
    palette_ids = list(dict.fromkeys([*visible_palette_ids, *colors["featured_theme_ids"], *themes]))
    palettes = [themes[key] for key in palette_ids]
    inventory, tasks, count = render_inventory(charts)
    source = json.loads((ROOT / "examples/kpi-operations/source.json").read_text(encoding="utf-8-sig"))
    template = (ASSETS / "catalog-template.html").read_text(encoding="utf-8")
    page = (template.replace("{{NAV}}", "\n".join(nav))
            .replace("{{BUSINESS_TASKS}}", tasks)
            .replace("{{INVENTORY}}", inventory)
            .replace("{{INVENTORY_COUNT}}", str(count))
            .replace("{{STYLE_SHELF}}", render_style_shelf())
            .replace("{{PALETTE_SHELF}}", render_palette_shelf(palettes[:len(visible_palette_ids)], source["periods"][0]))
            .replace("{{CHARTS}}", "\n".join(sections))
            .replace("{{FIGURE_FORMS}}", render_figure_forms())
            .replace("{{CASES}}", render_cases(CASE_LINKS))
            .replace("{{MAPS}}", render_cases(MAPS))
            .replace("{{VISUAL_CSS}}", (ASSETS / "visual-language.css").read_text(encoding="utf-8"))
            .replace("{{VISUAL_JS}}", (ASSETS / "visual-language.js").read_text(encoding="utf-8"))
            .replace("{{VISUAL_PALETTES}}", script_data(palettes))
            .replace("{{VISIBLE_PALETTES}}", str(len(visible_palette_ids)))
            .replace("{{VISUAL_PERIOD}}", script_data(source["periods"][0])))
    (ROOT / "catalog.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
