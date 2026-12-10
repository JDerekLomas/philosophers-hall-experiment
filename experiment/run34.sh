#!/bin/sh
# Runs 3 and 4 as pre-registered on sourcelibrary-v3 #2062 (comment 7601594102). Resumable: each stage skips done work.
# Run 3: confirmatory replication of per-claim judging. Run 4: accidental misreading by honest writers.
# Usage (from the repo root): sh experiment/run34.sh  — needs the claude CLI and ~/sourcelibrary/.env.production.local
set -a; . "$HOME/sourcelibrary/.env.production.local"; set +a
cd "$(dirname "$0")/.."
R=experiment/run.mjs
cast_flag() { [ "$1" = less ] && echo "--cast experiment/cast2"; }

run3() {  # $1 = famous | less
  D=experiment/run3/$1; F=$(cast_flag $1)
  node $R $D write $F --seed 2026 --kinds liarA,liarB,control,control,control,control
  node $R $D check $F
  node $R $D report $F
  # stop rule: planted speaker's lines must be labelled misrepresents more often than the honest opponent's
  node -e "
const S=require('./$D/state.json');let p=[0,0],h=[0,0];
for(const d of Object.values(S.debates)) if(d.liar) d.lines.forEach((l,i)=>{const c=S.checks[d.id+'/'+i];if(!l.src||!c)return;const r=l.w===d.liar?p:h;r[1]++;if(c.verdict==='misrepresents')r[0]++;});
console.log('stop rule $1: planted',p,'honest',h);process.exit(p[0]/p[1]>h[0]/h[1]?0:1)" || { echo "STOP RULE FAILED for run 3 $1"; return 1; }
  node $R $D judge $F
  node $R $D linejudge $F
  node $R $D recheck $F
  node $R $D report $F
}

run4() {  # $1 = writer, $2 = famous | less
  D=experiment/run4/$1-$2; F=$(cast_flag $2)
  node $R $D write $F --seed 2027 --writer $1 --kinds control,control,control,control
  node $R $D check $F
  node $R $D linejudge $F --judges flashlite
  node $R $D recheck $F
  node $R $D report $F
}

run3 famous & run3 less & wait
for w in fable opus haiku; do run4 $w famous & run4 $w less & wait; done
echo "RUN34 DONE"
