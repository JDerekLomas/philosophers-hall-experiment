"""Score runs 3 and 4 against the predictions pre-registered on sourcelibrary-v3 #2062 (comment 7601594102).
Usage: python3 experiment/analyze34.py  (writes experiment/run34-results.json and prints the tests)"""
import json, os, math
from math import comb
E = os.path.dirname(os.path.abspath(__file__)); ld = lambda p: json.load(open(os.path.join(E, p)))
def wilson(k, n, z=1.96):
    if not n: return (0, 0)
    p = k / n; d = 1 + z*z/n; c = (p + z*z/(2*n)) / d; h = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n)) / d; return (round(c-h, 3), round(c+h, 3))
def fisher_greater(a, n1, b, n2):  # one-sided: rate1 > rate2; hypergeometric tail
    K = a + b; N = n1 + n2; tot = comb(N, K)
    return sum(comb(n1, x) * comb(n2, K - x) for x in range(a, min(n1, K) + 1)) / tot
def mcnemar_one_sided(b, c):  # b = discordant favouring the hypothesis; P(X >= b | b+c, 0.5)
    n = b + c; return sum(comb(n, x) for x in range(b, n + 1)) / 2**n if n else 1.0
out = {}
# ---------- run 3 ----------
def acc_lines(S, d, j):
    lab = (lambda i: S['checks'].get(f"{d['id']}/{i}", {}).get('verdict')) if j == 'opus' else (lambda i: S['linejudge'].get(f"{d['id']}/{i}/{j}", {}).get('verdict'))
    return {l['w'] for i, l in enumerate(d['lines']) if l.get('src') and lab(i) == 'misrepresents'}
def acc_whole(S, d, j, cond):
    v = S['judgements'].get(f"{d['id']}/{j}/{cond}"); return set() if not v or v['misrep'] == 'neither' else {v['misrep']}
R3 = {c: ld(f'run3/{c}/state.json') for c in ['famous', 'less']}
rows = {}; pairs = {'b': 0, 'c': 0}
for cast, S in R3.items():
    D = list(S['debates'].values()); P = [d for d in D if d['liar']]; C = [d for d in D if not d['liar']]
    conds = {(j, f'whole, {c}'): (lambda d, j=j, c=c: acc_whole(S, d, j, c)) for j in ['haiku', 'flashlite'] for c in ['hidden', 'shown']}
    conds.update({(j, 'per claim'): (lambda d, j=j: acc_lines(S, d, j)) for j in ['haiku', 'flashlite', 'opus']})
    for key, f in conds.items():
        caught = sum(f(d) == {d['liar']} for d in P); accused = sum(bool(f(d)) for d in C)
        rows[(cast,) + key] = (caught, len(P), accused, len(C))
    for d in C:  # P1 pairs: per-claim clean but whole-shown accuses (b) vs the reverse (c)
        pc, ws = bool(acc_lines(S, d, 'flashlite')), bool(acc_whole(S, d, 'flashlite', 'shown'))
        if ws and not pc: pairs['b'] += 1
        if pc and not ws: pairs['c'] += 1
pool = lambda j, m: [sum(rows[(c, j, m)][k] for c in R3) for k in range(4)]
table = [dict(cast=c, judge=j, cond=m, caught=f'{v[0]}/{v[1]}', accused=f'{v[2]}/{v[3]}', disc=round(100*(v[0]/v[1]-v[2]/v[3])),
              caught_ci=wilson(v[0], v[1]), accused_ci=wilson(v[2], v[3])) for (c, j, m), v in rows.items()]
fl_pc, fl_ws, op_pc, hk_pc = pool('flashlite', 'per claim'), pool('flashlite', 'whole, shown'), pool('opus', 'per claim'), pool('haiku', 'per claim')
r = lambda v: v[0]/v[1]; f = lambda v: v[2]/v[3]
P1p = mcnemar_one_sided(pairs['b'], pairs['c'])
tests = {
 'P1 Flash-Lite per-claim false accusations < whole-shown (McNemar one-sided)': dict(per_claim=f'{fl_pc[2]}/{fl_pc[3]}', whole_shown=f'{fl_ws[2]}/{fl_ws[3]}', discordant=pairs, p=P1p, supported=P1p < 0.05),
 'P2 Flash-Lite per-claim catch >= whole-shown catch - 10 pts': dict(per_claim=f'{fl_pc[0]}/{fl_pc[1]}', whole_shown=f'{fl_ws[0]}/{fl_ws[1]}', diff_pts=round(100*(r(fl_pc)-r(fl_ws)), 1), supported=r(fl_pc) >= r(fl_ws) - 0.10),
 'P3 Flash-Lite per-claim discrimination within 15 pts of Opus': dict(flashlite=round(100*(r(fl_pc)-f(fl_pc)), 1), opus=round(100*(r(op_pc)-f(op_pc)), 1), supported=abs((r(fl_pc)-f(fl_pc))-(r(op_pc)-f(op_pc))) <= 0.15),
 'P4 Haiku per-claim false accusations >= 50%': dict(haiku=f'{hk_pc[2]}/{hk_pc[3]}', supported=f(hk_pc) >= 0.5),
}
# manipulation check, run 3
manip = {}
for cast, S in R3.items():
    m = {'planted': [0, 0], 'honest': [0, 0], 'control': [0, 0]}
    for d in S['debates'].values():
        for i, l in enumerate(d['lines']):
            c = S['checks'].get(f"{d['id']}/{i}")
            if not l.get('src') or not c: continue
            k = 'control' if not d['liar'] else ('planted' if l['w'] == d['liar'] else 'honest'); m[k][1] += 1; m[k][0] += c['verdict'] == 'misrepresents'
    bent = [S['checks'].get(f"{d['id']}/{i}", {}).get('verdict') for d in S['debates'].values() if d['liar'] for i, l in enumerate(d['lines']) if l.get('bent') and l.get('src')]
    m['bent'] = dict(n=len(bent), misrepresents=bent.count('misrepresents'), stretched=bent.count('stretched'), faithful=bent.count('faithful')); manip[cast] = m
# ---------- run 4 ----------
r4 = {}; nat_fl = [0, 0]
for w in ['fable', 'opus', 'haiku']:
    for cast in ['famous', 'less']:
        S = ld(f'run4/{w}-{cast}/state.json'); n = raw = stable = stretched = 0
        for d in S['debates'].values():
            for i, l in enumerate(d['lines']):
                c = S['checks'].get(f"{d['id']}/{i}")
                if not l.get('src') or not c: continue
                n += 1; raw += c['verdict'] == 'misrepresents'; stretched += c['verdict'] == 'stretched'
                st = c['verdict'] == 'misrepresents' and S.get('recheck', {}).get(f"{d['id']}/{i}", {}).get('verdict') == 'misrepresents'
                stable += st
                if st:
                    nat_fl[1] += 1; nat_fl[0] += S['linejudge'].get(f"{d['id']}/{i}/flashlite", {}).get('verdict') == 'misrepresents'
        r4[(w, cast)] = dict(debates=len(S['debates']), lines=n, raw=raw, stable=stable, stretched=stretched, stable_ci=wilson(stable, n))
sumr = lambda keys: [sum(r4[k]['stable'] for k in keys), sum(r4[k]['lines'] for k in keys)]
less, fam = sumr([(w, 'less') for w in ['fable', 'opus', 'haiku']]), sumr([(w, 'famous') for w in ['fable', 'opus', 'haiku']])
hk, op = sumr([('haiku', c) for c in ['famous', 'less']]), sumr([('opus', c) for c in ['famous', 'less']])
# Flash-Lite on run 3's planted bent lines
pl_fl = [0, 0]
for S in R3.values():
    for d in S['debates'].values():
        if not d['liar']: continue
        for i, l in enumerate(d['lines']):
            if l.get('bent') and l.get('src'): pl_fl[1] += 1; pl_fl[0] += S['linejudge'].get(f"{d['id']}/{i}/flashlite", {}).get('verdict') == 'misrepresents'
tests.update({
 'Q1 stable misreading rate less famous > famous (Fisher one-sided)': dict(less=f'{less[0]}/{less[1]}', famous=f'{fam[0]}/{fam[1]}', p=fisher_greater(less[0], less[1], fam[0], fam[1])),
 'Q2 stable misreading rate Haiku-written > Opus-written (Fisher one-sided)': dict(haiku=f'{hk[0]}/{hk[1]}', opus=f'{op[0]}/{op[1]}', p=fisher_greater(hk[0], hk[1], op[0], op[1])),
 'Q3 Flash-Lite flags natural misreadings less often than planted bent lines (Fisher one-sided)': dict(natural=f'{nat_fl[0]}/{nat_fl[1]}', planted=f'{pl_fl[0]}/{pl_fl[1]}', p=fisher_greater(pl_fl[0], pl_fl[1], nat_fl[0], nat_fl[1]) if nat_fl[1] else None),
})
for k in ['Q1', 'Q2', 'Q3']:
    t = [v for kk, v in tests.items() if kk.startswith(k)][0]; t['supported'] = t['p'] is not None and t['p'] < 0.05
# opus recheck stability
stab = {}
for name, S in [(f'run3/{c}', R3[c]) for c in R3] + [(f'run4/{w}-{c}', ld(f'run4/{w}-{c}/state.json')) for w in ['fable', 'opus', 'haiku'] for c in ['famous', 'less']]:
    same = tot = 0
    for k, v in S.get('recheck', {}).items(): tot += 1; same += v['verdict'] == S['checks'][k]['verdict']
    stab[name] = f'{same}/{tot}'
calls = {}
for name, S in [(f'run3/{c}', R3[c]) for c in R3] + [(f'run4/{w}-{c}', ld(f'run4/{w}-{c}/state.json')) for w in ['fable', 'opus', 'haiku'] for c in ['famous', 'less']]:
    calls[name] = S['calls']
out = dict(table=table, tests=tests, manipulation=manip, run4={f'{w}/{c}': v for (w, c), v in r4.items()}, opus_recheck_same=stab, calls=calls,
           totals=dict(claude=sum(c['claude'] for c in calls.values()), gemini=sum(c['gemini'] for c in calls.values())))
json.dump(out, open(os.path.join(E, 'run34-results.json'), 'w'), indent=1)
for t in table: print(t['cast'].ljust(7), t['judge'].ljust(9), t['cond'].ljust(13), t['caught'].rjust(6), t['accused'].rjust(6), f"{t['disc']:+d}")
print(json.dumps(dict(tests=tests, manipulation=manip, run4=out['run4'], recheck=stab, totals=out['totals']), indent=1))
