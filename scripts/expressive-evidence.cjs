'use strict';

const assert = require('node:assert/strict');
const {closedComposition} = require('./evidence-relationships.cjs');
const concentrationShare = ({data,total}) => data.reduce((sum,[,value])=>sum+value,0)/total*100;
const hasRoomForBranch = figure => concentrationShare(figure)<=26;

// Form choice is driven by the intended reading, with the same source in each form.
function forms(figure) {
  if (figure.kind === 'periodShares' && figure.focus && figure.data?.length === 2) {
    return ['share-hinge', 'share-rails'];
  }
  if (figure.kind === 'rankConcentration' && Array.isArray(figure.data)) {
    return hasRoomForBranch(figure)?['scope-ribbon', 'cumulative-edge']:['cumulative-edge'];
  }
  return [];
}

module.exports = ({h, n, svg, tx, dot, line, area}) => {
  const percent = value => n(value) + '%';
  const reading = (x, y, value, anchor = 'middle') => tx(x, y, value, 'form-number', anchor);
  const proof = body => '<div class="expressive-proof" data-jee-proof>' + body + '</div>';
  const beat = (i, marks) => '<g style="--jee-start:' + (100 + i * 410) +
    'ms;--jee-travel:380ms">' + marks + '</g>';
  const arrive = marks => '<g data-jee-read>' + marks + '</g>';
  const path = (shape, css, draw = false) => '<path d="' + shape + '" class="' + css + '"' +
    (draw ? ' pathLength="1" data-jee-draw' : '') + '/>';

  function shareHinge(f, pair, index) {
    const left = 94, right = 460, bottom = 299, top = 70, width = 64;
    const x = [left, right];
    const y = pair.map(value => bottom - value / 100 * (bottom - top));
    const unit = f.units;
    const key = '<div class="form-key"><span class="form-focus">' + h(f.focus) +
      '</span><span class="form-context">' + h(f.data[1-index][0]) + '</span><span>各自合计为 100%</span></div>';
    const marks = pair.map((value, i) => {
      const a = x[i], b = y[i];
      return tx(a + width / 2, 32, f.labels[i], 'form-label', 'middle') +
        tx(a - 26, top + 5, '100%', 'form-note', 'end') +
        tx(a - 26, bottom + 4, '0%', 'form-note', 'end') +
        area(a, top, width, bottom-top, 'form-rest') +
        beat(i, area(a,b,width,bottom-b,'form-accent','data-jee-compare-mark') +
          arrive(line(a-5,b,a+width+5,b,'jee-proof-terminal') +
            reading(a + width/2, b-10, percent(value)))) +
        tx(a + width/2, 333, n(f.data[index][i+1]) + ' / ' + n(f.totals[i]) + ' ' + unit[i], 'form-note','middle');
    }).join('');
    const gap = Math.abs(pair[0] - pair[1]);
    const hinge = gap
      ? path('M' + (left+width) + ' ' + y[0] + 'H264Q284 ' + y[0] + ' 284 ' + (y[0]+Math.sign(y[1]-y[0])*Math.min(12,Math.abs(y[0]-y[1])/2)) +
          'V' + (y[1]-Math.sign(y[1]-y[0])*Math.min(12,Math.abs(y[0]-y[1])/2)) + 'Q284 ' + y[1] + ' 304 ' + y[1] + 'H' + right,'form-link',true)
      : path('M' + (left+width) + ' ' + y[0] + 'H' + right,'form-link',true);
    const middle = (y[0]+y[1])/2 - (Math.abs(y[0]-y[1]) < 62 ? 49 : 3);
    const gapLabel = arrive(reading(315,middle,n(gap),'start') +
      tx(315,middle+20,'个百分点','form-note'));
    const reference = f.referenceTotals;
    const prior = reference ? '<div class="form-prior">' + f.labels.map((label,i) =>
      '<span>' + h(label + ' · ' + reference.label) + ' ' + n(reference.values[i]) +
      ' ' + h(unit[i]) + '</span>').join('') + '</div>' : '';
    return proof(key+svg(f,620,350, marks + beat(2,hinge+gapLabel))+prior);
  }

  function rankConcentration(f) {
    const {data, total} = f;
    assert.ok(Array.isArray(data) && data.length >= 2 && data.length <= 6 &&
      new Set(data.map(([label]) => label)).size === data.length &&
      data.every(([label,value],i) => label && Number.isFinite(value) && value > 0 && (!i || value <= data[i-1][1])),
    'Provide two to six distinct, positive rows in descending order');
    const subtotal = data.reduce((sum,[,value]) => sum+value,0);
    assert.ok(subtotal < total, 'The ranked subset must be smaller than the full population');
    const shares = closedComposition([...data.map(([,value]) => value),total-subtotal], total);
    const share = subtotal/total*100;
    const frame = 620, x = 32, w = 556, y = 75, height = 19;
    const axisEnd = x+w*share/100;
    const unit = f.unit?.trim();
    assert.ok(unit,'Give the unit of the ranked observations');
    assert.ok(['scope-ribbon','cumulative-edge'].includes(f.form || 'scope-ribbon'),'Choose a concentration form');
    const caption = '<div class="form-key"><span class="form-focus">前 ' + data.length +
      ' 名</span><span class="form-context">其他</span><span>全量 ' + n(total) + ' ' + h(unit) + '</span></div>';
    const top = area(x,y,w,height,'form-rest') +
      beat(0,area(x,y,axisEnd-x,height,'form-accent','data-jee-band') +
        arrive(reading(Math.max(axisEnd,88),60,percent(share),'end'))) +
      tx(x+2,y+height+20,'0%','form-note','end') + tx(x+w,y+height+20,'100%','form-note','end');

    if (f.form === 'cumulative-edge' || !hasRoomForBranch(f)) {
      const rowGap = 38, at = i => 157+i*rowGap;
      const left = 172, plot = 230;
      let cumulative = 0;
      const points = [];
      const rows = data.map(([name,value],i) => {
        const begin = left+plot*cumulative/share;
        cumulative += shares[i];
        const end = left+plot*cumulative/share;
        points.push((i?'V':'M'+begin+' ') + at(i) + 'H' + end);
        return tx(x,at(i)+5,name,'form-label') +
          arrive(dot(end,at(i),3.4,'form-accent')+tx(end+10,at(i)+5,percent(cumulative),'form-note')) +
          tx(x+w,at(i)+5,n(value),'form-note','end');
      });
      return proof(caption+svg(f,frame,at(data.length-1)+31,top +
        tx(left,135,'累计占全量 · 展开前 '+data.length+' 名','form-note') + tx(x+w,135,'单点位 · '+unit,'form-note','end') +
        beat(1,path(points.join(''),'form-link',true)+rows.join(''))));
    }

    let right = axisEnd;
    const rowGap = 34, row = i => 182 + i*rowGap;
    const partition = data.map(([name,value],i) => {
      const width = w*shares[i]/100;
      const start = right-width;
      const middle = right-width/2;
      const end = row(i);
      const ink = Math.floor(35+55*(1-i/(data.length-1)))+'%';
      const mark = '<g style="--form-weight:' + ink + '">' +
        arrive(area(start,y,width,height,'form-slice')) +
        path('M'+middle+' '+(y+height)+'V'+(end-13)+'q0 9 9 9H'+(x+156),'form-link',true) +
        arrive(dot(x+156,end-4,3,'form-slice') +
          tx(x+170,end,name,'form-label') + tx(x+w,end,n(value)+' '+unit,'form-label','end')) + '</g>';
      right = start;
      return beat(1+i*.32,mark);
    }).join('');
    const opening = top + tx(x+170,153,'前 '+data.length+' 名各自的访问量','form-note');
    return proof(caption+svg(f,frame,row(data.length-1)+26,opening+partition));
  }
  return {shareHinge, rankConcentration};
};

module.exports.forms = forms;
