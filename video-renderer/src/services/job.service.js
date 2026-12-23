const fs = require("node:fs");
const path = require("node:path");
const pool = require("../db/pool");
const config = require("../config/env");
const logger = require("../utils/logger");

const LOCAL_STORE_PATH = path.join(config.dirs.root, "jobs.json");

function loadLocalJobs() {
  if (!fs.existsSync(LOCAL_STORE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, "utf8"));
  } catch {
    return {};
  }
}

function saveLocalJobs(map) {
  fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(map, null, 2), "utf8");
}

function mapPgJob(row) {
  if (!row) return null;
  return {
    job_id: row.job_id,
    owner_id: row.owner_id,
    title: row.title,
    aspect_ratio: row.aspect_ratio,
    tts: row.tts_provider,
    status: row.status,
    stage: row.stage,
    progress: Number(row.progress) || 0,
    total_scenes: Number(row.total_scenes) || 0,
    completed_scenes: Number(row.completed_scenes) || 0,
    audio_duration_sec: Number(row.audio_duration_sec) || 0,
    render_duration_sec: Number(row.render_duration_sec) || 0,
    output_dir: row.output_dir,
    payload: row.payload_json,
    error_message: row.error_message,
    publication_allowed: Boolean(row.publication_allowed),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function createJob(payload) {
  const now = new Date().toISOString();

  if (pool) {
    const existing = await pool.query(
      "SELECT job_id FROM video_jobs WHERE job_id = $1",
      [payload.job_id]
    );
    if (existing.rowCount > 0) {
      const err = new Error(`Job with job_id "${payload.job_id}" already exists.`);
      err.status = 409;
      throw err;
    }

    const result = await pool.query(
      `INSERT INTO video_jobs
        (job_id, owner_id, title, aspect_ratio, tts_provider, status, stage, progress, total_scenes, payload_json, publication_allowed)
       VALUES ($1,$2,$3,$4,$5,'queued','Queued for processing',0,$6,$7,$8)
       RETURNING *`,
      [
        payload.job_id,
        payload.owner_id || "default",
        payload.title,
        payload.aspect_ratio,
        payload.tts,
        payload.scenes.length,
        JSON.stringify(payload),
        Boolean(payload.publication_allowed),
      ]
    );
    return mapPgJob(result.rows[0]);
  }

  const jobs = loadLocalJobs();
  if (jobs[payload.job_id]) {
    const err = new Error(`Job with job_id "${payload.job_id}" already exists.`);
    err.status = 409;
    throw err;
  }

  const job = {
    job_id: payload.job_id,
    owner_id: payload.owner_id || "default",
    title: payload.title,
    aspect_ratio: payload.aspect_ratio,
    tts: payload.tts,
    status: "queued",
    stage: "Queued for processing",
    progress: 0,
    total_scenes: payload.scenes.length,
    completed_scenes: 0,
    audio_duration_sec: 0,
    render_duration_sec: 0,
    output_dir: null,
    payload,
    error_message: null,
    publication_allowed: Boolean(payload.publication_allowed),
    created_at: now,
    updated_at: now,
  };

  jobs[payload.job_id] = job;
  saveLocalJobs(jobs);
  return job;
}

async function getJob(jobId) {
  if (pool) {
    const res = await pool.query(
      "SELECT * FROM video_jobs WHERE job_id = $1",
      [jobId]
    );
    return mapPgJob(res.rows[0]);
  }
  const jobs = loadLocalJobs();
  return jobs[jobId] || null;
}

async function listJobs(ownerId = null) {
  if (pool) {
    const res = ownerId
      ? await pool.query(
          "SELECT * FROM video_jobs WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 50",
          [ownerId]
        )
      : await pool.query(
          "SELECT * FROM video_jobs ORDER BY created_at DESC LIMIT 50"
        );
    return res.rows.map(mapPgJob);
  }
  const jobs = Object.values(loadLocalJobs());
  const filtered = ownerId ? jobs.filter((j) => j.owner_id === ownerId) : jobs;
  return filtered.sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "")).slice(0, 50);
}

async function updateJob(jobId, patch) {
  const allowed = [
    "status",
    "stage",
    "progress",
    "completed_scenes",
    "audio_duration_sec",
    "render_duration_sec",
    "output_dir",
    "error_message",
  ];

  if (pool) {
    const sets = [];
    const values = [];
    let idx = 1;
    for (const key of allowed) {
      if (patch[key] !== undefined) {
        sets.push(`${key} = $${idx}`);
        values.push(patch[key]);
        idx += 1;
      }
    }
    sets.push(`updated_at = NOW()`);
    values.push(jobId);

    const res = await pool.query(
      `UPDATE video_jobs SET ${sets.join(", ")} WHERE job_id = $${idx} RETURNING *`,
      values
    );
    return mapPgJob(res.rows[0]);
  }

  const jobs = loadLocalJobs();
  if (!jobs[jobId]) return null;
  for (const key of allowed) {
    if (patch[key] !== undefined) {
      jobs[jobId][key] = patch[key];
    }
  }
  jobs[jobId].updated_at = new Date().toISOString();
  saveLocalJobs(jobs);
  return jobs[jobId];
}

async function appendLog(jobId, level, message, meta = null) {
  logger[level] ? logger[level](`[${jobId}] ${message}`, meta) : logger.info(message, meta);
  if (pool) {
    try {
      await pool.query(
        "INSERT INTO video_render_logs (job_id, level, message, meta_json) VALUES ($1,$2,$3,$4)",
        [jobId, level, message, meta ? JSON.stringify(meta) : null]
      );
    } catch {
      // non-fatal log error
    }
  }
}

async function recoverStuckJobs() {
  const activeStatuses = [
    "processing",
    "generating_audio",
    "fetching_media",
    "generating_animations",
    "rendering",
    "encoding",
  ];

  if (pool) {
    await pool.query(
      "UPDATE video_jobs SET status = 'queued', stage = 'Recovered after server restart', updated_at = NOW() WHERE status = ANY($1::text[])",
      [activeStatuses]
    );
    return;
  }

  const jobs = loadLocalJobs();
  let changed = false;
  for (const job of Object.values(jobs)) {
    if (activeStatuses.includes(job.status)) {
      job.status = "queued";
      job.stage = "Recovered after server restart";
      job.updated_at = new Date().toISOString();
      changed = true;
    }
  }
  if (changed) saveLocalJobs(jobs);
}

module.exports = {
  createJob,
  getJob,
  listJobs,
  updateJob,
  appendLog,
  recoverStuckJobs,
};
