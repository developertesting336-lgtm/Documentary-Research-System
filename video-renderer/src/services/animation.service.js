const TEMPLATE_RULES = [
  { template: "globe", pattern: /world|global|earth|planet|international|country|countries|map|space|moon|nasa/i },
  { template: "network", pattern: /network|cloud|server|api|internet|connect|system|software|data center|ai|digital/i },
  { template: "chart", pattern: /growth|revenue|percent|metric|market|stat|data|analytics|report|business/i },
  { template: "timeline", pattern: /history|year|timeline|decade|journey|evolution|first|milestone|19\d\d|20\d\d/i },
  { template: "particles", pattern: /science|physics|future|quantum|innovation|energy|research|discovery/i },
];

const FALLBACK_ROTATION = ["globe", "network", "particles", "chart", "timeline", "geometric"];

/**
 * Picks a deterministic React Three Fiber / Three.js animation template
 * based on scene keywords.
 */
function selectAnimationTemplate(scene = {}, sceneIndex = 0) {
  const combined = `${scene.section_title || ""} ${scene.visual || ""} ${scene.query || ""} ${scene.narration || ""}`;

  for (const rule of TEMPLATE_RULES) {
    if (rule.pattern.test(combined)) {
      return rule.template;
    }
  }

  return FALLBACK_ROTATION[sceneIndex % FALLBACK_ROTATION.length];
}

module.exports = {
  selectAnimationTemplate,
};
