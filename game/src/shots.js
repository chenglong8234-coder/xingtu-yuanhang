// 截图排练：?shot=start|play|explore|win 时用的场景。
// 每个场景都从全新世界出发，用自动驾驶按真实规则飞一段，
// 所以截图里的每一帧都是游戏自己跑出来的，同一个种子次次相同。
import { STEP } from './config.js';
import { autopilot, EVENT_LOSE, EVENT_WIN, resetWorld, STATUS_LOSE, STATUS_PLAY, STATUS_WIN, stepWorld } from './world.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 7;
const EXPLORE_SECONDS = 18;
const WIN_LIMIT_SECONDS = 280;
// 燃料低于这条线就先回启明站加满，再继续勘测。
const REFUEL_BELOW = 40;
const REFUEL_UNTIL = 92;

/**
 * 自动驾驶跑一步：没油了先回启明站加满，否则朝最近的没去过的行星飞，
 * 靠得够近就停在那儿勘测。返回这一步的输入。
 */
function pilotInput(state, ctx) {
  if (state.fuel < REFUEL_BELOW && !ctx.refueling) {
    ctx.refueling = true;
    state.targetPlanet = null;
    state.waypoint = { x: state.station.x, y: state.station.y };
  }
  if (ctx.refueling) {
    if (state.fuel > REFUEL_UNTIL) {
      ctx.refueling = false;
      state.waypoint = null;
    } else {
      const auto = autopilot(state);
      return { x: auto.x, y: auto.y, collect: false, auto: true };
    }
  }
  if (state.targetPlanet === null) {
    let nearest = null;
    let nearestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.visited) continue;
      const d = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = planet;
      }
    }
    if (nearest) state.targetPlanet = nearest.id;
  }
  const auto = autopilot(state);
  return { x: auto.x, y: auto.y, collect: false, auto: true };
}

/** 按固定步数跑世界，跑到赢、输或时限就停。 */
function runFor(state, seconds) {
  const ctx = { refueling: false };
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(state, STEP, pilotInput(state, ctx));
    if (events & (EVENT_WIN | EVENT_LOSE)) break;
  }
}

/** 按当前状态挑结算屏：赢了画胜利，输了画失败，否则画游戏中。 */
function endScreen(state) {
  if (state.status === STATUS_WIN) return SCREEN_WIN;
  if (state.status === STATUS_LOSE) return SCREEN_LOSE;
  return SCREEN_PLAY;
}

/**
 * 把世界摆成指定的截图场景，返回要画哪张屏、最好成绩是多少。
 * start：标题画面；play：正在飞向第一颗行星；
 * explore：已经勘测了三颗行星，日志满满当当；
 * win：六颗全勘测完的胜利结算。
 */
export function stageShot(name, state) {
  resetWorld(state);
  if (name === 'play') {
    runFor(state, PLAY_SECONDS);
    return { screen: endScreen(state), best: state.discovery };
  }
  if (name === 'explore') {
    runFor(state, EXPLORE_SECONDS);
    return { screen: endScreen(state), best: state.discovery };
  }
  if (name === 'win') {
    runFor(state, WIN_LIMIT_SECONDS);
    return { screen: endScreen(state), best: state.discovery };
  }
  // 默认 start：标题画面，背景里飞船轻轻漂着。
  state.status = 'title';
  for (let i = 0; i < Math.floor(START_SECONDS / STEP); i += 1) {
    stepWorld(state, STEP, { x: 0, y: 0, collect: false, auto: false });
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
