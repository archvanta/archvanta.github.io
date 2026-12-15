import { useEffect, useRef } from 'react';

const SRC = `${import.meta.env.BASE_URL}images/amin-cutout-studio.webp`;
const PAPER = '#F8F5EF';
const INK = '#151413';
const ORANGE = '#F25C14';

let imagePromise: Promise<HTMLImageElement> | null = null;
function loadPortrait(): Promise<HTMLImageElement> {
  imagePromise ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imagePromise = null;
      reject(new Error('portrait failed to load'));
    };
    img.src = SRC;
  });
  return imagePromise;
}

interface Dot {
  x: number;
  y: number;
  r: number;
  orange: boolean;
  k: number;
}

const smooth = (a: number, b: number, v: number) => {
  const x = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** Builds the two screens (ink: shadows, hair, shirt; orange: mid tones, skin, off register). */
function buildDots(data: Uint8ClampedArray, W: number, H: number, pitch: number, dpr: number): Dot[] {
  const dots: Dot[] = [];
  const diag = Math.hypot(W, H);
  const lattice = (angle: number, orange: boolean, ox: number, oy: number) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (let u = -diag; u < diag; u += pitch) {
      for (let v = -diag; v < diag; v += pitch) {
        const x = W / 2 + u * c - v * s;
        const y = H / 2 + u * s + v * c;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = ((y | 0) * W + (x | 0)) * 4;
        if (data[i + 3]! < 128) continue;
        const lum = (0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!) / 255;
        const d = orange
          ? Math.max(0, Math.min(1, (0.9 - lum) / 0.55)) * 0.78
          : Math.max(0, Math.min(1, (0.66 - lum) / 0.58));
        if (d < 0.04) continue;
        dots.push({ x: x + ox, y: y + oy, r: pitch * 0.5 * Math.sqrt(d) * 1.12, orange, k: y / H });
      }
    }
    void dpr;
  };
  lattice(Math.PI / 12, true, -1.6 * dpr, 1.6 * dpr);
  lattice(Math.PI / 4, false, 0, 0);
  return dots;
}

/**
 * Two-colour halftone print of the portrait, drawn on a canvas. With `animate` the dots resolve
 * from the head down once (about 1.9 s); otherwise, and under reduced motion, it paints at rest.
 */
export function Halftone({
  crop,
  cell,
  label,
  animate = false,
  className,
}: {
  crop: [number, number, number, number];
  cell: number;
  label: string;
  animate?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let alive = true;
    let raf = 0;
    let startTimer = 0;
    let resizeTimer = 0;
    let dots: Dot[] = [];
    let sil: HTMLCanvasElement | null = null;
    let W = 0;
    let H = 0;
    let img: HTMLImageElement;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      if (!sil) return;
      ctx.globalAlpha = smooth(0, 0.25, t);
      ctx.drawImage(sil, 0, 0);
      ctx.globalAlpha = 1;
      for (const orange of [true, false]) {
        ctx.fillStyle = orange ? ORANGE : INK;
        ctx.beginPath();
        for (const p of dots) {
          if (p.orange !== orange) continue;
          const r = p.r * smooth(0, 1, t * 1.7 - p.k * 0.7 - (orange ? 0.08 : 0));
          if (r < 0.25) continue;
          ctx.moveTo(p.x + r, p.y);
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const build = () => {
      const sx = crop[0] * img.naturalWidth;
      const sy = crop[1] * img.naturalHeight;
      const sw = crop[2] * img.naturalWidth;
      const sh = crop[3] * img.naturalHeight;
      cv.style.aspectRatio = `${sw} / ${sh}`;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = cv.clientWidth || 300;
      W = Math.round(cw * dpr);
      H = Math.round((cw * sh) / sw * dpr);
      cv.width = W;
      cv.height = H;
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const o = off.getContext('2d', { willReadFrequently: true });
      if (!o) return;
      o.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      const data = o.getImageData(0, 0, W, H).data;
      // Paper silhouette under the dots so the cut-out hides what is behind it.
      sil = document.createElement('canvas');
      sil.width = W;
      sil.height = H;
      const s = sil.getContext('2d');
      if (s) {
        s.drawImage(off, 0, 0);
        s.globalCompositeOperation = 'source-in';
        s.fillStyle = PAPER;
        s.fillRect(0, 0, W, H);
      }
      dots = buildDots(data, W, H, cell * dpr, dpr);
    };

    loadPortrait()
      .then((loaded) => {
        if (!alive) return;
        img = loaded;
        build();
        if (animate && !reduce) {
          draw(0);
          startTimer = window.setTimeout(() => {
            const t0 = performance.now();
            const frame = (now: number) => {
              const t = Math.min(1, (now - t0) / 1900);
              draw(t);
              if (t < 1 && alive) raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
          }, 450);
        } else draw(1);
      })
      .catch(() => {
        /* the page reads fine without the portrait */
      });

    let lastWidth = cv.clientWidth;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      if (Math.abs(cv.clientWidth - lastWidth) < 2) return;
      lastWidth = cv.clientWidth;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (!img || !alive) return;
        build();
        draw(1);
      }, 180);
    }) : null;
    ro?.observe(cv);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(startTimer);
      window.clearTimeout(resizeTimer);
      ro?.disconnect();
    };
  }, [crop, cell, animate]);

  return <canvas ref={ref} className={className} role="img" aria-label={label} />;
}
