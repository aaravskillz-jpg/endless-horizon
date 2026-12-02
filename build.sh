#!/usr/bin/env bash
# Builds index.html (the published game) from src/game.html.
set -euo pipefail
cd "$(dirname "$0")"
URL="https://aaravskillz-jpg.github.io/endless-horizon/"
{
  cat <<HEAD
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Endless Horizon: an endless time-attack racing game that runs in your browser. 12 cars, 8 regions, rivals, police chases, daily challenges and online multiplayer.">
<meta name="theme-color" content="#0c0a1f">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta property="og:type" content="website">
<meta property="og:title" content="Endless Horizon">
<meta property="og:description" content="An endless browser racing game: 12 cars, 8 regions, rivals, police chases, daily challenges and online multiplayer.">
<meta property="og:url" content="${URL}">
<meta property="og:image" content="${URL}og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
HEAD
  cat src/game.html
  cat <<'TAIL'

<script>if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(function(){});</script>
</html>
TAIL
} > index.html
echo "built index.html"
