function captionPlan(scene, onScreenText, seconds, data) {
  const normalize = value => String(value || "").replace(/\s+/g, " ").trim();
  const seen = new Set([normalize(scene.section_title).toLowerCase()]);
  const lines = [];
  function add(line) {
    const key = line.toLowerCase();
    if (!line || seen.has(key)) return;
    seen.add(key);
    lines.push(line);
  }
  add(normalize(onScreenText));
  for (const line of normalize(scene.narration).split(/(?<=[.!?।])\s+/)) {
    if (line.length >= 8 && line.split(" ").length <= 14) add(line);
    if (lines.length === 2) break;
  }

  // Keep the authored line first and allow enough reading time before adding
  // a second caption. Never display a second copy in the opposite column.
  const titleEnd = lines.length || data ? Math.min(2.6, seconds * 0.31) : seconds;
  const remaining = seconds - titleEnd;
  const readTime = line => 0.7 + line.split(/\s+/).length / 3.4;
  const two = lines.length > 1 && !data && readTime(lines[0]) + readTime(lines[1]) <= remaining;
  const change = two ? titleEnd + remaining * readTime(lines[0]) /
    (readTime(lines[0]) + readTime(lines[1])) : seconds;
  return { lines: lines.slice(0, two ? 2 : 1), titleEnd, change };
}

module.exports = { captionPlan };
