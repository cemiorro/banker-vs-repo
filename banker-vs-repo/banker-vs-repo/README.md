# Banker vs Repo

A bluffing party game for 4–8 players, played on their phones. Everyone is a borrower at the same bank. One secret Repo (two Repos with 6+ players) tows people toward default each night. The Banker funds people back to safety. Find the Repo before your business goes under.

## What's in this folder

| File | What it does |
|---|---|
| `server.js` | The game server: rooms, roles, events, voting |
| `package.json` | Tells Render what to install |
| `public/` | Everything the phones load: screens, avatars, city skylines, sounds |
| `docs/index.html` | Optional "Opening the vault" wake-up screen for GitHub Pages |

---

## Get it online (about an hour, free)

Use a computer for this part. Uploading folders to GitHub is painful on a phone.

### 1. Put the code on GitHub

1. Make a free account at **github.com**.
2. Click **+** (top right) → **New repository**. Name it `banker-vs-repo`, set it to **Public**, and click **Create repository**.
3. On the next page, click **uploading an existing file**.
4. Unzip `banker-vs-repo.zip` on your computer. Open the folder and drag **everything inside it** (`server.js`, `package.json`, `README.md`, and the `public` and `docs` folders) into the GitHub upload box.
5. Click **Commit changes**.

### 2. Run the game on Render

1. Make a free account at **render.com**. Sign in with GitHub, which is easiest.
2. Click **New +** → **Web Service** → pick your `banker-vs-repo` repository.
3. Use these settings:
   - **Language:** Node
   - **Build command:** `npm install`
   - **Start command:** `npm start`
   - **Instance type:** Free
4. Click **Create Web Service** and wait 2–3 minutes for the log to say `Banker vs Repo running`.
5. Your game address is shown near the top, for example `https://banker-vs-repo.onrender.com`. Open it on your phone. That's the game.

### 3. Optional: the "Opening the vault" wake-up screen

Render's free plan puts the game to sleep after about 15 minutes with no players. Waking it up takes up to a minute, and during that time people see Render's plain loading page. This step shows your own branded screen instead.

1. On GitHub, open `docs/index.html` → click the pencil icon. Change the line
   `const GAME_URL = 'https://banker-vs-repo.onrender.com';`
   to your real Render address. Click **Commit changes**.
2. In your repository, go to **Settings** → **Pages**. Under **Branch**, choose `main` and the `/docs` folder, then click **Save**.
3. After a minute, GitHub shows your page address, for example `https://yourname.github.io/banker-vs-repo/`. **This is the link to share.** It never sleeps, and it sends people into the game once it's awake.
4. Optional: in Render → your service → **Environment**, add `SHARE_URL` with that GitHub Pages address. The "Pass it on" QR code on the home screen will then point to the wake-up screen.

---

## On party night

1. **10 minutes before:** open the game on your phone so the server is already awake.
2. Tap **Play** → **Host a game**, make your banker, and you'll get a 4-digit code and a QR code.
3. Everyone scans your QR, makes their breadstick, and lines up in the lobby.
4. With 4 or more players, tap **Start game**. Optional: tick **Read events out loud** so your phone narrates.
5. When a game ends, tap **Play again** to keep the same group together.

**Good to know**
- If a phone locks or someone refreshes, they rejoin automatically on the same phone.
- Players who are out can start their own game with another group.
- Several groups can play at the same time, each with its own code.

## Rules in short

- **Roles:** 1 Banker; 1 Repo for 4–5 players, 2 Repos for 6–8; everyone else is a Borrower.
- **Risk rating:** everyone starts at 3. Hit 6 and you default. Only you can see your own rating.
- **Each round:** event → night (the Repo tows, the Banker funds) → morning report → discussion (2 min with 4 players, +30 s for each extra player) → vote or skip.
- **The Repo** has no real rating and can't default. It gets a cover industry and has to fake it.
- **The Banker** can fund themselves once per game.
- **The bank wins** when every Repo is voted out. **The Repo wins** when Repos equal the honest players left.
- **Banker of the Year:** the honest survivor with the best rating. Ties share it.

## Changing things later

- **Events:** `public/data.js`. Edit the titles, text, or which industries each event hits.
- **Timers:** the top of `server.js` (`T = { … }`), in milliseconds.
- **Look:** `public/style.css`.

Commit a change on GitHub and Render redeploys automatically in a couple of minutes.

## Try it on your own computer (optional)

Install Node.js 18+, then in this folder run `npm install` and `npm start`, and open http://localhost:3000.
