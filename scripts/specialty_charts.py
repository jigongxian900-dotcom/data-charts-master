"""Original SVG renderers for hierarchy, distribution and business relationships."""
from html import escape
from math import acos, cos, exp, hypot, isfinite, log10, pi, sin, sqrt
from statistics import mean, stdev


COLORS = ("#9d273c", "#006d68", "#a24b19", "#465492", "#626663", "#785888")
TAU = 2 * pi


def require(condition, message):
    if not condition:
        raise ValueError(message)


def numbers(values):
    require(all(type(v) in (int, float) and isfinite(v) for v in values), "Expected finite numeric values")
    return values


def num(value):
    if type(value) is int or value.is_integer():
        return f"{int(value):,}"
    return format(value, ",.5g")


def original(value):
    return f"{value:,}"


def point(origin, radius, angle):
    return f"{origin[0] + radius * cos(angle):.3f} {origin[1] + radius * sin(angle):.3f}"


def arc(origin, radius, start, end, sweep=1):
    return f"A{radius} {radius} 0 {int(abs(end-start)>pi)} {sweep} {point(origin,radius,end)}"


def sector(origin, inner, outer, start, end):
    require(0 < end - start < TAU, "Sector sweep must be positive and below 360 degrees")
    return (f"M{point(origin,outer,start)} {arc(origin,outer,start,end)} "
            f"L{point(origin,inner,end)} {arc(origin,inner,end,start,0)} Z")


class Figure:
    def __init__(self, width=780, height=460):
        self.width, self.height = width, height
        self.parts = []

    def add(self, item):
        self.parts.append(item)

    def mark(self, label, item, phase=1, group=""):
        safe = escape(label, quote=True)
        self.add(f'<g class="mark" tabindex="0" role="button" aria-label="{safe}" data-phase="{phase}" '
                 f'data-group="{escape(str(group), quote=True)}"><title>{safe}</title>{item}</g>')

    def text(self, x, y, value, style="", align="start"):
        self.add(f'<text x="{x:.2f}" y="{y:.2f}" class="{style}" text-anchor="{align}">{escape(str(value))}</text>')

    def line(self, x1, y1, x2, y2, style="axis"):
        self.add(f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" class="{style}"/>')

    def box(self, x, y, w, h, color):
        return f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" fill="{color}"/>'

    def dot(self, x, y, color, radius=4):
        return f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{radius}" fill="{color}"/>'

    def path(self, d, color, outline="none", width=1, opacity=1):
        return f'<path d="{d}" fill="{color}" stroke="{outline}" stroke-width="{width}" opacity="{opacity}"/>'

    def svg(self, title):
        return (f'<svg viewBox="0 0 {self.width} {self.height}" role="group" aria-label="{escape(title,quote=True)}" '
                f'xmlns="http://www.w3.org/2000/svg">{"".join(self.parts)}</svg>')


def scale(values, start, end, *, domain=None):
    lo, hi = domain if domain is not None else (min(values), max(values))
    if lo == hi:
        lo, hi = lo - .5, hi + .5
    return lambda v: start + (v - lo) * (end - start) / (hi - lo)


def names(values):
    require(values and all(isinstance(v, str) and v.strip() for v in values) and len(values) == len(set(values)),
            "Labels must be nonempty and unique")
    return values


def axes(f, left, top, right, bottom, x_label, y_label, xticks, yticks, x, y):
    f.line(left, bottom, right, bottom)
    f.line(left, top, left, bottom)
    f.text((left+right)/2, bottom+46, x_label, "label", "middle")
    f.text(left, top-15, y_label, "label")
    for value in xticks:
        f.line(x(value), bottom, x(value), bottom+5)
        f.text(x(value), bottom+22, num(value), "tick", "middle")
    for value in yticks:
        f.line(left-5, y(value), left, y(value))
        f.text(left-10, y(value)+4, num(value), "tick", "end")


def ticks(lo, hi):
    return [lo, (lo+hi)/2, hi] if lo != hi else [lo]


def sunburst(data):
    root = data["root"]

    def measure(node):
        if "children" not in node:
            value, = numbers([node["value"]])
            require(value > 0, "Leaves must have positive weights")
            return value, 0
        require("value" not in node, "Compute parent weights from leaves")
        children = node["children"]
        names([child["name"] for child in children])
        totals = [measure(child) for child in children]
        return sum(v for v, _ in totals), 1+max(d for _, d in totals)

    total, depth = measure(root)
    require(1 <= depth <= 5, "This layout supports one to five rings")
    f = Figure()
    origin = (249, 222)
    radial = 155/depth
    start = -pi/2

    def draw(node, low, high, level, color, breadcrumb):
        value, _ = measure(node)
        # The inset uses a fixed angle capped at a small fraction of the sector.
        gap = min(.011, (high-low)*.06)
        inner = 47+(level-1)*radial
        outer = inner+radial-2
        label = " / ".join([*breadcrumb, node["name"]])
        f.mark(f"{label} · {original(value)} {data['unit']} · {value/total:.1%}",
               f.path(sector(origin,inner,outer,low+gap,high-gap),color,opacity=max(.42,.96-(level-1)*.19)),
               level-1, breadcrumb[0] if breadcrumb else node["name"])
        cursor = low
        for child in node.get("children", []):
            size = (high-low)*measure(child)[0]/value
            draw(child,cursor,cursor+size,level+1,color,[*breadcrumb,node["name"]])
            cursor += size

    children = root["children"]
    require(len(children) <= len(COLORS), "Use at most six labeled first-level groups")
    f.text(249, 219, num(total), "value small" if len(num(total))>4 else "value", "middle")
    f.text(249, 243, data["unit"], "tick", "middle")
    for i, child in enumerate(children):
        value, _ = measure(child)
        color = COLORS[i % len(COLORS)]
        sweep = TAU*value/total
        draw(child,start,start+sweep,1,color,[])
        y = 114+i*min(59,315/len(children))
        f.add(f.dot(496,y-6,color,5))
        f.text(513,y,child["name"],"label")
        f.text(747,y,num(value)+" "+data["unit"],"label","end")
        f.text(513,y+19,f"{value/total:.1%} · {len(child.get('children',[]))} 个子项","tick")
        start += sweep
    return f


def chord(data):
    labels = names(data["labels"])
    matrix = data["matrix"]
    n = len(labels)
    require(2 <= n <= 8 and len(matrix)==n and all(len(row)==n for row in matrix), "Expected a square 2–8 group matrix")
    require(all(v >= 0 for row in matrix for v in numbers(row)), "Relationship weights must be nonnegative")
    require(all(matrix[i][j] == matrix[j][i] and (i != j or matrix[i][i]==0) for i in range(n) for j in range(n)),
            "Use symmetric bilateral totals with a zero diagonal")
    totals = list(map(sum,matrix))
    require(all(t > 0 for t in totals), "Every group needs at least one measured relationship")
    f = Figure()
    origin, radius = (249,224), 172
    step = (TAU-.075*n)/sum(totals)
    angle = -pi/2
    ends = {}
    bands = []
    for i,row in enumerate(matrix):
        start = angle
        for j,value in enumerate(row):
            if value:
                ends[i,j] = (angle, angle+value*step)
                angle += value*step
        bands.append((start,angle))
        angle += .075
    for i,row in enumerate(matrix):
        for j,value in enumerate(row[:i]):
            if value:
                a,b = ends[i,j]
                c,d = ends[j,i]
                center = f"{origin[0]} {origin[1]}"
                ribbon = (f"M{point(origin,radius,a)} {arc(origin,radius,a,b)} Q{center} {point(origin,radius,c)} "
                          f"{arc(origin,radius,c,d)} Q{center} {point(origin,radius,a)}Z")
                f.mark(f"{labels[j]} ↔ {labels[i]} · {original(value)} {data['unit']}",
                       f.path(ribbon,COLORS[j%len(COLORS)],opacity=.42),2,f"{j},{i}")
    for i,(a,b) in enumerate(bands):
        color = COLORS[i%len(COLORS)]
        f.mark(f"{labels[i]} · 关联量 {num(totals[i])} {data['unit']}",
               f.path(sector(origin,176,192,a,b),color),1,str(i))
        x, y = map(float,point(origin,208,(a+b)/2).split())
        f.text(x,y+4,str(i+1),"label","middle")
        y = 105+i*min(43,290/n)
        f.add(f.dot(504,y-5,color,5))
        f.text(518,y,f"{i+1}  {labels[i]}","label")
        f.text(749,y,num(totals[i])+" "+data["unit"],"label","end")
    f.text(499,77,"各组关联量","tick")
    f.text(499,402,"带宽按双边记录量计算。","tick")
    return f


def observation_rows(data, keys):
    rows = data["rows"]
    names([row["id"] for row in rows])
    for row in rows:
        numbers([row[key] for key in keys])
    return rows


def histogram(values, count):
    lo, hi = min(values), max(values)
    width = (hi-lo)/count if lo != hi else 1
    bins = [0]*count
    for value in values:
        bins[min(count-1,int((value-lo)/width))] += 1
    return lo, width, bins


def density(values, edges=None):
    require(len(values)>=3, "A density estimate needs at least three observations")
    lo,hi = edges or (min(values),max(values))
    bandwidth = 1.06*stdev(values)*len(values)**(-.2)
    require(bandwidth>0 and lo<hi,"Density requires variable sample values and nonzero bandwidth")
    samples = [lo+(hi-lo)*i/64 for i in range(65)]
    return [(x,sum(exp(-.5*((x-value)/bandwidth)**2) for value in values)/(len(values)*bandwidth*sqrt(TAU))) for x in samples]


def joint(data):
    rows = observation_rows(data, ["x","y"])
    require(len(rows) >= 3, "At least three paired observations are required")
    xs, ys = [[row[key] for row in rows] for key in ("x","y")]
    require(min(xs)<max(xs) and min(ys)<max(ys), "Both marginal variables must vary")
    f = Figure()
    x_domain = min(xs),max(xs)
    y_domain = min(ys),max(ys)
    fit = None
    if data.get("regression"):
        mx,my = mean(xs),mean(ys)
        slope = sum((a-mx)*(b-my) for a,b in zip(xs,ys))/sum((a-mx)**2 for a in xs)
        fit = [my+slope*(e-mx) for e in x_domain]
        y_domain = min(*ys,*fit),max(*ys,*fit)
    x, y = scale(xs,82,606,domain=x_domain), scale(ys,388,149,domain=y_domain)
    axes(f,82,149,606,388,data["x_label"],data["y_label"],ticks(*x_domain),ticks(*y_domain),x,y)
    kde = data.get("marginal")=="kde"
    if fit:
        f.mark("样本最小二乘拟合线",f.path(f"M{x(x_domain[0])} {y(fit[0])} L{x(x_domain[1])} {y(fit[1])}",
                   "none",COLORS[1],2),2)
    for values, pos, horizontal, color in [(xs,x,True,COLORS[1]),(ys,y,False,COLORS[2])]:
        if kde:
            curve = density(values)
            peak = max(point[1] for point in curve)
            if horizontal:
                path = " L".join(f"{pos(v)} {105-63*d/peak}" for v,d in curve)
                path = f"M{pos(curve[0][0])} 105 L{path} L{pos(curve[-1][0])} 105Z"
            else:
                path = " L".join(f"{625+87*d/peak} {pos(v)}" for v,d in curve)
                path = f"M625 {pos(curve[0][0])} L{path} L625 {pos(curve[-1][0])}Z"
            f.mark(f"{data['x_label' if horizontal else 'y_label']} · 高斯核密度",f.path(path,color,opacity=.64),3)
            continue
        lo, width, bins = histogram(values,10)
        largest = max(bins)
        for i,count in enumerate(bins):
            a,b = pos(lo+i*width),pos(lo+(i+1)*width)
            shape = (f.box(a+1,105-63*count/largest,b-a-2,63*count/largest,color) if horizontal
                     else f.box(625,b+1,87*count/largest,a-b-2,color))
            if count:
                f.mark(f"{data['x_label' if horizontal else 'y_label']} · {num(lo+i*width)}–{num(lo+(i+1)*width)} · {count} 条",shape,2)
    for row in rows:
        f.mark(f"{row['id']} · {data['x_label']} {original(row['x'])} · {data['y_label']} {original(row['y'])}",
               f.dot(x(row["x"]),y(row["y"]),COLORS[0],4.4),1)
    f.text(82,31,"横轴分布 · "+("高斯核密度" if kde else "频数"),"tick")
    f.text(625,133,"纵轴分布","tick")
    return f


def linkage(vectors):
    groups = [(i,) for i in range(len(vectors))]
    tree = {}
    while len(groups)>1:
        def distance(a,b):
            return mean(hypot(*(u-v for u,v in zip(vectors[i],vectors[j]))) for i in a for j in b)
        dist,a,b = min((distance(a,b),a,b) for index,a in enumerate(groups) for b in groups[index+1:])
        tree[a+b] = (a,b,dist)
        groups = sorted([g for g in groups if g not in (a,b)] + [a+b])
    return groups[0],tree


def clustered_heatmap(data):
    rows, cols = names(data["rows"]), names(data["columns"])
    matrix = data["matrix"]
    require(2<=len(rows)<=16 and 2<=len(cols)<=16 and len(matrix)==len(rows)
            and all(len(row)==len(cols) for row in matrix),"Expected a 2–16 × 2–16 numeric matrix")
    for row in matrix:
        numbers(row)
    lo,hi = min(map(min,matrix)),max(map(max,matrix))
    f = Figure()
    width = 557/len(cols)
    height = 240/len(rows)
    rx,cy = 187,152
    ro,rt = linkage(matrix)
    co,ct = linkage(list(zip(*matrix)))
    rp = {idx:cy+height*(p+.5) for p,idx in enumerate(ro)}
    cp = {idx:rx+width*(p+.5) for p,idx in enumerate(co)}

    def dendrogram(order, tree, positions, depth, side):
        def walk(group):
            if group not in tree:
                return positions[group[0]], depth(0)
            one,two,value = tree[group]
            a,u = walk(one)
            b,v = walk(two)
            d = depth(value)
            edge = f"M{a} {u} V{d} H{b} V{v}" if side=="top" else f"M{u} {a} H{d} V{b} H{v}"
            f.add(f.path(edge,"none","#49645f",1.3))
            return (a+b)/2,d
        walk(order)

    dendrogram(co,ct,cp,scale([0,ct[co][2]],124,42),"top")
    dendrogram(ro,rt,rp,scale([0,rt[ro][2]],102,31),"side")
    for index in co:
        f.text(cp[index],415,cols[index],"tick","middle")
    for i in ro:
        f.text(rx-8,rp[i]+4,rows[i],"tick","end")
        for j in co:
            v = matrix[i][j]
            strength = 0 if lo==hi else (v-lo)/(hi-lo)
            rgb = [round(a+(b-a)*strength) for a,b in zip((225,240,234),(9,88,79))]
            color = '#%02x%02x%02x' % tuple(rgb)
            label = f'{rows[i]} × {cols[j]} · {original(v)} {data["unit"]}'
            rect = f.box(cp[j]-width/2,rp[i]-height/2,width-1,height-1,color)
            ink = "#fff" if strength>.64 else "#102c2b"
            label_svg = (f'<text x="{cp[j]}" y="{rp[i]+5}" style="fill:{ink}" text-anchor="middle" '
                         f'class="cell">{escape(num(v))}</text>') if width>36 and height>17 else ""
            f.mark(label, rect+label_svg,1,str(i))
    f.text(rx,450,f"{num(lo)} – {num(hi)} {data['unit']} · 欧氏距离、平均连接","tick")
    return f


def pairs(data):
    fields = names(data["fields"])
    require(2<=len(fields)<=5,"Use 2–5 variables per sheet")
    rows = observation_rows(data, fields)
    vals = {key:[row[key] for row in rows] for key in fields}
    step = 380/len(fields)
    f = Figure()
    for i,ykey in enumerate(fields):
        t = 42+i*step
        f.text(72,t+step/2,ykey,"label","end")
        f.text(94+i*step+step/2,449,ykey,"label","middle")
        for j,xkey in enumerate(fields):
            l = 94+j*step
            if i==j:
                _,_,bins = histogram(vals[xkey],8)
                for k,count in enumerate(bins):
                    h = (step-27)*count/max(bins)
                    if count:
                        f.mark(f"{xkey} · 第 {k+1} 箱 · {count} 条",f.box(l+7+k*(step-14)/8,t+step-8-h,(step-14)/8-1,h,COLORS[1]),1)
            elif i>j:
                x = scale(vals[xkey],l+7,l+step-7)
                y = scale(vals[ykey],t+step-8,t+7)
                for row in rows:
                    f.mark(f"{row['id']} · {xkey} {original(row[xkey])} · {ykey} {original(row[ykey])}",
                           f.dot(x(row[xkey]),y(row[ykey]),COLORS[0],2.7),2,row["id"])
            else:
                ax,ay = vals[xkey],vals[ykey]
                vx,vy = [v-mean(ax) for v in ax],[v-mean(ay) for v in ay]
                denom = hypot(*vx)*hypot(*vy)
                r = sum(a*b for a,b in zip(vx,vy))/denom if denom else None
                f.text(l+step/2,t+step/2+4,format(r,"+.2f") if r is not None else "—","value small","middle")
    f.text(560,123,"对角线是分布","label")
    f.text(560,155,"左下是逐条配对","label")
    f.text(560,187,"右上是 Pearson r","label")
    f.text(560,228,f"完整样本 {len(rows)} 条","tick")
    return f


def radial_bars(data):
    groups = data["groups"]
    labels = names([group["name"] for group in groups])
    series = names(data["series"])
    unit = data["unit"]
    require(2<=len(labels)<=8 and len(series)<=4,"Layout supports 2–8 groups and up to four methods")
    for g in groups:
        require(len(g["values"])==len(series) and all(v>=0 for v in numbers(g["values"])),
                "Every method needs a nonnegative value")
    maximum = max(max(g["values"]) for g in groups)
    require(maximum>0,"At least one value must be positive")
    f = Figure()
    origin,zero,extent = (251,225),63,127
    step = TAU/len(labels)
    width = (step-.12)/len(series)
    for i,group in enumerate(groups):
        start = (-pi/2 + step*i) - (step-.12)/2
        for j,value in enumerate(group["values"]):
            a = start+j*width+.009
            b = a+width-.018
            r = zero+extent*value/maximum
            body = f.path(sector(origin,zero,r,a,b),COLORS[j]) if value else f.path(
                f"M{point(origin,zero,a)} {arc(origin,zero,a,b)}","none",COLORS[j],2)
            f.mark(f"{group['name']} · {series[j]} · {num(value)} {unit}",body,1,str(i))
        x,y = map(float,point(origin,210,-pi/2+step*i).split())
        f.text(x,y+5,group["name"],"label","middle")
    f.text(251,221,"共享尺度","tick","middle")
    f.text(251,246,f"0–{num(maximum)} {unit}","label","middle")
    for i,label in enumerate(series):
        f.add(f.dot(514,138+47*i,COLORS[i],5))
        f.text(532,144+47*i,label,"label")
    f.text(506,366,"柱长编码数值，角度等分。","tick")
    return f


def polar_heatmap(data):
    rings = names(data["rows"])
    labels = names(data["columns"])
    matrix = data["matrix"]
    require(1<=len(rings)<=9 and 3<=len(labels)<=16 and len(matrix)==len(rings)
            and all(len(row)==len(labels) for row in matrix), "Expected aligned rings and sectors")
    observed = [v for row in matrix for v in row if v is not None]
    numbers(observed)
    require(observed,"At least one cell needs a measurement")
    lo,hi=min(observed),max(observed)
    f = Figure()
    origin, step, band = (251,226),TAU/len(labels),158/len(rings)
    for c,label in enumerate(labels):
        angle=-pi/2+step*c
        x,y=map(float,point(origin,209,angle).split())
        f.text(x,y+4,label,"tick","middle")
        for r,name in enumerate(rings):
            val=matrix[r][c]
            s=0 if hi==lo or val is None else (val-lo)/(hi-lo)
            color="#e3e5e4" if val is None else "#%02x%02x%02x" % tuple(
                round(a+(b-a)*s) for a,b in zip((214,235,228),(14,100,84)))
            f.mark(f"{label} · {name} · "+("缺报" if val is None else num(val)+" "+data["unit"]),
                   f.path(sector(origin,38+r*band,38+(r+1)*band-2,
                                 angle-step/2+.013,angle+step/2-.013),color),1,str(c))
    f.text(251,231,data["unit"],"label","middle")
    f.text(508,113,"内圈到外圈","label")
    for i,name in enumerate(rings):
        f.text(508,145+25*i,f"{i+1}  {name}","tick")
    f.text(508,405,f"{num(lo)} – {num(hi)} {data['unit']} · 灰色为缺报","tick")
    return f


def horizon(data):
    periods = names(data["periods"])
    series = data["series"]
    labels = names([s["name"] for s in series])
    band, = numbers([data["band"]])
    require(band>0 and 2<=len(periods)<=100 and 1<=len(labels)<=6,"Use a positive band and 2–100 aligned periods")
    for s in series:
        require(len(s["values"])==len(periods),"Each series needs all period positions")
        numbers([v for v in s["values"] if v is not None])
    observed=[abs(v) for s in series for v in s["values"] if v is not None]
    require(observed and max(observed)<=3*band,"Three equal bands must span the data")
    f=Figure()
    w,h=608,292/len(series)
    start_x=150
    step=w/len(periods)
    for i,s in enumerate(series):
        base=70+(i+1)*h
        f.text(136,base-h/2,s["name"],"tick","end")
        f.line(start_x,base,start_x+w,base)
        for j,value in enumerate(s["values"]):
            px=start_x+j*step
            text=f'{s["name"]} · {periods[j]}'
            if value is None:
                f.mark(text+" · 缺报",f.box(px,base-h+4,step-1,h-4,"#e3e5e4"),1,str(i))
                continue
            mag=abs(value)
            colors=("#c6ddd4","#62a28e","#24614f") if value>=0 else ("#ebc8cc","#c66c7c","#9d273c")
            layers=[min(band,max(0,mag-band*k)) for k in range(3)]
            body="".join(f.box(px,base-v*(h-6)/band,step-.6,v*(h-6)/band,col) for v,col in zip(layers,colors) if v>0)
            f.mark(f"{text} · {num(value)} {data['unit']}",body or f.box(px,base-2,step-.6,2,"#849590"),1,str(i))
    f.text(start_x,395,periods[0],"tick")
    f.text(start_x+w,395,periods[-1],"tick","end")
    f.text(start_x,436,f"每层 {num(band)} {data['unit']} · 深色表示更大幅度 · 灰块为缺报","tick")
    return f


RENDERERS = {
    "sunburst": sunburst,
    "weighted-chord": chord,
    "marginal-scatter": joint,
    "regression-marginal": joint,
    "cluster-heatmap": clustered_heatmap,
    "scatter-matrix": pairs,
    "grouped-radial-bar": radial_bars,
    "polar-heatmap": polar_heatmap,
    "horizon": horizon,
}
