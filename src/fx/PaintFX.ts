// The painting pass: a post effect on each world camera that turns the finished frame,
// lighting included, into paint. A Kuwahara filter merges flat areas into dabs while keeping
// edges, the dabs are nudged along a slow brush direction so they read as strokes, and a
// canvas weave and a warm/cool split (warm lights, cool shadows) tie the colours together.
// The UI scene has its own camera, so text and buttons stay crisp.
import Phaser from 'phaser';

const FRAG = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uRes;
uniform float uAmount;
uniform vec3 uF0;
uniform vec3 uF1;
varying vec2 outTexCoord;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 px = 1.0 / uRes;
  vec2 uv = outTexCoord;
  // the kids are the focal point: the painting tightens up around them so faces stay clear
  vec2 sp0 = uv * uRes;
  float focus = min(smoothstep(uF0.z * 0.45, uF0.z, distance(sp0, uF0.xy)), smoothstep(uF1.z * 0.45, uF1.z, distance(sp0, uF1.xy)));
  float amt = uAmount * 0.6 * mix(0.3, 1.0, focus);
  // brush direction drifts slowly across the canvas; dabs are stretched along it
  float ang = noise(uv * uRes / 180.0) * 3.14159 - 0.6;
  vec2 dirA = vec2(cos(ang), sin(ang)) * px * 1.2 * mix(0.4, 1.0, focus);
  vec2 dirB = vec2(-sin(ang), cos(ang)) * px * 0.7 * mix(0.4, 1.0, focus);
  vec3 m0 = vec3(0.0); vec3 m1 = vec3(0.0); vec3 m2 = vec3(0.0); vec3 m3 = vec3(0.0);
  vec3 s0 = vec3(0.0); vec3 s1 = vec3(0.0); vec3 s2 = vec3(0.0); vec3 s3 = vec3(0.0);
  for (int j = 0; j <= 3; j++) {
    for (int i = 0; i <= 3; i++) {
      vec2 a = dirA * float(i);
      vec2 b = dirB * float(j);
      vec3 c;
      c = texture2D(uMainSampler, uv - a - b).rgb; m0 += c; s0 += c * c;
      c = texture2D(uMainSampler, uv + a - b).rgb; m1 += c; s1 += c * c;
      c = texture2D(uMainSampler, uv - a + b).rgb; m2 += c; s2 += c * c;
      c = texture2D(uMainSampler, uv + a + b).rgb; m3 += c; s3 += c * c;
    }
  }
  float n = 16.0;
  m0 /= n; m1 /= n; m2 /= n; m3 /= n;
  float v0 = dot(s0 / n - m0 * m0, vec3(1.0));
  float v1 = dot(s1 / n - m1 * m1, vec3(1.0));
  float v2 = dot(s2 / n - m2 * m2, vec3(1.0));
  float v3 = dot(s3 / n - m3 * m3, vec3(1.0));
  vec3 col = m0; float best = v0;
  if (v1 < best) { best = v1; col = m1; }
  if (v2 < best) { best = v2; col = m2; }
  if (v3 < best) { best = v3; col = m3; }
  vec3 orig = texture2D(uMainSampler, uv).rgb;
  col = mix(orig, col, amt);

  // warm lights, cool shadows
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col += (vec3(0.035, 0.018, -0.02) * smoothstep(0.45, 0.95, lum) + vec3(-0.012, -0.004, 0.03) * (1.0 - smoothstep(0.05, 0.45, lum))) * uAmount;

  // richer paint: deepen the colours and stretch light against dark so nothing looks faded
  float l2 = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l2), col, 1.0 + 0.16 * uAmount);
  col = (col - 0.5) * (1.0 + 0.07 * uAmount) + 0.5 - 0.008 * uAmount;
  col = clamp(col, 0.0, 1.0);

  // canvas weave and a faint bristle grain
  vec2 sp = uv * uRes;
  float weave = (sin(sp.x * 1.9) * sin(sp.y * 1.9)) * 0.5 + 0.5;
  float grain = noise(sp * vec2(0.9, 0.12) + ang) - 0.5;
  col *= 1.0 + ((weave - 0.5) * 0.05 + grain * 0.08) * uAmount;
  gl_FragColor = vec4(col, 1.0);
}
`;

export class PaintFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  amount = 1;
  /** focus circles in screen pixels from the top left: x, y, radius (radius 0 = none) */
  f0 = [0, 0, 0];
  f1 = [0, 0, 0];
  constructor(game: Phaser.Game) {
    super({ game, name: 'PaintFX', fragShader: FRAG });
  }
  onPreRender() {
    this.set2f('uRes', this.renderer.width, this.renderer.height);
    this.set1f('uAmount', this.amount);
    const h = this.renderer.height;
    const k = h / 720;
    this.set3f('uF0', this.f0[0] * k, h - this.f0[1] * k, this.f0[2] * k);
    this.set3f('uF1', this.f1[0] * k, h - this.f1[1] * k, this.f1[2] * k);
  }
}

/** register once at game start (WebGL only) */
export function registerPaintFX(game: Phaser.Game) {
  const r = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
  if (r && r.type === Phaser.WEBGL && r.pipelines) r.pipelines.addPostPipeline('PaintFX', PaintFX);
}

/** put the painting pass on a scene's main camera, unless the device is slow or it is off */
export function paintCamera(scene: Phaser.Scene) {
  if (scene.game.renderer.type !== Phaser.WEBGL) return;
  if (scene.game.registry.get('lowfx') || scene.game.registry.get('nopaint')) return;
  scene.cameras.main.setPostPipeline('PaintFX');
}

/** keep the painting's focus on the two kids */
export function paintFocus(scene: Phaser.Scene, a?: { x: number; y: number }, b?: { x: number; y: number }) {
  const p = scene.cameras.main.getPostPipeline?.('PaintFX') as PaintFX | PaintFX[] | undefined;
  const fx = Array.isArray(p) ? p[0] : p;
  if (!fx) return;
  const cam = scene.cameras.main;
  const z = cam.zoom;
  const to = (o: { x: number; y: number } | undefined, out: number[], rad: number) => {
    if (!o) return (out[2] = 0);
    out[0] = (o.x - cam.scrollX - 640) * z + 640;
    out[1] = (o.y - 70 - cam.scrollY - 360) * z + 360;
    out[2] = rad * z;
  };
  to(a, fx.f0, 150);
  to(b, fx.f1, 120);
}
