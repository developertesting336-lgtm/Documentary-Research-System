FROM node:22-bookworm-slim

# System dependencies for Remotion Chromium, FFmpeg, Python edge-tts, and Devanagari fonts
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    python3 \
    python3-pip \
    chromium \
    fonts-noto-core \
    fonts-noto-cjk \
    fonts-dejavu-core \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN pip3 install --no-cache-dir --break-system-packages edge-tts

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production \
    PORT=5001 \
    FFMPEG_PATH=ffmpeg \
    FFPROBE_PATH=ffprobe \
    PYTHON_PATH=python3

RUN mkdir -p storage/audio storage/images storage/videos storage/temporary storage/output

EXPOSE 5001

CMD ["node", "src/server.js"]
