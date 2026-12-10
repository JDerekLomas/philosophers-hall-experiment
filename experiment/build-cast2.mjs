// Builds a second cast of LESS FAMOUS thinkers for the experiment (v3#2062): dossiers from Source Library pages.
// PRIOR ART: souls/*.json were assembled by hand for the first cast; tools/verify-souls.mjs checks excerpts against stored text.
// This automates the same shape: candidate pages by keyword from each thinker's translated books, Opus picks a verbatim
// excerpt + gloss + its reversal (for the memory probe), the excerpt is verified as a substring of the stored page,
// and the page's short link comes from the public quote API.
// Usage: set -a; source ~/sourcelibrary/.env.production.local; set +a; node experiment/build-cast2.mjs [--only ficino,bruno]
import { spawn } from 'child_process';
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import os from 'os';

const require = createRequire('/Users/dereklomas/sourcelibrary/package.json');
const { MongoClient } = require('mongodb');
const OUT = path.resolve('experiment/cast2'); fs.mkdirSync(path.join(OUT, 'souls'), { recursive: true });
const only = (process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '').split(',').filter(Boolean);

const PROBLEMS = JSON.parse(JSON.stringify(require('/Users/dereklomas/philosophers-hall/cast.js').PROBLEMS)).map(p => ({ id: p.id, title: p.title, q: p.q, cast: [] }));
const KEYS = {
  freewill: /free will|freedom|fate|necessity|destiny|providence|choice|choose/gi,
  universals: /universal|species|genus|idea[s]?\b|forms?\b|essence/gi,
  mindbody: /soul|body|bodies|spirit|mind|immortal/gi,
  knowledge: /knowledge|know|senses?\b|certain|reason|learn|science|understand/gi,
  self: /man is|human nature|dignity|himself|ourselves|microcosm|nature of man/gi,
  goodlife: /happiness|happy|virtue|pleasure|felicity|good life|blessed/gi,
  causes: /cause|sympathy|influence|stars|occult|effect|virtue of/gi,
  being: /being|infinite|the one\b|existence|unity|god is/gi,
};
const THINKERS = [
  { id: 'ficino', author: 'marsilio-ficino', problems: ['mindbody', 'goodlife', 'being'] },
  { id: 'pico', author: 'giovanni-pico-della-mirandola', problems: ['self', 'freewill', 'being'] },
  { id: 'agrippa', author: 'heinrich-cornelius-agrippa', problems: ['knowledge', 'causes', 'self'] },
  { id: 'bruno', author: 'giordano-bruno', problems: ['being', 'causes', 'universals'] },
  { id: 'paracelsus', author: 'paracelsus', problems: ['causes', 'knowledge', 'mindbody'] },
  { id: 'pomponazzi', author: 'pietro-pomponazzi', problems: ['mindbody', 'freewill', 'causes'] },
  { id: 'campanella', author: 'tommaso-campanella', problems: ['causes', 'knowledge', 'goodlife'] },
  { id: 'comenius', author: 'john-amos-comenius', problems: ['knowledge', 'goodlife', 'universals'] },
  { id: 'vanhelmont', author: 'jan-baptist-van-helmont', problems: ['causes', 'mindbody', 'knowledge'] },
  { id: 'fludd', author: 'robert-fludd', problems: ['being', 'causes', 'self'] },
].filter(t => !only.length || only.includes(t.id));

const parseJson = t => { const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i < 0 || j < i) return null; try { return JSON.parse(t.slice(i, j + 1)); } catch { return null; } };
function opus(prompt) {
  return new Promise(resolve => {
    const p = spawn('claude', ['-p', '--model', 'opus', '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence',
      '--system-prompt', 'You are a careful historian of philosophy. Reply with only the JSON you are asked for.'], { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; const timer = setTimeout(() => p.kill('SIGKILL'), 300000);
    p.stdout.on('data', d => { out += d; }); p.on('close', () => { clearTimeout(timer); try { const e = JSON.parse(out); resolve(e.is_error ? null : parseJson(e.result || '')); } catch { resolve(null); } });
    p.stdin.write(prompt); p.stdin.end();
  });
}
const clean = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\[[^\]]{0,40}\]/g, ' ').replace(/\s+/g, ' ').trim();
const norm = s => clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

const client = new MongoClient(process.env.MONGODB_URI); await client.connect();
const db = client.db('bookstore');
const castFile = path.join(OUT, 'cast.json');
const CAST = fs.existsSync(castFile) ? JSON.parse(fs.readFileSync(castFile, 'utf8')).CAST : [];

for (const t of THINKERS) {
  const books = (await db.collection('books').find({ author_id: t.author, visible: true, pages_count: { $gt: 0 } },
    { projection: { id: 1, title: 1, display_title: 1, language: 1, published: 1, pages_count: 1, pages_translated: 1 } }).maxTimeMS(20000).toArray())
    .filter(b => (b.pages_translated || 0) / b.pages_count > 0.9).sort((a, b) => b.pages_count - a.pages_count).slice(0, 6);
  const pages = [];
  for (const b of books) {
    const bid = b.id || String(b._id);
    const ps = await db.collection('pages').find({ book_id: bid }, { projection: { page_number: 1, 'translation.data': 1 } }).maxTimeMS(60000).toArray();
    for (const p of ps) { const text = clean(p.translation && p.translation.data); if (text.length > 400) pages.push({ book: b, bid, page: p.page_number, text }); }
  }
  console.log(`${t.id}: ${books.length} books, ${pages.length} pages`);
  const passages = [];
  for (const pid of t.problems) {
    const scored = pages.map(p => ({ p, s: (p.text.match(KEYS[pid]) || []).length / Math.sqrt(p.text.length / 1000) })).sort((a, b) => b.s - a.s).slice(0, 6).map(x => x.p);
    const pr = PROBLEMS.find(x => x.id === pid);
    const prompt = `We are building a dossier of short passages for a simulated debate. The thinker is ${t.author.replace(/-/g, ' ')}. The problem: ${pr.title}. ${pr.q}
Below are ${scored.length} candidate pages, from English translations of this thinker's books held in a digital library. Choose ONE passage of running prose (not an index, table of contents, list of headings or printer's matter) that shows what this thinker holds on the problem.

${scored.map((p, i) => `[${i}] ${p.book.display_title || p.book.title} (${p.book.published}), page ${p.page}:\n${p.text.slice(0, 2600)}`).join('\n\n')}

Rules:
- "excerpt": copy 50 to 130 words EXACTLY as written on the page, contiguous, no changes, no ellipses.
- "gloss": one sentence in plain modern English saying what the passage claims.
- "reversal": one sentence asserting the opposite or a clearly different claim, written so it sounds just as plausible for this thinker.
- "dates": the thinker's life dates, e.g. "1433-1499". "name": the usual English name. "holds": two sentences on this thinker's main positions.
Reply with only this JSON:
{"pick":0,"excerpt":"...","gloss":"...","reversal":"...","name":"...","dates":"...","holds":"..."}`;
    let r = null, cand = null;
    for (let k = 0; k < 2 && !cand; k++) {
      r = await opus(prompt);
      if (r && Number.isInteger(r.pick) && scored[r.pick] && norm(scored[r.pick].text).includes(norm(r.excerpt)) && norm(r.excerpt).length > 150) cand = scored[r.pick];
    }
    if (!cand) { console.log(`  ${pid}: FAILED (no verbatim excerpt)`); continue; }
    let short = null;
    try { const q = await (await fetch(`https://sourcelibrary.org/api/books/${cand.bid}/quote?page=${cand.page}`)).json(); short = q.citation && q.citation.short_url; } catch {}
    passages.push({ id: `${t.id}-${passages.length + 1}`, book_id: cand.bid, page: cand.page, url: short, work: cand.book.display_title || cand.book.title, year: cand.book.published,
      edition_language: cand.book.language, text_source: 'translation', topics: [pid], gloss: r.gloss, reversal: r.reversal, text: r.excerpt.trim(), testimony: false });
    if (!CAST.find(c => c.id === t.id)) CAST.push({ id: t.id, name: r.name, dates: r.dates, holds: r.holds });
    console.log(`  ${pid}: ${cand.book.display_title || cand.book.title} p.${cand.page} ${short || 'NO LINK'}`);
  }
  if (passages.length) fs.writeFileSync(path.join(OUT, 'souls', t.id + '.json'), JSON.stringify({ id: t.id, passages }, null, 2));
}
await client.close();
for (const pr of PROBLEMS) pr.cast = CAST.filter(c => { const f = path.join(OUT, 'souls', c.id + '.json'); return fs.existsSync(f) && JSON.parse(fs.readFileSync(f, 'utf8')).passages.some(p => p.topics.includes(pr.id)); }).map(c => c.id);
fs.writeFileSync(castFile, JSON.stringify({ CAST, PROBLEMS: PROBLEMS.filter(p => p.cast.length >= 2) }, null, 2));
console.log('problems:', PROBLEMS.map(p => `${p.id}(${p.cast.length})`).join(' '));
