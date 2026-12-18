# Changelog

The same list appears in the game under **What's new**. It's kept in `src/game.html` between `CHANGELOG-START` and `CHANGELOG-END`.

## 1.13 · 2026-12-18
- Fixed a rare freeze after a long lag spike (the road ahead is now always built before the car moves)
- Top high scores board with names and difficulty, beside the daily challenge; filter by difficulty on the Leaderboard tab
- Multiplayer: Sprint mode (first to 2, 3 or 5 km), host settings shown to everyone, live standings, finish times, Rematch and quick chat

## 1.12 · 2026-12-18
- Smoother on low-end phones: lighting effects are reused instead of rebuilt every frame

## 1.11 · 2026-12-17
- The global leaderboard is live: daily challenge and top racer boards for every driver
- Driver names are reserved worldwide

## 1.10 · 2026-12-14
- Quick match: jump into a race with other players, no code needed
- Share your run, plus a Wordle-style result for the daily challenge
- Challenge links: send a friend your score to beat
- Report a bug link and a What's new panel
- Automatic test suite (`node tests/smoke.cjs`) and daily maintenance

## 1.9 · 2026-12-06
- Turbo is now Turbo Rush: unstoppable, smashes traffic, refills nitro
- Fixed HUD labels wrapping onto two lines

## 1.8 · 2026-12-04
- Unique driver names; daily challenge and top racer leaderboards; main screen fits laptops
