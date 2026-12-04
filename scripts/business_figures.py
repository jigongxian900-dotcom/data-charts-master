"""SVG compositions for common business decisions and their data contracts."""

from collections import Counter
from datetime import date, timedelta
from html import escape
from math import acos, cos, hypot, pi, sin, sqrt
from unicodedata import east_asian_width

from geo_map import inside_feature, polygons, position
from specialty_charts import COLORS, Figure, names, numbers, num, require, scale


INK, MUTED, LIGHT = "#233035", "#56696b", "#e1e8e7"


def day(value):
    return date.fromisoformat(value).toordinal()


def day_label(ordinal):
    return date.fromordinal(ordinal).strftime("%m-%d")


def time_rows(data):
    rows = data["rows"]
    dates = [day(row["date"]) for row in rows]
    require(len(dates) >= 2 and all(a < b for a, b in zip(dates, dates[1:])),
            "Provide at least two unique dates in ascending order")
    return rows, dates


def text_width(label, size):
    return size * sum(1 if east_asian_width(letter) in "FW" else .62 for letter in label)


def short(label, width, size=13):
    text = label
    while text and text_width(text, size) > width:
        text = text[:-1]
    return text if text == label else text.rstrip() + "…"


def text_mark(x, y, text, size, color=INK, *, align="start"):
    return (f'<text x="{x:.2f}" y="{y:.2f}" style="fill:{color};font-size:{size}px;font-weight:650" '
            f'text-anchor="{align}">{escape(str(text))}</text>')


def key_text(figure, x, y, text, size, color=INK, *, align="start"):
    figure.add(text_mark(x, y, text, size, color, align=align))


def overlap_area(left, right, gap):
    if gap <= abs(left - right):
        return pi * min(left, right) ** 2
    if gap >= left + right:
        return 0
    a = acos(max(-1, min(1, (gap**2 + left**2 - right**2) / (2 * gap * left))))
    b = acos(max(-1, min(1, (gap**2 + right**2 - left**2) / (2 * gap * right))))
    return left**2 * (a - sin(2*a)/2) + right**2 * (b - sin(2*b)/2)


def membership(data):
    groups = names(data["groups"])
    rows = data["records"]
    names([row["id"] for row in rows])
    require(2 <= len(groups) <= 12, "Use two to twelve member groups")
    keys = {group: 1 << index for index, group in enumerate(groups)}
    masks = Counter()
    for row in rows:
        values = row["groups"]
        require(len(set(values)) == len(values) and set(values) <= keys.keys(),
                "Each record can belong to known groups once")
        masks[sum(keys[group] for group in values)] += 1
    return groups, masks, len(rows)


def set_pair(data):
    groups, masks, total = membership(data)
    require(len(groups) == 2, "The paired-circle view requires exactly two groups")
    shared = masks[3]
    a, b = masks[1] + shared, masks[2] + shared
    require(a > 0 and b > 0, "Use the intersection matrix when a group has zero members")
    r1, r2 = sqrt(a / pi), sqrt(b / pi)
    low, high = abs(r1-r2), r1+r2
    for _ in range(48):
        gap = (low+high)/2
        if overlap_area(r1, r2, gap) > shared:
            low = gap
        else:
            high = gap
    gap = (low+high)/2
    outer_left, outer_right = min(-r1, gap-r2), max(r1, gap+r2)
    size = min(300/(outer_right-outer_left), 194/(2*max(r1,r2)))
    x1 = 220 - (outer_left+outer_right)*size/2
    x2 = x1 + gap*size
    f = Figure(930, 295)
    f.text(220, 29, f"样本 {num(total)} · 去重后统计", "label", "middle")
    f.add(f'<g opacity=".55">{f.dot(x1, 151, COLORS[0], r1*size)}{f.dot(x2, 151, COLORS[1], r2*size)}</g>')
    arrangement = [(f"只在{groups[0]}", masks[1]), ("两组均有", shared),
                   (f"只在{groups[1]}", masks[2]), ("两组均无", masks[0])]
    widths = scale([value for _, value in arrangement], 0, 145, domain=(0, max(value for _, value in arrangement)))
    for index, (label, value) in enumerate(arrangement):
        y = 80 + index*45
        f.text(425, y+6, short(label, 150), "label")
        color = COLORS[0] if index == 1 else "#708284"
        f.mark(f"{label} {num(value)} · 占样本 {value/total:.1%}", f.box(580, y-7, widths(value), 16, color), index)
        key_text(f, 592+widths(value), y+6, num(value), 16)
    f.text(220, 267, f"{groups[0]} {num(a)}  ·  {groups[1]} {num(b)}", "label", "middle")
    return f


def set_intersections(data):
    groups, masks, total = membership(data)
    values = sorted(masks.items(), key=lambda pair: (-pair[1], pair[0]))
    shown = values[:12]
    hidden = sum(value for _, value in values[len(shown):])
    width, height = 920, 285 + 23*len(groups)
    f = Figure(width, height)
    f.text(22, 29, f"去重样本 {num(total)} · 当前画出 {len(shown)} 种组合" +
           (f" · 其余组合共 {num(hidden)} 条" if hidden else ""), "label")
    left, top, bottom = 178, 58, 212
    stride = (width-left-25)/len(shown)
    y = scale([value for _, value in shown], bottom, top, domain=(0, shown[0][1]))
    f.line(left, bottom, width-20, bottom)
    for row, group in enumerate(groups):
        f.text(left-17, bottom+34+23*row, short(group, 150), "label", "end")
    for col, (mask, value) in enumerate(shown):
        x = left + (col+.5)*stride
        col_width = min(38, stride*.54)
        selected = [i for i in range(len(groups)) if mask & (1 << i)]
        drawing = f.box(x-col_width/2, y(value), col_width, bottom-y(value), COLORS[col > 0])
        if len(selected) > 1:
            drawing += f.path(f"M{x} {bottom+29+23*selected[0]} V{bottom+29+23*selected[-1]}", "none", INK, 1.5)
        for row in range(len(groups)):
            drawing += f.dot(x, bottom+29+23*row, INK if row in selected else LIGHT, 4.3)
        label = "、".join(groups[index] for index in selected) or "未进入任一组"
        f.mark(f"{label} · 恰好 {num(value)} 条 · 占样本 {value/total:.1%}", drawing, min(col, 5))
        key_text(f, x, y(value)-8, num(value), 14, align="middle")
    f.text(left, height-18, "深色点是所属环节。全灰列表示未进入任一组。", "label")
    return f


def pack_layout(rows):
    circles = []
    for name, value in sorted(rows, key=lambda row: (-row[1], row[0])):
        radius = sqrt(value)
        candidates = [(0, 0)]
        if circles:
            candidates = [
                (cx + (cr+radius+.8)*cos(angle*pi/12), cy + (cr+radius+.8)*sin(angle*pi/12))
                for _, _, cx, cy, cr in circles for angle in range(24)
            ]
        available = [(x,y) for x,y in candidates if all(
            hypot(x-cx, y-cy) + 1e-8 >= radius+cr+.8 for _,_,cx,cy,cr in circles)]
        x,y = min(available, key=lambda xy: hypot(*xy))
        circles.append((name, value, x, y, radius))
    return circles


def circle_pack(data):
    groups = data["groups"]
    names([group["name"] for group in groups])
    rows = [group["items"] for group in groups]
    require(all(len(items) <= 80 for items in rows), "Show one decision scope with up to 80 leaves per group")
    for items in rows:
        names([name for name,_ in items])
        require(all(value > 0 for value in numbers([value for _,value in items])), "Leaf weights must be positive")
    layouts = [pack_layout(items) for items in rows]
    columns = min(len(groups), 3)
    width, row_height = 960, 309
    stride = width/columns
    f = Figure(width, row_height*((len(groups)+columns-1)//columns))
    centered = []
    for layout in layouts:
        dx = (min(x-r for _,_,x,_,r in layout)+max(x+r for _,_,x,_,r in layout))/2
        dy = (min(y-r for _,_,_,y,r in layout)+max(y+r for _,_,_,y,r in layout))/2
        centered.append([(name,value,x-dx,y-dy,r) for name,value,x,y,r in layout])
    max_ring = max(hypot(x,y) + r for layout in centered for _,_,x,y,r in layout)
    size = min(stride*.40, 96)/max_ring
    for i, (group, layout) in enumerate(zip(groups, centered)):
        cx, top = (i % columns + .5)*stride, (i // columns)*row_height
        cy = top+170
        actual_ring = max(hypot(x,y) + r for _,_,x,y,r in layout)
        f.add(f'<circle cx="{cx}" cy="{cy}" r="{(actual_ring+1)*size:.2f}" fill="none" stroke="{LIGHT}" />')
        key_text(f, cx, top+29, short(group["name"], stride-26, 17), 17, align="middle")
        top_name, top_value, *_ = layout[0]
        f.text(cx,top+53,f"{short(top_name,stride-84)} {num(top_value)} {data['unit']}","label","middle")
        color = COLORS[i%len(COLORS)]
        for j,(name,value,x,y,r) in enumerate(layout):
            x,y = cx+x*size, cy+y*size
            f.mark(f'{group["name"]} · {name} · {num(value)} {data["unit"]}',
                   f.dot(x,y,color,r*size), min(1+j,5))
            if r*size >= 20:
                key_text(f, x, y+5, num(value), 13, "#fff", align="middle")
        f.text(cx, top+288, f"合计 {num(sum(value for _,value,_,_,_ in layout))} {data['unit']}", "label", "middle")
    return f


def keyword_counts(data):
    values = sorted(data["terms"], key=lambda row: (-row[1], row[0]))
    names([label for label,_ in values])
    require(all(value > 0 and type(value) is int for value in numbers([v for _,v in values])),
            "Word counts must be positive integers")
    f = Figure(950, max(435, 100+25*len(values)))
    f.text(275, 30, "按提及频次看主题", "label", "middle")
    f.text(590, 30, f"精确次数 · {data['unit']}", "label")
    cx, cy = 272, min(f.height,440)/2
    placed = []
    for row, (label, value) in enumerate(values):
        full = f"{label} · {num(value)} {data['unit']}"
        k = 14+34*sqrt(value/values[0][1])
        text = short(label, 450, k)
        width, height = text_width(text,k)+16, k+10
        for step in range(1800):
            angle, radius = step*2.39996, 6*sqrt(step)
            x, y = cx+radius*cos(angle), cy+.70*radius*sin(angle)
            if x-width/2 < 18 or x+width/2 > 532 or y-height/2 < 48 or y+height/2 > f.height-23:
                continue
            if all(abs(x-x0)*2 >= width+w or abs(y-y0)*2 >= height+h for x0,y0,w,h in placed):
                placed.append((x,y,width,height))
                f.mark(full, text_mark(x, y+k*.29, text, k, COLORS[row>0], align="middle"), min(row,4), label)
                break
        y = 60+row*25
        f.text(590, y+6, short(label, 115), "label")
        w = 176*value/values[0][1]
        f.mark(full, f.box(711,y-6,w,10,COLORS[row>0]), min(row,4), label)
        key_text(f, 721+w, y+5, num(value), 13)
    return f


def set_timeline(figure, times, x, baseline):
    figure.line(x(times[0]), baseline, x(times[-1]), baseline)
    for ordinal in sorted({times[0], times[len(times)//2], times[-1]}):
        figure.text(x(ordinal), baseline+22, day_label(ordinal), "label", "middle")


def segmented(figure, values, dates, x, y, color, labels, first_phase=1, point_radius=4):
    previous = None
    for i, (value, date_value, label) in enumerate(zip(values, dates, labels)):
        if value is None:
            figure.text(x(date_value), y.minimum+13, "—", "tick", "middle")
            previous = None
            continue
        px, py = x(date_value), y(value)
        point_shape = figure.dot(px, py, color, point_radius)
        if previous is not None:
            point_shape = figure.path(f"M{previous[0]} {previous[1]} L{px} {py}", "none", color, 2.8) + point_shape
        figure.mark(label, point_shape, first_phase+round(3*i/(len(dates)-1)), str(date_value))
        previous = px,py


def linear_y(values, bottom, top):
    valid = [item for item in values if item is not None]
    require(valid, "At least one period must report an observation")
    y = scale(numbers(valid), bottom, top)
    y.minimum = bottom
    return y


def price_volume(data):
    rows, dates = time_rows(data)
    highs, lows, volumes = ([r[key] for r in rows] for key in ("high","low","volume"))
    for row in rows:
        o,h,l,c,v = numbers([row[key] for key in ("open","high","low","close","volume")])
        require(0 <= l <= min(o,c) <= max(o,c) <= h and v >= 0, "OHLC order or volume is invalid")
    f = Figure(940, 440)
    x = scale(dates, 100, 850)
    price = scale(lows+highs, 263, 68)
    volume = scale(volumes, 389, 305, domain=(0, max(1,*volumes)))
    width = min(28, min(x(b)-x(a) for a,b in zip(dates, dates[1:]))*.55)
    f.text(70, 35, f"开盘、最高、最低、收盘 · {data['price_unit']}", "label")
    f.text(70, 296, f"成交量 · {data['volume_unit']}", "label")
    for value in sorted({min(lows), max(highs)}):
        f.text(78, price(value)+5, num(value), "tick", "end")
    for i,(d,row) in enumerate(zip(dates,rows)):
        px = x(d)
        color = COLORS[0] if row["close"] >= row["open"] else COLORS[1]
        y1,y2 = sorted([price(row["open"]),price(row["close"])])
        body = f.box(px-width/2,y1,width,max(y2-y1,1),color)
        wick = f.path(f'M{px} {price(row["high"])} V{price(row["low"])}',"none",color,1.45)
        label = (f'{row["date"]} · 开 {row["open"]} · 高 {row["high"]} · 低 {row["low"]} · '
                 f'收 {row["close"]} {data["price_unit"]} · 量 {num(row["volume"])} {data["volume_unit"]}')
        f.mark(label,wick+body,1+round(4*i/(len(rows)-1)),str(d))
        f.mark(label,f.box(px-width/2,volume(row["volume"]),width,389-volume(row["volume"]),color),2+round(4*i/(len(rows)-1)),str(d))
    set_timeline(f,dates,x,389)
    key_text(f,863,price(rows[-1]["close"])+4,num(rows[-1]["close"]),16,color)
    return f


def period_pair(data):
    rows, dates = time_rows(data)
    series = data["series"]
    require(len(series) == 2, "Use exactly two independently scaled metrics")
    f = Figure(940, 438)
    x = scale(dates, 86, 851)
    for i,(key,title,unit) in enumerate(series):
        top, bottom = 60+185*i, 170+185*i
        values = [row[key] for row in rows]
        y = linear_y(values,bottom,top)
        f.text(60,top-20,f"{title} · {unit}","label")
        f.line(x(dates[0]),bottom,x(dates[-1]),bottom)
        labels = [f'{row["date"]} · ' + " · ".join(
            f'{t} '+(f'{num(row[k])} {u}' if row[k] is not None else "未报") for k,t,u in series) for row in rows]
        segmented(f,values,dates,x,y,COLORS[i],labels,i)
        for d,value in reversed(list(zip(dates,values))):
            if value is not None:
                key_text(f, x(d)+9, y(value)+4, num(value), 15, COLORS[i])
                break
    set_timeline(f,dates,x,380)
    return f


def calendar_trend(data):
    rows, dates = time_rows(data)
    values = [row["value"] for row in rows]
    observed = numbers([v for v in values if v is not None])
    require(observed and all(v >= 0 for v in observed), "Supply at least one nonnegative calendar count")
    first, last = dates[0], dates[-1]
    require(last-first < 370, "Use one year per calendar panel")
    lookup = dict(zip(dates,values))
    interval = list(range(first,last+1))
    values = [lookup.get(d) for d in interval]
    monday = first-date.fromordinal(first).weekday()
    weeks = (last-monday)//7+1
    size = min(27, 802/weeks)
    f = Figure(940, 458)
    f.text(58, 33, f"按自然日记录 · {data['unit']}", "label")
    f.text(895, 33, "浅空格为缺报", "label", "end")
    maximum = max(observed)
    for i, name in enumerate("一二三四五六日"):
        f.text(61,58+(i+.66)*size, f"周{name}", "tick","end")
    for d,val in zip(interval,values):
        row,col = date.fromordinal(d).weekday(),(d-monday)//7
        x,y = 76+col*size,55+row*size
        label = date.fromordinal(d).isoformat() + (" · 未报" if val is None else f" · {num(val)} {data['unit']}")
        opacity = .10+.90*val/max(maximum,1) if val is not None else 0
        drawing = (f'<rect x="{x}" y="{y}" width="{size-2}" height="{size-2}" fill="{COLORS[1]}" '
                   f'fill-opacity="{opacity}" stroke="{LIGHT}" stroke-width=".7"/>')
        f.mark(label,drawing,col%5,str(d))
    for ordinal in interval:
        actual = date.fromordinal(ordinal)
        if actual.day == 1 or ordinal == first:
            f.text(76+(ordinal-monday)//7*size,50,actual.strftime("%m-%d"),"tick")
    x = scale(interval, 80, 860)
    baseline = 400
    y = linear_y(values,baseline,279)
    f.text(63,251,f"连续走势 · {data['unit']}","label")
    labels = [date.fromordinal(d).isoformat()+(" · 未报" if value is None else f" · {num(value)} {data['unit']}")
              for d,value in zip(interval,values)]
    segmented(f,values,interval,x,y,COLORS[1],labels,2,3)
    set_timeline(f,interval,x,baseline)
    return f


def schedule_variance(data):
    rows = data["tasks"]
    names([row["name"] for row in rows])
    plans, actual = [], []
    for row in rows:
        start,end = map(day,row["plan"])
        require(start <= end, "A planned end cannot precede the start")
        plans.append((start,end))
        if row.get("actual") is None:
            actual.append(None)
        else:
            begin,finish = map(day,row["actual"])
            require(begin <= finish, "An actual end cannot precede the start")
            actual.append((begin,finish))
    dates = [d for pair in plans + [pair for pair in actual if pair] for d in pair]
    start,end = min(dates),max(dates)
    x = scale(dates,182,797,domain=(start,end+1))
    f = Figure(940,123+55*len(rows))
    key_text(f,182,29,"原计划",13,MUTED)
    key_text(f,270,29,"实际完成",13,COLORS[1])
    key_text(f,855,29,"完成日差",13,INK,align="middle")
    for i,(row,plan,result) in enumerate(zip(rows,plans,actual)):
        y = 64+i*55
        f.text(14,y+14,short(row["name"],154),"label")
        f.mark(f'{row["name"]} · 计划 {day_label(plan[0])} 至 {day_label(plan[1])}',
               f.box(x(plan[0]),y,x(plan[1]+1)-x(plan[0]),10,LIGHT),0,str(i))
        if result:
            delta = result[-1]-plan[-1]
            label = f"{delta:+d} 天" if delta else "准时"
            color = COLORS[0] if delta > 0 else COLORS[1]
            f.mark(f'{row["name"]} · 实际 {day_label(result[0])} 至 {day_label(result[1])} · {label}',
                   f.box(x(result[0]),y+16,x(result[1]+1)-x(result[0]),14,color),1+i%4,str(i))
        else:
            label,color = "未报完工", MUTED
        key_text(f,855,y+19,label,16,color,align="middle")
    set_timeline(f,[start,(start+end)//2,end],x,f.height-47)
    return f


def site_overlay(data):
    features = data["features"]
    regions = {row["id"]: row for row in data["regions"]}
    by_id = {feature["id"]: feature for feature in features}
    names([feature["id"] for feature in features])
    require(set(regions) == set(by_id) and len(data["regions"]) == len(regions), "Supply one aggregate row per boundary")
    for row in regions.values():
        a,b = row["count"],row["total"]
        if a is None and b is None:
            continue
        numbers([a,b])
        require(0 <= a <= b and b > 0, "Coverage must have a positive denominator")
    sites = data["sites"]
    names([site["id"] for site in sites])
    for site in sites:
        require(site["region"] in by_id and inside_feature(position(site["point"]),by_id[site["region"]]),
                "Every site must be inside its stated region")
        require(numbers([site["value"]])[0] >= 0, "Site amounts must be nonnegative")
    pts = [p for feature in features for poly in polygons(feature["geometry"]) for ring in poly for p in ring]
    lon,lat = zip(*pts)
    center = ((min(lon)+max(lon))/2,(min(lat)+max(lat))/2)
    correction = cos(center[1]*pi/180)
    factor = min(644/((max(lon)-min(lon))*correction),320/(max(lat)-min(lat)))
    def project(point):
        return (375+(point[0]-center[0])*factor*correction,220-(point[1]-center[1])*factor)
    f = Figure(950,max(440,90+len(sites)*27))
    f.text(40,31,"底图：区域巡检覆盖率","label")
    f.text(730,31,f"点位：容量（{data['unit']}）","label")
    colors = ["#e7eceb","#c0d6ce","#81b1a3","#498e80"]
    for feature in features:
        rid = feature["id"]
        row = regions[rid]
        rate = None if row["total"] is None else row["count"]/row["total"]
        shade = "#f3f4f5" if rate is None else colors[sum(rate >= boundary for boundary in (.6,.8,.9))]
        sections = []
        for poly in polygons(feature["geometry"]):
            for ring in poly:
                points = " ".join(f"{x:.2f},{y:.2f}" for x,y in map(project,ring))
                sections.append("M"+points+"Z")
        path = " ".join(sections)
        drawing = f'<path d="{path}" fill="{shade}" fill-rule="evenodd" stroke="#fff" stroke-width=".65"/>'
        value = "未报" if rate is None else f'{num(row["count"])} / {num(row["total"])} · {rate:.1%}'
        f.mark(f'{row["name"]} · {value}',drawing,0,rid)
    largest = max(1,*(site["value"] for site in sites))
    for i,site in enumerate(sites):
        x,y = project(site["point"])
        volume = site["value"]
        radius = 19*sqrt(volume/largest)
        drawing = f.dot(x,y,COLORS[0],radius) if volume else f'<circle cx="{x}" cy="{y}" r="2" fill="none" stroke="{COLORS[0]}"/>'
        f.mark(f'{site["id"]} · {site["name"]} · {num(volume)} {data["unit"]}',drawing,2+i%3,site["region"])
        f.text(730,63+i*27,short(site["name"],124),"label")
        f.text(900,63+i*27,num(volume),"label","end")
    for index,name in enumerate(("低于 60%","60%–<80%","80%–<90%","90% 及以上","缺报")):
        x = 48+134*index
        f.add(f.box(x,398,18,10,(*colors,"#f3f4f5")[index]))
        f.text(x+25,408,name,"label")
    return f


def unit_bars(data):
    rows = data["rows"]
    names([row[0] for row in rows])
    values = numbers([row[1] for row in rows])
    unit = data["per_symbol"]
    require(type(unit) is int and unit>0 and all(type(v) is int and v>=0 and v%unit==0 for v in values),
            "Choose an integer symbol unit that divides all counts")
    max_count = max(values)//unit
    require(0 < max_count <= 40,"The physical-unit comparison requires one to forty symbols across")
    f = Figure(940,80+53*len(rows))
    f.text(170,28,f"每个图形代表 {unit} {data['unit']}","label")
    step = min(30,700/max_count)
    for i, (name,value) in enumerate(rows):
        y = 64+i*53
        color = COLORS[0] if value == max(values) else "#829797"
        f.text(15,y+13,short(name,135),"label")
        for j in range(value//unit):
            x = 170+j*step
            k = step*.71
            path = f"M{x},{y+5} l{k*.5},{-k*.43} l{k*.5},{k*.43} v{k*.65} h{-k} Z"
            f.mark(f"{name} · {num(value)} {data['unit']} · 第 {j+1} 个单位",f.path(path,color),1+i%5,str(i))
        key_text(f,178+(value//unit)*step,y+13,num(value),17,color)
    return f


BUSINESS_RENDERERS = {
    "set-intersections": set_intersections,
    "set-pair": set_pair,
    "circle-pack": circle_pack,
    "keyword-counts": keyword_counts,
    "price-volume": price_volume,
    "period-pair": period_pair,
    "calendar-trend": calendar_trend,
    "schedule-variance": schedule_variance,
    "site-overlay": site_overlay,
    "unit-bars": unit_bars,
}
