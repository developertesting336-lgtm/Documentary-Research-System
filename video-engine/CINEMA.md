# Cinematic export

Run commands in the video-engine folder. Use Node 22 or 24, npm and FFmpeg. The Remotion packages, including @remotion/three, are pinned together at 4.0.290. Three 0.187 satisfies the peer range of postprocessing 6.39.6.

```powershell
npm ci
node --test test/*.test.js
npm run render -- --mode ultra --input examples/orbital-flight.json --output output/orbit.mp4 --540p
```

The example has no voice track. For your own script replace the input path and add --voiceover for local speech. The existing API and exporter accept the same input shape. The CLI reads --mode first, then RENDER_MODE, then the script's render_mode, then advanced. To change the mode used by a backend that starts the renderer, set RENDER_MODE in the shell that launches that backend.

| Mode | Work performed |
| --- | --- |
| standard | Procedural backgrounds, typography, narration timing and validated charts |
| advanced | Adds topic models or assemblies when relevant, depth, camera movement, morphing, paths and illustration accents |
| ultra | Adds Rapier settling, Quarks dust, optional VRM presenters, conditional glow trails and postprocessing on capable graphics |

## Controls

- Use --540p, --720p or --1080p with --fps 30 or --fps 60. Use VIDEO_CONCURRENCY=1 for memory-limited machines. A concurrency increase multiplies simultaneous WebGL contexts.
- GPU_QUALITY_TIER defaults to auto. Low uses smaller WebGL targets and reduces effects. High requests full shadows and postprocessing, including conditional depth of field. Software uses SVG projection of built-in models with no WebGL. Without WebGL, unsupported subjects use the 2D composition. REMOTION_GL overrides the Chromium graphics backend.
- For a presenter, put your self-contained, licensed model in public/models, set FRAMEWRITE_VRM to its filename (letters, numbers, underscores and hyphens plus .vrm), and pass --presenter --mode ultra. The renderer drives head and arm movement and blinking. Model quality depends on the asset. No character is bundled.
- Set GOOGLE_VIDEO_API_KEY in the existing server environment to request scene direction. Optional GOOGLE_ELEMENTS_MODEL selects the first model. The renderer uses local decisions if Gemini is unavailable. AI-created assemblies accept at most twelve bounded components. Models never supply arbitrary code or remote asset URLs.
- The exporter uses the existing local history or configured Neon history. Camera choices and scene accents are checked against recent runs. Previously generated media and statistics are cleared. Use a separate VISUAL_HISTORY_FILE for isolated tests. The adjacent quality report includes the chosen directions and requested graphics tier.
- Word timing drives phrase changes only if the transcript matches. Missing offsets use reading time. Chart rows require a matching label and value together in the narration. Separate claims with punctuation. Keep the original narration even when a chart is unavailable.

Use a fresh output filename for each preview you want to keep. A verified export replaces an existing output of the same name.
