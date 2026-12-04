import sys, json, unittest, math
from pathlib import Path

from geo_map import validate, render, RENDERER
from custom_chart import checked_svg
from compose_html import build
from copy import deepcopy

def base():
    def f(id,x):
        return dict(id=id,name=id,geometry=dict(type='Polygon',coordinates=[[[x,0],[x+4,0],[x+4,4],[x,4],[x,0]]]))
    return dict(id='geo-test',kind='geo',title='合成区域地图测试（非真实行政区）',question='哪里指标偏高，哪里缺失？',unit='%',period='合成示例',scope='虚构A/B/C区',source='人工合成测试，不是真实经营结果',rows=[dict(region_id='A',value=0),dict(region_id='B',value=7),dict(region_id='C',value=None)],map=dict(mode='choropleth',crs='OGC:CRS84',features=[f('A',100),f('B',104),f('C',108)],boundary_source='Synthetic rectangles',boundary_license='original test fixture',boundary_date='2026-11-15',boundary_note='synthetic, not administrative',measure_type='rate',denominator='synthetic population',breaks=[5,10],colors=['#f8cbbf','#d56a57','#9c2440']))
class Maps(unittest.TestCase):
    def test_three_sizes(self):
        for size in ['desktop','mobile','compact']:
            r=render(base(),size,{})
            checked_svg(r.svg,'test',size)
            self.assertEqual([x['status'] for x in r.coverage],['rendered','rendered','missing'])
            self.assertEqual(len(r.ledger),2)
    def test_no_mutation(self):
        c=base(); old=deepcopy(c); render(c,'desktop',{}); self.assertEqual(c,old)
    def test_join(self):
        c=base();c['rows'][0]['region_id']='X'
        with self.assertRaisesRegex(ValueError,'unmatched'): validate(c)
    def test_duplicates(self):
        c=base();c['rows'][1]['region_id']='A'
        with self.assertRaisesRegex(ValueError,'duplicate'): validate(c)
    def test_totals_rejected(self):
        c=base();c['map']['measure_type']='total'
        with self.assertRaisesRegex(ValueError,'normalized'): validate(c)
    def test_nonfinite(self):
        for v in [float('nan'),float('inf'),True,'5']:
            c=base();c['rows'][0]['value']=v
            with self.assertRaises(ValueError): validate(c)
    def test_breaks(self):
        c=base();c['map']['breaks']=[10,5]
        with self.assertRaisesRegex(ValueError,'increasing'): validate(c)
    def test_crs(self):
        c=base();c['map']['crs']='EPSG:3857'
        with self.assertRaisesRegex(ValueError,'CRS84'): validate(c)
    def test_antimeridian(self):
        c=base();c['map']['features'][0]['geometry']['coordinates']=[[[179,0],[-179,0],[-179,4],[179,0]]]
        with self.assertRaisesRegex(ValueError,'antimeridian'): validate(c)
    def test_unclosed(self):
        c=base();c['map']['features'][0]['geometry']['coordinates'][0][-1]=[101,0]
        with self.assertRaisesRegex(ValueError,'closed'): validate(c)
    def test_area(self):
        c=base();c['map']['mode']='symbols'
        c['rows']=[dict(region_id='A',value=1,anchor_kind='actual',anchor=[101,1]),dict(region_id='B',value=4,anchor_kind='actual',anchor=[105,1]),dict(region_id='C',value=0,anchor_kind='actual',anchor=[109,1])]
        r=render(c,'desktop',{});self.assertAlmostEqual(r.ledger[1]['area']/r.ledger[0]['area'],4)
        self.assertEqual(r.ledger[2]['radius'],0)
    def test_fractional_max(self):
        c=base();c['map']['mode']='symbols';c['rows']=[dict(region_id='A',value=.4,anchor_kind='actual',anchor=[101,1])]
        r=render(c,'desktop',{});self.assertIn('最大值 0.4',r.svg);self.assertAlmostEqual(r.ledger[0]['radius'],28)
        self.assertIn(c['map']['boundary_date'],r.svg);self.assertIn(c['map']['boundary_note'],r.svg)
        self.assertNotIn('灰色=缺失',r.svg)
    def test_wrong_region(self):
        c=base();c['map']['mode']='symbols';c['rows']=[dict(region_id='A',value=1,anchor_kind='actual',anchor=[111,3])]
        with self.assertRaisesRegex(ValueError,'outside its region'):validate(c)
    def test_degenerate(self):
        c=base();c['map']['features'][0]['geometry']['coordinates']=[[[100,0]]*4]
        with self.assertRaisesRegex(ValueError,'degenerate'):validate(c)
    def test_negative_symbol(self):
        c=base();c['map']['mode']='symbols';c['rows']=[dict(region_id='A',value=-1,anchor_kind='actual',anchor=[101,1])]
        with self.assertRaisesRegex(ValueError,'negative'):validate(c)
    def test_category(self):
        c=base();c['map']['mode']='categorical';c['map']['categories']={'高':'#123456'}
        c['rows']=[dict(region_id='A',value='高')]
        self.assertEqual(render(c,'desktop',{}).ledger[0]['fill'],'#123456')
        c['rows'][0]['value']='unknown'
        with self.assertRaisesRegex(ValueError,'category'):validate(c)
    def test_integration(self):
        s={'title':'地图扩展合同示范','charts':[base()]}
        h=build(s,mode='report',theme='ruby',renderers={'geo':RENDERER})
        self.assertIn('geo-test',h)
    def test_holes(self):
        c=base();c['map']['features'][0]['geometry']['coordinates'].append([[101,1],[102,1],[102,2],[101,1]])
        self.assertIn('fill-rule="evenodd"',render(c,'desktop',{}).svg)
if __name__=='__main__': unittest.main(verbosity=2)

