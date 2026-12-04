'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {styles,assemble}=require('./build_evidence_deck.cjs');
const input=process.argv[2];
const output=process.argv[3];
if(!input||!output)throw Error('usage: node build_evidence_gallery.cjs plan.json target-folder');
const plan=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,''));
fs.mkdirSync(output,{recursive:true});
for(const style of Object.keys(styles))fs.writeFileSync(path.join(output,style+'.html'),assemble({...plan,style}));
const cards=Object.entries(styles).map(([id,style])=>
  `<section><a href="${id}.html"><h2>${style.name}</h2></a><p>${style.use}</p><iframe src="${id}.html" title="${style.name}演示"></iframe><a href="${id}.html">打开完整演示 ↗</a></section>`).join('');
const css='*{box-sizing:border-box}body{background:#eee9df;color:#282526;margin:0;font:16px/1.55 "Microsoft YaHei",sans-serif}main{width:min(1460px,calc(100% - 72px));margin:58px auto}h1{font:600 clamp(38px,6vw,88px)/1.12 "Noto Serif SC",SimSun,serif;letter-spacing:-.06em;margin:12px 0}h2,p{margin:8px 0}h2{font-size:31px}a{color:inherit;text-underline-offset:.24em}.grid{margin-top:39px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px}section{border-top:1px solid #a99d94;padding-top:11px}iframe{margin:15px 0 10px;width:100%;border:0;aspect-ratio:16/9}@media(max-width:850px){main{width:calc(100% - 30px)}.grid{grid-template-columns:1fr}}';
fs.writeFileSync(path.join(output,'index.html'),`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>见数演示图鉴</title><style>${css}</style></head><body><main><p>Jee Charts</p><h1>见数演示图鉴</h1><p>同一份证据、三套视觉系统。方向键翻页，R 重看本页动效。</p><div class="grid">${cards}</div></main></body></html>\n`);
