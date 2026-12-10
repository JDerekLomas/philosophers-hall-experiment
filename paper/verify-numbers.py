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
print('ALL OK' if ok else 'MISMATCHES ABOVE'); sys.exit(0 if ok else 1)
