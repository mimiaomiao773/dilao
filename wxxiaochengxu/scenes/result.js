// 结算场景（工厂函数，横屏布局）
var config = require('../utils/config');
var storage = require('../utils/storage');
var R = require('../core/renderer');

module.exports = function (info) {
  var result = info.result;
  var levelConfig = config.LEVELS.find(function (l) { return l.id === info.levelId; });
  var levelName = levelConfig ? levelConfig.name : '未知关卡';
  var resultIcon, resultTitle, resultColor;
  var nextFloor = info.nextFloor || 0;
  var hasNext = info.hasNextFloor;

  if (result === 'cleared') {
    resultIcon = '🏆';
    resultTitle = '通关!';
    resultColor = '#F1C40F';
  } else if (result === 'dead') {
    resultIcon = '💀';
    resultTitle = '失败';
    resultColor = '#E74C3C';
  } else {
    resultIcon = '🏁';
    resultTitle = '结束';
    resultColor = '#aaa';
  }

  var buttons = [];

  return {
    render: function (ctx, w, h) {
      buttons = [];
      ctx.fillStyle = '#0f0f1a';
      ctx.fillRect(0, 0, w, h);

      // 左半：图标+标题
      R.drawTextCenter(ctx, resultIcon, w * 0.3, h * 0.25, '#fff', 44);
      R.drawTextCenter(ctx, resultTitle, w * 0.3, h * 0.25 + 46, resultColor, 24);
      R.drawTextCenter(ctx, levelName + ' 第' + info.floor + '层', w * 0.3, h * 0.25 + 74, '#888', 12);

      // 右半：统计
      var rx = w * 0.48;
      var rw = w * 0.48;
      var ry = h * 0.1;
      var stats = [
        { l: '经验', v: '+' + info.exp },
        { l: '金币', v: '+' + info.gold },
        { l: '装备', v: info.drops + '件' },
      ];
      for (var i = 0; i < stats.length; i++) {
        R.drawText(ctx, stats[i].l, rx, ry + i * 30, '#888', 14);
        R.drawText(ctx, stats[i].v, rx + 100, ry + i * 30, '#fff', 14);
      }

      // 按钮区
      var btnY = h * 0.55;
      var btnW = 160;
      var btnH = 44;
      var btnGap = 20;
      var totalW = hasNext ? btnW * 3 + btnGap * 2 : btnW * 2 + btnGap;
      var startX = (w - totalW) / 2;

      // 返回大厅
      R.drawButton(ctx, startX, btnY, btnW, btnH, '返回大厅', '#555', '#ccc', 15);
      buttons.push({ id: 'hall', x: startX, y: btnY, w: btnW, h: btnH });

      // 下一层（通关且有下一层）
      if (hasNext) {
        var nx = startX + btnW + btnGap;
        R.drawButton(ctx, nx, btnY, btnW, btnH, '下一层 ▶', '#2980B9', '#fff', 15);
        buttons.push({ id: 'next', x: nx, y: btnY, w: btnW, h: btnH });
      }

      // 重试（失败时）或再战（通关后）
      var rx2 = hasNext ? startX + (btnW + btnGap) * 2 : startX + btnW + btnGap;
      var retryLabel = result === 'dead' ? '重新挑战' : '再战一次';
      R.drawButton(ctx, rx2, btnY, btnW, btnH, retryLabel, '#E74C3C', '#fff', 15);
      buttons.push({ id: 'retry', x: rx2, y: btnY, w: btnW, h: btnH });

      // 底部提示
      R.drawTextCenter(ctx, '点击按钮继续', w / 2, btnY + btnH + 16, '#555', 10);
    },

    update: function () {},

    onTouchStart: function (x, y) {
      var self = this;
      for (var i = 0; i < buttons.length; i++) {
        var btn = buttons[i];
        if (R.hitTest(x, y, btn.x, btn.y, btn.w, btn.h)) {
          if (btn.id === 'hall') {
            self.switchTo(require('./hall'));
          } else if (btn.id === 'next') {
            var battleScene = require('./battle')(info.levelId, nextFloor);
            self.switchTo(battleScene);
          } else if (btn.id === 'retry') {
            var bs = require('./battle')(info.levelId, info.floor);
            self.switchTo(bs);
          }
          return;
        }
      }
    },
  };
};
