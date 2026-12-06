// 画画：星空、行星、启明站、晨星号、顶栏资源、发现日志，
// 再加上开始、暂停、胜利、失败四张全屏面板。只管画，不管规则。
import { VIEW } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const FONT = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const LOG_X = 1006;
const LOG_WIDTH = 258;

/** 按字宽把一行中文拆成几行，塞进指定宽度里。 */
function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  // 星空是固定的：同一个种子，同一片星星，截图次次都一样。
  const starRandom = createRandom(20261205);
  const stars = [];
  for (let i = 0; i < 210; i += 1) {
    stars.push({
      x: starRandom() * VIEW.width,
      y: starRandom() * VIEW.height,
      r: 0.5 + starRandom() * 1.4,
      phase: starRandom() * Math.PI * 2,
      speed: 0.4 + starRandom() * 1.2,
    });
  }
  const nebulas = [
    { x: 220, y: 130, r: 260, color: 'rgba(124, 77, 255, 0.10)' },
    { x: 900, y: 480, r: 300, color: 'rgba(45, 212, 191, 0.08)' },
    { x: 620, y: 90, r: 200, color: 'rgba(255, 122, 47, 0.07)' },
    { x: 120, y: 560, r: 220, color: 'rgba(56, 130, 246, 0.08)' },
  ];

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.floor(VIEW.width * scale);
    canvas.height = Math.floor(VIEW.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function drawBackground(time) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#060a1d');
    g.addColorStop(0.55, '#0a1030');
    g.addColorStop(1, '#120e2a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const n of nebulas) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, n.color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * s.speed + s.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#dbe7ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(planet, time, targeted, docked) {
    const { x, y, radius: r } = planet;
    if (targeted || docked) {
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = docked ? '#ffd166' : 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = docked ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r + 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 球体：亮面在左上，暗面在右下，看着像个真星球。
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, planet.colors[0]);
    g.addColorStop(0.55, planet.colors[1]);
    g.addColorStop(1, planet.colors[2]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // 表面纹理：几块深色斑点，每颗星位置不同。
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    const spots = [
      [-0.35, 0.2, 0.3], [0.3, -0.25, 0.22], [0.1, 0.45, 0.26], [-0.15, -0.5, 0.18],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(x + sx * r, y + sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.ring) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.7, r * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 名字和种类，写在星球上方。
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText(planet.name, x, y - r - 24);
    ctx.fillStyle = 'rgba(219, 231, 255, 0.75)';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(planet.kind, x, y - r - 7);
    if (planet.visited) {
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('✓ 已勘测', x, y + r + 22);
    } else if (targeted) {
      ctx.fillStyle = '#ffd166';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('目标：靠近后自动勘测', x, y + r + 22);
    }
  }

  /** 正在勘测的行星上方画一条进度条，扫到满格才算采到。 */
  function drawSurvey(state) {
    const survey = state.survey;
    if (!survey) return;
    const planet = survey.planet;
    const bw = 110;
    const bx = planet.x - bw / 2;
    const by = planet.y - planet.radius - 48;
    ctx.fillStyle = 'rgba(4, 8, 24, 0.8)';
    ctx.fillRect(bx - 8, by - 18, bw + 16, 34);
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('勘测中…', planet.x, by - 5);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(bx, by, bw * Math.min(1, survey.progress), 8);
    ctx.textAlign = 'left';
  }

  function drawStation(station, time, refueling) {
    const { x, y, radius: r } = station;
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // 站体：六边形舱体加一根天线，灯一闪一闪。
    ctx.fillStyle = '#1e3a5f';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y - r - 18);
    ctx.stroke();
    const blink = 0.5 + 0.5 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 209, 102, ${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(x, y - r - 20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('启明站 · 补给', x, y + r + 20);
    if (refueling) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText('正在加注燃料…', x, y + r + 40);
    }
  }

  function drawShip(ship, time) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 12; // 尾焰长度固定，截图才稳定
      const fg = ctx.createLinearGradient(-12, 0, -12 - flicker - 14, 0);
      fg.addColorStop(0, 'rgba(255, 214, 102, 0.95)');
      fg.addColorStop(1, 'rgba(255, 90, 31, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-12 - flicker - 14, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }
    // 船体：尖头三角加驾驶舱，看着就是一艘勘测飞船。
    const bg = ctx.createLinearGradient(-14, 0, 18, 0);
    bg.addColorStop(0, '#8fb8d8');
    bg.addColorStop(1, '#e8f4ff');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#0f2a44';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawTargetLine(state) {
    const target = state.targetPlanet
      ? state.planets.find((p) => p.id === state.targetPlanet)
      : null;
    const goal = target ?? state.waypoint;
    if (!goal) return;
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(goal.x, goal.y);
    ctx.stroke();
    ctx.restore();
    if (!target && state.waypoint) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(goal.x, goal.y, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(goal.x - 14, goal.y);
      ctx.lineTo(goal.x + 14, goal.y);
      ctx.moveTo(goal.x, goal.y - 14);
      ctx.lineTo(goal.x, goal.y + 14);
      ctx.stroke();
    }
  }

  function drawHud(state) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(0, 52, VIEW.width, 1);

    // 燃料条：快没油了变红闪。
    const lowFuel = state.fuel < 25;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dbe7ff';
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText('燃料', 18, 33);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(70, 18, 150, 16);
    const fuelW = 150 * Math.max(0, state.fuel / 100);
    ctx.fillStyle = lowFuel ? '#ef4444' : '#38bdf8';
    ctx.fillRect(70, 18, fuelW, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${Math.ceil(state.fuel)}`, 228, 32);

    const items = [
      ['矿石', state.ore, '#fbbf24'],
      ['数据', state.data, '#a78bfa'],
      ['发现', `${state.discovery}/90`, '#34d399'],
    ];
    let x = 300;
    for (const [label, value, color] of items) {
      ctx.fillStyle = color;
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillText(`${label} ${value}`, x, 33);
      x += ctx.measureText(`${label} ${value}`).width + 34;
    }

    // 右边：任务倒计时和已勘测行星数。
    const total = Math.max(0, Math.ceil(state.timeLeft));
    const mm = String(Math.floor(total / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    ctx.textAlign = 'right';
    ctx.fillStyle = total < 60 ? '#f87171' : '#dbe7ff';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`时间 ${mm}:${ss}`, LOG_X - 16, 26);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`已勘测 ${state.visited}/6`, LOG_X - 16, 46);
    ctx.textAlign = 'left';
  }

  function drawLog(state) {
    ctx.fillStyle = 'rgba(4, 8, 24, 0.66)';
    ctx.fillRect(LOG_X, 62, LOG_WIDTH, 430);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(LOG_X, 62, LOG_WIDTH, 430);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('发现日志', LOG_X + 14, 88);
    ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.fillRect(LOG_X + 14, 98, LOG_WIDTH - 28, 1);
    ctx.font = `14px ${FONT}`;
    const recent = state.log.slice(-6);
    let y = 122;
    for (const entry of recent) {
      const lines = wrapText(ctx, entry, LOG_WIDTH - 28);
      for (const line of lines) {
        if (y > 478) break;
        ctx.fillStyle = '#dbe7ff';
        ctx.fillText(line, LOG_X + 14, y);
        y += 20;
      }
      y += 6;
    }
    // 底部操作提示。
    ctx.fillStyle = 'rgba(4, 8, 24, 0.66)';
    ctx.fillRect(LOG_X, 502, LOG_WIDTH, 92);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.3)';
    ctx.strokeRect(LOG_X, 502, LOG_WIDTH, 92);
    ctx.fillStyle = '#94a3b8';
    ctx.font = `13px ${FONT}`;
    const tips = ['方向键 / WASD：推进', '鼠标点行星：自动飞过去', '靠近行星按 E：勘测', 'P：暂停　启明站：加油'];
    let ty = 524;
    for (const tip of tips) {
      ctx.fillText(tip, LOG_X + 14, ty);
      ty += 19;
    }
    // 左下角目标提示。
    ctx.fillStyle = 'rgba(4, 8, 24, 0.66)';
    ctx.fillRect(14, VIEW.height - 44, 560, 30);
    ctx.fillStyle = '#fcd34d';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('目标：到访全部 6 颗行星，绘完星图（燃料耗尽或时间用完即失败）', 26, VIEW.height - 24);
  }

  function drawPanel(title, lines, hint, accent) {
    ctx.fillStyle = 'rgba(3, 6, 18, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const pw = 640;
    const ph = 150 + lines.length * 30 + 70;
    const px = (VIEW.width - pw) / 2;
    const py = (VIEW.height - ph) / 2;
    ctx.fillStyle = 'rgba(10, 16, 48, 0.95)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `bold 46px ${FONT}`;
    ctx.fillText(title, VIEW.width / 2, py + 74);
    ctx.fillStyle = '#dbe7ff';
    ctx.font = `18px ${FONT}`;
    let y = py + 122;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 30;
    }
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(hint, VIEW.width / 2, py + ph - 28);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    fitCanvas();
    const scale = canvas.width / VIEW.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const time = state.elapsed;
    drawBackground(time);
    for (const planet of state.planets) {
      drawPlanet(planet, time, state.targetPlanet === planet.id, state.docked === planet);
    }
    drawStation(state.station, time, state.refueling);
    drawTargetLine(state);
    drawParticles(state.particles);
    drawShip(state.ship, time);
    if (screen !== SCREEN_TITLE) drawHud(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawLog(state);
    drawSurvey(state);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        '星图远航',
        [
          '你是晨星号的领航员，这片星系有六颗没人去过的行星。',
          '开着飞船一个个去拜访，采集矿石和数据，记下每一次发现。',
          '燃料只够精打细算地飞——没油了就回启明站加注。',
          best > 0 ? `上次最好成绩：发现 ${best} 点` : '第一次出航，祝一路顺风。',
        ],
        '按空格或点击画面开始',
        '#7dd3fc',
      );
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('已暂停', ['飞船停在原地，燃料不再消耗。'], '按 P 或空格继续', '#94a3b8');
    } else if (screen === SCREEN_WIN) {
      const used = Math.floor(state.elapsed);
      drawPanel(
        '任务完成！',
        [
          '六颗行星全部勘测，星图绘完了。',
          `用时 ${Math.floor(used / 60)} 分 ${used % 60} 秒　·　矿石 ${state.ore}　·　数据 ${state.data}`,
          `发现点数 ${state.discovery} / 90`,
        ],
        '按空格或点击画面再玩一次',
        '#34d399',
      );
    } else if (screen === SCREEN_LOSE) {
      drawPanel(
        '任务失败',
        [
          state.loseReason,
          `已勘测 ${state.visited} / 6 颗行星　·　发现点数 ${state.discovery} / 90`,
          `矿石 ${state.ore}　·　数据 ${state.data}`,
        ],
        '按空格或点击画面再玩一次',
        '#f87171',
      );
    }
  }

  return { draw, fitCanvas };
}
