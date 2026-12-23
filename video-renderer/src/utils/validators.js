const { z } = require("zod");

const safeIdRegex = /^[a-zA-Z0-9_-]{3,80}$/;

const sceneSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().min(1)]).transform((v) => Number(v) || 1),
  section_title: z.string().max(180).optional(),
  narration: z.string().min(1, "Scene narration is required").max(4000),
  visual: z.string().max(600).optional().default(""),
  query: z.string().max(240).optional().default(""),
  voice: z
    .enum([
      "hi-IN-SwaraNeural",
      "hi-IN-MadhurNeural",
      "en-IN-NeerjaNeural",
      "en-IN-PrabhatNeural",
    ])
    .optional()
    .default("en-IN-NeerjaNeural"),
  speed: z.string().regex(/^[+-]\d{1,2}%$/).optional().default("+0%"),
  transition: z.string().max(40).optional().default("fade"),
  camera: z.string().max(60).optional().default("slow zoom"),
  on_screen_text: z.string().max(240).optional().default(""),
});

const mediaSchema = z
  .object({
    order: z
      .array(
        z.enum([
          "pixabay_video",
          "pexels_video",
          "pixabay_image",
          "pexels_image",
          "threejs",
        ])
      )
      .min(1)
      .default([
        "pixabay_video",
        "pexels_video",
        "pixabay_image",
        "pexels_image",
        "threejs",
      ]),
    safe_search: z.boolean().optional().default(true),
    deduplicate: z.boolean().optional().default(true),
  })
  .optional()
  .default({
    order: [
      "pixabay_video",
      "pexels_video",
      "pixabay_image",
      "pexels_image",
      "threejs",
    ],
    safe_search: true,
    deduplicate: true,
  });

const renderSchema = z
  .object({
    engine: z.literal("remotion").optional().default("remotion"),
    graphics: z.enum(["threejs", "minimal"]).optional().default("threejs"),
    encoder: z.literal("ffmpeg").optional().default("ffmpeg"),
    fps: z.number().int().min(24).max(60).optional().default(30),
    format: z.literal("mp4").optional().default("mp4"),
    resolution: z.enum(["720p", "1080p"]).optional().default("720p"),
    captions: z.boolean().optional().default(true),
    music: z.boolean().optional().default(false),
    timing: z.enum(["audio", "fixed"]).optional().default("audio"),
  })
  .optional()
  .default({
    engine: "remotion",
    graphics: "threejs",
    encoder: "ffmpeg",
    fps: 30,
    format: "mp4",
    resolution: "720p",
    captions: true,
    music: false,
    timing: "audio",
  });

const createJobSchema = z.object({
  job_id: z.string().regex(safeIdRegex, "job_id must be 3-80 alphanumeric, _ or - chars"),
  title: z.string().min(1).max(200),
  owner_id: z.string().max(120).optional().default("default"),
  aspect_ratio: z.enum(["16:9", "9:16", "1:1", "preview"]).optional().default("16:9"),
  tts: z.enum(["edge-tts", "local-tts"]).optional().default("edge-tts"),
  scenes: z.array(sceneSchema).min(1).max(40),
  media: mediaSchema,
  render: renderSchema,
  publication_allowed: z.boolean().optional().default(false),
});

function validateJobId(jobId) {
  return safeIdRegex.test(String(jobId || ""));
}

module.exports = {
  createJobSchema,
  validateJobId,
};
