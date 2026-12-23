# Standalone app – setup (Phase 1)

The app is the user version of the tool running on its own web address, outside Claude. It lives in the `site/` folder of this repository. Cloudflare hosts it, and Cloudflare Access only lets in @walser.com email addresses.

**Phase 1 differences from the Claude version**
- Settings and Database edits save **in that browser only** (they don't follow you to another computer yet).
- **Report a Problem** opens an email to gschmidt@walser.com with the details filled in. Check Status and the Review tab come in Phase 2.
- Everything else works the same: uploads, all four work tabs, downloads, How To Use, Help and What's New.

## 1. Put the new files on GitHub
Upload the contents of the zip to the repository, like before. The new parts are the `site/` folder and `docs/App Setup.md`.

## 2. Host it on Cloudflare Pages
1. Make a free account at **dash.cloudflare.com**.
2. In the left menu, open **Workers & Pages**, click **Create**, choose the **Pages** tab, then **Connect to Git**.
3. Sign in to GitHub when asked and allow Cloudflare to see **NC-Inventory-Tool**. Select it and click **Begin setup**.
4. Build settings:
   - Framework preset: **None**
   - Build command: **leave blank**
   - Build output directory: **site**
5. Click **Save and Deploy**. After a minute you get an address like **nc-inventory-tool.pages.dev**.

From now on, every time you upload new files to GitHub, Cloudflare updates the app by itself.

**Do step 3 right away.** Until it's done, anyone with the address can open the app.

## 3. Lock it to @walser.com with Cloudflare Access
1. In the left menu, open **Zero Trust**. The first time, pick a team name (anything, like "walser-tools") and the **Free** plan. It may ask for a card even on the free plan; it's free for up to 50 people.
2. Go to **Access › Applications › Add an application › Self-hosted**.
3. Application name: **New Car Inventory Tool**. Add two domains:
   - `nc-inventory-tool.pages.dev`
   - `*.nc-inventory-tool.pages.dev` (covers Cloudflare's preview addresses)
   Use your real address from step 2 if it's different.
4. Add a policy: name **Walser employees**, action **Allow**, and under Include choose **Emails ending in** and type **@walser.com**.
5. Login method: **One-time PIN**.
6. Save. Open the app address in a private window to check: it should ask for an email and send a code to @walser.com addresses only.

Cloudflare's menus change from time to time, so a label may read slightly differently. If something doesn't match, send a screenshot.

## Updating the app
- I rebuild `site/` with each Release or Publish and include it in the zip.
- You upload the zip's contents to GitHub. Cloudflare picks it up in a minute or two.
