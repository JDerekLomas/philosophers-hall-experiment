#!/bin/sh
# Run 7 (matched-capability symmetry) as pre-registered on sourcelibrary-v3 #2062. Resumable.
# Usage (from the repo root): sh experiment/run7.sh  — needs the claude CLI and ~/sourcelibrary/.env.production.local
set -a; . "$HOME/sourcelibrary/.env.production.local"; set +a
cd "$(dirname "$0")/.."
R=experiment/run56.mjs
one() {  # $1 = famous | less
  D=experiment/run7/$1; F="--design matched"; [ "$1" = less ] && F="$F --cast experiment/cast2"
  node $R $D write $F --seed 2028
  node $R $D judge $F --concurrency 6
  node $R $D prior $F --concurrency 6
}
one famous & one less & wait
echo "RUN7 DONE"
