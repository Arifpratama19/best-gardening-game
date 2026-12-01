// Crop catalogue for Sunpetal Acres.
// Each crop: days to mature, seed price, sale price, seasons it likes,
// and the colours that make it recognisable at every growth stage.
export const CROPS = {
  lettuce: {
    id: 'lettuce',
    name: 'Dew Lettuce',
    short: 'Lettuce',
    days: 2,
    seedCost: 3,
    sell: 8,
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    bonusSeasons: ['spring'],
    leaf: '#7ec850',
    fruit: '#a8e063',
    desc: 'Fast & easy. 2 days.',
  },
  carrot: {
    id: 'carrot',
    name: 'Ember Carrot',
    short: 'Carrot',
    days: 3,
    seedCost: 5,
    sell: 14,
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    bonusSeasons: ['autumn', 'spring'],
    leaf: '#4da64d',
    fruit: '#ff7f2a',
    desc: 'Sweet roots. 3 days.',
  },
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    short: 'Sunberry',
    days: 4,
    seedCost: 8,
    sell: 22,
    seasons: ['spring', 'summer', 'autumn'],
    bonusSeasons: ['summer'],
    leaf: '#3f9142',
    fruit: '#ffcf3f',
    desc: 'Golden berries. 4 days.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Star Pumpkin',
    short: 'Pumpkin',
    days: 6,
    seedCost: 12,
    sell: 35,
    seasons: ['spring', 'summer', 'autumn'],
    bonusSeasons: ['autumn'],
    leaf: '#2f7d32',
    fruit: '#ff8c1a',
    desc: 'Big prize. 6 days.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    short: 'Moonmelon',
    days: 5,
    seedCost: 15,
    sell: 45,
    seasons: ['summer'],
    bonusSeasons: ['summer'],
    leaf: '#2e8b6e',
    fruit: '#b8f0d8',
    desc: 'Summer only! 5 days.',
  },
};

export const CROP_ORDER = ['lettuce', 'carrot', 'sunberry', 'pumpkin', 'moonmelon'];

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 flowering, 4 mature.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Flowering', 'Ready!'];

export function stageOf(crop, growth) {
  // growth is days of watered growth accumulated, 0..crop.days
  const f = crop.days <= 0 ? 1 : Math.min(1, growth / crop.days);
  if (f <= 0) return 0;
  if (f < 0.34) return 1;
  if (f < 0.62) return 2;
  if (f < 1) return 3;
  return 4;
}

export function seasonBonus(crop, season) {
  return crop.bonusSeasons.includes(season) ? 1.5 : 1;
}

export function sellPrice(crop, season) {
  return Math.round(crop.sell * seasonBonus(crop, season));
}

export function canGrowIn(crop, season) {
  return crop.seasons.includes(season);
}
