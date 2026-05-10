// 触摸输入处理
var sceneManager = require('./sceneManager');

var activeScene = null;

module.exports = {
  init: function (canvas) {
    var self = this;

    canvas.addEventListener('touchstart', function (e) {
      e.preventDefault();
      var touch = e.touches[0];
      if (touch) {
        sceneManager.onTouchStart(touch.clientX, touch.clientY);
      }
    });

    canvas.addEventListener('touchmove', function (e) {
      e.preventDefault();
      var touch = e.touches[0];
      if (touch) {
        sceneManager.onTouchMove(touch.clientX, touch.clientY);
      }
    });

    canvas.addEventListener('touchend', function (e) {
      e.preventDefault();
      sceneManager.onTouchEnd();
    });
  },
};
