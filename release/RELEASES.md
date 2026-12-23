# Releases – New Car Inventory Tool
Developer artifact: 315e7733-9a34-48d4-a82d-f493de8d822e (New Car Inventory Tool - Developer)
User artifact:      b3c379f3-d90e-44e2-86f6-90e2dfc9233b (New Car Inventory Tool)

## How to release
1. db_get the developer Database: data/users/u_UfIyMX2PtcOPb13Nfaz12Q/lease-settings on the developer artifact.
2. Save the release file (version, date, db = REL_KEYS + saved + savedDistinct) to /home/claude/release/release-X.Y.json.
3. python3 build.py --user --release <file> --out /home/claude/app/dist_user/index.html ; copy dist/lib to dist_user/lib.
4. Syntax check, click-through test (crawl_user.py / flow_user.py), then publish_files to the user artifact (index.html + lib/*).

## 1.0 – 12/17/2026
- First user version. Developer-only tabs (Database, File Map) are left out.
- Database snapshot: 1,232 option/color codes, 80 dealers, 11 Walser brands, trims, stock rules, name matches.

## 1.1 – 12/17/2026 (user artifact version 1797520892-4827; build archived in builds/1.1)
- Database tab in the user version, read-only: browse, add new codes (kept in userAdds), Audit download.
- Saved Name Matches moved to Settings (both editions); editable by users.
- Version note top right of the header. Developer version: no How To Use; Version History tab added.
- Note: the 1.0 build wasn't archived. Its Database snapshot (release-1.0.json) is the same as 1.1's.

## 1.2 – 12/17/2026 (user artifact version 1797521019-4934; builds/1.2)
- Database tab shown as a plain tab in the user version, without the color bar.

## 1.3 – 12/17/2026 (user artifact version 1797521519-7cef; builds/1.3)
- Users can add, edit and delete option and color codes (userAdds.codes + userAdds.del, user wins over the release). Rest of the Database read-only; Name Matches and dealer group picks stay editable.

## 1.4 – 12/17/2026 (user artifact version 1797521961-50ee; builds/1.4)
- User deletes are "Remove": hidden for that user only (userAdds.del); release data untouched. Removed list (cdRemoved) includes every removed released code, no 50 cap, restorable any time.

## Rule (12/17/2026)
- From now on only the developer version is updated. The user version stays on v1.4 until the user says "Release"; that next release will be v2.0.

- 12/17 formatting fix to v1.4 (no version change): version label in the eyebrow blue. User artifact version 1797535378-4d26; builds/1.4 updated.

## 1.5 – 12/21/2026 (user artifact version 1797886103-542f; builds/1.5)
- Phase 1 + 1.5 and the follow-ups: one File Upload, same-store Walser files combined by VIN, Lease Mi/Yr and tax wording, Drop Missing Cars, split-sheet fixes, Scarce in Market + Color Combos + Reset on Market Rarity, Top 10 Walser vs market, VIN and color checks in Similar Names, narrow-window layout.
- Database snapshot: 1,255 option/color codes, 80 dealers. User Database behavior unchanged from 1.4 (Remove still hides for that user only).
- Next release: v2.0 after Phase 2.

- 12/21 formatting fix to v1.5 (no version change): version in a pink bubble next to the title (like Developer), "Last Updated: date" top right. User artifact version 1797886274-7010; builds/1.5 updated.

## 1.6 – 12/21/2026 (user artifact version 1797889627-dfff; builds/1.6)
- Competitor color rule: a color fits a plain name when the word is in its name OR vAuto files it under that word (learned per upload from Walser cars in both Tekion and vAuto). Fixes wrong renames like "Green" -> Titan Green Pearl (really Robust Emerald).
- Walser cars with only vAuto's plain color take the full name when one Walser color of that model fits ("Auto match: vAuto color family").
- Tekion "Draft" rows with Vehicle Location In Transit are kept as In Transit (Coon Rapids).
- Database snapshot unchanged from 1.5.

## 1.7 – 12/21/2026 (user artifact version 1797890506-2b24; builds/1.7)
- Age Report: same car in Tekion and vAuto counted once (was doubled since v1.5's shared File Upload). Dropped list shows "In both reports (counted once)".
- Age Report: one Download (stores -> parts incl. Watch List labels and Vehicle Report layout -> PDF / Excel / PowerPoint). Combined PDF per store; Excel = Watch List + Vehicle Report sheets; PowerPoint = Summary/Age Breakout plus a Tables PDF. Watch List and Vehicle Report tile downloads removed. Settings > Age Report Defaults now has Watch List and Vehicle Report checkboxes.
- Age Report: Watch List above Results.
- Database snapshot unchanged.

## 1.8 – 12/21/2026 (user artifact version 1797890828-cf9a; builds/1.8)
- Age Report Download: stores -> parts -> one format step per part (Summary/Age Breakout: PDF, Excel, PowerPoint; Model Aging/Watch List/Vehicle Report: PDF, Excel) -> all files save at the end, grouped by format (one PDF, one workbook, one deck per store).
- New Excel sheets for Summary, Age Breakout and Model Aging. Settings > Age Report Defaults: a starting format per part (pfmt).
