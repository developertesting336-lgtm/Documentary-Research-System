const {matchSubject} = require("../animations/topicShots");
const {planVisualBeats} = require("../animations/background/VisualBeatPlanner");

// Only match supported geometry or illustration subjects. Never render prompt text.
const art = [
  ["sweets", /\b(lad+d(?:oo|u)s?|mithai)\b|लड्डू|मिठाई/i],
  ["village", /\b(villages?|villagers?|hamlets?|rural settlement|town square)\b|गाँव|गांव|ग्रामीण बस्ती/i],
  ["workshop", /\b(gadgets?|gears?|machinery|workshop|sparking device|inventions?)\b|मशीन|आविष्कार|उपकरण/i],
  ["broadcast", /\b(television studio|tv network|network logo|broadcasting|telecast|tv screen)\b|प्रसारण|टीवी स्क्रीन/i],
  ["languages", /\b(languages?|multilingual|dubbing|native tongues?)\b|भाषा|बोली|डबिंग/i],
  ["shield", /\b(protective stance|protection|protects?|guardians?|shields?|defending)\b|सुरक्षा|रक्षक|रक्षा करता/i],
  ["cake", /\b(cakes?|birthday|candles?)\b|केक|जन्मदिन/i],
  ["snack", /dorayaki|pancakes?|डोरायाकी|पैनकेक/i],
  ["phone", /\b(phones?|smartphones?|wallpapers?|mobile)\b|फ़ोन|मोबाइल/i],
  ["pages", /\b(manga|comics?|sketch|drawing|illustration|artwork)\b|कॉमिक|मंगा|चित्रकला/i],
  ["world", /\b(globe|world map|geographic map|global|worldwide|countries|continents|international)\b|दुनिया|विश्वभर|नक्शा/i],
  ["tunnel", /time travel|time tunnel|22nd century|futuristic|समय यात्रा|भविष्य/i],
  ["film", /\b(films?|movies?|cinema|television|TV shows?)\b|फिल्म|सिनेमा/i],
];
const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu,"");

function directShots(scene, blocked = new Set(), previous = []) {
  const dur = Number(scene.duration_seconds) || 10;
  const plan = scene.visual_plan || {};
  const timings = (scene.word_timings || []).filter(w=>w.text && Number.isFinite(+w.offset_ms));
  const words = String(scene.narration || "").trim().split(/\s+/);
  const input = plan.shots?.length ? plan.shots : scene.shots || [];
  const planned = input.length && plan.source !== "typography_fallback";
  const rows = planned ? input : planVisualBeats(dur,timings);
  // n8n timestamps use the original script length. TTS may shorten the scene.
  const span = rows.at(-1)?.end || scene.planned_duration || dur;
  const clock = timings.map(w=>norm(w.text));
  const starts = [0];
  for(let i=1;i<rows.length;i++){
    const cue = (rows[i].narration_segment || "").split(/\s+/).map(norm).filter(Boolean);
    const target = planned ? rows[i].start / span * dur : rows[i].startSec;
    const offset = cue.length && timings.find((w,j)=>w.offset_ms/1000 > starts.at(-1)+.35 &&
      w.offset_ms/1000 < dur-.35 && cue.every((v,k)=>clock[j+k]===v));
    starts.push(offset ? offset.offset_ms/1000 : target);
  }
  if(starts.some((x,i)=>!Number.isFinite(x)||x>=dur||(i && x<=starts[i-1])))
    rows.forEach((_,i)=>starts[i]=dur*i/rows.length);
  starts.push(dur);
  const recent = previous.slice(-2);
  return rows.map((row,i)=>{
    const startSec=starts[i], endSec=starts[i+1];
    const spoken=timings.filter(w=>w.offset_ms>=startSec*1000 && w.offset_ms<endSec*1000).map(w=>w.text).join(" ") ||
      words.slice(Math.round(words.length*startSec/dur),Math.round(words.length*endSec/dur)).join(" ");
    const candidates = [
      ...(plan.objects || []).filter(obj=>norm(obj) && norm(spoken).includes(norm(obj))),
      ...(row.objects || []), row.narration_segment, spoken, row.visual_description, row.animation,
      // Use the setting only for establishing shots, never as a blanket prop.
      ...(/wide (view|shot)|establishing|background|backdrop|regions?|states/i.test([row.animation,row.camera_movement].join(" "))
        ? [row.environment || plan.environment] : []),
      ...(rows.length===1 ? [...(plan.objects || []),plan.primary_subject,scene.visual_suggestion] : []),
    ].filter(Boolean);
    let model=null, illustration=null;
    for(const text of candidates){
      const id=art.find(([,re])=>re.test(text))?.[0];
      const kind=/\bsatellites?\b|उपग्रह/i.test(text) ? "satellite" : matchSubject(text);
      if(id && !recent.includes(id) && !blocked.has("art:"+id)){ illustration=id; break; }
      if(kind && !recent.includes(kind) && !blocked.has("model:"+kind)){ model=kind; break; }
    }
    recent.push(illustration || model);
    recent.splice(0,Math.max(0,recent.length-2));
    return {startSec,endSec,model,illustration,source:planned?"plan":"narration",
      camera:row.camera_movement || plan.camera,action:row.animation || plan.action,
      effects:row.effects?.length ? row.effects : plan.effects};
  });
}
module.exports={directShots};
