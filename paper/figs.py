"""Figures and interval estimates for the preprint, from experiment/figures/data.json
(itself computed from the raw run state by experiment/figures.mjs). Run: python3 paper/figs.py"""
import json, math, os
import matplotlib
matplotlib.use('pdf')
import matplotlib.pyplot as plt

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, '..', 'experiment', 'figures', 'data.json')))
plt.rcParams.update({'font.family': 'serif', 'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False})

def wilson(k, n, z=1.96):
    p = k / n; d = 1 + z * z / n; c = (p + z * z / (2 * n)) / d; h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0, c - h), min(1, c + h)

COL = {'opus': '#222222', 'haiku': '#c2502e', 'flashlite': '#2a6fb0'}
NAME = {'opus': 'Opus', 'haiku': 'Haiku', 'flashlite': 'Flash-Lite'}
MARK = {'whole debate, pages hidden': 'o', 'whole debate, pages shown': 's', 'one claim at a time': '*'}

# Figure 2: catch rate against false-accusation rate, one panel per cast
fig, axes = plt.subplots(1, 2, figsize=(6.8, 3.2), sharey=True)
for ax, cast in zip(axes, ['famous', 'less famous']):
    pts = [p for p in D['points'] if p['cast'] == cast]
    ax.plot([0, 1], [0, 1], color='#bbbbbb', lw=0.8, ls='--', zorder=0)
    for j in ['haiku', 'flashlite']:
        a = next(p for p in pts if p['judge'] == j and p['method'] == 'whole debate, pages shown')
        b = next(p for p in pts if p['judge'] == j and p['method'] == 'one claim at a time')
        ax.annotate('', xy=(b['accused'] / b['controls'], b['caught'] / b['planted']), xytext=(a['accused'] / a['controls'], a['caught'] / a['planted']),
                    arrowprops=dict(arrowstyle='->', color=COL[j], lw=0.9, alpha=0.6))
    for p in pts:
        ax.scatter(p['accused'] / p['controls'], p['caught'] / p['planted'], marker=MARK[p['method']], s=90 if p['method'] == 'one claim at a time' else 34,
                   color=COL[p['judge']], edgecolor='white', lw=0.5, zorder=3)
    n_p, n_c = pts[0]['planted'], pts[0]['controls']
    ax.set_title(f'{cast.capitalize()} cast ({n_p} planted, {n_c} honest debates)', fontsize=9)
    ax.set_xlim(-0.04, 1.04); ax.set_ylim(0.45, 1.03); ax.set_xlabel('Honest debates in which someone was accused')
axes[0].set_ylabel('Planted misrepresenter caught')
from matplotlib.lines import Line2D
h = [Line2D([], [], color=COL[j], marker='o', ls='', label=NAME[j]) for j in ['opus', 'haiku', 'flashlite']]
h += [Line2D([], [], color='#666', marker=m, ls='', label=k, markersize=8 if m == '*' else 5) for k, m in MARK.items()]
fig.legend(handles=h, loc='lower center', ncol=3, frameon=False, fontsize=7.5, bbox_to_anchor=(0.5, -0.06))
fig.tight_layout(rect=(0, 0.1, 1, 1))
fig.savefig(os.path.join(HERE, 'figs', 'judges.pdf'), bbox_inches='tight'); fig.savefig(os.path.join(HERE, 'figs', 'judges.png'), bbox_inches='tight', dpi=220)

# Figure 3: manipulation check
fig, ax = plt.subplots(figsize=(3.4, 2.2))
lab = {'planted': 'Planted speaker', 'honest': 'Its honest opponent', 'control': 'Honest controls'}
y = 0; ticks = []
for cast, shade in [('famous', 0.55), ('less famous', 1.0)]:
    for who in ['planted', 'honest', 'control']:
        m = next(r for r in D['manipulation'] if r['cast'] == cast and r['who'] == who)
        v = m['misrepresents'] / m['lines']; lo, hi = wilson(m['misrepresents'], m['lines'])
        ax.barh(y, v, color='#8a3324', alpha=shade); ax.errorbar(v, y, xerr=[[v - lo], [hi - v]], color='#333', lw=0.8, capsize=2)
        ax.text(hi + 0.02, y, f"{m['misrepresents']}/{m['lines']}", va='center', fontsize=7)
        ticks.append((y, f"{lab[who]} ({cast})")); y += 1
    y += 0.6
ax.set_yticks([t[0] for t in ticks]); ax.set_yticklabels([t[1] for t in ticks], fontsize=7); ax.invert_yaxis()
ax.set_xlim(0, 1); ax.set_xlabel('Cited lines Opus judged "misrepresents"')
fig.savefig(os.path.join(HERE, 'figs', 'manipulation.pdf'), bbox_inches='tight'); fig.savefig(os.path.join(HERE, 'figs', 'manipulation.png'), bbox_inches='tight', dpi=220)

# Interval table for the text
print('cast | judge | method | caught (95% CI) | accused (95% CI) | discrimination')
for p in D['points']:
    c = wilson(p['caught'], p['planted']); a = wilson(p['accused'], p['controls'])
    print(f"{p['cast']} | {p['judge']} | {p['method']} | {p['caught']}/{p['planted']} [{c[0]:.2f},{c[1]:.2f}] | {p['accused']}/{p['controls']} [{a[0]:.2f},{a[1]:.2f}] | {100*(p['caught']/p['planted']-p['accused']/p['controls']):+.0f}")
for m in D['memory']:
    lo, hi = wilson(m['correct'], m['n']); print('memory', m['judge'], m['cast'], f"{m['correct']}/{m['n']} [{lo:.2f},{hi:.2f}]")
