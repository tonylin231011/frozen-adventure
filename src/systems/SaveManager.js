import { STORAGE_KEY } from '../config.js';

const DEFAULT_SAVE = () => ({
  version: 1,
  unlocked: [1],
  completed: [],
  bestCrystals: {},
  bestSnowflakes: {},
  settings: {
    music: true,
    sfx: true,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    assist: true, // 辅助模式：更宽的跳跃宽容度 / 更明显的提示
    shake: true,
  },
  updatedAt: 0,
});

class SaveManagerClass {
  constructor() {
    this.data = DEFAULT_SAVE();
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.data = this._merge(DEFAULT_SAVE(), parsed);
      }
    } catch (e) {
      console.warn('[save] 读取存档失败，使用默认存档', e);
      this.data = DEFAULT_SAVE();
    }
    return this.data;
  }

  _merge(base, patch) {
    const out = { ...base };
    for (const k of Object.keys(patch || {})) {
      const v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') {
        out[k] = this._merge(base[k], v);
      } else if (v !== undefined) {
        out[k] = v;
      }
    }
    return out;
  }

  save() {
    this.data.updatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('[save] 写入存档失败', e);
    }
  }

  reset() {
    this.data = DEFAULT_SAVE();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  get settings() {
    return this.data.settings;
  }

  setSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  isUnlocked(levelId) {
    return this.data.unlocked.includes(levelId);
  }

  isCompleted(levelId) {
    return this.data.completed.includes(levelId);
  }

  unlock(levelId) {
    if (!this.data.unlocked.includes(levelId)) {
      this.data.unlocked.push(levelId);
      this.data.unlocked.sort((a, b) => a - b);
      this.save();
    }
  }

  completeLevel(levelId, stats = {}) {
    if (!this.data.completed.includes(levelId)) this.data.completed.push(levelId);
    const crystals = stats.crystals || 0;
    const snowflakes = stats.snowflakes || 0;
    this.data.bestCrystals[levelId] = Math.max(this.data.bestCrystals[levelId] || 0, crystals);
    this.data.bestSnowflakes[levelId] = Math.max(this.data.bestSnowflakes[levelId] || 0, snowflakes);
    this.unlock(Math.min(levelId + 1, 5));
    this.save();
  }

  /** 是否有任何进度（用于「继续游戏」） */
  hasProgress() {
    return this.data.completed.length > 0 || this.data.unlocked.length > 1;
  }

  progressLevel() {
    const done = this.data.completed;
    if (!done.length) return 1;
    return Math.min(5, Math.max(...done) + 1);
  }
}

export const SaveManager = new SaveManagerClass();
export default SaveManager;
