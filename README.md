# 🎣 Phish Before Lunch

A 60-second browser game for office people. Your inbox has 10 emails. Some are phishing. Tap **Safe** or **Phish** before the clock runs out, get a title like *"Cyber-Savvy Manager"*, and share your score on LinkedIn.

- Same 10 emails for everyone each day (a new "Daily inbox #N" at midnight), so colleagues can compare scores.
- Unlimited practice rounds with random emails.
- Short lesson after every answer, a "tip of the day", and a review of what you missed.
- Score card image + pre-written LinkedIn post.
- Daily streak saved on the player's own device. No sign-up, no cookies, no personal data collected.
- Works on phones first, also on laptops (keyboard: **P** = Phish, **S** = Safe).

> **Guesses I made (change them if you like):** the name *Phish Before Lunch*, the fictional company *Brightlane*, the rank titles, and Day #1 = 1 December 2026. See "Changing things" at the bottom.

---

## Put it online (about 15 minutes, no coding)

You need two free accounts: **GitHub** (stores the code) and **Vercel** (runs the website).

### Step 1. Unzip
Unzip `phish-before-lunch.zip`. You get a folder called `phish-before-lunch` with files like `package.json`, `index.html` and a `src` folder inside.

### Step 2. Put the code on GitHub
1. Go to <https://github.com> and sign up or log in.
2. Click the **+** at the top right → **New repository**.
3. Name it `phish-before-lunch`. Choose **Public** or **Private** (both work). Do **not** tick "Add a README". Click **Create repository**.
4. On the next page, click the link **"uploading an existing file"**.
5. Open the unzipped `phish-before-lunch` folder on your computer, select **everything inside it** (all files and the `src` and `public` folders), and drag them into the browser window.
   - Drag the *contents*, not the folder itself. On GitHub you should see `package.json` at the top level, not inside another folder.
   - Hidden file `.gitignore` may not show on Mac/Windows. That is fine.
   - **Drag and drop, don't use "choose your files"**: the file picker can't select folders, and without the `src` folder Vercel fails with *"Failed to resolve /src/main.jsx"*.
   - Before committing, check the list shows files starting with `src/` and `public/`.
6. Scroll down and click **Commit changes**.

### Step 3. Deploy on Vercel
1. Go to <https://vercel.com/signup> and choose **Continue with GitHub** (Hobby plan, free).
2. Click **Add New… → Project**.
3. Find `phish-before-lunch` in the list and click **Import**. (If you don't see it, click "Adjust GitHub App Permissions" and allow access to that repository.)
4. Vercel detects **Vite** automatically. Don't change any settings. Click **Deploy**.
5. Wait about a minute. You'll get a link like `https://phish-before-lunch.vercel.app`. That is your game! Open it on your phone and play once.

### Step 4. Turn on analytics (to see plays and shares)
1. In Vercel, open your project → **Analytics** tab → **Enable** (Web Analytics, free on Hobby).
2. Go to **Deployments**, click the **⋯** next to the latest one → **Redeploy**. (Analytics starts counting after this.)
3. After people play, the Analytics tab shows visitors, countries and devices. It also lists these "pages", which are really game events:

| "Page" in Analytics | Means |
|---|---|
| `/` | someone opened the game |
| `/e/daily_start` | started today's inbox |
| `/e/practice_start` | started a practice round |
| `/e/finish` | finished a round |
| `/e/share` | clicked a share button |

So *shares ÷ finishes* tells you how shareable it is, and *finishes ÷ visits* tells you how many people play to the end.

### Step 5. Check the LinkedIn preview
Paste your game link into <https://www.linkedin.com/post-inspector/> and click **Inspect**. You should see the blue preview image with "Phish Before Lunch". If you change the image later, inspect again so LinkedIn refreshes it.

### Changing anything later
On GitHub, open a file, click the ✏️ pencil, edit, and click **Commit changes**. Vercel republishes the site automatically within a minute.

---

## Changing things

| What | Where |
|---|---|
| Emails, lessons per email | `src/emails.js` (the `EMAILS` list). Keep `phish: true` or `false` on each. |
| Tip of the day | `src/emails.js` (the `TIPS` list) |
| Game name, rank titles, Day #1 date | `src/game.js` (`GAME_NAME`, `rankFor`, `LAUNCH`) |
| Share post wording | `src/share.js` (`shareText`) |
| Colours | `src/styles.css` (top of the file) |
| Link preview image | replace `public/og.png` (1200 × 627 px) |

**Tip:** set `LAUNCH` in `src/game.js` to the day you post, so your first post says "Daily inbox #1". It's written as `new Date(2026, 11, 1)`, where the month counts from 0 (11 = December, 0 = January).

## About a live leaderboard
I left it out on purpose. A real leaderboard needs a database, which brings sign-ups, cheating, moderation and privacy questions, and free database tiers change often. The daily "same inbox for everyone" plus the share card already gives people a way to compare in the LinkedIn comments, which is also where you want the conversation to happen. If the game takes off, a leaderboard is a good version 2.

## For developers
```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```
Stack: React 19 + Vite 8, `@vercel/analytics`. No backend. Content is all original and fictional.

## Single-file build (what Priyal deploys)
`npm run build && python3 scripts/make-single-file.py dist deploy/index.html` then copy `public/og.png` next to it. Deploy just those two files (Vercel preset: Other).
