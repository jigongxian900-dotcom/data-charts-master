from argparse import ArgumentParser
import json
from pathlib import Path


HERE = Path(__file__).resolve().parent
SKILL = HERE.parent.parent


def read(relative_path):
    return json.loads((SKILL / relative_path).read_text(encoding="utf-8"))


def build(output):
    library = read("references/inspiration-library.json")
    index = library["tableau"]
    colors = read("assets/color-system.json")
    themes = {theme["id"]: theme for theme in colors["themes"]}
    cases = list(index["additional_cases"])
    for case in library["cases"]:
        preview = case["verification_level"]["primary_preview"]
        reviewed = preview["status"] == "visually_inspected_published_static_export"
        cases.append({
            "id": case["id"],
            "title": case["title"],
            "author": case["author"],
            "primary_url": case["primary_url"],
            "source_url": case["curator_url"],
            "relations": index["case_relations"][case["id"]],
            "business_question": case["business_question"],
            "data_relation": case["data_relation"],
            "mechanism": case["composition_or_deformation_mechanism"],
            "fallback": " ".join(case["when_not_to_use"]),
            "evidence": (
                "已读策展正文并看原作静态预览。"
                if reviewed else "仅以策展材料为证，原作静态图未核实。"
            ),
        })
    payload = {
        "learning_collections": library["learning_collections"],
        "collections": index["collections"],
        "extended_collections": index["extended_collections"],
        "discovery": index["discovery"],
        "relations": index["relations"],
        "cases": cases,
        "palettes": [themes[theme_id] for theme_id in colors["default_theme_ids"]],
    }
    data = json.dumps(payload, ensure_ascii=False).replace("<", "\\u003c")
    template = (HERE / "template.html").read_text(encoding="utf-8")
    output.write_text(template.replace("__ATLAS_DATA__", data), encoding="utf-8")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--output", type=Path, default=HERE / "index.html")
    build(parser.parse_args().output)
