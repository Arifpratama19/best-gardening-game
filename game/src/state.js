// Game state for Sunpetal Acres: plots, inventory, coins, day/season,
// market orders, shop items, pests and weeds.
import { CROPS, CROP_ORDER, stageOf, sellPrice, canGrowIn } from './crops.js';
import { seasonOf, dayInSeason, rollWeather, WEATHERS } from './seasons.js';
import { makeRng, shuffle } from './random.js';

export const PLOTS_PER_BED = 4;
export const MAX_BEDS = 6;
export const BED_PRICE = 60;
export const FENCE_PRICE = 40;
export const SCARECROW_PRICE = 50;
export const SPRINKLER_PRICE = 80;

export function newPlot() {
  return { crop: null, growth: 0, moisture: 40, weed: false, pest: false, justWatered: false };
}

export function newState(seed) {
  const rng = makeRng(seed || 1);
  const state = {
    seed: seed || 1,
    rng,
    screen: 'title', // title | play | summary
    dayIndex: 0, // 0-based day of the year
    timeOfDay: 0.32, // 0 dawn .. 1 night; morning starts at 0.32
    coins: 40,
    earnedThisSeason: 0,
    seasonGoal: seasonOf(0).goal,
    beds: 3,
    bedsUnlocked: 3,
    plots: [],
    seeds: { lettuce: 6, carrot: 4, sunberry: 3, pumpkin: 2, moonmelon: 0 },
    harvest: { lettuce: 0, carrot: 0, sunberry: 0, pumpkin: 0, moonmelon: 0 },
    weather: 'sunny',
    forecast: ['rain', 'sunny', 'cloudy'],
    orders: [],
    fence: false,
    scarecrow: false,
    sprinkler: false,
    sprinklerBed: 0,
    tool: 'can', // can | trowel | shovel | hand
    selectedSeed: 'lettuce',
    selectedCropForInfo: null,
    message: '',
    messageUntil: 0,
    particles: [],
    floaters: [],
    player: { x: 640, y: 660, tx: 640, ty: 660, facing: 1, watering: 0, working: 0 },
    daySummary: null,
    ordersDoneToday: 0,
    totalHarvested: 0,
    totalEarned: 0,
    muted: false,
    helpOpen: false,
    night: false,
    rainDrops: [],
    fireflies: [],
  };
  for (let i = 0; i < MAX_BEDS * PLOTS_PER_BED; i++) state.plots.push(newPlot());
  state.orders = rollOrders(rng, 0);
  return state;
}

export function seasonGoalFor(state) {
  return seasonOf(state.dayIndex).goal;
}

export function visiblePlots(state) {
  return state.plots.slice(0, state.beds * PLOTS_PER_BED);
}

// ---- market orders -------------------------------------------------------
export function rollOrders(rng, dayIndex) {
  const season = seasonOf(dayIndex);
  const pool = shuffle(rng, CROP_ORDER.filter((id) => CROPS[id].seasons.includes(season.id)));
  const orders = [];
  const n = 3;
  for (let i = 0; i < n; i++) {
    const crop = CROPS[pool[i % pool.length]];
    const qty = 1 + Math.floor(rng() * 3);
    const bonus = Math.round(crop.sell * qty * 0.6);
    orders.push({ crop: crop.id, qty, bonus, done: false });
  }
  return orders;
}

// ---- actions -------------------------------------------------------------
export function plantSeed(state, plotIndex, cropId) {
  const plot = state.plots[plotIndex];
  const crop = CROPS[cropId];
  if (!plot || plot.crop) return { ok: false, why: 'Plot is busy' };
  if (!canGrowIn(crop, seasonOf(state.dayIndex).id)) {
    return { ok: false, why: crop.name + ' will not grow in ' + seasonOf(state.dayIndex).name };
  }
  if (state.seeds[cropId] <= 0) return { ok: false, why: 'No ' + crop.name + ' seeds left' };
  if (state.coins < 0) return { ok: false, why: 'No coins' };
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.pest = false;
  return { ok: true };
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, why: '' };
  plot.moisture = 100;
  plot.justWatered = true;
  return { ok: true };
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.crop) return { ok: false, why: 'Nothing to harvest' };
  const crop = CROPS[plot.crop];
  if (stageOf(crop, plot.growth) < 4) return { ok: false, why: 'Not ready yet' };
  state.harvest[plot.crop] += 1;
  state.totalHarvested += 1;
  const id = plot.crop;
  plot.crop = null;
  plot.growth = 0;
  plot.pest = false;
  plot.moisture = 55;
  return { ok: true, crop: id };
}

// ---- selling & market orders ---------------------------------------------
export function sellHarvest(state, cropId, qty) {
  const have = state.harvest[cropId] || 0;
  const n = Math.min(have, qty);
  if (n <= 0) return { ok: false, why: 'Nothing to sell' };
  const crop = CROPS[cropId];
  const price = sellPrice(crop, seasonOf(state.dayIndex).id);
  const gain = price * n;
  state.harvest[cropId] -= n;
  state.coins += gain;
  state.earnedThisSeason += gain;
  state.totalEarned += gain;
  return { ok: true, gain, qty: n };
}

export function sellAll(state) {
  let gain = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const r = sellHarvest(state, id, state.harvest[id]);
    if (r.ok) { gain += r.gain; count += r.qty; }
  }
  return { gain, count };
}

export function fulfilOrders(state) {
  // Auto-check orders against the harvest basket; pay the bonus.
  let paid = 0;
  let done = 0;
  for (const order of state.orders) {
    if (order.done) continue;
    if ((state.harvest[order.crop] || 0) >= order.qty) {
      state.harvest[order.crop] -= order.qty;
      state.coins += order.bonus;
      state.earnedThisSeason += order.bonus;
      state.totalEarned += order.bonus;
      order.done = true;
      paid += order.bonus;
      done += 1;
    }
  }
  state.ordersDoneToday = done;
  return { paid, done };
}

// ---- shop -----------------------------------------------------------------
export function buyBed(state) {
  if (state.beds >= MAX_BEDS) return { ok: false, why: 'No room for more beds' };
  if (state.coins < BED_PRICE) return { ok: false, why: 'Need ' + BED_PRICE + ' coins' };
  state.coins -= BED_PRICE;
  state.beds += 1;
  return { ok: true };
}

export function buyItem(state, item) {
  const price = item === 'fence' ? FENCE_PRICE : item === 'scarecrow' ? SCARECROW_PRICE : SPRINKLER_PRICE;
  if (state[item]) return { ok: false, why: 'Already owned' };
  if (state.coins < price) return { ok: false, why: 'Need ' + price + ' coins' };
  state.coins -= price;
  state[item] = true;
  if (item === 'sprinkler') state.sprinklerBed = 0;
  return { ok: true };
}

export function buySeeds(state, cropId, qty) {
  const crop = CROPS[cropId];
  const cost = crop.seedCost * qty;
  if (state.coins < cost) return { ok: false, why: 'Need ' + cost + ' coins' };
  state.coins -= cost;
  state.seeds[cropId] += qty;
  return { ok: true };
}

// ---- end of day -----------------------------------------------------------
export function endDay(state) {
  const weather = WEATHERS[state.weather];
  const grown = [];
  let stalled = 0;
  let wilted = 0;
  const rng = state.rng;

  for (const plot of visiblePlots(state)) {
    // Rain waters everything; sprinklers water bed 0 each morning.
    if (weather.rain) plot.moisture = 100;
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      if (plot.moisture >= 35) {
        plot.growth += 1;
        grown.push(crop.name);
      } else {
        stalled += 1;
        if (plot.moisture <= 5 && rng() < 0.25) {
          // A parched plant wilts away.
          plot.crop = null;
          plot.growth = 0;
          wilted += 1;
        }
      }
    }
    // Moisture dries out overnight (faster in a heatwave).
    plot.moisture = Math.max(0, plot.moisture - weather.dry);
    plot.justWatered = false;
  }

  // Sprinkler waters its bed for tomorrow.
  if (state.sprinkler) {
    for (let i = 0; i < PLOTS_PER_BED; i++) {
      const plot = state.plots[state.sprinklerBed * PLOTS_PER_BED + i];
      if (plot) plot.moisture = 100;
    }
  }

  // Pests & weeds: fences and the scarecrow cut the odds.
  let pestChance = 0.22;
  if (state.fence) pestChance *= 0.5;
  if (state.scarecrow) pestChance *= 0.4;
  let pests = 0;
  let weeds = 0;
  for (const plot of visiblePlots(state)) {
    if (plot.crop && !plot.pest && rng() < pestChance) { plot.pest = true; pests += 1; }
    if (!plot.crop && !plot.weed && rng() < 0.14) { plot.weed = true; weeds += 1; }
    if (plot.pest && rng() < 0.3) {
      // Aphids nibble a day of growth.
      plot.growth = Math.max(0, plot.growth - 1);
    }
  }

  // Pay the market orders from the basket, then roll new ones.
  const orders = fulfilOrders(state);
  const sold = sellAll(state);

  const prevDay = state.dayIndex;
  state.dayIndex += 1;
  const season = seasonOf(state.dayIndex);
  state.seasonGoal = season.goal;
  if (Math.floor(prevDay / 7) !== Math.floor(state.dayIndex / 7)) {
    // New season: reset the season earnings counter.
    state.earnedThisSeason = 0;
  }
  state.weather = rollWeather(rng, season.id);
  state.forecast = [rollWeather(rng, season.id), rollWeather(rng, season.id), rollWeather(rng, season.id)];
  state.orders = rollOrders(rng, state.dayIndex);
  state.timeOfDay = 0.3;
  state.night = false;

  state.daySummary = {
    grown: grown.length,
    stalled,
    wilted,
    pests,
    weeds,
    soldCount: sold.count,
    soldGain: sold.gain,
    orderPaid: orders.paid,
    ordersDone: orders.done,
    weather: state.weather,
    season: season.name,
    day: dayInSeason(state.dayIndex),
    goal: season.goal,
    earned: state.earnedThisSeason,
  };
  return state.daySummary;
}
