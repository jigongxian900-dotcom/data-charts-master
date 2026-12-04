"""Create an offline regional map with rate, volume, and measured connection views."""
from argparse import ArgumentParser
from html import escape
import json
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

from geo_map import inside_feature, number, polygons, require


ROOT = Path(__file__).resolve().parents[1]
RATE_BREAKS = (60, 80, 90)
VOLUME_BREAKS = (40, 100)


def equal_earth(point):
    lon, lat = map(radians, point)
    m = sqrt(3)/2
    psi = asin(m*sin(lat))
    a,b,c,d = 1.340264, -.081106, .000893, .003796
    dx = m*(a+3*b*psi**2+7*c*psi**6+9*d*psi**8)
    return lon*cos(psi)/dx, psi*(a+b*psi**2+c*psi**6+d*psi**8)


def build(boundaries, data, context=None):
    features = boundaries["features"]
    ids = [f["id"] for f in features]
    anchors = data.get("anchors", boundaries.get("anchors",{}))
    require(len(ids) == len(set(ids)) and set(ids) == set(anchors), "Each region needs an anchor and a unique ID")
    periods = data["periods"]
    require(periods and len({p["period"] for p in periods}) == len(periods), "Periods must be unique")
    for feature in features:
        point = anchors[feature["id"]]
        require(inside_feature(point, feature), f"Anchor outside {feature['id']}")
    for period in periods:
        by_region = {row["region_id"]: row for row in period["rows"]}
        require(len(by_region) == len(period["rows"]) and set(by_region) == set(ids), "Supply one row per region and period")
        for row in period["rows"]:
            covered, total, volume = (row[key] for key in ("inspected","planned","volume"))
            require((covered is None and total is None) or
                    (type(covered) is int and type(total) is int and 0<=covered<=total and total>0),
                    "Coverage needs counts with positive denominator, or both counts missing")
            require(volume is None or number(volume) and volume>=0, "Volume must be nonnegative or missing")
        links = set()
        for link in period.get("links",[]):
            a,b,value = link["from"],link["to"],link["value"]
            require(a in by_region and b in by_region and a!=b and (a,b) not in links
                    and number(value) and value>0, "Links must have unique valid directed endpoints and positive counts")
            links.add((a,b))

    all_points = [p for f in features for poly in polygons(f["geometry"]) for ring in poly for p in ring]
    longitudes, latitudes = zip(*all_points)
    west,east,south,north = min(longitudes),max(longitudes),min(latitudes),max(latitudes)
    mid_x,mid_y = (west+east)/2,(south+north)/2
    ratio = cos(radians(mid_y))
    global_view = data.get("projection") == "equal-earth"
    if global_view:
        require(not any(p.get("links") for p in periods),"World links need antimeridian-aware route geometry")
        require(context,"The world view requires a global context file")
        factor = min(378/equal_earth((180,0))[0],194/equal_earth((0,90))[1])
    else:
        require(0 < east-west <= 120 and 0 < north-south <= 80 and max(abs(south),abs(north)) < 75,
                "Use a spherical map renderer for wider, polar or antimeridian extents")
        factor = min(730/((east-west)*ratio), 350/(north-south))

    def xy(point):
        x,y = equal_earth(point) if global_view else ((point[0]-mid_x)*ratio, point[1]-mid_y)
        return [round(390+x*factor,2),round(205-y*factor,2)]

    def shape(geometry, *, visible_only=False):
        paths = []
        for poly in polygons(geometry):
            if visible_only and not global_view:
                x,y = zip(*poly[0])
                if min(x)>east+8 or max(x)<west-8 or min(y)>north+8 or max(y)<south-8:
                    continue
            for ring in poly:
                if global_view and any(abs(a[0]-b[0])>180 for a,b in zip(ring,ring[1:])):
                    raise ValueError("Split world boundary rings at the antimeridian before projecting")
                paths.append("M"+" L".join(f"{x},{y}" for x,y in map(xy,ring))+" Z")
        return " ".join(paths)

    geometry = []
    for f in features:
        geometry.append({"id":f["id"],"name":f["name"],"path":shape(f["geometry"]),"anchor":xy(anchors[f["id"]])})

    source = dict(data, boundaries=boundaries, geometry=geometry, rate_breaks=RATE_BREAKS, volume_breaks=VOLUME_BREAKS)
    if context:
        source["context"] = {k:v for k,v in context.items() if k!="features"}
        source["context_paths"] = [d for f in context["features"]
                                   if f["id"] not in ids and f["id"]!="ATA"
                                   and (d:=shape(f["geometry"],visible_only=True))]
    source["max_volume"] = max([0] + [row["volume"] for p in periods for row in p["rows"] if row["volume"] is not None])
    source["max_link"] = max([0] + [link["value"] for p in periods for link in p.get("links",[])])
    payload = json.dumps(source,ensure_ascii=False,allow_nan=False).replace("<","\\u003c")
    page = (ROOT/"assets"/"map-story.html").read_text(encoding="utf-8")
    script = (ROOT/"assets"/"map-story.js").read_text(encoding="utf-8")
    title = escape(data["title"])
    return page.replace("@@TITLE@@",title).replace("@@DATA@@",payload).replace("@@CODE@@",script)


if __name__=="__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("boundaries",type=Path)
    parser.add_argument("input",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--context",type=Path)
    args = parser.parse_args()

    def read(path):
        return json.loads(path.read_text(encoding="utf-8-sig"))

    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(build(read(args.boundaries),read(args.input),read(args.context) if args.context else None),encoding="utf-8")
