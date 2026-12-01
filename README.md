# Sunpetal Acres

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/b/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Arifpratama19/best-gardening-game/rank.svg)](https://make.fun/b/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Arifpratama19/best-gardening-game/reward.svg)](https://make.fun/b/best-gardening-game-20261201-2200)

An original gardening game, built for the [make.fun bounty](https://make.fun/b/best-gardening-game-20261201-2200). You tend Sunpetal Acres through four seasons: plant five original crops on different schedules, keep the soil watered, shoo aphids, pull weeds, and fill daily market orders to hit each season's coin goal — then spend the profit on extra beds, fences, a scarecrow, and a sprinkler.

## How to play

- **Mouse** — click a plot to plant / water / harvest with the selected tool
- **1–5** — pick a seed · **Q / W / E** — watering can / trowel / shovel · **R** — harvest hand
- **S** — sell all harvest · **Space** — end the day · **H** — help · **M** — mute

## The garden that pays for planning

- **Five crops, five schedules:** Dew Lettuce (2 days), Ember Carrot (3), Sunberry (4), Star Pumpkin (6), and Summer-only Moonmelon — each with its own season bonus price.
- **Water carries between days:** moist soil grows, dry soil stalls, parched plants wilt. Rain auto-waters; heatwaves dry everything fast.
- **Threats:** aphids chew crops, weeds choke plots — shoo them before they spread.
- **Market orders:** each day the board asks for specific crops and pays a bonus at End Day.
- **Build it up:** buy extra beds (+4 plots each), a fence and scarecrow to cut pest attacks, and a sprinkler that auto-waters.
- **Seasons:** Spring, Summer, Autumn, Winter — 7 days each, with a calendar strip, day dots, and a 3-day weather forecast. Hit the season coin goal to keep growing.

## Run it

Static files only — no build step, no network. Serve `game/` with any static server (or `node serve.ts`) and open `game/index.html` in a desktop browser.

## Entry

Built for the make.fun competition "Make the best gardening game" (`best-gardening-game-20261201-2200`). `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
