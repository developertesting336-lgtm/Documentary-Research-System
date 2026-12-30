const { planVisualBeats } = require("./background/VisualBeatPlanner");

// Match concrete subjects before broad categories. A scene can change topic
// mid-sentence, so prefer the words actually spoken in the current shot.
const subjects = [
  ["cup", /\b(trophies|trophy|world cup|championship|asia cup)\b|ट्रॉफी|विश्व कप|विश्वकप/i],
  ["wicket", /\b(cricket|wickets?|batsman|batter|innings|dhoni|ipl|odi|t20)\b|क्रिकेट|धोनी|विकेट|बल्लेबाज/i],
  ["rocket", /\b(rocket|launchpad|spacecraft|isro|nasa|spacex)\b|रॉकेट|इसरो|अंतरिक्ष यान/i],
  ["planet", /\b(space|planets?|orbit|saturn|solar system|galaxy|cosmos)\b|अंतरिक्ष|ग्रह|शनि|ब्रह्मांड/i],
  ["books", /\b(books?|libraries|library|university|education|school|learning)\b|शिक्षा|किताब|पुस्तक|विश्वविद्यालय/i],
  ["temple", /\b(history|historic|ancient|ruins|nalanda|temples?|archaeology|empire)\b|इतिहास|नालंदा|प्राचीन|मंदिर/i],
  ["dna", /\b(dna|genetics|genome|biology|medicine|medical|health|healthcare)\b|डीएनए|चिकित्सा|स्वास्थ्य|जीव विज्ञान/i],
  ["forest", /\b(nature|forests?|trees?|wildlife|ecology|environment|climate)\b|प्रकृति|पेड़|जंगल|पर्यावरण|जलवायु/i],
  ["coins", /\b(business|finance|markets?|investment|economy|banking|revenue|profits?|money|sales)\b|व्यापार|बाज़ार|वित्त|अर्थव्यवस्था|निवेश/i],
  ["server", /\b(servers?|cloud computing|hosting|data cent(er|re)s?|vercel|infrastructure)\b|सर्वर|क्लाउड/i],
  ["chip", /\b(technology|computers?|software|ai|tech|internet|chips?|processors?|digital|robots?|artificial intelligence)\b|कंप्यूटर|तकनीक|प्रौद्योगिकी|कृत्रिम बुद्धिमत्ता/i],
  ["city", /\b(city|cities|buildings?|skyline|architecture|urban|real estate)\b|शहर|इमारत|वास्तुकला/i],
];

function matchSubject(text) {
  return subjects.find(([, pattern]) => pattern.test(text || ""))?.[0];
}

function topicShots(scene, title, blocked = new Set()) {
  const duration = Number(scene.duration_seconds) || 10;
  const timings = (scene.word_timings || []).filter(w => w.text && Number.isFinite(+w.offset_ms));
  const words = String(scene.narration || "").split(/\s+/);
  const fallback = [scene.section_title, scene.narration, title, scene.visual_suggestion,
    scene.ai_elements?.environment_type].map(matchSubject).find(Boolean);
  const beats = planVisualBeats(duration, timings);
  const shots = beats.map(({ startSec, endSec }, i) => {
    const phrase = timings.length
      ? timings.filter(w => w.offset_ms >= startSec * 1000 && w.offset_ms < endSec * 1000)
          .map(w => w.text).join(" ")
      : words.slice(Math.floor(i * words.length / beats.length),
          Math.floor((i + 1) * words.length / beats.length)).join(" ");
    const model = matchSubject(phrase) || fallback;
    return { startSec, endSec, model: blocked.has("model:" + model) ? null : model };
  });
  return shots.some(s => s.model) ? shots : [];
}

module.exports = { matchSubject, topicShots };
