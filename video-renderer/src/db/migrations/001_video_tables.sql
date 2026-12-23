CREATE TABLE IF NOT EXISTS video_jobs (
  job_id VARCHAR(80) PRIMARY KEY,
  owner_id VARCHAR(120) NOT NULL DEFAULT 'default',
  title VARCHAR(200) NOT NULL,
  aspect_ratio VARCHAR(16) NOT NULL DEFAULT '16:9',
  tts_provider VARCHAR(32) NOT NULL DEFAULT 'edge-tts',
  status VARCHAR(32) NOT NULL DEFAULT 'queued',
  stage VARCHAR(180) NOT NULL DEFAULT 'Queued for processing',
  progress INTEGER NOT NULL DEFAULT 0,
  total_scenes INTEGER NOT NULL DEFAULT 0,
  completed_scenes INTEGER NOT NULL DEFAULT 0,
  audio_duration_sec NUMERIC(10, 2) NOT NULL DEFAULT 0,
  render_duration_sec NUMERIC(10, 2) NOT NULL DEFAULT 0,
  output_dir TEXT,
  payload_json JSONB NOT NULL,
  error_message TEXT,
  publication_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS video_scenes (
  id SERIAL PRIMARY KEY,
  job_id VARCHAR(80) NOT NULL REFERENCES video_jobs(job_id) ON DELETE CASCADE,
  scene_number INTEGER NOT NULL,
  section_title VARCHAR(180),
  narration TEXT NOT NULL,
  visual_prompt TEXT,
  search_query VARCHAR(240),
  voice VARCHAR(64),
  audio_path TEXT,
  audio_duration_sec NUMERIC(10, 2),
  media_type VARCHAR(32),
  media_path TEXT,
  media_source VARCHAR(32),
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, scene_number)
);

CREATE TABLE IF NOT EXISTS video_assets (
  id SERIAL PRIMARY KEY,
  job_id VARCHAR(80) NOT NULL REFERENCES video_jobs(job_id) ON DELETE CASCADE,
  scene_number INTEGER NOT NULL,
  provider VARCHAR(32) NOT NULL,
  asset_type VARCHAR(32) NOT NULL,
  source_url TEXT,
  local_path TEXT,
  attribution TEXT,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS video_render_logs (
  id SERIAL PRIMARY KEY,
  job_id VARCHAR(80) NOT NULL REFERENCES video_jobs(job_id) ON DELETE CASCADE,
  level VARCHAR(16) NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  meta_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_video_jobs_status ON video_jobs(status);
CREATE INDEX IF NOT EXISTS idx_video_jobs_owner ON video_jobs(owner_id);
CREATE INDEX IF NOT EXISTS idx_video_scenes_job ON video_scenes(job_id);
CREATE INDEX IF NOT EXISTS idx_video_assets_job ON video_assets(job_id);
