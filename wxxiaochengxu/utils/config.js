// ==================== 装备品质配置 ====================
const QUALITY = {
  blue:     { name: '精良', color: '#4A90D9', fixed: 1, random: [1, 2], dropRate: 45, level: 1 },
  purple:   { name: '稀有', color: '#9B59B6', fixed: 1, random: [2, 3], dropRate: 30, level: 2 },
  orange:   { name: '史诗', color: '#E67E22', fixed: 2, random: [3, 4], dropRate: 18, level: 3 },
  darkgold: { name: '传说', color: '#D4A017', fixed: 2, random: [4, 5], dropRate: 5,  level: 4 },
  red:      { name: '神话', color: '#E74C3C', fixed: 3, random: [5, 6], dropRate: 2,  level: 5 },
  gold:     { name: '不朽', color: '#F1C40F', fixed: 3, random: [6, 7], dropRate: 0,  level: 6 },
};

const QUALITY_ORDER = ['blue', 'purple', 'orange', 'darkgold', 'red', 'gold'];

// ==================== 装备部位配置 ====================
const SLOTS = {
  weapon:   { name: '武器', key: 'weapon',   fixedStat: 'atk',      icon: '⚔️' },
  helmet:   { name: '头盔', key: 'helmet',   fixedStat: 'hp',       icon: '🪖' },
  armor:    { name: '护甲', key: 'armor',    fixedStat: 'def',      icon: '🛡️' },
  gloves:   { name: '手套', key: 'gloves',   fixedStat: 'atkSpeed', icon: '🧤' },
  ring1:    { name: '戒指1', key: 'ring1',   fixedStat: 'critRate', icon: '💍' },
  ring2:    { name: '戒指2', key: 'ring2',   fixedStat: 'critDmg',  icon: '💍' },
  necklace: { name: '项链', key: 'necklace', fixedStat: 'regen',    icon: '📿' },
};

const SLOT_KEYS = ['weapon', 'helmet', 'armor', 'gloves', 'ring1', 'ring2', 'necklace'];

// ==================== 词缀池 ====================
const AFFIX_POOL = {
  atk: [
    { name: '攻击力',   key: 'atk',      min: 5,  max: 30, unit: '',  weight: 10 },
    { name: '暴击率',   key: 'critRate', min: 1,  max: 8,  unit: '%', weight: 6 },
    { name: '暴击伤害', key: 'critDmg',  min: 5,  max: 25, unit: '%', weight: 6 },
    { name: '攻击速度', key: 'atkSpeed', min: 3,  max: 15, unit: '%', weight: 5 },
  ],
  def: [
    { name: '生命值',   key: 'hp',       min: 20, max: 150, unit: '',  weight: 10 },
    { name: '防御力',   key: 'def',      min: 5,  max: 25,  unit: '',  weight: 8 },
    { name: '闪避率',   key: 'dodge',    min: 2,  max: 10,  unit: '%', weight: 4 },
  ],
  recover: [
    { name: '击杀回复', key: 'killHeal', min: 3,  max: 15, unit: '%', weight: 5 },
    { name: '每秒回复', key: 'hpRegen',  min: 2,  max: 20, unit: '',  weight: 5 },
    { name: '受击回怒', key: 'rageOnHit',min: 2,  max: 10, unit: '',  weight: 4 },
    { name: '受击回蓝', key: 'manaOnHit',min: 2,  max: 10, unit: '',  weight: 4 },
  ],
  element: [
    { name: '火焰伤害', key: 'fireDmg',  min: 5,  max: 25, unit: '%', weight: 5 },
    { name: '冰霜伤害', key: 'iceDmg',   min: 5,  max: 25, unit: '%', weight: 5 },
  ],
};

// 每个品质对应的词缀池类别
const AFFIX_CATEGORY_BY_QUALITY = {
  blue:     ['atk', 'def'],
  purple:   ['atk', 'def', 'recover'],
  orange:   ['atk', 'def', 'recover', 'element'],
  darkgold: ['atk', 'def', 'recover', 'element'],
  red:      ['atk', 'def', 'recover', 'element'],
  gold:     ['atk', 'def', 'recover', 'element'],
};

// ==================== 装备名称素材 ====================
const EQUIP_PREFIX = {
  blue:     ['坚固的', '锋利的', '结实的', '精准的'],
  purple:   ['暗影的', '秘法的', '血色的', '狼牙的'],
  orange:   ['毁灭的', '龙鳞的', '圣光的', '虚空的'],
  darkgold: ['深渊的', '永恒的', '天启的', '混沌的'],
  red:      ['弑神的', '不朽的', '灭世的', '创世的'],
  gold:     ['至高·', '终极·', '完美·', '本源·'],
};

const EQUIP_NAME = {
  weapon:   ['之刃', '之剑', '之斧', '之锤', '之爪'],
  helmet:   ['之冠', '之盔', '头饰', '面甲'],
  armor:    ['战甲', '法袍', '胸铠', '皮甲'],
  gloves:   ['护手', '手套', '铁拳', '之握'],
  ring1:    ['指环', '之戒', '印记', '玺戒'],
  ring2:    ['指环', '之戒', '印记', '玺戒'],
  necklace: ['吊坠', '护符', '之链', '圣坠'],
};

// ==================== 英雄配置 ====================
const HEROES = {
  warrior: {
    id: 'warrior',
    name: '战士',
    desc: '近战物理，高血量高防御',
    base:   { hp: 500, atk: 30, def: 20, atkSpeed: 1.0, critRate: 5, critDmg: 150 },
    growth: { hp: 80, atk: 5, def: 4 },
    resourceType: 'rage',
    resourceName: '怒气',
    resourceMax: 100,
    resourceOnHit: 15,
    resourceOnDamaged: 10,
    skills: ['heavyStrike', 'whirlwind'],
  },
  mage: {
    id: 'mage',
    name: '法师',
    desc: '远程元素，高攻击低防御',
    base:   { hp: 300, atk: 45, def: 8, atkSpeed: 0.8, critRate: 10, critDmg: 150 },
    growth: { hp: 50, atk: 8, def: 2 },
    resourceType: 'mana',
    resourceName: '法力',
    resourceMax: 100,
    resourceOnHit: 20,
    resourceOnKill: 30,
    skills: ['fireball', 'frostNova'],
  },
};

// ==================== 技能配置 ====================
const SKILLS = {
  // 战士技能
  heavyStrike: {
    id: 'heavyStrike',
    name: '猛击',
    heroClass: 'warrior',
    cd: 4,
    cost: 30,
    desc: '单体250%伤害，恢复10%已损失生命',
    type: 'single',
    multiplier: 2.5,
    healLostHpPercent: 10,
  },
  whirlwind: {
    id: 'whirlwind',
    name: '旋风斩',
    heroClass: 'warrior',
    cd: 10,
    cost: 50,
    desc: '全体150%伤害',
    type: 'aoe',
    multiplier: 1.5,
  },
  // 法师技能
  fireball: {
    id: 'fireball',
    name: '火球术',
    heroClass: 'mage',
    cd: 3,
    cost: 25,
    desc: '单体280%伤害+灼烧3秒',
    type: 'single',
    multiplier: 2.8,
    burnDuration: 3,
    burnPercent: 20,
  },
  frostNova: {
    id: 'frostNova',
    name: '冰霜新星',
    heroClass: 'mage',
    cd: 12,
    cost: 40,
    desc: '全体120%伤害+冻结2秒',
    type: 'aoe',
    multiplier: 1.2,
    freezeDuration: 2,
  },
};

// ==================== 关卡配置 ====================
const LEVELS = [
  {
    id: 1,
    name: '地下墓穴',
    floors: 5,
    bossFloor: 5,
    boss: 'cryptGuard',
    monsters: ['skeleton', 'spider', 'ghost'],
    minLevel: 1,
    unlockCondition: null,
  },
  {
    id: 2,
    name: '暗影教堂',
    floors: 5,
    bossFloor: 5,
    boss: 'shadowBishop',
    monsters: ['cultist', 'knight', 'shadowMage'],
    minLevel: 5,
    unlockCondition: 1,
  },
  {
    id: 3,
    name: '熔岩深渊',
    floors: 5,
    bossFloor: 5,
    boss: 'lavaBeast',
    monsters: ['lavaWorm', 'fireElement', 'lavaGuard'],
    minLevel: 10,
    unlockCondition: 2,
  },
  {
    id: 4,
    name: '深渊王座',
    floors: 5,
    bossFloor: 5,
    boss: 'abyssLord',
    monsters: ['abyssServant', 'shadowAssassin', 'abyssGuard'],
    minLevel: 15,
    unlockCondition: 3,
  },
  {
    id: 5,
    name: '龙巢',
    floors: 5,
    bossFloor: 5,
    boss: 'netherDragon',
    monsters: ['whelp', 'dragonWarrior', 'dragonMage'],
    minLevel: 20,
    unlockCondition: 4,
  },
];

// ==================== 怪物配置 ====================
const MONSTERS = {
  // 关卡1: 地下墓穴
  skeleton: { id: 'skeleton', name: '骷髅兵',   hp: 200, atk: 15, def: 5,  atkSpeed: 1.2, exp: 30,  gold: 15, level: 1 },
  spider:   { id: 'spider',   name: '墓穴蜘蛛', hp: 150, atk: 20, def: 3,  atkSpeed: 0.9, exp: 25,  gold: 12, level: 1 },
  ghost:    { id: 'ghost',    name: '幽灵',     hp: 180, atk: 25, def: 2,  atkSpeed: 1.0, exp: 35,  gold: 18, level: 1 },
  // 关卡2: 暗影教堂
  cultist:    { id: 'cultist',    name: '暗影信徒', hp: 350, atk: 22, def: 8,  atkSpeed: 1.0, exp: 45,  gold: 22, level: 2 },
  knight:     { id: 'knight',     name: '教堂骑士', hp: 500, atk: 18, def: 15, atkSpeed: 1.3, exp: 55,  gold: 28, level: 2 },
  shadowMage: { id: 'shadowMage', name: '暗影法师', hp: 280, atk: 35, def: 5,  atkSpeed: 0.8, exp: 50,  gold: 25, level: 2 },
  // 关卡3: 熔岩深渊
  lavaWorm:    { id: 'lavaWorm',    name: '熔岩虫',   hp: 450, atk: 30, def: 10, atkSpeed: 1.1, exp: 65,  gold: 32, level: 3 },
  fireElement: { id: 'fireElement', name: '火焰元素', hp: 380, atk: 42, def: 6,  atkSpeed: 0.9, exp: 70,  gold: 35, level: 3 },
  lavaGuard:   { id: 'lavaGuard',   name: '熔岩卫士', hp: 600, atk: 28, def: 20, atkSpeed: 1.4, exp: 80,  gold: 40, level: 3 },
  // 关卡4: 深渊王座
  abyssServant:   { id: 'abyssServant',   name: '深渊仆从', hp: 600, atk: 40, def: 15, atkSpeed: 1.0, exp: 90,  gold: 45, level: 4 },
  shadowAssassin: { id: 'shadowAssassin', name: '暗影刺客', hp: 450, atk: 55, def: 8,  atkSpeed: 0.7, exp: 100, gold: 50, level: 4 },
  abyssGuard:     { id: 'abyssGuard',     name: '深渊守卫', hp: 750, atk: 35, def: 25, atkSpeed: 1.5, exp: 110, gold: 55, level: 4 },
  // 关卡5: 龙巢
  whelp:         { id: 'whelp',         name: '幼龙',     hp: 550, atk: 50, def: 12, atkSpeed: 0.8, exp: 110, gold: 55, level: 5 },
  dragonWarrior: { id: 'dragonWarrior', name: '龙人战士', hp: 800, atk: 45, def: 30, atkSpeed: 1.3, exp: 130, gold: 65, level: 5 },
  dragonMage:    { id: 'dragonMage',    name: '龙语法师', hp: 500, atk: 60, def: 10, atkSpeed: 0.7, exp: 140, gold: 70, level: 5 },
};

// ==================== BOSS 配置 ====================
const BOSSES = {
  cryptGuard: {
    id: 'cryptGuard', name: '地穴守卫', hp: 1200, atk: 35, def: 15, atkSpeed: 1.5,
    skillName: '致命重击', skillMultiplier: 2.0, skillInterval: 6,
    exp: 200, gold: 100, level: 1, floor: 5,
  },
  shadowBishop: {
    id: 'shadowBishop', name: '暗影主教', hp: 2000, atk: 45, def: 18, atkSpeed: 1.3,
    skillName: '暗影弹幕', skillMultiplier: 1.8, skillInterval: 5,
    exp: 350, gold: 180, level: 2, floor: 10,
  },
  lavaBeast: {
    id: 'lavaBeast', name: '熔岩巨兽', hp: 3200, atk: 55, def: 25, atkSpeed: 1.6,
    skillName: '熔岩喷发', skillMultiplier: 2.2, skillInterval: 7,
    exp: 550, gold: 280, level: 3, floor: 15,
  },
  abyssLord: {
    id: 'abyssLord', name: '深渊领主', hp: 5000, atk: 70, def: 30, atkSpeed: 1.4,
    skillName: '深渊震荡', skillMultiplier: 2.5, skillInterval: 6,
    exp: 800, gold: 400, level: 4, floor: 20,
  },
  netherDragon: {
    id: 'netherDragon', name: '冥火龙', hp: 7500, atk: 90, def: 35, atkSpeed: 1.2,
    skillName: '龙息', skillMultiplier: 3.0, skillInterval: 5,
    exp: 1200, gold: 600, level: 5, floor: 25,
  },
};

// ==================== 房间类型 ====================
const ROOM_TYPES = {
  monster: { name: '怪物房', icon: '⚔️', weight: 50, desc: '击败怪物获得装备和金币' },
  treasure:{ name: '宝箱房', icon: '🎁', weight: 10, desc: '免费获得装备' },
  bonfire: { name: '篝火房', icon: '🔥', weight: 10, desc: '恢复生命并获得临时增益' },
  shop:    { name: '商店',   icon: '🏪', weight: 10, desc: '用金币购买装备' },
  event:   { name: '随机事件',icon: '❓', weight: 10, desc: '随机正面或负面事件' },
  empty:   { name: '空房间', icon: '⬜', weight: 10, desc: '什么都没有...' },
};

// ==================== 篝火增益 ====================
const BONFIRE_BUFFS = [
  { name: '攻击强化', desc: '攻击力+20%', stat: 'atk', value: 20, isPercent: true },
  { name: '防御强化', desc: '防御力+20%', stat: 'def', value: 20, isPercent: true },
  { name: '生命强化', desc: '最大生命+20%', stat: 'hp', value: 20, isPercent: true },
  { name: '吸血', desc: '攻击回复10%伤害', stat: 'lifesteal', value: 10, isPercent: true },
  { name: '迅捷', desc: '攻击速度+15%', stat: 'atkSpeed', value: 15, isPercent: true },
];

// ==================== 随机事件 ====================
const EVENTS = [
  { name: '幸运金币', desc: '获得大量金币！', type: 'good', gold: 100 },
  { name: '强化宝箱', desc: '获得强化石！', type: 'good', stones: 5 },
  { name: '神秘商人', desc: '半价购买一件装备', type: 'good', discount: true },
  { name: '陷阱！', desc: '损失20%当前生命', type: 'bad', hpLoss: 20 },
  { name: '诅咒', desc: '本层攻击力-10%', type: 'bad', atkDebuff: 10 },
  { name: '暗雷', desc: '突然冒出怪物！', type: 'bad', ambush: true },
];

// ==================== 强化配置 ====================
const ENHANCE = {
  maxLevel: 20,
  costPerLevel: 100,    // 基础金币消耗
  stonePerLevel: 1,     // 基础强化石消耗
  statIncreasePerLevel: 0.05, // 每级+5%基础属性
  // 成功率配置
  rates: [
    { level: 1,  success: 100, failPenalty: 0 },  // 1-9级 100%
    { level: 10, success: 70,  failPenalty: 1 },  // 10-15级 70% 失败-1
    { level: 16, success: 50,  failPenalty: 2 },  // 16-18级 50% 失败-2
    { level: 19, success: 30,  failPenalty: 3 },  // 19-20级 30% 失败-3
  ],
  // 红色升阶金色
  redToGold: {
    minLevel: 18,
    chance: 5, // 5%几率
  },
};

// ==================== 伤害公式常量 ====================
const COMBAT = {
  defPenetrationNormal: 0.5,   // 普攻穿防系数
  defPenetrationSkill: 0.3,    // 技能穿防系数
  critMultiplier: 1.5,         // 暴击倍率
  minDamage: 1,                // 最小伤害
  dodgeChance: 5,              // 基础闪避率
};

// ==================== 经验 & 等级 ====================
const EXP_TABLE = [];
for (let i = 1; i <= 100; i++) {
  EXP_TABLE.push(Math.floor(100 * i * 1.5));
}

function getExpForLevel(level) {
  if (level <= 0) return 0;
  if (level > EXP_TABLE.length) return EXP_TABLE[EXP_TABLE.length - 1];
  return EXP_TABLE[level - 1];
}

module.exports = {
  QUALITY,
  QUALITY_ORDER,
  SLOTS,
  SLOT_KEYS,
  AFFIX_POOL,
  AFFIX_CATEGORY_BY_QUALITY,
  EQUIP_PREFIX,
  EQUIP_NAME,
  HEROES,
  SKILLS,
  LEVELS,
  MONSTERS,
  BOSSES,
  ROOM_TYPES,
  BONFIRE_BUFFS,
  EVENTS,
  ENHANCE,
  COMBAT,
  getExpForLevel,
};
