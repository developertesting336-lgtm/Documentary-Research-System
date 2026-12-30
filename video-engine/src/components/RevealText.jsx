import React, { useLayoutEffect, useRef } from "react";

// Measure the final wrapping before paint. Only inner words move, so the
// line breaks stay fixed even when Remotion renders frames out of order.
export function RevealText({ text, progress, size, height, style }) {
  const ref = useRef(null);
  const words = String(text).trim().split(/\s+/);
  useLayoutEffect(() => {
    const box = ref.current;
    let low = 1, high = size;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      box.style.fontSize = mid + "px";
      if (box.offsetHeight <= height && box.scrollWidth <= box.clientWidth) low = mid;
      else high = mid - 1;
    }
    box.style.fontSize = low + "px";
  }, [text, size, height]);

  return (
    <div ref={ref} style={{
      width: "100%", boxSizing: "border-box", paddingInline: "0.16em", lineHeight: 1.24, fontWeight: 700,
      fontFamily: "Georgia, 'Times New Roman', 'Noto Serif Devanagari', serif",
      textWrap: "balance", overflowWrap: "anywhere", ...style,
    }}>
      {words.map((word, i) => {
        const delay = 0.42 * i / Math.max(1, words.length - 1);
        const t = Math.max(0, Math.min(1, (progress - delay) / 0.58));
        return (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span style={{ display: "inline-block", verticalAlign: "top", maxWidth: "100%",
              overflow: "hidden", padding: "0.12em", margin: "-0.12em", boxSizing: "border-box" }}>
              <span style={{ display: "block", opacity: Math.min(1, t * 2),
                transform: `translateY(${105 * (1 - t) ** 3}%)` }}>{word}</span>
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
}
