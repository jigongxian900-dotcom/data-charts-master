"""Build offline HTML for three data-checked chart variants."""
from argparse import ArgumentParser
from datetime import date
from html import escape
import json
from pathlib import Path
import re

from chart_html import load_theme, num, require, theme_css, theme_credit


KINDS = {"step", "gap", "distribution"}
TEMPLATE = Path(__file__).resolve().parents[1] / "assets" / "variant-charts.html"


def text_field(data, key):
    value = data.get(key)
    require(isinstance(value, str) and value.strip(), f"{key} must be nonempty text")
    return value


def stamp(value):
    require(isinstance(value, str), "dates must use YYYY-MM-DD")
    normalized = date.fromisoformat(value).isoformat()
    require(normalized == value, "dates must use YYYY-MM-DD")
    return value


def validate_time(item):
    rows = item.get("rows")
    require(isinstance(rows, list) and 2 <= len(rows) <= 120, "time chart needs 2 to 120 rows")
    dates = []
    for row in rows:
        require(isinstance(row, list) and len(row) == 3, "each row needs a date and two values")
        dates.append(stamp(row[0]))
        require(all(value is None or num(value) for value in row[1:]), "use finite values or null")
    require(dates == sorted(set(dates)), "dates must be unique and ascending")
    require(any(value is not None for row in rows for value in row[1:]), "no known values to plot")
    names = item.get("series")
    require(isinstance(names, list) and len(names) == 2, "supply two series names")
    require(all(isinstance(name, str) and name.strip() for name in names)
            and names[0] != names[1], "series names must be distinct nonempty text")
    if item["kind"] == "step":
        require(stamp(item.get("end")) > dates[-1], "end must be later than last change")
    else:
        require(any(a is not None and b is not None for _, a, b in rows), "gap needs at least one paired observation")


def validate_distribution(item):
    bins = item.get("bins")
    groups = item.get("groups")
    require(isinstance(bins, list) and 3 <= len(bins) <= 25 and all(num(v) for v in bins)
            and bins == sorted(set(bins)), "supply 3 to 25 strictly increasing bin boundaries")
    require(isinstance(groups, list) and len(groups) == 2
            and all(isinstance(group, dict) for group in groups), "supply two sample groups")
    names = [text_field(group, "label") for group in groups]
    require(names[0] != names[1], "sample group names must be distinct")
    for group in groups:
        values = group.get("values")
        require(isinstance(values, list) and 1 <= len(values) <= 3000 and all(num(v) for v in values),
                "each group needs 1 to 3000 finite raw observations")
        require(all(bins[0] <= value <= bins[-1] for value in values), "bin boundaries must cover every observation")


def build(spec, theme_id=None):
    require(isinstance(spec, dict), "spec must be an object")
    title = text_field(spec, "title")
    charts = spec.get("charts")
    require(isinstance(charts, list) and 1 <= len(charts) <= 3, "supply 1 to 3 charts")
    for item in charts:
        require(isinstance(item, dict) and item.get("kind") in KINDS, "unknown chart variant")
        for field in ("title", "unit", "source", "question"):
            text_field(item, field)
        if item["kind"] == "distribution":
            validate_distribution(item)
        else:
            validate_time(item)
    theme_id = theme_id or spec.get("theme", "tidal")
    theme, _ = load_theme(theme_id)
    serial = json.dumps(spec, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")
    fields = {
        "TITLE": escape(title),
        "THEME": theme_css(theme_id),
        "ACCENT_NAME": escape(theme["name"]),
        "ATTRIBUTION": escape(theme_credit(theme_id)),
        "DATA": serial,
        "MOTION": TEMPLATE.with_name("chart-motion.js").read_text(encoding="utf-8"),
        "VIEWPORT": TEMPLATE.with_name("chart-viewport-motion.js").read_text(encoding="utf-8"),
    }
    return re.sub(r"@@([A-Z_]+)@@", lambda match: fields[match.group(1)],
                  TEMPLATE.read_text(encoding="utf-8"))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("spec", type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--theme", help="theme ID from assets/color-system.json")
    args = parser.parse_args()
    try:
        spec = json.loads(args.spec.read_text(encoding="utf-8-sig"))
        markup = build(spec, args.theme)
        args.out.write_text(markup, encoding="utf-8")
    except (OSError, ValueError) as exc:
        parser.exit(2, f"{exc}\n")


if __name__ == "__main__":
    main()
