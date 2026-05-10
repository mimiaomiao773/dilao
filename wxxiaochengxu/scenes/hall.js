// 大厅场景（横屏 + 楼层选择）
var config = require('../utils/config');
var storage = require('../utils/storage');
var combatPower = require('../utils/combatPower');
var R = require('../core/renderer');
var pixelArt = require('../utils/pixelArt');

var buttons = [];
var levelItems = [];
var floorRects = [];
var scrollOffset = 0;
var maxScroll = 0;
var selectedLevel = null;
var selectedFloor = 0;
var expandedLevelId = -1;
var PAD = 10;

module.exports = {
  init: function () {
    var data = this.global.getSaveData();
    if (!data) return;
    this._data = data;
    scrollOffset = 0;
    selectedLevel = null;
    selectedFloor = 0;
    expandedLevelId = -1;
    this._refreshHero();
    this._refreshLevels();
  },
  onShow: function () {
    var data = this.global.getSaveData();
    this._data = data;
    selectedFloor = 0;
    expandedLevelId = -1;
    this._refreshHero();
    this._refreshLevels();
  },
  _refreshHero: function () {
    var data = this._data;
    var hc = data.currentHero;
    var hd = data[hc];
    var hcfg = config.HEROES[hc];
    var stats = combatPower.getHeroTotalStats(hd, hcfg);
    var cp = combatPower.calculateCombatPower(hd, hcfg);
    this._heroClass = hc;
    this._heroData = hd;
    this._heroConfig = hcfg;
    this._heroStats = stats;
    this._combatPower = cp;
    this._skills = hcfg.skills.map(function (id) {
      var sk = config.SKILLS[id];
      return { id: sk.id, name: sk.name, desc: sk.desc };
    });
  },
  _refreshLevels: function () {
    var data = this._data;
    var completed = data.completedLevels || [];
    var fp = data.floorProgress || {};
    var hl = data[data.currentHero].level;
    this._levels = config.LEVELS.map(function (lv) {
      var done = completed.indexOf(lv.id) !== -1;
      var unlocked = !lv.unlockCondition || completed.indexOf(lv.unlockCondition) !== -1 || hl >= lv.minLevel;
      var boss = config.BOSSES[lv.boss];
      return { id:lv.id, name:lv.name, floors:lv.floors, bossName:boss?boss.name:'???', unlocked:unlocked, completed:done, minLevel:lv.minLevel, highFloor:fp[lv.id]||0 };
    });
  },
  render: function (ctx, w, h) {
    var self = this;
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, w, h);
    R.drawTextCenter(ctx, '关卡选择', w/2, 3, '#F1C40F', 15);

    buttons = [];
    R.drawButton(ctx, PAD, 2, 48, 18, '← 返回', 'rgba(231,76,60,0.4)', '#fff', 10);
    buttons.push({ id:'backToWorld', x:PAD, y:2, w:48, h:18 });

    var hc = self._heroClass;
    var isW = hc === 'warrior';
    var hcfg = self._heroConfig;
    var stats = self._heroStats;
    var hScale = pixelArt.getHeroScale(hc);

    // 左侧面板（紧凑）
    var leftW = 110;
    ctx.fillStyle = isW ? 'rgba(231,76,60,0.12)' : 'rgba(74,144,217,0.12)';
    ctx.strokeStyle = isW ? 'rgba(231,76,60,0.4)' : 'rgba(74,144,217,0.4)';
    ctx.lineWidth = 2;
    R.roundRect(ctx, PAD, 22, leftW, h - 74, 10);
    ctx.fill(); ctx.stroke();

    var heroSprite = pixelArt.getHeroSprite(hc);
    if (heroSprite) pixelArt.drawSpriteCentered(ctx, heroSprite, PAD + leftW/2, 42, hScale);
    R.drawTextCenter(ctx, hcfg.name, PAD+leftW/2, 42+hScale*8+1, '#fff', 10);
    R.drawTextCenter(ctx, 'Lv.'+self._heroData.level, PAD+leftW/2, 42+hScale*8+12, '#F1C40F', 8);

    var attrs = [{l:'HP',v:stats.hp},{l:'ATK',v:stats.atk},{l:'DEF',v:stats.def}];
    var ay = 42 + hScale*8 + 26;
    for (var ai=0; ai<attrs.length; ai++) {
      R.drawText(ctx, attrs[ai].l, PAD+8, ay+ai*14, '#888', 8);
      R.drawText(ctx, String(attrs[ai].v), PAD+leftW-22, ay+ai*14, '#fff', 9);
    }

    var skills = self._skills;
    var sy0 = ay + attrs.length*14 + 2;
    for (var si=0; si<skills.length; si++) {
      var sy2 = sy0 + si*32;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      R.roundRect(ctx, PAD+3, sy2, leftW-6, 26, 4); ctx.fill();
      R.drawText(ctx, skills[si].name, PAD+8, sy2+2, '#F1C40F', 9);
      R.drawText(ctx, skills[si].desc, PAD+8, sy2+14, '#888', 7);
    }

    var btnY3 = h - 46;
    R.drawButton(ctx, PAD+3, btnY3, leftW/2-4, 20, '切换', 'rgba(255,255,255,0.12)', '#ccc', 9);
    buttons.push({ id:'switch', x:PAD+3, y:btnY3, w:leftW/2-4, h:20 });
    R.drawButton(ctx, PAD+leftW/2+1, btnY3, leftW/2-4, 20, '背包', 'rgba(255,255,255,0.12)', '#ccc', 9);
    buttons.push({ id:'backpack', x:PAD+leftW/2+1, y:btnY3, w:leftW/2-4, h:20 });
    R.drawButton(ctx, PAD+3, btnY3+22, leftW-6, 20, '强化', 'rgba(255,255,255,0.12)', '#ccc', 9);
    buttons.push({ id:'enhance', x:PAD+3, y:btnY3+22, w:leftW-6, h:20 });

    // 右侧关卡列表（紧凑）
    var rightX = PAD + leftW + 6;
    var rightW = w - rightX - PAD;
    R.drawText(ctx, '选择关卡', rightX, 22, '#e0e0e0', 11);

    var listY = 36, listH = h - listY - 40, itemH = 24, floorBarH = 24;
    ctx.save();
    ctx.beginPath(); ctx.rect(rightX, listY, rightW, listH); ctx.clip();

    var levels = self._levels;
    var totalH = 0;
    for (var li2=0; li2<levels.length; li2++) {
      totalH += itemH + 1;
      if (levels[li2].id === expandedLevelId && levels[li2].unlocked) totalH += floorBarH + 2;
    }
    maxScroll = Math.max(0, totalH - listH + 8);
    if (scrollOffset<0) scrollOffset=0;
    if (scrollOffset>maxScroll) scrollOffset=maxScroll;

    var curY = listY - scrollOffset;
    levelItems = []; floorRects = [];

    for (var li3=0; li3<levels.length; li3++) {
      var lv = levels[li3];
      var iy = curY;
      var expanded = lv.id === expandedLevelId && lv.unlocked;
      curY += itemH + 1;
      if (expanded) curY += floorBarH + 2;
      if (iy+itemH < listY || iy > listY+listH) continue;

      var sel = selectedLevel && selectedLevel.id === lv.id;
      ctx.fillStyle = lv.unlocked ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.02)';
      ctx.strokeStyle = sel ? '#F1C40F' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = sel ? 2 : 1;
      R.roundRect(ctx, rightX, iy, rightW, itemH, 6);
      ctx.fill(); ctx.stroke();

      R.drawText(ctx, lv.name, rightX+8, iy+3, lv.unlocked?'#e0e0e0':'#555', 10);
      R.drawText(ctx, lv.floors+'层|进度'+lv.highFloor+'/'+lv.floors, rightX+8, iy+15, lv.unlocked?'#777':'#444', 7);

      ctx.textAlign = 'right';
      if (lv.completed) { ctx.fillStyle='#F1C40F'; ctx.font='8px sans-serif'; ctx.fillText('★已通关', rightX+rightW-10, iy+17); }
      else if (lv.unlocked) { ctx.fillStyle='#2ECC71'; ctx.font='8px sans-serif'; ctx.fillText('已解锁', rightX+rightW-10, iy+17); }
      else { ctx.fillStyle='#888'; ctx.font='8px sans-serif'; ctx.fillText('🔒Lv.'+lv.minLevel, rightX+rightW-10, iy+17); }
      ctx.textAlign = 'left';

      levelItems.push({ id:lv.id, x:rightX, y:iy, w:rightW, h:itemH, data:lv });

      if (expanded) {
        var fbY = iy+itemH+1, fbX = rightX+2, fbW2 = rightW-4;
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        R.roundRect(ctx, fbX, fbY, fbW2, floorBarH, 4); ctx.fill();

        var floorW = (fbW2-16)/lv.floors;
        var nextFloor = lv.highFloor+1;
        for (var fi=1; fi<=lv.floors; fi++) {
          var fx = fbX+6+(fi-1)*floorW, fw = floorW-3;
          var done = fi<=lv.highFloor, isNext = fi===nextFloor, locked = fi>nextFloor;
          var selF = selectedFloor===fi && selectedLevel && selectedLevel.id===lv.id;

          ctx.fillStyle = done ? '#27AE60' : isNext ? (selF?'#2980B9':'#1a5276') : '#333';
          ctx.strokeStyle = selF ? '#F1C40F' : 'rgba(255,255,255,0.15)';
          ctx.lineWidth = selF ? 2 : 1;
          R.roundRect(ctx, fx, fbY+2, fw, floorBarH-4, 3);
          ctx.fill(); ctx.stroke();

          ctx.textAlign = 'center';
          if (done) { ctx.fillStyle='#fff'; ctx.font='bold 7px sans-serif'; ctx.fillText('★', fx+fw/2, fbY+floorBarH/2-2); ctx.fillText('F'+fi, fx+fw/2, fbY+floorBarH/2+8); }
          else if (locked) { ctx.fillStyle='#666'; ctx.font='7px sans-serif'; ctx.fillText('🔒', fx+fw/2, fbY+floorBarH/2+2); }
          else { ctx.fillStyle='#fff'; ctx.font='bold 8px sans-serif'; ctx.fillText('F'+fi, fx+fw/2, fbY+floorBarH/2+4); }
          ctx.textAlign = 'left';

          floorRects.push({ levelId:lv.id, floor:fi, x:fx, y:fbY+2, w:fw, h:floorBarH-4, unlocked:!locked });
        }
      }
    }
    ctx.restore();

    var canStart = selectedLevel && selectedLevel.unlocked && selectedFloor>0;
    R.drawButton(ctx, rightX, h-36, rightW, 28, canStart ? selectedLevel.name+' F'+selectedFloor : '选择关卡和楼层', canStart?'#E74C3C':'#555', canStart?'#fff':'#999', 12);
    buttons.push({ id:'start', x:rightX, y:h-36, w:rightW, h:28 });
  },
  update: function () {},
  onTouchStart: function (x, y) {
    var self = this;
    for (var fi=0; fi<floorRects.length; fi++) {
      var fr = floorRects[fi];
      if (R.hitTest(x,y,fr.x,fr.y,fr.w,fr.h) && fr.unlocked) {
        for (var li2=0; li2<self._levels.length; li2++) {
          if (self._levels[li2].id===fr.levelId) { selectedLevel=self._levels[li2]; selectedFloor=fr.floor; return; }
        }
      }
    }
    for (var i=0; i<buttons.length; i++) {
      var btn = buttons[i];
      if (R.hitTest(x,y,btn.x,btn.y,btn.w,btn.h)) {
        if (btn.id==='backToWorld') { self.switchTo(require('./world')); }
        else if (btn.id==='switch') {
          var data = self._data;
          data.currentHero = data.currentHero==='warrior'?'mage':'warrior';
          storage.save(data); self.global.saveData = data; self._data = data;
          self._refreshHero(); self._refreshLevels();
          selectedLevel=null; selectedFloor=0; expandedLevelId=-1; scrollOffset=0;
        } else if (btn.id==='backpack') { self.switchTo(require('./backpack')); }
        else if (btn.id==='enhance') { self.switchTo(require('./enhance')); }
        else if (btn.id==='start') {
          if (selectedLevel && selectedLevel.unlocked && selectedFloor>0) {
            self.switchTo(require('./battle')(selectedLevel.id, selectedFloor));
          }
        }
        return;
      }
    }
    for (var j=0; j<levelItems.length; j++) {
      var item = levelItems[j];
      if (R.hitTest(x,y,item.x,item.y,item.w,item.h)) {
        if (item.data.unlocked) {
          if (expandedLevelId===item.data.id) { expandedLevelId=-1; selectedFloor=0; selectedLevel=null; }
          else { expandedLevelId=item.data.id; selectedLevel=item.data; selectedFloor=0; }
        }
        return;
      }
    }
  },
};
