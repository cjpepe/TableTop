/**
 * Full-screen win animations drawn on a canvas. Each is a factory that returns a `step`
 * function, called once per frame; it draws and returns false once everything has finished.
 * Coordinates are canvas pixels in the winner's frame: "down" (+y) is toward the winner.
 *
 * To add one: write a factory and add it to CELEBRATIONS. It is picked at random.
 */
export type Step = (ctx: CanvasRenderingContext2D, dt: number, t: number) => boolean;
export type Celebration = (w: number, h: number, colors: string[]) => Step;

/** How long new particles keep appearing (s). Effects then finish what's on screen. */
const EMIT_S = 3.6;

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

/** Festive colors mixed with the winner's own. */
export const PARTY = ['#ffd23f', '#ff5d8f', '#3bceac', '#4d9de0', '#ff8c42', '#b388ff', '#ffffff'];

const fireworks: Celebration = (w, h, colors) => {
  const u = Math.min(w, h) / 100;
  const g = 26 * u; // gravity, px/s²
  type Rocket = { x: number; y: number; vx: number; vy: number; color: string };
  type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string };
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  let next = 0;

  const burst = (r: Rocket) => {
    const n = Math.round(rand(50, 80));
    const speed = rand(28, 42) * u;
    const second = Math.random() < 0.4 ? pick(colors) : r.color;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05);
      const s = speed * rand(0.55, 1);
      const max = rand(1.0, 1.6);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: max, max, color: i % 3 ? r.color : second });
    }
  };

  return (ctx, dt, t) => {
    if (t < EMIT_S && t >= next) {
      // Launch from the winner's edge, aimed to burst in the upper two-thirds.
      const x = rand(0.15, 0.85) * w;
      const apex = rand(0.12, 0.5) * h;
      rockets.push({ x, y: h + 2 * u, vx: rand(-6, 6) * u, vy: -Math.sqrt(2 * g * (h - apex)), color: pick(colors) });
      next = t + rand(0.18, 0.45);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.vy += g * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 0.7 * u;
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - r.vx * 0.06, r.y - r.vy * 0.06); ctx.stroke();
      if (r.vy >= -4 * u) { burst(r); rockets.splice(i, 1); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      const drag = Math.pow(0.25, dt);
      s.vx *= drag; s.vy = s.vy * drag + g * 0.5 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      const k = s.life / s.max;
      ctx.globalAlpha = Math.min(1, k * 1.6) * (0.75 + 0.25 * Math.random());
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 0.55 * u * (0.5 + k);
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    return t < EMIT_S || rockets.length > 0 || sparks.length > 0;
  };
};

const confetti: Celebration = (w, h, colors) => {
  const u = Math.min(w, h) / 100;
  type Bit = { x: number; y: number; vx: number; vy: number; rot: number; spin: number; flip: number; flipV: number;
    sway: number; phase: number; w: number; h: number; color: string };
  const bits: Bit[] = [];
  const make = (x: number, y: number, vx: number, vy: number): Bit => ({
    x, y, vx, vy, rot: rand(0, 6.3), spin: rand(-6, 6), flip: rand(0, 6.3), flipV: rand(5, 11),
    sway: rand(4, 12) * u, phase: rand(0, 6.3), w: rand(1.4, 2.4) * u, h: rand(0.8, 1.3) * u, color: pick(colors),
  });
  // Opening blast from the two near corners, then a steady shower from the far edge.
  for (let i = 0; i < 90; i++) {
    const left = i % 2 === 0;
    const a = (left ? -1.15 : -Math.PI + 1.15) + rand(-0.4, 0.4);
    const s = rand(70, 120) * u;
    bits.push(make(left ? 0 : w, h, Math.cos(a) * s, Math.sin(a) * s));
  }
  let carry = 0;

  return (ctx, dt, t) => {
    if (t < EMIT_S) {
      carry += dt * 70;
      for (; carry >= 1; carry--) bits.push(make(rand(0, w), -3 * u, rand(-5, 5) * u, rand(10, 25) * u));
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      // Air resistance pulls toward a slow, fluttering fall.
      const drag = Math.pow(0.2, dt);
      b.vx *= drag;
      b.vy = b.vy * drag + 40 * u * dt;
      b.vy = Math.min(b.vy, 22 * u);
      b.x += (b.vx + Math.sin(t * 3 + b.phase) * b.sway) * dt;
      b.y += b.vy * dt;
      b.rot += b.spin * dt;
      b.flip += b.flipV * dt;
      if (b.y > h + 5 * u) { bits.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.scale(1, Math.cos(b.flip));
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.restore();
    }
    return t < EMIT_S || bits.length > 0;
  };
};

/** Draw an emoji once to an offscreen canvas so the swarm doesn't re-render text every frame. */
function emojiSprite(emoji: string, px: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = Math.ceil(px * 1.25);
  const g = c.getContext('2d')!;
  g.font = `${px}px 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, c.width / 2, c.height / 2 + px * 0.05);
  return c;
}

const thumbsUp: Celebration = (w, h) => {
  const u = Math.min(w, h) / 100;
  const sprite = emojiSprite('👍', 128);
  type Thumb = { x: number; y: number; vy: number; size: number; sway: number; phase: number; age: number };
  const thumbs: Thumb[] = [];
  let carry = 0;

  return (ctx, dt, t) => {
    if (t < EMIT_S) {
      carry += dt * 22;
      for (; carry >= 1; carry--) {
        thumbs.push({ x: rand(0.05, 0.95) * w, y: h + 6 * u, vy: -rand(30, 55) * u, size: rand(6, 14) * u,
          sway: rand(3, 9) * u, phase: rand(0, 6.3), age: 0 });
      }
    }
    for (let i = thumbs.length - 1; i >= 0; i--) {
      const th = thumbs[i];
      th.age += dt;
      th.y += th.vy * dt;
      if (th.y < -th.size) { thumbs.splice(i, 1); continue; }
      // Pop in, bob side to side, and fade as they float away from the winner.
      const grow = Math.min(1, th.age / 0.25);
      const pop = grow < 1 ? grow * (1.25 - 0.25 * grow) : 1;
      const s = th.size * pop;
      const x = th.x + Math.sin(th.age * 4 + th.phase) * th.sway;
      ctx.globalAlpha = Math.min(1, Math.max(0, th.y / (h * 0.35)));
      ctx.save();
      ctx.translate(x, th.y);
      ctx.rotate(Math.sin(th.age * 4 + th.phase) * 0.25);
      ctx.drawImage(sprite, -s / 2, -s / 2, s, s);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    return t < EMIT_S || thumbs.length > 0;
  };
};

export const CELEBRATIONS: Record<string, Celebration> = { fireworks, confetti, thumbsUp };
