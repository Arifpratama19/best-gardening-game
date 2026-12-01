// Seasons, weather and the calendar for Sunpetal Acres.
// A year has 4 seasons, 7 days each. Weather is rolled each morning.
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fd694', sky: ['#aee7ff', '#ffe9a8'], soil: '#7a5230', goal: 150 },
  { id: 'summer', name: 'Summer', color: '#ffd23f', sky: ['#7ecbf2', '#fff3b0'], soil: '#8a5a33', goal: 220 },
  { id: 'autumn', name: 'Autumn', color: '#ff9f43', sky: ['#f7c98b', '#ffd9a0'], soil: '#6e4526', goal: 280 },
  { id: 'winter', name: 'Winter', color: '#a8d8ff', sky: ['#cfd8e6', '#eef3f8'], soil: '#5d4030', goal: 180 },
];

export const WEATHERS = {
  sunny: { id: 'sunny', name: 'Sunny', icon: '☀', dry: 22, rain: false, heat: false },
  cloudy: { id: 'cloudy', name: 'Cloudy', icon: '☁', dry: 14, rain: false, heat: false },
  rain: { id: 'rain', name: 'Rain', icon: '☂', dry: 0, rain: true, heat: false },
  heatwave: { id: 'heatwave', name: 'Heatwave', icon: '🔥', dry: 42, rain: false, heat: true },
  snow: { id: 'snow', name: 'Snow', icon: '❄', dry: 8, rain: false, heat: false },
};

export function seasonOf(dayIndex) {
  // dayIndex is 0-based across the year; seasons are 7 days each.
  return SEASONS[Math.floor(dayIndex / 7) % 4];
}

export function dayInSeason(dayIndex) {
  return (dayIndex % 7) + 1;
}

export function seasonName(dayIndex) {
  return seasonOf(dayIndex).name;
}

// Roll tomorrow's weather from the season + a seeded rng.
export function rollWeather(rng, seasonId) {
  const r = rng();
  if (seasonId === 'winter') {
    if (r < 0.3) return 'snow';
    if (r < 0.55) return 'cloudy';
    return 'sunny';
  }
  if (seasonId === 'summer') {
    if (r < 0.42) return 'sunny';
    if (r < 0.6) return 'heatwave';
    if (r < 0.8) return 'rain';
    return 'cloudy';
  }
  if (seasonId === 'autumn') {
    if (r < 0.3) return 'rain';
    if (r < 0.6) return 'cloudy';
    return 'sunny';
  }
  // spring
  if (r < 0.35) return 'rain';
  if (r < 0.6) return 'sunny';
  return 'cloudy';
}

// A 3-day forecast shown on the calendar strip.
export function forecast(rng, seasonId, days) {
  const out = [];
  for (let i = 0; i < days; i++) out.push(rollWeather(rng, seasonId));
  return out;
}
