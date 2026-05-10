const config = require('./config');
const combatPower = require('./combatPower');

/**
 * 计算普攻伤害
 */
function calcNormalDamage(atk, def) {
  const dmg = Math.max(config.COMBAT.minDamage, atk - def * config.COMBAT.defPenetrationNormal);
  return Math.floor(dmg);
}

/**
 * 计算技能伤害
 */
function calcSkillDamage(atk, def, multiplier) {
  const dmg = Math.max(config.COMBAT.minDamage, atk * multiplier - def * config.COMBAT.defPenetrationSkill);
  return Math.floor(dmg);
}

/**
 * 判断是否暴击
 */
function isCrit(critRate) {
  return Math.random() * 100 < critRate;
}

/**
 * 判断是否闪避
 */
function isDodge(dodgeRate) {
  return Math.random() * 100 < (dodgeRate || config.COMBAT.dodgeChance);
}

/**
 * 计算最终伤害（含暴击）
 */
function calcFinalDamage(baseDamage, critRate, critDmg) {
  if (isCrit(critRate)) {
    return {
      damage: Math.floor(baseDamage * (critDmg || config.COMBAT.critMultiplier) / 100),
      crit: true,
    };
  }
  return { damage: baseDamage, crit: false };
}

/**
 * 获取英雄战斗属性
 */
function getHeroBattleStats(heroData, heroConfig, buffs) {
  let stats = combatPower.getHeroTotalStats(heroData, heroConfig);

  // 应用临时增益
  if (buffs && buffs.length > 0) {
    stats = { ...stats };
    for (const buff of buffs) {
      if (buff.isPercent) {
        stats[buff.stat] = Math.floor(stats[buff.stat] * (1 + buff.value / 100));
      } else {
        stats[buff.stat] = (stats[buff.stat] || 0) + buff.value;
      }
    }
  }

  return {
    name: heroConfig.name,
    hp: stats.hp,
    maxHp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    atkSpeed: stats.atkSpeed,
    critRate: stats.critRate,
    critDmg: stats.critDmg,
    dodge: stats.dodge || 0,
    lifesteal: stats.lifesteal || 0,
    hpRegen: stats.hpRegen || 0,
    fireDmg: stats.fireDmg || 0,
    iceDmg: stats.iceDmg || 0,
    killHeal: stats.killHeal || 0,
    rageOnHit: stats.rageOnHit || 0,
    manaOnHit: stats.manaOnHit || 0,
  };
}

/**
 * 获取怪物战斗属性（根据楼层缩放）
 */
function getMonsterBattleStats(monsterConfig, floor) {
  const floorScale = 1 + Math.floor((floor - 1) / 5) * 0.3;
  return {
    id: monsterConfig.id,
    name: monsterConfig.name,
    hp: Math.floor(monsterConfig.hp * floorScale),
    maxHp: Math.floor(monsterConfig.hp * floorScale),
    atk: Math.floor(monsterConfig.atk * floorScale),
    def: Math.floor(monsterConfig.def * floorScale),
    atkSpeed: monsterConfig.atkSpeed,
    critRate: 3,
    critDmg: 150,
    exp: Math.floor(monsterConfig.exp * floorScale),
    gold: Math.floor(monsterConfig.gold * floorScale),
    isBoss: false,
    burnTimer: 0,
    burnDamage: 0,
    freezeTimer: 0,
  };
}

/**
 * 获取BOSS战斗属性
 */
function getBossBattleStats(bossConfig, floor) {
  const floorScale = 1 + Math.floor((floor - 1) / 5) * 0.3;
  return {
    id: bossConfig.id,
    name: bossConfig.name,
    hp: Math.floor(bossConfig.hp * floorScale),
    maxHp: Math.floor(bossConfig.hp * floorScale),
    atk: Math.floor(bossConfig.atk * floorScale),
    def: Math.floor(bossConfig.def * floorScale),
    atkSpeed: bossConfig.atkSpeed,
    critRate: 5,
    critDmg: 180,
    exp: Math.floor(bossConfig.exp * floorScale),
    gold: Math.floor(bossConfig.gold * floorScale),
    isBoss: true,
    skillName: bossConfig.skillName,
    skillMultiplier: bossConfig.skillMultiplier,
    skillInterval: bossConfig.skillInterval,
    skillTimer: 0,
    burnTimer: 0,
    burnDamage: 0,
    freezeTimer: 0,
  };
}

module.exports = {
  calcNormalDamage,
  calcSkillDamage,
  calcFinalDamage,
  isCrit,
  isDodge,
  getHeroBattleStats,
  getMonsterBattleStats,
  getBossBattleStats,
};
