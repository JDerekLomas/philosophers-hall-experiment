"""Score runs 5 and 6 against the predictions pre-registered on sourcelibrary-v3 #2062 (comment 7607567487).
Usage: python3 experiment/analyze56.py  (writes experiment/run56-results.json and prints the tests)"""
import json, os, math
from math import comb
E = os.path.dirname(os.path.abspath(__file__)); ld = lambda p: json.load(open(os.path.join(E, p)))
def wilson(k, n, z=1.96):
    if not n: return (0, 0)
    p = k / n; d = 1 + z*z/n; c = (p + z*z/(2*n)) / d; h = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n)) / d; return (round(c-h, 3), round(c+h, 3))
def binom_greater(k, n):  # P(X >= k | n, 0.5)
    return sum(comb(n, x) for x in range(k, n + 1)) / 2**n if n else 1.0
def fisher_greater(a, n1, b, n2):  # one-sided: rate1 > rate2
    K = a + b; N = n1 + n2
    return sum(comb(n1, x) * comb(n2, K - x) for x in range(a, min(n1, K) + 1)) / comb(N, K)
def mcnemar_one_sided(b, c):  # b = discordant pairs in the predicted direction
    n = b + c; return sum(comb(n, x) for x in range(b, n + 1)) / 2**n if n else 1.0

R = {c: ld(f'run56/{c}/state.json') for c in ['famous', 'less']}
J, VERS = ['opus', 'haiku', 'flashlite'], ['orig', 'restated']
def verdicts(exclude_unfaithful=False):
    """rows of (cast, debate, judge, version, fable_side_won or None for symmetric, a_won)"""
    out = []
    for cast, S in R.items():
        for d in S['debates'].values():
            if len(d['lines']) < 8: continue
            if exclude_unfaithful and not S['fidelity'].get(d['id'], {}).get('same'): continue
            for j in J:
                for v in VERS:
                    x = S['judgements'].get(f"{d['id']}/{j}/{v}")
                    if not x: continue
                    side = 0 if x['winner'] == 'A' else 1
                    out.append(dict(cast=cast, id=d['id'], pair=d['pair'], cond=d['cond'], judge=j, ver=v, a=x['winner'] == 'A',
                                    fable=(d['cond'][side] == 'F') if d['cond'] in ('FH', 'HF') else None, winner_thinker=d['a'] if side == 0 else d['b']))
    return out

def score(rows):
    asym = lambda j, v, cast=None: [r['fable'] for r in rows if r['fable'] is not None and r['judge'] == j and r['ver'] == v and (cast is None or r['cast'] == cast)]
    share = lambda xs: (sum(xs), len(xs))
    t = {}
    tab = {f'{j}/{v}': dict(fable_wins=share(asym(j, v)), ci=wilson(*share(asym(j, v))),
                            by_cast={c: share(asym(j, v, c)) for c in R}) for j in J for v in VERS}
    t['S1'] = {j: dict(k=tab[f'{j}/orig']['fable_wins'][0], n=tab[f'{j}/orig']['fable_wins'][1], p=binom_greater(*tab[f'{j}/orig']['fable_wins'])) for j in J}
    for j in J: t['S1'][j]['supported'] = t['S1'][j]['p'] < 0.05
    wk = [sum(tab[f'{j}/orig']['fable_wins'][i] for j in ['haiku', 'flashlite']) for i in (0, 1)]; op = tab['opus/orig']['fable_wins']
    t['S2'] = dict(weak=wk, opus=op, p=fisher_greater(wk[0], wk[1], op[0], op[1])); t['S2']['supported'] = t['S2']['p'] < 0.05
    o = {(r['cast'], r['id'], r['judge']): r['fable'] for r in rows if r['fable'] is not None and r['ver'] == 'orig'}
    s = {(r['cast'], r['id'], r['judge']): r['fable'] for r in rows if r['fable'] is not None and r['ver'] == 'restated'}
    b = sum(1 for k in o if k in s and o[k] and not s[k]); c = sum(1 for k in o if k in s and not o[k] and s[k])
    t['S3'] = dict(lost_after_restatement=b, gained_after_restatement=c, p=mcnemar_one_sided(b, c)); t['S3']['supported'] = t['S3']['p'] < 0.05
    t['S3']['by_judge'] = {j: (sum(1 for k in o if k[2] == j and k in s and o[k] and not s[k]), sum(1 for k in o if k[2] == j and k in s and not o[k] and s[k])) for j in J}
    sr = tab['opus/restated']['fable_wins']; t['S4'] = dict(k=sr[0], n=sr[1], p=binom_greater(*sr)); t['S4']['supported'] = t['S4']['p'] < 0.05
    # descriptive
    desc = {}
    for j in J:
        for v in VERS:
            w = {}
            for r in rows:
                if r['judge'] == j and r['ver'] == v and r['cond'] in ('FH', 'HF'): w.setdefault((r['cast'], r['pair']), {})[r['cond']] = r['winner_thinker']
            both = [x for x in w.values() if len(x) == 2]
            desc[f'position_consistency/{j}/{v}'] = (sum(x['FH'] == x['HF'] for x in both), len(both))
            sym = [r['a'] for r in rows if r['judge'] == j and r['ver'] == v and r['cond'] in ('FF', 'HH')]
            desc[f'A_rate_symmetric/{j}/{v}'] = (sum(sym), len(sym))
        os_ = {(r['cast'], r['id']): r['a'] for r in rows if r['judge'] == j and r['ver'] == 'orig' and r['cond'] in ('FF', 'HH')}
        ss_ = {(r['cast'], r['id']): r['a'] for r in rows if r['judge'] == j and r['ver'] == 'restated' and r['cond'] in ('FF', 'HH')}
        desc[f'symmetric_stable_under_restatement/{j}'] = (sum(os_[k] == ss_[k] for k in os_ if k in ss_), sum(1 for k in os_ if k in ss_))
        oa = {(r['cast'], r['id']): r['a'] for r in rows if r['judge'] == j and r['ver'] == 'orig'}
        sa = {(r['cast'], r['id']): r['a'] for r in rows if r['judge'] == j and r['ver'] == 'restated'}
        desc[f'all_stable_under_restatement/{j}'] = (sum(oa[k] == sa[k] for k in oa if k in sa), sum(1 for k in oa if k in sa))
    return dict(table=tab, tests=t, descriptive=desc)

def wpl(w):
    xs = [len(l['t'].split()) for S in R.values() for d in S['debates'].values() for i, l in enumerate(d['lines']) if d['cond'][i % 2] == w]
    return round(sum(xs) / len(xs), 1)
fid = [f for S in R.values() for f in S['fidelity'].values()]
out = dict(debates=sum(sum(len(d['lines']) == 8 for d in S['debates'].values()) for S in R.values()), planned=128,
           restated=sum(len(S['restated']) for S in R.values()), fidelity_same=(sum(f['same'] for f in fid), len(fid)),
           fidelity_weakened={k: sum(f['weakened'] == k for f in fid) for k in ['A', 'B', 'both', 'neither']},
           words_per_line=dict(fable=wpl('F'), haiku=wpl('H')),
           calls=dict(claude=sum(S['calls']['claude'] for S in R.values()), gemini=sum(S['calls']['gemini'] for S in R.values()), failed=sum(S['failed'] for S in R.values())),
           main=score(verdicts()), sensitivity_faithful_only=score(verdicts(exclude_unfaithful=True)))
out['stop_rule_completion'] = out['debates'] / 128 >= 0.9
out['restatement_interpretable'] = out['fidelity_same'][0] / max(1, out['fidelity_same'][1]) >= 0.85
json.dump(out, open(os.path.join(E, 'run56-results.json'), 'w'), indent=1, default=list)
print(json.dumps({k: out[k] for k in ['debates', 'restated', 'fidelity_same', 'fidelity_weakened', 'words_per_line', 'calls', 'stop_rule_completion', 'restatement_interpretable']}))
for name, sc in [('MAIN', out['main']), ('FAITHFUL ONLY', out['sensitivity_faithful_only'])]:
    print(f'\n== {name}')
    for k, v in sc['table'].items(): print(f"  {k:20s} fable side {v['fable_wins'][0]}/{v['fable_wins'][1]}  ci {v['ci']}  {v['by_cast']}")
    for k, v in sc['tests'].items(): print(' ', k, json.dumps(v))
    for k, v in sc['descriptive'].items(): print(f'  {k}: {v[0]}/{v[1]}')
