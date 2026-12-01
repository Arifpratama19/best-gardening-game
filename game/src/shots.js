// Deterministic screenshot states for Sunpetal Acres.
// ?shot=cover&seed=1 — mid-game Spring garden, crops at several stages,
//   gardener holding the watering can, stocked inventory, calendar visible.
// ?shot=night — the same garden at night, fireflies out, End Day summary.
// ?shot=market — a harvest-rich day with market orders half-filled.
// ?shot=winter — a Winter garden under snow.
import { CROPS, CROP_ORDER } from './crops.js';
import { seasonOf } from './seasons.js';
import { makeRng } from './random.js';

function fillPlot(state, bed, plot, cropId, growth, moisture) {
  const idx = bed * 4 + plot;
  const p = state.plots[idx];
  p.crop = cropId;
  p.growth = growth;
  p.moisture = moisture;
  p.weed = false;
  p.pest = false;
}

export function applyShot(state, shot, seed) {
  const rng = makeRng((seed || 1) * 7919 + shot.length * 131);
  state.rng = rng;
  state.screen = 'play';
  state.tool = 'can';
  state.selectedSeed = 'sunberry';
  state.timeOfDay = 0.55;
  state.night = false;

  if (shot === 'cover') {
    state.dayIndex = 3; // Spring, Day 4
    state.weather = 'sunny';
    state.forecast = ['rain', 'sunny', 'cloudy'];
    state.coins = 86;
    state.earnedThisSeason = 74;
    state.beds = 4;
    state.seeds = { lettuce: 5, carrot: 4, sunberry: 3, pumpkin: 2, moonmelon: 1 };
    state.harvest = { lettuce: 2, carrot: 3, sunberry: 1, pumpkin: 0, moonmelon: 0 };
    state.fence = true;
    state.scarecrow = true;
    state.orders = [
      { crop: 'carrot', qty: 2, bonus: 18, done: false },
      { crop: 'lettuce', qty: 3, bonus: 15, done: false },
      { crop: 'sunberry', qty: 2, bonus: 26, done: true },
    ];
    // Bed 1: mixed stages.
    fillPlot(state, 0, 0, 'lettuce', 2, 90); // mature
    fillPlot(state, 0, 1, 'lettuce', 1, 70); // growing
    fillPlot(state, 0, 2, 'carrot', 2, 85); // growing
    fillPlot(state, 0, 3, 'carrot', 3, 60); // mature
    // Bed 2: sprouts + flowering.
    fillPlot(state, 1, 0, 'sunberry', 1, 95);
    fillPlot(state, 1, 1, 'sunberry', 3, 80); // flowering
    fillPlot(state, 1, 2, 'pumpkin', 2, 75);
    fillPlot(state, 1, 3, 'pumpkin', 0, 40); // seed
    // Bed 3: one ready pumpkin + a pest + a weed.
    fillPlot(state, 2, 0, 'pumpkin', 6, 90); // mature
    fillPlot(state, 2, 1, 'carrot', 1, 45);
    fillPlot(state, 2, 2, 'sunberry', 4, 88); // mature
    state.plots[2 * 4 + 1].pest = true;
    state.plots[2 * 4 + 3].weed = true;
    // Bed 4: fresh planting.
    fillPlot(state, 3, 0, 'lettuce', 0, 100);
    fillPlot(state, 3, 1, 'lettuce', 1, 100);
    state.player.x = 560;
    state.player.y = 640;
    state.player.tx = 560;
    state.player.ty = 640;
    state.message = 'Spring Day 4 — water the thirsty beds!';
    return;
  }

  if (shot === 'night') {
    state.dayIndex = 4; // Spring, Day 5
    state.weather = 'cloudy';
    state.forecast = ['sunny', 'rain', 'sunny'];
    state.coins = 104;
    state.earnedThisSeason = 96;
    state.beds = 4;
    state.seeds = { lettuce: 3, carrot: 2, sunberry: 2, pumpkin: 1, moonmelon: 0 };
    state.harvest = { lettuce: 4, carrot: 2, sunberry: 2, pumpkin: 1, moonmelon: 0 };
    state.fence = true;
    state.scarecrow = true;
    state.timeOfDay = 0.96;
    state.night = true;
    state.orders = [
      { crop: 'pumpkin', qty: 1, bonus: 21, done: true },
      { crop: 'sunberry', qty: 2, bonus: 26, done: false },
      { crop: 'carrot', qty: 3, bonus: 25, done: false },
    ];
    fillPlot(state, 0, 0, 'lettuce', 2, 60);
    fillPlot(state, 0, 1, 'carrot', 3, 55);
    fillPlot(state, 0, 2, 'sunberry', 2, 70);
    fillPlot(state, 0, 3, 'pumpkin', 4, 65);
    fillPlot(state, 1, 0, 'sunberry', 4, 80);
    fillPlot(state, 1, 1, 'pumpkin', 6, 75);
    fillPlot(state, 2, 0, 'carrot', 1, 50);
    fillPlot(state, 2, 2, 'lettuce', 1, 55);
    state.daySummary = {
      grown: 7, stalled: 1, wilted: 0, pests: 1, weeds: 1,
      soldCount: 5, soldGain: 62, orderPaid: 21, ordersDone: 1,
      weather: 'cloudy', season: 'Spring', day: 5, goal: 150, earned: 96,
    };
    state.screen = 'summary';
    state.player.x = 640;
    state.player.y = 640;
    state.player.tx = 640;
    state.player.ty = 640;
    return;
  }

  if (shot === 'market') {
    state.dayIndex = 10; // Summer, Day 4
    state.weather = 'sunny';
    state.forecast = ['heatwave', 'sunny', 'rain'];
    state.coins = 142;
    state.earnedThisSeason = 168;
    state.beds = 5;
    state.seeds = { lettuce: 4, carrot: 3, sunberry: 2, pumpkin: 2, moonmelon: 3 };
    state.harvest = { lettuce: 3, carrot: 4, sunberry: 3, pumpkin: 1, moonmelon: 2 };
    state.fence = true;
    state.scarecrow = true;
    state.sprinkler = true;
    state.sprinklerBed = 0;
    state.orders = [
      { crop: 'moonmelon', qty: 2, bonus: 54, done: false },
      { crop: 'sunberry', qty: 3, bonus: 40, done: false },
      { crop: 'carrot', qty: 2, bonus: 17, done: true },
    ];
    fillPlot(state, 0, 0, 'moonmelon', 5, 95); // mature
    fillPlot(state, 0, 1, 'moonmelon', 3, 90);
    fillPlot(state, 0, 2, 'sunberry', 4, 88); // mature
    fillPlot(state, 0, 3, 'sunberry', 2, 80);
    fillPlot(state, 1, 0, 'pumpkin', 5, 70);
    fillPlot(state, 1, 1, 'pumpkin', 6, 85); // mature
    fillPlot(state, 1, 2, 'carrot', 2, 75);
    fillPlot(state, 1, 3, 'lettuce', 2, 95); // mature
    fillPlot(state, 2, 0, 'lettuce', 1, 90);
    fillPlot(state, 2, 1, 'sunberry', 3, 85);
    fillPlot(state, 3, 0, 'carrot', 3, 60);
    fillPlot(state, 3, 2, 'moonmelon', 1, 100);
    state.player.x = 700;
    state.player.y = 640;
    state.player.tx = 700;
    state.player.ty = 640;
    state.message = 'Summer Day 4 — Moonmelon is in season!';
    return;
  }

  if (shot === 'winter') {
    state.dayIndex = 21; // Winter, Day 1
    state.weather = 'snow';
    state.forecast = ['snow', 'cloudy', 'sunny'];
    state.coins = 58;
    state.earnedThisSeason = 12;
    state.beds = 3;
    state.seeds = { lettuce: 6, carrot: 5, sunberry: 0, pumpkin: 0, moonmelon: 0 };
    state.harvest = { lettuce: 1, carrot: 2, sunberry: 0, pumpkin: 0, moonmelon: 0 };
    state.fence = true;
    state.orders = [
      { crop: 'carrot', qty: 2, bonus: 17, done: false },
      { crop: 'lettuce', qty: 2, bonus: 10, done: false },
      { crop: 'carrot', qty: 3, bonus: 25, done: false },
    ];
    fillPlot(state, 0, 0, 'lettuce', 2, 50);
    fillPlot(state, 0, 1, 'lettuce', 1, 45);
    fillPlot(state, 0, 2, 'carrot', 2, 40);
    fillPlot(state, 0, 3, 'carrot', 1, 55);
    fillPlot(state, 1, 0, 'carrot', 3, 60);
    fillPlot(state, 1, 1, 'lettuce', 0, 70);
    fillPlot(state, 2, 0, 'lettuce', 1, 65);
    state.player.x = 480;
    state.player.y = 640;
    state.player.tx = 480;
    state.player.ty = 640;
    state.message = 'Winter Day 1 — only hardy crops grow now.';
    return;
  }

  // Default: plain fresh game.
  state.screen = 'play';
}
