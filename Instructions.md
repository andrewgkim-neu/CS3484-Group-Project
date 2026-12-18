# Instructions

How to get AlumNU running from a fresh clone, log in, and run the tests. Setup takes about two minutes and needs no accounts, keys, `.env` file, database, or server: the whole app runs in the browser.

## 1. Access / hosting

**Live app: https://alumnu.vercel.app**

This is the fastest way to try AlumNU: nothing to install. Click **Log in** and use a [demo account](#what-you-should-see) (every password is `password`). The hosted copy includes the **🛠 Dev** toolbar (bottom-right corner) for switching users and resetting data, the same as `npm run dev`.

Data you create is saved in your own browser only (see [Known issues](#5-known-issues)), so nothing you do there affects other people. If the link is ever down, the local setup below runs the same app.

## 2. Local setup

### Prerequisites

| Tool        | Version                                                 | Check with      |
| ----------- | ------------------------------------------------------- | --------------- |
| **Node.js** | **22.13 or newer** (we test on Node 22 and Node 24 LTS) | `node -v`       |
| npm         | Comes with Node.js (10 or newer)                        | `npm -v`        |
| Git         | Any recent version                                      | `git --version` |
| A browser   | Current Chrome, Firefox, Safari, or Edge                |                 |

If `node -v` shows something older than `v22.13.0`, install the **LTS** version from [nodejs.org](https://nodejs.org) (or run `nvm install 24` if you use nvm). Node 20 can start the app, but the database tests need Node 22.13+ (see [Known issues](#5-known-issues)).

### Install and start

```bash
git clone https://github.com/andrewgkim-neu/CS3484-Group-Project.git
cd CS3484-Group-Project
npm install
npm run dev
```

`npm install` takes under a minute and ends with `found 0 vulnerabilities`. `npm run dev` prints:

```
  VITE v8.x.x  ready in … ms

  ➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in your browser.

### What you should see

The **AlumNU landing page**, with the headline **"Your Northeastern network for co-op and beyond"** and two buttons, **Create an account** and **Log in**. A **🛠 Dev** button appears in the bottom-right corner. It is the developer toolbar, available only in `npm run dev`.

Click **Log in** and use one of the demo accounts below. Every password is `password`.

| Role    | Email                             | Good for                                                                                                                 |
| ------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Student | `alex.chen@northeastern.edu`      | Computer Science '27. Has conversations, a **pending coffee chat invite** (from Omar Haddad), and chats on the calendar. |
| Student | `priya.patel@northeastern.edu`    | Data Science '26. Has an accepted referral request.                                                                      |
| Alum    | `maria.gonzalez@northeastern.edu` | Google. Has **pending referral requests** from students, and upcoming coffee chats.                                      |
| Alum    | `rachel.levine@northeastern.edu`  | Datadog. Has coffee chats with Alex.                                                                                     |

There are 12 demo students and 38 demo alumni in all.

- **Switching users:** in `npm run dev`, click **🛠 Dev** → pick any student or alum to switch instantly. This is the easiest way to see both sides of a referral request or coffee chat invite. Otherwise, use **Sign out** in the Profile menu (your avatar, bottom of the side nav) and log in as someone else.
- **Signing up:** any `@northeastern.edu` email works (for example `test.student@northeastern.edu`). No email is sent, and the verification code is always **`123456`**.
- **Starting over:** **🛠 Dev** → **Reset mock data** puts all data back the way it started.

### A five-minute tour of the core tasks

1. **As Alex (student):** on Home, type `Google` in the search box and press Enter. Open **Maria Gonzalez**, click **Send Message**, and send a message. In the thread, click **Ask for a referral** to send a structured referral request.
2. Open **Messages**, find **Omar Haddad**, and **Accept** his coffee chat invite. Open **Calendar** and find the chat in January.
3. **Switch to Maria (alum)** with 🛠 Dev. Home lists her pending referral requests. Click **Review** on one and **Accept** or **Decline** it. Then click **Find students** on Home, open a student's profile, and use **Schedule Coffee Chat** to invite them at a date and time. (A chat thread with a student has a **Schedule coffee chat** button too.)
4. **Profile:** open the Profile menu → **View/Edit Profile**, click **Edit Personal Info**, change your bio, and **Save**. Settings is in the same menu.

### Optional: the production build

```bash
npm run build      # builds into dist/
npm run preview    # serves it at http://localhost:4173
```

The production build looks and works the same, but has no 🛠 Dev toolbar, so switch users by signing out and logging in again.

## 3. Running the tests

```bash
npm run test:run
```

This runs all 363 automated tests once, in about 10 seconds, with no browser needed. A successful run ends with:

```
 Test Files  27 passed (27)
      Tests  363 passed (363)
```

Other checks (the same ones CI runs on every push):

```bash
npm run test:coverage   # the same tests, plus a coverage report (coverage/index.html)
npm run lint            # oxlint: prints a few warnings, no errors
npm run build           # production build
```

[Testing.md](Testing.md) explains what each test covers, how to read a failure, and the manual checks for things a simulated browser can't measure.

## 4. Other commands

| Command            | What it does                                                                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `npm test`         | Tests in watch mode (rerun on save)                                                                   |
| `npm run format`   | Format `src/`, `tests/`, and `server/` with Prettier                                                  |
| `npm run db:reset` | Optional: build the SQLite database in `server/data/` from the demo data. The app doesn't use it yet. |

## 5. Known issues

- **Data lives in your browser.** Everything you do is saved in this browser's `localStorage`, so it survives a refresh but isn't shared with other browsers or devices, and two people can't chat across machines. Use the 🛠 Dev user switcher (or sign out and in) to play both sides on one computer. To start fresh, use **🛠 Dev → Reset mock data**, or clear the site's data (DevTools → Application → Storage → **Clear site data**).
- **Private / incognito windows** forget everything when the window closes.
- **"Found another Vite dev process for this project"** means `npm run dev` is already running in another terminal. Use that one (http://localhost:5173), or stop it with Ctrl+C and start again. If port 5173 is taken by a different program, Vite uses the next free port and prints it; open the URL it prints.
- **Node older than 22.13:** `npm install` warns about the engine version, and `npm run test:run` fails in `tests/server/db.test.js`, because that file needs Node's built-in `node:sqlite`. Install Node 22.13+ (24 LTS recommended) and run `npm install` again.
- **Demo dates:** the demo coffee chats are in December 2026 and January 2027. If you grade later, use the **‹ / ›** arrows on Calendar to go to those months. (The tests freeze the clock, so they aren't affected.)
- **`npm run lint`** reports a few React warnings (no errors) and exits successfully.
- **Vitest prints an `Environment … jsdom was created` tip** after the test summary. It's a performance suggestion, not an error.
- **Nothing to configure:** there is no `.env` file, API key, or database to set up.
