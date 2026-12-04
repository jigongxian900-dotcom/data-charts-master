"""Build a self-contained chart workbench from a specialty-chart JSON document."""
from argparse import ArgumentParser
from html import escape
import json
from pathlib import Path
import re

from business_figures import BUSINESS_RENDERERS
from operating_figures import OPERATING_RENDERERS
from specialty_charts import RENDERERS


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FIGURES = RENDERERS | BUSINESS_RENDERERS


def build(items, evidence=None):
    ids = set()
    links, sections = [], []
    for item in items:
        kind = item["kind"]
        key = item.get("id",kind)
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",key):
            raise ValueError(f"Invalid figure ID: {key}")
        if key in ids:
            raise ValueError(f"Duplicate figure kind: {key}")
        ids.add(key)
        source = escape(item["source"])
        classes, facts = "figure", ""
        if kind in OPERATING_RENDERERS:
            result = OPERATING_RENDERERS[kind](item["data"])
            title, description = escape(result.title), escape(result.read)
            figure = result.figure.svg(result.title)
            classes += " operating operating-"+result.layout
            facts = "".join(f"<div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>" for label,value in result.facts)
            facts = f'<dl class="operating-facts">{facts}</dl>' if facts else ""
            if evidence is not None:
                evidence[key] = {"title":result.title,"layout":result.layout,"source":item["source"],"calculated":result.evidence}
        else:
            title, description = (escape(item[field]) for field in ("title", "description"))
            figure = FIGURES[kind](item["data"]).svg(item["title"])
        label = escape(item["label"]) if item.get("label") else title
        links.append(f'<a href="#{key}">{label}</a>')
        sections.append(f'''<article id="{key}" class="{classes}">
  <header><div><h2>{title}</h2><p>{description}</p></div>{facts}</header>
  <div class="plot">{figure}</div>
  <div class="readout"><output aria-live="polite">选择图中的标记，查看原值。</output>
  <div class="actions"><button type="button" data-clear hidden>清除选择</button><button type="button" data-export>下载 SVG</button></div></div>
  <footer>{source}</footer>
</article>''')
    if not ids:
        raise ValueError("Expected at least one figure")
    template = (ASSETS / "specialty-gallery.html").read_text(encoding="utf-8")
    source = json.dumps(items, ensure_ascii=False, allow_nan=False).replace("<", "\\u003c")
    return template.replace("@@NAV@@", "".join(links)).replace("@@FIGURES@@", "".join(sections)).replace("@@DATA@@", source)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--evidence", type=Path, help="Write derived operating readings separately")
    args = parser.parse_args()
    items = json.loads(args.input.read_text(encoding="utf-8-sig"))
    if args.evidence and args.evidence.resolve()==args.output.resolve():
        parser.error("Evidence and HTML need different output files")
    evidence = {} if args.evidence else None
    page = build(items if isinstance(items,list) else [items],evidence)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(page, encoding="utf-8")
    if args.evidence:
        args.evidence.parent.mkdir(parents=True, exist_ok=True)
        args.evidence.write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
