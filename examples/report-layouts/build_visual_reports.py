"""Build the three offline report formats with shared drawing and color roles."""
import json
from pathlib import Path
import re


HERE = Path(__file__).resolve().parent
SKILL = HERE.parents[1]
FORMATS = {"brief": "一页简报", "report": "连续报告", "slides": "16:9 演示"}


def text(path):
    return path.read_text(encoding="utf-8-sig")


def json_script(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False).replace("<", "\u003c")


def build():
    theme_data = json.loads(text(SKILL / "assets/color-system.json"))
    themes = {theme["id"]: theme for theme in theme_data["themes"]}
    theme_ids = list(dict.fromkeys([*theme_data["default_theme_ids"], *themes]))
    data = json.loads(text(HERE.parent / "kpi-operations/source.json"))
    template = text(HERE / "visual-template.html")
    markers = {
        "VISUAL_CSS": text(SKILL / "assets/visual-language.css"),
        "REPORT_CSS": text(HERE / "visual-report.css"),
        "VISUAL_JS": text(SKILL / "assets/visual-language.js"),
        "REPORT_JS": text(HERE / "visual-report.js"),
        "DATA": json_script(data),
        "PALETTES": json_script([themes[item] for item in theme_ids]),
    }
    for format_id, format_name in FORMATS.items():
        markers.update(FORMAT=format_id, FORMAT_NAME=format_name)
        page = re.sub(r"@@([A-Z_]+)@@", lambda match: markers[match[1]], template)
        (HERE / f"{format_id}.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    build()
