function sanitizeFilename(name) {
  return (name || "documentary-script")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Formats a documentary script object into readable plain text.
 */
export function formatScriptAsText(script) {
  if (!script) return "";

  const lines = [
    `DOCUMENTARY SCRIPT: ${script.title}`,
    `Source: ${script.sourceUrl}`,
    `Estimated Duration: ${script.estimatedDuration}`,
    `Word Count: ${script.wordCount}`,
    `Generated: ${new Date(script.generatedAt).toLocaleString()}`,
    "",
    "SUMMARY",
    "-------",
    script.summary || "No summary available.",
    "",
    "SCENES",
    "------",
  ];

  for (const scene of script.scenes || []) {
    lines.push(
      "",
      `SCENE ${scene.sceneNumber}: ${scene.title} (${scene.duration})`,
      `Narration: ${scene.narration}`,
      `Visual Direction: ${scene.visualDirection}`,
      ...(scene.audioCue ? [`Audio Cue: ${scene.audioCue}`] : [])
    );
  }

  return lines.join("\n");
}

/**
 * Copies the formatted script text to the clipboard.
 */
export async function copyScriptToClipboard(script) {
  const text = formatScriptAsText(script);
  await navigator.clipboard.writeText(text);
  return text;
}

/**
 * Downloads the documentary script as a .txt file.
 */
export function downloadScriptAsTxt(script) {
  const text = formatScriptAsText(script);
  const filename = `${sanitizeFilename(script?.title)}.txt`;
  triggerDownload(text, filename, "text/plain;charset=utf-8");
}

/**
 * Downloads the documentary script as a structured .json file.
 */
export function downloadScriptAsJson(script) {
  const json = JSON.stringify(script, null, 2);
  const filename = `${sanitizeFilename(script?.title)}.json`;
  triggerDownload(json, filename, "application/json;charset=utf-8");
}
