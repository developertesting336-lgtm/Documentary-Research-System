const test = require("node:test");
const assert = require("node:assert/strict");
const {phrases,rowsFor} = require("../src/animations/kinetic");

test("keep ranges and units together across caption and emphasis boundaries",()=>{
  const ctx={measureText:word=>({width:word.length*60})};
  for(const value of ["15 to 20 days","१५ से २० दिन","1,200 kg"]) {
    const text="This delivery will take about "+value+" including the last part of the route.";
    const beats=phrases(text,12);
    const beat=beats.find(b=>b.text.includes(value));
    assert.ok(beat);
    assert.equal(rowsFor(ctx,beat.text,false).lines.find(l=>l.big).text,value);
    assert.equal(beats.map(b=>b.text).join(" "),text);
    assert.equal(beats.at(-1).to,12);
    beats.forEach((b,i)=>assert.equal(b.from,beats[i-1]?.to??0));
  }
});
test("very short scenes retain the entire line",()=>{
  const text="पृथ्वी से चाँद तक का सफर कैसे तय हुआ?";
  assert.deepEqual(phrases(text,1),[{text,from:0,to:1}]);
});
