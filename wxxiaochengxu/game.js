// 地牢闯关 - 微信小游戏入口
var canvas, ctx, screenWidth, screenHeight, saveData, global;

try {
  // 初始化 Canvas
  canvas = wx.createCanvas();
  if (!canvas) throw new Error('wx.createCanvas() 返回 null');
  ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas.getContext("2d") 返回 null');

  var sysInfo = wx.getSystemInfoSync();
  screenWidth = sysInfo.screenWidth;
  screenHeight = sysInfo.screenHeight;

  canvas.width = screenWidth * sysInfo.pixelRatio;
  canvas.height = screenHeight * sysInfo.pixelRatio;
  ctx.scale(sysInfo.pixelRatio, sysInfo.pixelRatio);

  // 加载存档
  var storage = require('./utils/storage');
  saveData = storage.load();
  if (!saveData) {
    saveData = storage.initNewGame('warrior');
  }

  // 全局状态
  global = {
    canvas: canvas,
    ctx: ctx,
    screenWidth: screenWidth,
    screenHeight: screenHeight,
    saveData: saveData,
    getSaveData: function () { return global.saveData; },
    updateSaveData: function (data) {
      global.saveData = data;
      storage.save(data);
    },
  };

  // 初始化场景管理器
  var sceneManager = require('./core/sceneManager');
  sceneManager.init(global);

  // 初始化输入
  var input = require('./core/input');
  input.init(canvas);

  // 启动世界地图场景
  var worldScene = require('./scenes/world');
  sceneManager.push(worldScene);

  // 游戏主循环
  function gameLoop() {
    try {
      sceneManager.update(1 / 60);
      sceneManager.render(ctx, screenWidth, screenHeight);
    } catch (e) {
      // 渲染错误不中断循环
    }
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);

} catch (err) {
  // 兜底：初始化失败时在 canvas 上显示错误
  canvas = canvas || wx.createCanvas();
  ctx = canvas ? canvas.getContext('2d') : null;
  if (ctx) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 400, 300);
    ctx.fillStyle = '#E74C3C';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('初始化错误:', 10, 30);
    ctx.fillText(err.message || '未知错误', 10, 50);
    ctx.fillStyle = '#888';
    ctx.font = '11px sans-serif';
    ctx.fillText(err.stack || '', 10, 80);
  }
}
