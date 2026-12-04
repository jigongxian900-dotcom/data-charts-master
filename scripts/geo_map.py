"""Regional GeoJSON adapter candidate; does not modify frozen v5.3.0.
No network/geocoding. SVG is static; no claim of Office-native editability.
"""
import math, html, bisect
from copy import deepcopy
from custom_chart import RenderedChart, CustomRenderer

def require(ok, msg):
    if not ok: raise ValueError(msg)

def number(v):
    return not isinstance(v, bool) and isinstance(v, (int,float)) and math.isfinite(v)

def position(p):
    require(isinstance(p,(list,tuple)) and len(p)==2 and all(number(v) for v in p), 'coordinates need finite [longitude, latitude]')
    require(-180<=p[0]<=180 and -90<=p[1]<=90, 'coordinate range')
    return p

def polygons(g):
    require(isinstance(g,dict) and g.get('type') in ('Polygon','MultiPolygon'), 'Polygon/MultiPolygon required')
    ps=[g['coordinates']] if g['type']=='Polygon' else g['coordinates']
    require(ps and all(p for p in ps), 'empty geometry')
    for p in ps:
        for ring in p:
            require(len(ring)>=4 and ring[0]==ring[-1], 'closed ring with >=4 positions required')
            for xy in ring: position(xy)
            require(all(abs(a[0]-b[0])<=180 for a,b in zip(ring,ring[1:])), 'antimeridian: use D3/PROJ clipping')
            area=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]))
            require(abs(area)>1e-12, 'degenerate ring')
    return ps

def inside_ring(point, ring):
    x,y=point; hit=False
    for (ax,ay),(bx,by) in zip(ring,ring[1:]):
        cross=(x-ax)*(by-ay)-(y-ay)*(bx-ax)
        if abs(cross)<1e-10 and min(ax,bx)<=x<=max(ax,bx) and min(ay,by)<=y<=max(ay,by): return True
        if (ay>y)!=(by>y) and x < (bx-ax)*(y-ay)/(by-ay)+ax: hit=not hit
    return hit

def inside_feature(point, feature):
    return any(inside_ring(point,p[0]) and not any(inside_ring(point,h) for h in p[1:]) for p in polygons(feature['geometry']))

def validate(c):
    m=c['map']
    require(m.get('crs')=='OGC:CRS84', 'explicit longitude-first CRS84 required; convert other CRS first')
    for key in ('boundary_source','boundary_license','boundary_date','boundary_note'):
        require(isinstance(m.get(key),str) and m[key].strip(), key+' required')
    require(m.get('mode') in ('choropleth','symbols','categorical'), 'unsupported map mode')
    fs=m.get('features')
    require(isinstance(fs,list) and fs, 'features required')
    ids=[]
    points=[]
    for f in fs:
        require(isinstance(f.get('id'),str) and f['id'], 'feature string id required')
        ids.append(f['id'])
        points.extend(x for p in polygons(f['geometry']) for ring in p for x in ring)
    require(len(set(ids))==len(ids),'duplicate feature id')
    xs,ys=zip(*points)
    require(max(xs)-min(xs)<=120 and max(ys)-min(ys)<=80 and max(abs(y) for y in ys)<75, 'regional projection domain exceeded; choose D3/PROJ')
    feature_by_id={f['id']:f for f in fs}
    seen=set()
    for r in c['rows']:
        require(isinstance(r.get('region_id'),str) and r['region_id'] in ids,'unmatched region id')
        require(r['region_id'] not in seen,'duplicate region row: aggregate explicitly')
        seen.add(r['region_id'])
        v=r.get('value')
        if m['mode']=='categorical':
            require(v is None or isinstance(v,str) and v in m.get('categories',{}), 'unknown category')
        else:
            require(v is None or number(v), 'finite value or null required')
        if m['mode']=='symbols':
            require(v is None or v>=0,'negative symbol area')
            position(r.get('anchor'))
            require(r.get('anchor_kind') in ('actual','representative'), 'anchor_kind actual/representative required')
            if r['anchor_kind']=='actual':
                require(inside_feature(r['anchor'], feature_by_id[r['region_id']]), 'actual anchor outside its region or inside a hole')
            else:
                require(isinstance(r.get('anchor_note'),str) and r['anchor_note'].strip(), 'representative anchor_note required')
            require(min(xs)<=r['anchor'][0]<=max(xs) and min(ys)<=r['anchor'][1]<=max(ys),'anchor outside map extent')
    if m['mode']=='choropleth':
        require(m.get('measure_type') in ('rate','ratio','density','normalized'), 'choropleth requires normalized measure; totals use symbols')
        require(isinstance(m.get('denominator'),str) and m['denominator'].strip(),'denominator required')
        b=m.get('breaks',[])
        require(all(number(v) for v in b) and all(a<b for a,b in zip(b,b[1:])),'strictly increasing finite breaks')
        require(len(m.get('colors',[]))==len(b)+1,'one color per class')
    colors=list(m.get('colors',[]))+list(m.get('categories',{}).values())
    import re
    require(all(isinstance(x,str) and re.fullmatch(r'#[0-9a-fA-F]{6}',x) for x in colors),'hex colors required')

def render(c, variant, theme_css):
    validate(c)
    m=c['map']; fs=m['features']; rows=c['rows']
    W,H=(600,500) if variant=='mobile' else (960,560)
    points=[x for f in fs for p in polygons(f['geometry']) for ring in p for x in ring]
    xs,ys=zip(*points); x0,x1=min(xs),max(xs); y0,y1=min(ys),max(ys)
    lat0=(y0+y1)/2
    k=math.cos(math.radians(lat0))
    sx=(x1-x0)*k; sy=y1-y0
    require(sx>0 and sy>0,'degenerate extent')
    scale=min((W-80)/sx,(H-140)/sy)
    def xy(p): return (W/2+(p[0]-(x0+x1)/2)*k*scale, (H-90)/2-(p[1]-(y0+y1)/2)*scale+20)
    byid={r['region_id']:(i,r) for i,r in enumerate(rows)}
    ledger=[];coverage=[];marks=[]
    def esc(v): return html.escape(str(v),quote=True)
    for f in fs:
        d=' '.join('M'+' L'.join(f'{xy(p)[0]:.3f},{xy(p)[1]:.3f}' for p in ring)+' Z' for poly in polygons(f['geometry']) for ring in poly)
        match=byid.get(f['id']); val=match[1].get('value') if match else None
        fill='#e5e7eb'
        if val is not None and m['mode']=='choropleth': fill=m['colors'][bisect.bisect_right(m['breaks'],val)]
        if val is not None and m['mode']=='categorical': fill=m['categories'][val]
        title=f"{f.get('name',f['id'])}: {val if val is not None else '缺失/未提供'} {c['unit']}"
        marks.append(f'<path d="{d}" fill="{fill}" fill-rule="evenodd" stroke="#ffffff" stroke-width="1.3"><title>{esc(title)}</title></path>')
        if match and m['mode']!='symbols':
            i,r=match
            coverage.append(dict(row_index=i,status='missing' if val is None else 'rendered',**({'reason':'value is null'} if val is None else {})))
            if val is not None: ledger.append(dict(row_index=i,source=deepcopy(r),feature_id=f['id'],value=val,fill=fill,projection='regional equirectangular',standard_parallel=lat0))
    if m['mode']=='symbols':
        maxv=max([r['value'] for r in rows if r.get('value') is not None]+[0])
        for i,r in enumerate(rows):
            v=r.get('value')
            coverage.append(dict(row_index=i,status='missing' if v is None else 'rendered',**({'reason':'value is null'} if v is None else {})))
            if v is None: continue
            x,y=xy(r['anchor']); rad=28*math.sqrt(v/maxv) if maxv else 0
            marks.append(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{rad:.3f}" fill="#a42340" fill-opacity=".65" stroke="#6d1730"><title>{esc(r["region_id"])}: {v}</title></circle>')
            marks.append(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="1.5" fill="#202938"/>')
            ledger.append(dict(row_index=i,source=deepcopy(r),x=x,y=y,radius=rad,area=math.pi*rad**2,zero_anchor_only=v==0))
    # Optional author-placed labels keep exact values visible in static export.
    for f in fs:
        label=f.get('label')
        if not label: continue
        p=position(label['point'])
        require(inside_feature(p,f),'label anchor must be inside corresponding region')
        dx,dy=label.get('offset',[12,0])
        require(number(dx) and number(dy),'finite label offset required')
        if m['mode']=='symbols' and f['id'] in byid: p=byid[f['id']][1]['anchor']
        x,y=xy(p);tx,ty=x+dx,y+dy
        match=byid.get(f['id']);v=match[1].get('value') if match else None
        content=f'{f.get("name",f["id"])}  {v if v is not None else "缺失"}'+(' '+c['unit'] if v is not None else '')
        tw=sum(13 if ord(ch)>255 else 7 for ch in content)+10
        tx=max(10,min(W-tw-10,tx));ty=max(20,min(H-95,ty))
        marks.append(f'<line x1="{x:.2f}" y1="{y:.2f}" x2="{tx:.2f}" y2="{ty:.2f}" stroke="#667085" stroke-width=".8"/>')
        marks.append(f'<rect x="{tx-3:.2f}" y="{ty-14:.2f}" width="{tw}" height="21" fill="#ffffff" fill-opacity=".93"/>')
        marks.append(f'<text x="{tx:.2f}" y="{ty:.2f}" font-size="13" fill="#202938">{esc(content)}</text>')
    # Wrapped legend and provenance are part of the exported SVG, not hover-only.
    if m['mode']=='choropleth':
        bounds=['−∞']+[str(x) for x in m['breaks']]+['+∞']
        entries=[(color,f'{bounds[i]} ≤ x < {bounds[i+1]} {c["unit"]}') for i,color in enumerate(m['colors'])]
    elif m['mode']=='categorical':
        entries=[(color,label) for label,color in m['categories'].items()]
    else:
        entries=[('#a42340',f'圆面积 ∝ 数量；最大值 {maxv}；黑点仅定位，零值无面积')]
    if m['mode']!='symbols': entries.append(('#e5e7eb','缺失/未提供'))
    else: entries.append(('#e5e7eb','底图（不编码数值）；缺失见数据表'))
    def wrap(s, limit):
        # Conservative CJK-aware wrapping; no source or class labels silently dropped.
        lines=[]; line=''; used=0
        for ch in str(s):
            n=2 if ord(ch)>255 else 1
            if used+n>limit: lines.append(line);line='';used=0
            line+=ch;used+=n
        if line:lines.append(line)
        return lines
    y=H-70
    footer=[]
    if m['mode']=='symbols' and maxv>0:
        for j,v in enumerate([maxv/4,maxv]):
            rad=28*math.sqrt(v/maxv);cx=52+j*110
            footer.append(f'<circle cx="{cx}" cy="{y+30}" r="{rad}" fill="#a42340" fill-opacity=".65" stroke="#6d1730"/>')
            footer.append(f'<text x="{cx+34}" y="{y+34}" font-size="11" fill="#344054">{v:g}</text>')
        y+=76
    for color,label in entries:
        lines=wrap(label,int((W-70)/6))
        footer.append(f'<rect x="18" y="{y-10}" width="13" height="13" fill="{color}" stroke="#697586"/>')
        for line in lines:
            footer.append(f'<text x="42" y="{y}" font-size="11" fill="#344054">{esc(line)}</text>');y+=18
    extra=[]
    if m['mode']=='symbols':
        extra=['代表定位 '+r['region_id']+'：'+r['anchor_note'] for r in rows if r.get('anchor_kind')=='representative']
    note=extra+['区域等距圆柱投影；非等面积；不用于距离测量。',
          m['boundary_source']+' / '+m['boundary_license']+' / '+m['boundary_date'], m['boundary_note']]
    for text in note:
        for line in wrap(text,int((W-36)/6)):
            footer.append(f'<text x="18" y="{y}" font-size="11" fill="#344054">{esc(line)}</text>');y+=18
    height=max(H,y+14)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {height}" role="img" aria-label="{esc(c["title"])}"><rect width="{W}" height="{height}" fill="#f6f8fb"/>'+''.join(marks)+''.join(footer)+'</svg>'
    fields=list(dict.fromkeys(k for r in rows for k in r))
    return RenderedChart(svg,ledger,sorted(coverage,key=lambda r:r['row_index']),fields,svg)

RENDERER=CustomRenderer('Regional geographic map candidate',validate,render)

