// Progress saved to localStorage (collectibles, stars, stickers, discovered props).
import { Difficulty } from '../config/worlds';

const KEY = 'out-you-go-save-v1';

export interface SaveData {
  collected: Record<string, boolean>;
  stars: Record<string, Partial<Record<Difficulty, number>>>;
  stickers: Record<string, boolean>;
  props: Record<string, boolean>;
  spaceStars: number[];
  flags: Record<string, boolean>;
  /** highest level unlocked in each house mini game */
  levels: Record<string, number>;
  muted: boolean;
  /** the pocket item ready in the kids' hand */
  item: string;
}

const fresh = (): SaveData => ({ collected: {}, stars: {}, stickers: {}, props: {}, spaceStars: [], flags: {}, levels: {}, muted: false, item: 'bubbles' });

class SaveStore {
  data: SaveData = fresh();
  /** ids found since the page loaded, for the end-of-day card */
  today: string[] = [];

  load() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) this.data = { ...fresh(), ...JSON.parse(raw) };
    } catch {
      /* storage can be unavailable (private mode, sandboxed frames): play without saving */
    }
  }
  private write() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* ignore */
    }
  }
  reset() {
    this.data = fresh();
    this.today = [];
    this.write();
  }
  setItem(id: string) {
    this.data.item = id;
    this.write();
  }
  has(id: string) {
    return !!this.data.collected[id];
  }
  /** returns true when the collectible is new */
  collect(id: string) {
    if (this.data.collected[id]) return false;
    this.data.collected[id] = true;
    this.today.push(id);
    this.write();
    return true;
  }
  level(game: string) {
    return this.data.levels?.[game] || 1;
  }
  /** unlock the next level; returns the level now available */
  levelUp(game: string, from: number, max: number) {
    if (!this.data.levels) this.data.levels = {};
    const next = Math.min(max, Math.max(this.level(game), from + 1));
    this.data.levels[game] = next;
    this.write();
    return next;
  }
  count() {
    return Object.keys(this.data.collected).length;
  }
  sticker(id: string) {
    if (this.data.stickers[id]) return false;
    this.data.stickers[id] = true;
    this.write();
    return true;
  }
  hasSticker(id: string) {
    return !!this.data.stickers[id];
  }
  setStars(challenge: string, diff: Difficulty, n: number) {
    const cur = this.data.stars[challenge] || (this.data.stars[challenge] = {});
    if ((cur[diff] || 0) < n) {
      cur[diff] = n;
      this.write();
    }
  }
  getStars(challenge: string, diff: Difficulty) {
    return this.data.stars[challenge]?.[diff] || 0;
  }
  flag(name: string) {
    return !!this.data.flags[name];
  }
  setFlag(name: string, v = true) {
    this.data.flags[name] = v;
    this.write();
  }
  prop(id: string) {
    return !!this.data.props[id];
  }
  setProp(id: string) {
    this.data.props[id] = true;
    this.write();
  }
  addSpaceStar(i: number) {
    if (!this.data.spaceStars.includes(i)) {
      this.data.spaceStars.push(i);
      this.write();
    }
  }
  setMuted(m: boolean) {
    this.data.muted = m;
    this.write();
  }
}

export const Save = new SaveStore();
