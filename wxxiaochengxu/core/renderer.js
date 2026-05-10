// 通用渲染工具

/** 绘制圆角矩形路径 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/** 绘制按钮 */
function drawButton(ctx, x, y, w, h, text, color, textColor, fontSize) {
  const r = 10;
  ctx.fillStyle = color || '#444';
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();

  ctx.fillStyle = textColor || '#fff';
  ctx.font = (fontSize || 16) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
}

/** 绘制文本 */
function drawText(ctx, text, x, y, color, fontSize) {
  ctx.fillStyle = color || '#fff';
  ctx.font = (fontSize || 14) + 'px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

/** 绘制居中文本 */
function drawTextCenter(ctx, text, x, y, color, fontSize) {
  ctx.fillStyle = color || '#fff';
  ctx.font = (fontSize || 14) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

/** 绘制血条 */
function drawBar(ctx, x, y, w, h, ratio, color) {
  ctx.fillStyle = '#333';
  ctx.fillRect(x, y, w, h);
  if (ratio > 0) {
    ctx.fillStyle = color || (ratio > 0.5 ? '#2ECC71' : ratio > 0.2 ? '#F39C12' : '#E74C3C');
    ctx.fillRect(x, y, w * Math.max(0, ratio), h);
  }
}

/** 点击碰撞检测 */
function hitTest(px, py, rx, ry, rw, rh) {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}

module.exports = {
  roundRect,
  drawButton,
  drawText,
  drawTextCenter,
  drawBar,
  hitTest,
};
