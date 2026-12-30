import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, delayRender, continueRender } from "remotion";

// A low-resolution emissive pass behind the title and type, composited
// independently of the three.js depth buffer. No PIXI ticker.
export function LightTrails({ time, color, seed }) {
  const host = useRef(null),
    stage = useRef(null);
  function draw(t) {
    if (!stage.current) return;
    const { app, lines } = stage.current;
    lines.clear();
    for (let i = 0; i < 12; i++) {
      const u = (i * 0.618 + t * (0.08 + i * 0.004) + (seed % 17)) % 1;
      const x = 1250 * u - 140,
        y = (i % 2 ? 440 : 95) + Math.sin(i * 7 + t * 0.7) * 67;
      lines
        .moveTo(x - 128, y + 31)
        .lineTo(x, y)
        .stroke({ width: 1.5, color, alpha: Math.sin(u * Math.PI) * 0.64 });
    }
    app.render();
  }
  useLayoutEffect(() => {
    let alive = true,
      app;
    const handle = delayRender("Light trails");
    const timer = setTimeout(() => {
      alive = false;
      continueRender(handle);
    }, 10000);
    async function init() {
      const [{ Application, Graphics }, { GlowFilter }] = await Promise.all([
        import("pixi.js"),
        import("pixi-filters"),
      ]);
      if (!alive) return;
      app = new Application();
      await app.init({
        width: 960,
        height: 540,
        backgroundAlpha: 0,
        autoStart: false,
        preference: "webgl",
        preserveDrawingBuffer: true,
      });
      if (!alive) {
        app.destroy(true);
        return;
      }
      const lines = new Graphics();
      lines.filters = [new GlowFilter({ distance: 8, outerStrength: 2, color, quality: 0.2 })];
      app.stage.addChild(lines);
      Object.assign(app.canvas.style, { width: "100%", height: "100%" });
      host.current.appendChild(app.canvas);
      stage.current = { app, lines };
      draw(time);
    }
    init()
      .catch((e) => console.warn("Trails unavailable", e.message))
      .finally(() => {
        clearTimeout(timer);
        if (alive) continueRender(handle);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
      continueRender(handle);
      if (stage.current) app.destroy(true, { children: true });
      stage.current = null;
    };
  }, [seed, color]);
  useLayoutEffect(() => draw(time), [time]);
  return <AbsoluteFill ref={host} style={{ mixBlendMode: "screen" }} />;
}
