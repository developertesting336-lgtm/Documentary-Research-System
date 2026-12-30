// Display only adjacent number/unit pairs quoted from this scene. Never borrow
// a label from another sentence, or extract "20" from the format name T20.
const quantity = /(?<![\p{L}\p{M}\p{N}.,+\-])(?:[$€£₹]?\p{N}+(?:[.,]\p{N}+)*|eleven|twenty|six|ग्यारह|बीस|छह)\s*(?:players?|overs?|wickets?|runs?|balls?|deliveries|yards?|metres?|meters?|minutes?|hours?|years?|days?|million|billion|thousand|percent|km|kg|ms|users?|people|teams?|खिलाड़ी|खिलाड़ियों|ओवर|रन|गेंदें|गेंद|विकेट|मीटर|गज|घंटे|साल|लाख|करोड़|प्रतिशत|%)(?![\p{L}\p{M}\p{N}])/giu;

function shotCopy(scene, beats) {
  const text = String(scene.narration || "").trim();
  const words = text.split(/\s+/);
  const timings = (scene.word_timings || []).filter(w => w.text && Number.isFinite(+w.offset_ms));
  const end = beats.at(-1).endSec;
  const copy = beats.map(() => ({}));
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const indexAt = offset => {
    if (!timings.length && sentences.length === beats.length) {
      const index = Math.min(beats.length-1, (text.slice(0,offset).match(/[.!?।](?=\s|$)/gu) || []).length);
      return { index, time: beats[index].startSec };
    }
    const count = text.slice(0,offset).trim().split(/\s+/).filter(Boolean).length;
    const time = timings.length ? timings[Math.min(timings.length-1,
      Math.floor(count * timings.length / words.length))].offset_ms / 1000 : end * count / words.length;
    const index = Math.max(0, beats.findLastIndex(b => b.startSec <= time));
    return { index, time };
  };
  for (const match of text.matchAll(quantity)) {
    const { index, time } = indexAt(match.index);
    if (copy[index].quantity) continue;
    copy[index].quantity = match[0];
    copy[index].cue = timings.length ? time : beats[index].startSec;
  }
  const normalize = s => String(s || "").trim().toLowerCase().replace(/[.!?।]+$/u,"");
  const seen = new Set([normalize(scene.section_title)]);
  const add = (index,line) => {
    const key = normalize(line);
    if (!key || seen.has(key) || copy[index].caption) return;
    copy[index].caption = line.trim();
    seen.add(key);
  };
  // A bare numeric overlay loses its meaning without the spoken unit.
  if (!/^[\s.,\p{N}]+$/u.test(scene.on_screen_text || "")) add(0,scene.on_screen_text);
  for (const sentence of text.matchAll(/(?:^|(?<=[.!?।])\s+)(.+?)(?=[.!?।](?:\s|$)|$)/gu)) {
    const line = sentence[1].trim();
    const { index } = indexAt(sentence.index);
    if (line.split(/\s+/).length <= 14 && !/^[\s.,\p{N}]+$/u.test(line)) add(index,line);
  }
  return copy;
}
module.exports = { shotCopy };
