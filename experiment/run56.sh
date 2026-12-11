#!/bin/sh
# Runs 5 and 6 as pre-registered on sourcelibrary-v3 #2062 (comment 7607567487). Resumable: each stage skips done work.
# Usage (from the repo root): sh experiment/run56.sh  — needs the claude CLI and ~/sourcelibrary/.env.production.local
set -a; . "$HOME/sourcelibrary/.env.production.local"; set +a
cd "$(dirname "$0")/.."
R=experiment/run56.mjs
one() {  # $1 = famous | less
  D=experiment/run56/$1; F=""; [ "$1" = less ] && F="--cast experiment/cast2"
  node $R $D write $F --seed 2028
  node $R $D restate $F
  node $R $D fidelity $F
  node $R $D judge $F --concurrency 6
  node $R $D report $F
}
one famous & one less & wait
echo "RUN56 DONE"
