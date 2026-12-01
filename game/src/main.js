// Sunpetal Acres — main loop, actions, day cycle, particles.
// Static files only, no network requests. Canvas 1280x800.
import { CROPS, CROP_ORDER, stageOf } from './crops.js';
import { seasonOf, dayInSeason, WEATHERS } from './seasons.js';
import { makeRng } from './random.js';
import {
  newState, plantSeed, waterPlot, harvestPlot, sellAll, buyBed, buyItem,
  buySeeds, endDay, visiblePlots, BED_PRICE,
} from './state.js';
import { render, plotAt, W, H } from './render.js';
import { setupInput } from './input.js';
import { audioInit, audioResume, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const state = newState(seed);
let mouse = { x: 640, y: 400 };
let lastTime = performance.now();
let elapsed = 0;

// Rain drops and fireflies for ambience.
function initFx() {
  state.rainDrops = [];
  for (let i = 0; i < 70; i++) {
    state.rainDrops.push({ x: 220 + Math.random() * 800, y: 60 + Math.random() * 700 });
  }
  state.fireflies = [];
  for (let i = 0; i < 24; i++) {
    state.fireflies.push({
      x: 240 + Math.random() * 760,
      y: 120 + Math.random() * 500,
      phase: Math.random() * Math.PI * 2,
    });
  }
}
initFx();

if (shot) {
  applyShot(state, shot, seed);
  if (shot === 'night') state.night = true;
} else {
  state.screen = 'title';
}

function say(msg) {
  state.message = msg;
  state.messageUntil = elapsed + 4;
}

function burst(x, y, color, n) {
  for (let i = 0; i < (n || 12); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 70;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.7, max: 0.7, size: 2 + Math.random() * 3, color,
    });
  }
}

function floater(x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || '#ffd23f', life: 1.4, max: 1.4 });
}

function sfxIf(fn) {
  if (!state.muted) fn();
}

// ---- actions ---------------------------------------------------------------
function actOnPlot(hit) {
  const idx = hit.index;
  if (idx >= state.beds * 4) return;
  const plot = state.plots[idx];
  const r = hit.rect;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  state.player.tx = Math.max(240, Math.min(1000, cx));
  state.player.ty = 620;
  state.player.facing = cx >= state.player.x ? 1 : -1;

  if (state.tool === 'can') {
    const res = waterPlot(state, idx);
    if (res.ok) {
      state.player.watering = 0.6;
      burst(cx, cy, '#7ecbf2', 10);
      sfxIf(() => sfx.water());
      say('Watered! The soil is soaked.');
    }
    return;
  }
  if (state.tool === 'trowel') {
    if (plot.weed) {
      plot.weed = false;
      burst(cx, cy, '#7ec850', 10);
      sfxIf(() => sfx.weed());
      say('Weed pulled out.');
    } else if (!plot.crop) {
      say('Nothing to weed here.');
      sfxIf(() => sfx.error());
    } else {
      say('That plot has a crop — use the trowel on weeds.');
      sfxIf(() => sfx.error());
    }
    return;
  }
  if (state.tool === 'shovel') {
    if (plot.pest) {
      plot.pest = false;
      burst(cx, cy, '#ff6b6b', 10);
      sfxIf(() => sfx.shoo());
      say('Pests shooed away!');
    } else {
      say('No pests on this plot.');
      sfxIf(() => sfx.error());
    }
    return;
  }
  // Hand: harvest if ready, otherwise plant the selected seed.
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    if (stageOf(crop, plot.growth) >= 4) {
      const res = harvestPlot(state, idx);
      if (res.ok) {
        burst(cx, cy, crop.fruit, 16);
        floater(cx, cy - 20, '+1 ' + crop.name, '#a8e063');
        sfxIf(() => sfx.harvest());
        say('Harvested a ' + crop.name + '!');
      }
      return;
    }
    say(crop.name + ' is not ready yet (' + Math.floor(plot.growth) + '/' + crop.days + ' days).');
    sfxIf(() => sfx.error());
    return;
  }
  if (plot.weed) {
    say('Pull the weed first (trowel, W).');
    sfxIf(() => sfx.error());
    return;
  }
  const res = plantSeed(state, idx, state.selectedSeed);
  if (res.ok) {
    burst(cx, cy, '#a8e063', 10);
    sfxIf(() => sfx.plant());
    say('Planted ' + CROPS[state.selectedSeed].name + '.');
  } else {
    say(res.why);
    sfxIf(() => sfx.error());
  }
}

function doEndDay() {
  if (state.screen === 'title') {
    state.screen = 'play';
    audioInit();
    audioResume();
    sfxIf(() => sfx.day());
    return;
  }
  if (state.screen === 'summary') {
    state.screen = 'play';
    sfxIf(() => sfx.click());
    return;
  }
  if (state.screen !== 'play') return;
  const summary = endDay(state);
  state.screen = 'summary';
  state.night = true;
  sfxIf(() => sfx.night());
  say('');
}

function doSell() {
  const res = sellAll(state);
  if (res.count > 0) {
    floater(640, 300, '+🪙' + res.gain, '#ffd23f');
    burst(640, 300, '#ffd23f', 14);
    sfxIf(() => sfx.coin());
    say('Sold ' + res.count + ' produce for 🪙' + res.gain + '.');
  } else {
    say('Basket is empty — harvest something first.');
    sfxIf(() => sfx.error());
  }
}

function inRect(x, y, r) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function onClick(x, y) {
  audioInit();
  audioResume();
  mouse.x = x;
  mouse.y = y;

  if (state.helpOpen) {
    state.helpOpen = false;
    return;
  }
  if (state.screen === 'title') {
    if (inRect(x, y, state.startRect)) {
      state.screen = 'play';
      sfxIf(() => sfx.day());
    }
    return;
  }
  if (state.screen === 'summary') {
    if (inRect(x, y, state.summaryRect)) {
      state.screen = 'play';
      state.night = false;
      sfxIf(() => sfx.click());
    }
    return;
  }

  // End Day button.
  if (inRect(x, y, state.endDayRect)) { doEndDay(); return; }
  // Tools.
  for (const id of Object.keys(state.toolRects || {})) {
    if (inRect(x, y, state.toolRects[id])) {
      state.tool = id;
      sfxIf(() => sfx.click());
      say('Tool: ' + id + '.');
      return;
    }
  }
  // Seed packets.
  for (const id of Object.keys(state.seedRects || {})) {
    if (inRect(x, y, state.seedRects[id])) {
      state.selectedSeed = id;
      state.tool = 'hand';
      sfxIf(() => sfx.click());
      say(CROPS[id].name + ' selected — click an empty plot to plant.');
      return;
    }
  }
  // Sell button.
  if (inRect(x, y, state.sellRect)) { doSell(); return; }
  // Shop items.
  for (const id of Object.keys(state.shopRects || {})) {
    if (inRect(x, y, state.shopRects[id])) {
      let res;
      if (id === 'bed') res = buyBed(state);
      else res = buyItem(state, id);
      if (res.ok) {
        sfxIf(() => sfx.buy());
        say(id === 'bed' ? 'New bed added! 4 more plots.' : 'Bought the ' + id + '!');
      } else {
        say(res.why);
        sfxIf(() => sfx.error());
      }
      return;
    }
  }
  // Seed shop (+3).
  for (const id of Object.keys(state.seedBuyRects || {})) {
    if (inRect(x, y, state.seedBuyRects[id])) {
      const res = buySeeds(state, id, 3);
      if (res.ok) {
        sfxIf(() => sfx.buy());
        say('+3 ' + CROPS[id].name + ' seeds.');
      } else {
        say(res.why);
        sfxIf(() => sfx.error());
      }
      return;
    }
  }
  // Garden plots.
  const hit = plotAt(x, y);
  if (hit) { actOnPlot(hit); return; }
  // Clicking near the player does nothing.
}

function onKey(k) {
  if (k === 'm') {
    state.muted = !state.muted;
    say(state.muted ? 'Muted.' : 'Sound on.');
    return;
  }
  if (k === 'h') {
    state.helpOpen = !state.helpOpen;
    return;
  }
  if (state.screen === 'title') {
    if (k === ' ' || k === 'enter') doEndDay();
    return;
  }
  if (state.screen === 'summary') {
    if (k === ' ' || k === 'enter') doEndDay();
    return;
  }
  if (k === 's') { doSell(); return; }
  if (k === ' ') { doEndDay(); return; }
  const seedIndex = ['1', '2', '3', '4', '5'].indexOf(k);
  if (seedIndex >= 0) {
    state.selectedSeed = CROP_ORDER[seedIndex];
    state.tool = 'hand';
    sfxIf(() => sfx.click());
    return;
  }
  if (k === 'q') state.tool = 'can';
  else if (k === 'w') state.tool = 'trowel';
  else if (k === 'e') state.tool = 'shovel';
  else if (k === 'r') state.tool = 'hand';
  else return;
  sfxIf(() => sfx.click());
}

setupInput(canvas, {
  onClick,
  onMove: (x, y) => { mouse.x = x; mouse.y = y; },
  onKey,
  onEndDay: doEndDay,
});

// ---- game loop --------------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  // Daytime drifts slowly while playing; night stays dark.
  if (state.screen === 'play' && !state.night) {
    state.timeOfDay = Math.min(0.95, state.timeOfDay + dt * 0.004);
  }
  if (state.message && elapsed > state.messageUntil) state.message = '';

  // Player walks toward the clicked plot.
  const p = state.player;
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const step = Math.min(dist, 260 * dt);
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
  }
  if (p.watering > 0) p.watering -= dt;
  if (p.working > 0) p.working -= dt;

  // Particles.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 120 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const f of state.floaters) {
    f.y -= 30 * dt;
    f.life -= dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // Rain falls; snow drifts.
  if (state.weather === 'rain') {
    for (const d of state.rainDrops) {
      d.y += 420 * dt;
      d.x -= 40 * dt;
      if (d.y > 760) { d.y = 60; d.x = 220 + Math.random() * 800; }
    }
  } else if (state.weather === 'snow') {
    for (const d of state.rainDrops) {
      d.y += 55 * dt;
      d.x += Math.sin(elapsed * 2 + d.y * 0.05) * 20 * dt;
      if (d.y > 760) { d.y = 60; d.x = 220 + Math.random() * 800; }
    }
  }
  // Fireflies drift.
  for (const f of state.fireflies) {
    f.x += Math.sin(elapsed + f.phase) * 12 * dt;
    f.y += Math.cos(elapsed * 0.7 + f.phase) * 8 * dt;
  }

  ctx.clearRect(0, 0, W, H);
  render(ctx, state, elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__shotReady = true;
window.__state = state; // debug/testing handle: lets a test read coins, plots, orders.
