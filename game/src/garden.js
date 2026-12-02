// The garden itself: plots, seeds, coins, weather, pests and the day cycle.
// Nothing here touches the screen; render.js draws whatever this holds.
import { CROPS, SEASON_DAYS, seasonOf } from './crops.js';
import { PLOT_COUNT } from './config.js';

export const TOOLS = ['seed', 'water', 'harvest'];
export const TOOL_NAMES = { seed: 'Seeds', water: 'Watering can', harvest: 'Harvest' };

/** A plot's growth stage: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const days = CROPS[plot.crop].days;
  if (plot.regrow > 0) return 2;
  if (plot.growth <= 0) return 0;
  if (plot.growth >= days) return 3;
  if (plot.growth < Math.ceil(days / 3)) return 1;
  return 2;
}

export function isReady(plot) {
  return !!plot.crop && plot.regrow === 0 && plot.growth >= CROPS[plot.crop].days;
}

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, pest: false, regrow: 0, regrown: false };
}

function makeWeather(random) {
  const out = [];
  for (let i = 0; i < SEASON_DAYS; i += 1) {
    const roll = random();
    out.push(roll < 0.18 ? 'rain' : roll < 0.45 ? 'cloud' : 'sun');
  }
  return out;
}

export function createGarden(random) {
  return {
    random,
    day: 1,
    seasonIndex: 0,
    coins: 30,
    earned: 0,
    earnedSeason: 0,
    harvested: {},
    seeds: { radish: 2, carrot: 2, lettuce: 1, sunflower: 0, tomato: 0, strawberry: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    weather: makeWeather(random),
    tool: 'seed',
    selectedCrop: 'radish',
    stats: { planted: 0, watered: 0, harvestedCount: 0 },
    fx: [],
  };
}

export function currentSeason(garden) {
  return seasonOf(garden.seasonIndex);
}

export function starCrop(garden) {
  return currentSeason(garden).star;
}

export function weatherToday(garden) {
  return garden.weather[garden.day - 1];
}

export function weatherTomorrow(garden) {
  if (garden.day >= SEASON_DAYS) return null;
  return garden.weather[garden.day];
}

export function sellPrice(garden, cropId) {
  const crop = CROPS[cropId];
  return crop.sell * (cropId === starCrop(garden) ? 2 : 1);
}

/** Buy one seed of a crop. Returns true when the coins covered it. */
export function buySeed(garden, cropId) {
  const crop = CROPS[cropId];
  if (garden.coins < crop.cost) return false;
  garden.coins -= crop.cost;
  garden.seeds[cropId] = (garden.seeds[cropId] || 0) + 1;
  return true;
}

/** Plant the selected crop on a plot. Returns 'ok', 'empty' (no seed) or 'taken'. */
export function plantAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot || plot.crop) return 'taken';
  const id = garden.selectedCrop;
  if ((garden.seeds[id] || 0) < 1) return 'empty';
  garden.seeds[id] -= 1;
  plot.crop = id;
  plot.growth = 0;
  plot.regrow = 0;
  plot.regrown = false;
  plot.pest = false;
  garden.stats.planted += 1;
  return 'ok';
}

/** Water a plot: soil holds moisture 2, which the next two days drink. */
export function waterAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot) return false;
  plot.moisture = 2;
  garden.stats.watered += 1;
  return true;
}

/** Shoo the aphids off a plot. */
export function shooPest(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  return true;
}

/** Harvest a ripe plot. Returns the coins earned, or 0 when not ripe. */
export function harvestAt(garden, index) {
  const plot = garden.plots[index];
  if (!plot || !isReady(plot)) return 0;
  const id = plot.crop;
  const price = sellPrice(garden, id);
  garden.coins += price;
  garden.earned += price;
  garden.earnedSeason += price;
  garden.harvested[id] = (garden.harvested[id] || 0) + 1;
  garden.stats.harvestedCount += 1;
  if (id === 'strawberry' && !plot.regrown) {
    // Strawberries fruit twice: the plant rests two days, then bears again.
    plot.regrown = true;
    plot.regrow = 2;
    plot.growth = CROPS.strawberry.days;
  } else {
    plot.crop = null;
    plot.growth = 0;
    plot.regrow = 0;
    plot.regrown = false;
  }
  return price;
}

/** Orthogonal neighbours of a plot index (for the sunflower bee bonus). */
export function neighbours(index) {
  const col = index % 5;
  const row = Math.floor(index / 5);
  const out = [];
  if (col > 0) out.push(index - 1);
  if (col < 4) out.push(index + 1);
  if (row > 0) out.push(index - 5);
  if (row < 2) out.push(index + 5);
  return out;
}

function matureSunflowerNearby(garden, index) {
  return neighbours(index).some((n) => {
    const p = garden.plots[n];
    return p.crop === 'sunflower' && isReady(p);
  });
}

/**
 * End the day: rain soaks every bed, watered crops grow (a mature sunflower
 * next door adds one more step through its bees), soil dries by one, and a
 * few aphids may settle. Returns a summary of the night.
 */
export function advanceDay(garden) {
  const weather = weatherToday(garden);
  const rained = weather === 'rain';
  if (rained) {
    for (const plot of garden.plots) plot.moisture = 2;
  }
  let grew = 0;
  let ripeNow = 0;
  for (let i = 0; i < garden.plots.length; i += 1) {
    const plot = garden.plots[i];
    if (!plot.crop) continue;
    if (plot.regrow > 0) {
      plot.regrow -= 1;
      continue;
    }
    if (plot.pest) continue;
    if (plot.moisture > 0) {
      plot.growth += 1 + (matureSunflowerNearby(garden, i) ? 1 : 0);
      plot.moisture -= 1;
      grew += 1;
      if (isReady(plot)) ripeNow += 1;
    }
  }
  // Aphids settle on up to two planted plots.
  let newPests = 0;
  for (const plot of garden.plots) {
    if (newPests >= 2 || !plot.crop || plot.pest) continue;
    if (garden.random() < 0.1) {
      plot.pest = true;
      newPests += 1;
    }
  }
  const seasonEnd = garden.day >= SEASON_DAYS;
  const summary = {
    day: garden.day,
    season: currentSeason(garden).name,
    weather,
    rained,
    grew,
    ripeNow,
    newPests,
    seasonEnd,
    coins: garden.coins,
  };
  if (!seasonEnd) garden.day += 1;
  return summary;
}

/** Start the next season: beds, soil and standing crops carry over. */
export function startNextSeason(garden) {
  garden.seasonIndex += 1;
  garden.day = 1;
  garden.earnedSeason = 0;
  garden.weather = makeWeather(garden.random);
}
