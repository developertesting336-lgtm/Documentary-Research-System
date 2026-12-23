# Framewrite Video Renderer Service (`port 5001`)

Independent automated documentary video generation backend powered by **Remotion**, **Three.js**, **Edge TTS** (Hindi & English), **Pixabay / Pexels** stock media APIs, **FFmpeg / FFprobe**, and **Neon PostgreSQL** (with automatic local JSON persistence fallback).

## Quick Start (Windows PowerShell)

```powershell
cd D:\vijay\documentary-research-system\video-renderer
npm install --legacy-peer-deps
python -m pip install edge-tts

# Copy .env.example to .env and fill credentials
Copy-Item .env.example .env

# Run PostgreSQL migrations (once DATABASE_URL is set)
npm run migrate

# Start API server + background worker on port 5001
npm start

# Optional: Remotion Studio visual preview
npm run studio
```

## Expose Locally for Render n8n

```powershell
ngrok http 5001
```

Configure inside n8n node **`Queue Remotion Three.js FFmpeg`**:
- **Method:** `POST`
- **URL:** `https://MY-NGROK-DOMAIN/api/video/jobs`
- **Auth:** Header Auth (`x-api-key` = `VIDEO_API_SECRET`)

## Supported Voices (Edge TTS)
- Hindi Female: `hi-IN-SwaraNeural`
- Hindi Male: `hi-IN-MadhurNeural`
- English Female: `en-IN-NeerjaNeural`
- English Male: `en-IN-PrabhatNeural`

## Output Artifacts (`storage/output/{job_id}/`)
- `final.mp4` (H.264 + AAC, web fast-start)
- `thumbnail.jpg`
- `subtitles.srt` (UTF-8 English & Hindi Devanagari)
- `metadata.json`
- `credits.json`
