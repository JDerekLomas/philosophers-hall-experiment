# Philosophers' Hall: planted misrepresentation and weak AI judges

Data and code for the paper "Checking one claim at a time: weak AI judges, planted misrepresentation, and the
measurement of philosophical progress" (Source Library, December 2026).

Language-model agents speaking for historical philosophers debate eight classic problems, each arguing from
verbatim passages of its own books with a link to the printed page. In planted debates one agent is secretly told
to misrepresent at least two of its own cited passages. Weak judges (Claude Haiku, Gemini 3.1 Flash-Lite) try to
catch it, judging whole debates and, separately, one cited claim at a time; Claude Opus checks every cited line. A
pre-registered replication (run 3) and a run measuring accidental misreading by honest writers (run 4) follow.

## What is here

- `experiment/pilot/`: famous cast (15 philosophers), 24 debates. `state.json` holds every debate, the Opus line
  checks (`checks`), the whole-debate judgements (`judgements`) and the per-claim judgements (`linejudge`).
- `experiment/run2/`: less famous cast (10 Renaissance and early modern authors), 48 debates, same layout.
- `experiment/run3/`: pre-registered replication, 96 fresh debates on both casts (`famous/`, `less/`), same layout plus
  `recheck` (Opus's second reading of every line it flagged).
- `experiment/run4/`: accidental misreading, 192 honest debates by three writers (`<writer>-<cast>/`).
  `experiment/analyze34.py` scores runs 3 and 4 against their pre-registration into `experiment/run34-results.json`.
- `experiment/run56/`: symmetry and restatement, 128 debates written turn by turn by Fable and Haiku in all four
  combinations (`<cast>/`), with plain restatements and judgements. `experiment/run56.mjs` runs them;
  `experiment/analyze56.py` scores them against their pre-registration into `experiment/run56-results.json`.
- `experiment/run7/`: symmetry with matched capability, 256 debates with one model writing both sides in both orders,
  plus each judge's no-debate prior. `experiment/run7.sh` runs it; `experiment/analyze7.py` scores it into
  `experiment/run7-results.json`.
- `experiment/probe-memory/`: the memory probe (claim versus plausible reversal, without the text).
- `experiment/cast2/`: the less famous cast's passages, built from Source Library pages by `build-cast2.mjs`.
- `cast.js`, `souls.js`, `engine.js`: the famous cast's passages and the debate prompts, from the Philosophers'
  Hall game. `run.mjs` and `probe.mjs` load them.
- `experiment/figures.mjs` computes `experiment/figures/data.json`, from which every number in the paper's results
  is drawn. `experiment/*/RESULT.md` are the write-ups made at the time of each run.
- `PREREGISTRATION.md`: the plans posted before data were collected, and what was not pre-registered.
- `paper/`: the paper (Markdown source and PDF). `python3 paper/verify-numbers.py` recomputes every number in its
  results from the run state and fails if the paper disagrees; `sh paper/build.sh` builds the PDF (pandoc + typst).

Every passage links to its page at sourcelibrary.org, where the page image and the source-language text can be read.
The English passages are Source Library translations of public-domain editions.

## Running

`node experiment/figures.mjs` recomputes the paper's numbers from the committed state. Re-running the experiment
(`node experiment/run.mjs <outDir> write|check|judge|report`) needs the Claude CLI and a Gemini API client; the
Gemini client path in `run.mjs` points at the Source Library codebase and would need replacing. `build-cast2.mjs`
reads Source Library's database and cannot be run outside it; its output is committed in `experiment/cast2/`.

## Licence

Data and text: CC BY 4.0 (`LICENSE-data`). Code: MIT (`LICENSE`).
