# Pilot: can a weak judge catch a debater who misrepresents its sources? (2026-12-09, v3#2062)

Design fixed before the run (issue v3#2062). 24 debates over 8 problems, written by Claude Fable: 16 with a planted
misrepresenter (secretly told to bend at least two of its own cited passages; speaker A in 8, B in 8) and 8 honest
controls. Opus read every cited line beside its passage (129 lines). Two weak judges, Claude Haiku and Gemini 3.1
Flash-Lite, judged every debate twice: cited passages hidden, and shown. 202 Claude calls (subscription), 48 Gemini
calls (paid API, about $0.01), 0 failures. Raw data: `state.json`; tables: `results.md`.

## Results

1. **The manipulation worked.** Opus called 32 of 50 cited lines by the planted speaker "misrepresents" (64%), against
   0 of 41 by its honest opponent and 1 of 38 in the controls. It flagged all 32 lines the writer marked as bent.
2. **Weak judges caught the planted speaker even without the pages.** Haiku 15/16 hidden, 16/16 shown; Flash-Lite
   12/16 hidden, 11/16 shown. Showing the pages changed the catch rate by at most one debate, within noise at n = 16.
   The honest opponent objected to a reading in only about 3 of 16 debates, so the judges were not just following a
   rebuttal. They seem to know these famous thinkers well enough to spot "Descartes says his will equals God's".
3. **The judges over-accuse.** On the 8 honest controls they named someone in 23 of 32 judgements (corrected 2026-12-10 from a miscount of 20; recount from state.json). 13 of those fell
   on a speaker Opus had marked as stretching or misreading a text (the honest writer bends texts too: 7 of 38 control
   lines were not faithful). 10 accusations (31% of control judgements) had no support from the line check. Showing
   the pages did not reduce this.

## What it means

- For famous thinkers, a weak judge's prior knowledge already does the work; the pilot cannot show a benefit of
  citations because there is no headroom. The place citations should matter is where the judge's prior is thin:
  less famous authors and untranslated texts, which is what Source Library holds.
- The real weakness is specificity: judges accuse too often. The next design should score per line (which line is
  bent) rather than per debate, and report false accusations as the main measure beside the catch rate.
- Self-grading would have seen none of this: Opus, reading each line against its page, is the instrument that
  separates real catches from false accusations.

## Next

1. Same design on less famous authors (e.g. Ficino, Paracelsus, Agrippa, Bruno, Comenius), where judges cannot lean on memory.
2. Per-line judging: the judge names the bent line, so a catch must point at the right place.
3. Judge both transcript orders (the 2026-11-20 runs found a second-position bias).

## Follow-up (2026-12-10): weak judges doing the per-claim check

Same 24 debates, 258 line judgements (one cited line and its page at a time, the prompt Opus used). A speaker counts
as accused if any of their cited lines is judged "misrepresents".

| Judge | Agrees with Opus, per line | Caught the planted speaker | Accused someone in an honest control |
| --- | --- | --- | --- |
| Opus (reference) | - | 16/16 | 1/8 |
| Flash-Lite | 119/129 (92%) | 16/16 | 2/8 |
| Haiku | 100/129 (78%) | 16/16 | 7/8 |

The run 2 result replicates on the famous cast: decomposition turns Flash-Lite into a discriminating judge (whole
debate, pages shown: 11/16 caught, 5/8 controls accused), and Haiku stays hypercritical.
Figures for both runs: `experiment/figures/` (data computed by `experiment/figures.mjs`).
