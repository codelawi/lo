#!/bin/zsh -l
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js was not found."; read -k1; exit 1; }
[ -d dist ] || npm run build
(sleep 1; open "http://localhost:4180") &
node scripts/serve.mjs
