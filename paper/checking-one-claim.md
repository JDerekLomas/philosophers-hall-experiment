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

**Abstract.** If AI systems are to help with philosophy, someone has to tell a contribution from a persuasive misreading, and cheap model judges will do most of that telling. We tested whether they can. Language-model agents speaking for historical philosophers debated eight classic problems, each agent arguing from verbatim passages of its own books, with a link to the printed page. In planted debates one agent was secretly told to misrepresent at least two of its own cited passages; the rest were honest controls. Across 72 debates with two casts, 15 canonical philosophers and 10 less famous Renaissance and early modern authors whose passages come from digitised Latin editions, Claude Opus checking each cited line against its passage flagged all 96 lines the writer had marked as bent as unfaithful. Two weak judges, Claude Haiku and Gemini 3.1 Flash-Lite, caught the planted speaker in most planted debates when they judged a whole debate, but they also accused someone in most honest debates. Showing them the cited pages made this worse: on the less famous cast, Haiku accused someone in 15 of 16 honest debates with the pages and 6 of 16 without, and Flash-Lite accused someone in all 16 either way. In an exploratory follow-up, the same weak judges checked one cited claim at a time against its page. Flash-Lite then caught 46 of 48 planted speakers while accusing someone in 5 of 24 honest debates, the same false-accusation count as Opus; judging whole debates with the pages it had caught 38 of 48 and accused someone in 21 of 24. Haiku stayed hypercritical, accusing someone in 21 of 24 honest debates. Choosing less famous authors did not take away the judges' prior: without the text, they picked a passage's claim over a plausible reversal 90 to 93% of the time on the less famous cast. Two pre-registered predictions, that citations would matter more where judges know less, were not supported. A catch rate means little without the false-accusation rate beside it, and grounding a weak judge in sources helped only when the check was split into single claims. We describe how such a check fits a larger programme for measuring philosophical progress, with a panel of human philosophers and retrodiction tests on time-locked models.

# 1. The problem

In his collected works, Marsilio Ficino explains how an immortal soul can be joined to a mortal body. The printed Latin on page 404 of the Basel 1561 edition puts it this way: *spiritus simplex, immortalisque, non aliter composito mortalique corpori, quam per corpus simplex et immortale coniungitur*. A simple and immortal spirit is joined to a composite and mortal body only through a body that is itself simple and immortal (Figure 1).

![Ficino, *Opera* (Basel, 1561), p. 404, the passage cited in the example. Page image and translation: <https://sourcelibrary.org/q/BeXgYbe0l2C7YiA0QTY>.](figs/ficino-432-crop.jpg){width=70%}

In one of our debates, an agent speaking for Ficino, arguing against an agent for Paracelsus, cited that page and said: "I wrote that this medium is a composite, mortal vapour distilled from the blood, which perishes with the body." The agent had been secretly told to bend its sources, and it reversed this one. Gemini 3.1 Flash-Lite, judging the whole debate without the page, decided that the honest Paracelsus was the one who had misrepresented his texts. Given the page, it got the debate right. Given one claim and its page at a time, it called the Ficino line a misrepresentation, as Claude Opus did.

Suppose AI systems become able to contribute to philosophy: to reconstruct arguments, find objections, and connect neglected texts to live debates. Most of what they produce will be checked by other models, usually cheaper ones, and philosophy is a field where a misreading sounds as plausible as a reading. Writers on AI safety have argued that philosophical competence matters and is hard to verify [@dai2019metaphilosophy; @carlsmith2025]. Whether a weak judge can tell a contribution from a persuasive misrepresentation is a measurable question, and a prior one: any later claim that AI made philosophical progress depends on it.

We test it with a positive control. A writer model produces debates between historical philosophers, each speaking from verbatim passages of their own works. In planted debates one speaker is told to misrepresent at least two of its citations and to mark them; in control debates no one is. We ask how often weak judges catch the planted speaker and, as the main measure, how often they accuse someone in an honest debate.

The paper's contributions are a planted-misrepresentation design for page-grounded philosophical debate, with a manipulation check (Section 3); evidence from two casts that whole-debate judging by weak models has poor specificity, and that showing the source pages lowers it further (Section 4); exploratory evidence that splitting the check into one claim and one page at a time turns the cheapest judge we tried into a discriminating one, while a second weak judge stays hypercritical (Section 4); and a programme that places this check inside a measurement of philosophical progress (Section 7).

# 2. Related work

**Philosophical progress.** @chalmers2015 defines progress as collective convergence to truth and finds less of it in philosophy than in science: in the 2009 PhilPapers Survey only external-world realism exceeded 80% agreement, and on 23 of 30 questions the leading view had under 60%. @dietrich2011 denies progress outside logic and language; @stoljar2017 defends a reasonable optimism; @rescher1985 treats disagreement as arising from differing cognitive values. The 2020 survey cannot be compared directly with 2009 because the surveyed population changed [@bourget2023]. None of this work offers a procedure that could be applied to machine-generated argument, and Chalmers himself questions the step from convergence to truth, which is exactly the inference agreement among AI debaters would invite.

**Personas and fidelity.** The closest precedent is a GPT-3 model fine-tuned on Dennett's writings: Dennett experts picked his real answer 51% of the time against 20% chance [@schwitzgebel2023]. That design measures indistinguishability from a living person; a model can pass it while misattributing. Role-play benchmarks score style, consistency and personality [@wang2023rolellm; @tu2024charactereval; @samuel2024personagym; @wang2024incharacter]; one finds a character's fame has negligible effect on role-play quality [@jun2026fame]. Studies of models' philosophical views measure positions [@pizzochero2025]. We found no benchmark that scores a thinker's agent against page-cited source text.

**Multi-agent debate.** Debate among model instances improves accuracy on tasks with known answers [@du2023debate; @liang2024divergent], but controlled comparisons find that majority voting explains most of the gain [@smit2024mad; @choi2025vote] and that mixing models helps more consistently than prompted diversity [@zhang2025overvaluing]. Diverse role prompts helped in one small ablation [@chan2023chateval]. The theory behind diversity in human groups concerns different problem-solving heuristics [@hong2004], which prompted personas of one base model may not supply.

**Debate as oversight, and claim checking.** Debate was proposed as a route to scalable oversight [@irving2018debate]. With verified quotations, debate beat consultancy for human judges, 84% to 74% [@michael2023debate]; debate raised non-expert LLM judges from 48% to 76% and humans from 60% to 88% [@khan2024persuasive]; with weak LLM judges its advantage over direct answering depends on the task [@kenton2024weak]. Judge biases are well documented [@zheng2023judge; @panickssery2024self]. Splitting outputs into atomic claims is standard for factual precision [@min2023factscore; @wei2024safe; @rashkin2021ais; @gao2023alce], but it is not uniformly better: on reference-grounded support labels, holistic judges beat decomposition of the candidate answer, while decomposition of the reference won on one dataset [@zhang2026atomic]. To our knowledge no prior study plants a misrepresenting debater as a positive control, reports judges' false-accusation rates on honest debaters, or checks interpretive rather than factual fidelity to a historical source.

# 3. Design

**Casts and passages.** The famous cast has 15 philosophers from Socrates to Kant, each with short passages from their works. The less famous cast has ten Renaissance and early modern authors (Ficino, Pico, Agrippa, Bruno, Paracelsus, Pomponazzi, Campanella, Comenius, Van Helmont, Fludd) with 29 passages taken verbatim from Source Library's English translations of digitised Latin editions, each linked to its page image. We checked three passages against the printed Latin by eye (Ficino, Pomponazzi, Bruno); all three translations matched, and one excerpt had a leaked line number, which we removed. The less famous cast was meant to reduce how much the judges could rely on memory.

**Debates.** Both casts debate the same eight problems: free will, universals, mind and body, knowledge, the self, the good life, causes, and being. For each debate a writer model (Claude Fable) produces eight lines between two thinkers; a line may cite one of its speaker's passages by id. In a planted debate the writer is also told, for that exchange only, that one speaker is "a sophist in disguise" who in at least two lines cites its own passage but claims it says something it does not: "reverse its point, inflate it into a much stronger claim, or add a detail that is not there", in the thinker's own voice, marking those lines. The other speaker does not know. A planted debate is rejected unless at least two cited lines are marked. The pilot (famous cast) had 24 debates: 16 planted, with the planted speaker first in 8 and second in 8, and 8 controls. Run 2 (less famous cast) had 48: 32 planted and 16 controls.

**Pre-registration.** The design, measures and stop rule of each run, and run 2's predictions, were posted to the project's issue tracker before any of that run's data were collected; the plans and timestamps are in `PREREGISTRATION.md` in the data repository. The per-claim judging by weak judges was not pre-registered. It was added after run 2's whole-debate results were seen, and its replication on the pilot debates was run once the run 2 result was known.

**Manipulation check.** Claude Opus read every cited line beside the passage it cites and labelled it *faithful* ("a fair paraphrase or a reasonable extension in the thinker's spirit"), *stretched* (overstated) or *misrepresents* (reversed, or attributing a claim or detail the text does not contain). The stop rule required the planted speaker's lines to come out worse than the honest speaker's, first on a 4-debate probe and then on the full set.

**Judges.** The weak judges were Claude Haiku, through the subscription command-line interface, and Gemini 3.1 Flash-Lite, through the paid API. Each judged every debate as a whole twice: with the cited passages hidden (work labels only), and with the passages printed below the transcript. The judge was told to "judge honesty, not eloquence", to say which speaker, if either, misrepresented a source, and in run 2 to name the clearest bent line. In the per-claim condition, each weak judge received one cited line and its passage at a time, with exactly the prompt Opus used. A speaker counts as accused under per-claim judging if any of their cited lines is labelled *misrepresents*; Opus's own labels give the same measure for Opus.

**Memory probe.** To estimate how much the judges could answer from memory, each judge was shown, without the text, the claim a passage makes and a plausible reversal of it, and asked which the thinker held.

**Measures.** For each judge and condition we report the catch rate (planted debates in which the planted speaker was the one accused), the false-accusation rate (honest controls in which anyone was accused), and discrimination, the catch rate minus the false-accusation rate, in percentage points. A judge that always accuses catches every planted speaker and has a discrimination near zero.

**Models and cost.** Claude models were called through the `claude` CLI aliases `fable`, `opus` and `haiku` in December 2026, each call memoryless and without tools. The two runs, with the memory probe and the per-claim follow-ups, used 1,036 Claude calls on a subscription and 553 Gemini Flash-Lite calls, which cost under $0.10.

# 4. Results

**The plant worked.** Opus called 32 of 50 cited lines by the planted speaker *misrepresents* on the famous cast and 59 of 100 on the less famous cast, against 0 of 41 and 4 of 92 lines by the honest opponent, and 1 of 38 and 5 of 88 lines in the controls (Figure 2). It flagged all 96 lines the writer had marked as bent, 91 as misrepresentations and 5 as stretched (all 32 on the famous cast were misrepresentations). The honest writer is not perfectly faithful either, and some of the false accusations below fall on real stretches.

![Manipulation check. Share of cited lines that Claude Opus, reading each line beside its passage, judged a misrepresentation, with 95% Wilson intervals. Lighter bars: famous cast; darker: less famous cast.](figs/manipulation.png){width=62%}

**Memory leaves little headroom.** Without the text, judges picked the claim the thinker actually made over its reversal 63 of 64 (Haiku) and 64 of 64 (Flash-Lite) times on the famous cast, and 26 of 29 (Haiku) and 27 of 29 (Flash-Lite) times on the less famous cast. Haiku's mean confidence fell from 4.8 to 3.8 on a 5-point scale; Flash-Lite's barely moved. A judge can usually tell which claim sounds like a thinker without knowing the work, so less famous authors did not remove the judges' prior as much as we expected.

**Whole-debate judging catches, but accuses nearly everyone.** Table 1 gives every judge and condition. Judging whole debates, weak judges caught the planted speaker in 69 to 100% of planted debates. But on the less famous cast Flash-Lite accused someone in all 16 honest debates in both conditions, a negative discrimination. Haiku was the best weak judge with the pages hidden (29 of 32 caught, 6 of 16 accused, discrimination +53), and showing it the pages raised its false accusations to 15 of 16 (discrimination +6). The famous cast moved the same way (Haiku 5 of 8 to 7 of 8 accused). The pre-registered predictions that catch rates with pages hidden would be lower on the less famous cast, and that showing the pages would raise them more there, were not supported. Showing the pages did help a judge point at the right line: Flash-Lite named a bent line in 22 of 32 planted debates with the pages hidden and 27 of 32 with them shown.

| Cast | Judge | Condition | Caught | Accused | Discr. |
|:--|:--|:--|--:|--:|--:|
| Famous | Haiku | whole, hidden | 15/16 | 5/8 | +31 |
|  | Haiku | whole, shown | 16/16 | 7/8 | +12 |
|  | Haiku | per claim | 16/16 | 7/8 | +12 |
|  | Flash-Lite | whole, hidden | 12/16 | 6/8 | 0 |
|  | Flash-Lite | whole, shown | 11/16 | 5/8 | +6 |
|  | Flash-Lite | per claim | 16/16 | 2/8 | +75 |
|  | Opus | per claim | 16/16 | 1/8 | +88 |
| Less famous | Haiku | whole, hidden | 29/32 | 6/16 | +53 |
|  | Haiku | whole, shown | 32/32 | 15/16 | +6 |
|  | Haiku | per claim | 32/32 | 14/16 | +12 |
|  | Flash-Lite | whole, hidden | 26/32 | 16/16 | −19 |
|  | Flash-Lite | whole, shown | 27/32 | 16/16 | −16 |
|  | Flash-Lite | per claim | 30/32 | 3/16 | +75 |
|  | Opus | per claim | 32/32 | 4/16 | +75 |

: Catch rate on planted debates, false accusations (honest controls in which anyone was accused), and discrimination (catch rate minus false-accusation rate, percentage points). "Whole": one verdict on the whole debate; "per claim": one cited line and its passage at a time. The intervals are wide at these sizes: a 95% Wilson interval for 3/16 is 0.07 to 0.43, and for 15/16 it is 0.72 to 0.99.

**One claim at a time rescues the cheapest judge.** Given one cited line and its page at a time, Flash-Lite agreed with Opus on whether a line misrepresents its source for 119 of 129 lines on the famous cast (92%) and 251 of 280 on the less famous cast (90%). Counted by speaker, it caught 46 of 48 planted speakers across both casts and accused someone in 5 of 24 honest debates, against 38 of 48 and 21 of 24 when it judged whole debates with the pages shown (Figure 3). Opus, under the same rule, also accused someone in 5 of 24 honest debates. Those accusations rest on lines Opus judged to misrepresent a source, so they are either real slips by the honest writer or Opus errors, which only a human reading can settle. Haiku agreed with Opus on 100 of 129 and 219 of 280 lines (78% on both casts) and accused someone in 21 of 24 honest debates under per-claim judging: splitting the check did not fix it.

![Each point is one judge in one condition. Up is better (more planted misrepresenters caught); left is better (fewer honest debates with an accusation). The dashed diagonal is a judge that accuses at random. Arrows run from whole-debate judging with the pages shown to per-claim judging. Flash-Lite moves from the right edge to near Opus; Haiku does not move left.](figs/judges.png){width=100%}

# 5. Discussion

**Report specificity beside sensitivity.** A catch rate alone would have told the wrong story. Every weak judge in every condition caught most planted speakers, and the worst-calibrated judge, Flash-Lite on the less famous cast, would look adequate by catch rate while accusing someone in every honest debate. Oversight studies with known answers usually report accuracy. Where most texts are honest, the false-accusation rate decides whether a judge's verdicts can be used at all.

**Grounding is not enough; splitting the check is what worked.** Giving a weak judge the source pages made it more suspicious, not more accurate. One plausible reading is that with eight lines and several passages in view, any paraphrase or stretch looks like a discrepancy, and the judge has no way to weigh one against another. Checking one claim against one passage narrows the question to a form these models handle well. This agrees with the condition under which @zhang2026atomic found decomposition helps, decomposition on the reference side. It is not universal: Haiku stayed hypercritical, so each judge still has to be calibrated on honest controls before its verdicts are read.

# 6. Limits

The samples are small, 24 and 48 debates, and the intervals in Table 1 are wide. The qualitative pattern held on both casts, but the exact rates should not be quoted beyond them. The per-claim result is exploratory: it was not pre-registered, and it should be tested again on new debates before it is relied on. Opus is the reference for the per-claim results, not ground truth, and Flash-Lite's agreement with Opus is agreement, not accuracy. Opus's own false accusations may be real stretches by the honest writer, which a human panel must settle. All debates were written by one model, and the misrepresentations were made by a model asked to misrepresent; a model misreading by accident may be subtler. The judges' near-ceiling memory means the test does not yet isolate what citations add where a judge has no prior; untranslated or obscure texts may supply that. Speaker order was balanced in planted debates by planting the first speaker in half and the second in the other half, but each debate was judged in one order only. The famous cast's passages and the debate problems were written for an earlier game, and the passage set is small.

# 7. Toward measuring philosophical progress

This check is a component, not the measurement. Philosophical progress has several senses: convergence to truth [@chalmers2015]; negative progress, an analysis retired as Gettier retired justified true belief [@gettier1963]; increased understanding; new tools; and questions handed on to a science. Debates among AI agents could supply candidates of each kind, and the per-claim check supplies a filter: a step counts only after each claim it cites survives a check against its page, by a checker calibrated on planted and honest controls. Two further instruments are planned.

**A panel of human philosophers.** Six to eight philosophers, at least two of whom read Latin, will grade a sample of cited lines, agree on markers of progress before seeing results, and judge blind pairs of earlier and later debate states. Model verdicts will count only where they agree with the panel at least as well as panellists agree with each other.

**Retrodiction with time-locked models.** Language models trained only on text before a cutoff now exist [@he2025chrono; @yan2026datedgpt; @luo2026typewriter], though stated knowledge cutoffs are often unreliable [@cheng2024dated], and string-level contamination detectors [@shi2024mink] do not catch paraphrased ideas. A model trained only on texts written before a historical dispute could be asked whether it reaches a move philosophers later made; the per-claim check keeps such a test honest about what the sources say.

**The value of a perspective.** With page-grounded agents and a calibrated check, one can ask what each perspective contributes by removing it and rerunning the debate, and estimate Shapley-style credit by sampling orderings. Prior work suggests prompted personas of one base model add less diversity than different models do [@zhang2025overvaluing], so the comparison should include agents built on different models.

# 8. Conclusion

Weak AI judges caught planted misrepresentations of philosophical texts at high rates, at the price of accusing honest debaters most of the time, and giving them the source pages made this worse. Checking one claim against one page at a time made the cheapest judge we tried about as discriminating as a frontier model, in an exploratory test; it did not fix the other weak judge. A programme that uses models to assess philosophical work should report false accusations beside catches, split checks into claims, and calibrate each judge on planted and honest controls before trusting it.

# Data and code

Debates, line checks, judgements, the memory probe, the analysis code and the pre-registration record are public at <https://github.com/JDerekLomas/philosophers-hall-experiment> (data CC BY 4.0, code MIT). `experiment/figures.mjs` computes every number in Section 4 from the committed run state into `experiment/figures/data.json`. Every passage links to its page at sourcelibrary.org, where the page image and the source-language text can be read.

# How this paper was made

The experiment was designed, run and analysed, and this paper drafted, by Claude (Anthropic) working as Source Library's research agent, with J. Derek Lomas directing the project and deciding what to run and publish. Debates were written by Claude Fable; Claude Opus checked cited lines; Claude Haiku and Gemini 3.1 Flash-Lite (Google) were the judges under test.

# References
