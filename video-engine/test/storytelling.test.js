const test = require("node:test");
const assert = require("node:assert/strict");
const {topicShots} = require("../src/animations/topicShots");
const {shotCopy} = require("../src/animations/shotCopy");
const {planSceneVisuals} = require("../services/sceneVisuals");
const {planVisualBeats} = require("../src/animations/background/VisualBeatPlanner");

test("cricket actions follow the current sentence in English and Hindi", () => {
  const scene = {duration_seconds: 16, narration:
    "There are 11 players. The bowler delivers the ball. The batter strikes it. The winner lifts the trophy."};
  const shots = topicShots(scene, "Cricket");
  assert.deepEqual(shots.map(s=>s.model), ["formation","delivery","bat","cup"]);
  assert.equal(shots[0].quantity,"11 players");
  assert.ok(shots.slice(1).every(s=>!s.quantity));
  const hindi = topicShots({duration_seconds:8,narration:"हर टीम में ११ खिलाड़ी हैं। एक पारी में २० ओवर हैं।"}, "क्रिकेट");
  assert.deepEqual(hindi.map(s=>s.quantity),["११ खिलाड़ी","२० ओवर"]);
  assert.deepEqual(hindi.map(s=>s.model),["formation","overs"]);
});

test("quoted units stay local to the correct number and time", () => {
  const beats = planVisualBeats(8);
  const copy = shotCopy({narration:"T20 begins with 20 overs.",word_timings:
    ["T20","begins","with","20","overs"].map((text,i)=>({text,offset_ms:i*1500}))},beats);
  assert.equal(copy[0].quantity,undefined);
  assert.equal(copy[1].quantity,"20 overs");
  assert.equal(copy[1].cue,4.5);
  for(const narration of ["T20 overs","There were 11. Players arrived.","20th over","2011"]) {
    assert.ok(shotCopy({narration}, beats).every(s=>!s.quantity));
  }
});

test("consecutive chapters vary their shots and respect prior production exclusions", () => {
  const script = {title:"Cricket",scenes:Array.from({length:4},()=>({
    section_title:"Cricket",duration_seconds:16,narration:"Cricket is a game."}))};
  planSceneVisuals(script,[{fingerprint:{objectIds:["model:wicket","model:pitch"]}}],"motion");
  const ids = script.scenes.flatMap(s=>s.topicShots.map(t=>t.model));
  assert.ok(ids.every((id,i)=>id && !["wicket","pitch",ids[i-1]].includes(id)));
  assert.ok(new Set(ids).size>=4);
});

test("non-sports subjects have distinct close-ups without cricket assets", () => {
  for (const [title, ids] of [["Technology",["chip","circuit"]],["Space",["planet","satellite"]],
    ["Nature",["forest","mountains"]],["Finance",["coins","bank"]]]) {
    const shots=topicShots({duration_seconds:12,narration:"The story continues."},title);
    assert.deepEqual(shots.map(s=>s.model),[...ids,ids[0]]);
  }
});

test("animated models are finite and repeatable when frames render out of order", async () => {
  const {buildModel}=await import("../src/components/topicModels.mjs");
  for(const id of ["stadium","formation","delivery","pitch","running","overs","bat","archive",
    "circuit","mountains","skyline","bank","cell","satellite"]) {
    const group=buildModel(id,"#aaddcc","#0077ee");
    assert.ok(group.children.length,id);
    const meshes=[];
    group.traverse(obj=>{if(obj.isMesh) meshes.push(obj);});
    assert.ok(meshes.length,id);
    const pose=t=>{
      group.userData.pose?.(t);
      group.updateMatrixWorld(true);
      return meshes.flatMap(m=>[...m.matrixWorld.elements,Number(m.visible)]);
    };
    const initial=pose(.1);
    const later=pose(.8);
    assert.ok(later.every(Number.isFinite),id);
    if(group.userData.pose) assert.notDeepEqual(initial,later,id);
    assert.deepEqual(initial,pose(.1),id);
    for(const mesh of meshes) {
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite),id);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
});

test("bare script numbers do not displace the caption with its unit", () => {
  const [first] = shotCopy({on_screen_text:"11",narration:"Each side has 11 players."},planVisualBeats(4));
  assert.equal(first.caption,"Each side has 11 players");
  assert.equal(first.quantity,"11 players");
});
