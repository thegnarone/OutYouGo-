// Brushwork. Every texture is first drawn as clean shapes, then repainted here the way a
// painter would: a few thousand loaded brush strokes, big ones first to block in the colour
// and smaller ones on top where there is detail. Each stroke picks up the colour underneath
// it, varies it a little (broken colour), follows the form instead of crossing edges, and has
// a lit ridge and a shadowed side so the paint looks thick. The result reads as oil on canvas
// instead of flat shapes placed on a background.

/** tiny deterministic random so the painting is the same every time */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export interface BrushOpts {
  /** biggest brush width in pixels; each later layer halves it */
  size: number;
  layers?: number;
  /** how much each stroke's colour wanders from what is underneath, 0..1 */
  vary?: number;
  /** strength of the thick-paint ridge on each stroke */
  impasto?: number;
  /** general direction the brush moves in flat areas, radians */
  flow?: number;
  seed?: number;
  /** how much the stroke direction wanders in flat areas (0 = all one way) */
  wobble?: number;
}

export function brushPaint(cv: HTMLCanvasElement, o: BrushOpts) {
  const W = cv.width;
  const H = cv.height;
  if (W < 12 || H < 12) return;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const src = ctx.getImageData(0, 0, W, H).data;
  const rnd = rng((o.seed || 7) * 7919 + W * 31 + H);
  // a quarter-size brightness map gives the direction of the forms (strokes run along edges)
  const Q = 4;
  const qw = Math.ceil(W / Q);
  const qh = Math.ceil(H / Q);
  const lum = new Float32Array(qw * qh);
  for (let y = 0; y < qh; y++) {
    for (let x = 0; x < qw; x++) {
      const i = (Math.min(H - 1, y * Q + 1) * W + Math.min(W - 1, x * Q + 1)) * 4;
      const a = src[i + 3] / 255;
      lum[y * qw + x] = (src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11) * a + 128 * (1 - a);
    }
  }
  const L = (x: number, y: number) => lum[Math.max(0, Math.min(qh - 1, y)) * qw + Math.max(0, Math.min(qw - 1, x))];
  const keep = document.createElement('canvas');
  keep.width = W;
  keep.height = H;
  keep.getContext('2d')!.drawImage(cv, 0, 0);

  const layers = o.layers ?? 3;
  const vary = o.vary ?? 0.06;
  const imp = o.impasto ?? 0.12;
  const flow = o.flow ?? -0.5;
  const wob = o.wobble ?? 0.7;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.lineCap = 'round';
  for (let layer = 0; layer < layers; layer++) {
    const r = Math.max(1.6, o.size / Math.pow(2, layer));
    const step = Math.max(2, r * 0.9);
    for (let gy = 0; gy < H + step; gy += step) {
      for (let gx = 0; gx < W + step; gx += step) {
        const x = Math.min(W - 1, Math.max(0, Math.round(gx + (rnd() - 0.5) * step)));
        const y = Math.min(H - 1, Math.max(0, Math.round(gy + (rnd() - 0.5) * step)));
        const i = (y * W + x) * 4;
        const a = src[i + 3];
        if (a < 60) continue;
        const qx = Math.floor(x / Q);
        const qy = Math.floor(y / Q);
        const dx = L(qx + 1, qy) - L(qx - 1, qy);
        const dy = L(qx, qy + 1) - L(qx, qy - 1);
        const mag = Math.hypot(dx, dy);
        // small brushes only go where there is something to describe
        if (layer > 0 && mag < (layer === 1 ? 5 : 11)) continue;
        // along the edge where there is one, otherwise with the general sweep of the picture
        let ang = mag > 6 ? Math.atan2(dy, dx) + Math.PI / 2 : flow + Math.sin(x * 0.011 + y * 0.007) * wob;
        ang += (rnd() - 0.5) * (mag > 6 ? 0.5 : wob * 0.7);
        let len = r * (1.2 + rnd() * 1.8);
        const cx = Math.cos(ang);
        const sy = Math.sin(ang);
        // a stroke stops where the colour under it changes, so shapes keep their edges
        const R0 = src[i];
        const G0 = src[i + 1];
        const B0 = src[i + 2];
        const far = (d: number) => {
          const px = Math.round(x + cx * d);
          const py = Math.round(y + sy * d);
          if (px < 0 || py < 0 || px >= W || py >= H) return true;
          const j = (py * W + px) * 4;
          return src[j + 3] < 60 || Math.abs(src[j] - R0) + Math.abs(src[j + 1] - G0) + Math.abs(src[j + 2] - B0) > 46;
        };
        let f = len;
        let b = len;
        while (f > 1 && far(f)) f *= 0.5;
        while (b > 1 && far(-b)) b *= 0.5;
        if (f + b < r * 0.5) len = 0;
        // broken colour: lighter or darker, and a touch warmer or cooler
        const v = 1 + (rnd() - 0.5) * 2 * vary;
        const t = (rnd() - 0.5) * 255 * vary * 0.6;
        const cr = Math.max(0, Math.min(255, R0 * v + t)) | 0;
        const cg = Math.max(0, Math.min(255, G0 * v)) | 0;
        const cb = Math.max(0, Math.min(255, B0 * v - t)) | 0;
        const x0 = x - cx * b;
        const y0 = y - sy * b;
        const x1 = x + cx * f;
        const y1 = y + sy * f;
        // a slight bend, like a wrist turning
        const bend = (rnd() - 0.5) * r * 0.7;
        const mx = (x0 + x1) / 2 - sy * bend;
        const my = (y0 + y1) / 2 + cx * bend;
        const path = (ox: number, oy: number) => {
          ctx.beginPath();
          ctx.moveTo(x0 + ox, y0 + oy);
          ctx.quadraticCurveTo(mx + ox, my + oy, x1 + ox + 0.01, y1 + oy + 0.01);
          ctx.stroke();
        };
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = r;
        ctx.strokeStyle = `rgb(${cr},${cg},${cb})`;
        path(0, 0);
        if (imp > 0 && r >= 3 && rnd() < 0.45) {
          // thick paint: light catches the upper edge of the stroke, shadow sits under it
          ctx.lineWidth = Math.max(0.8, r * 0.16);
          ctx.globalAlpha = imp * 1.5;
          ctx.strokeStyle = '#fff6e0';
          path(-r * 0.3, -r * 0.34);
          ctx.strokeStyle = '#2a2038';
          ctx.globalAlpha = imp * 1.35;
          path(r * 0.3, r * 0.36);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  // keep the original outline of the shape so everything stays readable
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(keep, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
}
