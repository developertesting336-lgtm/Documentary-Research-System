// Compare complete tokens, including the sign, currency, magnitude and unit.
// Never join digits from separate words or use generated labels as evidence.
function tokens(text) {
  const normalized = String(text ?? "").normalize("NFKC").toLowerCase()
    .replace(/[०-९]/g, c => String(c.charCodeAt(0) - 2406))
    .replace(/−/g, "-").replace(/\bpercent\b/g, "%");
  const pattern = /(?<![\p{L}\p{N}])(?:[$€£₹]\s*)?[+-]?(?:\d{3}0s\b|\d+(?:[.,]\d+)*)(?:\s*(?:[%+]|(?:million|billion|thousand|crore|lakh|years?|days?|hrs?|km|ms|kg|x|k|m|b)\b|प्रतिशत|करोड़|लाख))?/gu;
  return (normalized.match(pattern) || []).map(s => s.replace(/\s/g, "").replace(/,(?=\d{3}(?!\d))/g, ""));
}

function supported(value, scene) {
  const numbers = tokens(value);
  const source = tokens(scene?.narration);
  return numbers.length > 0 && numbers.every(n => source.includes(n));
}

function validateSceneStatistics(script = {}) {
  const rejected = [];
  for (const [i, s] of (script.scenes || []).entries()) {
    const scene = s.scene_number || i + 1;
    function check(value, single = false) {
      if ((!single || tokens(value).length === 1) && supported(value, s)) return true;
      rejected.push({ scene, stat: value, reason: "Missing exact number or unit in narration" });
      return false;
    }
    if (tokens(s.on_screen_text).length && !check(s.on_screen_text)) s.on_screen_text = "";
    const ai = s.ai_elements;
    if (!ai) continue;
    if (ai.primary_stat != null && !check(ai.primary_stat, true)) {
      ai.primary_stat = null;
      ai.stat_label = "";
      ai.is_year = false;
    }
    if (ai.primary_stat != null) {
      ai.stat_bound_job = script.job_id;
      ai.stat_bound_scene = scene;
    }
    const safeLabel = text => !tokens(text).length || check(text);
    if (!safeLabel(ai.stat_label)) ai.stat_label = "";
    if (Array.isArray(ai.keywords)) ai.keywords = ai.keywords.filter(safeLabel);
    if (Array.isArray(ai.chart_data)) {
      // A value elsewhere in the scene does not establish a label/value pair.
      const clauses = String(s.narration || "").toLowerCase().split(/[;।!?\n]|[,.](?!\d)/u);
      ai.chart_data = ai.chart_data.filter(d => {
        const label = String(d?.label || "").trim().toLowerCase();
        if (!label || !Number.isFinite(d?.value) || !safeLabel(label)) return false;
        const match = clauses.some(clause => {
          const values = tokens(clause);
          return clause.includes(label) && values.length === 1 && values[0] === String(d.value);
        });
        if (!match) rejected.push({ scene, stat: d.value, reason: "Unverified chart label/value pair" });
        return match;
      });
    }
  }
  return { valid: !rejected.length, rejected };
}
module.exports = { validateSceneStatistics, supported };
