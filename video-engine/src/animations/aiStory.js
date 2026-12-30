// A deterministic Three.js scene projected onto Canvas2D. Remotion and offline
// exports use the same camera, geometry and frame clock without requiring WebGL.
const { gsap } = require("gsap");
const ease = gsap.parseEase("power3.out");
const tau = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const themes = [
  ["#101635", "#f8f4e9", "#71e9d5", "#ff826c"],
  ["#f6edda", "#25223b", "#bc4625", "#15645d"],
  ["#092e31", "#f3f3dd", "#b9f85c", "#50d8ce"],
  ["#2f1a4c", "#fff1db", "#ffae78", "#d0a3ff"],
  ["#f1f3ef", "#112740", "#134dc7", "#ad412c"],
  ["#071f38", "#effaff", "#58d9f6", "#ffc461"],
  ["#331332", "#fff2db", "#ff9388", "#ffdc62"],
  ["#132438", "#fffcf0", "#ffba68", "#79eee0"],
];

function drawStory(ctx, shot, time, duration, variant, THREE) {
  const { chapter, label, headline, detail, art } = shot;
  const [bg, ink, a, b] = themes[shot.paletteIndex ?? chapter];
  const u = time / duration;
  const entrance = ease(clamp(time / 0.85));
  const reverse = Boolean(shot.reverse);
  const { sin, cos, PI } = Math;
  const c = ctx;
  c.save();
  c.scale(c.canvas.width / 1280, c.canvas.height / 720);
  function rect(x, y, w, h, color, r = 0) {
    c.fillStyle = color;
    if (!r) return c.fillRect(x, y, w, h);
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function path(points, color, width = 1, fill = false) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let j = 1; j < points.length; j++) c.lineTo(...points[j]);
    if (fill) {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    } else {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function text(
    str,
    x,
    y,
    size,
    color,
    weight = 600,
    max = 1100,
    align = "left",
    mono = false,
  ) {
    c.fillStyle = color;
    c.textAlign = align;
    c.font =
      weight +
      " " +
      size +
      "px " +
      (mono ? "'DejaVu Sans Mono',monospace" : "Manrope,Arial,sans-serif");
    c.fillText(str, x, y, max);
  }
  rect(0, 0, 1280, 720, bg);
  const ox = reverse ? 341 : 939;
  const glow = c.createRadialGradient(ox, 340, 0, ox, 340, 535);
  glow.addColorStop(0, a + "30");
  glow.addColorStop(1, a + "00");
  rect(0, 0, 1280, 720, glow);
  const shift = (time * 6) % 40;
  for (let x = ox - 320 + shift; x <= ox + 320; x += 40)
    for (let y = 110; y < 630; y += 40) rect(x, y, 1.6, 1.6, ink + "38");
  const tx = reverse ? 705 : 72;
  rect(70, 76, 1140, 1, ink + "42");
  rect(70, 76, 1140 * clamp(u), 2, a);
  rect(71, 42, 7, 17, a);
  rect(82, 36, 7, 23, b);
  text("MACHINE INTELLIGENCE", 105, 55, 15, ink, 600, 350, "left", true);
  text(label.toUpperCase(), 1209, 55, 16, ink, 500, 650, "right", true);
  c.save();
  c.translate(ox + (1 - entrance) * 95, 353);
  const z = 0.9 + 0.1 * entrance + 0.04 * sin(u * PI);
  c.scale(z, z);
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 3000);
  camera.position.z = 930;
  camera.updateMatrixWorld();
  const orientation = new THREE.Euler(
    0.36 + 0.08 * cos(time * 0.6),
    -0.43 + 0.22 * sin(time * 0.55 + variant),
    0,
  );
  function project(x, y, z) {
    const v = new THREE.Vector3(x, -y, z)
      .applyEuler(orientation)
      .project(camera);
    return [v.x * 340, -v.y * 340];
  }
  function box(x, y, z, w, h, d, color) {
    const pt = (i, j, k) =>
      project(x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2);
    const face = (p, col) => path(p, col, 1, true);
    const top = [pt(-1, -1, -1), pt(1, -1, -1), pt(1, -1, 1), pt(-1, -1, 1)];
    const side = [pt(1, -1, -1), pt(1, 1, -1), pt(1, 1, 1), pt(1, -1, 1)];
    face(top, color);
    face(top, "#ffffff40");
    face(side, color);
    face(side, "#00052255");
    face([pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1)], color);
  }
  function network(counts) {
    const layers = counts.map((n, i) =>
      Array.from({ length: n }, (_, j) =>
        project(
          (i / (counts.length - 1) - 0.5) * 500,
          (j - (n - 1) / 2) * 61,
          35 * sin(time * 0.72 + j + i),
        ),
      ),
    );
    for (let i = 1; i < layers.length; i++) {
      layers[i - 1].forEach((p, j) =>
        layers[i].forEach((q, k) => {
          const f = (time * 0.67 + 0.11 * j + 0.18 * k + 1 - i * 0.25) % 1;
          path([p, q], ink + "36", 1.2);
          if ((j + k) % 3 === 0)
            dot(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, 3.5, b);
        }),
      );
    }
    layers.forEach((layer, i) =>
      layer.forEach(([x, y], j) => {
        const size = 9 + 3 * sin(time * 3 - i + j);
        dot(x, y, size + 8, a + "26");
        dot(x, y, size, i === layers.length - 1 ? b : a);
        dot(x - 2, y - 2, 3, ink);
      }),
    );
  }
  function waveform(y, height) {
    for (let i = -24; i <= 24; i++) {
      const h =
        height *
        (0.12 +
          Math.pow(cos(i * 0.27 - time * 2.6) * cos(i * 0.11 + time), 2)) *
        (1 - Math.abs(i) / 26);
      rect(i * 9 - 3, y - h, 6, 2 * h, i < 0 ? a : b, 3);
    }
  }
  function monitor() {
    box(0, 172, 0, 330, 36, 200, b);
    box(0, 121, 0, 100, 110, 94, "#897563");
    box(0, -42, 0, 382, 286, 178, "#bba78b");
    box(0, -42, 97, 332, 232, 20, "#272c30");
    box(0, -42, 110, 299, 201, 10, "#163937");
    for (let i = 0; i < 8; i++) {
      const p = project(-124, -119 + 21 * i, 118);
      const q = project(
        -124 + (90 + 120 * Math.abs(sin(i * 13))) * clamp(time * 1.7 - i + 1),
        -119 + 21 * i,
        118,
      );
      path([p, q], "#8df0b6", 4);
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 11; i++)
        box(
          i * 31 - 152,
          126 - (i === Math.floor(time * 6) % 11 ? 0 : 6),
          160 + j * 23,
          27,
          17,
          20,
          i === 9 ? a : "#dccdb4",
        );
  }
  function city() {
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 7; i++) {
        const h =
          28 +
          (100 + 90 * sin(i * 12 + j * 32)) * (0.7 + 0.3 * cos(time * 0.7 + j));
        box(
          i * 60 - 180,
          98 - h / 2,
          j * 61 - 145,
          44,
          h,
          45,
          (i + j) % 5 === 0 ? a : (i + j) % 3 === 0 ? b : "#506780",
        );
      }
    for (let j = 0; j < 5; j++) {
      const x = ((time * 90 + j * 84) % 430) - 215;
      path(
        [project(x - 28, 100, j * 61 - 115), project(x, 100, j * 61 - 115)],
        ink,
        3,
      );
    }
  }
  switch (art) {
    case "brain":
    case "face": {
      const points = [];
      for (let i = 0; i < 960; i++) {
        const t = i * 2.39996,
          v = 1 - i / 480,
          r = Math.sqrt(1 - v * v),
          l = r * cos(t),
          k = r * sin(t);
        const d = 1 + 0.05 * sin(l * 14 + v * 6 + time) * cos(k * 11);
        const x =
          art === "brain"
            ? l * 234 * d + Math.sign(l) * 9
            : l * 157 * (1 - 0.24 * Math.max(0, v));
        const y = art === "brain" ? v * 174 * d : v * 217;
        const depth =
          art === "brain"
            ? k * 178 * d
            : k * 162 +
              55 * Math.exp(-l * l * 78 - (v - 0.1) ** 2 * 24) * Math.max(k, 0);
        const p = project(x, y, depth);
        const hot = cos(6 * l + 3 * v - time * 2) > 0.92;
        if (i > 34 && i % 2 === 0)
          path([p, points[i - 34]], hot ? b + "77" : ink + "24", 1);
        points.push(p);
        dot(
          ...p,
          (1.9 + 0.9 * k) * (hot ? 1.7 : 1),
          hot ? b : k > 0 ? a : ink + "66",
        );
      }
      break;
    }
    case "machine":
      monitor();
      break;
    case "layers":
      network([4, 7, 6, 3]);
      break;
    case "range":
      network([1, 3, 5, 7]);
      break;
    case "sound":
      waveform(0, 190);
      break;
    case "photo":
    case "learn": {
      const p = clamp((time - 0.14) / Math.min(4, duration * 0.6));
      for (let i = -10; i <= 10; i++)
        for (let j = -9; j <= 9; j++) {
          const y =
            art === "photo"
              ? Math.abs(i * 0.8 + 4) * 0.86 - 3
              : sin(i * 0.32) * 4;
          const bright = art === "photo" && (i - 5) ** 2 + (j + 4) ** 2 < 8;
          const col = bright ? b : j >= y ? a : ink + "23";
          const f = clamp(p * 1.8 - 0.5 - j * 0.035);
          rect(
            i * 21 - 9 + sin(i * 27 + j) * (1 - f) * 42,
            j * 21 - 9 + cos(j * 11 + i) * (1 - f) * 36,
            17,
            17,
            f < 0.3 ? ink + "48" : col,
            3,
          );
        }
      break;
    }
    case "data":
    case "compute": {
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 7; i++) {
          const h =
            40 + (0.5 + 0.5 * cos(time * 2 + i * 0.95 + j * 0.55)) * 148;
          box(
            (i - 3) * 54,
            95 - h / 2,
            (j - 3) * 54,
            44,
            h,
            44,
            h > 164 ? b : h > 100 ? a : "#497681",
          );
        }
      break;
    }
    case "phone":
    case "results": {
      c.rotate(sin(time * 0.6) * 0.07);
      rect(-132, -223, 264, 446, ink, 34);
      rect(-124, -214, 248, 428, bg, 29);
      rect(-40, -202, 80, 11, ink, 6);
      if (art === "phone") {
        c.scale(0.49, 0.64);
        waveform(-36, 126);
        c.scale(1 / 0.49, 1 / 0.64);
        text("Listening…", 0, 96, 21, ink, 600, 204, "center");
      } else {
        rect(-104, -163, 208, 42, ink + "14", 16);
        text("Search", -83, -136, 18, ink);
        c.save();
        c.beginPath();
        c.rect(-110, -98, 220, 287);
        c.clip();
        for (let i = 0; i < 6; i++) {
          const y = -98 + i * 77 - ((time * 24) % 77);
          rect(-98, y, 55, 55, i % 2 ? a : b, 9);
          rect(-30, y + 8, 118, 9, ink, 4);
          rect(-30, y + 28, 75, 6, ink + "77", 3);
        }
        c.restore();
      }
      break;
    }
    case "scan": {
      for (let j = -13; j <= 13; j++) {
        const y = j * 14,
          r = 131 * Math.sqrt(1 - (j / 14) ** 2);
        c.beginPath();
        c.ellipse(0, y, r, 0.41 * r, 0, 0, tau);
        c.strokeStyle = a + "9c";
        c.lineWidth = 2;
        c.stroke();
        for (const side of [-1, 1])
          dot(side * r * 0.49, y + 7 * cos(j + time), r * 0.13, a + "41");
      }
      const y = 180 * sin(time * 1.5);
      rect(-209, y - 20, 418, 20, b + "26");
      rect(-209, y, 418, 3, b);
      text("ILLUSTRATION", 0, 252, 15, a, 500, 300, "center", true);
      break;
    }
    case "game": {
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          box(
            (i - 3.5) * 53,
            62,
            (j - 3.5) * 53,
            52,
            13,
            52,
            (i + j) % 2 ? a : "#94acc9",
          );
        }
      for (let i = -3; i <= 3; i++) {
        const z = i === 0 ? 129 - 105 * ease(clamp(time / 2)) : 129;
        box(i * 53 + 25, 23, z, 25, 64, 25, ink);
        dot(...project(i * 53 + 25, -20, z), 17, b);
      }
      break;
    }
    case "art": {
      for (let i = 0; i < 91; i++) {
        const t = i / 90,
          p = [];
        for (let j = 0; j <= 76; j++) {
          const x = j / 76;
          p.push(
            project(
              (x - 0.5) * 455,
              (t - 0.5) * 303 +
                67 *
                  sin(x * 6 + time * 0.87 + t * 3) *
                  cos(t * 4 + x * 4 + time * 0.35),
              112 * sin(x * 8 + t * 6 + time),
            ),
          );
        }
        path(p, i % 10 === 0 ? ink : i < 45 ? a : b, 1.6);
      }
      break;
    }
    case "city":
      city();
      break;
    default:
      throw new Error("Unknown scene artwork: " + art);
  }
  c.restore();
  const lines = headline.split("|");
  const top = 326 - (lines.length - 1) * 42;
  const id = String(shot.number ?? chapter + 1).padStart(2, "0");
  text(
    id + "   /   " + shot.tag.toUpperCase(),
    tx,
    top - 74,
    17,
    a,
    700,
    475,
    "left",
    true,
  );
  lines.forEach((line, i) => {
    const f = ease(clamp((time - 0.08 * i) / 0.86));
    text(line, tx - (1 - f) * 54, top + 84 * i + 15, 78, ink, 800, 503);
  });
  const bottom = top + 84 * (lines.length - 1) + 62;
  rect(tx, bottom, 54 * entrance, 4, b);
  detail
    .split("|")
    .forEach((s, i) => text(s, tx, bottom + 48 + i * 34, 25, ink, 500, 495));
  const end = clamp((time - duration + 0.36) / 0.36);
  if (end > 0 && !shot.last) rect(1280 * (1 - end), 0, 1280, 720, a);
  if (time < 0.34) rect(0, 0, 1280 * (1 - ease(time / 0.34)), 720, a);
  c.restore();
}
module.exports = { drawStory };
