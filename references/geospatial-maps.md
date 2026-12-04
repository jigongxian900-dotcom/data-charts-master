# 地理地图：可选区域模块

## 联动地图

打开[区域覆盖与调拨](../examples/geospatial/story.html)或[全球巡检覆盖](../examples/geospatial/world.html)。按空间问题决定填色、面积、双变量或方向。跨期保留同一边界、分档、比例圆尺度和当前区域。地区高亮之后显示原值和分母。切换到流向时沿已知起点、终点和方向展开，再查单条数量。

区域地图可加经过核对的邻接背景。背景只标空间位置。全球概览使用球面 [Equal Earth](https://proj.org/en/stable/operations/projections/eqearth.html)；先把跨反经线的边界切成可投影的环，全球航线交由支持球面裁剪的引擎。每个样例保留边界来源、版本、原文件 SHA-256 与[许可](https://www.naturalearthdata.com/about/terms-of-use/)。浅灰底图、斜纹缺报和实际上报零值分别呈现。

用 `python scripts/build_map_story.py boundaries.json source.json output.html --context natural-earth-context.json` 重建，见[区域输入](../examples/geospatial/story-source.json)和[全球输入](../examples/geospatial/world-source.json)。边界以地区 ID 连接。每期每区需要一条记录，覆盖率由分子和分母复算，调拨数量用定向边计量。区域参考点不能解读为实际行程。全球模式指定 `projection: equal-earth`，地图原值可下载。看成品时优先检查标签、图例、比例和跨期切换。

## 地图实物与复现

同一个离线页面演示两种业务问题。点击地图或国家名称，会同步高亮对应国家与原值行。选中只改变轮廓强调，颜色阈值和比例圆的面积保持固定。

| 要看什么 | 操作与口径 |
|---|---|
| [站点巡检覆盖率](../examples/geospatial/index.html#coverage-rate) | 用分级设色识别地域分布，固定 60%、80%、90% 阈值。表中保留已巡检与应巡检站点数，0% 和缺报分别标记。 |
| [签收量比例符号](../examples/geospatial/index.html#delivery-volume) | 圆面积编码当周签收总量，圆心使用国家代表位置。菲律宾上报 0，孟加拉国未上报，表和地图都保留区别。 |

样例从 [业务数据](../examples/geospatial/source.json) 和 [五国边界与来源记录](../examples/geospatial/boundaries.json) 生成。在技能根目录运行 `python examples/geospatial/build.py`，会更新离线 HTML 与两张可单独打开的 SVG。主要制作链复用 `geo_map.RENDERER`、`validate_composition` 和 `render_variant`。页面内 JSON 下载保留业务、边界、原下载文件 SHA-256 及许可链接。

当前版本用无头 Edge 验证了地图点击、表中键盘选择、原值联查、比例圆面积关系、SVG 和 JSON 下载，以及 1440、600、390 像素视口。18 项地图渲染回归通过。演示为区域概览，不覆盖路线导航、实时流量与逐点地理查询。

## 何时用地图
地理邻接、覆盖、空间分布是问题的一部分才用。只比较国家排名时同时考虑排序条形，不让大国面积代替重要程度。此模块接入现有 CustomRenderer/compose_html，不扩张六类默认枚举。既有 C3 冻结评分不覆盖本地图增量；原冻结样本保留。

- 比率/密度/明确标准化指标：分级设色，显式分母、固定分类阈值。多期比较保持同一阈值。
- 名义状态：分类色，无连续高低暗示；未知类别报错。
- 营业额、门店数等总量：比例符号，面积正比，真实点位与代表位置分开；0无面积，缺失不补0。
- 热力与集聚需要说明带宽、投影和分母。区域渲染器负责区域概览，轨迹优先用独立 HTML。见[实际轨迹核对](../examples/cross-topic/paths.html)。

路径要有对象 ID、坐标、统一时间和实际事件。线段是相邻记录的几何连接，不能当作新增的观测值。多条轨迹相交时，把介于哪两个源时间之间分别标出来。可点的关键事件同步更新地图、UTC 和原值。只给独立阶段汇总时改用单段矩阵或条，保留路径未知。

## 已实现边界
scripts/geo_map.py 的 RENDERER 支持 Polygon/MultiPolygon（含洞）、区域等距圆柱投影（标准纬线取范围中部），分类、分级、面积符号。源数据同源表/逐行coverage/静态SVG出口由原技能包装层提供。业务值与GeoJSON按显式字符串region_id匹配，重复和未匹配报错。缺失值明确保留。
只适合不跨反经线的区域概览：经跨度<=120度、纬跨度<=80度且绝对纬度<75度。该投影非等面积，不用于面积或距离计算。全球、跨反经线/极区必须选成熟 D3 geo/PROJ，不能平移硬拼。
几何仅检查坐标、闭环、非零面积等必要条件；不提供完整自交/洞拓扑修复。来源必须预先核验几何质量；生产GIS应采用成熟空间库验证。
actual锚点必须位于对应区域且不在洞内；representative允许人工代表点，但强制说明并写入SVG，不能当成真实门店坐标。低分辨率国家边界不适用于门店级point-in-polygon判归属。
范围外地区本次不绘制，也不把未绘制世界解释为无数据。上下文底图可按问题另接。示例保留5国边界，不宣称完整东南亚国家覆盖。

## 数据、许可与隐私
GeoJSON采用CRS84经度在前/纬度在后。GCJ-02/BD-09/WebMercator先明确转换，禁止仅换CRS标签。边界源、版本/日期、授权、特别说明必须保留到独立SVG。
Natural Earth公开说明边界数据为公共领域，但精度、争议边界、适用性仍需审阅。当前样例的边界文件保存下载地址、原始 SHA-256 和许可。每个实际地图任务应保存自己的来源记录。中国或争议区域公开交付需采用适当权威边界与说明，不能用生图绘制国界代替地理数据。
本地制作不授权把内部门店坐标发送在线geocoding/瓦片或商业地图服务。此模块不发网络请求、不索取位置权限。不得把OSM开放数据许可等同其公共瓦片可无限量离线下载。

## 成熟路线
D3 geo用于定制投影/静态SVG；Leaflet/MapLibre适合有缩放图层需求的交互地图；大规模点聚合才考虑deck.gl/L7。不因使用地图迁移原图表引擎。
官方参考（2026-11-15实际读取）：
- https://d3js.org/d3-geo （球面几何、裁剪、反经线与绕序）
- https://www.rfc-editor.org/rfc/rfc7946 （GeoJSON）
- https://www.naturalearthdata.com/about/terms-of-use/ （公共领域）

## 实测与未测
18项单元/反例与包装接口测试通过。独立审阅发现最大值<1图例错误、灰底误写缺失、边界日期/备注丢失、长图例、锚点错配和退化环；本轮已修正并新增反例。
正式 compose_html.build(... renderers={'geo': RENDERER}) 生成两张五国概览，真实NaturalEarth轮廓、所有业务数值合成。后台Edge1440/600/390实测无JS异常、外部网络、页面横溢、可见SVG文本越界。截图已实际查看。
这证明有限区域地图与原包装链可用，不证明自主选图、交互探索、PPTX原生编辑或审美9.5。此模块本地合入不等于 GitHub 发布或许可调整，也不继承旧 C3 的评分。

## 下一步
上述已发现问题已独立复核；真实业务样本由用户现有数据提供时补地域覆盖/名称匹配、标注布局、时间/指标联动，并按明确空间问题评审。不能以合成五国样例替代真实地址精度或自主任务验证。
主入口按条件路由：遇到地理比较、位置点位、空间覆盖或流向时按 references/geospatial-maps.md 区分地图任务与普通区域排名，核对坐标/边界/尺度后选择成熟地图实现；离线区域概览可用可选地图renderer。


补充：示例现有国家/数值直接标签、面内锚点引线与两个面积参考圈。边界日期字段在本样例明确是下载日期，不是行政生效日。实物用于有限地图验收，不替代原 C3 盲测或更广范围验证。

## 本地作者接入（可选）
使用与现有自定义renderer相同的输入合同，在producer中加入scripts路径后：
```python
from geo_map import RENDERER
from compose_html import build
html = build(spec, mode='report', theme='ruby', renderers={'geo': RENDERER})
```
chart保留id/kind='geo'/title/question/unit/period/scope/source/rows；每行region_id为字符串，value是数值或null（分类模式为已声明字符串）。map含mode、crs='OGC:CRS84'、features（每项id/name/geometry）、boundary_source/license/date/note。
choropleth另含measure_type（rate/ratio/density/normalized）、denominator、严格递增breaks、数量为breaks+1的十六进制colors。阈值区间左闭右开。categorical另含categories字典（类别→颜色）。
symbols每行anchor=[lon,lat]、anchor_kind=actual/representative；representative必须anchor_note，actual用所提供边界核所属。可选feature.label含point=[lon,lat]（经验证的区域内点）和offset=[dx,dy]；这是作者置标接口，不自动防碰撞，最终必须实看标签和符号。
