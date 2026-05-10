// 世界地图场景 — 瓦片地图 + 相机 + 碰撞
var config = require('../utils/config');
var storage = require('../utils/storage');
var combatPower = require('../utils/combatPower');
var pixelArt = require('../utils/pixelArt');
var R = require('../core/renderer');

// 瓦片尺寸
var TW = 16, TH = 16;
var TILE_SCALE = 3;
var TILE_PX = TW * TILE_SCALE; // 48px 每格

// 地图: 30列×16行  G=草地1 g=草地2 F=花丛 d=泥土 p=石路 W=墙 T=墙顶 w=水 B=桥 C=悬崖
// c=裂缝位置 h=宝箱位置 t=树(挡路) r=石头(挡路)
// 不可行走: W T w C t r
var TILE_MAP = [
  'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  'WggggggggggggggggggggggggggggW',
  'WggggggFgggggggFgggggggggggggW',
  'WgghggggcgggggggggFggggggggggW',
  'WggggggggggggggggggggggggggggW',
  'WgFggggdgggggggggggggggggggggW',
  'WgggggdddgggrggggggggggggggggW',
  'WgggggdddddggggggggggggggggggW',
  'WgggggdddddgggFggggggggggrgggW',
  'WggggggdddggggggggpppppggggggW',
  'WgggggggdddgggggggppppppgggggW',
  'WggggggggdddgggggpppppppppppgW',
  'WgggggggggdddgggggpppppppppppW',
  'WggggggggggdddrgppppppppppppgW',
  'WgggggFgggggdddddpppppwwwwwwTW',
  'WWWWWWWWWWWWWWWppBBBWWWWWWWWWW',
];

// 碰撞：哪些字符不可行走
var BLOCKED = { W:1, T:1, w:1, C:1, t:1, r:1 };

// 字符→精灵名映射
var TILE_SPRITE_MAP = {
  G:'grass1', g:'grass2', F:'grassFlower', d:'dirt', p:'path',
  W:'wall', T:'wallTop', w:'water', B:'bridge', C:'cliff',
  t:'tree', r:'rock',
};

var MAP_COLS = TILE_MAP[0].length;
var MAP_ROWS = TILE_MAP.length;

// 相机、英雄、状态
var camX = 0, camY = 0;
var heroX = 0, heroY = 0;
var heroSpeed = 240;
// 浮动摇杆（元气骑士风格）
var joystick = { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0, dirX: 0, dirY: 0, dist: 0 };
var JOY_RADIUS = 55;
var heroFacing = 1;
var walkFrame = 0;
var walkTimer = 0;
var btnLayout = {};
var animTimer = 0;
var nearCrack = false;
var nearChest = false;
var snowflakes = [];
var _scene = null;

// 初始化雪和英雄起始位置
function initSnow(mapW, mapH) {
  snowflakes = [];
  for (var i = 0; i < 40; i++) {
    snowflakes.push({
      x: Math.random() * mapW,
      y: Math.random() * mapH,
      r: 1 + Math.random() * 2,
      speed: 15 + Math.random() * 30,
      wind: -10 + Math.random() * 20,
      alpha: 0.3 + Math.random() * 0.5,
    });
  }
}

// 瓦片坐标→精灵坐标
function tileToWorld(col, row) {
  return { x: col * TILE_PX + TILE_PX / 2, y: row * TILE_PX + TILE_PX / 2 };
}

function getTile(col, row) {
  if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return 'W';
  return TILE_MAP[row][col];
}

function isBlocked(col, row) {
  return BLOCKED[getTile(col, row)] ? true : false;
}

function calcLayout(w, h) {
  // 浮动摇杆不需要预设按钮位置
  btnLayout = {};
}

function moveHero(dt) {
  if (!joystick.active || joystick.dist < 5) return;
  var dx = joystick.dirX;
  var dy = joystick.dirY;
  var speedMul = Math.min(1, joystick.dist / JOY_RADIUS); // 离中心越远越快

  var spd = heroSpeed * speedMul;
  var newX = heroX + dx * spd * (dt || 0.1);
  var newY = heroY + dy * spd * (dt || 0.1);

  // 碰撞检测：检查四个角点
  var hw = 10, hh = 12;
  var corners = [
    { x: newX - hw, y: newY - hh },
    { x: newX + hw, y: newY - hh },
    { x: newX - hw, y: newY + hh },
    { x: newX + hw, y: newY + hh },
  ];

  var blocked = false;
  for (var i = 0; i < corners.length; i++) {
    var col = Math.floor(corners[i].x / TILE_PX);
    var row = Math.floor(corners[i].y / TILE_PX);
    if (isBlocked(col, row)) { blocked = true; break; }
  }

  if (!blocked) {
    heroX = newX;
    heroY = newY;
  } else {
    // 分别试X和Y方向
    var testX = heroX + dx * heroSpeed * (dt || 0.1);
    var bx = false;
    for (var j = 0; j < corners.length; j++) {
      var c2 = Math.floor((testX - (j<2 ? hw : -hw)) / TILE_PX);
      var r2 = Math.floor((heroY - (j%2 ? hh : -hh)) / TILE_PX);
      if (isBlocked(c2, r2)) { bx = true; break; }
    }
    if (!bx) heroX = testX;

    var testY = heroY + dy * heroSpeed * (dt || 0.1);
    var by = false;
    for (var k = 0; k < corners.length; k++) {
      var c3 = Math.floor((heroX - (k<2 ? hw : -hw)) / TILE_PX);
      var r3 = Math.floor((testY - (k%2 ? hh : -hh)) / TILE_PX);
      if (isBlocked(c3, r3)) { by = true; break; }
    }
    if (!by) heroY = testY;
  }

  // 边界
  heroX = Math.max(hw, Math.min(MAP_COLS * TILE_PX - hw, heroX));
  heroY = Math.max(hh, Math.min(MAP_ROWS * TILE_PX - hh, heroY));
}

function worldToScreen(wx, wy, cw, ch) {
  return { x: wx - camX + cw/2, y: wy - camY + ch/2 };
}

module.exports = {
  init: function () {
    _scene = this;
    var w = this.global.screenWidth;
    var h = this.global.screenHeight;

    // 找裂缝和宝箱瓦片位置作为英雄出生点附近
    var foundCrack = null, foundChest = null;
    for (var row = 0; row < MAP_ROWS; row++) {
      for (var col = 0; col < MAP_COLS; col++) {
        var ch2 = TILE_MAP[row][col];
        if (ch2 === 'c' && !foundCrack) foundCrack = tileToWorld(col, row);
        if (ch2 === 'h' && !foundChest) foundChest = tileToWorld(col, row);
      }
    }
    // 英雄出生在宝箱附近
    if (foundChest) {
      heroX = foundChest.x + TILE_PX * 2;
      heroY = foundChest.y;
    } else {
      heroX = TILE_PX * 4;
      heroY = TILE_PX * 8;
    }

    initSnow(MAP_COLS * TILE_PX, MAP_ROWS * TILE_PX);
    calcLayout(w, h);
  },

  onShow: function () {
    calcLayout(this.global.screenWidth, this.global.screenHeight);
  },

  update: function () {
    if (joystick.active && joystick.dist > 5) {
      if (joystick.dirX !== 0) heroFacing = joystick.dirX > 0 ? 1 : -1;
      // 走路动画
      walkTimer += 1/60;
      if (walkTimer > 0.18) { walkTimer = 0; walkFrame = walkFrame ? 0 : 1; }
      moveHero(1/60);
    } else {
      walkFrame = 0;
      walkTimer = 0;
    }

    // 飘雪更新
    var mapW = MAP_COLS * TILE_PX;
    var mapH = MAP_ROWS * TILE_PX;
    for (var i = 0; i < snowflakes.length; i++) {
      var s = snowflakes[i];
      s.y += s.speed * 0.016;
      s.x += s.wind * 0.016;
      if (s.y > mapH) { s.y = -5; s.x = Math.random() * mapW; }
      if (s.x < 0) s.x = mapW;
      if (s.x > mapW) s.x = 0;
    }

    // 相机跟随英雄
    var sw = this.global.screenWidth;
    var sh = this.global.screenHeight;
    var areaH = sh * 0.7;
    camX = heroX;
    camY = heroY;
    // 限制相机不超出地图
    camX = Math.max(sw/2, Math.min(MAP_COLS * TILE_PX - sw/2, camX));
    camY = Math.max(areaH/2, Math.min(MAP_ROWS * TILE_PX - areaH/2, camY));
  },

  render: function (ctx, w, h) {
    calcLayout(w, h);
    animTimer += 0.016;

    var areaH = h * 0.7;
    var mapW = MAP_COLS * TILE_PX;
    var mapH = MAP_ROWS * TILE_PX;

    // 背景底色（地图外的区域）
    ctx.fillStyle = '#3a5a2a';
    ctx.fillRect(0, 0, w, areaH);

    // ── 绘制可见瓦片 ──
    var startCol = Math.max(0, Math.floor((camX - w/2) / TILE_PX) - 1);
    var endCol   = Math.min(MAP_COLS-1, Math.ceil((camX + w/2) / TILE_PX) + 1);
    var startRow = Math.max(0, Math.floor((camY - areaH/2) / TILE_PX) - 1);
    var endRow   = Math.min(MAP_ROWS-1, Math.ceil((camY + areaH/2) / TILE_PX) + 1);

    for (var row = startRow; row <= endRow; row++) {
      for (var col = startCol; col <= endCol; col++) {
        var tileChar = TILE_MAP[row][col];
        // 交互物件（crack, chest）绘制特殊精灵
        if (tileChar === 'c') {
          var cPos = tileToWorld(col, row);
          var cs = worldToScreen(cPos.x, cPos.y, w, areaH);
          var crackSprite = pixelArt.getWorldSprite('crack');
          if (crackSprite) pixelArt.drawSpriteCentered(ctx, crackSprite, cs.x, cs.y, 3);
          // 脉动
          var pulse = 1 + Math.sin(animTimer * 4) * 0.15;
          ctx.globalAlpha = 0.3 + Math.sin(animTimer * 3) * 0.25;
          ctx.fillStyle = '#85c1e9';
          ctx.beginPath();
          ctx.arc(cs.x, cs.y, 28 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.globalAlpha = 0.5 + Math.sin(animTimer * 5) * 0.3;
          ctx.fillStyle = '#d6eaf8';
          ctx.beginPath();
          ctx.arc(cs.x, cs.y, 14 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (tileChar === 'h') {
          var hPos = tileToWorld(col, row);
          var hs = worldToScreen(hPos.x, hPos.y, w, areaH);
          var chestSprite = pixelArt.getWorldSprite('chest');
          if (chestSprite) pixelArt.drawSpriteCentered(ctx, chestSprite, hs.x, hs.y + 2, 3);
        } else {
          var spriteName = TILE_SPRITE_MAP[tileChar];
          if (spriteName) {
            var sprite = pixelArt.getTileSprite(spriteName) || pixelArt.getWorldSprite(spriteName);
            if (sprite) {
              var pos = tileToWorld(col, row);
              var sc = worldToScreen(pos.x, pos.y, w, areaH);
              // 水波动画
              if (tileChar === 'w' && Math.floor(animTimer * 3) % 2 === 0) {
                ctx.globalAlpha = 0.85;
              }
              pixelArt.drawSpriteCentered(ctx, sprite, sc.x, sc.y, TILE_SCALE);
              ctx.globalAlpha = 1;
            }
          }
        }
      }
    }

    // ── 飘雪 ──
    for (var si = 0; si < snowflakes.length; si++) {
      var sf = snowflakes[si];
      var sp = worldToScreen(sf.x, sf.y, w, areaH);
      if (sp.x >= -10 && sp.x <= w + 10 && sp.y >= -10 && sp.y <= areaH + 10) {
        ctx.fillStyle = 'rgba(255,255,255,' + sf.alpha + ')';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sf.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ── 英雄（摆动+朝向） ──
    var hp = worldToScreen(heroX, heroY, w, areaH);
    var sway = Math.sin(animTimer * 4) * 2;
    var hc = this.global.getSaveData().currentHero;
    var heroSprite = walkFrame ? pixelArt.getHeroWalkSprite(hc) : pixelArt.getHeroSprite(hc);
    var hScale = pixelArt.getHeroScale(hc);
    ctx.save();
    ctx.translate(hp.x, hp.y + sway);
    if (heroFacing < 0) ctx.scale(-1, 1);
    if (heroSprite) pixelArt.drawSpriteCentered(ctx, heroSprite, 0, 0, hScale);
    ctx.restore();

    // 英雄影子（画在脚底基准线）
    var heroPixelH = heroSprite ? heroSprite.length : 16;
    var heroDisplayH = heroPixelH * hScale;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.save();
    ctx.translate(hp.x, hp.y + heroDisplayH / 2);
    ctx.scale(1, 0.3);
    ctx.beginPath();
    ctx.arc(0, 0, heroDisplayH * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // ── 控制区 ──
    var ctrlY = areaH;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, ctrlY, w, h - ctrlY);

    // 浮动摇杆（激活时绘制）
    if (joystick.active) {
      // 底座圈
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joystick.baseX, joystick.baseY, JOY_RADIUS, 0, Math.PI * 2);
      ctx.stroke();
      // 底座填充
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();

      // 摇杆头
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(joystick.knobX, joystick.knobY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 提示：左侧触屏移动
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, ctrlY, w * 0.4, h - ctrlY);
      R.drawTextCenter(ctx, '← 触屏移动', w * 0.2, ctrlY + (h-ctrlY)/2 - 8, '#444', 11);
    }

    // ── 距离检测 ──
    nearCrack = false;
    nearChest = false;
    for (var r2 = 0; r2 < MAP_ROWS; r2++) {
      for (var c2 = 0; c2 < MAP_COLS; c2++) {
        var ch2 = TILE_MAP[r2][c2];
        if (ch2 !== 'c' && ch2 !== 'h') continue;
        var objPos = tileToWorld(c2, r2);
        var dx2 = heroX - objPos.x;
        var dy2 = heroY - objPos.y;
        var d2 = Math.sqrt(dx2*dx2 + dy2*dy2);
        if (d2 < TILE_PX * 1.6) {
          if (ch2 === 'c') nearCrack = true;
          if (ch2 === 'h') nearChest = true;
        }
      }
    }

    // ── 提示区 ──
    var promptY = ctrlY + 2;
    if (nearCrack) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(w*0.2, promptY, w*0.6, h-ctrlY-4);
      R.drawTextCenter(ctx, '⚔️ 进入地牢关卡?', w/2, promptY+10, '#F1C40F', 14);
      var bw = 70, bh = 30, bx = w/2 - bw - 20;
      R.drawButton(ctx, bx, promptY+28, bw, bh, '是', '#27AE60', '#fff', 15);
      btnLayout.btnCrackYes = { x:bx, y:promptY+28, w:bw, h:bh };
      R.drawButton(ctx, bx+bw+40, promptY+28, bw, bh, '否', '#555', '#aaa', 15);
      btnLayout.btnCrackNo  = { x:bx+bw+40, y:promptY+28, w:bw, h:bh };
    } else if (nearChest) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(w*0.2, promptY, w*0.6, h-ctrlY-4);
      R.drawTextCenter(ctx, '🎒 打开装备背包?', w/2, promptY+10, '#F1C40F', 14);
      var bw2 = 70, bh2 = 30, bx2 = w/2 - bw2 - 20;
      R.drawButton(ctx, bx2, promptY+28, bw2, bh2, '是', '#27AE60', '#fff', 15);
      btnLayout.btnChestYes = { x:bx2, y:promptY+28, w:bw2, h:bh2 };
      R.drawButton(ctx, bx2+bw2+40, promptY+28, bw2, bh2, '否', '#555', '#aaa', 15);
      btnLayout.btnChestNo  = { x:bx2+bw2+40, y:promptY+28, w:bw2, h:bh2 };
    } else {
      btnLayout.btnCrackYes = null;
      btnLayout.btnCrackNo = null;
      btnLayout.btnChestYes = null;
      btnLayout.btnChestNo = null;
      R.drawTextCenter(ctx, '探索世界，寻找地牢入口...', w/2, promptY+18, '#555', 10);
    }

    // 英雄信息
    var data = this.global.getSaveData();
    var hc = data.currentHero;
    var heroConfig = config.HEROES[hc];
    var heroData = data[hc];
    var cp = combatPower.calculateCombatPower(heroData, heroConfig);
    var infoX = 16;
    R.drawText(ctx, heroConfig.name + ' Lv.' + heroData.level + ' | ' + cp, infoX, ctrlY+8, '#F1C40F', 11);
    var fp = data.floorProgress || {};
    var maxDone = 0;
    for (var k in fp) { if (fp.hasOwnProperty(k) && fp[k] > maxDone) maxDone = fp[k]; }
    R.drawText(ctx, '最高楼层: ' + maxDone, infoX, ctrlY+26, '#888', 10);
  },

  onTouchStart: function (x, y) {
    // 交互提示按钮（右侧）
    if (nearCrack && btnLayout.btnCrackYes && R.hitTest(x, y, btnLayout.btnCrackYes.x, btnLayout.btnCrackYes.y, btnLayout.btnCrackYes.w, btnLayout.btnCrackYes.h)) {
      _scene.switchTo(require('./hall')); return;
    }
    if (nearCrack && btnLayout.btnCrackNo && R.hitTest(x, y, btnLayout.btnCrackNo.x, btnLayout.btnCrackNo.y, btnLayout.btnCrackNo.w, btnLayout.btnCrackNo.h)) {
      heroX -= TILE_PX; return;
    }
    if (nearChest && btnLayout.btnChestYes && R.hitTest(x, y, btnLayout.btnChestYes.x, btnLayout.btnChestYes.y, btnLayout.btnChestYes.w, btnLayout.btnChestYes.h)) {
      _scene.switchTo(require('./backpack')); return;
    }
    if (nearChest && btnLayout.btnChestNo && R.hitTest(x, y, btnLayout.btnChestNo.x, btnLayout.btnChestNo.y, btnLayout.btnChestNo.w, btnLayout.btnChestNo.h)) {
      heroX += TILE_PX; return;
    }

    // 左侧40%区域 → 激活浮动摇杆
    if (x < this.global.screenWidth * 0.4) {
      joystick.active = true;
      joystick.baseX = x;
      joystick.baseY = y;
      joystick.knobX = x;
      joystick.knobY = y;
      joystick.dirX = 0;
      joystick.dirY = 0;
      joystick.dist = 0;
    }
  },

  onTouchMove: function (x, y) {
    if (!joystick.active) return;
    // 摇杆头跟随手指，限制在底座半径内
    var dx = x - joystick.baseX;
    var dy = y - joystick.baseY;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > JOY_RADIUS) {
      dx = dx / dist * JOY_RADIUS;
      dy = dy / dist * JOY_RADIUS;
      dist = JOY_RADIUS;
    }
    joystick.knobX = joystick.baseX + dx;
    joystick.knobY = joystick.baseY + dy;
    joystick.dist = dist;
    if (dist > 3) {
      joystick.dirX = dx / dist;
      joystick.dirY = dy / dist;
    } else {
      joystick.dirX = 0;
      joystick.dirY = 0;
    }
  },

  onTouchEnd: function () {
    joystick.active = false;
    joystick.dirX = 0;
    joystick.dirY = 0;
    joystick.dist = 0;
  },
};
