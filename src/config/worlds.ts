// Data-driven worlds and challenges. To add a world: add an entry here, build its
// scene (extend PlayScene), register the scene in main.ts, and flip `available`.

export type Difficulty = 'easy' | 'normal' | 'tricky' | 'expert';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'tricky', 'expert'];
export const DIFFICULTY_INFO: Record<Difficulty, { label: string; blurb: string; color: string }> = {
  easy: { label: 'Easy', blurb: 'No timer. Nice and slow.', color: '#9db08a' },
  normal: { label: 'Normal', blurb: 'A relaxed timer.', color: '#e2b46a' },
  tricky: { label: 'Tricky', blurb: 'Faster and tighter, with bonus finds.', color: '#d98f8f' },
  expert: { label: 'Expert', blurb: 'For grown-ups. Good luck!', color: '#8f7fb8' },
};

export interface WorldDef {
  id: string;
  name: string;
  scene: string;
  /** imagination prop hidden in the yard */
  prop: { texture: string; name: string };
  sticker: string;
  dogCostume: string;
  challenges: string[];
  available: boolean;
}

export const WORLDS: WorldDef[] = [
  { id: 'space', name: 'Space', scene: 'Space', prop: { texture: 'box_rocket', name: 'Cardboard Rocket' }, sticker: 'space', dogCostume: 'space', challenges: ['meteor', 'rings'], available: true },
  { id: 'cowboy', name: 'Cowboy', scene: 'Cowboy', prop: { texture: 'broom_horse', name: 'Broomstick Horse' }, sticker: 'cowboy', dogCostume: 'cowboy', challenges: ['lasso', 'horserace'], available: false },
  { id: 'racecar', name: 'Racecar', scene: 'Racecar', prop: { texture: 'basket_kart', name: 'Laundry Basket Go-Kart' }, sticker: 'racecar', dogCostume: 'racecar', challenges: ['lap', 'pitstop'], available: false },
];

export interface ChallengeDef {
  id: string;
  name: string;
  scene: string;
  world: string;
  blurb: string;
  /** special collectible unlocked by a gold result */
  goldReward: string;
  /** bonus collectible available on Tricky */
  trickyBonus?: string;
}

export const CHALLENGES: Record<string, ChallengeDef> = {
  meteor: { id: 'meteor', name: 'Meteor Dodge', scene: 'MeteorDodge', world: 'space', blurb: 'Fluffy meteors are drifting down. Wiggle out of the way!', goldReward: 'meteornugget', trickyBonus: 'stardust' },
  rings: { id: 'rings', name: 'Ring Race', scene: 'RingRace', world: 'space', blurb: 'Fly the cardboard rocket through every ring.', goldReward: 'ringcharm', trickyBonus: 'stardust' },
};

export const MEDAL_NAMES = ['', 'Bronze', 'Silver', 'Gold'];
