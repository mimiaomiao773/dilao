// 场景管理器
var global = null;
var stack = [];

function topScene() {
  return stack.length > 0 ? stack[stack.length - 1] : null;
}

module.exports = {
  init: function (g) {
    global = g;
  },

  getGlobal: function () {
    return global;
  },

  push: function (scene) {
    if (stack.length > 0) {
      var top = topScene();
      top.onHide && top.onHide();
    }
    stack.push(scene);
    scene.global = global;
    scene.switchTo = function (s) { module.exports.replace(s); };
    scene.init && scene.init();
  },

  pop: function () {
    if (stack.length === 0) return;
    var scene = stack.pop();
    scene.onHide && scene.onHide();
    if (stack.length > 0) {
      topScene().onShow && topScene().onShow();
    }
  },

  replace: function (scene) {
    if (stack.length > 0) {
      var old = stack.pop();
      old.destroy && old.destroy();
    }
    module.exports.push(scene);
  },

  update: function (dt) {
    var top = topScene();
    top && top.update && top.update(dt);
  },

  render: function (ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    var top = topScene();
    top && top.render && top.render(ctx, w, h);
  },

  onTouchStart: function (x, y) {
    var top = topScene();
    top && top.onTouchStart && top.onTouchStart(x, y);
  },

  onTouchMove: function (x, y) {
    var top = topScene();
    top && top.onTouchMove && top.onTouchMove(x, y);
  },

  onTouchEnd: function () {
    var top = topScene();
    top && top.onTouchEnd && top.onTouchEnd();
  },
};
