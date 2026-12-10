import { useEffect, useState } from "react";

/**
 * Four colours from the cover, one per quadrant, for the fullscreen "Cover
 * colours" background (after Spicy Lyrics' Cover Colors). Null until read, or
 * when the image can't be (a cross-origin cover without CORS taints the canvas).
 */
export function useCoverColors(src: string | null, on: boolean): string[] | null {
  const [colors, setColors] = useState<{ src: string; list: string[] } | null>(null);
  useEffect(() => {
    if (!on || !src || colors?.src === src) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const c = document.createElement("canvas");
        const n = 16;
        c.width = c.height = n;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return;
        g.drawImage(img, 0, 0, n, n);
        const d = g.getImageData(0, 0, n, n).data;
        // each quadrant's average: top left, top right, bottom left, bottom right
        const list: string[] = [];
        for (const [qx, qy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          let r = 0,
            gr = 0,
            b = 0;
          for (let y = qy * (n / 2); y < (qy + 1) * (n / 2); y++)
            for (let x = qx * (n / 2); x < (qx + 1) * (n / 2); x++) {
              const i = (y * n + x) * 4;
              r += d[i];
              gr += d[i + 1];
              b += d[i + 2];
            }
          const k = (n / 2) ** 2;
          list.push(`rgb(${Math.round(r / k)}, ${Math.round(gr / k)}, ${Math.round(b / k)})`);
        }
        setColors({ src, list });
      } catch {
        setColors(null);
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, on, colors?.src]);
  return on && colors && colors.src === src ? colors.list : null;
}
