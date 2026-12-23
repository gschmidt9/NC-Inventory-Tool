import sys, json, re
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
args = sys.argv[1:]
s=open(ROOT + '/app/index.src.html').read(); c=open(ROOT + '/app/core.js').read(); k=open(ROOT + '/app/compare.js').read()
import os
_log = json.load(open(ROOT + '/release/releases.json')) if os.path.exists(ROOT + '/release/releases.json') else []
def assemble(s):
    s = re.sub(r'/\*RELLOG\*/.*?/\*/RELLOG\*/', lambda m: json.dumps([{k: v for k, v in r.items() if k != 'file'} for r in _log]).replace('</', '<\\/'), s, count=1, flags=re.S)
    return s.replace('<script>/*CORE*/</script>','<script>\n'+c.replace('</script','<\\/script')+'\n</script>').replace('<script>/*COMPARE*/</script>','<script>\n'+k.replace('</script','<\\/script')+'\n</script>')
if '--user' in args:
    # user build: developer-only sections removed, release data and version built in
    rel = json.load(open(args[args.index('--release') + 1]))
    u = re.sub(r'<!--DEV-->.*?<!--/DEV-->', '', s, flags=re.S)
    js = json.dumps(rel, ensure_ascii=False).replace('</', '<\\/')
    u = re.sub(r'/\*EDITION\*/.*?/\*/EDITION\*/', lambda m: "const EDITION = 'user', RELEASE = " + js + ";", u, count=1, flags=re.S)
    if '--app' in args:
        # standalone app (outside Claude): downloads save straight to the computer, reports go by email
        shim = open(ROOT + '/app/app-shim.js').read()
        u = u.replace('<script src="lib/papaparse.min.js"></script>', '<script>\n' + shim + '\n</script>\n<script src="lib/papaparse.min.js"></script>', 1)
    out = args[args.index('--out') + 1]
    open(out, 'w').write(assemble(u))
    print('app build' if '--app' in args else 'user build', out, len(u))
else:
    open(ROOT + '/app/dist/index.html','w').write(assemble(s))
