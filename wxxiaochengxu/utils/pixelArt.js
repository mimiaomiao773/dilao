// 像素精灵渲染器
var sprites = require('./sprites');

/**
 * 根据角色类别获取精灵数据
 */
function getHeroSprite(heroClass) {
  return sprites.HERO_SPRITES[heroClass] || null;
}

function getHeroWalkSprite(heroClass) {
  var key = heroClass + '_walk';
  return sprites.HERO_SPRITES[key] || getHeroSprite(heroClass);
}

function getHeroScale(heroClass) {
  var sprite = getHeroSprite(heroClass);
  if (!sprite || !sprite.length) return 4;
  // 32×32→scale 2 (64px), 16×16→scale 4 (64px)
  return sprite[0].length >= 32 ? 2 : 4;
}

function getMonsterSprite(monsterId) {
  return sprites.MONSTER_SPRITES[monsterId] || null;
}

function getBossSprite(bossId) {
  return sprites.BOSS_SPRITES[bossId] || null;
}

function getSceneBg(levelId) {
  var bgName = sprites.LEVEL_BG[levelId] || 'dungeon';
  return sprites.SCENE_SPRITES[bgName] || null;
}

/**
 * 绘制精灵到 Canvas
 * sprite: 字符串数组
 * x, y: 绘制位置（左上角）
 * scale: 缩放倍数（默认 1 像素 = 1 屏幕像素）
 */
function drawSprite(ctx, sprite, x, y, scale) {
  if (!sprite || !sprite.length) return;
  scale = scale || 2;
  var palette = sprites.PALETTE;

  for (var row = 0; row < sprite.length; row++) {
    var line = sprite[row];
    for (var col = 0; col < line.length; col++) {
      var ch = line[col];
      var color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
  }
}

/**
 * 绘制精灵并居中
 * cx, cy: 中心点位置
 */
function drawSpriteCentered(ctx, sprite, cx, cy, scale) {
  if (!sprite || !sprite.length) return;
  scale = scale || 2;
  var w = sprite[0].length * scale;
  var h = sprite.length * scale;
  drawSprite(ctx, sprite, cx - w / 2, cy - h / 2, scale);
}

/**
 * 绘制精灵并限制在指定区域内（自动缩放适应）
 */
function drawSpriteFit(ctx, sprite, x, y, maxW, maxH) {
  if (!sprite || !sprite.length) return;
  var sw = sprite[0].length;
  var sh = sprite.length;
  var scale = Math.min(Math.floor(maxW / sw), Math.floor(maxH / sh));
  if (scale < 1) scale = 1;
  var w = sw * scale;
  var h = sh * scale;
  drawSprite(ctx, sprite, x + (maxW - w) / 2, y + (maxH - h) / 2, scale);
}

/**
 * 平铺场景背景
 */
function drawTileBackground(ctx, sprite, x, y, w, h, scale) {
  if (!sprite || !sprite.length) return;
  scale = scale || 3;
  var tileW = sprite[0].length * scale;
  var tileH = sprite.length * scale;

  for (var ty = y; ty < y + h; ty += tileH) {
    for (var tx = x; tx < x + w; tx += tileW) {
      drawSprite(ctx, sprite, tx, ty, scale);
    }
  }
}

function getWorldSprite(name) {
  return sprites.WORLD_SPRITES ? sprites.WORLD_SPRITES[name] || null : null;
}

function getGrassBg() {
  return sprites.GRASS_BG || null;
}

function getTileSprite(name) {
  return sprites.TILE_SPRITES ? sprites.TILE_SPRITES[name] || null : null;
}

module.exports = {
  getHeroSprite: getHeroSprite,
  getHeroWalkSprite: getHeroWalkSprite,
  getHeroScale: getHeroScale,
  getMonsterSprite: getMonsterSprite,
  getBossSprite: getBossSprite,
  getSceneBg: getSceneBg,
  getWorldSprite: getWorldSprite,
  getGrassBg: getGrassBg,
  getTileSprite: getTileSprite,
  drawSprite: drawSprite,
  drawSpriteCentered: drawSpriteCentered,
  drawSpriteFit: drawSpriteFit,
  drawTileBackground: drawTileBackground,
};
