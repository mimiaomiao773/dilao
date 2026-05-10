// 强化场景
var config = require('../utils/config');
var storage = require('../utils/storage');
var R = require('../core/renderer');

var selectedEquip = null;
var selectedFrom = '';
var selectedSlot = '';
var selectedIndex = -1;
var canEnhance = false;
var enhanceChance = 100;
var enhanceCost = 0;
var enhanceStones = 0;
var message = '';
var buttons = [];
var itemRects = [];

var _scene = null;

function getEnhanceInfo(level) {
  var rates = config.ENHANCE.rates;
  for (var i = rates.length - 1; i >= 0; i--) {
    if (level >= rates[i].level) {
      return rates[i];
    }
  }
  return rates[0];
}

module.exports = {
  init: function () {
    _scene = this;
    selectedEquip = null;
    message = '';
    var data = this.global.getSaveData();
    this._data = data;
  },

  onShow: function () {
    this._data = this.global.getSaveData();
    selectedEquip = null;
    message = '';
  },

  render: function (ctx, w, h) {
    var data = this._data;
    if (!data) return;
    var heroData = data[data.currentHero];
    var PAD = 16;

    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, w, h);

    R.drawTextCenter(ctx, '强化装备', w / 2, 16, '#fff', 22);
    R.drawText(ctx, '💎 ' + data.currency.stones + ' 强化石 | 🪙 ' + data.currency.gold + ' 金币', PAD, 46, '#F1C40F', 13);

    // 说明
    R.drawText(ctx, '选择要强化的已装备物品', PAD, 72, '#888', 12);
    R.drawText(ctx, '1~9级 100%成功 | 10~15级 70% | 16~18级 50% | 19~20级 30%', PAD, 88, '#666', 10);

    // 装备列表
    var slots = config.SLOT_KEYS;
    var listY = 104;
    var itemH = 50;
    itemRects = [];

    for (var i = 0; i < slots.length; i++) {
      var key = slots[i];
      var eq = heroData.equipment[key];
      var iy = listY + i * (itemH + 4);

      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = selectedEquip === eq ? 2 : 1;
      ctx.strokeStyle = selectedEquip === eq ? '#F1C40F' : 'rgba(255,255,255,0.1)';
      R.roundRect(ctx, PAD, iy, w - PAD * 2, itemH, 8);
      ctx.fill();
      ctx.stroke();

      if (eq) {
        R.drawText(ctx, eq.name, PAD + 12, iy + 8, eq.color, 14);
        R.drawText(ctx, eq.qualityName + ' +' + eq.enhanceLevel + ' | ' + eq.slotName, PAD + 12, iy + 28, '#888', 11);
        itemRects.push({ x: PAD, y: iy, w: w - PAD * 2, h: itemH, data: eq, from: 'equip', slot: key });
      } else {
        var slotCfg = config.SLOTS[key];
        R.drawText(ctx, slotCfg.icon + ' ' + slotCfg.name + ' — 空', PAD + 12, iy + 16, '#555', 14);
      }
    }

    // 选中装备的详情
    var detailY = listY + slots.length * (itemH + 4) + 16;
    if (selectedEquip) {
      var info = getEnhanceInfo(selectedEquip.enhanceLevel);
      enhanceChance = info.success;
      enhanceCost = config.ENHANCE.costPerLevel + selectedEquip.enhanceLevel * 50;
      enhanceStones = config.ENHANCE.stonePerLevel + Math.floor(selectedEquip.enhanceLevel / 5);
      canEnhance = selectedEquip.enhanceLevel < config.ENHANCE.maxLevel &&
        data.currency.gold >= enhanceCost &&
        data.currency.stones >= enhanceStones;

      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      R.roundRect(ctx, PAD, detailY, w - PAD * 2, 100, 10);
      ctx.fill();

      R.drawText(ctx, selectedEquip.name + ' +' + selectedEquip.enhanceLevel + ' → +' + (selectedEquip.enhanceLevel + 1), PAD + 14, detailY + 10, selectedEquip.color, 15);
      R.drawText(ctx, '成功率: ' + enhanceChance + '%', PAD + 14, detailY + 32, enhanceChance >= 70 ? '#2ECC71' : enhanceChance >= 40 ? '#F39C12' : '#E74C3C', 13);
      R.drawText(ctx, '消耗: 🪙' + enhanceCost + '  💎' + enhanceStones, PAD + 14, detailY + 52, '#ccc', 13);
      R.drawText(ctx, '失败惩罚: 降' + info.failPenalty + '级', PAD + 14, detailY + 72, '#E74C3C', 12);

      var btnW = (w - PAD * 3) / 2;
      var btnY2 = detailY + 108;
      R.drawButton(ctx, PAD, btnY2, btnW, 40,
        '强化 (+' + Math.floor(selectedEquip.fixedValue * 0.05) + ' 属性)',
        canEnhance ? '#E74C3C' : '#555',
        canEnhance ? '#fff' : '#999', 13);
      buttons = [{ id: 'enhance', x: PAD, y: btnY2, w: btnW, h: 40 }];

      // 红色升金提示
      if (selectedEquip.quality === 'red' && selectedEquip.enhanceLevel >= 17) {
        R.drawText(ctx, '✨ 强化成功有5%几率升阶为不朽(金)!', PAD + 14, detailY + 88, '#F1C40F', 11);
      }
    } else {
      buttons = [];
    }

    // 消息
    if (message) {
      var msgY = detailY + (selectedEquip ? 155 : 20);
      R.drawTextCenter(ctx, message, w / 2, msgY, '#2ECC71', 14);
    }

    // 关闭按钮
    var closeY = h - 56;
    R.drawButton(ctx, w / 2 - 40, closeY, 80, 36, '关闭', 'rgba(255,255,255,0.1)', '#ccc', 14);
    buttons.push({ id: 'close', x: w / 2 - 40, y: closeY, w: 80, h: 36 });
  },

  update: function () {},

  onTouchStart: function (x, y) {
    var s = _scene;

    // 按钮
    for (var i = 0; i < buttons.length; i++) {
      if (R.hitTest(x, y, buttons[i].x, buttons[i].y, buttons[i].w, buttons[i].h)) {
        if (buttons[i].id === 'close') {
          s.switchTo(require('./world'));
        } else if (buttons[i].id === 'enhance' && canEnhance) {
          doEnhance();
        }
        return;
      }
    }

    // 选择装备
    for (var j = 0; j < itemRects.length; j++) {
      if (R.hitTest(x, y, itemRects[j].x, itemRects[j].y, itemRects[j].w, itemRects[j].h)) {
        selectedEquip = itemRects[j].data;
        selectedFrom = itemRects[j].from;
        selectedSlot = itemRects[j].slot;
        message = '';
        return;
      }
    }
  },
};

function doEnhance() {
  var s = _scene;
  var data = s.global.getSaveData();
  var heroData = data[data.currentHero];
  var info = getEnhanceInfo(selectedEquip.enhanceLevel);

  data.currency.gold -= enhanceCost;
  data.currency.stones -= enhanceStones;

  var roll = Math.random() * 100;
  if (roll < info.success) {
    selectedEquip.enhanceLevel++;
    selectedEquip.fixedValue = Math.floor(selectedEquip.fixedValue * 1.05);

    // 红色升金检查
    if (selectedEquip.quality === 'red' && selectedEquip.enhanceLevel >= config.ENHANCE.redToGold.minLevel) {
      if (Math.random() * 100 < config.ENHANCE.redToGold.chance) {
        selectedEquip.quality = 'gold';
        selectedEquip.qualityName = config.QUALITY.gold.name;
        selectedEquip.color = config.QUALITY.gold.color;
        message = '🎉 恭喜! 装备升阶为不朽(金)!';
        storage.save(data);
        s.global.saveData = data;
        return;
      }
    }

    message = '强化成功! +' + (selectedEquip.enhanceLevel) + ' 级';
  } else {
    if (info.failPenalty > 0) {
      selectedEquip.enhanceLevel = Math.max(0, selectedEquip.enhanceLevel - info.failPenalty);
      message = '强化失败! 降了' + info.failPenalty + '级...';
    } else {
      message = '强化失败!';
    }
  }

  storage.save(data);
  s.global.saveData = data;
}
