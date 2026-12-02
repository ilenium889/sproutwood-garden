// All drawing for Sproutwood Garden: beds, plants at every stage, the
// gardener with her tool, the seed and harvest inventory, the season
// calendar, and the title, day-summary and season screens. Everything is
// drawn with canvas shapes; the game loads no image files at all.
import { CROPS, CROP_ORDER, SEASON_DAYS } from './crops.js';
import {
  COLS, ROWS, PLOT_COUNT, GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H, PLOT_GAP,
  SIDE_X, SIDE_W, SIDE_Y, VIEW_W, VIEW_H, TOP_H, BOTTOM_H,
} from './config.js';
import { stageOf, isReady, currentSeason, starCrop, weatherToday, weatherTomorrow, sellPrice, TOOLS } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_SEASON = 'season';

const CREAM = '#fff8e7';
const BROWN = '#7a5230';
const DARK_GREEN = '#2f6b3a';
const GOLD = '#f2b705';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

/** A crop at a growth stage, centred on (cx, cy) where cy is the soil line. */
export function drawPlant(ctx, cropId, stage, cx, cy, s, time) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Soil mound.
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, 0, 6, 26, 7);
  if (stage === 0) {
    ctx.fillStyle = '#3d2b1a';
    ellipse(ctx, -8, 2, 3, 2);
    ellipse(ctx, 2, 4, 3, 2);
    ellipse(ctx, 10, 1, 3, 2);
    ctx.restore();
    return;
  }
  if (stage === 1) {
    leaf(ctx, -4, 2, 16, -0.5, crop.leaf);
    leaf(ctx, 5, 2, 16, 0.5, crop.leaf);
    ctx.restore();
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -14);
    ctx.stroke();
    leaf(ctx, -2, -6, 18, -0.7, crop.leaf);
    leaf(ctx, 3, -10, 18, 0.7, crop.leaf);
    leaf(ctx, 0, -16, 16, 0.1, crop.leaf);
    ctx.restore();
    return;
  }
  // Stage 3: the mature plant, different for every crop.
  if (cropId === 'radish') {
    leaf(ctx, -6, -8, 22, -0.6, crop.leaf);
    leaf(ctx, 6, -8, 22, 0.6, crop.leaf);
    leaf(ctx, 0, -14, 22, 0, crop.leaf);
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, 2, 15, 13);
    ctx.fillStyle = '#f6a8b8';
    ellipse(ctx, -4, -2, 5, 4);
  } else if (cropId === 'carrot') {
    for (let i = -2; i <= 2; i += 1) leaf(ctx, i * 5, -6, 24, i * 0.35, crop.leaf);
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
  } else if (cropId === 'lettuce') {
    ctx.fillStyle = '#7cc24f';
    ellipse(ctx, -8, -2, 15, 13);
    ellipse(ctx, 8, -2, 15, 13);
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -8, 16, 14);
    ctx.fillStyle = '#a5dd7a';
    ellipse(ctx, 0, -12, 9, 7);
  } else if (cropId === 'sunflower') {
    ctx.strokeStyle = '#3f9e4d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -34);
    ctx.stroke();
    leaf(ctx, -2, -14, 16, -0.8, crop.leaf);
    leaf(ctx, 3, -20, 16, 0.8, crop.leaf);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.color;
      ctx.save();
      ctx.translate(Math.cos(a) * 15, -38 + Math.sin(a) * 15);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, 0, -38, 11, 11);
    ctx.fillStyle = '#5c3517';
    ellipse(ctx, -3, -40, 2, 2);
    ellipse(ctx, 3, -36, 2, 2);
    ellipse(ctx, 0, -41, 2, 2);
  } else if (cropId === 'tomato') {
    ctx.fillStyle = '#4a8f3c';
    ellipse(ctx, -10, -4, 16, 12);
    ellipse(ctx, 10, -4, 16, 12);
    ellipse(ctx, 0, -12, 17, 12);
    ctx.fillStyle = crop.color;
    ellipse(ctx, -11, -6, 8, 8);
    ellipse(ctx, 11, -8, 8, 8);
    ellipse(ctx, 0, -2, 9, 9);
    ctx.fillStyle = '#ff8a8a';
    ellipse(ctx, -13, -9, 3, 3);
    ellipse(ctx, 9, -11, 3, 3);
  } else if (cropId === 'strawberry') {
    ctx.fillStyle = '#3f9e4d';
    ellipse(ctx, -9, -2, 13, 9);
    ellipse(ctx, 9, -2, 13, 9);
    ellipse(ctx, 0, -8, 14, 10);
    ctx.fillStyle = crop.color;
    ellipse(ctx, -10, -4, 6, 7);
    ellipse(ctx, 10, -6, 6, 7);
    ellipse(ctx, 0, 0, 7, 8);
    ctx.fillStyle = '#ffd7e2';
    ellipse(ctx, -11, -6, 1.5, 1.5);
    ellipse(ctx, 9, -8, 1.5, 1.5);
    ellipse(ctx, -1, -2, 1.5, 1.5);
  } else if (cropId === 'pumpkin') {
    ctx.strokeStyle = '#4a8f3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(-16, -8, -24, -2);
    ctx.stroke();
    leaf(ctx, -14, -4, 14, -0.5, crop.leaf);
    ctx.fillStyle = crop.color;
    ellipse(ctx, 0, -2, 24, 18);
    ctx.strokeStyle = '#c85f0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -18);
    ctx.quadraticCurveTo(-12, -2, -8, 14);
    ctx.moveTo(8, -18);
    ctx.quadraticCurveTo(12, -2, 8, 14);
    ctx.stroke();
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(-2, -22, 4, 8);
  }
  ctx.restore();
}

/** Sun, cloud or rain, drawn small. */
export function drawWeatherIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (kind === 'sun') {
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, 0, 0, 7, 7);
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#e8e8e8';
    ellipse(ctx, -5, 2, 7, 6);
    ellipse(ctx, 4, 2, 8, 7);
    ellipse(ctx, 0, -3, 7, 6);
  } else {
    ctx.fillStyle = '#cfd8dc';
    ellipse(ctx, -5, -1, 7, 6);
    ellipse(ctx, 4, -1, 8, 7);
    ellipse(ctx, 0, -6, 7, 6);
    ctx.strokeStyle = '#4aa3df';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(-8, 11);
    ctx.moveTo(0, 6);
    ctx.lineTo(-2, 11);
    ctx.moveTo(6, 6);
    ctx.lineTo(4, 11);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2b705';
  ellipse(ctx, x, y, r, r);
  ctx.fillStyle = '#c78f04';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#7a5b00';
  ctx.font = `bold ${Math.round(r * 1.1)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$', x, y + 1);
}

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// ---- The gardener, holding the selected tool --------------------------------

function drawGardener(ctx, x, feetY, tool, time) {
  const bob = Math.sin(time * 2) * 1.5;
  ctx.save();
  ctx.translate(x, feetY + bob);
  // Legs and overalls.
  ctx.fillStyle = '#3b5bdb';
  ctx.fillRect(-13, -34, 11, 34);
  ctx.fillRect(2, -34, 11, 34);
  ctx.fillStyle = '#2f9e44';
  ctx.fillRect(-14, -58, 28, 26);
  ctx.fillStyle = '#3b5bdb';
  ctx.fillRect(-14, -40, 28, 8);
  // Arms and head.
  ctx.fillStyle = '#f2c89b';
  ellipse(ctx, 0, -66, 11, 11);
  ctx.fillStyle = '#8d5a2b';
  ellipse(ctx, -9, -66, 3, 4);
  ellipse(ctx, 9, -66, 3, 4);
  // Straw hat.
  ctx.fillStyle = '#e9c46a';
  ellipse(ctx, 0, -74, 18, 5);
  ctx.beginPath();
  ctx.arc(0, -74, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b0893c';
  ctx.fillRect(-10, -76, 20, 3);
  // The tool in hand, held out to the right.
  ctx.fillStyle = '#f2c89b';
  ctx.fillRect(10, -52, 14, 6);
  if (tool === 'water') {
    ctx.fillStyle = '#2f9e44';
    roundRect(ctx, 22, -58, 24, 18, 5);
    ctx.fill();
    ctx.strokeStyle = '#2f9e44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(44, -52);
    ctx.lineTo(58, -58);
    ctx.stroke();
    ctx.fillStyle = '#4aa3df';
    ellipse(ctx, 60, -56, 2.5, 4);
    ellipse(ctx, 63, -50, 2, 3.5);
    ellipse(ctx, 57, -49, 2, 3.5);
  } else if (tool === 'seed') {
    ctx.fillStyle = '#b0893c';
    ctx.beginPath();
    ctx.moveTo(22, -40);
    ctx.lineTo(46, -40);
    ctx.lineTo(42, -60);
    ctx.lineTo(26, -60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a5b23';
    ctx.fillRect(28, -62, 12, 4);
    ctx.fillStyle = '#3d2b1a';
    ellipse(ctx, 30, -44, 2, 2);
    ellipse(ctx, 38, -44, 2, 2);
  } else {
    ctx.fillStyle = '#8d5a2b';
    ctx.beginPath();
    ctx.moveTo(22, -58);
    ctx.lineTo(48, -58);
    ctx.lineTo(44, -38);
    ctx.lineTo(26, -38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e23b3b';
    ellipse(ctx, 30, -58, 5, 5);
    ellipse(ctx, 40, -58, 5, 5);
    ctx.fillStyle = '#8fce62';
    ellipse(ctx, 35, -60, 5, 4);
  }
  ctx.restore();
}

// ---- Hit zones (shared by drawing and input) --------------------------------

export function toolRects() {
  return TOOLS.map((tool, i) => ({
    tool,
    rect: { x: SIDE_X + i * 124, y: SIDE_Y, w: 112, h: 42 },
  }));
}

export function seedCardRects() {
  return CROP_ORDER.map((crop, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = SIDE_X + col * (174 + 12);
    const y = 150 + row * (52 + 10);
    return {
      crop,
      rect: { x, y, w: 174, h: 52 },
      buyRect: { x: x + 146, y: y + 15, w: 22, h: 22 },
    };
  });
}

export const END_DAY_RECT = { x: 1130, y: 10, w: 126, h: 38 };
export const SUMMARY_CONTINUE_RECT = { x: 540, y: 470, w: 200, h: 40 };
export const SEASON_CONTINUE_RECT = { x: 520, y: 490, w: 240, h: 40 };

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

// ---- The renderer ------------------------------------------------------------

export function createRenderer(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');

  function drawTopBar(garden) {
    ctx.fillStyle = DARK_GREEN;
    ctx.fillRect(0, 0, VIEW_W, TOP_H);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Sproutwood Garden', 24, 30);
    const season = currentSeason(garden);
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${season.name} · Day ${garden.day} / ${SEASON_DAYS}`, 640, 22);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#cfe8c9';
    ctx.fillText(`Goal ${season.target}c · earned ${garden.earnedSeason}c this season`, 640, 45);
    // Weather today and coins.
    drawWeatherIcon(ctx, weatherToday(garden), 884, 29, 1.1);
    ctx.textAlign = 'left';
    ctx.fillStyle = CREAM;
    ctx.font = '16px sans-serif';
    ctx.fillText(`Today: ${weatherToday(garden) === 'rain' ? 'Rain' : weatherToday(garden) === 'cloud' ? 'Cloudy' : 'Sunny'}`, 902, 30);
    drawCoin(ctx, 1048, 29, 12);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`${garden.coins}c`, 1072, 30);
    // End Day button.
    ctx.fillStyle = GOLD;
    roundRect(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 8);
    ctx.fill();
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('End Day', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 20);
  }

  function drawPlot(garden, index, time, hover) {
    const plot = garden.plots[index];
    const r = plotRect(index);
    const moist = plot.moisture > 0;
    ctx.fillStyle = moist ? '#5d3a1e' : '#8a5a33';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = moist ? '#4a2e17' : '#754a28';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f += 1) {
      const y = r.y + (f * r.h) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, y);
      ctx.lineTo(r.x + r.w - 12, y);
      ctx.stroke();
    }
    if (hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      ctx.stroke();
    }
    if (plot.crop) {
      const stage = stageOf(plot);
      const ready = isReady(plot);
      drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 18, 1.15, time);
      if (ready) {
        const pulse = 0.45 + 0.35 * Math.sin(time * 3);
        sparkle(ctx, r.x + 26, r.y + 26, 9, pulse);
        sparkle(ctx, r.x + r.w - 26, r.y + 34, 7, pulse * 0.8);
        sparkle(ctx, r.x + r.w - 34, r.y + r.h - 24, 8, pulse * 0.9);
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 22);
      }
      if (plot.regrow > 0) {
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`resting ${plot.regrow}d`, r.x + r.w / 2, r.y + 22);
      }
      if (plot.pest) {
        ctx.fillStyle = '#2b2b2b';
        ellipse(ctx, r.x + r.w / 2 - 14, r.y + r.h / 2 - 8, 4, 3);
        ellipse(ctx, r.x + r.w / 2 + 4, r.y + r.h / 2 - 18, 4, 3);
        ellipse(ctx, r.x + r.w / 2 + 16, r.y + r.h / 2 - 2, 4, 3);
        ctx.fillStyle = '#fff3c4';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Aphids!', r.x + r.w / 2, r.y + r.h - 14);
      }
    }
    // Moisture dots.
    for (let d = 0; d < plot.moisture; d += 1) {
      ctx.fillStyle = '#4aa3df';
      ellipse(ctx, r.x + 16 + d * 14, r.y + r.h - 12, 4, 5);
    }
  }

  function drawGarden(garden, time, hoverPlot) {
    // Fence.
    ctx.fillStyle = '#a9743f';
    roundRect(ctx, GARDEN_X - 8, GARDEN_Y - 8, 5 * PLOT_W + 4 * PLOT_GAP + 16, 3 * PLOT_H + 2 * PLOT_GAP + 16, 12);
    ctx.fill();
    for (let i = 0; i < PLOT_COUNT; i += 1) drawPlot(garden, i, time, hoverPlot === i);
  }

  function drawTools(garden) {
    const names = { seed: 'Seeds', water: 'Water', harvest: 'Harvest' };
    for (const { tool, rect } of toolRects()) {
      const selected = garden.tool === tool;
      ctx.fillStyle = selected ? DARK_GREEN : CREAM;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? GOLD : '#c9b896';
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
      ctx.fillStyle = selected ? '#ffffff' : '#4a3200';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(names[tool], rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    }
  }

  function drawSeedShop(garden) {
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Seed shop — click to select, + to buy', SIDE_X, 140);
    for (const { crop, rect, buyRect } of seedCardRects()) {
      const def = CROPS[crop];
      const owned = garden.seeds[crop] || 0;
      const selected = garden.tool === 'seed' && garden.selectedCrop === crop;
      const afford = garden.coins >= def.cost;
      ctx.fillStyle = selected ? '#fff3c4' : CREAM;
      ctx.globalAlpha = owned === 0 && !afford ? 0.55 : 1;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = selected ? GOLD : '#c9b896';
      ctx.lineWidth = selected ? 3 : 1.5;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
      drawPlant(ctx, crop, 2, rect.x + 24, rect.y + 32, 0.55, 0);
      ctx.fillStyle = '#4a3200';
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(def.name, rect.x + 48, rect.y + 15);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#7a5b23';
      ctx.fillText(`${def.cost}c · ${def.days}d · sells ${sellPrice(garden, crop)}c`, rect.x + 48, rect.y + 31);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = owned > 0 ? DARK_GREEN : '#a33';
      ctx.fillText(`owned ×${owned}`, rect.x + 48, rect.y + 45);
      if (crop === starCrop(garden)) {
        ctx.fillStyle = GOLD;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('★ star ×2', rect.x + rect.w - 32, rect.y + 16);
      }
      // Buy button.
      ctx.fillStyle = afford ? DARK_GREEN : '#999';
      roundRect(ctx, buyRect.x, buyRect.y, buyRect.w, buyRect.h, 5);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', buyRect.x + buyRect.w / 2, buyRect.y + buyRect.h / 2 + 1);
    }
  }

  function drawBasket(garden) {
    const y0 = 404;
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Harvest basket', SIDE_X, y0);
    const ids = CROP_ORDER.filter((id) => (garden.harvested[id] || 0) > 0);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#4a3200';
    let lines;
    if (ids.length === 0) {
      lines = ['Nothing yet — harvest a ripe crop!'];
    } else {
      lines = [];
      let line = '';
      for (const id of ids) {
        const part = `${CROPS[id].name} ×${garden.harvested[id]}`;
        const trial = line ? `${line} · ${part}` : part;
        if (line && ctx.measureText(trial).width > SIDE_W) {
          lines.push(line);
          line = part;
        } else {
          line = trial;
        }
      }
      if (line) lines.push(line);
    }
    let y = y0 + 22;
    for (const line of lines) {
      ctx.fillText(line, SIDE_X, y);
      y += 18;
    }
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`Total earned: ${garden.earned}c`, SIDE_X, y + 6);
    return y + 6;
  }

  function drawCalendar(garden, topY) {
    const y0 = topY;
    const season = currentSeason(garden);
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${season.name} calendar — star: ${CROPS[season.star].name} sells ×2`, SIDE_X, y0);
    for (let d = 1; d <= SEASON_DAYS; d += 1) {
      const col = (d - 1) % 5;
      const row = Math.floor((d - 1) / 5);
      const x = SIDE_X + col * 72;
      const y = y0 + 14 + row * 32;
      const isToday = d === garden.day;
      const isPast = d < garden.day;
      ctx.fillStyle = isToday ? '#ffe9a8' : CREAM;
      ctx.globalAlpha = isPast ? 0.55 : 1;
      roundRect(ctx, x, y, 68, 28, 6);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isToday ? GOLD : '#c9b896';
      ctx.lineWidth = isToday ? 3 : 1;
      roundRect(ctx, x, y, 68, 28, 6);
      ctx.stroke();
      drawWeatherIcon(ctx, garden.weather[d - 1], x + 14, y + 14, 0.8);
      ctx.fillStyle = '#4a3200';
      ctx.font = isToday ? 'bold 14px sans-serif' : '14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Day ${d}`, x + 26, y + 15);
      if (isPast) {
        ctx.strokeStyle = DARK_GREEN;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 56, y + 10);
        ctx.lineTo(x + 59, y + 15);
        ctx.lineTo(x + 65, y + 6);
        ctx.stroke();
      }
    }
  }

  function drawBottomBar(garden, time) {
    ctx.fillStyle = '#f3e2c2';
    ctx.fillRect(0, VIEW_H - BOTTOM_H + 6, VIEW_W, BOTTOM_H - 6);
    ctx.fillStyle = BROWN;
    ctx.fillRect(0, VIEW_H - BOTTOM_H + 6, VIEW_W, 3);
    drawGardener(ctx, 78, VIEW_H - 12, garden.tool, time);
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px sans-serif';
    const toolLabel = { seed: 'Seeds', water: 'Watering can', harvest: 'Harvest' }[garden.tool];
    ctx.fillText(`In hand: ${toolLabel}${garden.tool === 'seed' ? ` — ${CROPS[garden.selectedCrop].name}` : ''}`, 150, VIEW_H - 66);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#7a5b23';
    const hint = garden.tool === 'seed'
      ? 'Pick a seed packet, then click an empty bed to plant it.'
      : garden.tool === 'water'
        ? 'Click a bed to water it — wet soil grows crops overnight.'
        : 'Click a glowing ripe crop to harvest it for coins.';
    ctx.fillText(hint, 150, VIEW_H - 42);
    ctx.fillText('Keys: 1/2/3 tools · Space end day · P pause · M sound', 150, VIEW_H - 20);
  }

  function drawFx(garden) {
    for (const p of garden.fx) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'drop') {
        ctx.fillStyle = '#4aa3df';
        ctx.globalAlpha = a;
        ellipse(ctx, p.x, p.y, 4, 5.5);
      } else if (p.kind === 'spark') {
        sparkle(ctx, p.x, p.y, 7, a);
      } else if (p.kind === 'puff') {
        ctx.fillStyle = '#8a5a33';
        ctx.globalAlpha = a * 0.7;
        ellipse(ctx, p.x, p.y, 7, 5);
      } else if (p.kind === 'float') {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color || '#7a5b00';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(40, 30, 10, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = CREAM;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = BROWN;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 14);
    ctx.stroke();
  }

  function drawButton(rect, label, sub) {
    ctx.fillStyle = DARK_GREEN;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + (sub ? -6 : 1));
    if (sub) {
      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#cfe8c9';
      ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 12);
    }
  }

  function drawSummary(garden, summary) {
    drawPanel(360, 190, 560, 340);
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(`Day ${summary.day} complete`, 640, 232);
    ctx.font = '17px sans-serif';
    ctx.textAlign = 'left';
    const lines = [
      `${summary.rained ? 'Rain soaked every bed — no watering needed.' : `A ${summary.weather === 'cloud' ? 'cloudy' : 'sunny'} day in the garden.`}`,
      `${summary.grew} crop${summary.grew === 1 ? '' : 's'} grew overnight.`,
      summary.ripeNow > 0 ? `${summary.ripeNow} crop${summary.ripeNow === 1 ? ' is' : 's are'} ripe and ready to pick!` : 'Nothing ripe yet — keep watering.',
      summary.newPests > 0 ? `Aphids settled on ${summary.newPests} bed${summary.newPests === 1 ? '' : 's'} — click them to shoo.` : 'No pests tonight.',
      `Coins: ${summary.coins}c`,
    ];
    let y = 282;
    for (const line of lines) {
      ctx.fillText(line, 400, y);
      y += 30;
    }
    drawButton(SUMMARY_CONTINUE_RECT, 'Continue', 'Space');
  }

  function drawSeasonEnd(garden, seasonSummary) {
    const season = currentSeason(garden);
    drawPanel(330, 170, 620, 380);
    ctx.fillStyle = '#4a3200';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${seasonSummary.season} complete!`, 640, 214);
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    const met = seasonSummary.earnedSeason >= seasonSummary.target;
    const lines = [
      `Earned this season: ${seasonSummary.earnedSeason}c (goal ${seasonSummary.target}c) — ${met ? 'goal met!' : 'just short, but the garden keeps growing.'}`,
      `Crops harvested: ${seasonSummary.harvestedCount}`,
      `Total coins: ${garden.coins}c · Best: ${seasonSummary.best}c`,
      `Next up: ${seasonSummary.nextSeason} — star crop ${CROPS[seasonSummary.nextStar].name} sells ×2.`,
    ];
    let y = 268;
    for (const line of lines) {
      ctx.fillText(line, 380, y);
      y += 34;
    }
    drawButton(SEASON_CONTINUE_RECT, `Start ${seasonSummary.nextSeason}`, 'Space');
  }

  function drawTitle(garden, best) {
    ctx.fillStyle = 'rgba(255, 248, 231, 0.82)';
    ctx.fillRect(0, TOP_H, VIEW_W, VIEW_H - TOP_H - BOTTOM_H);
    ctx.fillStyle = DARK_GREEN;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('Sproutwood Garden', 640, 200);
    ctx.fillStyle = '#4a3200';
    ctx.font = '22px sans-serif';
    ctx.fillText('Plant seeds, water the beds, chase the season’s star crop —', 640, 262);
    ctx.fillText('and fill your basket before the season ends.', 640, 292);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = DARK_GREEN;
    ctx.fillText('Click or press Space to start', 640, 352);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#7a5b23';
    ctx.fillText('Mouse to play · 1/2/3 tools · Space ends the day', 640, 388);
    if (best > 0) {
      ctx.fillText(`Best season earnings: ${best}c`, 640, 414);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40, 30, 10, 0.5)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('Paused', 640, 340);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P or click to resume', 640, 384);
  }

  function draw(garden, screen, view) {
    const { time, hoverPlot, summary, seasonSummary, best } = view;
    const season = currentSeason(garden);
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(1, season.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawTopBar(garden);
    drawGarden(garden, time, screen === SCREEN_PLAY ? hoverPlot : -1);
    drawTools(garden);
    drawSeedShop(garden);
    const basketBottom = drawBasket(garden);
    drawCalendar(garden, basketBottom + 16);
    drawBottomBar(garden, time);
    drawFx(garden);
    if (screen === SCREEN_TITLE) drawTitle(garden, best);
    else if (screen === SCREEN_SUMMARY && summary) drawSummary(garden, summary);
    else if (screen === SCREEN_SEASON && seasonSummary) drawSeasonEnd(garden, seasonSummary);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, inRect };
}

export { inRect };
