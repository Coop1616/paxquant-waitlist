# PaxQuant Waitlist Landing Page

A static, zero-cost landing page for **PaxQuant** (paxquant.com). No build step, no dependencies — just upload the folder.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page markup (header, hero + video, How It Works, Compare, Pricing, CTA, footer) |
| `styles.css` | Light (`#1b2b44` / `#00b8b0`) and Dark (`#0f172a` / `#2dd4bf`) themes |
| `app.js` | Theme toggle, waitlist forms, tier pre-selection, Formspree hook |
| `assets/` | PQ logo (`logo-mark.svg`, `favicon.svg`), walkthrough video, poster, self-hosted fonts |

## 1-minute deploy

### Option A — GitHub Pages (free)
1. Create a new GitHub repository (e.g. `paxquant-waitlist`).
2. Upload **the contents** of this folder (so `index.html` is at the repo root).
3. Go to **Settings → Pages**, set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`, and click **Save**.
4. After about a minute your site is live at `https://<username>.github.io/paxquant-waitlist/`.
5. Optional custom domain: add `paxquant.com` under **Settings → Pages → Custom domain** and point your DNS to GitHub Pages.

### Option B — Vercel Hobby (free)
1. Go to [vercel.com/new](https://vercel.com/new) and sign in (free Hobby plan).
2. Import the GitHub repo from Option A, **or** drag-and-drop this folder if you use the Vercel dashboard upload / `npx vercel` CLI.
3. Framework preset: **Other**. Leave Build Command empty and Output Directory as the root.
4. Click **Deploy**. You get a free `https://<project>.vercel.app` URL; add `paxquant.com` under **Settings → Domains** if you like.

## Connect the waitlist form to Formspree (free, ~60 seconds)

Until this is set up, signups are saved only in each visitor's browser (`localStorage`), so you won't receive them.

1. Create a free account at [formspree.io](https://formspree.io) and click **New Form** (name it e.g. "PaxQuant Waitlist").
2. Copy the form endpoint — it looks like `https://formspree.io/f/abcdwxyz`.
3. Open `app.js` and paste it into the config line near the top:

   ```js
   const FORMSPREE_ENDPOINT = "https://formspree.io/f/abcdwxyz";
   ```

4. Re-upload / redeploy. Each signup now sends `email`, `strategy`, `plan`, `source`, and `submittedAt` to your Formspree inbox (and email notifications if enabled).

## Notes
- The theme follows the visitor's system preference and remembers their toggle choice.
- Pricing buttons scroll to the hero form and pre-select the chosen plan (Starter / Pro / Scale).

## Custom domain (paxquant.com): do this ONLY after the domain is purchased

- This folder intentionally has **no file named `CNAME`**, so GitHub Pages keeps serving at `https://coop1616.github.io/paxquant-waitlist/` until the domain exists.
- `CNAME.ready` holds the single line `paxquant.com`. GitHub Pages ignores that filename.
- Once `paxquant.com` is bought and its DNS points at GitHub Pages, copy it into place: `cp CNAME.ready CNAME`, commit, and set **Settings → Pages → Custom domain** to `paxquant.com`.
- Do not commit a file literally named `CNAME` before the domain is purchased.
