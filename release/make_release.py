# Build a release file: python3 release/make_release.py VERSION DATE notes.json <developer db_get file> [--hold Genesis,...]
# Writes release/release-VERSION.json with the Database snapshot, What's New notes, the v2 history and what changed since the last release.
import json, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ver, date, notesf, blob = sys.argv[1:5]
hold = []
if '--hold' in sys.argv: hold = [h.strip() for h in sys.argv[sys.argv.index('--hold') + 1].split(',') if h.strip()]
d = None
for l in open(blob):
    i = l.find('{')
    if i >= 0:
        try: d = json.loads(l[i:])['data']; break
        except Exception: pass
keys = ['groups','dealers','walser','stockRules','trims','trimAlt','codes','codeBrands','codeAutos','dealerAutos','trimAutos','brandType','pickup','saved','savedDistinct']
db = {k: d.get(k) for k in keys}
for h in hold:
    for k in ['codeAutos', 'trimAutos']: db[k] = [a for a in (db[k] or []) if a != h]
    held_stores = [n for g in (db['walser'] or []) if g[0] == h for n in g[1]]
    db['walser'] = [g for g in (db['walser'] or []) if g[0] != h]
    db['stockRules'] = {k: v for k, v in (db['stockRules'] or {}).items() if k not in held_stores}
    for k in ['codes', 'trims', 'trimAlt', 'saved', 'savedDistinct', 'brandType']:
        if isinstance(db.get(k), dict): db[k].pop(h, None)
    if db.get('dealers'): db['dealers'] = [r for r in db['dealers'] if r[0] != h]
    assert h not in json.dumps(db), h + ' still in the snapshot'
L = json.load(open(ROOT + '/release/releases.json'))
prev = [x for x in L if x['version'] != ver and os.path.exists(ROOT + '/release/' + x.get('file', 'release-' + x['version'] + '.json'))]
changes = None
if prev:
    p = prev[-1]; P = json.load(open(ROOT + '/release/' + p.get('file', 'release-' + p['version'] + '.json')))['db']
    def codes(x): return {(b, c): (v or {}).get('n', '') for b, M in (x.get('codes') or {}).items() for c, v in (M or {}).items()}
    def trims(x): return {(a, m, t) for a, M in (x.get('trims') or {}).items() for m, l in (M or {}).items() for t in (l or [])}
    def models(x): return {(a, m) for a, M in (x.get('trims') or {}).items() for m in (M or {})}
    c0, c1 = codes(P), codes(db); t0, t1 = trims(P), trims(db); m0, m1 = models(P), models(db)
    changes = {'from': p['version'],
      'codes': {'added': sorted([b, c, c1[(b, c)]] for b, c in set(c1) - set(c0)), 'removed': sorted([b, c, c0[(b, c)]] for b, c in set(c0) - set(c1))},
      'trims': {'added': sorted([a, m, t] for a, m, t in t1 - t0), 'removed': sorted([a, m, t] for a, m, t in t0 - t1)},
      'models': {'added': sorted([a, m, ''] for a, m in m1 - m0), 'removed': sorted([a, m, ''] for a, m in m0 - m1)}}
notes = json.load(open(notesf))
L = [x for x in L if x['version'] != ver]
L.append({'version': ver, 'date': date, 'live': False, 'notes': notes.get('added', []), 'added': notes.get('added', []), 'fixed': notes.get('fixed', []),
          'codes': sum(len(v or {}) for v in (db['codes'] or {}).values()), 'dealers': len(db['dealers'] or []), 'file': 'release-' + ver + '.json', 'target': 'app'})
json.dump(L, open(ROOT + '/release/releases.json', 'w'), indent=1)
hist = [{'version': x['version'], 'date': x['date'], 'added': x.get('added', []), 'fixed': x.get('fixed', [])} for x in L if str(x['version']).split('.')[0] == ver.split('.')[0]]
hist.sort(key=lambda h: [int(n) for n in h['version'].split('.')], reverse=True)
json.dump({'version': ver, 'date': date, 'db': db, 'notes': notes, 'history': hist, 'changes': changes}, open(ROOT + '/release/release-' + ver + '.json', 'w'))
print('release', ver, 'changes vs', changes and changes['from'], {k: {a: len(b) for a, b in v.items()} for k, v in (changes or {}).items() if k != 'from'})
