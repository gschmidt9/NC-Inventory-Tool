import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
# User Preview: a user build of the current developer code with the current Database (from a db_get file). Never touches the real user version.
import json, sys, subprocess, shutil, os, datetime
blob = sys.argv[1]; obj = None
for l in open(blob):
    i = l.find('{')
    if i < 0: continue
    try: obj = json.loads(l[i:]); break
    except Exception: pass
d = obj['data']
keys = ['groups','dealers','walser','stockRules','trims','trimAlt','codes','codeBrands','codeAutos','dealerAutos','trimAutos','brandType','pickup','saved','savedDistinct']
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-6)))
rel = {'version': 'Preview', 'preview': True, 'date': now.strftime('%m/%d/%Y %I:%M %p').replace(' 0', ' '), 'db': {k: d.get(k) for k in keys}}
if len(sys.argv) > 2:   # draft What's New notes for review: {added, fixed} or {notes, history}
    _n = json.load(open(sys.argv[2]))
    if 'notes' in _n: rel['notes'] = _n['notes']; rel['history'] = _n.get('history')
    else: rel['notes'] = _n
json.dump(rel, open(ROOT + '/release/release-preview.json', 'w'), ensure_ascii=False)
os.makedirs(ROOT + '/app/dist_preview', exist_ok=True)
subprocess.run(['python3', ROOT + '/app/build.py', '--user', '--release', ROOT + '/release/release-preview.json', '--out', ROOT + '/app/dist_preview/index.html'], check=True)
if not os.path.exists(ROOT + '/app/dist_preview/lib'): shutil.copytree(ROOT + '/app/dist/lib', ROOT + '/app/dist_preview/lib')
print('preview built', rel['date'])
