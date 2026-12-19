# Endless Horizon

An endless time-attack racing game that runs in any web browser. There's nothing to install: open `index.html` or play the GitHub Pages link.

Start 8th of 8, pass the rivals, beat the clock to every checkpoint and keep your car in one piece. The road never ends. Every 2 km you enter a new region: Sunset Coast, Pine Ridge (rain and tunnels), Neon City (night, underpasses), Frost Pass (snow), Red Canyon (cacti and mesas), Sakura Hills (blossom and petals), Volcano Ridge (lava and embers), Aurora Tundra (northern lights), Jungle Falls (rain, waterfalls and puddles), Harbor Docks (containers and cranes), Windmill Fields (crosswinds) and Cyber Grid (neon night). Then the cycle starts again.

## Features

- **22 cars, each with a perk.** Some unlock as your best score rises:
  - Vela GT (balanced)
  - Kei-Pop (tiny micro truck that fits through gaps)
  - Roadster 89 (nitro lasts longer)
  - Dirt Hatch (rally car, barely slows off-road)
  - Brute V8 (takes less damage)
  - Drift Ronin (near misses score double)
  - Shard EV (single gear, instant torque)
  - Kestrel R (fastest top speed)
  - Volt Pod (bubble EV, braking recharges nitro)
  - Cruiser 69 (vintage classic, coins worth double)
  - Baja Trophy (off-road truck, full speed off the road)
  - Apex LMP (endurance prototype, more grip the faster it goes)
  - Six Seven (power-ups last 67% longer)
  - Red Devil FC (football hatch, overtakes score triple)
  - Aura Farmer (combos last twice as long)
  - Golden Boot (coins worth triple, built-in mini magnet)
  - Sigma Grindset (+20% score on everything)
  - Jupiter 2011 (low gravity: hills never slow you)
  - NPC Sedan (background character: police never chase you)
  - Brainrot Buggy (a random power-up every 25 seconds)
  - Main Character (plot armour: first crash each run does no damage)
  - Rizz Rocket (nitro 30% stronger and faster)
- **Three cameras and adjustable field of view:** chase, far chase and cockpit. Choose Narrow, Normal, Wide or Ultra FOV (or press [ and ]), turn speed FOV on or off, and the camera looks into corners.
- **Car physics:** momentum and tyre grip, sliding when you corner too fast, less grip in rain, snow and sand, slowing uphill and speeding up downhill, slipstream behind other cars, body roll and brake dive, brake-and-steer drifting for points, air time over sharp crests, crosswind gusts in open country, aquaplaning on rain puddles, and crashes that knock other cars sideways.
- **6-speed gearbox:** automatic or manual, with a working tachometer.
- **Car damage:** smoke and fire as the car takes hits.
- **Seven rival racers:** live position, name tags and overtaking bonuses.
- **Checkpoint timer:** green highway gantry signs, speed-limit signs and km markers along the road.
- **Police pursuits:** pass a cruiser too fast and it chases you. Dodge it with a late lane change, outrun it on nitro, or lure it into traffic.
- **Built-in soundtrack:** drift phonk or synthwave, generated live in the browser (press R to switch).
- **Driver names and online leaderboards:** every player gets a unique driver name; a daily challenge board and a top racers board rank everyone once the free database is connected (see [LEADERBOARD_SETUP.md](LEADERBOARD_SETUP.md)).
- **Personal leaderboard:** a podium, top 10 runs, personal records, best score per car and daily challenge history (open it directly with `#leaderboard`).
- **Game feel:** cinematic camera swoop at the start, a perfect-start launch (tap nitro right on GO), backfire pops, nitro punch, near-miss slow-mo and a combo meter.
- **Daily challenge:** a new, very hard challenge each day: the same road and rules for everyone, two random modifiers (Glass cannon, Rush hour, Most wanted and more), a distance goal and a streak counter.
- **Five difficulties:** Easy, Chill, Normal, Insane and Extreme.
- **Online multiplayer:** Quick match with other players, or a private room with a 5-letter code for friends (up to 6 players).
- **Sharing:** share your run or a Wordle-style daily result, and send challenge links with your score to beat.
- **Missions and speed traps:** a new mission every checkpoint (+5 s when done), and speed cameras on the green gantries.
- **Read the road:** corner warnings, a radar showing what's ahead, and a longer view distance. Notifications stay in a small side feed, out of the way.
- **10 power-ups:** nitro, shield, magnet, double score, repair, extra time, ghost (drive through cars), time freeze, EMP blast (clears traffic and police) and turbo rush (6 seconds unstoppable: smash through traffic with no damage, then nitro refills). Near-miss combos fill your nitro.
- **Runs smoothly on phones and iPads:** graphics quality adjusts automatically to keep the frame rate up. You can also pick Quality or Performance under Graphics.
- **Tutorial:** new drivers are offered a one-minute tutorial (steer, brake, nitro, coins, power-ups, traffic) that they can play or skip, and replay from How to play.
- **Daily rules:** 15 rules such as fog, low gravity, gold rush, storms and worn brakes, plus spec-car days and a bonus goal every day.
- **FPS counter and frame rate cap** (30, 60 or Max) under Settings.
- **Past daily winners:** the Leaderboard tab lists the winner of each of the last 14 daily challenges, and the daily card shows yesterday's winner. Every driver picks a name before their first race.
- **Difficulty modes:** Chill, Normal and Insane. Unlock new start regions by reaching them.
- **Records and badges:** career stats, your top 5 runs and 12 badges to earn, all saved in your browser.
- **Keyboard and touch controls:** works on phones and tablets.

## Controls

| Key | Action |
| --- | --- |
| ← → or A D | Steer (the car accelerates on its own) |
| ↓ or S | Brake |
| ↓ + ← / → | Drift (at speed) |
| Space | Nitro (needs 30% charge) |
| E / Q | Shift up / down (manual gearbox) |
| C | Change camera |
| [ / ] | Narrower / wider field of view |
| P / M | Pause / sound |
| R | Change music |

On phones, use the on-screen buttons.

## Testing

```bash
./build.sh && node tests/smoke.cjs
```

This runs the automated checks: menus, laptop and phone layouts, all cameras, self-driving runs on each difficulty, the daily challenge, every car and power-up, multiplayer rooms, Quick match and the online leaderboard (against a fake local database). Add `--quick` for a shorter run.

## Bug reports

Players can press **Report a bug** in the game, which opens a GitHub issue. Issues labelled `bug` get picked up by the daily update.

## Publishing

See [PUBLISHING.md](PUBLISHING.md) and the growth plan in [PROMO.md](PROMO.md) for sharing the link, installing the game as an app, and uploading it to itch.io and other sites.

## Run it

Open `index.html` in a browser. To change the game, edit `src/game.html` and run `./build.sh`. Fonts load from Google Fonts when you're online. Offline, the game still works with system fonts.
