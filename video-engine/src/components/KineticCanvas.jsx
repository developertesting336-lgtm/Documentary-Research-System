import React, { useLayoutEffect, useRef } from "react";
import { useVideoConfig } from "remotion";
import { drawKinetic } from "../animations/kinetic";

export function KineticCanvas({ seed, palette, motif, ...options }) {
  const ref = useRef(null);
  const { width, height } = useVideoConfig();
  useLayoutEffect(() => {
    let variant = 0;
    for (const ch of String(seed)) variant = (variant * 31 + ch.charCodeAt(0)) % 192;
    const ctx=ref.current.getContext("2d");
    if(options.foreground) ctx.clearRect(0,0,width,height);
    drawKinetic(ctx, { ...options, palette, motif, variant });
  });
  return <canvas ref={ref} width={width} height={height} style={{position:"absolute",inset:0,width:"100%",height:"100%"}} />;
}
