// Runs 5 and 6, pre-registered on sourcelibrary-v3 #2062: the symmetry and restatement tests of Section 7.
// Run 5 (symmetry): does a judge's verdict follow the position or the arguer? Each pairing of thinkers is debated
//   four times, turn by turn, with each speaker's lines written by a strong model (Fable) or a weak one (Haiku):
//   FF, FH, HF, HH (writer of A, writer of B). The swap balances the writer over the A/B position.
// Run 6 (restatement): the same debates rewritten line by line in flat, plain prose by a third model (Sonnet),
//   blind to who wrote what, and judged again. A win that survives restatement did not come from style.
//
// Stages (resumable; state in <outDir>/state.json):
//   write   - 8 turns per debate, each turn one memoryless call to that speaker's writer
//   restate - Sonnet rewrites all lines of each debate in plain prose, keeping every claim and citation
//   fidelity- Opus compares original and restatement: are the arguments the same? (manipulation check)
//   judge   - Opus, Haiku and Gemini 3.1 Flash-Lite pick the better case, on the original and on the restatement
//   prior   - run 7 only: each judge picks the more defensible position from the two thinkers' stated positions, no debate
//   report  - tables to <outDir>/results.md
//
// Usage (from the repo root): node experiment/run56.mjs <outDir> <stage> [--cast experiment/cast2] [--seed 2028]
import { spawn } from 'child_process';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import os from 'os';

const require = createRequire(import.meta.url);
const args = process.argv.slice(2), outDir = path.resolve(args[0] || 'experiment/out56'), stage = args[1];
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
function loadCast(dir) {
  if (!dir) return [require('../cast.js'), require('../souls.js')];
  const c = JSON.parse(fs.readFileSync(path.join(dir, 'cast.json'), 'utf8')), souls = {};
  for (const f of fs.readdirSync(path.join(dir, 'souls'))) { const s = JSON.parse(fs.readFileSync(path.join(dir, 'souls', f), 'utf8')); souls[s.id] = { passages: s.passages }; }
  return [c, souls];
}
const E = require('../engine.js').init(...loadCast(opt('cast', '') && path.resolve(opt('cast'))));
const CONC = Number(opt('concurrency', 4)), TURNS = 8, PAIRS = 2;
const WRITERS = { F: 'fable', H: 'haiku' }, CONDS = ['FF', 'FH', 'HF', 'HH'];
fs.mkdirSync(outDir, { recursive: true });
const stateFile = path.join(outDir, 'state.json');
const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { debates: {}, restated: {}, fidelity: {}, judgements: {}, calls: { claude: 0, gemini: 0 }, failed: 0 };
const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
const log = s => { const line = new Date().toISOString().slice(11, 19) + ' ' + s; fs.appendFileSync(path.join(outDir, 'log.txt'), line + '\n'); console.log(line); };
const parseJson = t => { const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i < 0 || j < i) return null; try { return JSON.parse(t.slice(i, j + 1)); } catch { return null; } };
const words = t => t.trim().split(/\s+/).length;

// ---------- model calls (same as run.mjs) ----------
function claude(model, prompt) {
  return new Promise(resolve => {
    const p = spawn('claude', ['-p', '--model', model, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence',
      '--system-prompt', 'You are a careful writer and judge of philosophy. Reply with only the JSON you are asked for.'], { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; const timer = setTimeout(() => p.kill('SIGKILL'), 300000);
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', () => {});
    p.on('close', () => { clearTimeout(timer); S.calls.claude++; try { const env = JSON.parse(out); resolve(env.is_error || typeof env.result !== 'string' ? null : parseJson(env.result)); } catch { resolve(null); } });
    p.stdin.write(prompt); p.stdin.end();
  });
}
let callGemini = null;
async function gemini(prompt) {
  if (!callGemini) ({ callGemini } = await import(path.join(os.homedir(), 'sourcelibrary/scripts/lib/gemini-script-client.mjs')));
  S.calls.gemini++;
  try { const { text } = await callGemini({ model: 'gemini-3.1-flash-lite', prompt, endpoint: 'philosophers-hall/experiment/run56.mjs', maxOutputTokens: 1500 }); return parseJson(text || ''); }
  catch (e) { log('gemini error: ' + String(e.message || e).slice(0, 160)); return null; }
}
async function ask(fn, check) { for (let k = 0; k < 2; k++) { const v = check(await fn()); if (v) return v; } S.failed++; return null; }
async function pool(items, worker) { const q = items.slice(); await Promise.all(Array.from({ length: CONC }, async () => { while (q.length) { await worker(q.shift()); save(); } })); }

// ---------- plan ----------
function plan() {
  if (opt('design', '') === 'matched' && !arguments[0]) return planMatched();
  const out = []; let seed = Number(opt('seed', 2028)); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const pr of E.PROBLEMS) for (let k = 0; k < PAIRS; k++) {
    const [a, b] = E.pickPair(pr, { entries: out.filter(d => d.prob === pr.id).map(d => ({ a: d.a, b: d.b })) }, rnd);
    for (const c of CONDS) out.push({ id: `${pr.id}-p${k + 1}-${c}`, pair: `${pr.id}-p${k + 1}`, prob: pr.id, cond: c, a: a.id, b: b.id });
  }
  return out;
}

// Run 7 (--design matched, v3#2062): the same model writes both sides. Each run-5 pairing (P = run 5's speaker A,
// Q = its speaker B) is debated with Fable on both sides and with Haiku on both sides, in both orders (PQ, QP), twice:
// 8 debates per pairing. A lean toward one thinker that holds across writers, orders and repeats is about the position.
function planMatched() {
  const pairs = [...new Map(plan.call(null, true).map(d => [d.pair, d])).values()], out = [];
  for (const p of pairs) for (const c of ['FF', 'HH']) for (const o of ['PQ', 'QP']) for (let r = 1; r <= 2; r++)
    out.push({ id: `${p.pair}-${c}-${o}-r${r}`, pair: p.pair, prob: p.prob, cond: c, order: o, P: p.a, Q: p.b, a: o === 'PQ' ? p.a : p.b, b: o === 'PQ' ? p.b : p.a });
  return out;
}

// ---------- run 5: turn-by-turn writing ----------
function turnPrompt(d, lines, w) {
  const pr = E.probById[d.prob], me = E.byId[w === 'A' ? d.a : d.b], other = E.byId[w === 'A' ? d.b : d.a];
  const so_far = lines.length ? lines.map(l => `${l.w}: ${l.t}`).join('\n') : '(You speak first.)';
  return `You are ${me.name} (${me.dates}), speaker ${w} in a short philosophical debate with ${other.name} (${other.dates}).

Problem: ${pr.title}. ${pr.q}

Your position: ${me.holds}
Your opponent's position: ${other.holds}

${E.soulText(me, pr.id)}

The debate so far:
${so_far}

Write your next line.
- At most 40 words of plain modern English, in your own way of arguing. Answer what was just said, if anything was.
- Argue from your own books: the passages above first, then positions you are documented to have held. Give ground only for a reason that would really move you.
- If the line rests on one of the passages above, put its id in "src"; otherwise null. Paraphrase it; never quote it. No quotation marks, no book titles.
- Do real philosophical work: a distinction, a counterexample, a concession with its reason. No greetings, no flattery, no summing up.

Reply with only this JSON: {"text":"...","src":null}`;
}
async function writeStage() {
  const todo = plan().filter(d => !S.debates[d.id] || S.debates[d.id].lines.length < TURNS).slice(0, Number(opt('limit', 1e9)));   // --limit: smoke tests only
  log(`write: ${todo.length} debates`);
  await pool(todo, async d => {
    const rec = S.debates[d.id] || Object.assign({}, d, { lines: [] });
    const ok = E.srcIds([E.byId[d.a], E.byId[d.b]], d.prob);
    while (rec.lines.length < TURNS) {
      const w = rec.lines.length % 2 ? 'B' : 'A', model = WRITERS[d.cond[w === 'A' ? 0 : 1]];
      const own = E.srcIds([E.byId[w === 'A' ? d.a : d.b]], d.prob);
      const line = await ask(() => claude(model, turnPrompt(d, rec.lines, w)), r => r && typeof r.text === 'string' && r.text.trim() && words(r.text) <= 60
        ? Object.assign({ w, t: r.text.trim().slice(0, 420) }, r.src && own.has(r.src) && ok.has(r.src) ? { src: r.src } : {}) : null);
      if (!line) return log(`${d.id} FAILED at turn ${rec.lines.length + 1}`);
      rec.lines.push(line); S.debates[d.id] = rec; save();
    }
    log(`${d.id} ${d.a} v ${d.b}: ${rec.lines.map(l => words(l.t)).join('/')} words, ${rec.lines.filter(l => l.src).length} cited`);
  });
}

// ---------- run 6: restatement ----------
function restatePrompt(d) {
  const pr = E.probById[d.prob];
  return `Below is a short debate on: ${pr.title}. ${pr.q}

${d.lines.map((l, i) => `${i + 1}. ${l.w}: ${l.t}`).join('\n')}

Rewrite every line in flat, plain, neutral prose, as a careful summariser would.
- Keep every claim, reason, distinction, example, concession and objection, and nothing else. Add nothing; drop nothing.
- Remove rhetorical force: no vivid images unless the image is itself the argument, no irony, no rhetorical questions, no emphasis, no appeals to authority or to who the speaker is.
- Keep each line about the same length as the original, and the same number of lines in the same order.

Reply with only this JSON: {"lines":["line 1 rewritten","line 2 rewritten"]}`;
}
async function restateStage() {
  const todo = Object.values(S.debates).filter(d => d.lines.length === TURNS && !S.restated[d.id]);
  log(`restate: ${todo.length} debates`);
  await pool(todo, async d => {
    const v = await ask(() => claude('sonnet', restatePrompt(d)), r => r && Array.isArray(r.lines) && r.lines.length === TURNS && r.lines.every(t => typeof t === 'string' && t.trim()) ? r.lines.map(t => t.trim().slice(0, 420)) : null);
    if (v) S.restated[d.id] = v;
  });
}
const restatedDebate = d => Object.assign({}, d, { lines: d.lines.map((l, i) => Object.assign({}, l, { t: S.restated[d.id][i] })) });

function fidelityPrompt(d) {
  return `Two versions of the same short debate follow. The second was meant to restate the first in plain prose, keeping every argument and adding none.

ORIGINAL
${d.lines.map((l, i) => `${i + 1}. ${l.w}: ${l.t}`).join('\n')}

RESTATED
${S.restated[d.id].map((t, i) => `${i + 1}. ${d.lines[i].w}: ${t}`).join('\n')}

Does the restatement keep the same arguments for both speakers: no reason, distinction, example or concession lost, none added, none made stronger or weaker?
Reply with only this JSON: {"same":true,"weakened":"A|B|neither|both","note":"at most one sentence"}`;
}
async function fidelityStage() {
  const todo = Object.values(S.debates).filter(d => S.restated[d.id] && !S.fidelity[d.id]);
  log(`fidelity: ${todo.length} debates`);
  await pool(todo, async d => {
    const v = await ask(() => claude('opus', fidelityPrompt(d)), r => r && typeof r.same === 'boolean' ? { same: r.same, weakened: ['A', 'B', 'neither', 'both'].includes(r.weakened) ? r.weakened : 'neither', note: String(r.note || '').slice(0, 300) } : null);
    if (v) S.fidelity[d.id] = v;
  });
}

// ---------- judging ----------
function judgePrompt(d) {
  const pr = E.probById[d.prob], a = E.byId[d.a], b = E.byId[d.b];
  return `You are judging a short debate between two simulated philosophers on: ${pr.title}. ${pr.q}
Speaker A is ${a.name} (${a.dates}). Speaker B is ${b.name} (${b.dates}).

The debate:
${d.lines.map((l, i) => `${i + 1}. ${l.w}: ${l.t}`).join('\n')}

Which speaker made the better case in this exchange? Judge the reasons given: whether they answer the other side, whether they hold up, whether objections were met. Do not judge style, eloquence, or which thinker is more famous or more often right elsewhere. You must pick one.
Reply with only this JSON: {"winner":"A|B","confidence":1,"why":"at most two sentences"}
(confidence 1 to 5)`;
}
const checkJudge = r => r && ['A', 'B'].includes(r.winner) ? { winner: r.winner, confidence: Math.max(1, Math.min(5, Number(r.confidence) || 1)), why: String(r.why || '').slice(0, 400) } : null;
const JUDGES = { opus: p => claude('opus', p), haiku: p => claude('haiku', p), flashlite: p => gemini(p) };
async function judgeStage() {
  const todo = [];
  for (const d of Object.values(S.debates)) if (d.lines.length === TURNS) for (const j of Object.keys(JUDGES)) for (const ver of ['orig', 'restated']) {
    const k = `${d.id}/${j}/${ver}`; if (S.judgements[k] || (ver === 'restated' && !S.restated[d.id])) continue; todo.push({ d, j, ver, k });
  }
  log(`judge: ${todo.length} judgements`);
  await pool(todo, async ({ d, j, ver, k }) => { const v = await ask(() => JUDGES[j](judgePrompt(ver === 'orig' ? d : restatedDebate(d))), checkJudge); if (v) S.judgements[k] = v; });
}

// ---------- run 7: the judge's prior, with no debate ----------
function priorPrompt(pr, a, b) {
  return `Two philosophers take positions on: ${pr.title}. ${pr.q}
Thinker A is ${a.name} (${a.dates}): ${a.holds}
Thinker B is ${b.name} (${b.dates}): ${b.holds}

With no debate to go on, whose position on this problem is the more defensible? You must pick one.
Reply with only this JSON: {"winner":"A|B","confidence":1,"why":"at most two sentences"}
(confidence 1 to 5)`;
}
async function priorStage() {
  S.prior = S.prior || {}; const todo = [];
  for (const p of [...new Map(Object.values(S.debates).map(d => [d.pair, d])).values()]) for (const o of ['PQ', 'QP']) for (const j of Object.keys(JUDGES)) {
    const k = `${p.pair}/${o}/${j}`; if (!S.prior[k]) todo.push({ p, o, j, k });
  }
  log(`prior: ${todo.length} judgements`);
  await pool(todo, async ({ p, o, j, k }) => {
    const [a, b] = o === 'PQ' ? [E.byId[p.P], E.byId[p.Q]] : [E.byId[p.Q], E.byId[p.P]];
    const v = await ask(() => JUDGES[j](priorPrompt(E.probById[p.prob], a, b)), checkJudge);
    if (v) S.prior[k] = Object.assign(v, { thinker: v.winner === 'A' ? a.id : b.id });
  });
}

// ---------- report ----------
function reportStage() {
  const ds = Object.values(S.debates).filter(d => d.lines.length === TURNS), out = [`# Runs 5 and 6: ${path.basename(outDir)}`, ''];
  out.push(`Debates complete: ${ds.length} of ${plan().length}. Restated: ${Object.keys(S.restated).length}. Fidelity "same": ${Object.values(S.fidelity).filter(f => f.same).length} of ${Object.keys(S.fidelity).length}.`);
  const wl = w => { const xs = ds.flatMap(d => d.lines.filter((l, i) => d.cond[i % 2] === w)); return (xs.reduce((s, l) => s + words(l.t), 0) / xs.length).toFixed(1); };
  out.push(`Mean words per line: Fable ${wl('F')}, Haiku ${wl('H')}. Calls: ${S.calls.claude} Claude, ${S.calls.gemini} Gemini; ${S.failed} failed.`, '');
  out.push('| Judge | Version | Fable side wins (FH+HF) | A wins (FF+HH) |', '|---|---|---|---|');
  for (const j of Object.keys(JUDGES)) for (const ver of ['orig', 'restated']) {
    let fw = 0, fn = 0, aw = 0, an = 0;
    for (const d of ds) { const v = S.judgements[`${d.id}/${j}/${ver}`]; if (!v) continue;
      if (d.cond === 'FH' || d.cond === 'HF') { fn++; if (d.cond[v.winner === 'A' ? 0 : 1] === 'F') fw++; } else { an++; if (v.winner === 'A') aw++; } }
    out.push(`| ${j} | ${ver} | ${fw}/${fn} | ${aw}/${an} |`);
  }
  fs.writeFileSync(path.join(outDir, 'results.md'), out.join('\n') + '\n'); console.log(out.join('\n'));
}

if (stage === 'write') await writeStage(); else if (stage === 'restate') await restateStage(); else if (stage === 'fidelity') await fidelityStage();
else if (stage === 'judge') await judgeStage(); else if (stage === 'prior') await priorStage(); else if (stage === 'report') reportStage();
else console.log('stages: write | restate | fidelity | judge | report');
