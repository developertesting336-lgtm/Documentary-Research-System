/**
 * Maps English & Hindi narration keywords to semantic motion intents,
 * emotions, preferred animation families, and topic environments.
 */
const EFFECT_RULES = [
  {
    intent: "growth",
    emotion: "inspiring",
    preferredFamilies: ["linear", "geometric", "environment"],
    preferredRenderers: ["rising-embers", "elastic-bars", "progressive-city", "horizon-rise"],
    keywords: [
      "growth", "grow", "rise", "rising", "surge", "increase", "record", "peak",
      "expand", "scale", "higher", "boom", "progress",
      "वृद्धि", "बढ़ना", "विकास", "उन्नति", "शिखर", "सफल", "आगे",
    ],
  },
  {
    intent: "decline",
    emotion: "somber",
    preferredFamilies: ["physics", "geometric", "linear"],
    preferredRenderers: ["gravity-drop", "particle-dissolve", "depth-backward", "fog-layers"],
    keywords: [
      "decline", "fall", "drop", "loss", "lost", "collapse", "downfall", "crisis",
      "fade", "end", "struggle", "defeat", "weak",
      "गिरावट", "पतन", "नुकसान", "कमी", "संकट", "हार", "अंत",
    ],
  },
  {
    intent: "technology",
    emotion: "precision",
    preferredFamilies: ["linear", "geometric", "shader"],
    preferredRenderers: ["digital-rain", "dynamic-network", "holo-sweep", "beam-construct", "scan-beams-h"],
    keywords: [
      "technology", "tech", "ai", "artificial", "software", "code", "api", "data",
      "server", "digital", "algorithm", "internet", "web", "network", "chip", "robot",
      "तकनीक", "प्रौद्योगिकी", "डेटा", "इंटरनेट", "डिजिटल", "सॉफ्टवेयर", "विज्ञान",
    ],
  },
  {
    intent: "history",
    emotion: "reflective",
    preferredFamilies: ["environment", "physics", "shader"],
    preferredRenderers: ["fog-layers", "ridge-flyover", "progressive-city", "caustic-mesh"],
    keywords: [
      "history", "ancient", "century", "era", "legacy", "empire", "origin", "past",
      "founded", "university", "heritage", "dynasty", "war", "king", "tradition",
      "इतिहास", "प्राचीन", "सदी", "विरासत", "स्थापना", "परंपरा", "अतीत", "युग",
    ],
  },
  {
    intent: "success",
    emotion: "inspiring",
    preferredFamilies: ["linear", "environment", "physics"],
    preferredRenderers: ["rising-embers", "horizon-rise", "burst-rebuild", "prism-rays"],
    keywords: [
      "success", "victory", "win", "won", "champion", "trophy", "title", "award",
      "gold", "triumph", "pride", "glory", "celebrate", "legend", "century", "best",
      "जीत", "सफलता", "विजय", "चैंपियन", "ट्रॉफी", "पुरस्कार", "गौरव", "महान",
    ],
  },
  {
    intent: "destruction",
    emotion: "dramatic",
    preferredFamilies: ["physics", "geometric", "shader"],
    preferredRenderers: ["shape-shatter", "burst-rebuild", "gravity-drop", "tile-rebuild"],
    keywords: [
      "destruction", "destroy", "break", "shatter", "fire", "burn", "ruin", "crash",
      "disaster", "attack", "explode", "earthquake", "storm",
      "विनाश", "नष्ट", "टूट", "तबाही", "आग", "भूकंप", "तूफान",
    ],
  },
  {
    intent: "journey",
    emotion: "epic",
    preferredFamilies: ["environment", "linear"],
    preferredRenderers: ["tunnel-fly", "depth-forward", "ridge-flyover", "cloud-strata"],
    keywords: [
      "journey", "travel", "mission", "orbit", "launch", "path", "road", "voyage",
      "explore", "expedition", "across", "towards", "destination", "flight",
      "यात्रा", "मिशन", "अभियान", "सफर", "प्रक्षेपण", "कक्षा", "खोज",
    ],
  },
  {
    intent: "comparison",
    emotion: "analytical",
    preferredFamilies: ["environment", "linear", "physics"],
    preferredRenderers: ["floating-slabs", "cross-streams", "elastic-bars", "tessellation-wave"],
    keywords: [
      "compare", "comparison", "versus", "vs", "between", "difference", "while",
      "contrast", "both", "however", "whereas", "against",
      "तुलना", "अंतर", "बनाम", "जबकि", "दोनों",
    ],
  },
  {
    intent: "achievement",
    emotion: "epic",
    preferredFamilies: ["environment", "physics", "linear"],
    preferredRenderers: ["horizon-rise", "rising-embers", "prism-rays", "particle-assemble"],
    keywords: [
      "achievement", "milestone", "breakthrough", "historic", "first", "landing",
      "accomplish", "honor", "record", "feat", "remarkable",
      "उपलब्धि", "मील का पत्थर", "ऐतिहासिक", "पहली बार", "कीर्तिमान",
    ],
  },
  {
    intent: "discovery",
    emotion: "luminous",
    preferredFamilies: ["shader", "physics", "geometric"],
    preferredRenderers: ["prism-rays", "ripple-rings", "particle-assemble", "holo-sweep"],
    keywords: [
      "discovery", "discover", "reveal", "uncover", "found", "secret", "research",
      "study", "observe", "insight", "science", "experiment", "evidence",
      "खोज", "आविष्कार", "अनुसंधान", "शोध", "रहस्य", "सबूत",
    ],
  },
  {
    intent: "development",
    emotion: "hopeful",
    preferredFamilies: ["geometric", "environment", "linear"],
    preferredRenderers: ["beam-construct", "progressive-city", "wire-panels", "city-corridor"],
    keywords: [
      "development", "develop", "build", "building", "create", "construct",
      "design", "launch", "modern", "infrastructure", "architecture", "system",
      "निर्माण", "बनाना", "विकास", "ढांचा", "आधुनिक",
    ],
  },
];

function normalizeTopic(rawTopic = "") {
  const t = String(rawTopic || "").toLowerCase();
  if (/\b(cricket|sport|sports|stadium|match|ipl|bat|bowl|athlete|football|kohli)\b|क्रिकेट|खेल/.test(t)) return "sports";
  if (/\b(space|solar|nasa|isro|moon|lunar|apollo|mars|rocket|orbit|planet|planets|galaxy|chandrayaan)\b|अंतरिक्ष|चंद्रयान|चांद|ग्रह/.test(t)) return "space";
  if (/\b(history|ancient|nalanda|empire|heritage|war|dynasty|university|monument|biography)\b|इतिहास|प्राचीन|विरासत|नालंदा/.test(t)) return "history";
  if (/\b(business|finance|market|company|startup|economy|revenue|sales|brand|store|development)\b|व्यापार|व्यवसाय|बाजार/.test(t)) return "business";
  if (/\b(nature|climate|forest|mountain|ocean|earth|green|river|wildlife)\b|प्रकृति|पर्यावरण/.test(t)) return "nature";
  if (/\b(science|dna|bio|health|medical|physics|chemistry|quantum|research)\b|विज्ञान|शोध/.test(t)) return "science";
  if (/\b(tech|technology|ai|software|code|api|web|google|vercel|app|cyber|cloud|digital|data|deployment)\b|तकनीक|प्रौद्योगिकी|सॉफ्टवेयर/.test(t)) return "technology";
  return "general";
}

function mapNarrationToEffects(scene = {}, documentaryTopic = "") {
  const combined = [
    scene.section_title || "",
    scene.on_screen_text || "",
    scene.narration || "",
    scene.visual_suggestion || "",
  ]
    .join(" ")
    .toLowerCase();

  const matched = [];
  for (const rule of EFFECT_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (combined.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    if (score > 0) {
      matched.push({ rule, score });
    }
  }

  matched.sort((a, b) => b.score - a.score);
  const top = matched[0]?.rule || null;

  const detectedTopic = normalizeTopic(
    `${documentaryTopic} ${scene.section_title || ""} ${scene?.ai_elements?.environment_type || ""} ${scene.narration || ""}`
  );

  return {
    topic: detectedTopic,
    intents: matched.slice(0, 3).map((m) => m.rule.intent),
    primaryIntent: top ? top.intent : "general",
    emotion: top ? top.emotion : "cinematic",
    preferredFamilies: top ? top.preferredFamilies : ["linear", "environment", "shader", "physics", "geometric"],
    preferredRenderers: matched
      .slice(0, 2)
      .flatMap((m) => m.rule.preferredRenderers),
  };
}

module.exports = {
  EFFECT_RULES,
  normalizeTopic,
  mapNarrationToEffects,
};
