// Painted artwork. These are real paintings (generated, then cut out and sized) stored in
// public/art. When they load, they take the place of the code-drawn textures of the same
// name, so the scenes do not need to know which kind they are showing. Add `?classic` to the
// address to see the code-drawn art instead.
import Phaser from 'phaser';
import { bakePuppet, bakeDogPuppet } from './characters';

export const PAINTED_ON = !new URLSearchParams(location.search).has('classic') && !new URLSearchParams(location.search).has('pixel');

/** file in public/art -> the texture it replaces, and where it sits in that texture */
const SWAPS: { file: string; key: string; padLeft?: number }[] = [
  { file: 'ag_hoop', key: 'ag_hoop' },
  { file: 'ag_tunnel', key: 'ag_tunnel' },
  { file: 'ag_hurdle', key: 'ag_hurdle' },
  { file: 'ag_plank', key: 'ag_plank' },
  { file: 'ag_poles', key: 'ag_poles' },
  { file: 'ag_table', key: 'ag_table' },
  { file: 'ag_flag', key: 'ag_flag' },
  { file: 'ag_kit', key: 'ag_kit' },
  { file: 'ft_cushion', key: 'ft_cushion' },
  { file: 'ft_cushion2', key: 'ft_cushion2' },
  { file: 'ft_pillow', key: 'ft_pillow' },
  { file: 'ft_chair', key: 'ft_chair' },
  { file: 'ft_broom', key: 'ft_broom' },
  { file: 'ft_flashlight', key: 'ft_flashlight' },
  { file: 'ft_lights', key: 'ft_lights' },
  { file: 'ft_pile', key: 'ft_pile' },
  { file: 'ft_couch', key: 'ft_couch' },
  { file: 'ft_blanket_a', key: 'ft_blanket_a' },
  { file: 'ft_blanket_b', key: 'ft_blanket_b' },
  { file: 'tb_finish', key: 'tb_finish' },
  { file: 'ui_btn', key: 'ui_btn' },
  { file: 'ui_btn_pause', key: 'ui_btn_pause' },
  { file: 'ui_btn_sound', key: 'ui_btn_sound' },
  { file: 'ui_btn_mute', key: 'ui_btn_mute' },
  { file: 'ui_btn_full', key: 'ui_btn_full' },
  { file: 'ui_btn_jump', key: 'ui_btn_jump' },
  { file: 'ui_btn_act', key: 'ui_btn_act' },
  { file: 'ui_btn_heart', key: 'ui_btn_heart' },
  { file: 'ui_hand', key: 'ui_hand' },
  { file: 'ui_star', key: 'ui_star' },
  { file: 'arrow', key: 'arrow' },
  { file: 'pill', key: 'pill' },
  { file: 'ui_bubble', key: 'ui_bubble' },
  { file: 'panel', key: 'panel' },
  { file: 'card', key: 'card' },
  { file: 'slot', key: 'slot' },
  { file: 'ui_stick', key: 'ui_stick' },
  { file: 'ui_knob', key: 'ui_knob' },
  { file: 'ui_banner', key: 'ui_banner' },
  { file: 'ui_map', key: 'ui_map' },
  { file: 'tree', key: 'tree' },
  { file: 'house', key: 'house_back', padLeft: 101 },
  { file: 'wagon', key: 'wagon' },
  { file: 'sandbox', key: 'sandbox' },
  { file: 'box', key: 'box_rocket' },
  { file: 'tire', key: 'tire' },
  { file: 'dogbed', key: 'dogbed' },
  { file: 'sky', key: 'sky_day' },
  // kitchen and laundry mini games
  { file: 'pk_bg', key: 'pk_bg' },
  { file: 'sock_bg', key: 'sock_bg' },
  { file: 'pan', key: 'pan' },
  { file: 'pancake', key: 'pancake' },
  { file: 'plate', key: 'plate' },
  { file: 'big_basket', key: 'big_basket' },
  // pirate sea
  { file: 'sea_tile', key: 'sea_tile' },
  { file: 'isl_palm', key: 'isl_palm' },
  { file: 'isl_shell', key: 'isl_shell' },
  { file: 'isl_port', key: 'isl_port' },
  { file: 'isl_rock', key: 'isl_rock' },
  { file: 'ship_top', key: 'ship_top' },
  { file: 'pirate_top', key: 'pirate_top' },
  { file: 'bottle', key: 'bottle' },
  { file: 'ship_side', key: 'ship_side' },
  { file: 'pirate_side', key: 'pirate_side' },
  { file: 'teddy_captain', key: 'teddy_captain' },
  { file: 'sock_monkey', key: 'sock_monkey' },
  { file: 'battle_bg', key: 'battle_bg' },
  { file: 'port_bg', key: 'port_bg' },
  { file: 'g_coconut', key: 'g_coconut' },
  { file: 'g_shell', key: 'g_shell' },
  { file: 'g_cookie', key: 'g_cookie' },
  { file: 'g_coin', key: 'g_coin' },
  { file: 'upg_sail', key: 'upg_sail' },
  { file: 'upg_cannon', key: 'upg_cannon' },
  { file: 'pirate_mast', key: 'pirate_mast' },
  // cowboy world
  { file: 'desert_sky', key: 'desert_sky' },
  { file: 'buttes', key: 'buttes' },
  { file: 'sand', key: 'sand' },
  { file: 'cactus', key: 'cactus' },
  { file: 'cactus_small', key: 'cactus_small' },
  { file: 'tumbleweed', key: 'tumbleweed' },
  { file: 'hay', key: 'hay' },
  { file: 'cabin', key: 'cabin' },
  { file: 'pony', key: 'pony' },
  { file: 'campfire', key: 'campfire' },
  { file: 'mill_tower', key: 'mill_tower' },
  { file: 'mill_wheel', key: 'mill_wheel' },
  { file: 'wagon_west', key: 'wagon_west' },
  { file: 'trough', key: 'trough' },
  { file: 'boulder', key: 'boulder' },
  { file: 'rocking_horse', key: 'rocking_horse' },
  // space world
  { file: 'space_sky', key: 'space_sky' },
  { file: 'moon_ground', key: 'moon_ground' },
  { file: 'moon_a', key: 'moon_a' },
  { file: 'moon_b', key: 'moon_b' },
  { file: 'moon_c', key: 'moon_c' },
  { file: 'moon_s', key: 'moon_s' },
  { file: 'dream_rocket', key: 'dream_rocket' },
  { file: 'alien_rock', key: 'alien_rock' },
  { file: 'lantern', key: 'lantern' },
  { file: 'lantern_lit', key: 'lantern_lit' },
  // second batch: painted at exactly the size of the texture each replaces
  { file: 'sprinkler', key: 'sprinkler' },
  { file: 'bush', key: 'bush' },
  { file: 'gate', key: 'gate' },
  { file: 'flatrock', key: 'flatrock' },
  { file: 'mound', key: 'mound' },
  { file: 'pinwheel', key: 'pinwheel' },
  { file: 'teddy', key: 'teddy' },
  { file: 'fridge', key: 'fridge' },
  { file: 'stove', key: 'stove' },
  { file: 'table', key: 'table' },
  { file: 'chest', key: 'chest' },
  { file: 'bookstand', key: 'bookstand' },
  { file: 'basket', key: 'basket' },
  { file: 'sofa', key: 'sofa' },
  { file: 'lamp', key: 'lamp' },
  { file: 'plant', key: 'plant' },
  { file: 'vase_flowers', key: 'vase_flowers' },
  { file: 'frame', key: 'frame' },
  // third batch: the house shell, the boys' bedroom and the toy cars
  { file: 'house_floor', key: 'house_floor' },
  { file: 'house_wall', key: 'house_wall' },
  { file: 'house_wall_low', key: 'house_wall_low' },
  { file: 'window', key: 'window' },
  { file: 'window_dusk', key: 'window_dusk' },
  { file: 'rug', key: 'rug' },
  ...['box_closed', 'door_in', 'bunk', 'car_shelf', 'dresser', 'toybin', 'poster', 'playmat', 'race_bg', 'blocks', 'shelf', 'doorway',
    'hawk', 'jackrabbit', 'prairie_dog', 'train', 'longhorn', 'saloon', 'water_tower', 'coyote', 'ufo', 'rover', 'space_whale', 'crystals', 'satellite', 'moon_flower', 'alien_house',
    'bird', 'bird_fly', 'squirrel', 'bunny', 'kite', 'butterfly'].map((f) => ({ file: f, key: f })),
  ...['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'white', 'silver', 'fire', 'monster'].map((c) => ({ file: `car_${c}`, key: `col_car_${c}` })),
];
/** paintings used under their own names by the scenes */
const EXTRA = ['far', 'fence'];
/** painted animation sheets, laid out frame for frame like the code-drawn ones they replace */
const SHEETS = ['kid', 'toddler', 'dog', 'alien'];

declare const __ART_V__: string;
/** the boys who have a full set of painted parts in public/art/parts (found at build time) */
declare const __PUPPETS__: string[];
/** every painted part file in public/art/parts, outfits included */
declare const __PARTS__: string[];
const PUPPETS_ON = !new URLSearchParams(location.search).has('frames');

/** code-drawn textures that a loaded painting is about to replace */
export function paintedKeys(scene: Phaser.Scene): string[] {
  if (!PAINTED_ON) return [];
  const T = scene.textures;
  const keys = SWAPS.filter((s) => T.exists(`ai_${s.file}`)).map((s) => s.key);
  if (PUPPETS_ON && T.exists('ai_dog_body') && T.exists('ai_dog_head')) keys.push('dog', 'dog_space');
  for (const k of ['kid', 'toddler']) if (PUPPETS_ON && T.exists(`ai_${k}_torso`) && T.exists(`ai_${k}_head`)) keys.push(k);
  return keys;
}

export function preloadPainted(scene: Phaser.Scene) {
  if (!PAINTED_ON) return;
  for (const s of SWAPS) scene.load.image(`ai_${s.file}`, `art/${s.file}.webp?v=${__ART_V__}`);
  for (const f of [...EXTRA, ...SHEETS]) scene.load.image(`ai_${f}`, `art/${f}.webp?v=${__ART_V__}`);
  if (PUPPETS_ON && __PUPPETS__.length) for (const f of __PARTS__) scene.load.image(`ai_${f}`, `art/parts/${f}.webp?v=${__ART_V__}`);
}

/** swap the paintings in; returns the texture keys that must not be repainted by the brush pass */
export function applyPainted(scene: Phaser.Scene): string[] {
  const done: string[] = [];
  if (!PAINTED_ON) return done;
  const T = scene.textures;
  for (const s of SWAPS) {
    if (!T.exists(`ai_${s.file}`)) continue;
    const img = T.get(`ai_${s.file}`).getSourceImage() as HTMLImageElement;
    if (T.exists(s.key)) T.remove(s.key);
    const pad = s.padLeft || 0;
    const t = T.createCanvas(s.key, img.width + pad, img.height)!;
    t.getContext().drawImage(img, pad, 0);
    t.refresh();
    done.push(s.key);
  }
  // the space dog shares the painted dog until his space suit is painted
  for (const [k, from] of [...SHEETS.map((n) => [n, n]), ['dog_space', 'dog']]) {
    if (k === 'dog' && PUPPETS_ON && bakeDogPuppet(scene)) {
      done.push('dog', 'dog_space', 'dog_cowboy', 'dog_pirate');
      scene.game.registry.set('paintedDog', true);
      continue;
    }
    if (k === 'dog_space' && done.includes('dog_space')) continue;
    if ((k === 'kid' || k === 'toddler') && PUPPETS_ON && bakePuppet(scene, k)) {
      done.push(k);
      continue;
    }
    if (!T.exists(`ai_${from}`) || !T.exists(k)) continue;
    const img = T.get(`ai_${from}`).getSourceImage() as HTMLImageElement;
    const t = T.get(k) as Phaser.Textures.CanvasTexture;
    if (img.width !== t.width || img.height !== t.height) continue;
    t.getContext().clearRect(0, 0, t.width, t.height);
    t.getContext().drawImage(img, 0, 0);
    t.refresh();
    done.push(k);
    if (k === 'dog') scene.game.registry.set('paintedDog', true);
  }
  if (T.exists('ai_desert_sky') && T.exists('mesas')) {
    // the painted sunset has its own far mesas
    const m = T.get('mesas') as Phaser.Textures.CanvasTexture;
    m.getContext().clearRect(0, 0, m.width, m.height);
    m.refresh();
    done.push('mesas');
  }
  if (T.exists('ai_space_sky') && T.exists('space_far')) {
    // the painted space sky has its own planets
    const m = T.get('space_far') as Phaser.Textures.CanvasTexture;
    m.getContext().clearRect(0, 0, m.width, m.height);
    m.refresh();
    done.push('space_far');
  }
  if (T.exists('ai_house') && T.exists('door')) {
    // the painted house has its own door
    T.remove('door');
    T.createCanvas('door', 8, 8)!.refresh();
    done.push('door');
  }
  if (T.exists('ai_fence')) {
    // lawn that carries on below the fence painting: its bottom rows, stretched
    const img = T.get('ai_fence').getSourceImage() as HTMLImageElement;
    const t = T.createCanvas('ai_lawn', img.width, 300)!;
    const lc = t.getContext();
    lc.filter = 'blur(6px)';
    lc.drawImage(img, 0, img.height - 30, img.width, 28, -10, -10, img.width + 20, 320);
    lc.filter = 'none';
    // fade the top edge so it melts into the painted lawn above it
    const fade = lc.createLinearGradient(0, 0, 0, 300);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.22, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    lc.globalCompositeOperation = 'destination-in';
    lc.fillStyle = fade;
    lc.fillRect(0, 0, img.width, 300);
    lc.globalCompositeOperation = 'source-over';
    t.refresh();
  }
  scene.game.registry.set('painted', T.exists('ai_far') && T.exists('ai_fence'));
  return done;
}

/** lay one painting end to end, flipping every other copy so the joins always match */
export function mirrorStrip(scene: Phaser.Scene, key: string, x0: number, x1: number, topY: number, depth: number, sf = 1, scale = 1, flip = true) {
  const w = (scene.textures.get(key).getSourceImage() as HTMLImageElement).width * scale - 1;
  const out: Phaser.GameObjects.Image[] = [];
  let i = 0;
  for (let x = x0; x < x1; x += w, i++) out.push(scene.add.image(x + w / 2, topY, key).setOrigin(0.5, 0).setScale(scale).setFlipX(flip && i % 2 === 1).setScrollFactor(sf, 1).setDepth(depth));
  return out;
}
