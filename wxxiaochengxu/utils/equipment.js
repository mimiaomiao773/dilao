const config = require('./config');

let _equipIdCounter = Date.now();

function generateId() {
  return 'eq_' + (++_equipIdCounter);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function weightedPick(items, weightKey) {
  const total = items.reduce((s, i) => s + i[weightKey], 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item[weightKey];
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/**
 * 根据楼层随机装备品质
 */
function rollQuality(floor, luckBonus) {
  // 楼层越高，高品质权重越大
  var f = floor || 1;
  var weights = {};
  // 每10层一档
  var tier = Math.floor((f - 1) / 10);
  if (tier <= 0) {
    weights = { blue: 65, purple: 28, orange: 6, darkgold: 1, red: 0 };
  } else if (tier === 1) {
    weights = { blue: 40, purple: 35, orange: 18, darkgold: 6, red: 1 };
  } else if (tier === 2) {
    weights = { blue: 20, purple: 35, orange: 28, darkgold: 13, red: 4 };
  } else if (tier === 3) {
    weights = { blue: 5, purple: 25, orange: 35, darkgold: 23, red: 12 };
  } else if (tier === 4) {
    weights = { blue: 0, purple: 15, orange: 30, darkgold: 32, red: 23 };
  } else {
    weights = { blue: 0, purple: 5, orange: 20, darkgold: 38, red: 37 };
  }
  // 幸运加成
  var luck = luckBonus || 0;
  if (luck > 0 && weights.darkgold) { weights.darkgold += luck; weights.blue = Math.max(0, (weights.blue || 0) - luck); }

  var total = 0;
  var wk = Object.keys(weights);
  for (var i = 0; i < wk.length; i++) { total += weights[wk[i]] || 0; }
  var r = Math.random() * total;
  for (var j = 0; j < wk.length; j++) {
    r -= weights[wk[j]] || 0;
    if (r <= 0) return wk[j];
  }
  return 'blue';
}

/**
 * 生成随机词缀
 */
function generateAffixes(qualityKey, heroClass) {
  const quality = config.QUALITY[qualityKey];
  const [minCount, maxCount] = quality.random;
  const count = randomInt(minCount, maxCount);
  const categoryKeys = config.AFFIX_CATEGORY_BY_QUALITY[qualityKey] || ['atk', 'def'];

  // 收集可用词缀
  const allAffixes = [];
  for (const cat of categoryKeys) {
    const pool = config.AFFIX_POOL[cat];
    if (!pool) continue;
    for (const affix of pool) {
      // 元素词缀仅法师可用（或通用）
      if (cat === 'element' && heroClass !== 'mage') continue;
      allAffixes.push({ ...affix, category: cat });
    }
  }

  if (allAffixes.length === 0) return [];

  // 随机选不重复词缀
  const selected = [];
  const usedKeys = new Set();
  const shuffled = [...allAffixes].sort(() => Math.random() - 0.5);

  for (const affix of shuffled) {
    if (selected.length >= count) break;
    if (usedKeys.has(affix.key)) continue;
    usedKeys.add(affix.key);
    const value = randomInt(affix.min, affix.max);
    selected.push({
      name: affix.name,
      key: affix.key,
      value: value,
      unit: affix.unit,
      category: affix.category,
    });
  }

  return selected;
}

/**
 * 生成装备名称
 */
function generateName(qualityKey, slotKey) {
  const qualityName = config.QUALITY[qualityKey].name;
  const prefixes = config.EQUIP_PREFIX[qualityKey] || config.EQUIP_PREFIX.blue;
  const names = config.EQUIP_NAME[slotKey] || ['装备'];
  const prefix = randomPick(prefixes);
  const name = randomPick(names);
  return prefix + name;
}

/**
 * 计算装备的固定属性值（根据品质和层级缩放）
 */
function calcFixedStat(slotKey, qualityKey, floor) {
  const slot = config.SLOTS[slotKey];
  const qualityLevel = config.QUALITY[qualityKey].level;
  const baseMultiplier = 1 + (qualityLevel - 1) * 0.5 + Math.floor(floor / 5) * 0.3;

  switch (slot.fixedStat) {
    case 'atk':      return Math.floor(randomInt(8, 15) * baseMultiplier);
    case 'hp':       return Math.floor(randomInt(30, 80) * baseMultiplier);
    case 'def':      return Math.floor(randomInt(5, 12) * baseMultiplier);
    case 'atkSpeed': return Math.floor(randomInt(3, 10) * baseMultiplier);
    case 'critRate': return Math.floor(randomInt(2, 6) * baseMultiplier);
    case 'critDmg':  return Math.floor(randomInt(8, 20) * baseMultiplier);
    case 'regen':    return Math.floor(randomInt(2, 8) * baseMultiplier);
    default:         return Math.floor(randomInt(5, 15) * baseMultiplier);
  }
}

/**
 * 生成一件装备
 */
function generateEquip(floor, heroClass, luckBonus) {
  const qualityKey = rollQuality(floor, luckBonus);
  const slotKey = randomPick(config.SLOT_KEYS);
  const name = generateName(qualityKey, slotKey);
  const fixedValue = calcFixedStat(slotKey, qualityKey, floor);
  const affixes = generateAffixes(qualityKey, heroClass);

  return {
    id: generateId(),
    name: name,
    quality: qualityKey,
    qualityName: config.QUALITY[qualityKey].name,
    color: config.QUALITY[qualityKey].color,
    slot: slotKey,
    slotName: config.SLOTS[slotKey].name,
    slotIcon: config.SLOTS[slotKey].icon,
    fixedStat: config.SLOTS[slotKey].fixedStat,
    fixedValue: fixedValue,
    affixes: affixes,
    enhanceLevel: 0,
    floor: floor,
    level: config.QUALITY[qualityKey].level,
  };
}

/**
 * 生成 BOSS 掉落（保底紫色以上）
 */
function generateBossDrop(floor, heroClass) {
  // BOSS 保底紫色
  let qualityKey = rollQuality(floor, 5);
  const order = config.QUALITY_ORDER;
  const purpleIdx = order.indexOf('purple');
  const rolledIdx = order.indexOf(qualityKey);
  if (rolledIdx < purpleIdx) {
    qualityKey = 'purple';
  }
  return [generateEquip(floor, heroClass, 5), generateEquip(floor, heroClass, 2)];
}

/**
 * 获取装备的强化加成后的总属性
 */
function getEquipTotalStats(equip) {
  if (!equip) return {};
  const stats = {};

  // 固定属性
  const enhanceBonus = 1 + equip.enhanceLevel * 0.05;
  stats[equip.fixedStat] = Math.floor(equip.fixedValue * enhanceBonus);

  // 随机词缀
  for (const affix of equip.affixes) {
    const val = affix.unit === '%'
      ? affix.value
      : Math.floor(affix.value * enhanceBonus);
    stats[affix.key] = (stats[affix.key] || 0) + val;
  }

  return stats;
}

/**
 * 分解装备获得材料
 */
function decomposeEquip(equip) {
  const qualityLevel = config.QUALITY[equip.quality].level;
  const stones = qualityLevel * (1 + Math.floor(equip.enhanceLevel / 5));
  const gold = qualityLevel * 20 + equip.enhanceLevel * 10;
  return { stones, gold };
}

module.exports = {
  generateEquip,
  generateBossDrop,
  getEquipTotalStats,
  decomposeEquip,
  generateId,
  randomInt,
  randomPick,
};
