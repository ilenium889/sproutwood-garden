// Screenshot scenes behind ?shot=garden|plant|harvest|season. Each one plays
// the real rules forward from a fresh garden for a fixed number of days,
// steered by a simple autopilot (buy and plant a planned mix, water every
// bed, shoo aphids, harvest what is ripe), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { createGarden, buySeed, plantAt, waterAt, harvestAt, shooPest, advanceDay, isReady, currentSeason } from './garden.js';
import { createRandom } from './random.js';
import { PLOT_COUNT } from './config.js';

function buy(garden, id, n) {
  for (let i = 0; i < n; i += 1) buySeed(garden, id);
}

function plant(garden, id, indices) {
  garden.selectedCrop = id;
  garden.tool = 'seed';
  for (const i of indices) plantAt(garden, i);
}

function waterAll(garden) {
  for (let i = 0; i < PLOT_COUNT; i += 1) waterAt(garden, i);
}

function shooAll(garden) {
  for (let i = 0; i < PLOT_COUNT; i += 1) shooPest(garden, i);
}

function harvestAll(garden) {
  let n = 0;
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    if (isReady(garden.plots[i])) {
      harvestAt(garden, i);
      n += 1;
    }
  }
  return n;
}

/** One morning: shoo aphids, plant the day's plan, water everything, end the day. */
function playDay(garden, plan) {
  shooAll(garden);
  if (plan) plan();
  waterAll(garden);
  return advanceDay(garden);
}

/** The first five days of a well-tended Spring garden. */
function tendSpring(garden) {
  // Day 1: plant the seeds the garden starts with.
  plant(garden, 'radish', [0, 1]);
  plant(garden, 'carrot', [5]);
  plant(garden, 'lettuce', [10]);
  playDay(garden);
  // Day 2: tomatoes and a sunflower join.
  playDay(garden, () => {
    buy(garden, 'tomato', 1);
    buy(garden, 'sunflower', 1);
    plant(garden, 'tomato', [2]);
    plant(garden, 'sunflower', [6]);
  });
  // Day 3: radishes are ripe; pumpkin and strawberry go in.
  harvestAll(garden);
  playDay(garden, () => {
    buy(garden, 'pumpkin', 1);
    buy(garden, 'strawberry', 1);
    buy(garden, 'radish', 1);
    buy(garden, 'lettuce', 1);
    plant(garden, 'pumpkin', [11]);
    plant(garden, 'strawberry', [12]);
    plant(garden, 'radish', [0]);
    plant(garden, 'lettuce', [1]);
  });
  // Day 4: carrots and lettuce are ripe; replant the empty beds.
  harvestAll(garden);
  playDay(garden, () => {
    buy(garden, 'radish', 1);
    buy(garden, 'carrot', 1);
    plant(garden, 'radish', [5]);
    plant(garden, 'carrot', [10]);
  });
  // Day 5: fill the last beds with quick crops.
  playDay(garden, () => {
    buy(garden, 'lettuce', 2);
    buy(garden, 'radish', 1);
    buy(garden, 'carrot', 1);
    buy(garden, 'radish', 1);
    buy(garden, 'carrot', 1);
    buy(garden, 'sunflower', 1);
    plant(garden, 'lettuce', [13]);
    plant(garden, 'radish', [3]);
    plant(garden, 'carrot', [7]);
    plant(garden, 'radish', [8]);
    plant(garden, 'carrot', [9]);
    plant(garden, 'sunflower', [14]);
    plant(garden, 'lettuce', [4]);
  });
}

/**
 * Set a garden to the named scene and return the screen to draw over it.
 * Scenes: plant (day 1, seeds in the soil), garden (day 6, beds full at
 * every stage), harvest (day 6, basket full, ripe crops waiting),
 * season (the Spring summary after day 10).
 */
export function stageShot(name, seed) {
  const garden = createGarden(createRandom(seed));
  if (name === 'plant') {
    buy(garden, 'radish', 1);
    buy(garden, 'lettuce', 1);
    buy(garden, 'tomato', 1);
    buy(garden, 'sunflower', 1);
    plant(garden, 'radish', [0, 1, 2]);
    plant(garden, 'carrot', [5, 6]);
    plant(garden, 'lettuce', [10, 11]);
    plant(garden, 'tomato', [3]);
    plant(garden, 'sunflower', [7]);
    waterAt(garden, 0);
    waterAt(garden, 5);
    garden.tool = 'seed';
    garden.selectedCrop = 'tomato';
    return { garden, screen: 'play', summary: null, seasonSummary: null };
  }
  if (name === 'harvest') {
    tendSpring(garden);
    harvestAt(garden, 0);
    harvestAt(garden, 2);
    garden.tool = 'harvest';
    return { garden, screen: 'play', summary: null, seasonSummary: null };
  }
  if (name === 'season') {
    tendSpring(garden);
    for (let day = 6; day <= 10; day += 1) {
      harvestAll(garden);
      playDay(garden, () => {
        // Replant every empty bed with something quick.
        for (let i = 0; i < PLOT_COUNT; i += 1) {
          if (!garden.plots[i].crop) {
            const id = i % 3 === 0 ? 'carrot' : 'radish';
            buy(garden, id, 1);
            plant(garden, id, [i]);
          }
        }
      });
    }
    const season = currentSeason(garden);
    return {
      garden,
      screen: 'season',
      summary: null,
      seasonSummary: {
        season: season.name,
        earnedSeason: garden.earnedSeason,
        target: season.target,
        harvestedCount: garden.stats.harvestedCount,
        best: garden.earned,
        nextSeason: 'Summer',
        nextStar: 'tomato',
      },
    };
  }
  // Default: the garden scene, a full Spring garden on day 6.
  tendSpring(garden);
  garden.tool = 'water';
  return { garden, screen: 'play', summary: null, seasonSummary: null };
}
