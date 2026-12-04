"""Build two offline maps from the validated regional renderer and source records."""

from html import escape
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
SCRIPT_DIR = HERE.parents[1] / "scripts"
sys.path.insert(0, str(SCRIPT_DIR))

from chart_html import theme_credit, theme_css
from compose_html import data_url, safe_json, static_svg, validate_composition
from custom_chart import render_variant
from geo_map import RENDERER

SVG = "{http://www.w3.org/2000/svg}"
ET.register_namespace("", SVG[1:-1])


def read_json(name):
    return json.loads((HERE / name).read_text(encoding="utf-8-sig"))


def build_specs(source, boundaries):
    rows = source["rows"]
    meta = {
        "crs": "OGC:CRS84",
        "features": boundaries["features"],
        "boundary_source": "Natural Earth 1:110m · Admin 0",
        "boundary_license": "公共领域",
        "boundary_date": "下载于 " + boundaries["downloaded"],
        "boundary_note": "区域概览使用概化边界；仅绘制列出的五国。",
    }
    common = {key: source[key] for key in ("source", "scope", "period")}
    common["kind"] = "geo"
    rate_rows, volume_rows = [], []
    for row in rows:
        region = row["region_id"]
        actual, planned = row["inspected"], row["planned"]
        if actual is not None and (not isinstance(planned, int) or not 0 <= actual <= planned):
            raise ValueError(f"{region}: confirm 0 ≤ inspected ≤ planned")
        rate = None if actual is None or not planned else round(actual / planned * 100, 1)
        rate_rows.append(dict(region_id=region, value=rate, inspected=actual, planned=planned))
        volume_rows.append(dict(
            region_id=region,
            value=row["deliveries_10k"],
            anchor=boundaries["anchors"][region],
            anchor_kind="representative",
            anchor_note="国家代表位置；坐标用于圆的位置。"
        ))
    return dict(title=source["title"], charts=[
        dict(common, id="coverage-rate", title="哪些区域的站点巡检覆盖偏低？",
             question="比较已巡检站点占应巡检站点的比例。", unit="%", rows=rate_rows,
             map=dict(meta, mode="choropleth", measure_type="rate", denominator="当周应巡检站点",
                      breaks=[60, 80, 90], colors=["#f3dfcf", "#d9a28e", "#b66359", "#7f2539"])),
        dict(common, id="delivery-volume", title="签收总量主要分布在哪里？",
             question="比较各区域当周已签收单的绝对规模。", unit="万单", rows=volume_rows,
             map=dict(meta, mode="symbols")),
    ])


def annotate_view(svg, chart, names):
    """Attach stable region IDs to view marks. The export stays renderer-original."""
    root = ET.fromstring(svg)
    root.attrib.pop("role", None)
    paths = list(root.findall(SVG + "path"))
    for feature, path in zip(chart["map"]["features"], paths, strict=True):
        path.set("data-region", feature["id"])
        path.set("class", "area")
    if chart["map"]["mode"] == "symbols":
        circles = [node for node in root.findall(SVG + "circle") if node.find(SVG + "title") is not None]
        known_rows = [row for row in chart["rows"] if row["value"] is not None]
        for row, circle in zip(known_rows, circles, strict=True):
            circle.set("data-region", row["region_id"])
            circle.set("class", "bubble")
            circle.find(SVG + "title").text = names[row["region_id"]] + " · " + value_text(row, chart["unit"])
    redundant_notes = (
        "代表定位 ", "区域等距圆柱投影", chart["map"]["boundary_source"], chart["map"]["boundary_note"],
    )
    for node in root.findall(SVG + "text"):
        if (node.text or "").startswith(redundant_notes):
            root.remove(node)
    box = root.attrib["viewBox"].split()
    height = max(float(node.attrib["y"]) for node in root.findall(SVG + "text")) + 17
    box[3] = str(height)
    root.set("viewBox", " ".join(box))
    root.find(SVG + "rect").set("height", str(height))
    return ET.tostring(root, encoding="unicode")


def value_text(row, unit):
    return "缺报" if row["value"] is None else f"{row['value']:g}{unit}"


def panel(chart, names, theme):
    key = chart["id"]
    result = render_variant(chart, RENDERER, "desktop", theme)
    vis = annotate_view(result.svg, chart, names)
    svg_export = static_svg(result.export_svg, theme, chart=chart, palette_credit=theme_credit("ruby"))
    (HERE / (key + ".svg")).write_text(svg_export, encoding="utf-8")
    is_rate = chart["map"]["mode"] == "choropleth"
    headings = ("已巡检", "应巡检", "覆盖率") if is_rate else ("签收量",)
    extra_headings = "".join(f'<th scope="col">{h}</th>' for h in headings)
    table_rows = []
    for row in chart["rows"]:
        region = row["region_id"]
        value = value_text(row, chart["unit"])
        detail = value
        values = [value]
        if is_rate:
            actual = "—" if row["inspected"] is None else str(row["inspected"])
            planned = "—" if row["planned"] is None else str(row["planned"])
            detail = "分子、分母均未上报" if row["inspected"] is None else f"已巡检 {actual} 家 / 应巡检 {planned} 家"
            values = [actual, planned, value]
        elif row["value"] == 0:
            detail = "已上报 0 万单；代表点无数量圆。"
        elif row["value"] is None:
            detail = "本周签收量未上报。"
        else:
            detail = "圆的面积对应签收总量。"
        tds = "".join(f"<td>{escape(part)}</td>" for part in values)
        table_rows.append(
            f'<tr><th scope="row"><button type="button" data-country="{region}" '
            f'data-value="{escape(value, quote=True)}" data-detail="{escape(detail, quote=True)}" '
            f'aria-pressed="false">{escape(names[region])}</button></th>{tds}</tr>'
        )
    text = "颜色编码巡检覆盖率，分级阈值固定。0% 是已报告的结果，灰色表示缺报。" if is_rate else "圆面积与签收总量成正比。背景不编码总量，圆心仅定位到国家代表位置。"
    table = "".join(table_rows)
    label = "比率分级设色" if is_rate else "总量比例符号"
    selection = chart["rows"][0]
    selection_name = names[selection["region_id"]]
    return f'''
    <section id="{key}" class="map-section" aria-labelledby="{key}-title">
      <header class="case-header"><div><p class="chart-kind">{label}</p><h2 id="{key}-title">{escape(chart["title"])}</h2></div>
        <a class="svg-export" href="{data_url(svg_export, 'image/svg+xml;charset=utf-8')}" download="{key}.svg">下载 SVG</a></header>
      <div class="case-body">
        <figure><div class="map-viewport">{vis}</div><figcaption>{text}</figcaption></figure>
        <aside aria-label="国家原值">
          <div class="selection" aria-live="polite"><p data-country-name>{escape(selection_name)}</p><strong data-country-value>{escape(value_text(selection, chart["unit"]))}</strong>
            <p data-country-detail>选择国家，展开原值。</p></div>
          <table><caption>{escape(chart["question"])}</caption><thead><tr><th scope="col">国家</th>{extra_headings}</tr></thead>
          <tbody>{table}</tbody></table>
        </aside>
      </div>
    </section>'''


def main():
    source = read_json("source.json")
    boundaries = read_json("boundaries.json")
    spec = build_specs(source, boundaries)
    validate_composition(spec, {"geo": RENDERER})
    theme = theme_css("ruby")
    names = {feature["id"]: feature["name"] for feature in boundaries["features"]}
    fields = {
        "PANELS": "\n".join(panel(chart, names, theme) for chart in spec["charts"]),
        "SOURCE": safe_json({"business": source, "boundaries": boundaries}),
        "SCRIPT": (HERE / "interaction.js").read_text(encoding="utf-8"),
        "BOUNDARY_LICENSE": escape(boundaries["license"], quote=True),
        "BOUNDARY_URL": escape(boundaries["source"], quote=True),
        "PERIOD": escape(source["period"]),
        "TITLE": escape(source["title"]),
        "SCOPE": escape(source["scope"]),
        "DATA_SOURCE": escape(source["source"]),
    }
    template = (HERE / "template.html").read_text(encoding="utf-8")
    (HERE / "index.html").write_text(re.sub(r"@@([A-Z_]+)@@", lambda match: fields[match[1]], template), encoding="utf-8")


if __name__ == "__main__":
    main()
