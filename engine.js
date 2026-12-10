/* The Philosophers' Library: the engine.
   Plain functions with no page state: who speaks, what the model is asked, and how its reply is checked.
   The page and the offline simulation runner both load this file, so they run the same prompts. */
(function (root, factory) {
  const E = factory();
  if (typeof module === 'object' && module.exports) module.exports = E; else root.Engine = E;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  let CAST = [], PROBLEMS = [], SOULS = {}, byId = {}, probById = {}, passageById = {};

  function init(data, souls) {
    CAST = data.CAST; PROBLEMS = data.PROBLEMS; SOULS = souls || {};
    byId = Object.fromEntries(CAST.map(p => [p.id, p]));
    probById = Object.fromEntries(PROBLEMS.map(p => [p.id, p]));
    passageById = {};
    for (const id of Object.keys(SOULS)) for (const ps of SOULS[id].passages) passageById[ps.id] = Object.assign({ owner: id }, ps);
    return api;
  }
  const nick = p => p.short || p.name;
  const DAEMONS = [
    { id: 'rigor', name: 'Elenchus', of: 'rigor', asks: 'Does each step follow, and was each objection met?' },
    { id: 'fidelity', name: 'Mneme', of: 'fidelity', asks: 'Would the real thinker say this? Does it match their books?' },
    { id: 'wonder', name: 'Thauma', of: 'wonder', asks: 'Is anything here new, to the ledger and to the textbooks?' },
  ];

  /* ---------- souls: passages from each philosopher's own books ---------- */
  const label = x => x.work + (x.year && !String(x.work).includes(String(x.year)) ? ' (' + x.year + ')' : '');
  function passagesFor(p, topic, k) {
    const all = (SOULS[p.id] || { passages: [] }).passages;
    const on = all.filter(x => (x.topics || []).includes(topic)), off = all.filter(x => !(x.topics || []).includes(topic));
    return on.concat(off).slice(0, k == null ? 3 : k);
  }
  function soulText(p, topic, k) {
    const ps = passagesFor(p, topic, k);
    if (!ps.length) return '';
    const testimony = ps.every(x => x.testimony);
    const head = testimony
      ? `Nothing ${nick(p)} wrote on this survives. Testimony about ${nick(p)} held in Source Library:`
      : `From ${nick(p)}'s own books, as held in Source Library:`;
    return head + '\n' + ps.map(x => `[${x.id}] ${label(x)}: ${x.text.replace(/\s+/g, ' ').trim()}`).join('\n');
  }
  const speakerText = (p, letter, topic, k) => `Speaker ${letter}: ${p.name} (${p.dates}). ${p.holds}\n${soulText(p, topic, k)}`;
  const srcIds = (people, topic, k) => new Set([].concat(...people.map(p => passagesFor(p, topic, k).map(x => x.id))));

  /* ---------- the ledger ---------- */
  function standingOf(ledger) {
    const es = ledger && Array.isArray(ledger.entries) ? ledger.entries : [], res = new Map(), reo = new Map();
    for (const e of es) { if (e.res) res.set(e.res, e.n); if (e.reo) reo.set(e.reo, e.n); }
    return { es, res, reo, debates: ledger ? ledger.n || 0 : 0,
      agreed: es.filter(e => e.k === 'agreed' && !reo.has(e.n)), open: es.filter(e => e.k === 'objection' && !res.has(e.n)), impasse: es.filter(e => e.k === 'impasse') };
  }
  function ledgerText(ledger) {
    const st = standingOf(ledger), rows = [];
    for (const e of st.es) {
      if (e.k === 'impasse') continue;
      const state = e.k === 'agreed' ? (st.reo.has(e.n) ? 'agreed, later reopened' : 'agreed, standing') : (st.res.has(e.n) ? 'objection, later answered' : 'objection, open');
      rows.push(`${e.n}. [${state}] ${e.s} (${nick(byId[e.a])} and ${nick(byId[e.b])})`);
    }
    const dead = st.impasse.slice(-4).map(e => `- ${e.s} (${nick(byId[e.a])} and ${nick(byId[e.b])})`);
    if (!rows.length && !dead.length) return 'Empty. This is the first exchange on this problem.';
    return (rows.length ? rows.slice(-24).join('\n') : 'Nothing agreed and no objection standing.')
      + (dead.length ? `\n${st.impasse.length} exchange(s) ended in impasse. The most recent deadlocks:\n${dead.join('\n')}` : '');
  }

  /* ---------- choosing who does what ---------- */
  const pickOf = (a, rnd) => a[Math.floor(rnd() * a.length)];
  function pickPair(pr, ledger, rnd) {
    const pool = pr.cast.map(id => byId[id]), seen = new Set(((ledger || {}).entries || []).map(e => [e.a, e.b].sort().join('+'))), pairs = [];
    for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) pairs.push([pool[i], pool[j]]);
    const fresh = pairs.filter(p => !seen.has([p[0].id, p[1].id].sort().join('+'))), p = pickOf(fresh.length ? fresh : pairs, rnd);
    return rnd() < 0.5 ? p : [p[1], p[0]];
  }
  function pickLecture(pr, lectures, rnd) {          // the cast member who has lectured least on this problem, and someone to question them
    const count = id => (lectures || []).filter(l => l.prob === pr.id && l.by === id).length;
    const least = Math.min(...pr.cast.map(count)), a = byId[pickOf(pr.cast.filter(id => count(id) === least), rnd)];
    return [a, byId[pickOf(pr.cast.filter(id => id !== a.id), rnd)]];
  }
  function pickReading(pr, notes, rnd) {             // a reader, and a page by somebody else that has the fewest notes so far
    const cands = [];
    for (const id of pr.cast) for (const ps of (SOULS[id] || { passages: [] }).passages) if ((ps.topics || []).includes(pr.id)) cands.push(ps);
    const pool = cands.length ? cands : [].concat(...pr.cast.map(id => (SOULS[id] || { passages: [] }).passages));
    const n = ps => ((notes || {})[ps.id] || []).length, least = Math.min(...pool.map(n)), passage = pickOf(pool.filter(ps => n(ps) === least), rnd);
    const owner = passageById[passage.id].owner, done = new Set(((notes || {})[passage.id] || []).map(x => x.by));
    const readers = pr.cast.filter(id => id !== owner && !done.has(id)), reader = byId[pickOf(readers.length ? readers : pr.cast.filter(id => id !== owner), rnd)];
    return { reader, author: byId[owner], passage };
  }
  function pickWriter(pr, books, rnd) {
    const count = id => (books || []).filter(b => b.prob === pr.id && b.by === id).length, least = Math.min(...pr.cast.map(count));
    return byId[pickOf(pr.cast.filter(id => count(id) === least), rnd)];
  }

  /* ---------- prompts ---------- */
  const HALL = `"The Philosophers' Library", a hall where the souls of long-dead philosophers, summoned from their own books, go on reading, writing and arguing with each other`;
  const RULES_VOICE = `- Each speaker argues from their own books: the passages given above first, then other positions they are documented to have held. They give ground only for a reason that would really move that thinker. They may answer thinkers they never read: in this hall they can hear each other.
- When a line rests on one of the passages above, put that passage's id in "src"; otherwise null. Paraphrase the passage; never quote it. No quotation marks, no book titles.`;

  function debatePrompt({ pr, a, b, ledger, motion }) {
    return `You are writing one short scene for ${HALL}.

Problem: ${pr.title}. ${pr.q}
${motion ? `\nThe motion on the floor is an insight from the hall's cabinet, up for trial: "${motion}"\nA attacks it as hard as A's own positions allow. B defends it, or amends it if the attack lands.\n` : ''}
${speakerText(a, 'A', pr.id)}

${speakerText(b, 'B', pr.id)}

The hall's ledger for this problem so far:
${ledgerText(ledger)}

Write the next exchange between A and B.
- 6 to 8 lines, alternating speakers. Each line is at most 40 words of plain modern English, in that speaker's own way of arguing.
${RULES_VOICE}
- Do not repeat the ledger. Build on it: press an open objection, test a standing agreement, or go around a recent deadlock by another road.
- Do real philosophical work: a distinction, a counterexample, a concession with its reason. No greetings, no flattery, no summing up.
- Do not force an ending. Great philosophers mostly fail to move each other, and an exchange that leaves both unmoved is a true result. Three daemons will judge what happened.

Reply with only this JSON:
{"lines":[{"who":"A","text":"...","src":null},{"who":"B","text":"...","src":null}]}`;
  }
  function lecturePrompt({ pr, a, b, ledger }) {
    return `You are writing one short scene for ${HALL}. This scene is a lecture.

Subject: ${pr.title}. ${pr.q}

${speakerText(a, 'A (the lecturer)', pr.id, 4)}

${speakerText(b, 'B (in the audience)', pr.id, 2)}

What the hall's debates on this problem have recorded so far:
${ledgerText(ledger)}

Write A's lecture, one question from B, and A's answer.
- A title of at most 8 words, the kind this lecturer would give.
- 4 or 5 paragraphs of lecture, each at most 45 words of plain modern English. The lecture makes one argument and takes account of the ledger: it answers an open objection, defends or attacks a standing agreement, or says why a deadlock is a deadlock.
- Then B asks the hardest question B's own positions allow, in at most 40 words, and A answers in at most 50 words without dodging.
${RULES_VOICE}

Reply with only this JSON:
{"title":"...","lines":[{"text":"...","src":null}],"question":"...","answer":{"text":"...","src":null}}`;
  }
  function notePrompt({ reader, author, passage, notes }) {
    const prior = (notes || []).map(n => `- ${nick(byId[n.by])} (${n.stance}): ${n.text}`).join('\n');
    return `You are writing one marginal note for ${HALL}.

${reader.name} (${reader.dates}) has taken down a book by ${author.name} and is reading this page:
${label(passage)}: ${passage.text.replace(/\s+/g, ' ').trim()}
${passage.testimony ? `(This page is testimony about ${nick(author)}, not ${nick(author)}'s own words.)\n` : ''}
The reader: ${reader.holds}
${soulText(reader, (passage.topics || [])[0], 2)}

${prior ? 'Notes already in this margin:\n' + prior + '\n' : 'The margin is empty.\n'}
Write the note ${nick(reader)} leaves in the margin: at most 45 words, in the reader's own voice, addressed to the text. It must engage the exact claim on this page, from a position the reader is documented to have held, and must add something the earlier notes have not said. No quotation marks.
"stance" is one of "agrees", "objects", "extends", "questions".

Reply with only this JSON:
{"stance":"objects","note":"..."}`;
  }
  function bookPrompt({ pr, a, ledger, shelf }) {
    const have = (shelf || []).filter(b => b.prob === pr.id).map(b => `- ${b.title}, by ${nick(byId[b.by])}: ${b.thesis}`).join('\n');
    return `You are writing for ${HALL}. In the scriptorium, ${a.name} is writing a new short book.

Problem: ${pr.title}. ${pr.q}

${speakerText(a, 'A (the author)', pr.id, 4)}

What the hall's debates on this problem have recorded so far:
${ledgerText(ledger)}

${have ? 'Books already written in the hall on this problem:\n' + have + '\n' : ''}
Write the book's title and its thesis.
- Title: at most 8 words, the kind this author would give.
- Thesis: at most 90 words of plain modern English, first person, stating what the author now holds on this problem having heard the hall. It must do one definite thing with the ledger: answer an open objection, build on a standing agreement, or explain a deadlock. It must stay inside what this thinker could hold, and must not repeat a book already written.
- "cites": the ledger numbers the thesis responds to (an empty list if the ledger is empty).
- "src": the id of the passage above that the thesis rests on most, or null.

Reply with only this JSON:
{"title":"...","thesis":"...","cites":[],"src":null}`;
  }

  const RUBRIC = `ELENCHUS, daemon of rigor, scores the reasoning from 1 to 5: 1 the parties talk past each other or argue badly; 2 assertion without argument; 3 sound but standard moves; 4 every objection met on its merits; 5 reasoning that would hold up before specialists.
MNEME, daemon of fidelity, scores from 1 to 5 how true each voice is to the passages and positions given above: 1 someone says what that thinker denied; 2 a generic voice; 3 textbook-accurate; 4 argues the way the passages argue; 5 could pass for a lost page, with ground given only where the books leave room.
THAUMA, daemon of wonder, scores novelty from 1 to 5: 1 repeats the ledger; 2 the standard encyclopedia version of this dispute; 3 a familiar move well placed; 4 a connection or distinction most readers of these thinkers would not have made; 5 worth a paper.
A typical competent session scores rigor 3, fidelity 3, wonder 2. Give each score a note of at most 16 words saying what earned or cost it.
"insight": only if wonder is 4 or 5 and rigor is at least 3, state the insight as one sentence of at most 30 words that a reader could carry away, without naming the speakers. Otherwise null. Expect null for most sessions.`;
  const DAEMON_JSON = `"rigor":{"score":3,"note":"..."},"fidelity":{"score":3,"note":"..."},"wonder":{"score":2,"note":"..."},"insight":null`;
  const JUDGE_HEAD = `You are the three daemons who watch over ${HALL}. Each philosopher here is a simulation built from passages of their own books. You did not write what follows. Judge only what is on the page, and judge strictly: most sessions are competent and unremarkable, and saying so is the correct verdict.`;

  function debateCouncilPrompt({ pr, a, b, lines, ledger, motion }) {
    return `${JUDGE_HEAD}

Problem: ${pr.title}. ${pr.q}
${motion ? `\nThis exchange was a trial of an insight from the hall's cabinet: "${motion}"\n` : ''}
${speakerText(a, 'A', pr.id)}

${speakerText(b, 'B', pr.id)}

The ledger for this problem before this exchange:
${ledgerText(ledger)}

The exchange:
${lines.map(l => `${l.w} (${nick(l.w === 'A' ? a : b)}): ${l.t}`).join('\n')}

${RUBRIC}

Then give the verdict for the ledger:
- "agreed": by the end both speakers explicitly accept one specific claim; at least one of them did not accept it when the exchange began; the one who moved was given a reason in the exchange; and accepting it does not quietly drop a position listed above for that speaker.
- "objection": one speaker raised a specific objection and nothing the other said in reply answers it. Put the objector's letter in "by".
- "impasse": anything else. Choose this whenever in doubt, and whenever the claim or objection is already in the ledger in substance.
"resolves": the number of an earlier open objection, only if this exchange actually answered it. "reopens": the number of an earlier standing agreement, only if this exchange gave a reason against it that went unanswered. Otherwise null.
"summary": one sentence of at most 30 words that states the claim, the objection, or the point of deadlock itself, without naming the speakers.
${motion ? `"trial": what happened to the insight on trial: "survives" if the attack was answered, "amended" if it stands only in a narrower form (then put the narrower form, at most 30 words, in "amended"), "broken" if the attack went unanswered.\n` : ''}
Reply with only this JSON:
{${DAEMON_JSON},"verdict":{"kind":"impasse","by":null,"summary":"...","resolves":null,"reopens":null}${motion ? ',"trial":"survives","amended":null' : ''}}`;
  }
  function workCouncilPrompt({ kind, pr, a, b, text, ledger }) {      // kind: 'lecture' | 'book'
    return `${JUDGE_HEAD}

Problem: ${pr.title}. ${pr.q}

${speakerText(a, kind === 'lecture' ? 'A (the lecturer)' : 'A (the author)', pr.id, 4)}
${b ? '\n' + speakerText(b, 'B (the questioner)', pr.id, 2) + '\n' : ''}
The ledger for this problem:
${ledgerText(ledger)}

The ${kind === 'lecture' ? 'lecture, with the question and the answer' : 'new book'}:
${text}

${RUBRIC}

Reply with only this JSON:
{${DAEMON_JSON}}`;
  }

  /* The oracle: the visitor's own question, put to three souls. */
  function oraclePickPrompt(question) {
    return `A visitor to ${HALL} has brought a question to the oracle:

"${question}"

The souls in the hall:
${CAST.map(p => `${p.id}: ${p.name} (${p.dates}). ${p.holds}`).join('\n')}

Choose the three souls whose books bear most directly on this question and who would answer it most differently from one another. Restate the question in at most 25 words as a philosopher would pose it, keeping the visitor's meaning.

Reply with only this JSON:
{"question":"...","souls":["id","id","id"]}`;
  }
  function oracleAnswerPrompt(question, p) {
    return `You are writing one answer for ${HALL}. The oracle has called ${p.name} to answer a visitor's question.

The question: ${question}

${p.name} (${p.dates}). ${p.holds}
${soulText(p, null, 5)}

Write ${nick(p)}'s answer: at most 60 words of plain modern English, in ${nick(p)}'s own way of arguing, from the passages above and positions ${nick(p)} is documented to have held. It must answer the question asked, not a neighbouring one. If one passage above carries the answer, put its id in "src"; otherwise null. Paraphrase, never quote; no quotation marks.

Reply with only this JSON:
{"text":"...","src":null}`;
  }
  function oracleVersePrompt(question, answers) {
    return `You are the oracle of ${HALL}. A visitor asked:

${question}

Three souls answered:
${answers.map(x => `${nick(byId[x.by])}: ${x.text}`).join('\n')}

Give your pronouncement.
- "verse": two short lines in the manner of Delphi: true to what the three said, compact, and open to more than one reading. No rhyme needed. No mention of the three by name.
- "agree": one plain sentence of at most 25 words on what all three accept, or "Nothing." if nothing.
- "split": one plain sentence of at most 30 words on the point where they part.
- "ask": the next question the visitor should ask themselves, at most 20 words.

Reply with only this JSON:
{"verse":"line one\\nline two","agree":"...","split":"...","ask":"..."}`;
  }

  /* ---------- checking what comes back ---------- */
  const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const srcOk = (v, ok) => (typeof v === 'string' && ok.has(v) ? v : null);
  function checkLines(raw, ok) {
    if (!raw || !Array.isArray(raw.lines)) return null;
    const lines = raw.lines.filter(l => l && (l.who === 'A' || l.who === 'B') && str(l.text, 420)).slice(0, 10)
      .map(l => { const o = { w: l.who, t: str(l.text, 420) }, s = srcOk(l.src, ok); if (s) o.src = s; return o; });
    return lines.length < 2 ? null : lines;
  }
  function checkLecture(raw, ok) {
    if (!raw || !Array.isArray(raw.lines) || !str(raw.title, 90) || !str(raw.question, 400) || !raw.answer || !str(raw.answer.text, 500)) return null;
    const lines = raw.lines.filter(l => l && str(l.text, 480)).slice(0, 6).map(l => { const o = { t: str(l.text, 480) }, s = srcOk(l.src, ok); if (s) o.src = s; return o; });
    if (lines.length < 2) return null;
    const ans = { t: str(raw.answer.text, 500) }, s = srcOk(raw.answer.src, ok); if (s) ans.src = s;
    return { title: str(raw.title, 90), lines, q: str(raw.question, 400), a: ans };
  }
  function checkNote(raw) {
    if (!raw || !str(raw.note, 420)) return null;
    return { stance: ['agrees', 'objects', 'extends', 'questions'].includes(raw.stance) ? raw.stance : 'questions', text: str(raw.note, 420) };
  }
  function checkBook(raw, ok, ledger) {
    if (!raw || !str(raw.title, 90) || !str(raw.thesis, 800)) return null;
    const ns = new Set(standingOf(ledger).es.map(e => e.n));
    const o = { title: str(raw.title, 90), thesis: str(raw.thesis, 800), cites: Array.isArray(raw.cites) ? raw.cites.filter(n => Number.isInteger(n) && ns.has(n)).slice(0, 6) : [] };
    const s = srcOk(raw.src, ok); if (s) o.src = s; return o;
  }
  function checkDaemons(raw) {
    if (!raw) return null;
    const out = { d: [], notes: [] };
    for (const k of ['rigor', 'fidelity', 'wonder']) {
      const v = raw[k], sc = v && Number.isFinite(v.score) ? Math.round(v.score) : NaN;
      if (!(sc >= 1 && sc <= 5)) return null;
      out.d.push(sc); out.notes.push(str(v.note, 160) || '');
    }
    // an insight needs the scores the rubric asks for; the daemons cannot wave one through
    out.insight = out.d[2] >= 4 && out.d[0] >= 3 ? str(raw.insight, 300) : null;
    return out;
  }
  function checkCouncil(raw, ledger, motion) {
    const dm = checkDaemons(raw); if (!dm) return null;
    const v = raw.verdict;
    if (!v || !['agreed', 'objection', 'impasse'].includes(v.kind) || !str(v.summary, 320)) return null;
    const st = standingOf(ledger);
    dm.verdict = { kind: v.kind, by: v.by === 'A' || v.by === 'B' ? v.by : null, summary: str(v.summary, 320),
      resolves: Number.isInteger(v.resolves) && st.open.some(e => e.n === v.resolves) ? v.resolves : null,
      reopens: Number.isInteger(v.reopens) && st.agreed.some(e => e.n === v.reopens) ? v.reopens : null };
    if (motion) { dm.trial = ['survives', 'amended', 'broken'].includes(raw.trial) ? raw.trial : 'survives'; dm.amended = dm.trial === 'amended' ? str(raw.amended, 300) : null; }
    return dm;
  }
  function checkOraclePick(raw) {
    if (!raw || !str(raw.question, 300) || !Array.isArray(raw.souls)) return null;
    const ids = [...new Set(raw.souls.filter(id => byId[id]))].slice(0, 3);
    return ids.length < 2 ? null : { question: str(raw.question, 300), souls: ids };
  }
  function checkOracleAnswer(raw, p) {
    if (!raw || !str(raw.text, 600)) return null;
    const o = { by: p.id, text: str(raw.text, 600) }, s = srcOk(raw.src, new Set(passagesFor(p, null, 5).map(x => x.id))); if (s) o.src = s; return o;
  }
  function checkOracleVerse(raw) {
    if (!raw || !str(raw.verse, 300)) return null;
    return { verse: str(raw.verse, 300), agree: str(raw.agree, 300) || '', split: str(raw.split, 300) || '', ask: str(raw.ask, 240) || '' };
  }

  /* ---------- records ---------- */
  function ledgerEntry(ledger, council, a, b, t, m) {
    const cur = JSON.parse(JSON.stringify(ledger || { n: 0, entries: [] })), v = council.verdict;
    cur.n += 1;
    const e = { n: cur.n, k: v.kind, s: v.summary, a: a.id, b: b.id, t, d: council.d };
    if (v.by) e.by = v.by; if (v.resolves) e.res = v.resolves; if (v.reopens) e.reo = v.reopens; if (m) e.m = m;
    cur.entries.push(e);
    while (cur.entries.length > 80) { const i = cur.entries.findIndex(x => x.k === 'impasse'); cur.entries.splice(i < 0 ? 0 : i, 1); }
    return { ledger: cur, entry: e };
  }
  function lectureText(L, a, b) { return `"${L.title}"\n${L.lines.map(l => l.t).join('\n')}\n${nick(b)} asks: ${L.q}\n${nick(a)} answers: ${L.a.t}`; }
  function bookText(B) { return `"${B.title}"\n${B.thesis}`; }
  /* What a trial does to an insight in the cabinet: two survivals temper it; an unanswered attack breaks it. */
  function applyTrial(ins, result, amended, n, t) {
    const o = JSON.parse(JSON.stringify(ins)); o.trials = (o.trials || []).concat([{ n, result, t }]);
    if (result === 'broken') o.state = 'broken';
    else { if (result === 'amended' && amended) o.text = amended; else o.temper = (o.temper || 0) + 1; o.state = (o.temper || 0) >= 2 ? 'tempered' : 'fresh'; }
    return o;
  }

  const api = { init, nick, DAEMONS, get CAST() { return CAST; }, get PROBLEMS() { return PROBLEMS; }, get byId() { return byId; }, get probById() { return probById; }, get passageById() { return passageById; },
    passagesFor, soulText, srcIds, label, standingOf, ledgerText, pickPair, pickLecture, pickReading, pickWriter,
    debatePrompt, lecturePrompt, notePrompt, bookPrompt, debateCouncilPrompt, workCouncilPrompt, oraclePickPrompt, oracleAnswerPrompt, oracleVersePrompt,
    checkLines, checkLecture, checkNote, checkBook, checkDaemons, checkCouncil, checkOraclePick, checkOracleAnswer, checkOracleVerse,
    ledgerEntry, lectureText, bookText, applyTrial };
  return api;
});
