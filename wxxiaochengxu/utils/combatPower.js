const config = require('./config');
const equipment = require('./equipment');

/**
 * 获取英雄总属性（基础 + 装备 + 等级成长）
 */
function getHeroTotalStats(heroData, heroConfig) {
  if (!heroData || !heroConfig) return { hp: 0, atk: 0, def: 0, atkSpeed: 0, critRate: 0, critDmg: 0 };

  const level = heroData.level || 1;
  const base = heroConfig.base;
  const growth = heroConfig.growth;

  // 基础 + 成长
  let stats = {
    hp:       base.hp       + growth.hp  * (level - 1),
    atk:      base.atk      + growth.atk * (level - 1),
    def:      base.def      + growth.def * (level - 1),
    atkSpeed: base.atkSpeed,
    critRate: base.critRate,
    critDmg:  base.critDmg,
  };

  // 装备加成
  const equipData = heroData.equipment || {};
  for (const slotKey of config.SLOT_KEYS) {
    const eq = equipData[slotKey];
    if (!eq) continue;
    const eqStats = equipment.getEquipTotalStats(eq);
    const eqKeys = Object.keys(eqStats);
    for (let ki = 0; ki < eqKeys.length; ki++) {
      const key = eqKeys[ki];
      const val = eqStats[key];
      if (stats[key] !== undefined) {
        stats[key] += val;
      }
    }
  }

  return stats;
}

/**
 * 计算战斗力
 */
function calculateCombatPower(heroData, heroConfig) {
  const s = getHeroTotalStats(heroData, heroConfig);
  return Math.floor(
    s.atk * 2 +
    s.hp * 0.5 +
    s.def * 1.5 +
    (s.critRate || 0) * 10 +
    (s.critDmg || 0) * 3 +
    (s.atkSpeed || 0) * 20
  );
}

module.exports = { getHeroTotalStats, calculateCombatPower };
