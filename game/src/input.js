// 输入：键盘管推进和功能键，鼠标点行星定目标、点空白定航点。
// 画面是 1280×720 的逻辑尺寸，鼠标坐标要按画布缩放换算回来。
import { VIEW } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_COLLECT = 4;

/** 方向键和 WASD 都认。 */
const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function onKeyDown(event) {
    if (event.code in KEY_DIRS) {
      keys.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyE') {
      actions |= ACTION_COLLECT;
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    click = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
    // 点一下也算确认（标题画面点一下就开局）。
    actions |= ACTION_CONFIRM;
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onClick);

  return {
    /** 当前推进方向（x、y 各在 -1 到 1 之间）。 */
    direction() {
      let x = 0;
      let y = 0;
      for (const code of keys) {
        const dir = KEY_DIRS[code];
        if (!dir) continue;
        x += dir[0];
        y += dir[1];
      }
      if (x !== 0 && y !== 0) {
        const len = Math.hypot(x, y);
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    /** 取走这一帧攒下的动作（确认、暂停、采集），取完清零。 */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** 取走这一帧的鼠标点击，没有就返回 null。 */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
