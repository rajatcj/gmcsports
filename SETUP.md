# GMC Sports Meet & Cultural Festival 2083: Setup Guide (manual, no CLI)

Zip contents: one folder per page (`register/`, `live/`, `scores/`, ...) each with an `index.html`, so `/register` works with no `.html`. Shared files: `app.css`, `app.js`, `config.js`, `logo.png`. Also `CNAME`, `.nojekyll`, `404.html` and `worker.js` (backend).
Do not edit `404.html`. It is a copy of `index.html` that makes URLs like `/register` work on GitHub Pages. If you ever change `index.html`, copy it over `404.html` again.

## 1. Cloudflare KV
Dashboard → Storage & Databases → KV → Create namespace → `gmc-sports`.

## 2. Worker
1. Workers & Pages → Create → Worker → name `gmc-api` → Deploy → Edit code.
2. Paste all of `worker.js` → Deploy.
3. Settings → Bindings → Add → KV namespace: variable **`KV`** → `gmc-sports`.
4. Settings → Variables and Secrets:
   - Text: `LANYARD_ID` = `801750377267068938`
   - Secret: `ADMIN_TOKEN` = a long password you invent (admin login)
   - Secret: `LANYARD_KEY` = your Lanyard API key
5. Deploy again and copy the Worker URL.

## 3. Lanyard
- Join discord.gg/lanyard and stay in it. KV and the live socket need this.
- Your key was pasted in chat, so regenerate it (DM the Lanyard bot `.apikey`) and use only the new one as the Worker secret. It is never in the website files.

## 4. GitHub Pages + your domain
1. New repo → upload everything from the zip except `worker.js` (include `.nojekyll`).
2. Edit `config.js`: set `API` to your Worker URL.
3. Settings → Pages → Deploy from branch → main / root. Custom domain: `sports.rajatcj.com` (the `CNAME` file already says this). Tick Enforce HTTPS.
4. In your DNS for rajatcj.com add: CNAME `sports` → `<your-github-username>.github.io`.

## 5. Pages
`/` home · `/register` (`/register?g=cricket` opens an event) · `/cultural` · `/live` · `/scores` · `/rules` · `/transport` · `/help` · `/managerview` · `/admin`

- Managers' view-only link: `/managerview?game=cricket&type=female` (refreshes every 8 s). Types: `male`, `female`, `open`, `mixed`, `single-male`, `single-female`, `double-male`, `double-female`.
- Admin (`/admin`, enter `ADMIN_TOKEN`):
  - Entries: filter by game + category (Cultural Festival included), forward as text, copy the manager link, delete.
  - Matches: day-wise fixtures. Blank team = TBD.
  - Content: about text, WhatsApp and Instagram links, overall rules, rules per game, help blocks, transport, sponsor ads, the Scores switch. Press Save.
  - Keys: create a score-manager key and list the match IDs it can update (or `*`).
- Score managers: open `/live`, paste the key. It is saved on that device and only their matches become editable.

## Notes
- Public pages hide phone and email. Only admin sees them.
- KV can lag up to ~60 s across regions.
- Team sizes and categories are in the `G` array at the top of the script in `app.js`.
- Football is male only; Futsal is female only (as set in `G`).

## New in this version
- **Discord log:** every sport registration and cultural entry is posted as an embed (title: event name, description: all details) by the Worker. The webhook URL lives in `worker.js` only, never in the website. Recommended: add a Worker secret `DISCORD_WEBHOOK` with the URL and delete the default `WEBHOOK` line. Since the URL was shared in chat, regenerate it in Discord (Channel settings, Integrations, Webhooks) and use the new one.
- **Score desk:** `/scoredesk`. Managers paste their private key (created in Admin, Keys tab) and can update only their matches.
- **Ads:** Admin, Ads tab. Upload many images, set a weight for each (shown as a percent share). Every sponsored space picks randomly by weight. You can pin one ad to the first home slot.
- **Manager view** (`/managerview?game=cricket&type=male`) now shows every detail, including phone and email. Share the link only with that event's managers.
- **Admin:** Overview tab with totals and per-event counts.

## Version 11 notes
- **Event dates:** Admin, Content, "First day of the event". Day 1 starts on that date (Nepal time) and runs 7 days. If you leave it empty the site uses 20 December 2026 (5 Poush 2083). The home countdown, the default day on Scores, and the manager day rules all follow it. Before Day 1 the Live and Scores pages show the test-run banner and managers can edit any match so you can practise.
- **Game passes:** Admin, Keys. Tick the event categories a manager may handle (for example Cricket Male). Their key opens **Live Broadcast Control** (`/scoredex`). Managers can update today's matches and any earlier result you have not locked. They cannot touch other games.
- **Results:** managers set a match to Result. In Admin, Results shows the winner and loser; press **Verify and lock** to freeze it (managers can no longer change it), or **Unlock** to reopen.
- **Matches:** Admin, Matches. Pick the event and category, day, teams and time. Managers' own additions appear there too.
- **Sponsors:** Admin, Ads. Banner size **1200 x 300 px (4:1)**. Each banner has a name, markdown details and a weight. Chance of showing = its weight divided by the total of all weights. Clicking a banner opens the Our sponsors page at that sponsor, and sponsors are listed highest weight first. The intro text of that page is under Content.
- **Sample text:** Admin, Content, "Fill with sample content" loads ready-made rules for every event, help blocks, transport and the sponsors intro. Replace the placeholder phone numbers (98XXXXXXXX). Rules, help, transport and sponsor details all accept markdown.
- **Paste the new `worker.js`** before using any of this. It now enforces the pass, day and lock rules on the server.

## Version 12 notes
- **Dates:** the event now defaults to **20 December 2026** (5 Poush 2083), seven days. Change it in Admin, Content if needed. The venue, Poush dates and contact from the banner appear on the home page and can be edited under "Event details".
- **Theme:** the site opens in the banner-style light theme (cream, teal, red, gold). The moon/sun button at the top right switches to the dark theme and remembers the choice.
- **Manager view** (`/managerview`): games show entry counts; opening a game lists its categories with counts; opening a category lists the entries. Managers cannot delete entries. Only Admin can, and the server refuses delete requests without the admin token. There are no sponsor spaces on that page.
- **Chess** now has Male and Female categories.
- **Live badge:** matches that are live show a pulsing red indicator.
- **Paste the new `worker.js`:** it adds the entry counts endpoint and the new default date.

## Version 15 notes
- **Manager view password:** Admin, Keys, "Manager view password". Until you set one, `/managerview` stays locked. The password is stored on the server only. Paste the new `worker.js`.
- **Registration notice:** Admin, Content, "Registration notice". Default text: open till 18th December, midnight. It is a message only and does not close the form by itself.
- The site opens in the white theme for everyone. The moon button still switches to dark.

## Registration open / closed
Registration is **closed by default**, on the website and on the server (the Worker refuses new registrations). To reopen: Admin, Content, tick "Registration is open", then Save. The closed message and one contact line per event (name and phone) are in the same place. Events with no contact line show the main contact (Rudra Kashyap, 9821885964).
