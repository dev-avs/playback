// Snow and frost (Settings → Fun → Snow), after Spicy Lyrics' winter snow
// (vendor/spicy-lyrics/src/components/DynamicBG/Seasonal/WinterSnow.ts): the
// same flakes, sprite, sway, wind and frost edges, drawn on a 2D canvas behind
// the widget's content, above its background, in the widget and fullscreen;
// in album mode, over the cover and under its controls.
import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  depth: number;
  radius: number;
  fallSpeed: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmount: number;
  opacity: number;
  fade: number;
};

// At 100%, for a 1920 × 1080 area; the count follows the area, so fullscreen
// has far more than the widget, which never goes below the minimum.
const FLAKES_PER_FULL_HD = 170;
const MIN_FLAKES = 10;
const MAX_FLAKES = 3000;
const MAX_FRAME_DELTA_S = 0.1;
const FLAKE_FADE_S = 0.8;
const FROST_REACH = 0.1;
const FROST_CRYSTALS_PER_1000PX = 22;
const FROST_SEED = 0x5eed;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const approach = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Frost creeping in from the edges: a pale rim, branching crystals and specks, clear in the middle. */
function drawFrost(frost: HTMLCanvasElement, width: number, height: number) {
  const c = frost.getContext("2d");
  if (!c || width === 0 || height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  frost.width = Math.round(width * dpr);
  frost.height = Math.round(height * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, width, height);

  const reach = Math.min(width, height) * FROST_REACH;
  const rand = seededRandom(FROST_SEED);

  const edges: [number, number, number, number][] = [
    [0, 0, 0, reach],
    [0, height, 0, height - reach],
    [0, 0, reach, 0],
    [width, 0, width - reach, 0],
  ];
  for (const [x0, y0, x1, y1] of edges) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(225, 238, 255, 0.10)");
    g.addColorStop(1, "rgba(225, 238, 255, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
  }
  for (const [cx, cy] of [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ]) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, reach);
    g.addColorStop(0, "rgba(235, 244, 255, 0.12)");
    g.addColorStop(1, "rgba(235, 244, 255, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, width, height);
  }

  const nearEdge = (): [number, number, number] => {
    const depth = reach * rand() ** 3;
    const along = rand();
    switch (Math.floor(rand() * 4)) {
      case 0:
        return [along * width, depth, Math.PI / 2];
      case 1:
        return [along * width, height - depth, -Math.PI / 2];
      case 2:
        return [depth, along * height, 0];
      default:
        return [width - depth, along * height, Math.PI];
    }
  };

  c.lineCap = "round";
  const branch = (x: number, y: number, angle: number, length: number, level: number) => {
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    c.globalAlpha = 0.07 + 0.05 * level;
    c.lineWidth = 0.35 + 0.25 * level;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
    if (level === 0) return;
    const forks = 2 + Math.floor(rand() * 3);
    for (let i = 1; i <= forks; i++) {
      const t = i / (forks + 1);
      const bx = x + (x2 - x) * t;
      const by = y + (y2 - y) * t;
      const sub = length * (0.45 - 0.25 * t);
      branch(bx, by, angle + Math.PI / 3, sub, level - 1);
      branch(bx, by, angle - Math.PI / 3, sub, level - 1);
    }
  };
  c.strokeStyle = "rgb(235, 244, 255)";
  const crystals = Math.round((((width + height) * 2) / 1000) * FROST_CRYSTALS_PER_1000PX);
  for (let i = 0; i < crystals; i++) {
    const [x, y, inward] = nearEdge();
    const angle = inward + (rand() - 0.5) * 1.6;
    branch(x, y, angle, reach * (0.12 + rand() * 0.28), 2);
  }

  c.fillStyle = "rgb(240, 247, 255)";
  const specks = Math.round((width + height) * 1.6);
  for (let i = 0; i < specks; i++) {
    const [x, y] = nearEdge();
    c.globalAlpha = 0.08 + rand() * 0.22;
    const r = 0.4 + rand() * 0.9;
    c.fillRect(x - r / 2, y - r / 2, r, r);
  }
  c.globalAlpha = 1;

  const inset = reach * 0.5;
  c.globalCompositeOperation = "destination-out";
  c.filter = `blur(${reach * 0.3 * dpr}px)`;
  c.fillStyle = "#000";
  c.beginPath();
  c.roundRect(inset, inset, width - inset * 2, height - inset * 2, reach * 0.8);
  c.fill();
  c.filter = "none";
  c.globalCompositeOperation = "source-over";
}

function makeSprite(): HTMLCanvasElement {
  const size = 64;
  const el = document.createElement("canvas");
  el.width = el.height = size;
  const c = el.getContext("2d");
  if (c) {
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.3, "rgba(255, 255, 255, 0.9)");
    g.addColorStop(0.5, "rgba(230, 236, 245, 0.55)");
    g.addColorStop(0.7, "rgba(70, 85, 105, 0.22)");
    g.addColorStop(1, "rgba(70, 85, 105, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
  }
  return el;
}

/**
 * `amount`: percent, 25–200; 100 is the default density. `frost`: the
 * frosted edges. `playing`: the snow slows almost to a stop while paused.
 */
export function Snow({ amount, frost, playing }: { amount: number; frost: boolean; playing: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const flakesRef = useRef<HTMLCanvasElement>(null);
  const frostRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ amount, frost, playing });
  // set by the running effect so a changed amount or frost applies at once
  const poke = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    const canvas = flakesRef.current;
    const frostCanvas = frostRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !frostCanvas || !ctx) return;
    const sprite = makeSprite();
    let flakes: Flake[] = [];
    let flakeCount = 0;
    let width = 0;
    let height = 0;
    let speed = 1;
    let wind = 0;

    const makeFlake = (randomY: boolean, fade: number): Flake => {
      const depth = Math.random() ** 2;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10,
        depth,
        radius: 2.5 + depth * 5,
        fallSpeed: 14 + depth * 46,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.3 + Math.random() * 0.7,
        swayAmount: 6 + depth * 18,
        opacity: 0.4 + depth * 0.4,
        fade,
      };
    };

    const populate = () => {
      if (width === 0 || height === 0) return;
      // each further 100% is ten times as much snow
      const k = 10 ** ((live.current.amount - 100) / 100);
      const target = ((width * height) / (1920 * 1080)) * FLAKES_PER_FULL_HD;
      const count = Math.round(Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, target) * k));
      const fade = flakes.length === 0 ? 1 : 0;
      flakeCount = count;
      while (flakes.length < count) flakes.push(makeFlake(true, fade));
    };

    const redrawFrost = () => {
      frostCanvas.hidden = !live.current.frost;
      if (live.current.frost) drawFrost(frostCanvas, width, height);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        const alpha = f.opacity * f.fade;
        if (alpha === 0) continue;
        const x = f.x + Math.sin(f.swayPhase) * f.swayAmount;
        const size = f.radius * 2;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, x - f.radius, f.y - f.radius, size, size);
      }
      ctx.globalAlpha = 1;
    };

    let frostTimer: ReturnType<typeof setTimeout> | undefined;
    const resize = (w: number, h: number) => {
      if (w === 0 || h === 0) return;
      const dpr = window.devicePixelRatio || 1;
      const sx = width ? w / width : 1;
      const sy = height ? h / height : 1;
      const first = width === 0;
      const shrunk = w * h < (width * height) / 2;
      width = w;
      height = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const f of flakes) {
        f.x *= sx;
        f.y *= sy;
      }
      populate();
      // out of fullscreen: its flakes would crowd the widget while they fade
      if (shrunk) flakes.length = Math.min(flakes.length, flakeCount);
      // Sizing a canvas clears it, and this runs after the frame's drawing:
      // without a redraw the snow is gone for as long as the widget resizes.
      draw();
      clearTimeout(frostTimer);
      if (first) redrawFrost();
      else frostTimer = setTimeout(redrawFrost, 200);
    };
    const observer = new ResizeObserver(([e]) => resize(e.contentRect.width, e.contentRect.height));
    observer.observe(root);

    poke.current = () => {
      populate();
      redrawFrost();
    };

    let raf = 0;
    let last = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(MAX_FRAME_DELTA_S, (now - last) / 1000) : 0;
      last = now;
      if (width === 0 || height === 0) return;
      const playing = live.current.playing;
      speed = approach(speed, playing ? 1 : 0.15, 3, dt);
      wind = approach(wind, playing ? Math.sin(now * 0.00009) * 15 : 0, 1, dt);

      const fadeStep = dt / FLAKE_FADE_S;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.fade = clamp01(f.fade + (i < flakeCount ? fadeStep : -fadeStep));
        f.y += f.fallSpeed * speed * dt;
        f.x += wind * (0.4 + 0.6 * f.depth) * dt;
        f.swayPhase += f.swaySpeed * speed * dt;
        const margin = f.radius + f.swayAmount;
        if (f.x < -margin) f.x += width + margin * 2;
        else if (f.x > width + margin) f.x -= width + margin * 2;
        if (f.y - f.radius > height) {
          Object.assign(f, makeFlake(false, f.fade));
          f.y = -f.radius;
        }
      }
      while (flakes.length > flakeCount && flakes[flakes.length - 1].fade === 0) flakes.pop();
      draw();
    };
    raf = requestAnimationFrame(frame);
    // fade in once the first frame is drawn
    const show = requestAnimationFrame(() => root.classList.add("visible"));

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(show);
      clearTimeout(frostTimer);
      observer.disconnect();
      poke.current = () => {};
      flakes = [];
    };
  }, []);

  useEffect(() => {
    live.current = { amount, frost, playing };
  }, [amount, frost, playing]);
  useEffect(() => poke.current(), [amount, frost]);

  return (
    <div className="snow" ref={rootRef} aria-hidden="true">
      <canvas className="snow-frost" ref={frostRef} />
      <canvas className="snow-flakes" ref={flakesRef} />
    </div>
  );
}
