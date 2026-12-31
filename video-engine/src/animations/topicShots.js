const { shotCopy } = require("./shotCopy");
const { planVisualBeats } = require("./background/VisualBeatPlanner");

// Match concrete subjects ONLY when strongly relevant to the spoken phrase.
// Never slap unrelated buildings, books, or generic shapes onto unrelated topics
// (e.g. a robotic cat adventure or food documentary).
const subjects = [
  ["cup", /\b(trophies|trophy|world cup|championship|asia cup)\b|ट्रॉफी|विश्व कप|विश्वकप/i],
  ["wicket", /\b(cricket|wickets?|batsman|batter|innings|dhoni|kohli|ipl|odi|t20)\b|क्रिकेट|धोनी|कोहली|विकेट|बल्लेबाज/i],
  ["rocket", /\b(rocket|launchpad|spacecraft|isro|nasa|spacex|chandrayaan)\b|रॉकेट|इसरो|चंद्रयान|अंतरिक्ष यान/i],
  ["planet", /\b(space|planets?|orbit|saturn|solar system|galaxy|cosmos|lunar|moon)\b|अंतरिक्ष|ग्रह|शनि|ब्रह्मांड|चांद/i],
  ["books", /\b(libraries|library|university|textbooks?|manuscripts?|nalanda library)\b|पुस्तकालय|विश्वविद्यालय|पुस्तक/i],
  ["temple", /\b(nalanda|ancient temple|monuments?|ruins|archaeology)\b|नालंदा|मंदिर|स्मारक|अवशेष/i],
  ["dna", /\b(dna|genetics|genome|chromosome)\b|डीएनए|जीनोम/i],
  ["forest", /\b(forests?|rainforest|jungle|trees?|wildlife|ecosystem)\b|जंगल|वन|पेड़|वन्यजीव/i],
  ["coins", /\b(currency|coins?|stock market|banking|revenue|profits?|investing|finance)\b|मुद्रा|बाज़ार|वित्त|निवेश|लाभ/i],
  ["server", /\b(servers?|cloud computing|data cent(er|re)s?|hosting|vercel)\b|सर्वर|क्लाउड/i],
  ["chip", /\b(microchip|processor|semiconductor|neural network|gpu|cpu|artificial intelligence)\b|प्रोसेसर|चिप|कृत्रिम बुद्धिमत्ता/i],
  ["city", /\b(skyline|skyscraper|urban planning|real estate|metro city)\b|गगनचुंबी|शहर/i],
];

function matchSubject(text) {
  if (/^technology$/i.test(text)) return "chip";
  if (/^nature$/i.test(text)) return "forest";
  return subjects.find(([, pattern]) => pattern.test(text || ""))?.[0];
}

const cricket = /\b(cricket|t20|odi|innings|wickets?|ipl|batsman)\b|क्रिकेट|विकेट|पारी|बल्लेबाज/i;
const actions = [
  ["running", /run between|running between|change ends|दौड़/i],
  ["formation", /\b(players?|fielding|fielders?|eleven)\b|खिलाड़ी|क्षेत्ररक्षण/i],
  ["bat", /\b(bats?|batting|batsmen|batters?|hit|strike)\b|बल्ला|बल्लेबाजी|बल्ले/i],
  ["delivery", /\b(bowls?|bowled|bowling|bowler|deliveries|delivery|bounce)\b|गेंदबाज|गेंद फेंक/i],
  ["pitch", /\b(pitch|yards?|creases?|equipment)\b|पिच|गज|क्रीज/i],
  ["overs", /\b(overs?|formats?|t20|odi|six balls)\b|ओवर|प्रारूप/i],
  ["cup", /\b(win|wins|winner|winning|victory|trophy|champions?)\b|विजेता|जीत|ट्रॉफी/i],
  ["wicket", /\b(wickets?|stumps?|bails?|out)\b|विकेट|स्टंप/i],
  ["running", /\b(runs?|scoring|score|innings)\b|रन|स्कोर|पारी/i],
  ["archive", /\b(origins?|century|history|historical|first played)\b|इतिहास|सदी|शताब्दी/i],
  ["stadium", /\b(stadium|cricket|ground|field)\b|मैदान|क्रिकेट/i],
];

// Only offer alternatives belonging to this subject. Prefer an illustration
// mentioned in the current phrase over a broad topic inferred from the title.
const related = {
  planet: ["satellite"], satellite: ["planet"], rocket: ["satellite"],
  chip: ["circuit"], server: ["circuit"], circuit: ["chip"],
  temple: ["archive"], books: ["archive"], archive: ["books"],
  forest: ["mountains"], mountains: ["forest"], coins: ["bank"], bank: ["coins"],
  dna: ["cell"], cell: ["dna"], city: ["skyline"], skyline: ["city"],
};
const details = [
  ["satellite", /\bsatellites?\b|उपग्रह/i],
  ["circuit", /\b(circuits?|networks?|connections?)\b|सर्किट|नेटवर्क/i],
  ["mountains", /\b(mountains?|peaks?|himalayas?)\b|पहाड़|हिमालय/i],
  ["bank", /\bbanks?\b|बैंक/i],
  ["cell", /\bcells?\b|कोशिका/i],
];

// When the narrator speaks for several beats without a sentence break,
// identify the illustration instead of flashing the chapter name again.
const labels = {
  stadium: ["Cricket ground","क्रिकेट का मैदान"], pitch: ["The pitch","पिच"],
  wicket: ["Stumps and bails","स्टंप और गिल्लियाँ"], delivery: ["Ball trajectory","गेंद की दिशा"],
  formation: ["Field placement","फील्डिंग की सजावट"], running: ["Running between wickets","विकेटों के बीच दौड़"],
  bat: ["Batting","बल्लेबाज़ी"], overs: ["The over","ओवर"], cup: ["The trophy","ट्रॉफ़ी"],
  archive: ["Historical records","ऐतिहासिक अभिलेख"],
};

function topicShots(scene, title, blocked = new Set(), recent = []) {
  const duration = Number(scene.duration_seconds) || 10;
  const timings = (scene.word_timings || []).filter(w => w.text && Number.isFinite(+w.offset_ms));
  const words = String(scene.narration || "").trim().split(/\s+/);
  const context = [scene.section_title, scene.narration, title, scene.visual_suggestion,
    scene.ai_elements?.environment_type];
  const sport = context.some(x => cricket.test(x || ""));
  const rules = sport ? [...actions, ...details] : details;
  const matches = text => rules.filter(([, re]) => re.test(text || "")).map(([id]) => id);
  const fallback = context.flatMap(t => [...matches(t), matchSubject(t)]).filter(Boolean);
  const beats = planVisualBeats(duration, timings);
  const copy = shotCopy(scene, beats);
  const sentences = String(scene.narration || "").trim().split(/(?<=[.!?।])\s+/);
  const history = recent.slice(-4);
  const language = /[\u0900-\u097f]/.test(scene.narration || "") ? 1 : 0;
  const shots = beats.map(({ startSec, endSec }, i) => {
    const timed = timings.filter(w => w.offset_ms >= startSec * 1000 && w.offset_ms < endSec * 1000);
    const phrase = timed.length ? timed.map(w => w.text).join(" ") :
      sentences.length === beats.length ? sentences[i] : words.slice(Math.floor(i * words.length / beats.length),
        Math.floor((i + 1) * words.length / beats.length)).join(" ");
    const specific = [...matches(phrase), matchSubject(phrase)].filter(Boolean);
    const base = specific[0] || fallback[0];
    const pool = sport ? ["stadium","pitch","bat","delivery","running","wicket"] : beats.length > 1 ? related[base] || [] : [];
    const eligible = ids => [...new Set(ids)].filter(id => id && !blocked.has("model:" + id));
    const options = eligible([...specific, ...matches(scene.section_title), base, ...pool]);
    const fresh = id => !history.slice(-3).includes(id);
    const model = eligible(specific).find(fresh) || options.find(fresh) ||
      options.find(id => id !== history.at(-1)) || options[0] || null;
    if (model) history.push(model);
    if (!copy[i].caption && sport && labels[model]) copy[i].caption = labels[model][language];
    return { startSec, endSec, model, ...copy[i] };
  });
  return shots.some(s => s.model) ? shots : [];
}

module.exports = { matchSubject, topicShots };
