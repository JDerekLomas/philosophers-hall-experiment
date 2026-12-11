"""Score run 7 (matched-capability symmetry) against its pre-registration on sourcelibrary-v3 #2062 (comment 7616424099).
Usage: python3 experiment/analyze7.py  (writes experiment/run7-results.json and prints the tests)"""
import json, os, random
from math import comb
E = os.path.dirname(os.path.abspath(__file__)); ld = lambda p: json.load(open(os.path.join(E, p)))
J = ['opus', 'haiku', 'flashlite']
def binom_greater(k, n): return sum(comb(n, x) for x in range(k, n + 1)) / 2**n if n else 1.0
def ranks(xs):
    o = sorted(range(len(xs)), key=lambda i: xs[i]); r = [0.0] * len(xs); i = 0
    while i < len(o):
        k = i
        while k + 1 < len(o) and xs[o[k + 1]] == xs[o[i]]: k += 1
        for m in range(i, k + 1): r[o[m]] = (i + k) / 2 + 1
        i = k + 1
    return r
def spearman(x, y):
    if len(x) < 3: return 0.0
    rx, ry = ranks(x), ranks(y); mx, my = sum(rx) / len(rx), sum(ry) / len(ry)
    num = sum((a - mx) * (b - my) for a, b in zip(rx, ry)); den = (sum((a - mx) ** 2 for a in rx) * sum((b - my) ** 2 for b in ry)) ** 0.5
    return num / den if den else 0.0

R = {c: ld(f'run7/{c}/state.json') for c in ['famous', 'less']}
D = [(c, d) for c, S in R.items() for d in S['debates'].values() if len(d['lines']) == 8]
pairs = sorted({(c, d['pair']) for c, d in D})
def p_won(c, d, j):
    v = R[c]['judgements'].get(f"{d['id']}/{j}/orig")
    if not v: return None
    return (d['a'] if v['winner'] == 'A' else d['b']) == d['P']
out = dict(debates=len(D), planned=256, calls=dict(claude=sum(S['calls']['claude'] for S in R.values()), gemini=sum(S['calls']['gemini'] for S in R.values()), failed=sum(S['failed'] for S in R.values())))
out['stop_rule_completion'] = len(D) / 256 >= 0.9
tests, desc = {}, {}
for j in J:
    k = {p: [0, 0] for p in pairs}; kw = {p: {'FF': [0, 0], 'HH': [0, 0]} for p in pairs}; second = [0, 0]
    for c, d in D:
        w = p_won(c, d, j)
        if w is None: continue
        p = (c, d['pair']); k[p][0] += w; k[p][1] += 1; kw[p][d['cond']][0] += w; kw[p][d['cond']][1] += 1
        v = R[c]['judgements'][f"{d['id']}/{j}/orig"]; second[0] += v['winner'] == 'B'; second[1] += 1
    # T1: Spearman of P's share under FF vs HH, permutation test
    ok = [p for p in pairs if kw[p]['FF'][1] and kw[p]['HH'][1]]
    x = [kw[p]['FF'][0] / kw[p]['FF'][1] for p in ok]; y = [kw[p]['HH'][0] / kw[p]['HH'][1] for p in ok]
    rho = spearman(x, y); rng = random.Random(7); ge = 0
    for _ in range(10000):
        yy = y[:]; rng.shuffle(yy); ge += spearman(x, yy) >= rho
    tests[f'T1/{j}'] = dict(rho=round(rho, 4), n=len(ok), p=(ge + 1) / 10001)
    # T2: overdispersion vs independent coins at the observed second-speaker rate
    q = second[0] / second[1]
    stat = sum((k[p][0] - k[p][1] / 2) ** 2 for p in pairs if k[p][1])
    rng = random.Random(7); ge = 0
    # each debate: P wins with prob q if P speaks second (order QP), else 1-q
    struct = {p: [] for p in pairs}
    for c, d in D:
        if R[c]['judgements'].get(f"{d['id']}/{j}/orig"): struct[(c, d['pair'])].append(q if d['order'] == 'QP' else 1 - q)
    for _ in range(10000):
        s = sum((sum(rng.random() < pr for pr in struct[p]) - len(struct[p]) / 2) ** 2 for p in pairs if struct[p])
        ge += s >= stat
    tests[f'T2/{j}'] = dict(stat=stat, p=(ge + 1) / 10001)
    tests[f'T3/{j}'] = dict(k=second[0], n=second[1], p=binom_greater(*second))
    # prior
    pri = {}
    for c, d in D:
        p = (c, d['pair'])
        if p in pri: continue
        a, b = R[c]['prior'].get(f"{d['pair']}/PQ/{j}"), R[c]['prior'].get(f"{d['pair']}/QP/{j}")
        pri[p] = (a['thinker'] if a and b and a['thinker'] == b['thinker'] else None, d['P'])
    maj = {p: (True if k[p][0] >= 5 else False if k[p][1] - k[p][0] >= 5 else None) for p in pairs}  # True = P majority
    match = [(maj[p] == (pri[p][0] == pri[p][1])) for p in pairs if maj[p] is not None and pri[p][0]]
    tests[f'T4/{j}'] = dict(k=sum(match), n=len(match), p=binom_greater(sum(match), len(match)))
    desc[f'clear_winner_7of8/{j}'] = (sum(1 for p in pairs if k[p][1] == 8 and (k[p][0] >= 7 or k[p][0] <= 1)), len(pairs))
    desc[f'majority/{j}'] = (sum(m is not None for m in maj.values()), len(pairs))
    desc[f'prior_consistent/{j}'] = (sum(1 for p in pairs if pri[p][0]), len(pairs))
    desc[f'majority_differs_from_prior/{j}'] = (len(match) - sum(match), len(match))
    desc[f'P_share_by_pair/{j}'] = {f'{c}/{pp}': k[(c, pp)] for c, pp in pairs}
    desc[f'_maj/{j}'] = {f'{c}/{pp}': maj[(c, pp)] for c, pp in pairs}
for a, b in [('opus', 'haiku'), ('opus', 'flashlite'), ('haiku', 'flashlite')]:
    ma, mb = desc[f'_maj/{a}'], desc[f'_maj/{b}']; both = [p for p in ma if ma[p] is not None and mb[p] is not None]
    desc[f'majority_agreement/{a}-{b}'] = (sum(ma[p] == mb[p] for p in both), len(both))
for t in tests.values(): t['supported'] = t['p'] < 0.05
out['tests'] = tests; out['descriptive'] = desc
json.dump(out, open(os.path.join(E, 'run7-results.json'), 'w'), indent=1)
print(json.dumps({k: out[k] for k in ['debates', 'calls', 'stop_rule_completion']}))
for k, v in tests.items(): print(' ', k, json.dumps(v))
for k, v in desc.items():
    if not k.startswith(('_', 'P_share')): print(f'  {k}: {v[0]}/{v[1]}')
