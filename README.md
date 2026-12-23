# New Car Inventory Tool

Walser Automotive Group's new car inventory tool. It takes the inventory files analysts already download (Tekion, vAuto, Fullpath Dynamic Payments and competitor dealer website files) and builds:

- **Dealer Comparison:** Walser against other dealer groups
- **Market Rarity:** 1 of 1s and cars only a few dealers have
- **Lease Sheets:** printable lease sheets for each Walser store
- **Age Report:** how long cars have been in stock

The tool runs as Claude artifacts, and as a standalone test app (the `site/` folder, live at https://gschmidt9.github.io/NC-Inventory-Tool/site/ through GitHub Pages; see `docs/App Setup.md`). This repository is the source code and release history.

## The three artifacts

| Artifact | Who it's for | Link |
|---|---|---|
| New Car Inventory Tool - Developer | The owner: every tab, plus the File Map, Tab Map, VIN Guide and Database editing | https://claude.ai/artifact/76awPGAtj2Hox1Jb8RJ2C5 |
| New Car Inventory Tool | Analysts (share as **Contributor** so they can save) | https://claude.ai/artifact/PCUywiuiMpbYZjE3iUSoVt |
| New Car Inventory Tool - User Preview | The owner: the next release as users will see it | https://claude.ai/artifact/1T1LRZL4tCR3fdtTxuiwWC |

Saved data (settings, the Database, reports) lives in each artifact's storage, not in this repository. Each release file holds a snapshot of the developer Database as it was at that release.

## Folders

- `app/`: source code
  - `index.src.html`: the page, styles and most of the code
  - `core.js`, `compare.js`: lease sheet and dealer comparison logic
  - `build.py`: builds the page
  - `dist/lib/`: libraries the page loads (PDF, CSV, PowerPoint)
  - `guide.html`, `guide-detailed.html`, `faq.html`: copies of the How To Use, Full Reference and Help text. The templates inside `index.src.html` are the ones that count.
- `release/`: releases
  - `release-X.Y.json`: each release's version, date, Database snapshot and What's New notes
  - `releases.json`: the release log
  - `builds/X.Y/index.html`: the exact page each release shipped
  - `make_preview.py`: builds the User Preview
- `site/`: the standalone app (built; GitHub Pages serves this folder)
- `docs/`: `App Setup.md` (how the app is hosted), `Developer Notes.md` (how everything works and the release steps) and `Saved Ideas.md` (the plan)

## Building

```
python3 app/build.py                      # developer version -> app/dist/index.html
python3 app/build.py --user --release release/release-2.4.json --out release/builds/2.4/index.html
python3 app/build.py --user --app --release release/release-2.4.json --out site/index.html   # standalone app (then copy app/dist/lib to site/lib)
python3 release/make_preview.py <developer database export> [notes.json]   # -> app/dist_preview/index.html
```

Then upload the built `index.html` to the matching artifact. See `docs/Developer Notes.md` for the full release steps ("Release" builds and fills the User Preview; "Publish" updates the user version).

## Rule of thumb

Never put `//` comments mid-line in `index.src.html`; use `/* */`. The build joins lines and a `//` can swallow code.
