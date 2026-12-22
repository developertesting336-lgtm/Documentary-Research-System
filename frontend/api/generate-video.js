// Vercel Node serverless endpoint for 15-second AI video generation preview.
// Keep VIDEO_API_KEY in Vercel Environment Variables (never in client code).
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Use POST" });
  }

  const apiKey = process.env.VIDEO_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message: "Configure VIDEO_API_KEY on Vercel Environment Variables and redeploy.",
    });
  }

  const { title = "Documentary Preview", prompt = "" } = req.body || {};

  // Preview response limited to 15 seconds until connected to your chosen video model endpoint.
  return res.status(200).json({
    success: true,
    previewOnly: true,
    durationSeconds: 15,
    title,
    prompt,
    videoUrl: "/demo-video.mp4",
    message: "15-second preview ready. Upgrade subscription for full-length video generation.",
  });
}
