# Video render isolation

Use Node 20+ and install the video-engine dependencies with npm ci.
Run `node --test test/isolation.test.js` with development dependencies installed.
The export test uses a one-frame MP4 fixture and the bundled FFprobe binary.
No system FFmpeg installation is required for this test.
The renderer accepts REMOTION_BROWSER_EXECUTABLE for an existing Chrome binary.

## Configure one history store

By default the render process writes ~/.framewrite/visual-history.json.
Set VISUAL_HISTORY_FILE to choose another persistent path. The default reads
legacy .tmp/visual-history.json until the new file is created. Mount persistent
storage on ephemeral hosts or configure Neon.

For shared Neon history set VISUAL_HISTORY_DATABASE_URL in the rendering
process environment to a standard Neon PostgreSQL connection string.
Use a dedicated role and database. Never expose it to Vite or commit it.
The first render creates framewrite_history in the current schema.
The role needs schema CREATE and table SELECT, INSERT and UPDATE.
Neon uses a separate history from local files and starts empty.
Network errors abort the job. Concurrent renders using stale history must retry.

## Selection and publication

Keep 50 exports, score against 20, and reject after 30 unsuccessful attempts
at a score below 0.42. Compare scene layouts at corresponding positions.
Exclude the preceding video's renderer groups and environment illustrations.
If all variants of an illustration were used, omit that illustration.
The procedural engine does not load external images or video clips.
The same fact may appear again if the new narration supports it.

Only verified H.264 exports update history. A failed history write restores
the prior MP4. After a hard process kill, check that no worker is active
before clearing orphaned .lock files or restoring a .previous backup.
