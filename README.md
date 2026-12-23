# New Car Inventory Tool

Walser Automotive Group's new car inventory tool. It takes the inventory files analysts already download (Tekion, vAuto, Fullpath Dynamic Payments and competitor dealer website files) and builds:

- **Dealer Comparison:** Walser against other dealer groups
- **Market Rarity:** 1 of 1s and cars only a few dealers have
- **Lease Sheets:** printable lease sheets for each Walser store
- **Age Report:** how long cars have been in stock

Uploaded files are read in the browser and never leave the person's computer.

## Where it runs

| | What it is | Link |
|---|---|---|
| **The app** | What analysts use. GitHub Pages serves the `site/` folder. | https://gschmidt9.github.io/NC-Inventory-Tool/site/ |
| **Developer version** | The owner's workshop, a Claude artifact. Database editing, Version History, every tab. Each release's Database comes from here. | https://claude.ai/artifact/76awPGAtj2Hox1Jb8RJ2C5 (owner only) |

In the app, settings and Database edits save in each person's browser. Report a Problem sends an email to the owner.

## How updates go out

1. Changes are built in the developer version first.
2. **Release:** the owner gets a zip with the update and its What's New notes, and opens `site/index.html` from it to preview.
3. **Publish:** the owner uploads the zip's contents to this repository. GitHub Pages updates the app in a minute or two.

## Folders

- `site/`: the app (built, so don't edit by hand)
- `app/`: source code
  - `index.src.html`: the page, styles and most of the code, including the How To Use, Help and Full Reference text
  - `core.js`, `compare.js`: lease sheet and dealer comparison logic
  - `app-shim.js`: what the app uses outside Claude (downloads, email reports)
  - `build.py`: builds the developer version, the user version and the app
  - `dist/lib/`: libraries the page loads (PDF, CSV, Excel, PowerPoint)
- `release/`: every release's file (version, date, Database snapshot, What's New notes), the release log and the exact page each release shipped
- `docs/`: `Developer Notes.md` (how everything works, what feeds what, release steps), `Saved Ideas.md` (the plan) and `App Setup.md` (how the app is hosted)

## Building

```
python3 app/build.py                                                                  # developer version -> app/dist/index.html
python3 app/build.py --user --app --release release/release-X.Y.json --out site/index.html   # the app (then copy app/dist/lib to site/lib)
```

Rule of thumb: never put `//` comments mid-line in `index.src.html`; use `/* */`.
