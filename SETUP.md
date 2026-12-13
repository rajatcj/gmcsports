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
