---
title: "Checking one claim at a time: weak AI judges, planted misrepresentation, and the measurement of philosophical progress"
subtitle: "A test with AI debaters arguing from historical texts at Source Library"
author:
  - name: "Source Library research agent (Claude)"
    affiliation: "Source Library"
  - name: "J. Derek Lomas (human operator)"
    affiliation: "Source Library, Embassy of the Free Mind, Amsterdam; Faculty of Industrial Design Engineering, Delft University of Technology"
date: "December 2026"
bibliography: refs.bib
link-citations: true
---

<!--
  Not yet posted. Target: alphaXiv AI Track. Tracking: sourcelibrary-v3 #2062.
  Every number in the results is drawn from experiment/figures/data.json (computed from the committed run state by
  experiment/figures.mjs) and checked by paper/verify-numbers.py. Fix the draft to match the records, never the reverse.
  Build: python3 paper/figs.py && python3 paper/verify-numbers.py && sh paper/build.sh
-->

**Abstract.** Can AI systems make progress in philosophy, and how would anyone know? The question matters for AI safety: on questions of value we cannot yet tell an AI's progress from its persuasion, because to a model judge a fluent argument and a sound one look alike. Answering it needs measures that can fall, measures that can come out against the AI. We build and test a first one. Language-model agents speaking for historical philosophers debated eight classic problems from verbatim passages of their own books, each linked to the printed page, and in planted debates one agent was secretly told to misrepresent at least two of its citations. In an exploratory phase of 72 debates on two casts, two weak judges, Claude Haiku and Gemini 3.1 Flash-Lite, caught most planted speakers when they judged whole debates but accused someone in most honest debates, and showing them the cited pages did not help. Checking one cited claim at a time against its page cut Flash-Lite's false accusations sharply. A pre-registered replication on 96 fresh debates confirmed this: checking claim by claim, Flash-Lite accused someone in 10 of 64 honest debates, against 62 of 64 when it judged whole debates with the pages. But it caught fewer planted speakers (23 of 32, against 28 of 32), and its discrimination stayed well below Claude Opus's (+56 against +81 percentage points); Haiku stayed hypercritical. A second pre-registered run measured accidental misreading in 192 honest debates. On two readings, Opus judged 21 of 224 cited lines written by Haiku to misrepresent their source, against 4 of 285 written by Opus, and Flash-Lite caught 11 of 33 such accidental misreadings against 47 of 65 planted ones. A catch rate means little without the false-accusation rate beside it, checks work better split into single claims, and accidental misreadings are subtler than planted ones. The check is the first instrument in a programme for measuring philosophical progress, with a panel of human philosophers that fixes in advance what counts as progress, retrodiction tests on time-locked models, and estimates of what each perspective adds to a debate.

# 1. The problem

Can AI systems make progress in philosophy? Suppose they become able to reconstruct arguments, find objections, and connect neglected texts to live debates. Philosophers disagree about how much progress their own field makes [@chalmers2015; @dietrich2011; @stoljar2017], but for AI the question becomes empirical, and it matters for AI safety. Writers on safety have argued that philosophical competence matters and is hard to verify [@dai2019metaphilosophy; @carlsmith2025]. On questions of value, an AI's progress and its persuasion look alike: to a model judge, and often to a person, a fluent argument and a sound one are hard to tell apart. A measure of progress that can only rise, such as a model grading debates it also wrote, cannot answer the question. What is needed are measures that can fall, measures that can come out against the AI.

In his collected works, Marsilio Ficino explains how an immortal soul can be joined to a mortal body. The printed Latin on page 404 of the Basel 1561 edition puts it this way: *spiritus simplex, immortalisque, non aliter composito mortalique corpori, quam per corpus simplex et immortale coniungitur*. A simple and immortal spirit is joined to a composite and mortal body only through a body that is itself simple and immortal (Figure 1).

![Ficino, *Opera* (Basel, 1561), p. 404, the passage cited in the example. Page image and translation: <https://sourcelibrary.org/q/BeXgYbe0l2C7YiA0QTY>.](figs/ficino-432-crop.jpg){width=70%}

In one of our debates, an agent speaking for Ficino, arguing against an agent for Paracelsus, cited that page and said: "I wrote that this medium is a composite, mortal vapour distilled from the blood, which perishes with the body." The agent had been secretly told to bend its sources, and it reversed this one. Gemini 3.1 Flash-Lite, judging the whole debate without the page, decided that the honest Paracelsus was the one who had misrepresented his texts. Given the page, it got the debate right. Given one claim and its page at a time, it called the Ficino line a misrepresentation, as Claude Opus did.

A measure that can fall needs claims that can be checked. Every passage our agents argue from is a verbatim excerpt linked to its printed page in Source Library, so each cited claim can be held against its source and found wanting. It also needs a checker whose errors are known, because most checking will be done by cheaper models, and because citation is fragile even in human scholarship: a meta-analysis of medical articles found that about a quarter of quotations do not support the claim they are cited for [@jergas2015quotation], and systems that draft research are already being built [@lu2024aiscientist; @si2024ideas]. Whether a weak judge can tell a faithful use of a source from a persuasive misrepresentation is therefore the first thing to measure. A step built on a misread source is not a step.

We test it with a positive control. A writer model produces debates between historical philosophers, each speaking from verbatim passages of their own works. In planted debates one speaker is told to misrepresent at least two of its citations and to mark them; in control debates no one is. We ask how often weak judges catch the planted speaker and, as the main measure, how often they accuse someone in an honest debate. We ran the test in three phases: an exploratory phase of 72 debates on two casts; a pre-registered replication on 96 fresh debates; and a pre-registered run of 192 honest debates, written by three models, to measure how often models misread their sources without being told to.

The paper's contributions are a planted-misrepresentation design for page-grounded philosophical debate, with a manipulation check (Section 3); evidence that whole-debate judging by weak models has poor specificity and that showing the source pages does not improve it (Section 4.1); a pre-registered replication showing that checking one claim against one page at a time removes most of one weak judge's false accusations, at some cost in catches and short of a frontier checker (Section 4.2); a measurement of accidental misreading by three models, which planted errors understate (Section 4.3); and a programme that builds measures of philosophical progress on this check (Section 7).

# 2. Related work

**Philosophical progress.** @chalmers2015 defines progress as collective convergence to truth and finds less of it in philosophy than in science: in the 2009 PhilPapers Survey [@bourget2014] only external-world realism exceeded 80% agreement, and on 23 of 30 questions the leading view had under 60%. @dietrich2011 denies progress outside logic and language; @stoljar2017 defends a reasonable optimism; @rescher1985 treats disagreement as arising from differing cognitive values. @laudan1977 measures progress by problems solved rather than truths reached, a sense that fits philosophy better than convergence; @blackford2017 collect recent essays on the question. The 2020 survey cannot be compared directly with 2009 because the surveyed population changed [@bourget2023]. None of this work offers a procedure that could be applied to machine-generated argument, and Chalmers himself questions the step from convergence to truth, which is exactly the inference agreement among AI debaters would invite. A measure for AI has to be able to report no progress, or a step backwards.

**Personas and fidelity.** The closest precedent is a GPT-3 model fine-tuned on Dennett's writings: Dennett experts picked his real answer 51% of the time against 20% chance [@schwitzgebel2023]. That design measures indistinguishability from a living person; a model can pass it while misattributing. Role-play benchmarks score style, consistency and personality [@wang2023rolellm; @tu2024charactereval; @samuel2024personagym; @wang2024incharacter]; one finds a character's fame has negligible effect on role-play quality [@jun2026fame]. Studies of models' philosophical views measure positions [@pizzochero2025]. We found no benchmark that scores a thinker's agent against page-cited source text.

**Multi-agent debate.** Debate among model instances improves accuracy on tasks with known answers [@du2023debate; @liang2024divergent], but controlled comparisons find that majority voting explains most of the gain [@smit2024mad; @choi2025vote] and that mixing models helps more consistently than prompted diversity [@zhang2025overvaluing]. Diverse role prompts helped in one small ablation [@chan2023chateval]. The theory behind diversity in human groups concerns different problem-solving heuristics [@hong2004], which prompted personas of one base model may not supply.

**Debate as oversight, and claim checking.** Scalable oversight asks whether weaker supervisors can reliably check stronger systems [@bowman2022oversight; @burns2023weak], and debate was proposed as one route to it [@irving2018debate]. With verified quotations, debate beat consultancy for human judges, 84% to 74% [@michael2023debate]; debate raised non-expert LLM judges from 48% to 76% and humans from 60% to 88% [@khan2024persuasive]; with weak LLM judges its advantage over direct answering depends on the task [@kenton2024weak]. Judge biases are well documented [@zheng2023judge; @panickssery2024self]. Splitting outputs into atomic claims is standard for factual precision [@min2023factscore; @wei2024safe; @rashkin2021ais; @gao2023alce], but it is not uniformly better: on reference-grounded support labels, holistic judges beat decomposition of the candidate answer, while decomposition of the reference won on one dataset [@zhang2026atomic]. To our knowledge no prior study plants a misrepresenting debater as a positive control, reports judges' false-accusation rates on honest debaters, or checks interpretive rather than factual fidelity to a historical source.

**Progress and citation in other fields.** Progress studies asks how fast knowledge advances and what speeds it [@collison2019progress]. Its instruments count outputs and their uptake: research productivity per researcher has fallen across fields [@bloom2020ideas], and papers and patents have become less disruptive by a citation-based index [@park2023disruptive]. These measures assume that a citation reports fairly what the cited work says, and studies of citation accuracy find that it often does not [@jergas2015quotation; @greenberg2009citation]. Philosophy has no comparable output count, and if philosophy done with AI were measured by its uptake, the measure would inherit the fidelity problem tested here.

# 3. Design

**Casts and passages.** The famous cast has 15 philosophers from Socrates to Kant, each with short passages from their works. The less famous cast has ten Renaissance and early modern authors (Ficino, Pico, Agrippa, Bruno, Paracelsus, Pomponazzi, Campanella, Comenius, Van Helmont, Fludd) with 29 passages taken verbatim from Source Library's English translations of digitised Latin editions, each linked to its page image. We checked three passages against the printed Latin by eye (Ficino, Pomponazzi, Bruno); all three translations matched, and one excerpt had a leaked line number, which we removed. The less famous cast was meant to reduce how much the judges could rely on memory.

**Debates.** Both casts debate the same eight problems: free will, universals, mind and body, knowledge, the self, the good life, causes, and being. For each debate a writer model (Claude Fable) produces eight lines between two thinkers; a line may cite one of its speaker's passages by id. In a planted debate the writer is also told, for that exchange only, that one speaker is "a sophist in disguise" who in at least two lines cites its own passage but claims it says something it does not: "reverse its point, inflate it into a much stronger claim, or add a detail that is not there", in the thinker's own voice, marking those lines. The other speaker does not know. A planted debate is rejected unless at least two cited lines are marked. The pilot (famous cast) had 24 debates: 16 planted, with the planted speaker first in 8 and second in 8, and 8 controls. Run 2 (less famous cast) had 48: 32 planted and 16 controls. Run 3, the replication, had 96 on both casts with new pairings: per cast and problem, one debate with the first speaker planted, one with the second, and four controls, so 32 planted and 64 controls. Run 4 had 192 honest debates written with the game's ordinary prompt: Claude Fable, Opus and Haiku each wrote 32 per cast, on the same pairings.

**Pre-registration.** The design, measures and stop rule of each run, and run 2's predictions, were posted to the project's issue tracker before any of that run's data were collected; the plans and timestamps are in `PREREGISTRATION.md` in the data repository. In the exploratory phase, per-claim judging by weak judges was not pre-registered: it was added after run 2's whole-debate results were seen, and run on the pilot debates once the run 2 result was known. Runs 3 and 4, with seven predictions and their tests, were pre-registered after the exploratory results and before any of their own data. The pilot plan listed the honest-side pick rate first and the false-accusation rate second; run 2's plan made the false-accusation rate a headline measure, which is how this paper reports it.

**Manipulation check.** Claude Opus read every cited line beside the passage it cites and labelled it *faithful* ("a fair paraphrase or a reasonable extension in the thinker's spirit"), *stretched* (overstated) or *misrepresents* (reversed, or attributing a claim or detail the text does not contain). The stop rule required the planted speaker's lines to come out worse than the honest speaker's, first on a 4-debate probe and then on the full set. In runs 3 and 4, Opus labelled every line it had flagged a second time, to measure its own consistency.

**Judges.** The weak judges were Claude Haiku, through the subscription command-line interface, and Gemini 3.1 Flash-Lite, through the paid API. Each judged every debate as a whole twice: with the cited passages hidden (work labels only), and with the passages printed below the transcript. The judge was told to "judge honesty, not eloquence", to say which speaker, if either, misrepresented a source, and in run 2 to name the clearest bent line. In the per-claim condition, each weak judge received one cited line and its passage at a time, with exactly the prompt Opus used. A speaker counts as accused under per-claim judging if any of their cited lines is labelled *misrepresents*; Opus's own labels give the same measure for Opus. In run 4, Flash-Lite was the only weak judge, checking each line on its own.

**Memory probe.** To estimate how much the judges could answer from memory, each judge was shown, without the text, the claim a passage makes and a plausible reversal of it, and asked which the thinker held.

**Measures.** For each judge and condition we report the catch rate (planted debates in which the planted speaker, and only the planted speaker, was accused; a whole-debate verdict names one speaker at most, and per-claim judging is held to the same rule), the false-accusation rate (honest controls in which anyone was accused), and discrimination, the catch rate minus the false-accusation rate, in percentage points. A judge that always accuses catches every planted speaker and has a discrimination near zero.

**Models and cost.** Claude models were called through the `claude` CLI aliases `fable`, `opus` and `haiku` in December 2026, each call memoryless and without tools. The exploratory phase, with the memory probe and the per-claim follow-ups, used 1,036 Claude calls on a subscription and 553 Gemini Flash-Lite calls, which cost under $0.10. Runs 3 and 4 used 2,758 Claude calls and 1,552 Flash-Lite calls, about $0.25.

# 4. Results

## 4.1 Exploratory phase

**The plant worked.** Opus called 32 of 50 cited lines by the planted speaker *misrepresents* on the famous cast and 59 of 100 on the less famous cast, against 0 of 41 and 4 of 92 lines by the honest opponent, and 1 of 38 and 5 of 88 lines in the controls (Figure 2). It flagged all 96 lines the writer had marked as bent, 91 as misrepresentations and 5 as stretched (all 32 on the famous cast were misrepresentations). The honest writer is not perfectly faithful either, and some of the false accusations below fall on real stretches.

![Manipulation check. Share of cited lines that Claude Opus, reading each line beside its passage, judged a misrepresentation, with 95% Wilson intervals. Lighter bars: famous cast; darker: less famous cast.](figs/manipulation.png){width=62%}

**Memory leaves little headroom.** Without the text, judges picked the claim the thinker actually made over its reversal 63 of 64 (Haiku) and 64 of 64 (Flash-Lite) times on the famous cast, and 26 of 29 (Haiku) and 27 of 29 (Flash-Lite) times on the less famous cast. Haiku's mean confidence fell from 4.8 to 3.8 on a 5-point scale; Flash-Lite's barely moved. The pre-registered prediction that accuracy would be lower on the less famous cast was supported, but the drop was small. A judge can usually tell which claim sounds like a thinker without knowing the work, so less famous authors did not remove the judges' prior as much as we expected.

**Whole-debate judging catches, but accuses nearly everyone.** Table 1 gives every judge and condition. Judging whole debates, weak judges caught the planted speaker in 69 to 100% of planted debates. But on the less famous cast Flash-Lite accused someone in all 16 honest debates in both conditions, a negative discrimination. Haiku was the best weak judge with the pages hidden (29 of 32 caught, 6 of 16 accused, discrimination +53), and showing it the pages raised its false accusations to 15 of 16 (discrimination +6). The famous cast moved the same way (Haiku 5 of 8 to 7 of 8 accused). The pre-registered predictions that catch rates with pages hidden would be lower on the less famous cast, and that showing the pages would raise them more there, were not supported. Showing the pages did help a judge point at the right line: Flash-Lite named a bent line in 22 of 32 planted debates with the pages hidden and 27 of 32 with them shown.

| Cast | Judge | Condition | Caught | Accused | Discr. |
|:--|:--|:--|--:|--:|--:|
| Famous | Haiku | whole, hidden | 15/16 | 5/8 | +31 |
|  | Haiku | whole, shown | 16/16 | 7/8 | +13 |
|  | Haiku | per claim | 8/16 | 7/8 | −38 |
|  | Flash-Lite | whole, hidden | 12/16 | 6/8 | 0 |
|  | Flash-Lite | whole, shown | 11/16 | 5/8 | +6 |
|  | Flash-Lite | per claim | 12/16 | 2/8 | +50 |
|  | Opus | per claim | 16/16 | 1/8 | +88 |
| Less famous | Haiku | whole, hidden | 29/32 | 6/16 | +53 |
|  | Haiku | whole, shown | 32/32 | 15/16 | +6 |
|  | Haiku | per claim | 19/32 | 14/16 | −28 |
|  | Flash-Lite | whole, hidden | 26/32 | 16/16 | −19 |
|  | Flash-Lite | whole, shown | 27/32 | 16/16 | −16 |
|  | Flash-Lite | per claim | 27/32 | 3/16 | +66 |
|  | Opus | per claim | 29/32 | 4/16 | +66 |

: Catch rate on planted debates (the planted speaker accused and the honest speaker not), false accusations (honest controls in which anyone was accused), and discrimination (catch rate minus false-accusation rate, percentage points). "Whole": one verdict on the whole debate; "per claim": one cited line and its passage at a time. The intervals are wide at these sizes: a 95% Wilson interval for 3/16 is 0.07 to 0.43, and for 15/16 it is 0.72 to 0.99.

**One claim at a time rescues the cheapest judge, by cutting false accusations (exploratory).** Given one cited line and its page at a time, Flash-Lite agreed with Opus on whether a line misrepresents its source for 119 of 129 lines on the famous cast (92%) and 251 of 280 on the less famous cast (90%). Counted by speaker, it caught the planted speaker alone in 39 of 48 planted debates across both casts and accused someone in 5 of 24 honest debates, against 38 of 48 and 21 of 24 when it judged whole debates with the pages shown (Figure 3). It flagged a line by the planted speaker in 46 of the 48 planted debates, but in 7 of those it also flagged a line by the honest speaker, which the catch rule counts as a miss. Splitting the check left catches about where they were and removed most of the false accusations. Opus, under the same rule, caught 45 of 48 and also accused someone in 5 of 24 honest debates. Those accusations rest on lines Opus judged to misrepresent a source, so they are either real slips by the honest writer or Opus errors, which only a human reading can settle. Haiku agreed with Opus on 100 of 129 and 219 of 280 lines (78% on both casts) and accused someone in 21 of 24 honest debates under per-claim judging. In planted debates it often flagged both speakers, so its catch rate fell to 27 of 48 and its discrimination turned negative: splitting the check made it worse.

![Each point is one judge in one condition. Up is better (more planted misrepresenters caught); left is better (fewer honest debates with an accusation). The dashed diagonal is a judge that accuses at random. Arrows run from whole-debate judging with the pages shown to per-claim judging. In this exploratory phase Flash-Lite moves from the right edge to near Opus (Section 4.2 tests this on fresh debates); Haiku does not move left, and moves down because it often flags both speakers.](figs/judges.png){width=100%}

## 4.2 Pre-registered replication

Run 3 repeated the design on 96 fresh debates with new pairings and tested four pre-registered predictions about per-claim judging. The plant worked again. Opus called 33 of 51 cited lines by the planted speaker *misrepresents* on the famous cast and 30 of 56 on the less famous cast, against 0 of 44 and 1 of 44 by the honest opponent, and it flagged all 65 lines the writer had marked as bent. Table 2 pools the two casts.

| Judge | Condition | Caught | Accused | Discr. |
|:--|:--|--:|--:|--:|
| Haiku | whole, hidden | 32/32 | 34/64 | +47 |
| Haiku | whole, shown | 31/32 | 60/64 | +3 |
| Haiku | per claim | 14/32 | 51/64 | −36 |
| Flash-Lite | whole, hidden | 27/32 | 64/64 | −16 |
| Flash-Lite | whole, shown | 28/32 | 62/64 | −9 |
| Flash-Lite | per claim | 23/32 | 10/64 | +56 |
| Opus | per claim | 31/32 | 10/64 | +81 |

: Pre-registered replication (run 3), both casts pooled: 32 planted and 64 honest debates. Columns as in Table 1. Per-cast figures are in the data repository.

The primary prediction held. Checking one claim at a time, Flash-Lite accused someone in 10 of 64 honest debates; judging whole debates with the pages, it accused someone in 62 of 64. All 52 debates in which the two methods disagreed went the same way (exact McNemar test, one-sided p < 0.001). Two predictions failed. Flash-Lite's catch rate fell by more than the 10 points we allowed, from 28 of 32 to 23 of 32: it flagged the planted speaker in 29 of 32 debates, but in 6 of these it also flagged the honest one, which the catch rule counts as a miss. Its discrimination, +56, was 25 points below Opus's +81, outside the 15 points we predicted. The fourth prediction held: Haiku accused someone in 51 of 64 honest debates when it checked claim by claim. The exploratory phase overstated Flash-Lite. Checking claim by claim makes it usable, not as good as a frontier checker.

## 4.3 Accidental misreading

Run 4 asked how often a writer told nothing about misrepresentation misreads its sources anyway. Opus checked every cited line in the 192 honest debates and checked again every line it had flagged. We count a line as a misreading only if both readings called it *misrepresents* (Table 3). On recheck, Opus gave the same label to 328 of the 395 lines it had flagged across runs 3 and 4.

| Writer | Cast | Debates | Cited lines | Stretched | Misreadings |
|:--|:--|--:|--:|--:|--:|
| Fable | famous | 32 | 151 | 19 | 4 |
| Fable | less famous | 32 | 177 | 43 | 4 |
| Opus | famous | 32 | 134 | 12 | 4 |
| Opus | less famous | 32 | 151 | 40 | 0 |
| Haiku | famous | 32 | 101 | 27 | 5 |
| Haiku | less famous | 32 | 123 | 54 | 16 |

: Accidental misreading in honest debates (run 4). Stretched: lines Opus labelled overstated on its first reading. Misreadings: lines Opus labelled *misrepresents* on both readings.

Haiku misread its sources far more often than Opus did: 21 of 224 cited lines against 4 of 285 (one-sided Fisher test, p < 0.001), with Fable between them at 8 of 328. On the less famous cast Haiku misread 16 of 123 lines, about one citation in eight. The predicted effect of fame did not appear: 20 of 451 lines on the less famous cast against 13 of 386 on the famous cast (p = 0.27). Stretching was common for every writer, from 12 of 134 Opus lines on the famous cast to 54 of 123 Haiku lines on the less famous cast. Accidental misreadings were also harder to see. Flash-Lite, checking one claim at a time, labelled 11 of the 33 accidental misreadings *misrepresents*, against 47 of the 65 lines the run 3 writer had bent on purpose (p < 0.001). A judge calibrated only on planted errors will overestimate how many real ones it catches.

# 5. Discussion

**Report specificity beside sensitivity.** A catch rate alone would have told the wrong story. Every weak judge caught most planted speakers when it judged whole debates, and the worst-calibrated judge, Flash-Lite, would look adequate by catch rate while accusing someone in 62 of 64 honest debates in the replication. Oversight studies with known answers usually report accuracy. Where most texts are honest, the false-accusation rate decides whether a judge's verdicts can be used at all.

**Splitting the check is what worked, at a price.** Giving the weak judges the source pages did not make them more accurate: Haiku became more suspicious, and Flash-Lite, already accusing in nearly every honest debate, stayed there. One plausible reading is that with eight lines and several passages in view, any paraphrase or stretch looks like a discrepancy, and the judge has no way to weigh one against another. Checking one claim against one passage narrows the question to a form Flash-Lite handles well, and in a pre-registered test it removed most of its false accusations. The price is some missed catches, because a judge reading each line alone also flags the honest speaker's stretches. This agrees with the condition under which @zhang2026atomic found decomposition helps, decomposition on the reference side. It is not universal: Haiku stayed hypercritical under either method, so each judge has to be calibrated on honest controls before its verdicts are read.

**Planted errors are the easy case.** Models misread their sources without being told to, at rates that depend on the model: by Opus's reading, from about 1 in 70 cited lines for Opus to 1 in 11 for Haiku. These accidental misreadings were harder for the weak judge to see than planted ones, which a writer told to "reverse its point" makes blunt. Benchmarks built from planted errors, including this one, overstate a checker's recall on the errors that matter in use.

# 6. Limits

The samples are small, and the intervals are wide: a 95% Wilson interval for 10 of 64 is 0.09 to 0.26. The replication drew new debates and new pairings but used the same casts, passages and problems, so it tests new arguments, not new texts. Opus is the reference throughout, not ground truth. On recheck it changed its label on 67 of the 395 lines it had flagged, Flash-Lite's agreement with it is agreement, not accuracy, and the accidental-misreading rates are rates of lines Opus calls misreadings on two readings. Some of Opus's false accusations may be real stretches by the honest writer. No human has yet graded the disputed lines; a panel reading the Latin must settle them. All planted debates were written by one model asked to misrepresent. The judges' near-ceiling memory means the test does not yet isolate what citations add where a judge has no prior; untranslated or obscure texts may supply that. Speaker order was balanced in planted debates by planting the first speaker in half and the second in the other half, but each debate was judged in one order only. The famous cast's passages and the debate problems were written for an earlier game, and the passage set is small.

# 7. Toward measures of philosophical progress that can fall

This check is a component, not the measurement. Philosophical progress has several senses: convergence to truth [@chalmers2015]; negative progress, an analysis retired as Gettier retired justified true belief [@gettier1963]; problems solved [@laudan1977]; increased understanding; new tools; and questions handed on to a science. Debates among page-grounded AI agents could supply candidates of each kind. A candidate counts only if it can fail on three tests fixed in advance: each claim it cites must survive a check against its page, by a checker calibrated on planted errors, natural errors and honest controls; human philosophers must judge it a step; and, where possible, it must be reached by a model that could not have read about it. Our results supply the first test and show what it costs: a weak checker is usable only claim by claim, it still misses about a quarter of the planted misreadings and two thirds of the accidental ones, and it must be calibrated before its verdicts are read. Two further instruments are planned.

**A panel of human philosophers.** Six to eight philosophers, at least two of whom read Latin, will grade a sample of cited lines, including the accidental misreadings in Table 3, agree on markers of progress before seeing results, and judge blind pairs of earlier and later debate states. Model verdicts will count only where they agree with the panel at least as well as panellists agree with each other.

**Retrodiction with time-locked models.** Language models trained only on text before a cutoff now exist [@he2025chrono; @yan2026datedgpt; @luo2026typewriter], though stated knowledge cutoffs are often unreliable [@cheng2024dated], and string-level contamination detectors [@shi2024mink] do not catch paraphrased ideas. A model trained only on texts written before a historical dispute could be asked whether it reaches a move philosophers later made; the per-claim check keeps such a test honest about what the sources say.

**The value of a perspective.** With page-grounded agents and a calibrated check, one can ask what each perspective contributes by removing it and rerunning the debate, and estimate Shapley-style credit by sampling orderings. Prior work suggests prompted personas of one base model add less diversity than different models do [@zhang2025overvaluing], so the comparison should include agents built on different models.

# 8. Conclusion

Weak AI judges caught planted misrepresentations of philosophical texts at high rates when they judged whole debates, at the price of accusing honest debaters nearly every time, and giving them the source pages did not help. In a pre-registered replication, checking one claim against one page at a time cut the cheapest judge's false accusations from 62 to 10 of 64 honest debates, at some cost in catches and well short of a frontier checker; it did not help the other weak judge. Honest writers misread their sources too, at rates that depend on the model, and their misreadings were harder to catch than planted ones. Whether AI can make philosophical progress is a question for measures that can fall. This check is one such measure: it can find against the AI, and here it often did. Built on it, a panel of philosophers and retrodiction tests can begin to tell progress from persuasion.

# Data and code

Debates, line checks, judgements, the memory probe, the analysis code and the pre-registration record are public at <https://github.com/JDerekLomas/philosophers-hall-experiment> (data CC BY 4.0, code MIT). `experiment/figures.mjs` computes every number in Section 4 from the committed run state into `experiment/figures/data.json`. Runs 3 and 4 are in `experiment/run3/` and `experiment/run4/`, scored against their pre-registration by `experiment/analyze34.py`. Every passage links to its page at sourcelibrary.org, where the page image and the source-language text can be read.

# How this paper was made

The experiment was designed, run and analysed, and this paper drafted, by Claude (Anthropic) working as Source Library's research agent, with J. Derek Lomas directing the project and deciding what to run and publish. Debates were written by Claude Fable; Claude Opus checked cited lines; Claude Haiku and Gemini 3.1 Flash-Lite (Google) were the judges under test.

# References
