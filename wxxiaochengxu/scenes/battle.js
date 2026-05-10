// 战斗场景（工厂函数）
var config = require('../utils/config');
var storage = require('../utils/storage');
var battleUtil = require('../utils/battle');
var equipment = require('../utils/equipment');
var combatPower = require('../utils/combatPower');
var R = require('../core/renderer');
var pixelArt = require('../utils/pixelArt');

module.exports = function (levelId, floorNumber) {
  var b, _data, _heroClass, _heroData, _heroConfig, _levelConfig;
  var _startFloor = floorNumber || 1;
  var gameTime = 0;
  var loopTimer = null;

  function addLog(msg) {
    b.log.push(msg);
    if (b.log.length > 20) b.log.shift();
  }

  function generateRooms() {
    // 单楼层模式：保证第一间是怪物房
    var rooms = [];
    var isBossFloor = (_startFloor === _levelConfig.floors);
    var roomCount = isBossFloor ? 4 : 3;

    for (var r = 0; r < roomCount; r++) {
      if (isBossFloor && r === roomCount - 1) {
        // 最后一间是BOSS
        rooms.push({ type: 'boss', floor: _startFloor });
      } else if (r === 0) {
        // 第一间必定是怪物房
        rooms.push({ type: 'monster', floor: _startFloor });
      } else {
        // 中间房间随机（提高怪物权重，去掉empty）
        var pool = [];
        // monster: 60%, treasure: 15%, bonfire: 15%, shop: 10%
        for (var m = 0; m < 60; m++) pool.push('monster');
        for (var t = 0; t < 15; t++) pool.push('treasure');
        for (var bf = 0; bf < 15; bf++) pool.push('bonfire');
        for (var s = 0; s < 10; s++) pool.push('shop');
        rooms.push({ type: pool[Math.floor(Math.random() * pool.length)], floor: _startFloor });
      }
    }
    return rooms;
  }

  function randomMonsterPos(w, h, isBoss) {
    return {
      x: equipment.randomInt(isBoss ? 100 : 40, w - (isBoss ? 100 : 40)),
      y: equipment.randomInt(20, Math.floor(h * 0.25)),
    };
  }

  function spawnMonsters() {
    var count = equipment.randomInt(1, 4);
    var monsters = [];
    var area = getCombatArea();
    for (var i = 0; i < count; i++) {
      var key = equipment.randomPick(_levelConfig.monsters);
      var mc = config.MONSTERS[key];
      if (mc) {
        var mon = battleUtil.getMonsterBattleStats(mc, b.floor);
        var pos = randomMonsterPos(area.w, area.h, false);
        mon.worldX = pos.x;
        mon.worldY = pos.y;
        mon.hitFlash = 0;
        mon.moveSpeed = 20 + Math.random() * 30; // px per second
        monsters.push(mon);
      }
    }
    b.monsters = monsters;
    b.phase = 'fighting';
    addLog('遭遇了 ' + count + ' 只怪物！');
  }

  function spawnBoss() {
    var bossConfig = config.BOSSES[_levelConfig.boss];
    if (bossConfig) {
      var area = getCombatArea();
      var boss = battleUtil.getBossBattleStats(bossConfig, b.floor);
      boss.worldX = area.w / 2;
      boss.worldY = 30;
      boss.hitFlash = 0;
      boss.moveSpeed = 40;
      b.monsters = [boss];
      b.phase = 'fighting';
      addLog('BOSS ' + bossConfig.name + ' 出现了！');
    }
  }

  function getCombatArea() {
    return { x: 0, y: 0, w: scene.global.screenWidth, h: scene.global.screenHeight * 0.64 };
  }

  function calcBtnLayout() {
    var w = scene.global.screenWidth;
    var h = scene.global.screenHeight;
    var area = getCombatArea();
    var ctrlY = area.h;
    var ctrlH = h - ctrlY;
    var cx = ctrlY + ctrlH / 2;

    // 浮动摇杆不需要预设位置

    // 攻击键：右下角大圆形按钮
    var atkW = 76, atkH = 76;
    b._btnLayout.attack = {
      x: w - atkW - 24, y: cx - atkH / 2, w: atkW, h: atkH,
    };

    // 技能键：攻击键左边竖排，小一些
    var skW = 46, skH = 46;
    var skGap = 6;
    b._btnLayout.skills = [
      { x: w - atkW - 24 - skW - 12, y: cx - skH - skGap / 2, w: skW, h: skH, index: 0 },
      { x: w - atkW - 24 - skW - 12, y: cx + skGap / 2, w: skW, h: skH, index: 1 },
    ];
  }

  function dist(a, b2) {
    var ax = a.worldX !== undefined ? a.worldX : a.heroWorldX;
    var ay = a.worldY !== undefined ? a.worldY : a.heroWorldY;
    var bx = b2.worldX !== undefined ? b2.worldX : b2.heroWorldX;
    var by = b2.worldY !== undefined ? b2.worldY : b2.heroWorldY;
    var dx = ax - bx;
    var dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function handleNonCombatRoom(room) {
    b.monsters = [];
    switch (room.type) {
      case 'treasure':
        var eq = equipment.generateEquip(b.floor, _heroClass);
        b.drops.push(eq);
        addLog('宝箱！获得了 [' + eq.qualityName + '] ' + eq.name);
        break;
      case 'bonfire':
        var heal = Math.floor(b.hero.maxHp * 0.4);
        b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + heal);
        var buff = equipment.randomPick(config.BONFIRE_BUFFS);
        b.buffs.push(buff);
        if (buff.isPercent) {
          b.hero.atk = Math.floor(b.hero.atk * (1 + buff.value / 100));
        }
        addLog('篝火恢复了 ' + heal + ' HP，获得增益：' + buff.name);
        break;
      case 'shop':
        b._shopItems = [];
        for (var i = 0; i < 3; i++) {
          b._shopItems.push(equipment.generateEquip(b.floor, _heroClass, 2));
        }
        addLog('商店：看看有什么好货...');
        break;
      case 'event':
        var evt = equipment.randomPick(config.EVENTS);
        if (evt.type === 'good') {
          if (evt.gold) { _data.currency.gold += evt.gold; addLog(evt.desc + ' (+' + evt.gold + ' 金币)'); }
          else if (evt.stones) { _data.currency.stones += evt.stones; addLog(evt.desc); }
          else addLog(evt.desc);
        } else {
          if (evt.hpLoss) { b.hero.hp -= Math.floor(b.hero.hp * evt.hpLoss / 100); addLog(evt.desc); }
          else if (evt.atkDebuff) { b.hero.atk = Math.floor(b.hero.atk * 0.9); addLog(evt.desc); }
          else if (evt.ambush) { spawnMonsters(); return; }
        }
        break;
      default:
        addLog('空房间...');
    }
    b._autoAdvanceTimer = 0.8;
    b.phase = 'advancing';
  }

  function enterRoom(index) {
    if (index >= b.rooms.length) { endBattle('cleared'); return; }
    var room = b.rooms[index];
    b.currentRoomIndex = index;
    b.floor = room.floor;
    // 进场欢迎文字（仅第一间房显示关卡名+楼层）
    if (index === 0) {
      b.welcomeText = _levelConfig.name + ' 第' + room.floor + '层';
      b.welcomeTimer = 2.0;
    }
    // 直接刷怪，不显示波次
    if (room.type === 'monster') spawnMonsters();
    else if (room.type === 'boss') spawnBoss();
    else handleNonCombatRoom(room);
  }

  function checkMonsterDeath() {
    for (var i = b.monsters.length - 1; i >= 0; i--) {
      var mon = b.monsters[i];
      if (mon.hp <= 0) {
        addLog(mon.name + ' 被击杀!');
        b.totalExp += mon.exp;
        b.totalGold += mon.gold;
        if (b.resourceOnKill > 0) b.resource = Math.min(b.resourceMax, b.resource + b.resourceOnKill);
        if (b.hero.killHeal > 0) b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + Math.floor(b.hero.maxHp * b.hero.killHeal / 100));
        b.monsters.splice(i, 1);
      }
    }
    if (b.monsters.length === 0 && b.phase === 'fighting') {
      var room = b.rooms[b.currentRoomIndex];
      if (room.type === 'boss') {
        addLog('BOSS已被击败!');
      }
      // 自动推进到下一个房间
      b._autoAdvanceTimer = 0.8; // 0.8秒后自动推进
      b.phase = 'advancing';
    }
  }

  function tick() {
    // ── 所有阶段都运行的逻辑 ──
    b.animTimer += 0.1;
    if (b.hitFlashHero > 0) b.hitFlashHero = Math.max(0, b.hitFlashHero - 0.1);
    if (b.attackRangeFlash > 0) b.attackRangeFlash = Math.max(0, b.attackRangeFlash - 0.1);
    if (b.welcomeTimer > 0) b.welcomeTimer = Math.max(0, b.welcomeTimer - 0.1);
    if (b.attackCD > 0) b.attackCD = Math.max(0, b.attackCD - 0.1);
    if (b.skill1CD > 0) b.skill1CD = Math.max(0, b.skill1CD - 0.1);
    if (b.skill2CD > 0) b.skill2CD = Math.max(0, b.skill2CD - 0.1);

    // 更新特效
    for (var ei = b.effects.length - 1; ei >= 0; ei--) {
      var ef = b.effects[ei];
      ef.timer -= 0.1;
      // 冰球命中：计时器到0时造成伤害
      if (ef.timer <= 0 && ef.type === 'iceball' && ef.target && !ef._hit) {
        ef._hit = true;
        var tgt = ef.target;
        if (tgt.hp > 0) {
          tgt.hp -= ef.damage;
          tgt.hitFlash = 0.15;
          addLog('冰球命中 ' + tgt.name + ' -' + ef.damage + (ef.crit ? ' 暴击!' : ''));
          if (b.hero.lifesteal > 0) b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + Math.floor(ef.damage * b.hero.lifesteal / 100));
          b.resource = Math.min(b.resourceMax, b.resource + b.resourceOnHit);
          checkMonsterDeath();
        }
      }
      if (ef.timer <= 0) b.effects.splice(ei, 1);
    }

    // 浮动摇杆：所有阶段都能移动
    var area = getCombatArea();
    var js = b.joystick;
    if (js && js.active && js.dist > 5) {
      if (js.dirX !== 0) b.heroFacing = js.dirX > 0 ? 1 : -1;
      b._walkTimer = (b._walkTimer || 0) + 0.1;
      if (b._walkTimer > 0.18) { b._walkTimer = 0; b._walkFrame = b._walkFrame ? 0 : 1; }
      var speedMul = Math.min(1, js.dist / 55);
      b.heroWorldX += js.dirX * b.heroMoveSpeed * speedMul * 0.1;
      b.heroWorldY += js.dirY * b.heroMoveSpeed * speedMul * 0.1;
      b.heroWorldX = Math.max(30, Math.min(scene.global.screenWidth - 30, b.heroWorldX));
      b.heroWorldY = Math.max(20, Math.min(area.h - 10, b.heroWorldY));
    } else {
      b._walkFrame = 0;
      b._walkTimer = 0;
    }

    // ── 自动推进 ──
    if (b.phase === 'advancing') {
      b._autoAdvanceTimer -= 0.1;
      if (b._autoAdvanceTimer <= 0) advanceToNextRoom();
      return;
    }

    // ── 死亡/结束不处理 ──
    if (b.phase !== 'fighting' || b.monsters.length === 0) return;

    // ── 战斗逻辑 ──
    var heroX = b.heroWorldX;
    var heroY = b.heroWorldY;
    for (var mi = 0; mi < b.monsters.length; mi++) {
      var mon = b.monsters[mi];
      if (mon.hitFlash > 0) mon.hitFlash = Math.max(0, mon.hitFlash - 0.1);
      if (mon.freezeTimer > 0) continue;

      var dx = heroX - mon.worldX;
      var dy = heroY - mon.worldY;
      var d = Math.sqrt(dx * dx + dy * dy);
      var atkRange = mon.isBoss ? 70 : 50;
      if (d > atkRange + 5) {
        mon.worldX += (dx / d) * mon.moveSpeed * 0.1;
        mon.worldY += (dy / d) * mon.moveSpeed * 0.1;
      }
      mon.worldX = Math.max(20, Math.min(scene.global.screenWidth - 20, mon.worldX));
      mon.worldY = Math.max(10, Math.min(scene.global.screenHeight * 0.6, mon.worldY));

      if (!mon._atkTimer) mon._atkTimer = 0;
      mon._atkTimer += 0.1;
      if (mon._atkTimer >= mon.atkSpeed && d < atkRange + 10) {
        mon._atkTimer = 0;
        monsterAttack(mon);
      }
    }

    // BOSS技能
    for (var bi = 0; bi < b.monsters.length; bi++) {
      var boss = b.monsters[bi];
      if (boss.isBoss && boss.skillMultiplier && boss.freezeTimer <= 0) {
        if (!boss._skillTimer) boss._skillTimer = 0;
        boss._skillTimer += 0.1;
        if (boss._skillTimer >= boss.skillInterval) {
          boss._skillTimer = 0;
          bossSkill(boss);
        }
      }
    }

    // 每秒效果
    var secTick = Math.floor(gameTime * 10) % 10 === 0;
    if (secTick) {
      for (var ti = 0; ti < b.monsters.length; ti++) {
        var tm = b.monsters[ti];
        if (tm.burnTimer > 0) { tm.hp -= tm.burnDamage; tm.burnTimer--; }
        if (tm.freezeTimer > 0) tm.freezeTimer--;
      }
      if (b.hero.hpRegen > 0) b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + b.hero.hpRegen);
      checkMonsterDeath();
    }
  }

  // 攻击键：找范围内最近敌人攻击
  function doAttackNearest() {
    b.attackRangeFlash = 0.35; // 显示攻击白框0.35秒
    if (b.phase !== 'fighting' || b.monsters.length === 0) { addLog('没有敌人!'); return; }
    var target = null;
    var bestDist = b.heroAttackRange;
    for (var i = 0; i < b.monsters.length; i++) {
      var mon = b.monsters[i];
      var d = dist(mon, b);
      if (d <= bestDist && mon.freezeTimer <= 0) { bestDist = d; target = mon; }
    }
    if (!target) { addLog('攻击范围内没有敌人!'); return; }
    doHeroAttack(target);
  }

  // 点击攻击指定怪物
  function doHeroAttack(target) {
    if (!target || b.phase !== 'fighting') return;
    if (b.attackCD > 0) return;

    var baseDmg = battleUtil.calcNormalDamage(b.hero.atk, target.def);
    var result = battleUtil.calcFinalDamage(baseDmg, b.hero.critRate, b.hero.critDmg);

    // 攻击特效
    if (_heroClass === 'warrior') {
      // 战士：即时伤害 + 剑锋弧光
      b.attackCD = b.attackCDMax || 0.4;
      target.hp -= result.damage;
      target.hitFlash = 0.15;
      var slashDist = b.heroAttackRange * 0.67;
      var slashX = b.heroWorldX + b.heroFacing * slashDist;
      b.effects.push({
        type: 'slash', x: slashX, y: b.heroWorldY,
        range: 35, timer: 0.3, maxTimer: 0.3,
      });
      addLog('攻击 ' + target.name + ' -' + result.damage + (result.crit ? ' 暴击!' : ''));
      if (b.hero.lifesteal > 0) b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + Math.floor(result.damage * b.hero.lifesteal / 100));
      b.resource = Math.min(b.resourceMax, b.resource + b.resourceOnHit);
      checkMonsterDeath();
    } else {
      // 法师：冰球延迟伤害
      b.attackCD = b.attackCDMax || 1.0;
      b.effects.push({
        type: 'iceball',
        sx: b.heroWorldX, sy: b.heroWorldY,
        tx: target.worldX, ty: target.worldY,
        timer: 0.35, maxTimer: 0.35,
        target: target,
        damage: result.damage,
        crit: result.crit,
      });
    }
  }

  function heroAttack() {
    if (b.monsters.length === 0) return;
    // 找到范围内最近的敌人
    var target = null;
    var bestDist = b.heroAttackRange;
    for (var i = 0; i < b.monsters.length; i++) {
      var mon = b.monsters[i];
      var d = dist(mon, b);
      if (d <= bestDist && mon.freezeTimer <= 0) {
        bestDist = d;
        target = mon;
      }
    }
    if (!target) return;

    var baseDmg = battleUtil.calcNormalDamage(b.hero.atk, target.def);
    var result = battleUtil.calcFinalDamage(baseDmg, b.hero.critRate, b.hero.critDmg);
    target.hp -= result.damage;
    target.hitFlash = 0.15; // 受击闪烁
    addLog('普攻 ' + target.name + ' -' + result.damage + (result.crit ? ' 暴击!' : ''));
    if (b.hero.lifesteal > 0) b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + Math.floor(result.damage * b.hero.lifesteal / 100));
    b.resource = Math.min(b.resourceMax, b.resource + b.resourceOnHit);
    checkMonsterDeath();
  }

  function monsterAttack(mon) {
    if (mon.freezeTimer > 0) return;
    var d = dist(mon, b);
    if (d > 70) return;
    var baseDmg = battleUtil.calcNormalDamage(mon.atk, b.hero.def);
    var result = battleUtil.calcFinalDamage(baseDmg, mon.critRate, mon.critDmg);
    if (battleUtil.isDodge(b.hero.dodge)) { addLog(mon.name + ' MISS!'); return; }
    b.hero.hp -= result.damage;
    b.hitFlashHero = 0.15;
    addLog(mon.name + ' 攻击 -' + result.damage + (result.crit ? ' 暴击!' : ''));
    b.resource = Math.min(b.resourceMax, b.resource + b.resourceOnDamaged);
    if (b.hero.hp <= 0) { b.hero.hp = 0; b.phase = 'dead'; addLog('你被击败了...'); endBattle('dead'); }
  }

  function bossSkill(boss) {
    var dmg = battleUtil.calcSkillDamage(boss.atk, b.hero.def, boss.skillMultiplier);
    if (battleUtil.isDodge(b.hero.dodge)) { addLog(boss.name + ' ' + boss.skillName + ' MISS!'); return; }
    b.hero.hp -= dmg;
    b.hitFlashHero = 0.2;
    addLog(boss.name + ' [' + boss.skillName + '] -' + dmg);
    if (b.hero.hp <= 0) { b.hero.hp = 0; b.phase = 'dead'; addLog('你被击败了...'); endBattle('dead'); }
  }

  function useSkill(index) {
    if (b.phase !== 'fighting' || b.monsters.length === 0) return;
    var skill = index === 0 ? b.skill1 : b.skill2;
    var cdKey = index === 0 ? 'skill1CD' : 'skill2CD';
    if (b[cdKey] > 0) { addLog(skill.name + ' 冷却中...'); return; }
    if (b.resource < skill.cost) { addLog(b.resourceName + '不足!'); return; }

    b.resource -= skill.cost;
    b[cdKey] = skill.cd;

    var range = b.heroAttackRange * 1.3; // 技能范围略大于普攻

    if (skill.type === 'aoe') {
      var hitCount = 0;
      for (var i = 0; i < b.monsters.length; i++) {
        var mon = b.monsters[i];
        if (mon.freezeTimer > 0) continue;
        if (dist(mon, b) > range) continue;
        var dmg = battleUtil.calcSkillDamage(b.hero.atk, mon.def, skill.multiplier);
        var res = battleUtil.calcFinalDamage(dmg, b.hero.critRate, b.hero.critDmg);
        mon.hp -= res.damage;
        mon.hitFlash = 0.15;
        hitCount++;
      }
      addLog(skill.name + ' 命中' + hitCount + '个敌人!');
    } else {
      // 最近目标
      var target = null;
      var bestDist = range;
      for (var j = 0; j < b.monsters.length; j++) {
        var m2 = b.monsters[j];
        var d2 = dist(m2, b);
        if (d2 <= bestDist && m2.freezeTimer <= 0) { bestDist = d2; target = m2; }
      }
      if (!target) { addLog('没有敌人在范围内!'); return; }
      var sdmg = battleUtil.calcSkillDamage(b.hero.atk, target.def, skill.multiplier);
      var sres = battleUtil.calcFinalDamage(sdmg, b.hero.critRate, b.hero.critDmg);
      target.hp -= sres.damage;
      target.hitFlash = 0.15;
      addLog(skill.name + ' -' + sres.damage + (sres.crit ? ' 暴击!' : ''));
    }

    if (skill.healLostHpPercent) {
      var heal = Math.floor((b.hero.maxHp - b.hero.hp) * skill.healLostHpPercent / 100);
      b.hero.hp = Math.min(b.hero.maxHp, b.hero.hp + heal);
      addLog('恢复 ' + heal + ' HP');
    }
    if (skill.burnDuration && skill.burnPercent) {
      var burnDmg = Math.floor(b.hero.atk * skill.burnPercent / 100);
      for (var k = 0; k < b.monsters.length; k++) {
        if (dist(b.monsters[k], b) > range) continue;
        b.monsters[k].burnTimer = skill.burnDuration;
        b.monsters[k].burnDamage = burnDmg;
      }
      addLog('目标被灼烧!');
    }
    if (skill.freezeDuration) {
      for (var l = 0; l < b.monsters.length; l++) {
        if (dist(b.monsters[l], b) > range) continue;
        b.monsters[l].freezeTimer = skill.freezeDuration;
      }
      addLog('目标被冻结!');
    }
    checkMonsterDeath();
  }

  function advanceToNextRoom() {
    if (b._shopItems && b._shopItems.length > 0) {
      var cheapest = b._shopItems.sort(function (a, b2) {
        return config.QUALITY_ORDER.indexOf(a.quality) - config.QUALITY_ORDER.indexOf(b2.quality);
      })[0];
      if (_data.currency.gold >= 50) {
        _data.currency.gold -= 50;
        b.drops.push(cheapest);
        addLog('购买了 [' + cheapest.qualityName + '] ' + cheapest.name);
      }
      b._shopItems = null;
    }
    var next = b.currentRoomIndex + 1;
    if (next >= b.rooms.length) endBattle('cleared');
    else enterRoom(next);
  }

  function endBattle(result) {
    clearInterval(loopTimer);
    var heroData = _data[_heroClass];
    var hasNextFloor = false;
    var nextFloor = 0;
    if (result === 'cleared' || result === 'dead') {
      heroData.exp += b.totalExp;
      _data.currency.gold += b.totalGold;
      while (heroData.exp >= config.getExpForLevel(heroData.level)) {
        heroData.exp -= config.getExpForLevel(heroData.level);
        heroData.level++;
      }
      if (result === 'cleared') {
        // 通关掉落（每层1件）
        var drop = equipment.generateEquip(_startFloor, _heroClass, 0);
        b.drops.push(drop);
        addLog('获得 [' + drop.qualityName + '] ' + drop.name);
        // 更新楼层进度
        var fp = _data.floorProgress || {};
        var currentHigh = fp[levelId] || 0;
        if (_startFloor > currentHigh) {
          fp[levelId] = _startFloor;
          _data.floorProgress = fp;
        }
        // 检查是否全部通关
        if (_startFloor >= _levelConfig.floors) {
          if (_data.completedLevels.indexOf(levelId) === -1) {
            _data.completedLevels.push(levelId);
          }
        }
        if (b.floor > heroData.highestFloor) heroData.highestFloor = b.floor;
        // 判断是否有下一层
        hasNextFloor = _startFloor < _levelConfig.floors;
        nextFloor = _startFloor + 1;
      }
      if (b.drops.length > 0) {
        _data.inventory = (_data.inventory || []).concat(b.drops);
        if (_data.inventory.length > 100) _data.inventory = _data.inventory.slice(-100);
      }
      storage.save(_data);
      scene.global.saveData = _data;
    }
    if (scene.switchTo) {
      var resultScene = require('./result')({
        result: result,
        levelId: levelId,
        floor: _startFloor,
        totalFloors: _levelConfig.floors,
        exp: b.totalExp,
        gold: b.totalGold,
        drops: b.drops.length,
        nextFloor: nextFloor,
        hasNextFloor: hasNextFloor,
      });
      scene.switchTo(resultScene);
    }
  }

  var scene = null; // will be set in init

  return {
    init: function () {
      scene = this;
      var data = this.global.getSaveData();
      _data = data;
      _heroClass = data.currentHero;
      _heroData = data[_heroClass];
      _heroConfig = config.HEROES[_heroClass];
      _levelConfig = config.LEVELS.find(function (l) { return l.id === levelId; });

      var hero = battleUtil.getHeroBattleStats(_heroData, _heroConfig, []);
      var skill1 = config.SKILLS[_heroConfig.skills[0]];
      var skill2 = config.SKILLS[_heroConfig.skills[1]];

      b = {
        phase: 'fighting',
        hero: hero,
        monsters: [],
        resource: 30,
        resourceMax: _heroConfig.resourceMax,
        resourceName: _heroConfig.resourceName,
        resourceType: _heroConfig.resourceType,
        resourceOnHit: _heroConfig.resourceOnHit,
        resourceOnDamaged: _heroConfig.resourceOnDamaged,
        resourceOnKill: _heroConfig.resourceOnKill || 0,
        skill1: skill1,
        skill2: skill2,
        skill1CD: 0,
        skill2CD: 0,
        heroAtkTimer: 0,
        heroAtkInterval: hero.atkSpeed,
        heroAttackRange: _heroClass === 'mage' ? 180 : 90,
        attackCD: 0,
        attackCDMax: _heroClass === 'mage' ? 1.0 : 0,
        log: [],
        floor: 1,
        totalFloors: _levelConfig.floors,
        rooms: generateRooms(),
        currentRoomIndex: 0,
        drops: [],
        buffs: [],
        totalExp: 0,
        totalGold: 0,
        _shopItems: null,
        // 移动系统
        heroWorldX: 0,
        heroWorldY: 0,
        heroMoveSpeed: _heroClass === 'mage' ? 200 : 160,
        animTimer: 0,
        hitFlashHero: 0,
        attackRangeFlash: 0,
        welcomeText: '',
        welcomeTimer: 0,
        // 虚拟按键状态
        joystick: { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0, dirX: 0, dirY: 0, dist: 0 },
        heroFacing: 1,
        effects: [],
      };

      // 按钮布局(每帧按屏幕尺寸计算)
      b._btnLayout = {};

      gameTime = 0;
      loopTimer = setInterval(function () {
        gameTime += 0.1;
        tick();
      }, 100);

      // 初始英雄位置（战斗区域底部中央）
      var area = getCombatArea();
      b.heroWorldX = area.w / 2;
      b.heroWorldY = area.h - 60;

      enterRoom(0);
    },

    destroy: function () {
      clearInterval(loopTimer);
    },

    update: function () {},

    render: function (ctx, w, h) {
      if (!b) return;
      calcBtnLayout();
      // 像素背景
      var bgSprite = pixelArt.getSceneBg(levelId);
      if (bgSprite) {
        pixelArt.drawTileBackground(ctx, bgSprite, 0, 0, w, h, 3);
      } else {
        ctx.fillStyle = '#0a0a14';
        ctx.fillRect(0, 0, w, h);
      }

      var area = getCombatArea();
      var bobAmp = 2;
      var animPhase = b.animTimer * 5;
      var monsters = b.monsters;

      // ── 进场欢迎文字动画 ──
      if (b.welcomeTimer > 0) {
        var alpha;
        var scale2;
        var t = 2.0 - b.welcomeTimer; // 已经过的时间
        if (t < 0.3) {
          // 淡入
          alpha = t / 0.3;
          scale2 = 0.8 + 0.2 * (t / 0.3);
        } else if (t < 1.7) {
          // 保持
          alpha = 1;
          scale2 = 1;
        } else {
          // 淡出
          alpha = 1 - (t - 1.7) / 0.3;
          scale2 = 1 + 0.1 * ((t - 1.7) / 0.3);
        }
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold ' + Math.floor(22 * scale2) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // 文字阴影（描边模拟）
        ctx.fillStyle = '#000';
        ctx.fillText(b.welcomeText, area.w / 2 + 1, area.h / 2 - 10 + 1);
        ctx.fillStyle = '#F1C40F';
        ctx.fillText(b.welcomeText, area.w / 2, area.h / 2 - 10);
        ctx.restore();
      }

      // ── 战斗区域：怪物 ──
      for (var i = 0; i < monsters.length; i++) {
        var mon = monsters[i];
        var spSize = mon.isBoss ? 22 : 16;
        var scale = 3;
        var sx = mon.worldX;
        var sy = mon.worldY + Math.sin(animPhase + i) * bobAmp;

        if (mon.hitFlash > 0 && Math.floor(mon.hitFlash * 20) % 2 === 0) ctx.globalAlpha = 0.5;

        var sprite = mon.isBoss ? pixelArt.getBossSprite(mon.id) : pixelArt.getMonsterSprite(mon.id);
        if (sprite) {
          pixelArt.drawSpriteCentered(ctx, sprite, sx, sy, scale);
        } else {
          ctx.fillStyle = mon.isBoss ? '#8B0000' : '#444';
          ctx.fillRect(sx - spSize * scale / 2, sy - spSize * scale / 2, spSize * scale, spSize * scale);
        }
        ctx.globalAlpha = 1;

        if (mon.freezeTimer > 0) {
          ctx.fillStyle = 'rgba(52,152,219,0.35)';
          ctx.fillRect(sx - spSize * scale / 2, sy - spSize * scale / 2, spSize * scale, spSize * scale);
        }

        R.drawTextCenter(ctx, (mon.isBoss ? '👑' : '') + mon.name, sx, sy + spSize * scale / 2 + 4, '#fff', 9);
        var iconY = sy + spSize * scale / 2 + 15;
        if (mon.freezeTimer > 0) { R.drawTextCenter(ctx, '❄' + mon.freezeTimer, sx, iconY, '#3498DB', 8); iconY += 11; }
        if (mon.burnTimer > 0) { R.drawTextCenter(ctx, '🔥', sx, iconY, '#E74C3C', 8); }

        var hpW = spSize * scale + 10;
        var hpX = sx - hpW / 2;
        var hpY = sy - spSize * scale / 2 - 10;
        R.drawBar(ctx, hpX, hpY, hpW, 5, Math.max(0, mon.hp / mon.maxHp));
        R.drawTextCenter(ctx, Math.ceil(mon.hp) + '/' + mon.maxHp, sx, hpY - 7, '#fff', 7);
      }

      // ── 英雄（朝向+摆动） ──
      var heroScale = pixelArt.getHeroScale(_heroClass);
      var hx = b.heroWorldX;
      var hy = b.heroWorldY + Math.sin(b.animTimer * 4) * 2; // 上下摆动

      if (b.hitFlashHero > 0 && Math.floor(b.hitFlashHero * 20) % 2 === 0) ctx.globalAlpha = 0.4;

      ctx.save();
      ctx.translate(hx, hy);
      if (b.heroFacing < 0) ctx.scale(-1, 1); // 左朝向翻转

      var heroSprite = b._walkFrame ? pixelArt.getHeroWalkSprite(_heroClass) : pixelArt.getHeroSprite(_heroClass);
      if (heroSprite) {
        pixelArt.drawSpriteCentered(ctx, heroSprite, 0, 0, heroScale);
      } else {
        ctx.fillStyle = _heroClass === 'warrior' ? '#8B0000' : '#1a5276';
        ctx.fillRect(-32, -32, 64, 64);
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // 英雄影子（脚底基准线）
      var heroPixelH2 = heroSprite ? heroSprite.length : 16;
      var heroDisplayH2 = heroPixelH2 * heroScale;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.save();
      ctx.translate(hx, hy + heroDisplayH2 / 2);
      ctx.scale(1, 0.3);
      ctx.beginPath();
      ctx.arc(0, 0, heroDisplayH2 * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 攻击白框
      if (b.attackRangeFlash > 0) {
        ctx.strokeStyle = b.attackRangeFlash > 0.2 ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, b.heroAttackRange, 0, Math.PI * 2);
        ctx.stroke();
      }

      R.drawTextCenter(ctx, _heroConfig.name + ' Lv.' + _heroData.level, b.heroWorldX, b.heroWorldY + 35, '#F1C40F', 10);

      // ── 攻击特效 ──
      for (var ei2 = 0; ei2 < b.effects.length; ei2++) {
        var ef = b.effects[ei2];
        var progress = 1 - ef.timer / ef.maxTimer;
        ctx.save();
        if (ef.type === 'slash') {
          // 剑锋弧光
          var slashAlpha = ef.timer > 0.1 ? 1 : ef.timer / 0.1;
          ctx.globalAlpha = slashAlpha;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          var arcStart = -0.6 + progress * 1.2;
          var arcEnd = arcStart + 0.8;
          ctx.arc(ef.x, ef.y, ef.range, arcStart, arcEnd);
          ctx.stroke();
          ctx.strokeStyle = '#ff6666';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, ef.range * 0.85, arcStart + 0.1, arcEnd - 0.1);
          ctx.stroke();
        } else if (ef.type === 'iceball') {
          // 冰球
          var bx = ef.sx + (ef.tx - ef.sx) * progress;
          var by = ef.sy + (ef.ty - ef.sy) * progress;
          ctx.globalAlpha = 0.9;
          // 外发光
          var grad = ctx.createRadialGradient(bx, by, 2, bx, by, 10);
          grad.addColorStop(0, 'rgba(200,230,255,1)');
          grad.addColorStop(0.5, 'rgba(133,193,233,0.6)');
          grad.addColorStop(1, 'rgba(133,193,233,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bx, by, 10, 0, Math.PI * 2);
          ctx.fill();
          // 内核
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(bx, by, 3, 0, Math.PI * 2);
          ctx.fill();
          // 雪花尾迹
          for (var sn = 0; sn < 5; sn++) {
            var sx2 = bx - (ef.tx - ef.sx) * sn * 0.06 + (Math.sin(ef.timer * 20 + sn) * 4);
            var sy2 = by - (ef.ty - ef.sy) * sn * 0.06 + (Math.cos(ef.timer * 15 + sn) * 4);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.7 - sn * 0.12) + ')';
            ctx.beginPath();
            ctx.arc(sx2, sy2, 2 - sn * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // ── 控制区域背景 ──
      var ctrlY = area.h;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, ctrlY, w, h - ctrlY);

      // ── 浮动摇杆 ──
      var js = b.joystick;
      if (js.active) {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(js.baseX, js.baseY, 55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(js.knobX, js.knobY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, area.h, scene.global.screenWidth * 0.4, h - area.h);
        R.drawTextCenter(ctx, '← 触屏移动', scene.global.screenWidth * 0.2, area.h + (h - area.h) / 2 - 8, '#444', 11);
      }

      // ── 技能键（攻击键左边竖排） ──
      var skBtns = b._btnLayout.skills;
      var skNames = [b.skill1, b.skill2];
      for (var si = 0; si < skBtns.length; si++) {
        var sb = skBtns[si];
        var sk = skNames[si];
        var onCD = si === 0 ? b.skill1CD > 0 : b.skill2CD > 0;
        var ready = !onCD && b.resource >= sk.cost;
        ctx.fillStyle = onCD ? '#2a2a2a' : ready ? '#1a3a2a' : '#333';
        ctx.strokeStyle = ready ? '#2ECC71' : onCD ? '#666' : '#555';
        ctx.lineWidth = 2;
        R.roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 10);
        ctx.fill();
        ctx.stroke();
        R.drawTextCenter(ctx, sk.name, sb.x + sb.w / 2, sb.y + 12, '#fff', 11);
        if (onCD) {
          var cdVal = si === 0 ? b.skill1CD : b.skill2CD;
          R.drawTextCenter(ctx, cdVal.toFixed(1) + 's', sb.x + sb.w / 2, sb.y + 30, '#E74C3C', 9);
        } else {
          R.drawTextCenter(ctx, ready ? '就绪' : '' + sk.cost, sb.x + sb.w / 2, sb.y + 30, ready ? '#2ECC71' : '#F39C12', 9);
        }
      }

      // ── 攻击键（右侧大按钮） ──
      var atk = b._btnLayout.attack;
      ctx.fillStyle = '#C0392B';
      ctx.strokeStyle = '#E74C3C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(atk.x + atk.w / 2, atk.y + atk.h / 2, atk.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      R.drawTextCenter(ctx, '攻击', atk.x + atk.w / 2, atk.y + atk.h / 2 - 8, '#fff', 16);
      R.drawTextCenter(ctx, '⚔️', atk.x + atk.w / 2, atk.y + atk.h / 2 + 14, '#fff', 18);

      // ── HP和状态条 ──
      var barX = 16;
      var barW2 = atk.x - barX - 20;
      var hpBarY = ctrlY + 8;
      R.drawBar(ctx, barX, hpBarY, barW2, 10, Math.max(0, b.hero.hp / b.hero.maxHp));
      R.drawTextCenter(ctx, 'HP ' + Math.ceil(b.hero.hp) + '/' + b.hero.maxHp, barX + barW2 / 2, hpBarY - 9, '#fff', 9);

      var resBarY = hpBarY + 13;
      var resColor = b.resourceType === 'rage' ? '#E74C3C' : '#3498DB';
      R.drawBar(ctx, barX, resBarY, barW2, 6, b.resourceMax > 0 ? b.resource / b.resourceMax : 0, resColor);
      R.drawText(ctx, b.resourceName + ' ' + Math.floor(b.resource) + '/' + b.resourceMax, barX + 4, resBarY - 8, '#ccc', 8);

      R.drawText(ctx, 'F' + b.floor + '/' + b.totalFloors + ' | ' + _levelConfig.name, barX + barW2 / 2, resBarY + 3, '#666', 8);

      // ── 日志 ──
      var logY = resBarY + 14;
      var log = b.log.slice(-2);
      for (var li = 0; li < log.length; li++) {
        R.drawText(ctx, log[li], barX, logY + li * 14, '#555', 9);
      }

      // ── 弹窗（仅死亡） ──
      if (b.phase === 'dead') drawOverlay(ctx, w, h, '你已阵亡...\n点击返回', '#E74C3C');
    },

    onTouchStart: function (x, y) {
      if (!b) return;
      calcBtnLayout();

      // 死亡弹窗
      if (b.phase === 'dead') { scene.switchTo(require('./hall')); return; }

      // 右侧按钮：攻击键
      var atk = b._btnLayout.attack;
      if (atk && R.hitTest(x, y, atk.x, atk.y, atk.w, atk.h)) {
        doAttackNearest();
        return;
      }

      // 右侧按钮：技能键
      var skBtns = b._btnLayout.skills;
      for (var si = 0; si < skBtns.length; si++) {
        if (R.hitTest(x, y, skBtns[si].x, skBtns[si].y, skBtns[si].w, skBtns[si].h)) {
          useSkill(skBtns[si].index);
          return;
        }
      }

      // 左侧40%区域 → 浮动摇杆
      if (x < this.global.screenWidth * 0.4) {
        b.joystick.active = true;
        b.joystick.baseX = x;
        b.joystick.baseY = y;
        b.joystick.knobX = x;
        b.joystick.knobY = y;
        b.joystick.dirX = 0;
        b.joystick.dirY = 0;
        b.joystick.dist = 0;
      }
    },

    onTouchMove: function (x, y) {
      if (!b || !b.joystick.active) return;
      var js2 = b.joystick;
      var dx = x - js2.baseX;
      var dy = y - js2.baseY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 55) {
        dx = dx / dist * 55;
        dy = dy / dist * 55;
        dist = 55;
      }
      js2.knobX = js2.baseX + dx;
      js2.knobY = js2.baseY + dy;
      js2.dist = dist;
      if (dist > 3) {
        js2.dirX = dx / dist;
        js2.dirY = dy / dist;
      } else {
        js2.dirX = 0;
        js2.dirY = 0;
      }
    },

    onTouchEnd: function () {
      if (!b) return;
      b.joystick.active = false;
      b.joystick.dirX = 0;
      b.joystick.dirY = 0;
      b.joystick.dist = 0;
    },
  };
};

function drawOverlay(ctx, w, h, text, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, w, h);
  var lines = text.split('\n');
  var startY = h / 2 - (lines.length - 1) * 20;
  for (var i = 0; i < lines.length; i++) {
    R.drawTextCenter(ctx, lines[i], w / 2, startY + i * 40, color, 22);
  }
}
