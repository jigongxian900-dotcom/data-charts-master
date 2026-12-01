'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const asset = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');
const h = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const sourceJSON = data => JSON.stringify(data).replace(/</g,'\\u003c');

function stage(spec,pages,{body,style,runtime}) {
  const controls='<div class="dockbar"><nav class="dock"><button id="prev" data-action="prev">上一页</button><span id="count"></span><button id="next" data-action="next">下一页</button><button data-action="overview">总览</button><button data-action="full">全屏</button><button data-action="sources">来源</button></nav></div><button class="peek" data-action="overview" aria-label="查看页面总览">总览</button><span class="visually-hidden" id="announcement" aria-live="polite"></span>';
  const dialog=(id,title,content)=>'<dialog class="tray" id="'+id+'"><header><h2>'+title+'</h2><form method="dialog"><button>关闭</button></form></header>'+content+'</dialog>';
  const links=(spec.sources||[]).map(s=>{const u=new URL(s.url);assert.ok(['https:','http:'].includes(u.protocol));return '<a href="'+h(u.href)+'" target="_blank" rel="noopener">'+h(s.label)+'</a>';}).join('');
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+h(spec.title)+' · 见数</title><style>'+asset('presentation-stage.css')+'\n'+asset(style)+'</style></head><body class="'+h(body)+'"><main class="viewport"><div class="frame"><div class="stage" tabindex="-1">'+pages+'</div></div></main>'+controls+dialog('overview','全套演示','<div class="gallery"></div>')+dialog('sources','数据出处','<p>'+h(spec.provenance)+'</p>'+links)+'<script id="source-data" type="application/json">'+sourceJSON(spec)+'</script><script>'+asset('presentation-stage.js')+'\n'+asset(runtime)+'</script></body></html>';
}
module.exports={stage,h};
