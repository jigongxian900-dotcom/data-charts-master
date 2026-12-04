"""Derive business readings, figures, and page layouts from the same records."""

from bisect import bisect_right
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from math import cos, pi

from business_figures import INK, LIGHT, MUTED, day, day_label, key_text, set_timeline, short, time_rows
from geo_map import inside_feature, polygons, position
from specialty_charts import COLORS, Figure, names, numbers, require, scale


@dataclass
class OperatingFigure:
    figure: Figure
    title: str
    read: str
    facts: list
    evidence: dict
    layout: str


def money(value, *, nonnegative=False):
    numbers([value])
    require(not nonnegative or value >= 0, "Amounts must be nonnegative")
    return Decimal(str(value))


def display(value):
    text = format(Decimal(str(value)), ",f")
    return text.rstrip("0").rstrip(".") if "." in text else text


def change(value, unit):
    return f"多 {display(value)} {unit}" if value > 0 else f"少 {display(-value)} {unit}" if value < 0 else "持平"


def business_dates(data):
    rows, days = time_rows(data)
    require(all(b-a == 1 for a,b in zip(days, days[1:])), "Use consecutive daily records and mark missing dates explicitly")
    return rows, days


def aging_profile(data):
    as_of, basis, unit = day(data["as_of"]), data["basis"], data["unit"]
    require(basis in {"stock-age", "expires-in", "past-due"}, "Supply a defined aging basis")
    bands = data["bands"]
    cuts = [row[0] for row in bands]
    labels = names([row[1] for row in bands])
    require(cuts and all(type(cut) is int for cut in cuts) and all(a < b for a,b in zip(cuts,cuts[1:])),
            "Supply strictly increasing whole-day bucket boundaries")
    require(all(bool(caption.strip()) for caption in labels), "Aging labels cannot be empty")
    risk = {label for label in data["focus_bands"]}
    require(risk and risk <= set(labels), "Select existing focus buckets")
    rows = data["records"]
    names([row["id"] for row in rows])
    groups = defaultdict(lambda: defaultdict(Decimal))
    assignments = []
    for row in rows:
        amount = money(row["value"], nonnegative=True)
        group, event = row["group"], row["date"]
        require(isinstance(group,str) and group.strip(), "Each item must have a group")
        if event is None:
            label, days = "日期缺报", None
        else:
            days = day(event)-as_of if basis == "expires-in" else as_of-day(event)
            require(basis != "stock-age" or days >= 0, "Receipt cannot be after the inventory snapshot")
            index = bisect_right(cuts, days)-1
            require(index >= 0, "Bucket definitions must cover all observed days")
            label = labels[index]
        groups[group][label] += amount
        assignments.append({"id":row["id"],"group":group,"days":days,"band":label,"value":display(amount)})

    ordered = sorted(groups, key=lambda key: (-sum(groups[key][k] for k in risk), -sum(groups[key].values()),key))
    buckets = labels + (["日期缺报"] if any(r["band"] == "日期缺报" for r in assignments) else [])
    total = sum(sum(counts.values()) for counts in groups.values())
    known_focus = sum(groups[key][bucket] for key in ordered for bucket in risk)
    unknown = sum(groups[key]["日期缺报"] for key in ordered)
    height = 108+53*len(ordered)+34*((len(buckets)+3)//4)
    f = Figure(1000,height)
    max_group = max(sum(groups[key].values()) for key in ordered)
    require(max_group > 0, "The stock or outstanding balance must contain positive values")
    x = scale([0,float(max_group)],153,855)
    hues = ["#d2dedc","#93ada9","#4a7c76",COLORS[0],"#7c4155","#533343"]
    colors = {label:("#dcdfe5" if label == "日期缺报" else
                    COLORS[0] if label in risk and len(risk)==1 else hues[i%len(hues)])
              for i,label in enumerate(buckets)}
    f.text(152,35,unit,"label")
    f.line(153,47,153,51+53*len(ordered))
    for i,key in enumerate(ordered):
        y = 55+i*53
        running = Decimal(0)
        f.text(136,y+21,short(key,120),"label","end")
        for j,bucket in enumerate(buckets):
            amount = groups[key][bucket]
            end = running+amount
            x0,x1 = x(float(running)),x(float(end))
            if amount:
                label = f"{key} · {bucket} · {display(amount)} {unit}"
                f.mark(label,f.box(x0,y,x1-x0,30,colors[bucket]),min(i+j//2,5),key)
                if x1-x0 >= 62:
                    color = INK if colors[bucket] in {"#d2dedc","#93ada9","#dcdfe5"} else "#fff"
                    key_text(f,(x0+x1)/2,y+20,display(amount),14,color,align="middle")
            running = end
        key_text(f,x(float(running))+13,y+21,display(running),16)
    for i,bucket in enumerate(buckets):
        left, top = 153+185*(i%4), 65+53*len(ordered)+30*(i//4)
        f.add(f.box(left,top,18,11,colors[bucket]))
        f.text(left+26,top+11,short(bucket,153),"label")
    focus_name = data["focus_name"]
    headline = f"{focus_name}合计 {display(known_focus)} {unit}"
    facts = [("总额",f"{display(total)} {unit}"),("范围",data["as_of"])]
    if unknown:
        facts.append(("日期缺报",f"{display(unknown)} {unit}"))
    read = f"{ordered[0]}的{focus_name}最多。" if known_focus and sum(
        groups[key][bucket] for key in ordered[1:] for bucket in risk) != 0 else f"按{unit}查看各组和账龄段。"
    highest = sum(groups[ordered[0]][k] for k in risk)
    if known_focus and sum(sum(groups[key][b] for b in risk)==highest for key in ordered)>1:
        read = "多个对象的重点金额并列。"
    return OperatingFigure(f,headline,read,facts,{"basis":basis,"records":assignments,
        "groups":{key:{label:display(groups[key][label]) for label in buckets} for key in ordered},
        "focus_total":display(known_focus),"missing_date":display(unknown)}, "wide" if len(ordered)>=4 else "side")


def available_inventory(data):
    rows, days = business_dates(data)
    cutoff = day(data["actual_through"])
    opening = money(data["opening"],nonnegative=True)
    safety = money(data["safety"],nonnegative=True)
    require(days[0]-1 <= cutoff <= days[-1], "Actual cutoff must be within or just before this period")
    unit = data["unit"]
    balance = opening
    derived = []
    for row,d in zip(rows,days):
        ins = None if row["inbound"] is None else money(row["inbound"], nonnegative=True)
        outs = None if row["demand"] is None else money(row["demand"], nonnegative=True)
        balance = None if balance is None or ins is None or outs is None else balance+ins-outs
        if d <= cutoff and balance is not None:
            require(balance >= 0,"Negative completed-period balance requires reconciliation")
        derived.append((d,ins,outs,balance,d<=cutoff))
    balances = [float(b) for _,_,_,b,_ in derived if b is not None]+[float(opening),float(safety),0]
    f = Figure(1000,441)
    x = scale(days,90,910)
    y = scale(balances,265,52)
    y_bars = scale([0,max([float(v) for _,a,b,_,_ in derived for v in (a,b) if v is not None]+[1])],389,307)
    f.text(90,30,f"可用库存 · {unit}","label")
    f.line(90,y(0),910,y(0))
    f.text(78,y(0)+4,"0","tick","end")
    f.line(90,y(float(safety)),910,y(float(safety)),"threshold")
    f.text(908,max(27,y(float(safety))-7),f"安全库存 {display(safety)}","label","end")
    f.text(90,301,f"到货与需求 · {unit}","label")
    prev = None
    shift = min(9,190/len(rows))
    shortage = []
    at_risk = []
    for i,(d,ins,outs,bal,actual) in enumerate(derived):
        px = x(d)
        prefix = f"{date.fromordinal(d).isoformat()} · {'实绩' if actual else '预计'}"
        label = prefix+" · "+f"到货 {display(ins) if ins is not None else '未报'} · 需求 {display(outs) if outs is not None else '未报'}"
        if bal is not None:
            color = COLORS[0] if bal<safety else COLORS[1]
            py = y(float(bal))
            drawing = f.dot(px,py,color,5)
            if prev is not None:
                dash = ' stroke-dasharray="6 4"' if not actual else ""
                drawing = f'<path d="M{prev[0]} {prev[1]} L{px} {py}" fill="none" stroke="{color}" stroke-width="3"{dash}/>'+drawing
            f.mark(label+f" · 库存 {display(bal)} {unit}",drawing,1+i*4//len(rows),str(d))
            prev = px,py
            if not actual and bal < 0:
                shortage.append(d)
            if not actual and 0<=bal<safety:
                at_risk.append(d)
        else:
            prev = None
        for j,value in enumerate((ins,outs)):
            if value is not None and value>0:
                by = y_bars(float(value))
                f.mark(label,f.box(px+(j-1)*shift,by,shift-1,389-by,COLORS[1] if j==0 else "#8e9396"),
                       1+i*4//len(rows),str(d))
    set_timeline(f,days,x,389)
    f.text(910,434,"实线是实绩，虚线是预计。下方深绿是到货、灰色是需求。","label","end")
    final = derived[-1][3]
    known = [row[0] for row in derived if row[3] is not None]
    if shortage:
        title = f"预计 {day_label(shortage[0])} 出现首个缺货日"
    elif at_risk:
        title = f"预计 {day_label(at_risk[0])} 首次低于安全库存"
    elif final is not None:
        title = f"截至 {day_label(days[-1])} 库存预计剩 {display(final)} {unit}" if days[-1]>cutoff else f"期末库存 {display(final)} {unit}"
    else:
        title = f"库存可核对到 {day_label(known[-1])}" if known else "首日记录缺报，库存暂未推算"
    turning = (shortage or at_risk or ([known[-1]] if known else []))
    if turning:
        point = turning[0]
        value = next(b for d,_,_,b,_ in derived if d==point)
        px,py = x(point),y(float(value))
        left = px > 770
        label = f"{day_label(point)} · {'缺 ' if value<0 else '余 '}{display(abs(value))} {unit}"
        key_text(f,px+(-12 if left else 12),py+21 if py<245 else py-15,label,15,
                 COLORS[0] if value<safety else INK,align="end" if left else "start")
    notes = "按已知到货与需求逐日重算。" if final is not None else "遇到缺报后，后续库存保留空档。"
    return OperatingFigure(f,title,notes,[("期初",f"{display(opening)} {unit}"),("安全库存",f"{display(safety)} {unit}")],
       {"opening":display(opening),"days":[{"date":date.fromordinal(d).isoformat(),"inbound":str(a) if a is not None else None,
        "demand":str(b) if b is not None else None,"balance":str(c) if c is not None else None,"actual":actual}
       for d,a,b,c,actual in derived]},"wide")


def migration_matrix(data):
    levels = names(data["levels"])
    outside, missing = "范围外", "缺报"
    require(outside not in levels and missing not in levels,"Use distinct labels for observed levels")
    rows = data["records"]
    names([row["id"] for row in rows])
    tally = defaultdict(list)
    def status(value):
        require(value is False or value is None or value in levels,"Use a known level, false for out of scope, or null for missing")
        return outside if value is False else missing if value is None else value
    for row in rows:
        before, after = status(row["before"]),status(row["after"])
        require((before,after)!=(outside,outside),"A row must belong to at least one period")
        tally[before,after].append(row["id"])
    dims = levels+[label for label in (outside,missing) if any(label in key for key in tally)]
    positions = {name:i for i,name in enumerate(levels)}
    movement = Counter()
    for (before,after), ids in tally.items():
        tag = ("缺报" if missing in (before,after) else
               "新进入" if before==outside else "退出" if after==outside else
               "升档" if positions[after]>positions[before] else "降档" if positions[after]<positions[before] else "同档")
        movement[tag] += len(ids)
    f = Figure(max(600,187+88*len(dims)),153+51*len(dims))
    f.text(17,30,f"{data['before_period']}起点","label")
    f.text(143,30,f"{data['after_period']} · 期末分档","label")
    maximum = max(map(len,tally.values()))
    for i,key in enumerate(dims):
        f.text(142+i*88+38,60,short(key,80),"label","middle")
        f.text(125,113+i*51,short(key,110),"label","end")
    for i,before in enumerate(dims):
        denominator = sum(len(ids) for (a,_),ids in tally.items() if a==before)
        for j,after in enumerate(dims):
            value = len(tally.get((before,after),[]))
            x,y = 143+j*88,82+i*51
            strength = value/maximum
            color = "#718588"
            if before in positions and after in positions:
                delta = positions[after]-positions[before]
                color = COLORS[1] if delta>0 else COLORS[0] if delta<0 else "#718588"
            if value:
                ratio = f" · 占{before}起点 {value/denominator:.1%}" if denominator else ""
                drawing = f'<rect x="{x}" y="{y}" width="83" height="45" fill="{color}" opacity="{.17+.83*strength:.3f}"/>'
                f.mark(f"{before} → {after} · {value} {data['unit']}{ratio}",drawing,1+min(i,4),before+"→"+after)
            else:
                f.add(f.box(x,y,83,45,"#eef1f2"))
            key_text(f,x+42,y+28,value,15,"#fff" if strength>=.60 else INK,align="middle")
    for i,(label,color) in enumerate((("升档",COLORS[1]),("降档",COLORS[0]),("同档与其他","#718588"))):
        x = 143+106*i
        f.add(f.box(x,f.height-28,14,9,color))
        f.text(x+21,f.height-18,label,"label")
    net = movement["升档"]-movement["降档"]
    title = f"{movement['升档']} {data['unit']}升档，{movement['降档']} {data['unit']}降档"
    if (movement["升档"]+movement["降档"]+movement["同档"])==0:
        title = "两期共同上报的对象为零"
    return OperatingFigure(f,title,f"{data['before_period']}与{data['after_period']}以同一对象配对。",
        [("净升档",f"{net:+d} {data['unit']}"),("涉及缺报",f"{movement['缺报']} {data['unit']}")],
        {"cells":[{"before":a,"after":b,"count":len(ids),"ids":ids} for (a,b),ids in tally.items()],
         "states":dict(movement)}, "wide" if len(dims)>5 else "side")


def work_backlog(data):
    rows, days = business_dates(data)
    opening = money(data["opening"],nonnegative=True)
    pending = opening
    values = []
    for row in rows:
        opened,closed,cancelled = [money(row[key],nonnegative=True) for key in ("opened","closed","cancelled")]
        move = money(row.get("transfer_net",0))
        pending += opened+move-closed-cancelled
        require(pending >= 0, "Open items cannot become negative")
        phase = row.get("states")
        if phase is not None:
            require(sum(money(v,nonnegative=True) for v in phase.values())==pending,
                    "End-of-day stage counts must reconcile to backlog")
        values.append((opened,closed,cancelled,move,pending,phase))
    f = Figure(996,430)
    x = scale(days,90,910)
    carry = [float(v[4]) for v in values]+[float(opening)]
    y = scale(carry,200,57,domain=(0,max(1,*carry)*1.12))
    daily = max([float(v[n]) for v in values for n in range(3)]+[1])
    lower = scale([0,daily],365,282)
    states = list(values[0][-1] or {})
    has_stages = bool(states) and all(v[-1] is not None and set(v[-1])==set(states) for v in values)
    f.text(90,34,"每日收盘未结单量与在办阶段" if has_stages else "每日收盘未结单量","label")
    if has_stages:
        totals=[0.0]*len(rows)
        for i,stage in enumerate(states):
            bottoms=totals
            totals=[a+float(v[-1][stage]) for a,v in zip(bottoms,values)]
            points=[(x(d),y(v)) for d,v in zip(days,totals)]+[(x(d),y(v)) for d,v in reversed(list(zip(days,bottoms)))]
            path="M"+" L".join(f"{px:.2f},{py:.2f}" for px,py in points)+"Z"
            color=COLORS[(i+1)%len(COLORS)]
            f.add(f.path(path,color,opacity=.32))
            if i<5:
                f.add(f.box(354+100*i,26,10,7,color))
                f.text(369+100*i,34,short(stage,73),"tick")
    f.line(90,y(float(opening)),910,y(float(opening)),"threshold")
    f.text(905,max(23,y(float(opening))-8),f"期初 {display(opening)}","label","end")
    f.text(90,259,"每日流量 · 新开为红、结案为绿、取消为灰","label")
    previous = None
    for i,(d,v) in enumerate(zip(days,values)):
        opened,closed,cancelled,move,pending,phase = v
        p=(x(d),y(float(pending)))
        label = f"{rows[i]['date']} · 新开 {display(opened)} · 结案 {display(closed)} · 取消 {display(cancelled)} · 净转入 {display(move)} · 期末未结 {display(pending)} 单"
        if phase is not None:
            label += " · "+"/".join(f"{stage} {display(count)}" for stage,count in phase.items())
        line = (f.path(f"M{previous[0]} {previous[1]} L{p[0]} {p[1]}","none",COLORS[0],3)
                if previous else "")
        f.mark(label,line+f.dot(*p,COLORS[0],5.5),1+i*4//len(rows),str(d))
        previous=p
        width=min(12,220/len(rows))
        for j,amount in enumerate((opened,closed,cancelled)):
            top=lower(float(amount))
            if amount:
                f.mark(label,f.box(p[0]+(j-1)*width,top,width-2,365-top,[COLORS[0],COLORS[1],"#8e9396"][j]),
                       1+i*4//len(rows),str(d))
    set_timeline(f,days,x,365)
    last = values[-1][4]
    headline=f"期末有 {display(last)} 单未结"
    note=f"未结单较期初{change(last-opening,'单')}。"
    if values[-1][-1]:
        counts=values[-1][-1]
        maximum=max(counts.values())
        stages=[key for key,value in counts.items() if value==maximum and value>0]
        if len(stages)==1:
            key=stages[0]
            note+=f"{key}有 {display(counts[key])} 单，为期末数量最多的状态。"
    return OperatingFigure(f,headline,note,[("新开",f"{display(sum(v[0] for v in values))} 单"),("结案",f"{display(sum(v[1] for v in values))} 单")],
         {"opening":str(opening),"days":[{"date":row["date"],"opened":str(v[0]),"closed":str(v[1]),
          "cancelled":str(v[2]),"net_transfer":str(v[3]),"ending":str(v[4]),"states":v[-1]} for row,v in zip(rows,values)]},"wide")


def lifecycle_balance(data):
    periods = data["periods"]
    names([p["period"] for p in periods])
    require(len(periods)>=2 and data["history_complete"] is True and periods[0].get("complete") is True,
            "Supply complete earlier activity through the opening period")
    prior = set(names(periods[0]["ids"]) if periods[0]["ids"] else [])
    history = set(names(data["earlier_ids"]) if data["earlier_ids"] else [])
    history.update(prior)
    values = []
    for row in periods[1:]:
        current = set(names(row["ids"]) if row["ids"] else [])
        require(row.get("complete") is True,"An incomplete attendance period cannot be used for lifecycle counts")
        new=current-history
        retained=current&prior
        returned=(current&history)-prior
        dormant=prior-current
        values.append((row["period"],new,retained,returned,dormant,len(current),len(current)-len(prior)))
        prior=current
        history.update(current)
    f=Figure(930,max(375,145+len(values)*39))
    left,right=157,745
    lost=max([len(v[4]) for v in values]+[1])
    joined=max([len(v[1])+len(v[3]) for v in values]+[1])
    x=scale([-lost,joined],left,right)
    midpoint=x(0)
    f.text(144,32,"流入与沉默 · 人","label")
    f.text(835,32,"期末活跃 / 净增","label","middle")
    f.line(midpoint,50,midpoint,78+len(values)*39)
    for i,(p,new,keep,returned,dormant,total,delta) in enumerate(values):
        y=57+i*39
        label=(f"{p} · 首次活跃 {len(new)} · 持续活跃 {len(keep)} · 回流 {len(returned)}"
               f" · 转沉默 {len(dormant)} · 共 {total} 人 · 净变动 {delta:+d}")
        f.text(135,y+17,short(p,130),"label","end")
        strips=[(-len(dormant),0,"#7e676f"),(0,len(new),COLORS[1]),(len(new),len(new)+len(returned),"#a2c4b9")]
        for a,b,color in strips:
            if b>a:
                f.mark(label,f.box(x(a),y,x(b)-x(a),24,color),min(1+i,5),p)
        key_text(f,835,y+17,f"{total} / {delta:+d}",16,align="middle")
    f.text(148,f.height-30,"深绿为首次活跃，浅绿为回流，零线左侧为转沉默。","label")
    p,new,kept,returned,lost_ids,total,delta=values[-1]
    title=f"{p}活跃 {total} 人，较上期{change(delta,'人')}"
    read=f"首次活跃 {len(new)} 人，持续活跃 {len(kept)} 人，回流 {len(returned)} 人，转沉默 {len(lost_ids)} 人。"
    return OperatingFigure(f,title,read,[],{"periods":[{"period":p,"new":sorted(new),"retained":sorted(keep),
             "resumed":sorted(back),"dormant":sorted(gone),"active":n,"delta":delta}
            for p,new,keep,back,gone,n,delta in values]},"wide" if len(values)>5 else "side")


def scenario_grid(data):
    prices=[money(x,nonnegative=True) for x in data["prices"]]
    volumes=[money(x,nonnegative=True) for x in data["volumes"]]
    require(prices and volumes and len(set(prices))==len(prices) and len(set(volumes))==len(volumes),
            "Supply unique price and volume scenarios")
    cost,fixed,target=[money(data[key],nonnegative=True) for key in ("unit_cost","fixed_cost","target")]
    evidence=[]
    for price in prices:
        for volume in volumes:
            profit=(price-cost)*volume-fixed
            evidence.append({"price":str(price),"volume":str(volume),"profit":str(profit),"hit":profit>=target})
    f=Figure(243+max(4,len(volumes))*105,131+len(prices)*47)
    f.text(148,26,"销量 · 件","label")
    f.text(18,67,"单价 · 元","label")
    for j,v in enumerate(volumes):
        f.text(148+j*105+49,73,display(v),"label","middle")
    total_hits=sum(row["hit"] for row in evidence)
    for i,p in enumerate(prices):
        y=85+i*47
        f.text(125,y+25,display(p),"label","end")
        for j,v in enumerate(volumes):
            item=evidence[i*len(volumes)+j]
            x=148+j*105
            amount=Decimal(item["profit"])
            color="#195c50" if item["hit"] else "#eadfe1"
            f.mark(f"单价 {display(p)} 元 × {display(v)} 件 · 情景利润 {display(amount)} 元 · {'达标' if item['hit'] else '未达标'}",
                   f.box(x,y,99,43,color),1+i%5,f"{p}/{v}")
            key_text(f,x+50,y+27,display(amount),15,"#fff" if item["hit"] else INK,align="middle")
    f.text(148,f.height-14,f"单元格为情景利润（元）。深绿达到 {display(target)} 元。","label")
    return OperatingFigure(f,f"{len(evidence)} 种情景中，{total_hits} 种达到利润线",
         f"按每件变动成本 {display(cost)} 元、固定成本 {display(fixed)} 元计算。",
         [("目标",f"{display(target)} 元")],
         {"unit_cost":str(cost),"fixed_cost":str(fixed),"target":str(target),"combinations":evidence},
         "wide" if len(volumes)>4 else "side")


def catchment_map(data):
    areas=data["bands"]
    center=position(data["origin"])
    thresholds=[b["minutes"] for b in areas]
    require(thresholds and all(type(x) is int and x>0 for x in thresholds) and
            all(a<b for a,b in zip(thresholds,thresholds[1:])),"Supply positively ordered travel-time thresholds")
    require(all(inside_feature(center,area) for area in areas),"Every catchment must contain the origin")
    for inner,outer in zip(areas,areas[1:]):
        require(all(inside_feature(point,outer) for poly in polygons(inner["geometry"]) for ring in poly for point in ring),
                "Travel-time contours must be nested")
    sites=data["sites"]
    names([s["id"] for s in sites])
    points=[p for poly in polygons(areas[-1]["geometry"]) for ring in poly for p in ring]
    all_points=points+[position(s["point"]) for s in sites]
    lon,lat=zip(*all_points)
    cx,cy=(min(lon)+max(lon))/2,(min(lat)+max(lat))/2
    correction=cos(cy*pi/180)
    require(max(lon)-min(lon)<15 and abs(cy)<75,"Use a regional projection appropriate to the catchment")
    factor=min(607/((max(lon)-min(lon))*correction),304/(max(lat)-min(lat)))
    def project(p):
        return 345+(p[0]-cx)*factor*correction,208-(p[1]-cy)*factor
    f=Figure(925,max(415,85+max(len(sites),len(areas))*29))
    colors=["#d8e9e2","#a5cfbf","#68a98e","#366d59"]
    for i,area in reversed(list(enumerate(areas))):
        outlines=[]
        for poly in polygons(area["geometry"]):
            for ring in poly:
                outline=" ".join(f"{x:.2f},{y:.2f}" for x,y in map(project,ring))
                outlines.append("M"+outline+"Z")
        path=" ".join(outlines)
        color=colors[min(len(areas)-i-1, len(colors)-1)]
        f.mark(f"{data['mode']} {area['minutes']} 分钟范围",
               f'<path d="{path}" fill="{color}" fill-rule="evenodd" stroke="#fff" stroke-width="1.7"/>',
               len(areas)-i-1,str(area["minutes"]))
    assignments=[]
    for i,site in enumerate(sites):
        actual=next((a["minutes"] for a in areas if inside_feature(site["point"],a)),None)
        assignments.append({"id":site["id"],"name":site["name"],"band":actual})
        x,y=project(site["point"])
        label=f"{site['name']} · 属于 {actual} 分钟范围" if actual else f"{site['name']} · 在最外圈以外"
        f.mark(label,f.dot(x,y,COLORS[0],6),min(3+i,6),str(actual))
    x,y=project(center)
    f.add(f.dot(x,y,"#fff",8))
    f.add(f.dot(x,y,INK,4))
    f.text(x+12,y-12,short(data["origin_name"],135),"label")
    f.text(702,49,f"{data['mode']}范围 · 站点累计","label")
    by_area=[]
    for index,threshold in enumerate(thresholds):
        count=sum(site["band"] is not None and site["band"]<=threshold for site in assignments)
        by_area.append((threshold,count))
        f.text(702,79+index*31,f"{threshold} 分钟内","label")
        key_text(f,888,79+index*31,f"{count} 个",17,align="end")
    focus=by_area[0]
    return OperatingFigure(f,f"{data['mode']} {focus[0]} 分钟，覆盖 {focus[1]} 个站点",
            f"从{data['origin_name']}出发，按提供的通行轮廓和站点坐标复算。",
            [("全部站点",f"{len(sites)} 个")],
            {"bands":[{"minutes":minutes,"count":count} for minutes,count in by_area],"sites":assignments,
             "mode":data["mode"],"boundary_source":data["boundary_source"]},"wide")


OPERATING_RENDERERS = {
    "aging-profile": aging_profile,
    "available-inventory": available_inventory,
    "migration-matrix": migration_matrix,
    "work-backlog": work_backlog,
    "lifecycle-balance": lifecycle_balance,
    "scenario-grid": scenario_grid,
    "catchment-map": catchment_map,
}
