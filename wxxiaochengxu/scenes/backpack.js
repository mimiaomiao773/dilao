// 背包场景（横屏，左装备右背包+对比弹窗）
var config = require('../utils/config');
var storage = require('../utils/storage');
var equipUtil = require('../utils/equipment');
var combatPower = require('../utils/combatPower');
var R = require('../core/renderer');

var _scene = null;

// 属性名中英文映射
var STAT_CN = {
  atk:'攻击力', hp:'生命值', def:'防御力', atkSpeed:'攻击速度',
  critRate:'暴击率', critDmg:'暴击伤害', dodge:'闪避率',
  lifesteal:'吸血', hpRegen:'生命回复', killHeal:'击杀回复',
  fireDmg:'火焰伤害', iceDmg:'冰霜伤害', rageOnHit:'受击回怒', manaOnHit:'受击回蓝',
};
var scrollOffset = 0;
var maxScroll = 0;
var showDetail = false;
var detailEquip = null;
var detailFrom = '';
var detailSlot = '';
var detailIndex = -1;
var buttons = [];
var equipRects = [];
var invRects = [];
var isDragging = false;
var dragStartY = 0;
var dragStartOffset = 0;
var touchStartX = 0;
var touchStartY2 = 0;
var touchedEquip = null;
var touchedInvItem = null;

module.exports = {
  init: function () {
    _scene = this;
    scrollOffset = 0;
    showDetail = false;
    this._data = this.global.getSaveData();
  },

  onShow: function () { this._data = this.global.getSaveData(); showDetail = false; },

  render: function (ctx, w, h) {
    var data = this._data;
    if (!data) return;
    var heroData = data[data.currentHero];
    var PAD = 10;

    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, w, h);

    // 标题栏
    R.drawText(ctx, '背包', PAD, 8, '#fff', 18);
    R.drawText(ctx, '🪙' + data.currency.gold, w * 0.35, 10, '#F1C40F', 12);
    R.drawText(ctx, '💎' + data.currency.stones, w * 0.50, 10, '#aaa', 12);

    buttons = [];
    equipRects = [];
    invRects = [];

    // ── 左栏：已装备 ──
    var leftX = PAD;
    var leftW = 210;
    var leftTitleY = 32;
    R.drawText(ctx, '已装备', leftX + 6, leftTitleY, '#ccc', 13);

    var eqListY = leftTitleY + 20;
    var eqItemH = 34;
    var slots = config.SLOT_KEYS;
    for (var i = 0; i < slots.length; i++) {
      var key = slots[i];
      var slotCfg = config.SLOTS[key];
      var eq = heroData.equipment[key];
      var ey = eqListY + i * (eqItemH + 3);

      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.strokeStyle = eq ? eq.color : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = eq ? 2 : 1;
      R.roundRect(ctx, leftX, ey, leftW, eqItemH, 6);
      ctx.fill();
      if (eq) ctx.stroke();

      R.drawText(ctx, slotCfg.icon + ' ' + slotCfg.name, leftX + 8, ey + 6, '#aaa', 11);
      if (eq) {
        R.drawText(ctx, eq.name, leftX + 8, ey + 20, eq.color, 10);
        R.drawText(ctx, '+' + eq.enhanceLevel, leftX + leftW - 22, ey + 8, '#888', 9);
      } else {
        R.drawText(ctx, '空', leftX + 8, ey + 20, '#444', 10);
      }

      equipRects.push({
        x: leftX, y: ey, w: leftW, h: eqItemH,
        hasEquip: !!eq, equip: eq, slot: key, from: 'equip',
      });
    }

    // ── 右栏：背包 ──
    var rightX = leftX + leftW + 10;
    var rightW = w - rightX - PAD;
    var rightTitleY = 32;
    var invCount = (data.inventory || []).length;
    R.drawText(ctx, '背包 (' + invCount + '/100)', rightX + 4, rightTitleY, '#ccc', 13);

    var invStartY = rightTitleY + 20;
    var invAreaH = h - invStartY - 50; // 底部留关闭按钮空间
    var cellW = Math.floor((rightW - 8) / 4);
    var cellH = 38;
    var cols = 4;
    var rows = Math.ceil(invCount / cols);

    ctx.save();
    ctx.beginPath();
    ctx.rect(rightX, invStartY, rightW, invAreaH);
    ctx.clip();

    var totalGridH = rows * (cellH + 3);
    maxScroll = Math.max(0, totalGridH - invAreaH + 6);
    if (scrollOffset < 0) scrollOffset = 0;
    if (scrollOffset > maxScroll) scrollOffset = maxScroll;

    var inv = data.inventory || [];
    for (var j = 0; j < inv.length; j++) {
      var item = inv[j];
      var col = j % cols;
      var row = Math.floor(j / cols);
      var cx = rightX + 4 + col * (cellW + 2);
      var cy = invStartY + row * (cellH + 3) - scrollOffset;
      if (cy + cellH < invStartY || cy > invStartY + invAreaH) continue;

      // 格子背景
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 1;
      R.roundRect(ctx, cx, cy, cellW, cellH, 5);
      ctx.fill();
      ctx.stroke();

      // 装备名（截断显示）
      var displayName = item.name.length > 6 ? item.name.substring(0, 5) + '..' : item.name;
      R.drawTextCenter(ctx, displayName, cx + cellW / 2, cy + 4, item.color, 10);
      R.drawTextCenter(ctx, item.slotIcon + ' +' + item.enhanceLevel, cx + cellW / 2, cy + 22, '#888', 8);

      invRects.push({
        x: cx, y: cy, w: cellW, h: cellH,
        data: item, from: 'inventory', index: j,
      });
    }

    if (inv.length === 0) {
      R.drawTextCenter(ctx, '空空如也，去冒险吧!', rightX + rightW / 2, invStartY + 80, '#555', 14);
    }

    ctx.restore();

    // 滚动条
    if (maxScroll > 0) {
      var sbX = w - 6;
      var sbH = invAreaH * (invAreaH / totalGridH);
      var sbY = invStartY + (scrollOffset / maxScroll) * (invAreaH - sbH);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(sbX, sbY, 4, Math.max(20, sbH));
    }

    // ── 关闭按钮 ──
    var closeY = h - 44;
    R.drawButton(ctx, w / 2 - 50, closeY, 100, 34, '关闭', 'rgba(255,255,255,0.12)', '#ccc', 14);
    buttons.push({ id: 'close', x: w / 2 - 50, y: closeY, w: 100, h: 34 });

    // ── 详情弹窗 + 装备对比 ──
    if (showDetail && detailEquip) {
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(0, 0, w, h);

      var mx = w * 0.1, my = h * 0.08;
      var mw = w * 0.8, mh = h * 0.84;
      ctx.fillStyle = '#1a1a2e';
      R.roundRect(ctx, mx, my, mw, mh, 14);
      ctx.fill();

      // 装备名
      R.drawTextCenter(ctx, detailEquip.name, w / 2, my + 16, detailEquip.color, 18);
      R.drawTextCenter(ctx, detailEquip.slotIcon + ' ' + detailEquip.slotName + ' | ' + detailEquip.qualityName + ' +' + detailEquip.enhanceLevel, w / 2, my + 40, '#999', 11);

      // 当前装备 vs 选中装备对比
      var curEquip = detailFrom === 'inventory' ? heroData.equipment[detailEquip.slot] : null;

      // 选中装备的完整属性
      var selStats = equipUtil.getEquipTotalStats(detailEquip);
      var curStats = curEquip ? equipUtil.getEquipTotalStats(curEquip) : {};

      var cy2 = my + 60;
      // 表头
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(mx + 14, cy2, mw - 28, 22);
      R.drawText(ctx, '属性', mx + 22, cy2 + 3, '#aaa', 11);
      if (curEquip) {
        R.drawText(ctx, '当前', mx + mw * 0.35, cy2 + 3, '#888', 11);
      }
      R.drawText(ctx, detailEquip.name.substring(0, 6), mx + mw * 0.62, cy2 + 3, detailEquip.color, 11);
      if (curEquip) {
        R.drawText(ctx, '变化', mx + mw * 0.82, cy2 + 3, '#888', 11);
      }
      cy2 += 26;

      // 所有属性行
      var allKeys = [];
      var allKeysSet = {};
      var addKeys = function (stats) {
        for (var k in stats) {
          if (stats.hasOwnProperty(k) && !allKeysSet[k]) {
            allKeys.push(k);
            allKeysSet[k] = true;
          }
        }
      };
      addKeys(selStats);
      if (curEquip) addKeys(curStats);

      for (var ai = 0; ai < allKeys.length; ai++) {
        var ak = allKeys[ai];
        var sv = selStats[ak] || 0;
        var cv = curStats[ak] || 0;
        var diff = sv - cv;
        var diffStr = diff >= 0 ? '+' + diff : '' + diff;
        var diffColor = diff > 0 ? '#2ECC71' : diff < 0 ? '#E74C3C' : '#888';

        var rowY = cy2 + ai * 20;
        if (rowY > my + mh - 80) break;

        ctx.fillStyle = ai % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.01)';
        ctx.fillRect(mx + 14, rowY - 2, mw - 28, 18);

        R.drawText(ctx, STAT_CN[ak] || ak, mx + 22, rowY, '#ccc', 10);
        if (curEquip) {
          R.drawText(ctx, '' + cv, mx + mw * 0.35, rowY, '#888', 10);
        }
        R.drawText(ctx, '' + sv, mx + mw * 0.62, rowY, detailEquip.color, 10);
        if (curEquip && diff !== 0) {
          R.drawText(ctx, diffStr, mx + mw * 0.82, rowY, diffColor, 10);
        }
      }

      // 操作按钮
      var actY = my + mh - 60;
      var bW = (mw - 60) / 2;
      buttons = [];
      if (detailFrom === 'inventory') {
        R.drawButton(ctx, mx + 16, actY, bW, 34, '⬆ 穿戴', 'rgba(46,204,113,0.25)', '#2ECC71', 13);
        buttons.push({ id: 'equip', x: mx + 16, y: actY, w: bW, h: 34 });
      } else {
        R.drawButton(ctx, mx + 16, actY, bW, 34, '⬇ 卸下', 'rgba(241,196,15,0.25)', '#F1C40F', 13);
        buttons.push({ id: 'unequip', x: mx + 16, y: actY, w: bW, h: 34 });
      }
      R.drawButton(ctx, mx + 26 + bW, actY, bW, 34, '♻ 分解', 'rgba(231,76,60,0.25)', '#E74C3C', 13);
      buttons.push({ id: 'decompose', x: mx + 26 + bW, y: actY, w: bW, h: 34 });
    }
  },

  update: function () {},

  onTouchStart: function (x, y) {
    var s = _scene;
    var data = s.global.getSaveData();
    touchStartX = x;
    touchStartY2 = y;
    touchedEquip = null;
    touchedInvItem = null;

    // 弹窗状态：处理弹窗按钮
    if (showDetail) {
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        if (R.hitTest(x, y, b.x, b.y, b.w, b.h)) {
          handleDetailBtn(b.id, data);
          return;
        }
      }
      showDetail = false;
      return;
    }

    // 关闭按钮
    for (var j = 0; j < buttons.length; j++) {
      if (R.hitTest(x, y, buttons[j].x, buttons[j].y, buttons[j].w, buttons[j].h)) {
        if (buttons[j].id === 'close') {
          s.switchTo(require('./world'));
        }
        return;
      }
    }

    // 记录被触摸的已装备（稍后在touchend判断是否点击）
    for (var ei = 0; ei < equipRects.length; ei++) {
      var er = equipRects[ei];
      if (R.hitTest(x, y, er.x, er.y, er.w, er.h) && er.hasEquip) {
        touchedEquip = er;
        break;
      }
    }

    // 记录被触摸的背包物品
    for (var ii = 0; ii < invRects.length; ii++) {
      var ir = invRects[ii];
      if (R.hitTest(x, y, ir.x, ir.y, ir.w, ir.h)) {
        touchedInvItem = ir;
        break;
      }
    }

    // 背包区域拖拽滚动准备
    var rightX = 210 + 10 + 10;
    var invStartY = 52;
    var invAreaH = this.global.screenHeight - invStartY - 50;
    if (x > rightX && y > invStartY && y < invStartY + invAreaH) {
      isDragging = false; // 先不标记拖拽，等移动超过阈值再标记
      dragStartY = y;
      dragStartOffset = scrollOffset;
    }
  },

  onTouchMove: function (x, y) {
    var dy = Math.abs(y - touchStartY2);
    // 移动超过5px才算拖拽
    if (dy > 5) {
      isDragging = true;
      scrollOffset = dragStartOffset - (y - dragStartY);
    }
  },

  onTouchEnd: function () {
    // 如果没有拖拽（轻点），才显示装备详情
    if (!isDragging) {
      if (touchedEquip) {
        detailEquip = touchedEquip.equip;
        detailFrom = 'equip';
        detailSlot = touchedEquip.slot;
        detailIndex = -1;
        showDetail = true;
      } else if (touchedInvItem) {
        detailEquip = touchedInvItem.data;
        detailFrom = 'inventory';
        detailSlot = '';
        detailIndex = touchedInvItem.index;
        showDetail = true;
      }
    }
    isDragging = false;
    touchedEquip = null;
    touchedInvItem = null;
  },
};

function handleDetailBtn(id, data) {
  var s = _scene;
  var heroData = data[data.currentHero];

  switch (id) {
    case 'close':
      showDetail = false;
      break;
    case 'equip':
      if (detailEquip && detailFrom === 'inventory') {
        var old = heroData.equipment[detailEquip.slot];
        if (old) data.inventory.push(old);
        heroData.equipment[detailEquip.slot] = detailEquip;
        data.inventory.splice(detailIndex, 1);
        storage.save(data);
        s.global.saveData = data;
        s._data = data;
        showDetail = false;
      }
      break;
    case 'unequip':
      if (detailEquip && detailFrom === 'equip') {
        data.inventory.push(detailEquip);
        heroData.equipment[detailSlot] = null;
        storage.save(data);
        s.global.saveData = data;
        s._data = data;
        showDetail = false;
      }
      break;
    case 'decompose':
      if (detailEquip) {
        var mats = equipUtil.decomposeEquip(detailEquip);
        data.currency.gold += mats.gold;
        data.currency.stones += mats.stones;
        if (detailFrom === 'equip') heroData.equipment[detailSlot] = null;
        else data.inventory.splice(detailIndex, 1);
        storage.save(data);
        s.global.saveData = data;
        s._data = data;
        showDetail = false;
      }
      break;
  }
}
