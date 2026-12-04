"""Build the three-view KPI sheet from one offline source."""
import json
from pathlib import Path
import re


HERE = Path(__file__).resolve().parent


def check(condition, message):
    if not condition:
        raise ValueError(message)


def validate(source):
    check(len(source["periods"]) == 2, "provide the current week and one comparable previous week")
    ids = None
    for item in source["periods"]:
        check(len(item["dates"]) == len(item["dailyPeak"]) == len(item["dailyRevenue"]) == 7, "seven daily records per period")
        check(all(type(value) is int and value >= 0 for value in item["dailyPeak"] + item["dailyRevenue"]),
              "daily amounts must be whole nonnegative values")
        sites = item["sites"]
        keys = [site["id"] for site in sites]
        check(len(keys) == len(set(keys)) == 5 and (ids is None or ids == keys), "five stable site ids in the same order")
        ids = keys
        check(sum(site["actual"] for site in sites) == max(item["dailyPeak"]), "site powers must reconcile to the common peak instant")
        check(sum(site["allocation"] for site in sites) == item["limit"], "site allocations must reconcile to the total limit")
        check(0 <= item["availability"]["online"] <= item["availability"]["planned"] and item["availability"]["planned"] > 0,
              "invalid available hours")
        check(0 <= item["energy"]["offPeak"] <= item["energy"]["total"] and item["energy"]["total"] > 0 and 0 <= item["offPeakGoal"] <= 100,
              "invalid energy share or target")


def build():
    source = json.loads((HERE / "source.json").read_text(encoding="utf-8-sig"))
    validate(source)
    markers = {
        "DATA": json.dumps(source, ensure_ascii=False, allow_nan=False).replace("<", "\u003c"),
        "ROUTER": (HERE.parents[1] / "assets/kpi-layout-routing.js").read_text(encoding="utf-8"),
        "RENDER": (HERE / "render.js").read_text(encoding="utf-8"),
    }
    page = (HERE / "template.html").read_text(encoding="utf-8")
    (HERE / "index.html").write_text(re.sub(r"@@([A-Z]+)@@", lambda match: markers[match[1]], page), encoding="utf-8")


if __name__ == "__main__":
    build()
