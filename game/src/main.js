// Boot and the one loop: input is read every frame, particles age, and the
// renderer paints what is there. The game moves between five screens:
// title, play, paused, day summary and season end.
//
// ?seed=N fixes the weather and pests. ?shot=plant|garden|harvest|season
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createGarden, buySeed, plantAt, waterAt, harvestAt, shooPest,
  advanceDay, startNextSeason, isReady, currentSeason,
} from './garden.js';
import { createInput } from './input.js';
import {
  createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_SUMMARY,
  SCREEN_SEASON, plotAt, plotRect, toolRects, seedCardRects, END_DAY_RECT,
  SUMMARY_CONTINUE_RECT, SEASON_CONTINUE_RECT, inRect,
} from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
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
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function addFx(garden, kind, x, y, extra = {}) {
  garden.fx.push({ kind, x, y, vx: extra.vx ?? 0, vy: extra.vy ?? 0, life: extra.life ?? 0.7, maxLife: extra.life ?? 0.7, ...extra });
}

function burstDrops(garden, rect) {
  for (let i = 0; i < 8; i += 1) {
    addFx(garden, 'drop', rect.x + 20 + Math.random() * (rect.w - 40), rect.y + 20 + Math.random() * 40, {
      vy: 60 + Math.random() * 40, life: 0.5 + Math.random() * 0.3,
    });
  }
}

function burstSparks(garden, rect) {
  for (let i = 0; i < 6; i += 1) {
    addFx(garden, 'spark', rect.x + rect.w / 2 + (Math.random() - 0.5) * 80, rect.y + rect.h / 2 + (Math.random() - 0.5) * 60, {
      vy: -30, life: 0.8,
    });
  }
}

function floatText(garden, x, y, text, color) {
  addFx(garden, 'float', x, y, { vy: -34, life: 1.2, text, color });
}

function updateFx(garden, dt) {
  for (const p of garden.fx) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  garden.fx = garden.fx.filter((p) => p.life > 0);
}

function runShot(name) {
  const scene = stageShot(name, seed);
  window.__shotSummary = {
    shot: name,
    day: scene.garden.day,
    season: scene.garden.seasonIndex,
    coins: scene.garden.coins,
    earned: scene.garden.earned,
    harvested: scene.garden.harvested,
    plots: scene.garden.plots.map((p) => (p.crop ? `${p.crop} g${p.growth} m${p.moisture}${p.pest ? ' PEST' : ''}${p.regrow ? ` regrow${p.regrow}` : ''}` : 'empty')),
  };
  let painted = 0;
  function paint() {
    renderer.draw(scene.garden, scene.screen, {
      time: 1.0,
      hoverPlot: -1,
      summary: scene.summary,
      seasonSummary: scene.seasonSummary,
      best: scene.garden.earned,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const demo = stageShot('garden', 1).garden;
  let garden = createGarden(createRandom(seed));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let summary = null;
  let seasonSummary = null;
  let time = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    garden = createGarden(createRandom(seed));
    summary = null;
    seasonSummary = null;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water the beds, harvest what is ripe.');
  }

  function endDay() {
    summary = advanceDay(garden);
    if (summary.seasonEnd) {
      const season = currentSeason(garden);
      seasonSummary = {
        season: season.name,
        earnedSeason: garden.earnedSeason,
        target: season.target,
        harvestedCount: garden.stats.harvestedCount,
        best: Math.max(best, garden.earned),
        nextSeason: ['Spring', 'Summer', 'Autumn'][(garden.seasonIndex + 1) % 3],
        nextStar: ['lettuce', 'tomato', 'pumpkin'][(garden.seasonIndex + 1) % 3],
      };
      if (garden.earned > best) {
        best = garden.earned;
        saveBest(best);
      }
      screen = SCREEN_SEASON;
      audio.season();
      announce(`${season.name} complete. Earned ${garden.earnedSeason} coins.`);
    } else {
      screen = SCREEN_SUMMARY;
      announce(`Day ${summary.day} complete. ${summary.grew} crops grew.`);
    }
  }

  function continueSeason() {
    startNextSeason(garden);
    summary = null;
    seasonSummary = null;
    screen = SCREEN_PLAY;
    announce(`A new season begins. Day 1.`);
  }

  function handlePlotClick(garden, index) {
    const plot = garden.plots[index];
    const rect = plotRect(index);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (plot.pest) {
      shooPest(garden, index);
      audio.shoo();
      floatText(garden, cx, cy - 20, 'Shooed!', '#2f6b3a');
      return;
    }
    if (isReady(plot)) {
      const earned = harvestAt(garden, index);
      burstSparks(garden, rect);
      floatText(garden, cx, cy - 20, `+${earned}c`, '#7a5b00');
      audio.harvest();
      audio.coin();
      return;
    }
    if (garden.tool === 'seed') {
      const result = plantAt(garden, index);
      if (result === 'ok') {
        addFx(garden, 'puff', cx, cy + 30, { life: 0.5 });
        audio.plant();
      } else if (result === 'empty') {
        floatText(garden, cx, cy - 20, 'No seeds — buy more!', '#a33');
        audio.error();
      } else {
        floatText(garden, cx, cy - 20, 'Already planted', '#a33');
        audio.error();
      }
    } else if (garden.tool === 'water') {
      waterAt(garden, index);
      burstDrops(garden, rect);
      audio.water();
    } else {
      floatText(garden, cx, cy - 20, 'Not ripe yet', '#7a5b23');
      audio.error();
    }
  }

  function handleClick(p) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      if (inRect(p.x, p.y, SUMMARY_CONTINUE_RECT)) {
        screen = SCREEN_PLAY;
        audio.click();
      }
      return;
    }
    if (screen === SCREEN_SEASON) {
      if (inRect(p.x, p.y, SEASON_CONTINUE_RECT)) {
        continueSeason();
        audio.click();
      }
      return;
    }
    // Play screen.
    if (inRect(p.x, p.y, END_DAY_RECT)) {
      audio.click();
      endDay();
      return;
    }
    for (const { tool, rect } of toolRects()) {
      if (inRect(p.x, p.y, rect)) {
        garden.tool = tool;
        audio.click();
        return;
      }
    }
    for (const { crop, rect, buyRect } of seedCardRects()) {
      if (inRect(p.x, p.y, buyRect)) {
        if (buySeed(garden, crop)) {
          garden.selectedCrop = crop;
          garden.tool = 'seed';
          audio.coin();
        } else {
          audio.error();
        }
        return;
      }
      if (inRect(p.x, p.y, rect)) {
        garden.selectedCrop = crop;
        garden.tool = 'seed';
        audio.click();
        return;
      }
    }
    const index = plotAt(p.x, p.y);
    if (index >= 0) handlePlotClick(garden, index);
  }

  function handleKeys(codes) {
    for (const code of codes) {
      if (code === 'KeyM') {
        audio.setMuted(!audio.isMuted());
        continue;
      }
      if (screen === SCREEN_TITLE) {
        if (code === 'Space' || code === 'Enter') startGame();
        continue;
      }
      if (screen === SCREEN_PAUSED) {
        if (code === 'KeyP' || code === 'Space' || code === 'Enter') screen = SCREEN_PLAY;
        continue;
      }
      if (screen === SCREEN_SUMMARY) {
        if (code === 'Space' || code === 'Enter') screen = SCREEN_PLAY;
        continue;
      }
      if (screen === SCREEN_SEASON) {
        if (code === 'Space' || code === 'Enter') continueSeason();
        continue;
      }
      if (code === 'Digit1') garden.tool = 'seed';
      else if (code === 'Digit2') garden.tool = 'water';
      else if (code === 'Digit3') garden.tool = 'harvest';
      else if (code === 'Space' || code === 'Enter') endDay();
      else if (code === 'KeyP') screen = SCREEN_PAUSED;
      else if (code === 'KeyR') startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    time += dt;
    for (const p of input.takeClicks()) handleClick(p);
    handleKeys(input.takeKeys());
    updateFx(garden, dt);
    const hoverPlot = screen === SCREEN_PLAY && input.pointer.inside ? plotAt(input.pointer.x, input.pointer.y) : -1;
    const viewGarden = screen === SCREEN_TITLE ? demo : garden;
    renderer.draw(viewGarden, screen, {
      time,
      hoverPlot,
      summary,
      seasonSummary,
      best,
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sproutwood Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
