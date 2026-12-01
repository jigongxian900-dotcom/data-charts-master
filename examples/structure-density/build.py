"""Pack the authored examples, sample records, and shared motion runtime for offline use."""

import json
import math
from pathlib import Path
import re


HERE = Path(__file__).resolve().parent


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate(data):
    ticket_ids = set()
    for row in data["tickets"]:
        require(row["id"] not in ticket_ids and row["shift"] in {"day", "night"}, "invalid ticket identity or shift")
        ticket_ids.add(row["id"])
        for key, maximum in (("response", 100), ("resolution", 30)):
            value = row[key]
            require(value is None or (type(value) in {int, float} and math.isfinite(value) and 0 <= value <= maximum),
                    f"ticket {row['id']}: {key} is outside the display domain")

    node_ids = set()

    def check_node(node, depth):
        require(depth <= 3 and node["id"] not in node_ids, "invalid hierarchy depth or repeated node id")
        require(bool(node["label"]), "hierarchy nodes need readable labels")
        node_ids.add(node["id"])
        if "children" in node:
            require(bool(node["children"]) and "amount" not in node, "internal amount must be derived from children")
            return sum(check_node(child, depth + 1) for child in node["children"])
        amount = node["amount"]
        require(type(amount) is int and amount >= 0, "leaf cost must be a nonnegative whole amount")
        return amount

    whole = check_node(data["costs"], 0)
    require(0 < whole <= 10**12, "the hierarchy needs a positive, displayable whole")
    matrix = data["matrix"]
    require(len(matrix["weeks"]) == len(set(matrix["weeks"])) == 8 and len(matrix["rows"]) == 6,
            "the authored matrix has six queues and eight distinct weeks")
    require(len({row["id"] for row in matrix["rows"]}) == 6, "duplicate queue id")
    for row in matrix["rows"]:
        require(len(row["values"]) == len(matrix["weeks"]), "each matrix row must cover all weeks")
        require(all(value is None or (type(value) is int and value >= 0) for value in row["values"]),
                "matrix cells hold nonnegative counts or explicit missing values")


def build():
    data = json.loads((HERE / "source.json").read_text(encoding="utf-8-sig"))
    validate(data)
    markers = {
        "DATA": json.dumps(data, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c"),
        "MOTION": (HERE.parents[1] / "assets/chart-motion.js").read_text(encoding="utf-8-sig"),
        "FOCUS": (HERE.parents[1] / "assets/scatter-focus.js").read_text(encoding="utf-8-sig"),
        "RENDER": (HERE / "render.js").read_text(encoding="utf-8-sig"),
    }
    html = (HERE / "template.html").read_text(encoding="utf-8")
    (HERE / "index.html").write_text(re.sub(r"@@([A-Z]+)@@", lambda match: markers[match[1]], html), encoding="utf-8")


if __name__ == "__main__":
    build()
