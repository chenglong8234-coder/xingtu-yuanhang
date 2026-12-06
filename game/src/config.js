// 星图远航：全部可调数值都集中在这里，改数值不用碰逻辑。
// 画布逻辑尺寸 1280×720，整张星图一屏放得下，不用镜头跟随。

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;

// 浏览器里存最好成绩用的键。
export const BEST_KEY = 'star-chart-voyage-best';

// 飞船：推进加速度、最高速度、阻力（松手后慢慢滑行）、船体半径、
// 推进时每秒耗燃料、静止时每秒耗燃料。
export const SHIP = {
  accel: 190,
  maxSpeed: 270,
  drag: 0.35,
  radius: 14,
  thrustFuel: 5.0,
  idleFuel: 0.15,
};

// 任务：开局燃料、上限、任务时限（秒）、每颗首访行星给的发现点数。
export const GAME = {
  fuelStart: 100,
  fuelMax: 100,
  timeLimit: 300,
  discoveryPerPlanet: 15,
  winPlanets: 6,
};

// 启明站：出发点，也是唯一能免费加满燃料的地方。
export const STATION = { x: 640, y: 612, radius: 26, name: '启明站' };

// 六颗行星：名字、位置、大小、颜色、产出资源、首次到访的发现。
// 颜色各不相同，截图一眼能分清谁是谁。
export const PLANETS = [
  {
    id: 'chiyan',
    name: '赤焰星',
    kind: '熔岩行星',
    x: 195, y: 175, radius: 34,
    colors: ['#ffd27a', '#ff7a2f', '#8f1d0c'],
    resource: 'ore', yield: 18,
    find: '赤焰星地表流淌着熔岩河，矿石储量丰富。',
  },
  {
    id: 'qinghe',
    name: '青禾星',
    kind: '森林行星',
    x: 430, y: 140, radius: 28,
    colors: ['#c8f7a5', '#4fbf5a', '#14532a'],
    resource: 'data', yield: 14,
    find: '青禾星覆盖着发光菌毯，记录到未知生态信号。',
  },
  {
    id: 'hanyue',
    name: '寒月星',
    kind: '冰封行星',
    x: 770, y: 150, radius: 30,
    colors: ['#eafcff', '#7fd4ef', '#1d5f8a'],
    resource: 'fuel', yield: 30,
    find: '寒月星冰层下有液态燃料湖，补给完成。',
  },
  {
    id: 'jinsha',
    name: '金沙星',
    kind: '沙漠行星',
    x: 890, y: 385, radius: 36,
    colors: ['#ffe9a8', '#e0a83c', '#7a4d12'],
    resource: 'ore', yield: 16,
    find: '金沙星沙丘中埋着古代采矿站的残骸。',
  },
  {
    id: 'zixiao',
    name: '紫霭星',
    kind: '云海行星',
    x: 620, y: 295, radius: 30,
    colors: ['#f3d9ff', '#a55eea', '#3d1a6e'],
    resource: 'data', yield: 16,
    ring: true,
    find: '紫霭星云层里漂浮着发光孢子，数据大丰收。',
  },
  {
    id: 'gubei',
    name: '古碑星',
    kind: '遗迹行星',
    x: 295, y: 435, radius: 26,
    colors: ['#f2f2f2', '#9aa3ad', '#3c4450'],
    resource: 'data', yield: 20,
    find: '古碑星立着一块无人知晓来历的石碑，上面刻满了星图。',
  },
];

// 采集要靠多近：行星半径再加这么多。
export const DOCK_MARGIN = 34;
// 勘测一颗行星要停留这么久（秒）：飞船得待在采集圈里别走开。
export const SURVEY_TIME = 2.5;
// 飞船起飞点（启明站上方）。
export const SHIP_START = { x: 640, y: 540 };
