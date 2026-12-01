// All canvas drawing for Sunpetal Acres.
// Layout (1280x800): top bar 0..58, left sidebar 0..208, garden 216..1024,
// right panel 1024..1280, bottom bar 760..800.
import { CROPS, CROP_ORDER, stageOf, sellPrice, STAGE_NAMES } from './crops.js';
import { SEASONS, seasonOf, dayInSeason, WEATHERS } from './seasons.js';
import { PLOTS_PER_BED, MAX_BEDS, BED_PRICE, FENCE_PRICE, SCARECROW_PRICE, SPRINKLER_PRICE, visiblePlots } from './state.js';

export const W = 1280;
export const H = 800;

// Plot geometry: beds are 2 columns x 3 rows, 4 plots per bed.
export const BED_W = 388;
export const BED_H = 132;
export const PLOT_W = 84;
export const PLOT_H = 96;
export const BED_ORIGINS = [
  { x: 224, y: 118 }, { x: 628, y: 118 },
  { x: 224, y: 268 }, { x: 628, y: 268 },
  { x: 224, y: 418 }, { x: 628, y: 418 },
];

export function plotRect(bedIndex, plotInBed) {
  const o = BED_ORIGINS[bedIndex];
  return {
    x: o.x + 10 + plotInBed * (PLOT_W + 8),
    y: o.y + 26,
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let b = 0; b < 6; b++) {
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const r = plotRect(b, p);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { bed: b, plot: p, index: b * PLOTS_PER_BED + p, rect: r };
      }
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, bold) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Sky colour by time of day (0 dawn .. 1 night) and season.
export function skyColors(state) {
  const season = seasonOf(state.dayIndex);
  const t = state.timeOfDay;
  if (state.night || t > 0.92) return { top: '#1c2340', bottom: '#3a4a7a', sun: '#f4f1de', night: true };
  if (t < 0.4) return { top: '#ffd9a0', bottom: season.sky[0], sun: '#ffb347', night: false };
  if (t < 0.7) return { top: season.sky[0], bottom: season.sky[1], sun: '#ffdf4d', night: false };
  return { top: '#f7a072', bottom: '#ffd9a0', sun: '#ff7f2a', night: false };
}

export function drawBackground(ctx, state) {
  const sky = skyColors(state);
  const winter = seasonOf(state.dayIndex).id === 'winter';
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.35, sky.bottom);
  g.addColorStop(0.36, state.night ? '#1f2a1e' : winter ? '#9db98a' : '#79b264');
  g.addColorStop(1, state.night ? '#16210f' : winter ? '#7d9b6d' : '#5d9b4e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Sun / moon in the sky band (inside the garden area, x < 1024).
  const sx = 970;
  const sy = 92;
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, sky.night ? 20 : 26, 0, Math.PI * 2);
  ctx.fill();
  if (sky.night) {
    ctx.fillStyle = '#1c2340';
    ctx.beginPath();
    ctx.arc(sx + 10, sy - 6, 18, 0, Math.PI * 2);
    ctx.fill();
    // Stars.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 40; i++) {
      const px = 230 + ((i * 97) % 780);
      const py = 66 + ((i * 53) % 44);
      ctx.globalAlpha = 0.4 + ((i * 7) % 10) / 16;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    // A few drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = 260 + i * 300 + Math.sin(state.timeOfDay * 6 + i) * 12;
      const cy = 78 + i * 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 4, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Grass tufts across the field.
  ctx.strokeStyle = state.night ? '#2f4a24' : '#4c8a3f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const gx = 216 + ((i * 137) % 800);
    const gy = 580 + ((i * 89) % 160);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 9);
    ctx.moveTo(gx + 3, gy);
    ctx.lineTo(gx + 6, gy - 8);
    ctx.stroke();
  }
}

// ---- top bar: title, coins, calendar strip, weather, season goal --------
export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(43, 29, 18, 0.92)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 58, W, 3);

  text(ctx, '🌻 Sunpetal Acres', 14, 38, 26, '#ffd23f', 'left', true);

  // Coins.
  ctx.fillStyle = '#fff3c4';
  rr(ctx, 300, 10, 130, 38, 10);
  ctx.fill();
  text(ctx, '🪙 ' + state.coins, 314, 37, 22, '#7a4a00', 'left', true);

  // Calendar strip: season + day dots + forecast.
  const season = seasonOf(state.dayIndex);
  const day = dayInSeason(state.dayIndex);
  const cx = 452;
  ctx.fillStyle = season.color;
  rr(ctx, cx, 10, 310, 38, 10);
  ctx.fill();
  text(ctx, season.name + ' · Day ' + day + '/7', cx + 12, 36, 18, '#2b1d12', 'left', true);
  for (let d = 0; d < 7; d++) {
    ctx.fillStyle = d < day ? '#2b1d12' : 'rgba(43,29,18,0.35)';
    ctx.beginPath();
    ctx.arc(cx + 186 + d * 16, 29, 6, 0, Math.PI * 2);
    ctx.fill();
    if (d === day - 1) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 186 + d * 16, 29, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Weather today + forecast.
  const w = WEATHERS[state.weather];
  text(ctx, w.icon + ' ' + w.name, 782, 37, 18, '#ffffff', 'left', true);
  text(ctx, 'Next: ' + state.forecast.map((f) => WEATHERS[f].icon).join(' '), 782, 54, 12, '#cfd8e6');

  // Season goal.
  const goal = season.goal;
  const earned = Math.min(state.earnedThisSeason, goal);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  rr(ctx, 1110, 12, 156, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  rr(ctx, 1110, 12, 156 * (earned / goal), 34, 8);
  ctx.fill();
  text(ctx, 'Goal ' + earned + '/' + goal + ' 🪙', 1188, 35, 13, '#ffffff', 'center', true);
}

// ---- left sidebar: tools, seeds, harvest --------------------------------
export const TOOL_DEFS = [
  { id: 'can', name: 'Watering Can', icon: '🚿', key: 'Q' },
  { id: 'trowel', name: 'Trowel', icon: '🥄', key: 'W' },
  { id: 'shovel', name: 'Shovel', icon: '⛏', key: 'E' },
  { id: 'hand', name: 'Harvest Hand', icon: '✋', key: 'R' },
];

export function drawSidebar(ctx, state, hover) {
  ctx.fillStyle = 'rgba(43, 29, 18, 0.88)';
  ctx.fillRect(0, 61, 208, 699);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(208, 61, 3, 699);

  let y = 84;
  text(ctx, 'TOOLS', 14, y, 14, '#ffd23f', 'left', true);
  y += 8;
  state.toolRects = {};
  for (const tool of TOOL_DEFS) {
    const sel = state.tool === tool.id;
    ctx.fillStyle = sel ? '#ffd23f' : 'rgba(255,255,255,0.12)';
    rr(ctx, 12, y, 184, 34, 8);
    ctx.fill();
    text(ctx, tool.icon + '  ' + tool.name, 20, y + 23, 15, sel ? '#2b1d12' : '#ffffff', 'left', sel);
    text(ctx, '[' + tool.key + ']', 178, y + 23, 12, sel ? '#2b1d12' : '#cfd8e6', 'right');
    state.toolRects[tool.id] = { x: 12, y, w: 184, h: 34 };
    y += 40;
  }

  y += 10;
  text(ctx, 'SEEDS  (keys 1-5)', 14, y, 14, '#ffd23f', 'left', true);
  y += 8;
  state.seedRects = {};
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const sel = state.selectedSeed === id;
    const canGrow = crop.seasons.includes(seasonOf(state.dayIndex).id);
    ctx.fillStyle = sel ? '#a8e063' : 'rgba(255,255,255,0.12)';
    rr(ctx, 12, y, 184, 36, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(28, y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.short + '  ×' + state.seeds[id], 42, y + 16, 14, sel ? '#1c2b12' : '#ffffff', 'left', sel);
    text(ctx, (canGrow ? '🪙' + crop.seedCost + ' · ' + crop.days + 'd' : '✗ ' + seasonOf(state.dayIndex).name), 42, y + 31, 11, sel ? '#1c2b12' : '#cfd8e6');
    text(ctx, String(i + 1), 184, y + 23, 12, sel ? '#1c2b12' : '#cfd8e6', 'right');
    state.seedRects[id] = { x: 12, y, w: 184, h: 36 };
    y += 42;
  });

  y += 10;
  text(ctx, 'HARVEST BASKET', 14, y, 14, '#ffd23f', 'left', true);
  y += 8;
  state.harvestRects = {};
  let anyHarvest = false;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const n = state.harvest[id];
    if (n > 0) anyHarvest = true;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    rr(ctx, 12, y, 184, 26, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(26, y + 13, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.short + '  ×' + n, 40, y + 17, 13, n > 0 ? '#ffffff' : '#8a8a8a');
    text(ctx, '🪙' + sellPrice(crop, seasonOf(state.dayIndex).id) + ' ea', 184, y + 17, 12, '#ffd23f', 'right');
    state.harvestRects[id] = { x: 12, y, w: 184, h: 26 };
    y += 30;
  }
  if (!anyHarvest) text(ctx, 'Nothing yet — harvest a ripe crop!', 14, y + 4, 11, '#cfd8e6');

  // Sell all button.
  y += 14;
  ctx.fillStyle = '#ff9f43';
  rr(ctx, 12, y, 184, 34, 8);
  ctx.fill();
  text(ctx, '💰  Sell all  [S]', 104, y + 23, 15, '#2b1d12', 'center', true);
  state.sellRect = { x: 12, y, w: 184, h: 34 };
}

// ---- garden: beds, plots, crops, player ----------------------------------
function drawCrop(ctx, crop, stage, x, y, w, h, t) {
  const cx = x + w / 2;
  const base = y + h - 8;
  const season = null;
  if (stage === 0) {
    // Seeds: tiny dots in the soil.
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.arc(cx - 8, base - 4, 3, 0, Math.PI * 2);
    ctx.arc(cx + 8, base - 4, 3, 0, Math.PI * 2);
    ctx.arc(cx, base - 8, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const sway = Math.sin(t * 2 + cx * 0.05) * 2;
  const stemH = stage === 1 ? 16 : stage === 2 ? 30 : stage === 3 ? 38 : 34;
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage >= 3 ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx + sway, base - stemH * 0.6, cx + sway * 1.5, base - stemH);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafY = base - stemH * 0.55;
  ctx.beginPath();
  ctx.ellipse(cx - 12, leafY, 12, 5, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + 12, leafY + 4, 12, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 1) return;
  if (stage === 2) {
    ctx.beginPath();
    ctx.ellipse(cx - 8, base - stemH * 0.8, 9, 4, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, base - stemH * 0.75, 9, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (stage === 3) {
    // Flowering: blossoms.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + sway * 1.5 + Math.cos(a) * 7, base - stemH + Math.sin(a) * 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(cx + sway * 1.5, base - stemH, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature: fruit / vegetable, drawn per crop.
  const fx = cx + sway * 1.5;
  const fy = base - stemH;
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'lettuce') {
    ctx.beginPath();
    ctx.arc(fx - 8, fy + 4, 9, 0, Math.PI * 2);
    ctx.arc(fx + 8, fy + 4, 9, 0, Math.PI * 2);
    ctx.arc(fx, fy - 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9f29b';
    ctx.beginPath();
    ctx.arc(fx, fy - 2, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(fx - 8, fy - 6);
    ctx.lineTo(fx + 8, fy - 6);
    ctx.lineTo(fx, fy + 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(fx, fy - 10, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(fx, fy + 8, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96a00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 8, fy - 5);
    ctx.quadraticCurveTo(fx - 6, fy + 10, fx - 8, fy + 21);
    ctx.moveTo(fx + 8, fy - 5);
    ctx.quadraticCurveTo(fx + 6, fy + 10, fx + 8, fy + 21);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(fx - 6, fy + 4, 2.5, 0, Math.PI * 2);
    ctx.arc(fx + 6, fy + 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'moonmelon') {
    ctx.beginPath();
    ctx.ellipse(fx, fy + 6, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7ec8a9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx, fy + 6, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#2e8b6e';
    ctx.beginPath();
    ctx.arc(fx - 4, fy + 2, 1.5, 0, Math.PI * 2);
    ctx.arc(fx + 5, fy + 8, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sunberry: cluster of golden berries.
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(fx - 10 + i * 5, fy + 2 + (i % 2) * 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawGarden(ctx, state, t) {
  const season = seasonOf(state.dayIndex);
  const night = state.night;
  // Fence along the top of the field.
  ctx.fillStyle = night ? '#4a3421' : '#a67c52';
  ctx.fillRect(216, 66, 800, 8);
  for (let x = 224; x < 1010; x += 42) {
    ctx.fillRect(x, 60, 6, 22);
  }
  if (state.fence) {
    ctx.fillStyle = 'rgba(43,29,18,0.75)';
    rr(ctx, 220, 86, 218, 20, 10);
    ctx.fill();
    text(ctx, '🛡 Fence up — fewer pests', 224, 101, 13, '#ffd23f', 'left', true);
  }

  // Scarecrow (right of the beds) and sprinkler.
  if (state.scarecrow) drawScarecrow(ctx, 990, 560, t);
  if (state.sprinkler) drawSprinkler(ctx, 990, 150, t);

  const plots = visiblePlots(state);
  for (let b = 0; b < state.beds; b++) {
    const o = BED_ORIGINS[b];
    // Bed frame.
    ctx.fillStyle = night ? '#5a3d24' : '#8a5a33';
    rr(ctx, o.x, o.y, BED_W, BED_H, 10);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    text(ctx, 'Bed ' + (b + 1), o.x + 12, o.y + 18, 13, '#fff3c4', 'left', true);
    if (state.sprinkler && state.sprinklerBed === b) {
      text(ctx, '💧 sprinkler', o.x + 320, o.y + 18, 12, '#aee7ff', 'right');
    }
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const idx = b * PLOTS_PER_BED + p;
      const plot = plots[idx];
      const r = plotRect(b, p);
      // Soil: darker when moist.
      const moist = plot.moisture / 100;
      const soilR = Math.round(122 - moist * 55);
      const soilG = Math.round(82 - moist * 30);
      const soilB = Math.round(48 - moist * 12);
      ctx.fillStyle = night ? `rgb(${soilR * 0.6 | 0},${soilG * 0.6 | 0},${soilB * 0.6 | 0})` : `rgb(${soilR},${soilG},${soilB})`;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      // Moisture bar.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x + 6, r.y + r.h - 12, r.w - 12, 5);
      ctx.fillStyle = moist > 0.6 ? '#4db2ff' : moist > 0.3 ? '#7ec850' : '#c96a2a';
      ctx.fillRect(r.x + 6, r.y + r.h - 12, (r.w - 12) * moist, 5);

      if (plot.weed) {
        ctx.strokeStyle = '#3f9142';
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(r.x + 20 + k * 20, r.y + r.h - 22);
          ctx.lineTo(r.x + 16 + k * 20, r.y + r.h - 40);
          ctx.moveTo(r.x + 20 + k * 20, r.y + r.h - 22);
          ctx.lineTo(r.x + 24 + k * 20, r.y + r.h - 38);
          ctx.stroke();
        }
        text(ctx, 'weed!', r.x + r.w - 8, r.y + 16, 11, '#ffd23f', 'right', true);
      }
      if (plot.crop) {
        const crop = CROPS[plot.crop];
        const stage = stageOf(crop, plot.growth);
        drawCrop(ctx, crop, stage, r.x + 6, r.y + 10, r.w - 12, r.h - 26, t);
        if (stage === 4) {
          // Ready glow + sparkle.
          const pulse = 0.5 + 0.5 * Math.sin(t * 4);
          ctx.strokeStyle = `rgba(255,210,63,${0.4 + pulse * 0.5})`;
          ctx.lineWidth = 3;
          rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
          ctx.stroke();
          text(ctx, 'READY!', r.x + r.w / 2, r.y + 15, 11, '#ffd23f', 'center', true);
        } else {
          text(ctx, STAGE_NAMES[stage] + ' ' + Math.floor(plot.growth) + '/' + crop.days + 'd', r.x + r.w / 2, r.y + 15, 10, '#e8dcc8', 'center');
        }
        if (plot.pest) {
          // Aphids: dark dots with an alarm mark.
          ctx.fillStyle = '#222';
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.arc(r.x + 14 + k * 14, r.y + r.h - 26 + (k % 2) * 6, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          text(ctx, '🐛 pests!', r.x + r.w - 6, r.y + r.h - 4, 11, '#ff6b6b', 'right', true);
        }
      } else if (!plot.weed) {
        text(ctx, 'empty', r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,0.45)', 'center');
      }
    }
  }

  // Locked beds shown as ghost outlines.
  for (let b = state.beds; b < MAX_BEDS; b++) {
    const o = BED_ORIGINS[b];
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    rr(ctx, o.x, o.y, BED_W, BED_H, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '🔒 Bed ' + (b + 1) + ' — buy for 🪙' + BED_PRICE, o.x + BED_W / 2, o.y + BED_H / 2, 14, '#ffffff', 'center', true);
  }
}

function drawScarecrow(ctx, x, y, t) {
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y - 60);
  ctx.lineTo(x, y);
  ctx.moveTo(x - 28, y - 44);
  ctx.lineTo(x + 28, y - 44);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(x, y - 66, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 12, y - 82, 24, 16);
  // Shirt.
  ctx.fillStyle = '#4da6ff';
  ctx.fillRect(x - 24, y - 52, 48, 34);
  ctx.fillStyle = '#ff9f43';
  ctx.fillRect(x - 24, y - 18, 48, 10);
  // Face.
  ctx.fillStyle = '#f7c98b';
  ctx.beginPath();
  ctx.arc(x, y - 58, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.arc(x - 4, y - 60, 1.5, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 60, 1.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Scarecrow', x, y + 14, 11, '#ffffff', 'center');
}

function drawSprinkler(ctx, x, y, t) {
  ctx.fillStyle = '#8a8f98';
  ctx.fillRect(x - 4, y - 40, 8, 40);
  ctx.beginPath();
  ctx.arc(x, y - 42, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * (0.15 + i * 0.175);
    const d = 14 + ((t * 30 + i * 9) % 22);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y - 42 + Math.sin(a) * d * 0.7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'Sprinkler', x, y + 14, 11, '#ffffff', 'center');
}

// ---- the gardener, holding the watering can -------------------------------
export function drawPlayer(ctx, state, t) {
  const p = state.player;
  const x = p.x;
  const y = p.y;
  const bob = Math.sin(t * 3) * 1.5;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3b5bdb';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 34);
  ctx.lineTo(x - 9, y);
  ctx.moveTo(x + 6, y - 34);
  ctx.lineTo(x + 9, y);
  ctx.stroke();
  // Body (green overalls).
  ctx.fillStyle = '#2f9e44';
  rr(ctx, x - 15, y - 66 + bob, 30, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(x - 15, y - 40 + bob, 30, 5);
  // Arms.
  ctx.strokeStyle = '#f7c98b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 58 + bob);
  ctx.lineTo(x - 24, y - 40 + bob);
  ctx.moveTo(x + 13, y - 58 + bob);
  ctx.lineTo(x + 24, y - 44 + bob);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f7c98b';
  ctx.beginPath();
  ctx.arc(x, y - 74 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(x, y - 82 + bob, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 11, y - 96 + bob, 22, 13);
  // Eyes.
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.arc(x - 5, y - 75 + bob, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 5, y - 75 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Watering can in hand (always visible when the can is the tool).
  if (state.tool === 'can') {
    const cx = x + 30;
    const cy = y - 38 + bob;
    ctx.fillStyle = '#4db2ff';
    rr(ctx, cx - 4, cy - 8, 22, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#2b7fc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 2);
    ctx.quadraticCurveTo(cx + 34, cy + 2, cx + 38, cy - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 4);
    ctx.quadraticCurveTo(cx - 14, cy - 8, cx - 12, cy - 16);
    ctx.stroke();
    // Watering animation: droplets.
    if (p.watering > 0) {
      ctx.fillStyle = '#7ecbf2';
      for (let i = 0; i < 8; i++) {
        const dx = cx + 40 + ((t * 120 + i * 13) % 26);
        const dy = cy - 10 + ((t * 90 + i * 17) % 46);
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (state.tool === 'trowel') {
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(x + 22, y - 52 + bob, 5, 18);
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 34 + bob);
    ctx.lineTo(x + 18, y - 22 + bob);
    ctx.lineTo(x + 30, y - 22 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (state.tool === 'shovel') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 56 + bob);
    ctx.lineTo(x + 34, y - 24 + bob);
    ctx.stroke();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(x + 34, y - 24 + bob);
    ctx.lineTo(x + 28, y - 10 + bob);
    ctx.lineTo(x + 40, y - 10 + bob);
    ctx.closePath();
    ctx.fill();
  }
}

// ---- right panel: market orders + shop ------------------------------------
export function drawRightPanel(ctx, state) {
  ctx.fillStyle = 'rgba(43, 29, 18, 0.88)';
  ctx.fillRect(1024, 61, 256, 699);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(1021, 61, 3, 699);

  let y = 84;
  text(ctx, '📋 MARKET ORDERS', 1038, y, 15, '#ffd23f', 'left', true);
  y += 10;
  state.orderRects = [];
  state.orders.forEach((order, i) => {
    const crop = CROPS[order.crop];
    ctx.fillStyle = order.done ? 'rgba(126,200,80,0.35)' : 'rgba(255,255,255,0.12)';
    rr(ctx, 1036, y, 232, 52, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(1056, y + 26, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, (order.done ? '✓ ' : '') + crop.name + ' ×' + order.qty, 1074, y + 22, 14, '#ffffff', 'left', true);
    text(ctx, 'bonus 🪙' + order.bonus, 1074, y + 42, 12, '#ffd23f');
    text(ctx, 'have ' + (state.harvest[order.crop] || 0), 1252, y + 22, 12, '#cfd8e6', 'right');
    state.orderRects.push({ x: 1036, y, w: 232, h: 52 });
    y += 60;
  });
  text(ctx, 'Orders pay out at End Day.', 1038, y + 2, 11, '#cfd8e6');

  y += 30;
  text(ctx, '🛒 GARDEN SHOP', 1038, y, 15, '#ffd23f', 'left', true);
  y += 10;
  const shop = [
    { id: 'bed', label: 'Extra Bed (+4 plots)', price: BED_PRICE, owned: state.beds >= 6, buy: 'bed' },
    { id: 'fence', label: 'Fence — fewer pests', price: FENCE_PRICE, owned: state.fence, buy: 'fence' },
    { id: 'scarecrow', label: 'Scarecrow — scares pests', price: SCARECROW_PRICE, owned: state.scarecrow, buy: 'scarecrow' },
    { id: 'sprinkler', label: 'Sprinkler — auto-waters', price: SPRINKLER_PRICE, owned: state.sprinkler, buy: 'sprinkler' },
  ];
  state.shopRects = {};
  for (const item of shop) {
    ctx.fillStyle = item.owned ? 'rgba(126,200,80,0.3)' : 'rgba(255,255,255,0.12)';
    rr(ctx, 1036, y, 232, 40, 8);
    ctx.fill();
    text(ctx, item.label, 1046, y + 17, 13, '#ffffff', 'left', true);
    text(ctx, item.owned ? 'OWNED ✓' : '🪙' + item.price, 1046, y + 33, 12, item.owned ? '#a8e063' : '#ffd23f');
    state.shopRects[item.id] = { x: 1036, y, w: 232, h: 40 };
    y += 46;
  }

  y += 8;
  text(ctx, '🌱 SEED SHOP  (click a seed, +3)', 1038, y, 13, '#ffd23f', 'left', true);
  y += 8;
  state.seedBuyRects = {};
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    rr(ctx, 1036, y, 232, 26, 6);
    ctx.fill();
    text(ctx, '+3 ' + crop.short + ' seeds', 1046, y + 17, 12, '#ffffff');
    text(ctx, '🪙' + crop.seedCost * 3, 1256, y + 17, 12, '#ffd23f', 'right');
    state.seedBuyRects[id] = { x: 1036, y, w: 232, h: 26 };
    y += 30;
  }

  y += 10;
  // Season goal card.
  const season = seasonOf(state.dayIndex);
  ctx.fillStyle = 'rgba(255,210,63,0.18)';
  rr(ctx, 1036, y, 232, 64, 10);
  ctx.fill();
  text(ctx, '🏆 ' + season.name + ' goal', 1046, y + 20, 14, '#ffd23f', 'left', true);
  text(ctx, 'Earn 🪙' + season.goal + ' by season end.', 1046, y + 40, 12, '#ffffff');
  text(ctx, 'So far: 🪙' + state.earnedThisSeason + '  ·  ' + (7 - dayInSeason(state.dayIndex)) + ' days left', 1046, y + 56, 12, '#ffffff');
}

// ---- bottom bar ------------------------------------------------------------
export function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(43, 29, 18, 0.92)';
  ctx.fillRect(0, 760, W, 40);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 760, W, 3);
  text(ctx, 'Click a plot to plant / water / harvest  ·  1-5 seeds  ·  Q/W/E tools  ·  S sell  ·  Space end day  ·  M mute  ·  H help', 14, 786, 13, '#e8dcc8');
  // End Day button.
  ctx.fillStyle = '#7ec850';
  rr(ctx, 1080, 768, 186, 26, 8);
  ctx.fill();
  const w = WEATHERS[state.weather];
  text(ctx, '🌙  End Day  [Space]', 1173, 787, 15, '#1c2b12', 'center', true);
  state.endDayRect = { x: 1080, y: 768, w: 186, h: 26 };
  if (state.message) {
    text(ctx, state.message, 640, 786, 14, '#ffd23f', 'center', true);
  }
}

// ---- overlays: title, night summary, help ---------------------------------
export function drawTitle(ctx, state, t) {
  // Soft backdrop over the field.
  ctx.fillStyle = 'rgba(20, 30, 16, 0.55)';
  ctx.fillRect(0, 58, W, 702);
  ctx.fillStyle = 'rgba(43, 29, 18, 0.95)';
  rr(ctx, 340, 150, 600, 470, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  rr(ctx, 340, 150, 600, 470, 20);
  ctx.stroke();

  text(ctx, '🌻', 640, 240, 64, '#ffd23f', 'center');
  text(ctx, 'Sunpetal Acres', 640, 300, 46, '#ffd23f', 'center', true);
  text(ctx, 'Grow a garden through four seasons.', 640, 332, 18, '#e8dcc8', 'center');
  text(ctx, 'Plant seeds, water the soil, chase off pests,', 640, 360, 16, '#e8dcc8', 'center');
  text(ctx, 'fill market orders and beat the season goal!', 640, 384, 16, '#e8dcc8', 'center');

  const items = [
    '🌱  5 crops — Lettuce to Moonmelon, each on its own clock',
    '💧  Water matters — dry soil stalls growth, rain helps',
    '🐛  Aphids, weeds, heatwaves — and fences & scarecrows',
    '📋  Daily market orders pay bonus coins',
    '🏆  Season goal: earn 150 coins by the end of Spring',
  ];
  items.forEach((s, i) => text(ctx, s, 640, 424 + i * 26, 15, '#ffffff', 'center'));

  // Start button (pulsing).
  const pulse = 0.85 + 0.15 * Math.sin(t * 4);
  ctx.fillStyle = '#7ec850';
  ctx.globalAlpha = pulse;
  rr(ctx, 520, 546, 240, 44, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  text(ctx, '▶  Start Gardening', 640, 575, 20, '#1c2b12', 'center', true);
  state.startRect = { x: 520, y: 546, w: 240, h: 44 };
  text(ctx, 'Click Start or press Space  ·  Mouse + keyboard', 640, 614, 12, '#cfd8e6', 'center');
}

export function drawSummary(ctx, state) {
  const s = state.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(10, 14, 10, 0.6)';
  ctx.fillRect(0, 58, W, 702);
  ctx.fillStyle = 'rgba(43, 29, 18, 0.97)';
  rr(ctx, 380, 170, 520, 420, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  rr(ctx, 380, 170, 520, 420, 20);
  ctx.stroke();

  text(ctx, '🌙  Day ' + s.day + ' of ' + s.season + ' begins', 640, 220, 26, '#ffd23f', 'center', true);
  text(ctx, 'Weather: ' + WEATHERS[s.weather].icon + ' ' + WEATHERS[s.weather].name, 640, 252, 16, '#ffffff', 'center');
  const lines = [
    '🌱  ' + s.grown + ' crops grew a stage',
    s.stalled > 0 ? '🥀  ' + s.stalled + ' crops stalled (dry soil!)' : '💧  No crop went thirsty',
    s.wilted > 0 ? '🥀  ' + s.wilted + ' plants wilted away' : null,
    s.pests > 0 ? '🐛  ' + s.pests + ' new pest attacks' : '🐛  No new pests',
    s.weeds > 0 ? '🌿  ' + s.weeds + ' weeds sprouted' : '🌿  No new weeds',
    s.soldCount > 0 ? '💰  Sold ' + s.soldCount + ' produce for 🪙' + s.soldGain : '🧺  Basket empty — nothing sold',
    s.ordersDone > 0 ? '📋  Market orders paid 🪙' + s.orderPaid : '📋  No market orders filled',
  ].filter(Boolean);
  lines.forEach((line, i) => text(ctx, line, 640, 292 + i * 28, 16, '#e8dcc8', 'center'));
  const gy = 292 + lines.length * 28 + 8;
  text(ctx, 'Season goal: 🪙' + s.earned + ' / ' + s.goal, 640, gy + 8, 16, s.earned >= s.goal ? '#7ec850' : '#ffd23f', 'center', true);
  ctx.fillStyle = '#7ec850';
  rr(ctx, 520, 540, 240, 40, 10);
  ctx.fill();
  text(ctx, 'Keep Gardening  ▶', 640, 566, 18, '#1c2b12', 'center', true);
  state.summaryRect = { x: 520, y: 540, w: 240, h: 40 };
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.65)';
  ctx.fillRect(0, 58, W, 702);
  ctx.fillStyle = 'rgba(43, 29, 18, 0.97)';
  rr(ctx, 380, 150, 520, 460, 20);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  rr(ctx, 380, 150, 520, 460, 20);
  ctx.stroke();
  text(ctx, 'How to play', 640, 200, 28, '#ffd23f', 'center', true);
  const lines = [
    ['Pick a seed (1-5), then click an empty plot to plant it.'],
    ['Watering can (Q): click a plot to water it. Wet soil grows;'],
    ['dry soil stalls growth for the day. Rain waters everything.'],
    ['Trowel (W): pull weeds. Shovel (E): shoo aphids off crops.'],
    ['Hand (R) or click a READY crop to harvest it into the basket.'],
    ['Sell with S or the Sell button. Market orders pay at End Day.'],
    ['Buy beds, fences, a scarecrow and a sprinkler in the shop.'],
    ['Space ends the day: crops grow, weather rolls, orders refresh.'],
    ['Moonmelon only grows in Summer. Bonus prices in each crop’s'],
    ['favourite season — check the seed card for the season tag.'],
    [''],
    ['Keys: 1-5 seeds · Q/W/E/R tools · S sell · Space end day'],
    ['M mute · H close this help'],
  ];
  lines.forEach((l, i) => text(ctx, l[0], 640, 238 + i * 26, 15, '#e8dcc8', 'center'));
  state.helpRect = { x: 380, y: 150, w: 520, h: 460 };
}

// ---- particles & floating text --------------------------------------------
export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    text(ctx, f.text, f.x, f.y, 18, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}

// ---- rain & fireflies ------------------------------------------------------
export function drawWeatherFx(ctx, state, t) {
  if (state.weather === 'rain' && !state.night) {
    ctx.strokeStyle = 'rgba(174, 231, 255, 0.7)';
    ctx.lineWidth = 2;
    for (const d of state.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + 14);
      ctx.stroke();
    }
  }
  if (state.weather === 'snow' && !state.night) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const d of state.rainDrops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.night) {
    ctx.fillStyle = '#ffe66d';
    for (const f of state.fireflies) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + f.phase));
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---- main render entry ------------------------------------------------------
export function render(ctx, state, t) {
  drawBackground(ctx, state);
  drawGarden(ctx, state, t);
  drawPlayer(ctx, state, t);
  drawWeatherFx(ctx, state, t);
  drawParticles(ctx, state);
  drawTopBar(ctx, state);
  drawSidebar(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.screen === 'summary') drawSummary(ctx, state);
  if (state.helpOpen) drawHelp(ctx, state);
}
