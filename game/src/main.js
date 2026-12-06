// 启动和主循环：每帧读输入、按 1/60 秒推进世界、画出来。
// 标题、游戏中、暂停、胜利、失败五张屏在这里切换。
//
// ?seed=N 固定随机种子；?shot=start|play|explore|win（可加 &seed=N）
// 不跑循环，直接摆好那个场景画两遍，立起 window.__shotReady 给截图用。
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LOSE, EVENT_WIN, resetWorld, STATUS_LOSE, STATUS_PLAY, STATUS_WIN, stepWorld } from './world.js';
import { ACTION_COLLECT, ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** 一帧最多补这么多时间；切走标签页回来不补旧账。 */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // 存不下（隐私窗口）也不要紧，最好成绩只留这一局。
  }
}

/** 截图模式：摆场景、画两遍、立旗。 */
function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** 正常玩：标题 → 游戏中 ⇄ 暂停 → 胜利 / 失败 → 再玩一次。 */
function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // 这一帧有没有按 E（勘测）：由 step() 在第一步里消耗掉。
  let collectPulse = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(state);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('游戏中。飞向行星，靠近后按 E 勘测。');
  }

  function endGame() {
    screen = state.status === STATUS_WIN ? SCREEN_WIN : SCREEN_LOSE;
    if (state.discovery > best) {
      best = state.discovery;
      saveBest(best);
    }
    announce(state.status === STATUS_WIN ? `任务完成。发现 ${state.discovery} 点。` : `任务失败。发现 ${state.discovery} 点。`);
  }

  /** 鼠标点一下：点中行星就自动飞过去，点空白就定个航点。 */
  function handleClick() {
    const click = input.takeClick();
    if (!click || screen !== SCREEN_PLAY) return;
    for (const planet of state.planets) {
      if (Math.hypot(planet.x - click.x, planet.y - click.y) <= planet.radius + 34) {
        state.targetPlanet = planet.id;
        state.waypoint = null;
        return;
      }
    }
    state.targetPlanet = null;
    state.waypoint = { x: click.x, y: click.y };
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_LOSE)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('已暂停。');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('游戏中。');
    }
    if (screen === SCREEN_PLAY && actions & ACTION_COLLECT) {
      collectPulse = true;
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(state, STEP, { x: 0, y: 0, collect: false, auto: false });
      return;
    }
    const dir = input.direction();
    const pulse = collectPulse;
    collectPulse = false;
    const events = stepWorld(state, STEP, { x: dir.x, y: dir.y, collect: pulse, auto: true });
    if (events & (EVENT_WIN | EVENT_LOSE)) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best);
  }

  // 切走标签页就暂停，回来燃料不会偷偷烧光。
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('已暂停。');
    }
  });

  announce('星图远航。按空格或点击画面开始。');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
