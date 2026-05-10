const STORAGE_KEY = 'dungeon_save';

function getDefaultSave() {
  return {
    version: 1,
    warrior: {
      level: 1,
      exp: 0,
      equipment: {
        weapon: null,
        helmet: null,
        armor: null,
        gloves: null,
        ring1: null,
        ring2: null,
        necklace: null,
      },
      highestFloor: 0,
    },
    mage: {
      level: 1,
      exp: 0,
      equipment: {
        weapon: null,
        helmet: null,
        armor: null,
        gloves: null,
        ring1: null,
        ring2: null,
        necklace: null,
      },
      highestFloor: 0,
    },
    currentHero: 'warrior',
    inventory: [],
    currency: { gold: 0, stones: 0 },
    completedLevels: [],
    floorProgress: {},  // { levelId: highestCompletedFloor, 0=未开始 }
    collections: [],
    lastSaveTime: Date.now(),
    offlineTime: Date.now(),
  };
}

function save(data) {
  data.lastSaveTime = Date.now();
  try {
    wx.setStorageSync(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('存档失败:', e);
    return false;
  }
}

function load() {
  try {
    const raw = wx.getStorageSync(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // 计算离线奖励
    if (data.offlineTime) {
      const now = Date.now();
      const offlineMs = now - data.offlineTime;
      data._offlineSeconds = Math.floor(offlineMs / 1000);
    }
    data.offlineTime = Date.now();
    save(data);
    return data;
  } catch (e) {
    console.error('读档失败:', e);
    return null;
  }
}

function initNewGame(heroClass) {
  const data = getDefaultSave();
  data.currentHero = heroClass || 'warrior';
  save(data);
  return data;
}

function clearSave() {
  try {
    wx.removeStorageSync(STORAGE_KEY);
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { save, load, initNewGame, clearSave, getDefaultSave };
