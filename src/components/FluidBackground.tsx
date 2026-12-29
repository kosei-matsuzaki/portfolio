"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/* ------------------------------------------------------------------
   背景の流体（docs/design.md「背景」）

   ・粗い格子（横 48〜96 マス）で Stable Fluids を CPU で解き、1 マス 1 画素の canvas を
     画面いっぱいに引き伸ばしてぼかす。格子が粗いので、スマホでも 1 歩 1ms 前後で済む
   ・**動くのは操作したときだけ。**カーソル・指・スクロール・押下・ページ移動で力を加え、
     流れが収まったらループを止める（染料は最後の形のまま残る）
   ・染料の色は、触った要素の `--work-accent`（作品の色）。作品の外は無彩色
   ・prefers-reduced-motion では、最初の模様を 1 枚描くだけで何にも反応しない
   ------------------------------------------------------------------ */

/** 作品の色を持たない場所で使う色（--color-muted を少し冷たくした無彩色） */
const NEUTRAL: RGB = [0.56, 0.6, 0.68];
/** 既定の --work-accent（= --color-fg）。これと同じなら作品の色ではない。値は @theme から読む */
let fg: string | null = null;
function fgColor(): string {
  if (fg === null && typeof document !== "undefined") {
    fg = getComputedStyle(document.documentElement).getPropertyValue("--color-fg").trim().toLowerCase();
  }
  return fg ?? "";
}

const JACOBI = 14; // 圧力の反復回数。これより少ないと渦が膨らんで見える
const VEL_DECAY = 0.982; // 1 歩ごとの速度の減衰（操作が続いている間）
const SETTLE_AFTER = 1500; // 最後の操作からこの ms を過ぎたら、流れを早めに収める
const SETTLE_DECAY = 0.9; // 収めるときの 1 歩ごとの速度の減衰
const DYE_DECAY = 0.9975; // 動いている間だけ染料も薄める（止まったら残す）
const VORTICITY = 0.22; // 渦を少し強めて、かき混ぜた感じを出す
const REST = 2e-5; // 平均の運動エネルギーがこれを下回ったら止める
const MAX_ALPHA = 0.34; // 本文の読みやすさを守る上限

type RGB = [number, number, number];
type Splat = { x: number; y: number; dx: number; dy: number; color: RGB | null; amount: number; radius: number };

function parseColor(value: string): RGB | null {
  const v = value.trim();
  if (!v || v.toLowerCase() === fgColor()) return null;
  const m = /^#([0-9a-f]{6})$/i.exec(v);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** 要素が継承している作品の色。無ければ無彩色 */
function accentOf(el: EventTarget | null): RGB {
  if (!(el instanceof Element)) return NEUTRAL;
  return parseColor(getComputedStyle(el).getPropertyValue("--work-accent")) ?? NEUTRAL;
}

class Fluid {
  nx: number;
  ny: number;
  n: number;
  u: Float32Array;
  v: Float32Array;
  u0: Float32Array;
  v0: Float32Array;
  p: Float32Array;
  div: Float32Array;
  curl: Float32Array;
  dye: Float32Array[];
  dye0: Float32Array[];

  constructor(nx: number, ny: number) {
    this.nx = nx;
    this.ny = ny;
    this.n = nx * ny;
    const f = () => new Float32Array(this.n);
    this.u = f();
    this.v = f();
    this.u0 = f();
    this.v0 = f();
    this.p = f();
    this.div = f();
    this.curl = f();
    this.dye = [f(), f(), f()];
    this.dye0 = [f(), f(), f()];
  }

  splat(s: Splat) {
    const { nx, ny } = this;
    const r = s.radius;
    const x0 = Math.max(1, Math.floor(s.x - r * 2));
    const x1 = Math.min(nx - 2, Math.ceil(s.x + r * 2));
    const y0 = Math.max(1, Math.floor(s.y - r * 2));
    const y1 = Math.min(ny - 2, Math.ceil(s.y + r * 2));
    const k = 1 / (r * r);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const ddx = x - s.x;
        const ddy = y - s.y;
        const w = Math.exp(-(ddx * ddx + ddy * ddy) * k);
        const i = y * nx + x;
        this.u[i] += s.dx * w;
        this.v[i] += s.dy * w;
        if (s.color) {
          const a = s.amount * w;
          this.dye[0][i] += s.color[0] * a;
          this.dye[1][i] += s.color[1] * a;
          this.dye[2][i] += s.color[2] * a;
        }
      }
    }
  }

  /** 双線形補間で a を (x, y) から読む */
  private sample(a: Float32Array, x: number, y: number) {
    const { nx, ny } = this;
    x = Math.min(nx - 1.001, Math.max(0, x));
    y = Math.min(ny - 1.001, Math.max(0, y));
    const x0 = x | 0;
    const y0 = y | 0;
    const fx = x - x0;
    const fy = y - y0;
    const i = y0 * nx + x0;
    return (
      (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) +
      (a[i + nx] * (1 - fx) + a[i + nx + 1] * fx) * fy
    );
  }

  private advect(dst: Float32Array, src: Float32Array, u: Float32Array, v: Float32Array, decay = 1) {
    const { nx, ny } = this;
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        dst[i] = this.sample(src, x - u[i], y - v[i]) * decay;
      }
    }
  }

  /** 1 歩進める。velDecay は速度の減衰、moving のときだけ染料も薄める */
  step(moving: boolean, velDecay = VEL_DECAY) {
    const { nx, ny, u, v, u0, v0, p, div, curl } = this;

    // 渦の強調（vorticity confinement）
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        curl[i] = (v[i + 1] - v[i - 1] - (u[i + nx] - u[i - nx])) * 0.5;
      }
    }
    for (let y = 2; y < ny - 2; y++) {
      for (let x = 2; x < nx - 2; x++) {
        const i = y * nx + x;
        let gx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]);
        let gy = Math.abs(curl[i + nx]) - Math.abs(curl[i - nx]);
        const len = Math.hypot(gx, gy) + 1e-5;
        gx /= len;
        gy /= len;
        u[i] += gy * curl[i] * VORTICITY;
        v[i] -= gx * curl[i] * VORTICITY;
      }
    }

    // 速度の移流
    u0.set(u);
    v0.set(v);
    this.advect(u, u0, u0, v0, velDecay);
    this.advect(v, v0, u0, v0, velDecay);

    // 圧力で発散を消す
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        div[i] = -0.5 * (u[i + 1] - u[i - 1] + v[i + nx] - v[i - nx]);
        p[i] = 0;
      }
    }
    for (let k = 0; k < JACOBI; k++) {
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          p[i] = (div[i] + p[i - 1] + p[i + 1] + p[i - nx] + p[i + nx]) * 0.25;
        }
      }
    }
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        u[i] -= 0.5 * (p[i + 1] - p[i - 1]);
        v[i] -= 0.5 * (p[i + nx] - p[i - nx]);
      }
    }

    // 染料の移流
    const decay = moving ? DYE_DECAY : 1;
    for (let c = 0; c < 3; c++) {
      this.dye0[c].set(this.dye[c]);
      this.advect(this.dye[c], this.dye0[c], u, v, decay);
    }
  }

  energy() {
    let e = 0;
    for (let i = 0; i < this.n; i++) e += this.u[i] * this.u[i] + this.v[i] * this.v[i];
    return e / this.n;
  }

  draw(ctx: CanvasRenderingContext2D, img: ImageData) {
    const d = img.data;
    const [r, g, b] = this.dye;
    for (let i = 0; i < this.n; i++) {
      const m = Math.max(r[i], g[i], b[i]);
      const o = i * 4;
      if (m < 1e-3) {
        d[o + 3] = 0;
        continue;
      }
      // 色相は保ち、濃さは透明度で出す（暗い地に足し込む見え方）
      d[o] = (r[i] / m) * 255;
      d[o + 1] = (g[i] / m) * 255;
      d[o + 2] = (b[i] / m) * 255;
      d[o + 3] = Math.min(MAX_ALPHA, m * 0.75) * 255;
    }
    ctx.putImageData(img, 0, 0);
  }
}

function gridSize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const nx = w < 640 ? 48 : 96;
  const ny = Math.max(24, Math.min(120, Math.round((nx * h) / w)));
  return { nx, ny, w, h };
}

/** 最初の模様。止まった状態の背景として、ゆるく混ざった染料を数か所に置く */
function seed(fluid: Fluid, accents: RGB[], rand: () => number) {
  const { nx, ny } = fluid;
  const spots = 5;
  for (let s = 0; s < spots; s++) {
    // 作品の色と無彩色を交互に置く（色だけで埋めると本文の地が強くなりすぎる）
    const color = accents.length && s % 2 === 0 ? accents[(s / 2) % accents.length] : NEUTRAL;
    const angle = rand() * Math.PI * 2;
    fluid.splat({
      x: nx * (0.1 + 0.8 * rand()),
      y: ny * (0.05 + 0.5 * rand()),
      dx: Math.cos(angle) * 1.6,
      dy: Math.sin(angle) * 1.6,
      color,
      amount: 0.9,
      radius: Math.max(3, nx * 0.075),
    });
  }
  for (let k = 0; k < 70; k++) fluid.step(true);
  // 種まきの流れは残さない（読み込み直後に勝手に動き出さないように）
  fluid.u.fill(0);
  fluid.v.fill(0);
}

/** 決まった種から作る乱数。読み込むたびに模様が変わらないよう、ページごとに固定する */
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** ページの作品の色（作品ページの article が持つ）。トップでは null */
function pageAccent(): RGB | null {
  const el = document.querySelector("[data-page-accent]");
  return el ? parseColor(el.getAttribute("data-page-accent") ?? "") : null;
}

/** 最初の模様に使う色。作品ページはその作品の色、トップは一覧に並ぶ作品の色を上から順に */
function seedAccents(): RGB[] {
  const own = pageAccent();
  if (own) return [own];
  const seen = new Set<string>();
  const out: RGB[] = [];
  for (const el of document.querySelectorAll('article[id^="work-"]')) {
    const v = getComputedStyle(el).getPropertyValue("--work-accent").trim().toLowerCase();
    const c = parseColor(v);
    if (c && !seen.has(v)) {
      seen.add(v);
      out.push(c);
    }
    if (out.length === 3) break;
  }
  return out;
}

export function FluidBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const api = useRef<{ onNavigate: (path: string) => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let { nx, ny, w, h } = gridSize();
    let fluid = new Fluid(nx, ny);
    let img = ctx.createImageData(nx, ny);
    canvas.width = nx;
    canvas.height = ny;

    const queue: Splat[] = [];
    let raf = 0;
    let quiet = 0;
    let lastInput = 0;

    const draw = () => fluid.draw(ctx, img);

    const frame = () => {
      raf = 0;
      while (queue.length) fluid.splat(queue.shift()!);
      const settling = performance.now() - lastInput > SETTLE_AFTER;
      fluid.step(true, settling ? SETTLE_DECAY : VEL_DECAY);
      draw();
      quiet = fluid.energy() < REST ? quiet + 1 : 0;
      // 少しの間静かなら止める（次の操作まで描かない）
      if (quiet < 12 && !document.hidden) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (reduce) return;
      lastInput = performance.now();
      quiet = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const toGrid = (px: number, py: number) => ({ x: (px / w) * nx, y: (py / h) * ny });

    const start = (path: string) => {
      fluid = new Fluid(nx, ny);
      seed(fluid, seedAccents(), mulberry32(hash(path)));
      draw();
    };
    start(window.location.pathname);

    api.current = {
      // ページを移ったら、その作品の色をひとかたまり流し込む
      onNavigate: (path) => {
        const accent = pageAccent();
        if (!accent || reduce) return;
        const rand = mulberry32(hash(path));
        for (let s = 0; s < 3; s++) {
          queue.push({
            x: nx * (0.2 + 0.6 * rand()),
            y: ny * (0.1 + 0.25 * rand()),
            dx: (rand() - 0.5) * 3,
            dy: 1.2 + rand(),
            color: accent,
            amount: 0.7,
            radius: Math.max(2.5, nx * 0.06),
          });
        }
        wake();
      },
    };

    if (reduce) return;

    let last: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      const g = toGrid(e.clientX, e.clientY);
      if (last) {
        const dx = g.x - last.x;
        const dy = g.y - last.y;
        const speed = Math.hypot(dx, dy);
        if (speed > 0.02) {
          const k = Math.min(1, 2.4 / speed);
          queue.push({
            x: g.x,
            y: g.y,
            dx: dx * 1.4 * k,
            dy: dy * 1.4 * k,
            color: accentOf(e.target),
            amount: Math.min(0.3, speed * 0.1),
            radius: Math.max(1.8, nx * 0.032),
          });
          wake();
        }
      }
      last = g;
    };

    // 押したところから輪が広がる（触ったときの反応）
    const onDown = (e: PointerEvent) => {
      const g = toGrid(e.clientX, e.clientY);
      const color = accentOf(e.target);
      const n = 8;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        queue.push({
          x: g.x + Math.cos(a) * 1.2,
          y: g.y + Math.sin(a) * 1.2,
          dx: Math.cos(a) * 1.8,
          dy: Math.sin(a) * 1.8,
          color,
          amount: 0.22,
          radius: Math.max(1.6, nx * 0.026),
        });
      }
      wake();
    };

    // スクロールは染料を足さず、流れだけを起こす
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (Math.abs(dy) < 1) return;
      const force = Math.max(-2.5, Math.min(2.5, -(dy / h) * ny * 0.5));
      const cx = last ? last.x : nx / 2;
      for (const fx of [-0.25, 0, 0.25]) {
        queue.push({
          x: cx + fx * nx,
          y: ny * 0.5,
          dx: 0,
          dy: force,
          color: null,
          amount: 0,
          radius: Math.max(3, nx * 0.08),
        });
      }
      wake();
    };

    const onLeave = () => {
      last = null;
    };

    const onResize = () => {
      const next = gridSize();
      w = next.w;
      h = next.h;
      if (next.nx === nx && next.ny === ny) return;
      ({ nx, ny } = next);
      canvas.width = nx;
      canvas.height = ny;
      img = ctx.createImageData(nx, ny);
      start(window.location.pathname);
    };

    const onVisible = () => {
      if (!document.hidden) wake();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
      api.current = null;
    };
  }, []);

  // 最初の描画は上の effect が済ませるので、2 回目以降の移動だけを拾う
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // 移動先の DOM（data-page-accent）が入ってから読む
    const id = requestAnimationFrame(() => api.current?.onNavigate(pathname));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="fluid-bg pointer-events-none fixed -inset-10 -z-10 h-[calc(100%+5rem)] w-[calc(100%+5rem)]"
    />
  );
}
