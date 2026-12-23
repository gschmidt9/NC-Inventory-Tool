# Standalone app – how it's hosted (Phase 1)

**Live link:** https://gschmidt9.github.io/NC-Inventory-Tool/site/ (GitHub Pages, set up 12/23 and tested by a second person)

- The repository **gschmidt9/NC-Inventory-Tool** is public, and GitHub Pages serves it. The app is the `site/` folder, so the link ends in `/site/`. The base address shows the README.
- **Public means:** anyone with the link can open the app and see the repository, including the store list, stock # rules, dealer list and codes built in, the release files and these docs. Uploaded inventory files never leave the person's computer. To keep the code and notes private later, move `site/` into its own public repository and make this one private.
- Cloudflare was tried and not used. The Cloudflare project and `wrangler.jsonc` can be deleted.

**Phase 1 differences from the Claude version**
- Settings and Database edits save in that browser only.
- Report a Problem opens an email to gschmidt@walser.com with the details filled in. Check Status and the Review tab come in Phase 2.
- Everything else works the same.

**Updating the app:** each Release or Publish, Claude rebuilds `site/` and sends a zip. Upload the zip's contents to the repository; GitHub Pages updates in a minute or two.
