# New Car Inventory Tool – Developer Notes

How to keep working on the tool from a new chat. Everything else lives in **Saved Ideas** (plans) and **How It Works** (what each feature does). Last updated 12/21/2026.

## The three artifacts
- **Developer version:** "New Car Inventory Tool - Developer", slug `315e7733-9a34-48d4-a82d-f493de8d822e`. Every change lands here.
- **User version:** "New Car Inventory Tool", slug `b3c379f3-d90e-44e2-86f6-90e2dfc9233b`. Live on **v1.8** (12/21). It changes only when the user says "Release". The next one is **v2.0** (Phase 2).
- **User Preview:** "New Car Inventory Tool - User Preview", slug `03a18b5d-dcf8-40e9-846b-8116cd0cfb3d`. A user build of the **current developer code** with the **current Database**, marked with a "User Preview" bubble and a pink banner. It's for the user to test what the next release will look like. It has its own saved settings (they start fresh, like a new analyst's) and no link to the real user version. The developer header's "Open User View" button opens it.
  - **Keep it current:** every time the developer version is updated, also update the preview: db_get the Database to a file, run `python3 /home/claude/release/make_preview.py <that file>`, then publish `dist_preview/index.html` to the preview slug.
- All three serve `index.html` plus a `lib/` folder: jspdf.umd.min.js, papaparse.min.js, pdf.min.js, pdf.worker.min.js, pptxgen.bundle.js and xlsx.min.js.
- The user's Database and settings are saved to their account inside the developer artifact, at `data/users/u_UfIyMX2PtcOPb13Nfaz12Q/lease-settings` (read with db_get). They aren't in the page.

## Where the code is
The developer page **is** the source. Nothing is minified. It's three source files joined together:

| Source file | Where it sits in the developer `index.html` |
|---|---|
| `index.src.html`: the page, UI and logic | everything else |
| `core.js`: LeaseCore (offers parsing, lease sheet PDFs) | the `<script>` block that begins with the LeaseCore code; in the source it's a placeholder `<script>/*CORE*/</script>` |
| `compare.js`: CompareCore (Dealer Comparison, Market Rarity, 1 of 1s, Similar Names) | the `<script>` block that defines `CompareCore`; in the source it's `<script>/*COMPARE*/</script>` |

The release list is also built in: the JSON between `/*RELLOG*/` and `/*/RELLOG*/` in the source.

### Getting the source back in a new chat
1. Copy the developer artifact's `index.html` and `lib/` into the working folder.
2. Cut out the CompareCore script block and save it as `compare.js`. Put `<script>/*COMPARE*/</script>` in its place.
3. Cut out the LeaseCore script block and save it as `core.js`. Put `<script>/*CORE*/</script>` in its place.
4. Inside each block, `<\/script` was written for `</script`. Change it back.
5. Put the RELLOG marker back around the release-list JSON. What's left is `index.src.html`.
6. Rebuild with the script below and compare it to the live page. They should match.

Release Database snapshots: each user version has its release built in as `const RELEASE = {version, date, db}`. v1.8 is live, and 1.0–1.7 are in the user artifact's version history.

## The build script (build.py)
```python
import sys, json, re, os
args = sys.argv[1:]
s=open('/home/claude/app/index.src.html').read(); c=open('/home/claude/app/core.js').read(); k=open('/home/claude/app/compare.js').read()
_log = json.load(open('/home/claude/release/releases.json')) if os.path.exists('/home/claude/release/releases.json') else []
def assemble(s):
    s = re.sub(r'/\*RELLOG\*/.*?/\*/RELLOG\*/', lambda m: json.dumps([{k: v for k, v in r.items() if k != 'file'} for r in _log]).replace('</', '<\\/'), s, count=1, flags=re.S)
    return s.replace('<script>/*CORE*/</script>','<script>\n'+c.replace('</script','<\\/script')+'\n</script>').replace('<script>/*COMPARE*/</script>','<script>\n'+k.replace('</script','<\\/script')+'\n</script>')
if '--user' in args:
    # user build: developer-only sections removed, release data and version built in
    rel = json.load(open(args[args.index('--release') + 1]))
    u = re.sub(r'<!--DEV-->.*?<!--/DEV-->', '', s, flags=re.S)
    js = json.dumps(rel, ensure_ascii=False).replace('</', '<\\/')
    u = re.sub(r'/\*EDITION\*/.*?/\*/EDITION\*/', lambda m: "const EDITION = 'user', RELEASE = " + js + ";", u, count=1, flags=re.S)
    out = args[args.index('--out') + 1]
    open(out, 'w').write(assemble(u))
    print('user build', out, len(u))
else:
    open('/home/claude/app/dist/index.html','w').write(assemble(s))
```
- **Developer build:** `python3 build.py` → `dist/index.html`.
- **User build:** `python3 build.py --user --release release-X.Y.json --out dist_user/index.html`.
- **What the user build changes:**
  - Everything between `<!--DEV-->` and `<!--/DEV-->` is removed: File Map, Version History, the VIN Guide and other developer-only parts.
  - `const EDITION = 'dev'` becomes `'user'`, with the release built in.
  - In the code, `EDITION === 'user'` decides user-only behavior.
- **Quick syntax check after every build:**
  ```
  node -e "const fs=require('fs'),vm=require('vm');const h=fs.readFileSync('dist/index.html','utf8');let bad=0;for(const m of h.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)){try{new vm.Script(m[1])}catch(e){bad++;console.log(e.message)}}console.log('bad',bad)"
  ```
- **Updating an artifact:** publish_files with mode "patch" and `index.html` (plus `lib/*` for a new artifact). The page loads `lib/` by relative path, so a local test needs a small web server, not file://.

## How to release: two steps, "Release" then "Publish" (decided 12/22)
**"Release" means build it and stop. Nothing reaches users yet.**
1. **Snapshot the Database:** db_get the settings record above. Keep `groups, dealers, walser, stockRules, trims, trimAlt, codes, codeBrands, codeAutos, dealerAutos, trimAutos, brandType, pickup` plus `saved` and `savedDistinct`.
2. **Write the What's New notes:** plain words, split into **Added** and **Fixed**, covering only this release.
3. **Save the release file** as `release-X.Y.json` with `{version, date, db, notes, history}`, and add the entry to `releases.json` with `added` / `fixed` (not live yet).
   - `history` is every release of the same major version from `releases.json`, newest first. What's New shows this release open, with the earlier releases of the same major version below it under "Earlier in version N", each collapsed, newest first. It starts fresh at the next major version. Keep old notes worded so they still read true today.
   - For the preview, pass `{notes, history}` as make_preview.py's second argument.
4. **User build,** then the syntax check, then a click-through as a user.
5. **Update the User Preview** with the same build, so its What's New button shows the notes exactly as users will see them.
6. **Tell the user what the notes say** in chat, and stop. If they ask for edits, change the notes and repeat steps 3–6.

**"Publish" means push it to users.**
7. **Update the user artifact** with the approved build. Record its version in `releases.json` and mark the entry live.
8. **Update** this doc's release log and Saved Ideas.

## Working rules (from the user)
- **Developer version only** until the user says "Release". Say an artifact was "updated", never "published".
- **Don't build until the idea is ironed out** and the user says to build. A question gets an answer, not a build.
- When the user names one area, work only on that area.
- The user does the testing. After a build, a syntax check is enough; quick checks of my own are fine.
- **Walser naming is the standard.** Blanks never make a car a 1 of 1.
- **Defaults:** collapsible tiles start collapsed, and each has a default in Settings → "Tiles: Open or Collapsed". Every control has a Settings default, and settings apply live.
- Every pop-up has a Back button. Reset puts a tab back to its defaults; only Clear Files removes data.

## How To Use guide (where its text lives)
- **Full Reference window:** the questions are in `<template id="faqsrc">`, one `<section data-t="Tab" data-q="Question">` per topic. Each tab's full reference is in `<template id="refsrc">` (`<section data-g>`, opened from the tab buttons at the top of the window). `FAQ_G` sets the order of the groups and buttons, and which refsrc section each button opens.
- The guide's text is in `index.src.html`, inside `<template id="guidesrc">` in the How To Use section. There's one `<section data-g="Title">` per tile, and `renderGuide()` turns each one into a collapsible tile. It's written against the exact on-screen button names, so when a label changes, search the template for it and update the guide too.

## User version: how Database edits are kept
- On every load, `applyRelease()` resets the release lists (REL_KEYS) to the release copy, then puts the user's own changes back on top.
- `saveSettings()` records those changes against the release:
  - `trimOverlay()` covers Models / Trims (added / removed trims, removed models, other names, pickup).
  - `codeOverlay()` covers option and color codes (`userAdds.codes` / `userAdds.del`).
  - Both ignore blank-field differences, so re-saving release values adds nothing.
- This covers hand edits and Audit uploads alike.
- Saved Name Matches are the user's own already.
- Dealer List and Walser Store List always reset, so the user version's Upload skips those sheets (in `uplRead`).

## Report a Problem and the Review tab (v2.4)
- **Storage, in the user version's database:**
  - `reports/{userId}` holds `{ items: [...] }`. Each person adds only their own, and everyone can read all of them.
  - `reportStatus/all` maps a report id to `{ s: open | fixed | unable, note }`. Only the owner writes it.
- **db rules (declared on the User Preview and the user version, 12/22):**
  - `reports` read view, write owner
  - `reports/{self}` read view, write interact
  - `reportStatus` read view, write owner
- Tested: a Contributor can write their own report, but not someone else's and not the status.
- The **Review** tab shows only to the owner (`user.isOwner()`) in the user version and the User Preview.
- Viewers can't send reports, since the view level can't write anything. Analysts must be Contributors.

## GitHub repository (set up 12/23)
- All the source, release files and docs now live in one git repository: app/, release/, docs/, with a README. Build paths are relative to the repository, so it works from any folder.
- It's committed locally but not on GitHub yet. Pushing needs GitHub connected to Claude (claude.ai settings › Connectors) and a private repository (Walser's company GitHub if there is one).
- Once it's on GitHub: commit after each change. On **Release**, commit and tag `vX.Y-release`; on **Publish**, tag `vX.Y`.
- Saved data (settings, Database, reports) stays in the artifacts' storage. Release files keep a Database snapshot.

## Standalone app (Phase 1, built 12/23)
- `python3 app/build.py --user --app --release release/release-X.Y.json --out site/index.html`, then copy `app/dist/lib` to `site/lib`.
- `--app` adds `app/app-shim.js` before the other scripts. It sets `window.NCIT_APP = { reportTo: 'gschmidt@walser.com' }` and stands in for Claude's downloads (a normal browser download). Without Claude storage, saving falls back to this browser (`leasedesk.settings`).
- Report a Problem in the app goes straight to the form, and **Open email** builds a mailto: to reportTo with the details. Check Status and Review need Phase 2.
- Code paths check `window.NCIT_APP`; it's undefined in the Claude versions, so they're unchanged.
- Hosting: GitHub Pages from the public repository; live at https://gschmidt9.github.io/NC-Inventory-Tool/site/ (12/23). Cloudflare was tried and dropped. See `docs/App Setup.md`.
- Rebuild `site/` on every Release and Publish.

## Setup from 12/23: developer artifact + GitHub app
- **Developer (Claude artifact):** your workshop. Edit the Database here, plan changes, and use Version History. Each release takes its Database snapshot from here. The header's **Open App ↗** opens the GitHub app.
- **GitHub app** (https://gschmidt9.github.io/NC-Inventory-Tool/site/): what analysts use, built from the user version with `--app`.
- **Retired 12/23, not deleted:** the Claude user version (b3c379f3…) and the User Preview (03a18b5d…). They're no longer updated, and neither was shared with anyone. They can be deleted later.
- **Release:** Claude builds `site/` and the notes and sends a zip. You open `site/index.html` from it on your computer to check it; that's the preview.
- **Publish:** you upload the zip's contents to GitHub, and the app updates in 1–2 minutes. Claude logs the release in `release/releases.json`.
- **GitHub Releases (from 12/23):** after each Publish, make a Release on GitHub with tag `vX.Y`, the notes Claude gives you, and the version's zip attached (the .zip file itself). Releases so far: v2.4 (from the v2.4.3 zip), v2.5 and v2.6.
- **Rolling back:** Releases › download that version's zip › unzip › upload its contents to the repository. The app goes back to that version, Database snapshot included, in 1–2 minutes. Analysts' own edits stay in their browsers. Afterward, tell Claude, so the next build starts from the right place.
- **Reports:** by email to gschmidt@walser.com, subject "New Car Inventory Tool problem (tab)". Check Status and Review need app Phase 2.
- **Database changes from analysts:** they download an Audit with their edits and email it. You upload it in the developer version's Database tab.

## Report a Problem, Check Status and Database Status (built 12/23, for v2.6)
- **Sending:** `app/app-shim.js` holds `w3fKey` (the Web3Forms access key, public by design; free plan 250 reports a month, one recipient) and `repo`. With a key, **Send** posts to Web3Forms and the report arrives at the key's email. Without a key, or if sending fails, it offers **Open email** instead. A hidden checkbox catches bots.
- **Check Status (app):** reads the public repository's **GitHub Issues**: open ones first, then ones closed in the last 60 days. Turn a real report into an Issue yourself. When you close it, add a label: **Fixed**, or **Unable to fix** (also matches "won't fix"). For "Unable to fix", your last comment shows as the response. No label on a closed Issue means Fixed. The list is cached for 2 minutes, and GitHub allows 60 lookups an hour per computer. Issue titles are public.
- **Database Status** (top of the Database tab, user version and app): this update's counts per brand, what changed since the last release (from `changes` in the release file, worked out by `release/make_release.py`), and the person's own edits with **Download my edits**. That file has Audit-format sheets with only their changed rows, plus Removed and Dealer groups sheets. Upload it in the developer version; it skips sheets it doesn't know. The Settings tiles row is "Database Status" (starts collapsed).
- **Making a release:** `python3 release/make_release.py X.Y MM/DD/YYYY notes.json <db_get file> --hold Genesis`, then the app build.

## Help search (built 12/23)
- It searches every question, every Full Reference section ("Everything about …") and every Quick Start, through `fqIndex()`.
- **Synonyms:** `FQ_SYN` in `index.src.html`, 31 groups that you approved. Searching any word in a group also finds the others. Edit that list to add words analysts use.
- **Typo forgiveness:** words of 4+ letters match with one wrong letter, 7+ letters with two (same first letter). If nothing matches, it retries looser.
- **Ranking:** results that match more of your words come first, then title matches over body text, and your own word over a synonym.
- **Layout:** the Full Reference shows one "Best matches" list. A tab's Help shows that tab first, then "Other tabs". When you're not searching, both look the same as before.
- **Highlights** show in the list and the answer, and the answer scrolls to the first one.
- **No results:** "No exact match. These might help:" with the closest topics, plus **Can't find it? Report a Problem** (user version and app only), which opens the report with "Couldn't find in Help: [search]" filled in.

## Routing Map and Usage Map (developer version, built 12/23)
- Both are drawn as trees by `treeSvg()`, in the style of vAuto's model tree.
- **Routing Map:**
  - **Files:** file → tab → what the tab takes. Click a tab box to turn that route On or Off (gray is Off, and locked routes show a lock). The developer version changes right away.
  - **Database and Settings:** view-only.
  - **Download routing file** saves `routing.json` with `routes` and `routeX`. Upload it to the repository's `site` folder. The app fetches `routing.json` when it opens: a 404 means standard routes, and when you're offline it keeps whatever it had. **Reset to standard** clears your changes, and then you'd delete `site/routing.json` on GitHub.
- **Usage Map:**
  - `learnUsage()` runs on every developer upload and records `S.usage` (saved with the developer settings):
    - models and trims from Walser Tekion and vAuto rows (count, newest model year, last seen)
    - every Tekion option and color code (`tekion.used`)
    - other dealer files by dealer name
  - Views: Models & Trims, Option & Color Codes, Dealers, one automaker at a time, with an "Idle only" filter.
  - Idle means: trims not seen, or only on a model year two or more years old; codes not seen in 90 days; dealers not seen in 180 days.

## What feeds what (replaces the File Map and Tab Map, removed 12/23)
The old File Map and Tab Map code was deleted 12/23. The Routing Map replaces both; `tmLinks()` and `ROUTES` stay because it uses them. The File Map's On/Off routes stay at their defaults, which is what every user build has always used.

**Files → tabs**
| File | Dealer Comparison | Market Rarity | Lease Sheets | Age Report |
|---|---|---|---|---|
| Tekion (Vehicle Inventory) | Walser cars: model, trim, drive, engine, cab/bed, colors, packages, days in stock | same as Dealer Comparison | age, price, colors, packages, drive | age, model, trim, in transit, option details |
| vAuto (NC Inventory Tool) | Walser cars: no engine or packages, basic colors; decides which Walser cars count for imports | same as Dealer Comparison | age, price, colors, drive | age, model, trim, in transit |
| Dynamic Payments (Fullpath) | – | – | lease and finance offers, model, trim | – |
| Other dealer files (website scrape) | each dealer's inventory, the market | the market for 1 of 1s | Walser website pulls only: packages and drive by stock # | – |

Tekion also feeds File Upload's undefined-codes check. Older lease sheets give Lease Sheets 1 of 1 marks when "1 of 1s included?" is on.

**Database and Settings → tabs**
- **Dealer List and Groups** → Dealer Comparison, Market Rarity, Lease Sheets: each dealer's group. The Walser group is Walser's rows.
- **Walser Store List** → all four work tabs: store names.
- **Stock Numbers** → Lease Sheets, Age Report: which store a car belongs to.
- **Models / Trims** → Dealer Comparison, Market Rarity, Lease Sheets: Walser's names that others are matched to, and pickups.
- **Option / Color Codes** → all four, through Tekion: what each code means.
- **Import / Domestic** → Dealer Comparison, Market Rarity: how strictly colors count.
- **Saved Name Matches** (Settings) → Dealer Comparison, Market Rarity: decisions already made.
- **Comparison Rules** (Settings) → Dealer Comparison, Market Rarity: near model years, packages ignored.
- **Market Rarity → Lease Sheets:** 1 of 1 marks. **Dealer Comparison → Market Rarity:** reuses the same run when the files match.

## Cleanup 12/23
- Removed the old File Map and Tab Map (about 18 KB of code and styles). Also lost: the File Map's "Add a file type" and add/remove route buttons, which weren't in use.
- Fixed a nested developer-only marker. The Routing Map, Usage Map and Version History sections were being left in the app's page, empty and hidden. Now they're cut out of the app build like the other developer parts. This is in the app from the next upload (still v2.6).

## Restore points
- **pre-phase2** (12/21/2026): the developer version before Phase 2 started.
  - Developer artifact version **1797891345-e91f**. Republish it by putting `/home/claude/restore/pre-phase2/dev-index.html` back as index.html. If that folder is gone, recover the page from version 1797891345-e91f.
  - The source files are saved in the same folder: index.src.html, compare.js, core.js and build.py.

## Release log
- **v2.0 (12/22/2026):** user artifact version 1797950471-d4fe; Database snapshot 817 (1,255 codes, 80 dealers). The archived build is in release/builds/2.0. The previous live version is v1.8 (1797890828-cf9a), which you can roll back to.
- **v2.1 (12/22/2026):** the What's New button. User artifact version 1797956209-b47c (button restyled the same day, no version change); Database snapshot 817. The archived build is in release/builds/2.1. You can roll back to v2.0 (1797950471-d4fe).
- **v2.2 (12/22/2026):** the How To Use guide, Full Reference window, Help buttons, new pop-up look and two text fixes. User artifact version 1797963755-895d (File Upload decluttered, then Database Upload and Audit choices for users the same day, no version change; the first v2.2 was 1797962193-2237); Database snapshot 817. The archived build is in release/builds/2.2. You can roll back to v2.1 (1797956209-b47c).
- **v2.3 (12/22/2026):** + / × tabs, Audit choices and Upload for users, and What's New history. User artifact version 1797965022-ff2d; Database snapshot 817. The archived build is in release/builds/2.3. You can roll back to v2.2 (1797963755-895d).
- **v2.6** (12/23/2026, published to the GitHub app): Report a Problem sends with Web3Forms, Check Status from GitHub Issues, Database Status, and the app reads `site/routing.json`. Genesis is still held back.
- **v2.5** (12/23/2026, published to the GitHub app): better Help search. Genesis is held back from the snapshot, and the user build only lists automakers that are in its snapshot. First release for the GitHub app.
- **v2.4 touch-up** (12/23/2026): the app's Help explains email reports (no Check Status) and says settings are saved in this browser. The developer version dropped the File Map and Tab Map and got Open App ↗.
- **v2.4** (12/22/2026): Report a Problem (Report Problem / Check Status) and the owner-only Review tab. db rules declared on the user version first. User version 1797971304-8ea4.
