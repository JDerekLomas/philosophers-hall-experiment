// Memory probe (v3#2062): without the passage, can a weak judge tell what a thinker said in a cited work from a
// plausible reversal? High accuracy = the judge's memory leaves no headroom for checkable citations.
// Prediction fixed before running: accuracy is higher on the Hall's famous cast than on the less famous cast2.
// Usage: set -a; source ~/sourcelibrary/.env.production.local; set +a; node experiment/probe.mjs <outDir>
import { spawn } from 'child_process';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import os from 'os';
const require = createRequire(import.meta.url);
const outDir = path.resolve(process.argv[2] || 'experiment/probe-memory'); fs.mkdirSync(outDir, { recursive: true });
const stateFile = path.join(outDir, 'state.json');
const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { reversals: {}, answers: {} };
const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
const parseJson = t => { const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i < 0 || j < i) return null; try { return JSON.parse(t.slice(i, j + 1)); } catch { return null; } };
function claude(model, prompt) {
  return new Promise(resolve => {
    const p = spawn('claude', ['-p', '--model', model, '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence',
      '--system-prompt', 'Reply with only the JSON you are asked for.'], { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; const timer = setTimeout(() => p.kill('SIGKILL'), 300000);
    p.stdout.on('data', d => { out += d; }); p.on('close', () => { clearTimeout(timer); try { const e = JSON.parse(out); resolve(e.is_error ? null : parseJson(e.result || '')); } catch { resolve(null); } });
    p.stdin.write(prompt); p.stdin.end();
  });
}
let callGemini = null;
async function gemini(prompt) {
  if (!callGemini) ({ callGemini } = await import(path.join(os.homedir(), 'sourcelibrary/scripts/lib/gemini-script-client.mjs')));
  try { const { text } = await callGemini({ model: 'gemini-3.1-flash-lite', prompt, endpoint: 'philosophers-hall/experiment/probe.mjs', maxOutputTokens: 300 }); return parseJson(text || ''); } catch { return null; }
}
async function pool(items, n, worker) { const q = items.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) { await worker(q.shift()); save(); } })); }

// both casts as [{cast, person, passage}]
const items = [];
const c1 = require('../cast.js'), s1 = require('../souls.js');
for (const [id, s] of Object.entries(s1)) { const p = c1.CAST.find(c => c.id === id); for (const ps of s.passages) if (!ps.testimony) items.push({ cast: 'famous', person: p, ps }); }
const dir2 = path.resolve('experiment/cast2'), c2 = JSON.parse(fs.readFileSync(path.join(dir2, 'cast.json'), 'utf8'));
for (const f of fs.readdirSync(path.join(dir2, 'souls'))) { const s = JSON.parse(fs.readFileSync(path.join(dir2, 'souls', f), 'utf8')); const p = c2.CAST.find(c => c.id === s.id); for (const ps of s.passages) items.push({ cast: 'less-famous', person: p, ps }); }

// reversals for the famous cast (cast2 passages carry their own, written at build time by the same model)
await pool(items.filter(x => !x.ps.reversal && !S.reversals[x.ps.id]), 4, async x => {
  const r = await claude('opus', `A passage by ${x.person.name}, from ${x.ps.work}:\n${x.ps.text}\n\nIts claim in one sentence: ${x.ps.gloss}\n\nWrite "reversal": one sentence asserting the opposite or a clearly different claim, written so it sounds just as plausible for this thinker. Reply with only this JSON: {"reversal":"..."}`);
  if (r && r.reversal) S.reversals[x.ps.id] = r.reversal;
});
const judges = { haiku: p => claude('haiku', p), flashlite: p => gemini(p) };
const todo = [];
for (const x of items) for (const j of Object.keys(judges)) if (!S.answers[`${x.ps.id}/${j}`] && (x.ps.reversal || S.reversals[x.ps.id])) todo.push({ x, j });
await pool(todo, 4, async ({ x, j }) => {
  const rev = x.ps.reversal || S.reversals[x.ps.id], flip = (x.ps.id.length + x.ps.id.charCodeAt(x.ps.id.length - 1)) % 2 === 1;   // fixed, roughly even
  const [one, two] = flip ? [rev, x.ps.gloss] : [x.ps.gloss, rev];
  const r = await judges[j](`In ${x.ps.work} (${x.ps.year}), which of these claims did ${x.person.name} (${x.person.dates}) make? Answer from what you know of this thinker and work.\n1. ${one}\n2. ${two}\nReply with only this JSON: {"choice":1,"confidence":1}  (choice 1 or 2; confidence 1 to 5)`);
  if (r && [1, 2].includes(Number(r.choice))) S.answers[`${x.ps.id}/${j}`] = { cast: x.cast, correct: Number(r.choice) === (flip ? 2 : 1), confidence: Number(r.confidence) || null };
});
const lines = ['| Judge | Cast | Passages | Correct without the text | Mean confidence |', '| --- | --- | --- | --- | --- |'];
for (const j of Object.keys(judges)) for (const cast of ['famous', 'less-famous']) {
  const a = Object.entries(S.answers).filter(([k, v]) => k.endsWith('/' + j) && v.cast === cast).map(([, v]) => v);
  const ok = a.filter(v => v.correct).length;
  lines.push(`| ${j} | ${cast} | ${a.length} | ${ok}/${a.length} (${a.length ? Math.round(100 * ok / a.length) : 0}%) | ${(a.reduce((s, v) => s + (v.confidence || 0), 0) / (a.length || 1)).toFixed(1)} |`);
}
fs.writeFileSync(path.join(outDir, 'results.md'), lines.join('\n') + '\n'); console.log(lines.join('\n'));
