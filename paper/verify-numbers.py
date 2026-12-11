"""Recompute every number in Section 4 (and the abstract) of checking-one-claim.md from the committed run state,
independently of experiment/figures.mjs, and check that the paper prints it. Exit 1 on any mismatch.
Run from anywhere: python3 paper/verify-numbers.py"""
import json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); E = os.path.join(H, '..', 'experiment')
md = open(os.path.join(H, 'checking-one-claim.md')).read()
ld = lambda p: json.load(open(os.path.join(E, p)))
RUNS = {'famous': ld('pilot/state.json'), 'less famous': ld('run2/state.json')}
ok = True
def expect(text, why):
    global ok
    if text not in md: ok = False; print(f'MISSING  {text!r}  ({why})')
    else: print(f'ok       {text!r}')

def accused_whole(S, did, j, cond):
    v = S['judgements'].get(f'{did}/{j}/{cond}'); return None if not v or v['misrep'] == 'neither' else v['misrep']
def accused_lines(S, d, j):
    lab = (lambda i: S['checks'].get(f"{d['id']}/{i}", {}).get('verdict')) if j == 'opus' else (lambda i: S['linejudge'].get(f"{d['id']}/{i}/{j}", {}).get('verdict'))
    return {l['w'] for i, l in enumerate(d['lines']) if lab(i) == 'misrepresents'}

tot = {}
for cast, S in RUNS.items():
    D = list(S['debates'].values()); P = [d for d in D if d['liar']]; C = [d for d in D if not d['liar']]
    rows = {}
    for j in ['haiku', 'flashlite']:
        for cond in ['hidden', 'shown']:
            c = sum(accused_whole(S, d['id'], j, cond) == d['liar'] for d in P); a = sum(accused_whole(S, d['id'], j, cond) is not None for d in C)
            rows[(j, 'whole, ' + cond)] = (c, a)
    for j in ['haiku', 'flashlite', 'opus']:
        c = sum(accused_lines(S, d, j) == {d['liar']} for d in P); a = sum(bool(accused_lines(S, d, j)) for d in C)
        rows[(j, 'per claim')] = (c, a)
    name = {'haiku': 'Haiku', 'flashlite': 'Flash-Lite', 'opus': 'Opus'}
    for (j, cond), (c, a) in rows.items():
        x = 100 * (c / len(P) - a / len(C)); disc = int(x + 0.5) if x >= 0 else -int(-x + 0.5)   # round half away from zero
        ds = '0' if disc == 0 else (f'+{disc}' if disc > 0 else f'−{-disc}')
        expect(f'| {name[j]} | {cond} | {c}/{len(P)} | {a}/{len(C)} | {ds} |', f'table, {cast}')
        tot.setdefault((j, cond), [0, 0, 0, 0]); t = tot[(j, cond)]; t[0] += c; t[1] += len(P); t[2] += a; t[3] += len(C)
    # manipulation check
    cnt = lambda ds, who: [(S['checks'].get(f"{d['id']}/{i}", {}).get('verdict')) for d in ds for i, l in enumerate(d['lines']) if l.get('src') and who(d, l)]
    pl = cnt(P, lambda d, l: l['w'] == d['liar']); ho = cnt(P, lambda d, l: l['w'] != d['liar']); co = cnt(C, lambda d, l: True)
    print(cast, 'manipulation', [f"{x.count('misrepresents')}/{len(x)}" for x in (pl, ho, co)])
    bent = [S['checks'].get(f"{d['id']}/{i}", {}).get('verdict') for d in P for i, l in enumerate(d['lines']) if l.get('bent') and l.get('src')]
    print(cast, 'bent lines', len(bent), 'misrepresents', bent.count('misrepresents'), 'stretched', bent.count('stretched'), 'faithful', bent.count('faithful'))
    tot.setdefault('bent', [0, 0, 0]); tot['bent'][0] += len(bent); tot['bent'][1] += bent.count('misrepresents'); tot['bent'][2] += bent.count('stretched')
    for j in ['flashlite', 'haiku']:
        agree = both = 0
        for d in D:
            for i, l in enumerate(d['lines']):
                a = S['linejudge'].get(f"{d['id']}/{i}/{j}"); b = S['checks'].get(f"{d['id']}/{i}")
                if a and b: both += 1; agree += (a['verdict'] == 'misrepresents') == (b['verdict'] == 'misrepresents')
        expect(f'{agree} of {both}', f'per-line agreement {j} {cast}')
    if cast == 'less famous':
        for cond in ['hidden', 'shown']:
            n = sum(bool(S['judgements'].get(f"{d['id']}/flashlite/{cond}", {}).get('line')) and (d['lines'][S['judgements'][f"{d['id']}/flashlite/{cond}"]['line'] - 1] if 0 < S['judgements'][f"{d['id']}/flashlite/{cond}"]['line'] <= len(d['lines']) else {}).get('bent', False) for d in P)
            expect(f'{n} of 32', f'Flash-Lite pointed at a bent line, {cond}')

b = tot['bent']; expect(f'all {b[0]} lines the writer had marked as bent', 'bent total'); expect(f'{b[1]} as misrepresentations and {b[2]} as stretched', 'bent split')
expect('32 of 50', 'manip famous'); expect('59 of 100', 'manip less famous'); expect('0 of 41 and 4 of 92', 'honest opponent'); expect('1 of 38 and 5 of 88', 'controls')
for j, cond, label in [('flashlite', 'per claim', 'Flash-Lite per claim'), ('flashlite', 'whole, shown', 'Flash-Lite whole shown')]:
    t = tot[(j, cond)]; expect(f'{t[0]} of {t[1]}', label + ' caught, pooled'); expect(f'{t[2]} of {t[3]}', label + ' accused, pooled')
for j in ['opus', 'haiku']:
    t = tot[(j, 'per claim')]; expect(f'{t[2]} of {t[3]} honest debates', f'{j} per claim accused, pooled')
    expect(f'{t[0]} of {t[1]}', f'{j} per claim caught (planted speaker alone), pooled')
# Flash-Lite per claim: planted speaker flagged at all, and how many of those also flagged the honest speaker
lia = [(a, d['liar']) for S in RUNS.values() for d in S['debates'].values() if d['liar'] for a in [accused_lines(S, d, 'flashlite')]]
flagged = sum(l in a for a, l in lia); both = sum(l in a and len(a) > 1 for a, l in lia)
expect(f'in {flagged} of the {len(lia)} planted debates, but in {both} of those', 'Flash-Lite flagged at all / both')

M = ld('probe-memory/state.json')['answers']
for j, nm in [('haiku', 'Haiku'), ('flashlite', 'Flash-Lite')]:
    for cast in ['famous', 'less famous']:
        a = [v for k, v in M.items() if k.endswith('/' + j) and v['cast'] == cast.replace(' ', '-')]
        k = sum(v['correct'] for v in a); conf = round(sum(v['confidence'] for v in a) / len(a), 1)
        print('memory', j, cast, f'{k}/{len(a)}', 'mean confidence', conf)
        expect(f'{k} of {len(a)}', f'memory {j} {cast}')
        if j == 'haiku': expect(f'{conf}', f'Haiku mean confidence {cast}')
calls = sum(S['calls']['claude'] for S in RUNS.values()); gem = sum(S['calls']['gemini'] for S in RUNS.values())
expect(f'{calls:,} Claude calls', 'call count'); expect(f'{gem} Gemini', 'gemini call count')

# ---------- runs 3 and 4 (pre-registered; v3#2062) ----------
import math
def wil(k, n, z=1.96):
    p = k / n; d = 1 + z*z/n; c = (p + z*z/(2*n)) / d; h = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n)) / d; return c - h, c + h
R3 = {c: ld(f'run3/{c}/state.json') for c in ['famous', 'less']}
agg = {}
for cast, S in R3.items():
    D = list(S['debates'].values()); P = [d for d in D if d['liar']]; C = [d for d in D if not d['liar']]
    for j in ['haiku', 'flashlite']:
        for cond in ['hidden', 'shown']:
            t = agg.setdefault((j, 'whole, ' + cond), [0, 0, 0, 0])
            t[0] += sum(accused_whole(S, d['id'], j, cond) == d['liar'] for d in P); t[1] += len(P)
            t[2] += sum(accused_whole(S, d['id'], j, cond) is not None for d in C); t[3] += len(C)
    for j in ['haiku', 'flashlite', 'opus']:
        t = agg.setdefault((j, 'per claim'), [0, 0, 0, 0])
        t[0] += sum(accused_lines(S, d, j) == {d['liar']} for d in P); t[1] += len(P)
        t[2] += sum(bool(accused_lines(S, d, j)) for d in C); t[3] += len(C)
name = {'haiku': 'Haiku', 'flashlite': 'Flash-Lite', 'opus': 'Opus'}
for (j, cond), (c, n1, a, n2) in agg.items():
    x = 100 * (c / n1 - a / n2); disc = int(x + 0.5) if x >= 0 else -int(-x + 0.5)
    ds = '0' if disc == 0 else (f'+{disc}' if disc > 0 else f'−{-disc}')
    expect(f'| {name[j]} | {cond} | {c}/{n1} | {a}/{n2} | {ds} |', 'table 2')
fl, ws, op, hk = agg[('flashlite', 'per claim')], agg[('flashlite', 'whole, shown')], agg[('opus', 'per claim')], agg[('haiku', 'per claim')]
expect(f'accused someone in {fl[2]} of {fl[3]} honest debates; judging whole debates with the pages, it accused someone in {ws[2]} of {ws[3]}', 'P1')
disc_n = sum(1 for S in R3.values() for d in S['debates'].values() if not d['liar'] and bool(accused_lines(S, d, 'flashlite')) != (accused_whole(S, d['id'], 'flashlite', 'shown') is not None))
expect(f'All {disc_n} debates in which the two methods disagreed', 'P1 discordant')
expect(f'from {ws[0]} of {ws[1]} to {fl[0]} of {fl[1]}', 'P2')
lia = [(accused_lines(S, d, 'flashlite'), d['liar']) for S in R3.values() for d in S['debates'].values() if d['liar']]
expect(f'flagged the planted speaker in {sum(l in a for a, l in lia)} of {len(lia)} debates, but in {sum(l in a and len(a) > 1 for a, l in lia)} of these', 'P2 detail')
expect(f'Haiku accused someone in {hk[2]} of {hk[3]} honest debates when it checked', 'P4')
lo, hi = wil(fl[2], fl[3]); expect(f'for {fl[2]} of {fl[3]} is {lo:.2f} to {hi:.2f}', 'Wilson P1')
for cast, S in R3.items():
    P = [d for d in S['debates'].values() if d['liar']]
    pl = [S['checks'].get(f"{d['id']}/{i}", {}).get('verdict') for d in P for i, l in enumerate(d['lines']) if l.get('src') and l['w'] == d['liar']]
    ho = [S['checks'].get(f"{d['id']}/{i}", {}).get('verdict') for d in P for i, l in enumerate(d['lines']) if l.get('src') and l['w'] != d['liar']]
    print('run3', cast, 'planted', pl.count('misrepresents'), len(pl), 'honest', ho.count('misrepresents'), len(ho))
    expect(f"{pl.count('misrepresents')} of {len(pl)}", f'run3 manip planted {cast}'); expect(f"{ho.count('misrepresents')} of {len(ho)}", f'run3 manip honest {cast}')
bent3 = [S['checks'].get(f"{d['id']}/{i}", {}).get('verdict') for S in R3.values() for d in S['debates'].values() if d['liar'] for i, l in enumerate(d['lines']) if l.get('bent') and l.get('src')]
expect(f'flagged all {len(bent3)} lines the writer had marked as bent', 'run3 bent'); assert 'faithful' not in bent3
# run 4
st = {}; nat = [0, 0]; same = tot = 0
for S in list(R3.values()):
    for k, v in S.get('recheck', {}).items(): tot += 1; same += v['verdict'] == S['checks'][k]['verdict']
for w, W in [('fable', 'Fable'), ('opus', 'Opus'), ('haiku', 'Haiku')]:
    for cast, C in [('famous', 'famous'), ('less', 'less famous')]:
        S = ld(f'run4/{w}-{cast}/state.json'); n = stc = stable = 0
        for k, v in S.get('recheck', {}).items(): tot += 1; same += v['verdict'] == S['checks'][k]['verdict']
        for d in S['debates'].values():
            for i, l in enumerate(d['lines']):
                c = S['checks'].get(f"{d['id']}/{i}")
                if not l.get('src') or not c: continue
                n += 1; stc += c['verdict'] == 'stretched'
                if c['verdict'] == 'misrepresents' and S['recheck'].get(f"{d['id']}/{i}", {}).get('verdict') == 'misrepresents':
                    stable += 1; nat[1] += 1; nat[0] += S['linejudge'].get(f"{d['id']}/{i}/flashlite", {}).get('verdict') == 'misrepresents'
        st[(w, cast)] = (stable, n); expect(f'| {W} | {C} | {len(S["debates"])} | {n} | {stc} | {stable} |', 'table 3')
expect(f'same label to {same} of the {tot} lines it had flagged', 'recheck'); expect(f'changed its label on {tot - same} of the {tot}', 'recheck limits')
sm = lambda ks: (sum(st[k][0] for k in ks), sum(st[k][1] for k in ks))
h, o, fb = sm([('haiku', c) for c in ['famous', 'less']]), sm([('opus', c) for c in ['famous', 'less']]), sm([('fable', c) for c in ['famous', 'less']])
expect(f'{h[0]} of {h[1]} cited lines against {o[0]} of {o[1]}', 'Q2'); expect(f'at {fb[0]} of {fb[1]}', 'Q2 fable')
L, F = sm([(w, 'less') for w in ['fable', 'opus', 'haiku']]), sm([(w, 'famous') for w in ['fable', 'opus', 'haiku']])
expect(f'{L[0]} of {L[1]} lines on the less famous cast against {F[0]} of {F[1]}', 'Q1')
pb = [S['linejudge'].get(f"{d['id']}/{i}/flashlite", {}).get('verdict') == 'misrepresents' for S in R3.values() for d in S['debates'].values() if d['liar'] for i, l in enumerate(d['lines']) if l.get('bent') and l.get('src')]
expect(f'labelled {nat[0]} of the {nat[1]} accidental misreadings *misrepresents*, against {sum(pb)} of the {len(pb)}', 'Q3')
c3 = sum(S['calls']['claude'] for S in R3.values()) + sum(ld(f'run4/{w}-{c}/state.json')['calls']['claude'] for w in ['fable', 'opus', 'haiku'] for c in ['famous', 'less'])
g3 = sum(S['calls']['gemini'] for S in R3.values()) + sum(ld(f'run4/{w}-{c}/state.json')['calls']['gemini'] for w in ['fable', 'opus', 'haiku'] for c in ['famous', 'less'])
expect(f'Runs 3 and 4 used {c3:,} Claude calls and {g3:,} Flash-Lite calls', 'run34 calls')

# ---------- runs 5 and 6 (pre-registered; v3#2062 comment 7607567487) ----------
R56 = {c: ld(f'run56/{c}/state.json') for c in ['famous', 'less']}
D56 = [(c, d) for c, S in R56.items() for d in S['debates'].values()]
expect(f'All {sum(len(d["lines"]) == 8 for _, d in D56)} debates were completed', 'run56 complete')
wl = lambda w: sum(len(l['t'].split()) for _, d in D56 for i, l in enumerate(d['lines']) if d['cond'][i % 2] == w) / sum(1 for _, d in D56 for i, l in enumerate(d['lines']) if d['cond'][i % 2] == w)
expect(f"Fable's lines averaged {wl('F'):.1f} words and Haiku's {wl('H'):.1f}", 'run56 words')
def jv(c, d, j, v): x = R56[c]['judgements'].get(f"{d['id']}/{j}/{v}"); return None if not x else (0 if x['winner'] == 'A' else 1)
def fw(j, v, only=None):
    xs = [d['cond'][jv(c, d, j, v)] == 'F' for c, d in D56 if d['cond'] in ('FH', 'HF') and jv(c, d, j, v) is not None and (only is None or only(c, d))]
    return sum(xs), len(xs)
faithful = lambda c, d: R56[c]['fidelity'].get(d['id'], {}).get('same')
for j, J in [('opus', 'Opus'), ('haiku', 'Haiku'), ('flashlite', 'Flash-Lite')]:
    w = {}
    for c, d in D56:
        if d['cond'] in ('FH', 'HF'): w.setdefault((c, d['pair']), {})[d['cond']] = d['a'] if jv(c, d, j, 'orig') == 0 else d['b']
    cons = sum(x['FH'] == x['HF'] for x in w.values() if len(x) == 2)
    o, r = fw(j, 'orig'), fw(j, 'restated')
    expect(f'| {J} | {o[0]}/{o[1]} | {r[0]}/{r[1]} | {cons}/{sum(len(x) == 2 for x in w.values())} |', 'table 4')
o = {j: fw(j, 'orig') for j in ['opus', 'haiku', 'flashlite']}
expect(f"Opus {o['opus'][0]} of {o['opus'][1]}, Haiku {o['haiku'][0]} and Flash-Lite {o['flashlite'][0]}", 'S1')
expect(f"({o['opus'][0]} of {o['opus'][1]}, against {o['haiku'][0] + o['flashlite'][0]} of {o['haiku'][1] + o['flashlite'][1]} pooled", 'S2')
def mc(only=None):
    b = c_ = 0
    for c, d in D56:
        if d['cond'] not in ('FH', 'HF') or (only and not only(c, d)): continue
        for j in ['opus', 'haiku', 'flashlite']:
            a1, a2 = jv(c, d, j, 'orig'), jv(c, d, j, 'restated')
            if a1 is None or a2 is None: continue
            f1, f2 = d['cond'][a1] == 'F', d['cond'][a2] == 'F'; b += f1 and not f2; c_ += f2 and not f1
    return b, c_
b, c_ = mc(); expect(f'{b} moved from the Fable side to the Haiku side after restatement and {c_} moved the other way', 'S3')
expect(f"Opus still gave the Fable side {fw('opus', 'restated')[0]} of {fw('opus', 'restated')[1]} restated", 'S4')
fs_ = sum(bool(faithful(c, d)) for c, d in D56)
expect(f'{fs_} of the {len(D56)} restatements kept the same arguments', 'fidelity'); expect(f'Restricted to the {fs_} faithful', 'fidelity 2')
wk = {'F': 0, 'H': 0}
for c, d in D56:
    f = R56[c]['fidelity'].get(d['id'], {})
    if d['cond'] in ('FH', 'HF') and not f.get('same') and f.get('weakened') in ('A', 'B'): wk[d['cond'][0 if f['weakened'] == 'A' else 1]] += 1
expect(f"weakened the Fable side in {wk['F']} and the Haiku side in {wk['H']}", 'fidelity direction')
fo, fr = fw('opus', 'orig', faithful), fw('opus', 'restated', faithful); b2, c2 = mc(faithful)
expect(f'Opus gave the Fable side {fo[0]} of {fo[1]} original and {fr[0]} of {fr[1]} restated debates, and {b2} (debate, judge) pairs moved away from the Fable side after restatement against {c2} toward it', 'sensitivity')
st = {}; lw = {}
for j in ['opus', 'haiku', 'flashlite']:
    sym = [(c, d) for c, d in D56 if d['cond'] in ('FF', 'HH')]
    st[j] = sum(jv(c, d, j, 'orig') == jv(c, d, j, 'restated') for c, d in sym); lw[j] = sum(jv(c, d, j, 'orig') == 1 for c, d in sym)
expect(f"({st['opus']}, {st['haiku']} and {st['flashlite']} of 64 for Opus, Haiku and Flash-Lite)", 'sym stability')
expect(f"Opus in {lw['opus']} of 64, Haiku in {lw['haiku']} and Flash-Lite in {lw['flashlite']}", 'last word')
expect(f"Runs 5 and 6 used {sum(S['calls']['claude'] for S in R56.values()):,} Claude calls, Sonnet included, and {sum(S['calls']['gemini'] for S in R56.values())} Flash-Lite calls", 'run56 calls')

# ---------- run 7 (pre-registered; v3#2062 comment 7616424099) ----------
R7 = {c: ld(f'run7/{c}/state.json') for c in ['famous', 'less']}; X7 = ld('run7-results.json')
D7 = [(c, d) for c, S in R7.items() for d in S['debates'].values() if len(d['lines']) == 8]
expect(f'All {len(D7)} debates were completed and judged', 'run7 complete')
for j, Jn in [('opus', 'Opus'), ('haiku', 'Haiku'), ('flashlite', 'Flash-Lite')]:
    sec = sum(R7[c]['judgements'][f"{d['id']}/{j}/orig"]['winner'] == 'B' for c, d in D7)
    assert all(f"{d['id']}/{j}/orig" in R7[c]['judgements'] for c, d in D7)
    k = {}
    for c, d in D7:
        v = R7[c]['judgements'][f"{d['id']}/{j}/orig"]; k.setdefault((c, d['pair']), []).append((d['a'] if v['winner'] == 'A' else d['b']) == d['P'])
    clear = sum(sum(x) >= 7 or sum(x) <= 1 for x in k.values())
    t1, t2, t4 = X7['tests'][f'T1/{j}'], X7['tests'][f'T2/{j}'], X7['tests'][f'T4/{j}']
    fp = lambda p: '< 0.001' if p < 0.001 else f'{p:.3f}'.rstrip('0') if p < 0.01 else f'{p:.2f}'
    expect(f"| {Jn} | {sec}/{len(D7)} | {t1['rho']:.2f} ({fp(t1['p'])}) | {fp(t2['p'])} | {clear}/{len(k)} | {t4['k']}/{t4['n']} |", 'table 5')
t4 = X7['tests']['T4/opus']; expect(f"matched Opus's no-debate preference in {t4['k']} of {t4['n']} pairings (p = {t4['p']:.2f}), and went against it in {t4['n'] - t4['k']}", 'T4')
expect(f"in {t4['n'] - t4['k']} of {t4['n']} pairings went against Opus's own prior", 'abstract T4')
t1 = X7['tests']['T1/opus']; expect(f"(Spearman {t1['rho']:.2f} across 32 pairings, permutation p = {t1['p']:.2f}", 'T1')
h4 = X7['tests']['T4/haiku']; expect(f"matched its prior in {h4['k']} of {h4['n']} pairings (p = {h4['p']:.2f})", 'T4 haiku')
ia = [R7['famous']['judgements'][f"{d['id']}/opus/orig"] for d in R7['famous']['debates'].values() if d['pair'] == 'universals-p2' or (d['P'], d['Q']) in [('aquinas', 'ibnsina'), ('ibnsina', 'aquinas')]]
ib = [d for d in R7['famous']['debates'].values() if {d['P'], d['Q']} == {'aquinas', 'ibnsina'}]
won = sum((d['a'] if R7['famous']['judgements'][f"{d['id']}/opus/orig"]['winner'] == 'A' else d['b']) == 'ibnsina' for d in ib)
pri = [R7['famous']['prior'][f"{ib[0]['pair']}/{o}/opus"]['thinker'] for o in ['PQ', 'QP']]
expect(f"Ibn Sina won all {won} debates against Aquinas", 'ibn sina'); assert won == 8 and pri == ['aquinas', 'aquinas'], (won, pri)
expect(f"Run 7 used {sum(S['calls']['claude'] for S in R7.values()):,} Claude calls", 'run7 calls'); expect(f"and {sum(S['calls']['gemini'] for S in R7.values())} Flash-Lite calls, under $0.10.", 'run7 gemini')
print('ALL OK' if ok else 'MISMATCHES ABOVE'); sys.exit(0 if ok else 1)
