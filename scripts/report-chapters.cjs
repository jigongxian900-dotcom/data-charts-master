'use strict';

const assert=require('node:assert/strict');
const {h}=require('./editorial-charts.cjs');
const named=value=>typeof value==='string'&&value.trim();
const validId=value=>typeof value==='string'&&/^[a-z][a-z0-9-]*$/.test(value);

function renderChapters(chapters,sources,evidence,renderTable) {
  assert.ok(Array.isArray(chapters)&&chapters.length>=2,'A continuous report needs distinct chapters');
  assert.ok(Array.isArray(sources)&&sources.length,'Give the report its sources');
  const references=new Map();
  for(const source of sources){
    assert.ok(validId(source.id)&&!references.has(source.id)&&named(source.label)&&/^https?:\/\//.test(source.url),
      'Each source needs a unique id, title and public URL');
    references.set(source.id,source);
  }
  const cite=(id,locator)=>{
    if(!id)return '';
    assert.ok(references.has(id),'Unknown source '+id);
    return '<a href="#doc-source-'+h(id)+'">'+h(locator||references.get(id).label)+'</a>';
  };
  const sourceLine=block=>block.source?'<p class="doc-source">'+cite(block.source,block.locator)+'</p>':'';
  const prose=block=>{
      assert.ok(Array.isArray(block.paragraphs)&&block.paragraphs.length&&block.paragraphs.every(named),
        'Write the chapter explanation as paragraphs');
      return '<div class="doc-prose">'+(block.heading?'<h3>'+h(block.heading)+'</h3>':'')+
        block.paragraphs.map(value=>'<p>'+h(value)+'</p>').join('')+sourceLine(block)+'</div>';
  };
  const blockHtml=block=>{
    if(block.type==='text')return prose(block);
    if(block.type==='table'){
      assert.ok(named(block.heading)&&block.headers?.length>=2&&block.rows?.length&&
        block.rows.every(row=>row.length===block.headers.length),'Give the table complete headings and records');
      return '<div class="doc-table"><h3>'+h(block.heading)+'</h3>'+renderTable(block)+
        (block.note?'<p class="doc-source">'+h(block.note)+'</p>':'')+sourceLine(block)+'</div>';
    }
    assert.ok(block.type==='evidence'&&Array.isArray(block.refs)&&block.refs.length>=1&&block.refs.length<=3&&block.refs.every(named),
      'Reference up to three compatible figure blocks at a time');
    const count=block.refs.length;
    assert.ok(!block.reading||count===1,'Use a reading note alongside one lead figure');
    const layout=count===3?' in-triplet':count===2?' in-pair':block.reading?' with-reading':'';
    return '<div class="doc-evidence'+layout+'">'+
      block.refs.map(id=>'<div>'+evidence(id,cite,count)+'</div>').join('')+
      (block.reading?'<aside class="doc-reading">'+prose(block.reading)+'</aside>':'')+'</div>'+sourceLine(block);
  };
  const seen=new Set();
  const sections=chapters.map((chapter,i)=>{
    assert.ok(validId(chapter.id)&&!seen.has(chapter.id)&&named(chapter.label)&&named(chapter.title)&&chapter.blocks?.length,
      'Each chapter needs a unique id, navigation label, title and content');
    seen.add(chapter.id);
    const id='chapter-'+chapter.id;
    return '<section class="doc-chapter" id="'+h(id)+'" aria-labelledby="'+h(id)+'-title"><header class="doc-chapter-head">'+
      '<span class="doc-index">'+String(i+1).padStart(2,'0')+'</span><h2 id="'+h(id)+'-title">'+h(chapter.title)+'</h2>'+
      '</header>'+chapter.blocks.map(blockHtml).join('')+'</section>';
  }).join('');
  const nav='<nav class="doc-nav" aria-label="报告章节">'+chapters.map(c=>'<a href="#chapter-'+h(c.id)+'">'+h(c.label)+'</a>').join('')+
    '<a href="#doc-sources">来源</a></nav>';
  const credits='<section class="doc-credits" id="doc-sources"><h2>资料与来源</h2><ol>'+
    sources.map(source=>'<li id="doc-source-'+h(source.id)+'"><a href="'+h(source.url)+'">'+h(source.label)+'</a></li>').join('')+
    '</ol></section>';
  return {nav,sections:'<article class="doc-article">'+sections+credits+'</article>'};
}

module.exports={renderChapters};
