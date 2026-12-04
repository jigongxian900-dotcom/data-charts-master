const test = require("node:test");
const assert = require("node:assert/strict");
const {create} = require("../assets/evidence-timeline.js");

function manualClock() {
  const frames = [];
  const player = create({
    request: callback => frames.push(callback),
    cancel: () => {}
  });
  return {player, tick: time => frames.shift()(time), count: () => frames.length};
}

test("holds arrived evidence before starting the next segment", () => {
  const {player,tick} = manualClock();
  const output = [];
  player.start([{move:0,hold:300},{move:200,hold:500},{move:300,hold:400}],
    frame => output.push(frame), () => output.push("end"));
  for (const time of [-100,200,300,400,850,1200,1600]) tick(time);
  assert.deepEqual(output, [
    {index:0,progress:1,arrived:true},
    {index:1,progress:0,arrived:false},
    {index:1,progress:.5,arrived:false},
    {index:1,progress:1,arrived:true},
    {index:1,progress:1,arrived:true},
    {index:2,progress:1,arrived:true},
    "end"
  ]);
  assert.equal(player.isRunning(), false);
});

test("a late first callback cannot paint after a switch", () => {
  const {player,tick,count} = manualClock();
  player.start([{move:300,hold:500}],() => assert.fail("stale frame painted"));
  player.stop();
  let painted;
  player.start([{move:300,hold:500}],frame => painted = frame);
  tick(-50);
  assert.equal(painted,undefined);
  assert.equal(count(),1);
  tick(100);
  tick(80);
  assert.deepEqual(painted,{index:0,progress:0,arrived:false});
});

test("switching during a paint invalidates subsequent callbacks", () => {
  const {player,tick,count} = manualClock();
  player.start([{move:0,hold:200}],() => player.stop());
  tick(50);
  assert.equal(player.isRunning(),false);
  assert.equal(count(),0);
  assert.throws(() => player.start([{move:0,hold:0}],()=>{}),RangeError);
});
