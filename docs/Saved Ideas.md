# New Car Inventory Tool – Plan and Saved Ideas

What's next, what's decided, and what's already done. Last reorganized 12/22/2026.

## Where things stand
- **Analysts use the GitHub app** (https://gschmidt9.github.io/NC-Inventory-Tool/site/), v2.6 since 12/23 (Report a Problem sends from the window, Check Status, Database Status). Switched to the app 12/23. The Claude user version and User Preview are retired (kept, not updated).
- **Developer version:** your workshop, the same as v2.4 plus the Genesis baseline. The File Map and Tab Map were removed 12/23.
- **How updates reach users (updated 12/23):**
  - **"Release"** builds the update and the What's New notes, and sends a zip. You open `site/index.html` from it to preview.
  - **"Publish"** means you upload the zip to GitHub, and the app updates in 1–2 minutes.
- **Version numbers:** a big step gets a new whole number (2.0). Smaller updates go up by a tenth (2.1, 2.2). Style-only touch-ups keep the same number.

## Order from here (set 12/23)
1. **New features (12/23):**
   - **Done (v2.6):** Report a Problem sends from the pop-up (Web3Forms), Check Status from GitHub Issues, Database Status on the Database tab.
   - **Built, developer version:** Routing Map (tree style, On/Off, download a routing file for the app) and Usage Map (tree style, from your uploads).
   - Walser Microsoft login was dropped for now: too many steps.
2. **Cleanup – code done 12/23.** The File Map and Tab Map code is removed. The retired Claude artifacts are still waiting on your OK to delete.
3. **Genesis:** fill in models, trims and codes (needs a Genesis Tekion or vAuto file and the competitor dealers), then release it.
4. **App Phase 2:** Walser login, shared saving, review board (needs IT).
- **Dropped 12/23:** the "Using" line ("not imperative").

## Plan from here
**Goal:** get the user version ready to use and show off first. The developer side can keep improving at its own pace after that.

### 1. What's New button – Done (v2.1, 12/22)
- It sits under Last Updated in the header, as a blue pill. A pink dot shows until the user opens it.
- It shows the latest release's **Added** and **Fixed** notes open, with the earlier v2 releases collapsed below (since v2.3). Nothing from v1 is shown.
- It isn't in the developer version. Check the notes in the User Preview instead.

### 2. Locked settings – Done (12/22): nothing new is locked
- Users keep editing:
  - all of Settings: defaults, layout, Comparison Rules and Saved Name Matches
  - Models / Trims and Option Codes
  - the group picker for unknown dealers on File Upload (the Brand type button was removed in v2.2; Import / Domestic comes from the Database)
- Already fixed for users: File Map routes (not in the user version) and the Dealers & Stores tiles (hidden).

### 3. How To Use guide – Done (v2.2, 12/22)
- It's the short version only: a Quick Start, then 3 to 5 numbered steps per tab, plus a few "Good to know" lines. It uses text only and the exact on-screen names.
- It has two columns: Step by Step on the left (Start Here, File Upload, then the four work tabs in order), and Settings & Database and Help on the right. Settings › Tiles has a "Guide sections" row.
- **Full Reference (12/22):** the yellow **Full Reference** button next to Expand All / Collapse All opens a window. It has a row of tab buttons at the top, a search box with the questions on the left, and the answer on the right.
  - It has about 60 question-style topics, grouped by tab.
  - A row of tab buttons above the list (Start Here through Troubleshooting) opens each tab's full reference. The questions on the left are grouped under plain tab headings.
  - It's mentioned in the How To Use subtitle and the Help tile.
  - The tool is the only copy of the guide and Full Reference. The separate User Reference doc was deleted 12/22.
- **Help buttons (12/22):** a yellow **Help** button sits on File Upload, Dealer Comparison, Market Rarity, Lease Sheets, Age Report, Settings and Database. It opens the same window for that tab only ("Help: Lease Sheets"): the tab's full reference, plus only its questions, with search. A yellow **Quick Start** button next to **Close** shows that tab's short How To Use steps. Help matches the size of the button beside it; Dealer Comparison has none beside it, so it uses the large size. The window's Back button is now called Close, here and in the Full Reference window.
- **Every pop-up window (12/22)** now uses the Full Reference window's frame: the dark gradient, rounded corners, the color line on top and a serif title. What's inside each window is unchanged.
- **Where each file comes from (12/22):** Tekion › Vehicle Inventory (export); vAuto › NC Inventory Tool (export); Fullpath › Dynamic Payments (export the offers); other dealer files from the website scrape. This is in File Upload's short steps, its Full Reference section and a "Where do I get each file?" question. Analysts run the website scrape themselves (12/22); doing it inside the tool was asked about but not wanted.
- Start Here and the Full Reference now point to the Help buttons, with a "Where do I get help on a tab?" question (12/22).

### 4. The big test – no longer needed (12/23)
- It tested Contributor saving in the Claude user version. Analysts now use the GitHub app, and a second person confirmed the link works.

### 5. Report a Problem, and sending Database changes to the developer
- **Report a Problem – Done (v2.4, 12/22):**
  - A red **Report a Problem** button in the header opens **Report Problem**, with a required name box (remembered per browser), a description, and the version, tab, files, stores and errors attached automatically.
  - It also opens **Check Status**, which lists everyone's reports, newest first, as **Open**, **Fixed** or **Unable to be fixed**. "Unable to be fixed" needs a response, and users see it.
  - Suggestions were dropped: they go through normal messages.
  - How To Use and the Full Reference point to it: the "Still stuck?" line, a Report a Problem section in the Full Reference, and the questions "How do I report a problem?" and "Has my problem already been reported?".
- **Review tab – Done (v2.4, 12/22):** it lives in the **user version** and only the owner sees it. The developer version can't read the user version's storage, so it can't live there. It has a Reports section now. Later it gets Database submissions and the usage lights, which moves those out of Step 7.
- **Parked until app Phase 2 (12/23): sending Database changes inside the tool.** For now, analysts email you an Audit with their edits and you upload it in the developer version. In the app, Report a Problem is an email to you (no Check Status or Review).
- **Original idea:** "Change submitted", Request removal, Withdraw, and Pending / Accepted / Declined for users, with Accept / Decline in the Review tab. Accepted changes reach the developer version as an Audit file you upload.
- This needs analysts shared as **Contributors**.

### 6. Add Genesis (added 12/22)
- **Decided 12/22:** Genesis is its own automaker, not under Hyundai. The Hyundai stores and the Genesis store are separate businesses, hundreds of miles apart.
- **Baseline – Done (developer version, 12/22):** Genesis has its own section on every Database tile, between Ford and Honda:
  - Dealer List and Groups and Models / Trims: empty so far.
  - Walser Store List: **Genesis of Kansas City**, stock # starts with **27A**.
  - Option Codes: on the **Import** tile (matched on color, like Hyundai and Kia), empty so far.
  - Saved Name Matches: a Genesis row.
  - VIN Guide: a Genesis row. It's a placeholder (WMI KMT, layout assumed from Hyundai, Low confidence) until checked against a real Genesis file.
- **Still to do:** Genesis models and trims, color codes, and competitor Genesis dealers and groups. This needs a Genesis Tekion and/or vAuto file. It goes to users with the next Release.

### 7. Developer-only work, no deadline
- **Tab Map and File Map – removed 12/23.** "What feeds what" is in the Developer Notes instead.
- **"Using" line – dropped 12/23.**
- **Full Review tab** (now in the user version, owner only; see Step 5):
  - Submissions grouped by brand or analyst, each with Accept, Decline (with a note) or Edit, then accept.
  - **Usage lights**, from the "last seen" date the user version records quietly at each upload:
    - **Green, Used:** seen recently.
    - **Yellow, Idle:** not seen lately. This is a cleanup list only; nothing is removed automatically.
    - **Red, Removal requested.**
  - **When something turns Yellow:**
    - **Codes:** not seen in 90 days. 60 days would flag low-volume colors and packages that are still in use.
    - **Models and trims:** by model year. A model or trim turns Yellow when it was last seen only on a model year two or more years old.
    - **Dealers:** not tracked, or a long 180-day window.

### Better search in Help – Done (v2.5, 12/23)
- Searches all questions, Full Reference sections and Quick Starts, with your approved synonym list, typo forgiveness, best match first and highlights.
- A tab's Help searches that tab first, then other tabs.
- No results shows the closest topics and **Can't find it? Report a Problem**, filled in with the search.

### Standalone app (started 12/23)
- **Goal:** a usability test outside Claude, open to Walser employees with Walser Microsoft accounts.
- **Phase 1 – built 12/23:** the user version as its own app (`site/`), hosted on GitHub Pages at https://gschmidt9.github.io/NC-Inventory-Tool/site/. It's public, with no lock: you chose simple over locked for the test, and a second person confirmed the link works. Cloudflare was tried and dropped as too much setup. Saving is per browser. Report a Problem emails gschmidt@walser.com. Setup steps are in `docs/App Setup.md`.
- **Phase 2:** Walser Microsoft login (most likely needs IT to register the app once), a database (Supabase, Firebase or Azure) for settings that follow you, the shared Database, Report a Problem with Check Status, and the Review tab. Mention to IT that settings, Database edits and reports would be stored there; inventory files never leave the computer.
- **Phase 3:** email alerts for new reports, and better Help search.
- The Claude artifacts keep running the whole time.
- Code is in GitHub at gschmidt9/NC-Inventory-Tool. Claude can't push to it, because the org hasn't turned on GitHub for members, so updates go out as a zip you upload.

## Open questions and risks
- **v1.4 users' removed codes:** codes users hid in v1.4 should carry over, likely as removal requests once step 5 exists.
- **Brands not in the Database yet:** their first uploads will show many undefined codes. Either roll out brand by brand, or let the Review tab accept in bulk.
- **Backup developer:** decide whether someone else gets Editor access to the developer version for when you're out.
- **Sharing (decided 12/18):**
  - Share the user version inside the organization (Share › "Anyone at [organization]", plus "Show on Explore"), and set analysts to **Contributor** (decided 12/22, replacing Viewer, which can't save).
    - Email invites only offer Viewer, Commenter or Editor, so add analysts through Share and pick Contributor there.
  - Tell analysts not to use "Make your own" / "Duplicate". That makes a private copy that never gets updates.
- **Link preview picture:** the user version has none. You can set one from its Share menu.

## Done so far
### Setup (12/17–12/21)
- **Developer version and user version:** two separate artifacts. Changes land in the developer version first, and each release carries a snapshot of your Database. Every version is kept, so you can roll back.
  - Users keep their own settings, code and trim edits, dealer group choices and Saved Name Matches across releases.
- **User Preview (12/21):** a third artifact. It shows the next release as users will see it, with fresh settings, and isn't connected to the real user version. It's opened from "Open User View" in the developer header.
- **Developer Notes doc (12/21):** the artifacts, how to recover the source, the build script, the release steps and the working rules.

### Releases
- **v1.5 (12/21):**
  - One File Upload for every file.
  - Files for the same Walser store are combined (Tekion first, then vAuto, each car counted once).
  - Mismatched-dates notice and Clear Files.
  - File Map with On / Off routes (developer only).
  - Scarce in Market range, Lease Mi/Yr column, cleaner split sheets.
  - Color Combos on Market Rarity, Market Rarity Reset, Drop Missing Cars? on lease cards.
  - Top 10 Walser priced vs market.
  - Narrow-window layout.
  - VIN and color checks in Similar Names to Review.
- **v1.6 (12/21):** better color matching using vAuto's color groups. Coon Rapids Draft / In Transit cars count as In Transit.
- **v1.7 (12/21):** Age Report counts each car once (it had been doubled since v1.5). One Download for the whole report. Watch List moved above Results.
- **v1.8 (12/21):** Age Report download formats chosen per part. New Excel sheets.
- **v2.0 (12/22):**
  - Open Tabs picker: only How To Use, File Upload, Settings and Database start open. A tab can't open without its files and closes if they're removed.
  - Database for users shows Models & Trims and Option Codes only, across the full page.
  - Users can edit Models / Trims, and their edits survive new releases.
  - "Dealer Data Upload" renamed File Upload.
  - The developer version also got the Tab Map, which shows what each tab draws on besides files.
- **v2.1 (12/22):** the What's New button.
- **v2.2 (12/22):**
  - The How To Use guide, the Full Reference window and Help with Quick Start on every tab.
  - Where to get each file.
  - A new look for pop-up windows.
  - Two text fixes.
  - **Touch-up, same day:** File Upload decluttered.
    - Gone: the intro line, the Brand type switch (Import / Domestic now always comes from the Database), the Database line, the footer and the × on each dealer row.
    - Database for users: the blue "You can edit…" note is gone, and **Upload** works as in the developer version for Models / Trims, Option Codes and Saved Name Matches. Dealer List and Walser Store List sheets are skipped ("only the tool's manager can change this list"). Uploaded changes are kept as the user's own. The user's **Audit** window works as in the developer version (tick All or single lists), but lists only Saved Name Matches, Models / Trims and Domestic / Import Option Codes.
    - Shortened: the stats are now just dealers · groups, the undefined-codes bar is slimmer, the Brand column only shows with more than one brand, and dates use one format.

- **v2.3 (12/22):**
  - Tabs open with **+** (far right of the tab bar) and close with **×** on each work tab. The Open Tabs button is gone, and work tabs always sit after File Upload, before Settings.
  - What's New shows this release open, with the earlier v2 releases collapsed below it.
  - It also covers the v2.2 touch-ups: File Upload decluttered, and Audit choices plus Upload for users.

- **v2.4 (12/22):**
  - **Report a Problem** in the header, with **Report Problem** and **Check Status** (everyone's reports; Open / Fixed / Unable to be fixed).
  - The owner-only **Review** tab, where you set each report's status and response.
  - Storage permissions on the user version, so Contributors can send reports.
  - How To Use and the Full Reference cover it.

### Decided, not built
- No Reset button on Dealer Comparison.
- Clear Files keeps wiping the Similar Names review decisions.
- The developer version keeps every tab open, with no + or × on tabs.
