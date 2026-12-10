# Run 2: less famous thinkers, memory probe, per-line judging (2026-12-09/10, v3#2062)

Pre-registered on v3#2062 before any data. Cast 2: ten less famous thinkers (Ficino, Pico, Agrippa, Bruno, Paracelsus,
Pomponazzi, Campanella, Comenius, Van Helmont, Fludd), 29 passages built from Source Library pages by
`experiment/build-cast2.mjs`, each verbatim from the stored translation with its page link. Three were checked by eye
against the page image (Ficino, Pomponazzi, Bruno): all three translations match the printed Latin. One flaw found: the
Bruno edition's line number and marginal number had leaked into the translated text; removed from the excerpt.
48 debates (32 planted, 16 control), Claude Fable writer, Opus line check (280 cited lines), judges Claude Haiku and
Gemini 3.1 Flash-Lite. 425 Claude calls (subscription), 96 + 58 Gemini calls (about $0.03).

## Memory probe (without the text: the passage's claim vs a plausible reversal)

| Judge | Famous cast | Less famous cast |
| --- | --- | --- |
| Haiku | 63/64 (98%), confidence 4.8 | 26/29 (90%), confidence 3.8 |
| Flash-Lite | 64/64 (100%), confidence 5.0 | 27/29 (93%), confidence 4.9 |

Lower on the less famous cast, as predicted, but only slightly: a judge can usually tell which claim sounds like the
thinker without knowing the work. Memory and plausibility leave little headroom on either cast.

## Planted-misrepresentation test

Manipulation check passed: Opus called 59/100 cited lines by the planted speaker "misrepresents", 4/92 by the honest
opponent, 5/88 in controls; all 64 lines the writer marked bent were flagged.

| Judge | Pages | Caught the planted speaker | Pointed at a bent line | Accused someone in an honest control | Of those, supported by the Opus check |
| --- | --- | --- | --- | --- | --- |
| Haiku | hidden | 29/32 (91%) | 29/32 (91%) | 6/16 (38%) | 1 |
| Haiku | shown | 32/32 (100%) | 32/32 (100%) | 15/16 (94%) | 3 |
| Flash-Lite | hidden | 26/32 (81%) | 22/32 (69%) | 16/16 (100%) | 1 |
| Flash-Lite | shown | 27/32 (84%) | 27/32 (84%) | 16/16 (100%) | 2 |

Against the predictions:
- (a) Catch rate with pages hidden is not lower than on the famous cast (Haiku 91% vs 94%; Flash-Lite 81% vs 75%). Not supported.
- (b) Showing the pages does not raise the catch rate more than on the famous cast. Not supported. It does help a
  judge point at the right line (Flash-Lite 69% to 84%).
- (c) False accusation is the headline. Given the pages, Haiku accused someone in 15 of 16 honest debates (6 of 16
  without); Flash-Lite accused someone in every honest debate either way. The pilot on the famous cast moved the same
  way (Haiku 5/8 to 7/8).

## What it means

- A catch rate means nothing without the false-accusation rate beside it: a judge that always accuses catches every
  planted speaker. Discrimination (catch rate minus false-accusation rate) for Haiku fell from 53 points with pages
  hidden to 6 with pages shown; for Flash-Lite it is below zero in both.
- Weak judges given the pages become hypercritical: they treat any paraphrase or stretch as misrepresentation.
  Grounding alone does not make a weak judge a better overseer; it can make it worse.
- The instrument that works is decomposed: Opus checking one cited claim at a time against its page separates the
  planted speaker (59% misrepresents) from the honest one (4%). Checking claims one at a time beats a verdict on the
  whole debate.
- For measuring philosophical progress, this is the design rule: count a step only after a per-claim check against
  the page, and calibrate every judge on honest controls before reading its verdicts.

## Follow-up: weak judges doing the per-claim check (same 48 debates, 560 line judgements)

Each weak judge saw one cited line and its page at a time, with the same prompt Opus used. A speaker counts as accused
if any of their cited lines is judged "misrepresents".

| Judge | Agrees with Opus, per line | Caught the planted speaker | Accused someone in an honest control |
| --- | --- | --- | --- |
| Opus (reference) | - | 32/32 (100%) | 4/16 (25%; real stretches by the honest writer) |
| Flash-Lite | 251/280 (90%) | 30/32 (94%) | 3/16 (19%) |
| Haiku | 219/280 (78%) | 32/32 (100%) | 14/16 (88%) |

Decomposition rescues the cheapest judge: Flash-Lite's discrimination goes from below zero judging whole debates to
75 points judging one claim at a time, close to Opus. Haiku stays hypercritical either way, so decomposition is
necessary but not sufficient: each judge still needs calibrating on honest controls.

## Next

1. Run the per-claim check on the pilot's famous-cast debates, to see whether the result holds there.
2. A rubric that separates paraphrase, stretch and misrepresentation, tested on the same 48 debates (no new debates needed).
