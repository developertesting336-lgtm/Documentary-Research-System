function formatSrtTime(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe - Math.floor(safe)) * 1000);
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/**
 * Generates an SRT subtitle file from processed scene timeline entries.
 * Supports both English and Devanagari (Hindi) UTF-8 text.
 */
function buildSrtFromScenes(scenes = []) {
  const lines = [];
  let cueIndex = 1;
  let timelineCursorSec = 0;

  for (const scene of scenes) {
    const durationSec = Math.max(1, Number(scene.audioDuration) || Number(scene.durationSeconds) || 5);
    const words = String(scene.narration || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

    if (words.length > 0) {
      const wordsPerCue = 9;
      const chunks = [];
      for (let i = 0; i < words.length; i += wordsPerCue) {
        chunks.push(words.slice(i, i + wordsPerCue).join(" "));
      }

      const cueDur = durationSec / chunks.length;
      chunks.forEach((chunk, idx) => {
        const start = timelineCursorSec + idx * cueDur;
        const end = start + cueDur - 0.05;
        lines.push(String(cueIndex));
        lines.push(`${formatSrtTime(start)} --> ${formatSrtTime(end)}`);
        lines.push(chunk);
        lines.push("");
        cueIndex += 1;
      });
    }

    timelineCursorSec += durationSec;
  }

  return lines.join("\n");
}

module.exports = {
  buildSrtFromScenes,
  formatSrtTime,
};
