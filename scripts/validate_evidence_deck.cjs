/* Structural and byte-reproducibility checks for a generated deck. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {assemble}=require('./build_evidence_deck.cjs');

try{
  const file=process.argv[2];
  if(!file)throw Error('usage: node validate_evidence_deck.cjs output.html');
  const output=fs.readFileSync(file,'utf8');
  const data=output.match(/<script type="application\/json" id="page-plan">([\s\S]*?)<\/script>/);
  assert.ok(data,'missing embedded page plan');
  const spec=JSON.parse(data[1]);
  assert.equal((output.match(/ data-primary="/g)||[]).length,spec.pages.length,'one primary number per page');
  assert.equal((output.match(/<section class="scene scene-/g)||[]).length,spec.pages.length);
  assert.equal((output.match(/<script[^>]+src=/g)||[]).length,0,'an executable external dependency was added');
  assert.equal(output,assemble(spec),'file differs from the validated page plan and current renderer');
  console.log(JSON.stringify({pages:spec.pages.length,primaryReadouts:spec.pages.length,offline:true,reproducible:true}));
}catch(error){console.error(error.message);process.exitCode=1}
