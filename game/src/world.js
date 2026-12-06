// 星图远航的世界：飞船怎么飞、燃料怎么烧、行星怎么采集、
// 发现日志怎么写、什么时候赢、什么时候输。只管规则，不管画画。
import { DOCK_MARGIN, GAME, PLANETS, SHIP, SHIP_START, STATION, SURVEY_TIME, VIEW } from './config.js';

export const EVENT_COLLECT = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;
export const EVENT_REFUEL = 8;

export const STATUS_TITLE = 'title';
export const STATUS_PLAY = 'play';
export const STATUS_WIN = 'win';
export const STATUS_LOSE = 'lose';

/** 飞船到目标点的距离。 */
function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** 建一个全新的世界：飞船停在启明站上方，六颗行星都还没人去过。 */
export function createWorld(random) {
  const state = {
    random,
    status: STATUS_TITLE,
    elapsed: 0,
    timeLeft: GAME.timeLimit,
    fuel: GAME.fuelStart,
    ore: 0,
    data: 0,
    discovery: 0,
    visited: 0,
    ship: {
      x: SHIP_START.x,
      y: SHIP_START.y,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
    },
    // 每颗行星的勘测状态：到访过没有、采集过几次。
    planets: PLANETS.map((p) => ({ ...p, visited: false, trips: 0 })),
    station: { ...STATION },
    // 鼠标点的目标：行星 id，或者一个自由航点。
    targetPlanet: null,
    waypoint: null,
    // 发现日志：最新的一条在最后，画面只显示最后 6 条。
    log: ['任务开始：驾驶晨星号，绘完这片星系的星图。'],
    particles: [],
    loseReason: '',
    docked: null,
    refueling: false,
    // 正在勘测哪颗行星、进度多少（0 到 1）；没在勘测就是 null。
    survey: null,
    // 按 E 是想勘测：飞到下一颗行星时不用再按一次。
    surveyArmed: false,
  };
  return state;
}

/** 重新开一局：状态全部回到起点，日志留一句开场白。 */
export function resetWorld(state) {
  const fresh = createWorld(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.status = STATUS_PLAY;
}

/** 当前靠得最近、能采集的行星，没有就返回 null。 */
export function dockedPlanet(state) {
  for (const planet of state.planets) {
    if (distance(state.ship.x, state.ship.y, planet.x, planet.y) <= planet.radius + DOCK_MARGIN) return planet;
  }
  return null;
}

/** 飞船是不是停在启明站旁边。 */
function atStation(state) {
  return distance(state.ship.x, state.ship.y, state.station.x, state.station.y) <= state.station.radius + 40;
}

/** 往日志里记一条，前面带上任务时间（分:秒）。 */
function addLog(state, text) {
  const total = Math.floor(state.elapsed);
  const stamp = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  state.log.push(`${stamp} ${text}`);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

/** 采集一颗行星：首访给发现点数和全额产出；再访没有新发现。 */
function collect(state, planet) {
  let events = 0;
  if (!planet.visited) {
    planet.visited = true;
    state.visited += 1;
    state.discovery += GAME.discoveryPerPlanet;
    if (planet.resource === 'ore') state.ore += planet.yield;
    else if (planet.resource === 'data') state.data += planet.yield;
    else state.fuel = Math.min(GAME.fuelMax, state.fuel + planet.yield);
    addLog(state, `发现：${planet.find}`);
    events |= EVENT_COLLECT;
  } else {
    addLog(state, `${planet.name}已经勘测过了，没有新发现。`);
  }
  planet.trips += 1;
  if (state.targetPlanet === planet.id) state.targetPlanet = null;
  if (state.visited >= GAME.winPlanets) {
    state.status = STATUS_WIN;
    addLog(state, '星图绘完！六颗行星全部勘测，任务完成。');
    events |= EVENT_WIN;
  }
  return events;
}

/**
 * 自动驾驶：朝目标行星飞，快到了就减速；没有目标就不动。
 * 返回这次要用的推进方向（x、y 各在 -1 到 1 之间）。
 */
export function autopilot(state) {
  const target = state.targetPlanet
    ? state.planets.find((p) => p.id === state.targetPlanet)
    : null;
  const goal = target ?? state.waypoint;
  if (!goal) return { x: 0, y: 0 };
  const dx = goal.x - state.ship.x;
  const dy = goal.y - state.ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 12) {
    // 到了自由航点就清掉；到了行星目标要留着——飞船得悬停在那儿勘测，
    // 勘测完了采集逻辑自己会清目标，不能在这里清，否则勘测刚开始就断掉。
    if (!target) state.waypoint = null;
    return { x: 0, y: 0 };
  }
  // 想达到的速度：离得远就快，离得近就慢，靠得太近就停。
  const want = Math.min(SHIP.maxSpeed, dist * 1.1);
  const wantVx = (dx / dist) * want;
  const wantVy = (dy / dist) * want;
  const steerX = wantVx - state.ship.vx;
  const steerY = wantVy - state.ship.vy;
  const len = Math.hypot(steerX, steerY);
  if (len < 1) return { x: 0, y: 0 };
  return { x: steerX / len, y: steerY / len };
}

/**
 * 世界前进一步（固定 1/60 秒）。
 * input：{ x, y } 是手动推进方向（键盘），collect 是不是按了采集，
 * auto 是不是允许自动驾驶（鼠标点了目标行星时才开）。
 */
export function stepWorld(state, dt, input) {
  if (state.status !== STATUS_PLAY) {
    // 标题画面也要让星星和飞船轻轻动，画面才是活的。
    state.elapsed += dt;
    driftParticles(state, dt);
    return 0;
  }
  let events = 0;
  state.elapsed += dt;
  state.timeLeft -= dt;

  // 手动没推、又点了目标，就让自动驾驶接手。
  let tx = input.x;
  let ty = input.y;
  if (tx === 0 && ty === 0 && input.auto) {
    const auto = autopilot(state);
    tx = auto.x;
    ty = auto.y;
  }
  const thrusting = tx !== 0 || ty !== 0;
  state.ship.thrusting = thrusting;

  if (thrusting) {
    const len = Math.hypot(tx, ty);
    state.ship.vx += (tx / len) * SHIP.accel * dt;
    state.ship.vy += (ty / len) * SHIP.accel * dt;
    state.fuel -= SHIP.thrustFuel * dt;
    spawnThrust(state);
  } else {
    state.fuel -= SHIP.idleFuel * dt;
  }

  // 阻力：松手后飞船慢慢滑停，不是立刻刹死。
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  state.ship.vx *= drag;
  state.ship.vy *= drag;
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > SHIP.maxSpeed) {
    state.ship.vx = (state.ship.vx / speed) * SHIP.maxSpeed;
    state.ship.vy = (state.ship.vy / speed) * SHIP.maxSpeed;
  }
  state.ship.x += state.ship.vx * dt;
  state.ship.y += state.ship.vy * dt;

  // 撞到星图边缘就弹回来。
  if (state.ship.x < SHIP.radius) { state.ship.x = SHIP.radius; state.ship.vx = Math.abs(state.ship.vx) * 0.5; }
  if (state.ship.x > VIEW.width - SHIP.radius) { state.ship.x = VIEW.width - SHIP.radius; state.ship.vx = -Math.abs(state.ship.vx) * 0.5; }
  if (state.ship.y < SHIP.radius) { state.ship.y = SHIP.radius; state.ship.vy = Math.abs(state.ship.vy) * 0.5; }
  if (state.ship.y > VIEW.height - SHIP.radius) { state.ship.y = VIEW.height - SHIP.radius; state.ship.vy = -Math.abs(state.ship.vy) * 0.5; }

  // 飞船朝向跟着速度走，停着就保持上次的方向。
  if (speed > 12) state.ship.angle = Math.atan2(state.ship.vy, state.ship.vx);

  driftParticles(state, dt);

  // 靠在启明站旁边就慢慢加满燃料。
  state.refueling = false;
  if (atStation(state) && state.fuel < GAME.fuelMax) {
    state.fuel = Math.min(GAME.fuelMax, state.fuel + 40 * dt);
    state.refueling = true;
    events |= EVENT_REFUEL;
  }

  // 勘测：靠在行星旁边别走开，进度条走满才算采到。
  // 按 E 是想勘测（飞到下一颗行星也不用再按）；自动驾驶飞到目标行星也会自己勘测。
  state.docked = dockedPlanet(state);
  if (input.collect) state.surveyArmed = true;
  const docked = state.docked;
  const wantSurvey = docked !== null && (state.surveyArmed || state.targetPlanet === docked.id);
  if (wantSurvey && docked) {
    if (!state.survey || state.survey.planet !== docked) {
      state.survey = { planet: docked, progress: 0 };
      addLog(state, `开始勘测${docked.name}…`);
    }
    state.survey.progress += dt / SURVEY_TIME;
    if (state.survey.progress >= 1) {
      state.survey = null;
      state.surveyArmed = false;
      events |= collect(state, docked);
    }
  } else {
    state.survey = null;
    if (!docked) state.surveyArmed = false;
  }

  // 输赢判定：燃料烧光、时间用完、星图绘完。
  if (state.status === STATUS_PLAY && state.fuel <= 0) {
    state.fuel = 0;
    state.status = STATUS_LOSE;
    state.loseReason = '燃料耗尽，晨星号漂流在深空之中。';
    addLog(state, '警告：燃料耗尽。');
    events |= EVENT_LOSE;
  } else if (state.status === STATUS_PLAY && state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.status = STATUS_LOSE;
    state.loseReason = '任务时间耗尽，星图没能绘完。';
    addLog(state, '警告：任务时间耗尽。');
    events |= EVENT_LOSE;
  }
  return events;
}

/** 推进时从船尾喷出一点火星，飞一会儿就灭。 */
function spawnThrust(state) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    state.particles.push({
      x: ship.x + Math.cos(back) * 14 + (state.random() - 0.5) * 6,
      y: ship.y + Math.sin(back) * 14 + (state.random() - 0.5) * 6,
      vx: Math.cos(back) * 60 + (state.random() - 0.5) * 30,
      vy: Math.sin(back) * 60 + (state.random() - 0.5) * 30,
      life: 0.4 + state.random() * 0.2,
      max: 0.6,
    });
  }
  if (state.particles.length > 120) state.particles.splice(0, state.particles.length - 120);
}

/** 火星随时间飘散、熄灭。 */
function driftParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
