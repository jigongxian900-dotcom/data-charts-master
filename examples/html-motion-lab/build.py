from pathlib import Path
p=Path(__file__).resolve().parent
root=p.parents[1]
template=(p/"template.html").read_text(encoding="utf-8-sig")
out=template.replace("__CHART_MOTION__", (root/"assets/chart-motion.js").read_text(encoding="utf-8-sig")).replace("__CHART_VIEWPORT__", (root/"assets/chart-viewport-motion.js").read_text(encoding="utf-8-sig"))
(p/"index.html").write_text(out,encoding="utf-8")
print("built self-contained index.html")
