const test = require("node:test");
const assert = require("node:assert/strict");
const {createIsolatedSceneContext} = require("../src/animations/identity/SceneContextManager");
const {directShots} = require("../src/engine/shotDirector");
const {planCinema} = require("../services/cinematicPlan");
const {buildQualityReport} = require("../services/qualityReport");

const plan = {source:"gemini",subject:"Flight",lighting:"warm",shots:[
  {cue:"A rocket",start_seconds:0,end_seconds:3,camera:"crane",action:"launch"},
  {cue:"The satellite",start_seconds:3,end_seconds:10,camera:"orbit",action:"rotate"},
]};
function example() {
  return createIsolatedSceneContext({
    script:{scenes:[{scene_number:4,narration:"A rocket. The satellite.",duration_seconds:10}]},
    video_plan:{scenes:[{id:4,visual_plan:plan}]},
  }).script;
}

test("live n8n aliases survive mixed envelopes and TTS retiming",async()=>{
  const script=example(), s=script.scenes[0];
  s.duration_seconds=5;
  assert.equal(directShots(s)[1].startSec,1.5);
  s.word_timings=["A","rocket","The","satellite"].map((text,i)=>({text,offset_ms:i*1100}));
  const visuals={objectIds:["model:books"]};
  await planCinema(script,[],"seed",visuals);
  assert.equal(s.direction.lighting,"warm");
  assert.deepEqual(s.topicShots.map(x=>[x.startSec,x.endSec,x.model,x.action,x.camera]),
    [[0,2.2,"rocket","launch","crane"],[2.2,5,"satellite","rotate","orbit"]]);
  assert.ok(!visuals.objectIds.includes("model:books"));
});
test("Hindi fallback is paced and does not count as Gemini coverage",()=>{
  const s={duration_seconds:8,narration:"जन्मदिन का केक। मोबाइल की स्क्रीन।",
    visual_plan:{source:"typography_fallback",shots:[{}]}};
  s.topicShots=directShots(s);
  assert.deepEqual(s.topicShots.map(x=>x.illustration),["cake","phone"]);
  const {report}=buildQualityReport({script:{scenes:[s]}});
  assert.equal(report.ai_visual_plan_coverage,0);
  assert.equal(report.total_shots,2);
});
test("blocked, repeated and unsupported subjects avoid unrelated props",()=>{
  const s={duration_seconds:12,narration:"A comic. A comic. A mystery."};
  assert.deepEqual(directShots(s).map(x=>x.illustration),["pages",null,null]);
  assert.ok(directShots(s,new Set(["art:pages"])).every(x=>!x.model&&!x.illustration));
  assert.equal(directShots(example().scenes[0],new Set(["model:rocket"]))[0].model,null);
});
test("bad shot times yield a continuous timeline",()=>{
  const s=example().scenes[0];
  s.visual_plan.shots[1].start=-1;
  assert.deepEqual(directShots(s).map(x=>[x.startSec,x.endSec]),[[0,5],[5,10]]);
});
