"""Build the fully offline diagram atlas from original source examples."""
from argparse import ArgumentParser
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
SCRIPTS = {
    "__CHART_MOTION__": "chart-motion.js",
    "__ATLAS_DATA__": "diagram-atlas-data.js",
    "__ATLAS_RENDER__": "diagram-atlas-render.js",
}


def build(output, extra=None):
    html = (ASSETS / "diagram-atlas.html").read_text(encoding="utf-8")
    for token, name in SCRIPTS.items():
        source = (ASSETS / name).read_text(encoding="utf-8")
        if token == "__ATLAS_DATA__" and extra:
            if not isinstance(extra, list) or not all(
                set(entry) == {"group","kind","id","title","claim","input","model"} for entry in extra
            ):
                raise ValueError("Each custom fixture needs group, kind, id, title, claim, input and model")
            payload = json.dumps(extra, ensure_ascii=False, allow_nan=False).replace("<","\\u003c")
            source += f"""
for (const fixture of {payload}) {{
  const index = atlasEntries.findIndex(e => e.id === fixture.id);
  if (index < 0 || atlasEntries[index].kind !== fixture.kind || !atlasGroups[fixture.group])
    throw new Error('Match an existing fixture ID, diagram kind and group');
  atlasEntries[index] = fixture;
}}
"""
        html = html.replace(token, source.replace("</script", "<\\/script"), 1)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html, encoding="utf-8", newline="\n")

if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "examples" / "diagram-atlas" / "index.html")
    parser.add_argument("--fixtures", type=Path, help="JSON array of replacements for existing atlas fixtures")
    args = parser.parse_args()
    build(args.output, json.loads(args.fixtures.read_text(encoding="utf-8-sig")) if args.fixtures else None)
