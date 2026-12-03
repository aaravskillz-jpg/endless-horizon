# Publishing Endless Horizon

The game is one HTML file with no server and no build tools to install. That makes it easy to put almost anywhere.

## 1. It's already live: share the link

**https://aaravskillz-jpg.github.io/endless-horizon/**

GitHub Pages hosts it for free. Every change pushed to the `main` branch goes live in a minute or two. The link has a preview image (`og-image.jpg`), so it shows a picture when you post it on Discord, WhatsApp, X and so on.

## 2. Install it like an app (phones and computers)

The game is a Progressive Web App (`manifest.webmanifest`, `sw.js` and icons):

- **Android (Chrome):** open the link, then menu ⋮ → **Install app** (or **Add to Home screen**).
- **iPhone (Safari):** open the link, then Share → **Add to Home Screen**.
- **Windows or Mac (Chrome/Edge):** use the install icon at the right of the address bar.

It then opens full screen with its own icon, and it works offline after the first visit. Online multiplayer still needs internet.

## 3. itch.io (the easiest game store, free)

**Auto-updating build (recommended):** upload `endless-horizon-itch.zip`, built from the `itch/` folder. It contains a small launcher that loads the game from GitHub Pages, so every update pushed to this repository appears on itch.io automatically. You only upload it once. (It needs an internet connection to play.)


1. Make an account at itch.io and click **Upload new project**.
2. Set **Kind of project** to **HTML**.
3. Upload `endless-horizon-itch.zip`. It must have `index.html` at the top level, which it does. Tick **This file will be played in the browser**.
4. Under **Embed options**, set the viewport to **1280 × 720**, and turn on **Mobile friendly** and **Fullscreen button**.
5. Add a title, a short description, the cover image (`og-image.jpg` works) and screenshots. Pick the genre **Racing** and add tags such as *racing, arcade, endless, multiplayer*.
6. Set **Visibility** to **Public** and save. You can set it to free or "pay what you want".

To rebuild the zip after changes:

```bash
./build.sh && zip -j endless-horizon-itch.zip index.html icon.svg icon-192.png icon-512.png manifest.webmanifest
```

## 4. Other browser-game sites

- **Newgrounds** and **Game Jolt** accept an HTML5 zip, the same as itch.io.
- **CrazyGames** and **Poki** are bigger portals that share ad money with developers. You apply through their developer pages, and they review the game and usually ask you to add their SDK (ads and analytics) before it goes live.

## 5. Your own domain (optional)

Buy a domain (about $10–15 a year). In the repository, go to **Settings → Pages → Custom domain**, enter it, then add the DNS records GitHub shows you at your domain registrar.

## 6. App stores (bigger step)

Wrap the web game with **Capacitor** (capacitorjs.com) to make Android and iOS apps.

- **Google Play:** a developer account with a one-time fee.
- **Apple App Store:** a yearly developer membership and a Mac with Xcode.

Both stores review apps before publishing.

## Before you promote it widely

- **Name:** search the stores and the web for "Endless Horizon". If another game already uses the name, consider a unique one.
- **Privacy:** the game stores scores and settings only in the player's own browser. Online multiplayer connects players directly, using the free PeerJS matchmaking server to find each other. Mention this on your store page.
- **Age ratings:** stores ask a short questionnaire. The game has no violence beyond car crashes, no chat and no purchases.
