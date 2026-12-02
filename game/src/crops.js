// Crop and season definitions. Every crop pays off on its own schedule:
// radishes are fast and cheap, pumpkins are slow and rich, and each season
// has one star crop that sells for double, so the right plant depends on
// how many days are left in the season.
export const CROPS = {
  radish: {
    name: 'Radish', cost: 3, days: 2, sell: 8,
    color: '#e85d75', leaf: '#4da24a', blurb: 'Fast and cheap',
  },
  carrot: {
    name: 'Carrot', cost: 4, days: 3, sell: 12,
    color: '#ef8f2e', leaf: '#3f9e4d', blurb: 'Steady earner',
  },
  lettuce: {
    name: 'Lettuce', cost: 5, days: 3, sell: 15,
    color: '#8fce62', leaf: '#5da83f', blurb: 'Spring star',
  },
  sunflower: {
    name: 'Sunflower', cost: 6, days: 4, sell: 18,
    color: '#f7c948', leaf: '#4da24a', blurb: 'Bees help neighbours',
  },
  tomato: {
    name: 'Tomato', cost: 8, days: 4, sell: 25,
    color: '#e23b3b', leaf: '#3f9e4d', blurb: 'Summer star',
  },
  strawberry: {
    name: 'Strawberry', cost: 10, days: 5, sell: 32,
    color: '#e83e6b', leaf: '#3f9e4d', blurb: 'Regrows once',
  },
  pumpkin: {
    name: 'Pumpkin', cost: 12, days: 6, sell: 45,
    color: '#ef7d1a', leaf: '#4da24a', blurb: 'Fall star, slow',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'lettuce', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];

export const SEASON_DAYS = 10;

export const SEASONS = [
  { name: 'Spring', star: 'lettuce', target: 100, skyTop: '#a8dcf5', skyBottom: '#e6f6d8' },
  { name: 'Summer', star: 'tomato', target: 220, skyTop: '#ffe9a8', skyBottom: '#fff6cf' },
  { name: 'Autumn', star: 'pumpkin', target: 380, skyTop: '#ffd9a0', skyBottom: '#ffeccd' },
];

/** The season for a 0-based season index (years cycle Spring, Summer, Autumn). */
export function seasonOf(seasonIndex) {
  const base = SEASONS[seasonIndex % SEASONS.length];
  const year = Math.floor(seasonIndex / SEASONS.length) + 1;
  return { ...base, year, target: base.target + (year - 1) * 120 };
}
