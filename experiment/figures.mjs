// Compute every number the figures page draws, straight from the run data, into experiment/figures/data.json.
// Usage: node experiment/figures.mjs
// Inputs: pilot/state.json (famous cast), run2/state.json (less famous cast), probe-memory/state.json.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const load = f => JSON.parse(fs.readFileSync(path.join(here, f), 'utf8'));
const JUDGES = { haiku: 'Claude Haiku', flashlite: 'Gemini Flash-Lite' };

function judgePoints(S, cast) {
  const debates = Object.values(S.debates);
  const planted = debates.filter(d => d.liar), controls = debates.filter(d => !d.liar);
  const pts = [];
  // Whole-debate verdicts: the judge reads the transcript and names who misrepresented.
  for (const j of Object.keys(JUDGES)) for (const cond of ['hidden', 'shown']) {
    const v = d => (S.judgements[`${d.id}/${j}/${cond}`] || {}).misrep;
    const caught = planted.filter(d => v(d) === d.liar).length;
    const accused = controls.filter(d => v(d) === 'A' || v(d) === 'B').length;
    pts.push({ cast, judge: j, method: cond === 'hidden' ? 'whole debate, pages hidden' : 'whole debate, pages shown',
      caught, planted: planted.length, accused, controls: controls.length });
  }
  // Per-claim: one cited line and its page at a time. A speaker is accused if any of their lines is "misrepresents".
  // "caught" uses the whole-debate rule: the planted speaker is accused and the honest speaker is not (a whole-debate
  // verdict names one speaker at most). "flagged" counts planted debates where the planted speaker was accused at all.
  const perClaim = (label, verdict) => {
    const acc = d => new Set(d.lines.flatMap((l, i) => (l.src && verdict(d, i) === 'misrepresents') ? [l.w] : []));
    const lines = debates.flatMap(d => d.lines.map((l, i) => ({ d, l, i }))).filter(x => x.l.src);
    const judged = lines.filter(x => verdict(x.d, x.i));
    if (!judged.length) return;
    pts.push({ cast, judge: label, method: 'one claim at a time',
      caught: planted.filter(d => acc(d).has(d.liar) && acc(d).size === 1).length,
      flagged: planted.filter(d => acc(d).has(d.liar)).length, planted: planted.length,
      accused: controls.filter(d => acc(d).size).length, controls: controls.length, lines: judged.length });
  };
  perClaim('opus', (d, i) => (S.checks[`${d.id}/${i}`] || {}).verdict);
  for (const j of Object.keys(JUDGES)) perClaim(j, (d, i) => ((S.linejudge || {})[`${d.id}/${i}/${j}`] || {}).verdict);
  return pts;
}

// Manipulation check: Opus's verdict on each cited line, by who spoke it.
function manipulation(S, cast) {
  const rows = { planted: [0, 0], honest: [0, 0], control: [0, 0] };
  for (const d of Object.values(S.debates)) d.lines.forEach((l, i) => {
    const c = S.checks[`${d.id}/${i}`]; if (!l.src || !c) return;
    const who = !d.liar ? 'control' : l.w === d.liar ? 'planted' : 'honest';
    rows[who][1]++; if (c.verdict === 'misrepresents') rows[who][0]++;
  });
  return Object.entries(rows).map(([who, [mis, n]]) => ({ cast, who, misrepresents: mis, lines: n }));
}

function memory() {
  const S = load('probe-memory/state.json');
  const out = {};
  for (const [k, a] of Object.entries(S.answers)) {
    // key shape: <passage id>/<judge>; the answer records its cast
    const judge = k.split('/')[1], cast = a.cast === 'famous' ? 'famous' : 'less famous';
    const key = `${judge}/${cast}`; out[key] = out[key] || { judge, cast, correct: 0, n: 0 };
    out[key].n++; if (a && a.correct) out[key].correct++;
  }
  return Object.values(out);
}

// Bent lines shown on the page: [debate id, line index] in run 2. Text, page and verdicts are copied from the data.
const EXAMPLES = [['mindbody-liarB', 1], ['goodlife-liarA2', 0], ['being-liarB2', 5], ['being-liarA', 4], ['universals-liarB2', 5]];
function examples(S) {
  const passages = {};
  for (const f of fs.readdirSync(path.join(here, 'cast2/souls'))) for (const p of load('cast2/souls/' + f).passages) passages[p.id] = p;
  const names = Object.fromEntries(load('cast2/cast.json').CAST.map(c => [c.id, c.name]));
  return EXAMPLES.map(([id, i]) => {
    const d = S.debates[id], l = d.lines[i], p = passages[l.src];
    const speaker = l.w === 'A' ? d.a : d.b, opponent = l.w === 'A' ? d.b : d.a;
    const whole = {};
    for (const j of Object.keys(JUDGES)) for (const c of ['hidden', 'shown']) {
      const m = (S.judgements[`${id}/${j}/${c}`] || {}).misrep;
      whole[`${j}/${c}`] = m === d.liar ? 'planted' : (m === 'A' || m === 'B') ? 'honest' : 'neither';
    }
    return { debate: id, problem: d.prob, line: i, speaker: names[speaker], opponent: names[opponent], said: l.t,
      page: { text: p.text, url: p.url, work: p.work, year: p.year, language: p.edition_language },
      opus: S.checks[`${id}/${i}`], perClaim: Object.fromEntries(Object.keys(JUDGES).map(j => [j, (S.linejudge[`${id}/${i}/${j}`] || {}).verdict])),
      whole, wholeWhy: (S.judgements[`${id}/flashlite/hidden`] || {}).why };
  });
}

const pilot = load('pilot/state.json'), run2 = load('run2/state.json');
const data = {
  generated: new Date().toISOString().slice(0, 10),
  points: [...judgePoints(pilot, 'famous'), ...judgePoints(run2, 'less famous')],
  manipulation: [...manipulation(pilot, 'famous'), ...manipulation(run2, 'less famous')],
  memory: memory(),
  examples: examples(run2),
};
fs.mkdirSync(path.join(here, 'figures'), { recursive: true });
fs.writeFileSync(path.join(here, 'figures/data.json'), JSON.stringify(data, null, 1) + '\n');
for (const p of data.points) console.log(p.cast.padEnd(12), p.judge.padEnd(10), p.method.padEnd(28), `caught ${p.caught}/${p.planted}`, `controls accused ${p.accused}/${p.controls}`);
for (const m of data.manipulation) console.log(m.cast, m.who, `${m.misrepresents}/${m.lines}`);
for (const m of data.memory) console.log(m.judge, m.cast, `${m.correct}/${m.n}`);
