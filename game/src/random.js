// 带种子的随机数：同一个种子永远给出同一串数字，
// 截图和录像排练才能每次都一样。算法是 mulberry32。
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 在 [min, max) 里取一个数。 */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** 从数组里按种子挑一个。 */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
