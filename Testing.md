# Testing

This is a guide to AlumNU's automated test suite: how to run it, how to read the results, what it covers (requirement by requirement), and what a person has to check by hand.

**At a glance:** 363 tests in 27 files, all passing. Every functional requirement has at least one automated test. Of the 103 requirements (95 from the specification plus 8 added since, see [Changelog.md](Changelog.md)), 94 are fully automated, 6 are automated with an extra manual check for what a simulated browser cannot measure, and 3 are manual only. Statement coverage is about 92%.

## How to run the tests

From the project folder, after `npm install` (see [Instructions.md](Instructions.md)):

```bash
npm run test:run        # run every test once (about 10 seconds)
```

Other ways to run them:

| Command                                      | What it does                                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| `npm test`                                   | Watch mode: reruns the affected tests every time you save a file                      |
| `npm run test:coverage`                      | Runs every test once, then prints a coverage summary and writes `coverage/index.html` |
| `npx vitest run tests/pages/search.test.jsx` | Runs one file                                                                         |
| `npx vitest run -t "F-D6"`                   | Runs only the tests whose name contains `F-D6` (any requirement ID works)             |

The tests need Node.js 22.13 or newer, the same as the app. They need no browser, network, or `.env` file.

## How to read the results

A passing run ends like this:

```
 Test Files  27 passed (27)
      Tests  363 passed (363)
```

Every test name starts with the ID of the requirement it checks, so a failure tells you which requirement broke. For example:

```
 FAIL  |app| tests/pages/search.test.jsx > F-D6–F-D7 No results and clearing filters
        > F-D6: no matches shows a message, Clear filters, and up to 3 suggestions
```

means the search page's No Results state (requirement **F-D6** in [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)) no longer matches the specification. Below the name, Vitest prints the expected and actual values and the line that failed.

- `|app|` and `|server|` name the two test projects (see [Test organization](#test-organization)).
- A warning line starting with `Environment  |app| jsdom was created…` is a performance tip from Vitest, not a failure.
- **Coverage:** `npm run test:coverage` prints the share of statements, branches, functions, and lines that the tests ran, first for the whole project and then per folder. Open `coverage/index.html` in a browser to see which lines were not run.
- **CI:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, the tests with coverage, and the production build on every push and pull request, on Node 22 and Node 24. A green check on a commit means all of these passed. The coverage report can be downloaded from each run's Summary page.

To find every test for a requirement, search for its ID: `grep -rn "F-D6" tests`.

## Test organization

Frameworks: **[Vitest](https://vitest.dev)** (the test runner, built into Vite) and **[React Testing Library](https://testing-library.com/docs/react-testing-library/intro)** with **user-event**, which render the real app in a simulated browser (jsdom) and use it the way a person would: finding things by their role and label, typing, clicking, and pressing keys.

| Folder              | Files | Tests | What it covers                                                                                                                                                                                                                                                                                                                                                         |
| ------------------- | ----- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/pages/`      | 10    | 176   | **Whole pages, driven like a user.** Each test renders the full app at a URL, logged in as a demo user, and checks what appears on screen and where navigation ends up. One file per area: `auth`, `home`, `post`, `search`, `profile`, `my-profile`, `chat-calendar`, `settings`, plus `interface` (cross-page requirements) and `chat-send-failure` (sending fails). |
| `tests/api/`        | 6     | 87    | **The fake API** (the data layer): validation, role rules, search filtering, referral and invite lifecycles, persistence. These are fast and check rules directly, including ones the UI prevents you from reaching.                                                                                                                                                   |
| `tests/components/` | 6     | 33    | **Shared components**: Button, Dialog, Dropdown, form fields, PasswordField, ProfileCard. Mostly accessibility behavior: labels, error announcements, keyboard use, focus.                                                                                                                                                                                             |
| `tests/routing/`    | 1     | 21    | **Route guards and the nav bar**: who can open which page, redirects, 404s, the side nav, the Profile menu, the skip link.                                                                                                                                                                                                                                             |
| `tests/unit/`       | 3     | 34    | **Pure functions**: search filters ↔ URL, profile validation and formatting, and checks on the project itself (no server calls, no UI kit, design tokens only, CI runs every check).                                                                                                                                                                                   |
| `tests/server/`     | 1     | 12    | **The SQLite database layer** (`server/`), which the UI doesn't use yet: seeding, round-trips, and database constraints.                                                                                                                                                                                                                                               |

Supporting files:

| File                          | Purpose                                                                                                                                                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/setup.js`              | Runs before every `app` test: logs everyone out, resets the data to the seed, and freezes the clock at **2026-11-19 12:00 UTC** so dates and "upcoming" logic give the same result whenever the tests run. |
| `tests/helpers/renderApp.jsx` | `renderApp('/search', { as: 's1' })` renders the whole app at a URL, logged in as a demo user (`s1` = student Alex Chen, `a1` = alum Maria Gonzalez). `currentPath()` reads where the router ended up.     |
| `tests/helpers/dropdown.js`   | Helpers for picking options in the custom Dropdown component.                                                                                                                                              |
| `tests/fixtures/seed/`        | A frozen copy of the demo data that tests start from, so the demo data in `src/data/` can change without changing test results.                                                                            |
| `vite.config.js`              | Defines the two Vitest projects: `app` (jsdom, with `setup.js`) and `server` (plain Node, because `node:sqlite` only exists in Node).                                                                      |

**Tests are independent.** Each one starts from the same seed data, logged out, at the same frozen time. A test can run alone (`-t "…"`) or in any order and gives the same result.

**Two-user flows** (referral requests, coffee chat invites) are tested by rendering the app as one user, acting, unmounting, and rendering it again as the other user against the same stored data. For example, F-G4 sends an invite as alum `a1`, accepts it as student `s1`, and then checks that the chat is on **both** calendars.

### Error cases and edge cases covered

The suite checks failure paths as well as the happy path. Some examples:

- **Forms with missing or invalid input:** empty login fields; a non-Northeastern email; each password rule; a mismatched confirmation; a duplicate email; a wrong verification code; empty required onboarding fields; empty post title or body; referral requests without company or role; invalid graduation years, links, and resume files; invalid coffee chat times (missing, past, or overlapping).
- **Empty states:** no search results (with suggestions and Clear filters), no conversations, no recommended alumni, alumni Home with nothing to do.
- **Bad URLs and permissions:** unknown profiles, posts, and pages; students opening alumni-only pages; messaging yourself; reading someone else's conversation; a student answering their own referral request; an invite answered twice.
- **Failures:** a message that fails to send shows **Retry** and **Delete** (the API is mocked to throw).
- **Unsaved and destructive actions:** Discard changes?, Cancel chat, Decline, Delete post, and Delete account all ask first and change nothing on Cancel.

## What is tested

**Coverage** says how the requirement is verified: _Automated_ means fully by tests, _Automated + manual_ means tests cover what jsdom can measure and the rest is in [Manual checks](#manual-checks), and _Manual_ means by hand only. **Tests** is the number of tests whose name cites the ID. **Where** lists the test files (in `tests/`). _(revised)_ and _(added)_ mark requirements changed since the specification, as described in [Changelog.md](Changelog.md).

### Functional requirements

Every functional requirement has at least one automated test.

#### A. Log in, sign up, and verification

| ID    | Requirement                                            | Priority | Coverage  | Tests | Where                                             |
| ----- | ------------------------------------------------------ | -------- | --------- | ----- | ------------------------------------------------- |
| F-A1  | Sign in with valid credentials                         | Must     | Automated | 4     | `pages/auth`, `api/auth`                          |
| F-A2  | Wrong email or password                                | Must     | Automated | 3     | `pages/auth`, `api/auth`                          |
| F-A3  | Logged-out redirect, then return to the page asked for | Must     | Automated | 3     | `pages/auth`, `routing/routing`                   |
| F-A4  | Create Account asks Student / Alumni                   | Must     | Automated | 3     | `pages/auth`                                      |
| F-A5  | Only @northeastern.edu emails                          | Must     | Automated | 3     | `pages/auth`, `api/auth`                          |
| F-A6  | Password rules and confirmation                        | Must     | Automated | 5     | `pages/auth`, `api/auth`, `components/FormExtras` |
| F-A7  | Email verification code                                | Must     | Automated | 7     | `pages/auth`, `api/auth`, `routing/routing`       |
| F-A8  | Reset password                                         | Should   | Automated | 4     | `pages/auth`, `api/auth`                          |
| F-A9  | Sign out _(revised)_                                   | Must     | Automated | 3     | `api/auth`, `routing/routing`                     |
| F-A10 | Email already registered _(added)_                     | Must     | Automated | 2     | `pages/auth`, `api/auth`                          |
| F-A11 | Landing page _(added)_                                 | Must     | Automated | 3     | `pages/home`                                      |
| F-A12 | Wrong-role pages and unknown URLs _(added)_            | Must     | Automated | 3     | `pages/home`, `routing/routing`                   |

#### B. Onboarding

| ID   | Requirement                                             | Priority | Coverage  | Tests | Where                                            |
| ---- | ------------------------------------------------------- | -------- | --------- | ----- | ------------------------------------------------ |
| F-B1 | Back keeps entered values                               | Must     | Automated | 2     | `pages/auth`                                     |
| F-B2 | Required field errors on Next                           | Must     | Automated | 2     | `pages/auth`                                     |
| F-B3 | Student onboarding (3 steps) _(revised)_                | Must     | Automated | 3     | `pages/auth`, `api/auth`                         |
| F-B4 | Alumni onboarding (5 steps)                             | Must     | Automated | 2     | `pages/auth`                                     |
| F-B5 | Add / remove work experience _(revised)_                | Should   | Automated | 2     | `pages/auth`, `pages/my-profile`                 |
| F-B6 | Networking status is a one-choice radio group           | Must     | Automated | 2     | `pages/auth`                                     |
| F-B7 | Links use a Platform dropdown, URLs checked _(revised)_ | Should   | Automated | 3     | `pages/auth`, `pages/my-profile`, `unit/profile` |
| F-B8 | Resume must be a PDF up to 5 MB                         | Should   | Automated | 2     | `pages/auth`, `pages/my-profile`                 |

#### C. Home and posts

| ID   | Requirement                                         | Priority | Coverage  | Tests | Where                        |
| ---- | --------------------------------------------------- | -------- | --------- | ----- | ---------------------------- |
| F-C1 | Recommended Connections with reasons _(revised)_    | Must     | Automated | 5     | `pages/home`, `api/users`    |
| F-C2 | ‹ / › page through recommendations _(revised)_      | Nice     | Automated | 3     | `pages/home`                 |
| F-C3 | Open Referrals feed, newest first _(revised)_       | Must     | Automated | 3     | `pages/home`, `api/posts`    |
| F-C4 | Cards open profiles; Message opens chat _(revised)_ | Must     | Automated | 3     | `pages/home`                 |
| F-C5 | Home search box opens filtered results              | Must     | Automated | 5     | `pages/home`, `pages/search` |
| F-C6 | Alumni home: pending requests and recent chats      | Should   | Automated | 3     | `pages/home`                 |
| F-C7 | Create post (with field errors)                     | Should   | Automated | 6     | `pages/home`, `api/posts`    |
| F-C8 | No matching alumni on Home _(added)_                | Should   | Automated | 2     | `pages/home`                 |
| F-C9 | Delete your own post _(added)_                      | Nice     | Automated | 3     | `pages/post`, `api/posts`    |

#### D. Alumni search

| ID    | Requirement                                                | Priority | Coverage  | Tests | Where                                                            |
| ----- | ---------------------------------------------------------- | -------- | --------- | ----- | ---------------------------------------------------------------- |
| F-D1  | Keyword search                                             | Must     | Automated | 5     | `pages/search`, `api/users`, `unit/filterParams`                 |
| F-D2  | Major filter                                               | Must     | Automated | 5     | `pages/search`, `api/users`, `unit/filterParams`                 |
| F-D3  | Combined-major filter                                      | Should   | Automated | 7     | `pages/search`, `api/users`, `unit/filterParams`, `unit/profile` |
| F-D4  | Company and job role filters (current or past) _(revised)_ | Must     | Automated | 8     | `pages/search`, `api/users`, `unit/filterParams`                 |
| F-D5  | Filters combine with AND; live count                       | Must     | Automated | 5     | `pages/search`, `api/users`, `unit/filterParams`                 |
| F-D6  | No Results state with suggestions                          | Must     | Automated | 4     | `pages/search`, `api/users`                                      |
| F-D7  | Clear filters                                              | Must     | Automated | 3     | `pages/search`, `api/users`                                      |
| F-D8  | Return to the same search results _(revised)_              | Should   | Automated | 5     | `pages/profile`, `pages/search`, `unit/filterParams`             |
| F-D9  | Result card contents                                       | Must     | Automated | 5     | `pages/search`, `components/ProfileCard`                         |
| F-D10 | Alumni search students _(revised)_                         | Nice     | Automated | 4     | `pages/interface`, `routing/routing`                             |

#### E. Profiles

| ID    | Requirement                                            | Priority | Coverage  | Tests | Where                                                       |
| ----- | ------------------------------------------------------ | -------- | --------- | ----- | ----------------------------------------------------------- |
| F-E1  | Student viewing an alum: one Send Message button       | Must     | Automated | 3     | `pages/profile`                                             |
| F-E2  | Send Message opens the chat                            | Must     | Automated | 4     | `pages/chat-calendar`, `pages/profile`, `api/conversations` |
| F-E3  | Alum viewing a student: Message + Schedule Coffee Chat | Must     | Automated | 4     | `pages/profile`, `routing/routing`                          |
| F-E4  | Hidden profile _(revised)_                             | Should   | Automated | 4     | `pages/profile`, `unit/profile`                             |
| F-E5  | Unknown profile id _(revised)_                         | Must     | Automated | 4     | `pages/profile`, `api/users`                                |
| F-E6  | My Profile: text Edit button per section               | Must     | Automated | 4     | `pages/my-profile`, `unit/profile`                          |
| F-E7  | View/Edit Profile and Edit Profile Here open /me       | Must     | Automated | 3     | `pages/my-profile`, `pages/settings`, `routing/routing`     |
| F-E8  | Edit and save one section                              | Must     | Automated | 7     | `pages/my-profile`, `api/users`, `unit/profile`             |
| F-E9  | Edit errors keep other edits                           | Must     | Automated | 6     | `pages/my-profile`, `unit/profile`                          |
| F-E10 | Discard changes? on Cancel                             | Should   | Automated | 4     | `pages/my-profile`                                          |
| F-E11 | Nav bar updates after a name change                    | Should   | Automated | 2     | `pages/my-profile`                                          |

#### F. Messaging and referral requests

| ID    | Requirement                                 | Priority | Coverage  | Tests | Where                                                       |
| ----- | ------------------------------------------- | -------- | --------- | ----- | ----------------------------------------------------------- |
| F-F1  | Conversation list, most recent first        | Must     | Automated | 3     | `pages/chat-calendar`, `api/conversations`                  |
| F-F2  | Search conversations                        | Should   | Automated | 2     | `pages/chat-calendar`                                       |
| F-F3  | No conversations yet                        | Should   | Automated | 2     | `pages/chat-calendar`                                       |
| F-F4  | Open a thread at the newest message         | Must     | Automated | 2     | `pages/chat-calendar`                                       |
| F-F5  | Send a message; empty Send disabled         | Must     | Automated | 5     | `pages/chat-calendar`, `api/conversations`                  |
| F-F6  | Failed to send, with Retry / Delete         | Should   | Automated | 3     | `pages/chat-calendar`, `pages/chat-send-failure`            |
| F-F7  | Name in thread opens profile                | Must     | Automated | 2     | `pages/chat-calendar`                                       |
| F-F8  | Send a referral request (with field errors) | Must     | Automated | 6     | `pages/chat-calendar`, `api/conversations`                  |
| F-F9  | Alum accepts or declines a referral         | Must     | Automated | 4     | `pages/chat-calendar`, `api/conversations`                  |
| F-F10 | Messaging yourself / outsiders _(added)_    | Nice     | Automated | 4     | `pages/chat-calendar`, `pages/profile`, `api/conversations` |

#### G. Coffee chats

| ID   | Requirement                                                | Priority | Coverage  | Tests | Where                                                     |
| ---- | ---------------------------------------------------------- | -------- | --------- | ----- | --------------------------------------------------------- |
| F-G1 | Schedule Coffee Chat form fields                           | Must     | Automated | 3     | `pages/chat-calendar`, `api/meetings`                     |
| F-G2 | Invite Error: missing, past, or overlapping time           | Must     | Automated | 5     | `pages/chat-calendar`, `api/meetings`                     |
| F-G3 | Request Pending card for both; alum can cancel _(revised)_ | Must     | Automated | 3     | `pages/chat-calendar`, `api/meetings`                     |
| F-G4 | Student accepts (both calendars) or declines _(revised)_   | Must     | Automated | 5     | `pages/chat-calendar`, `api/meetings`                     |
| F-G5 | Students never see a schedule control                      | Must     | Automated | 5     | `pages/chat-calendar`, `pages/profile`, `routing/routing` |

#### H. Calendar

| ID   | Requirement                            | Priority | Coverage  | Tests | Where                                 |
| ---- | -------------------------------------- | -------- | --------- | ----- | ------------------------------------- |
| F-H1 | Month view with confirmed chats; ‹ / › | Must     | Automated | 3     | `pages/chat-calendar`, `api/meetings` |
| F-H2 | Chat details dialog; Esc returns focus | Must     | Automated | 3     | `pages/chat-calendar`, `api/meetings` |
| F-H3 | Cancel a confirmed chat                | Should   | Automated | 3     | `pages/chat-calendar`, `api/meetings` |
| F-H4 | Alum clicks a day to schedule          | Should   | Automated | 2     | `pages/chat-calendar`                 |

#### I. Settings and account

| ID   | Requirement                           | Priority | Coverage  | Tests | Where                         |
| ---- | ------------------------------------- | -------- | --------- | ----- | ----------------------------- |
| F-I1 | Change password                       | Should   | Automated | 5     | `pages/settings`, `api/auth`  |
| F-I2 | Settings save immediately and persist | Should   | Automated | 6     | `pages/settings`, `api/users` |
| F-I3 | Delete account                        | Nice     | Automated | 4     | `pages/settings`, `api/auth`  |

### Data requirements

| ID  | Requirement                                 | Priority   | Coverage           | Tests | Where                   |
| --- | ------------------------------------------- | ---------- | ------------------ | ----- | ----------------------- |
| DR1 | Changes persist across reloads              | Must       | Automated + manual | 2     | `api/data`              |
| DR2 | Passwords never returned                    | Must       | Automated          | 2     | `api/auth`, `api/users` |
| DR3 | UTC storage, local display                  | Must       | Automated          | 2     | `api/data`              |
| DR4 | Profile fields stored                       | Must       | Automated          | 3     | `api/data`              |
| DR5 | Networking status is always a defined value | Must       | Automated          | 3     | `api/data`              |
| DR6 | Invite data; accepting creates one meeting  | Must       | Automated          | 1     | `api/meetings`          |
| DR7 | Message types and referral data             | Must       | Automated          | 1     | `api/conversations`     |
| DR8 | Every page shows the latest profile         | Must       | Automated          | 2     | `pages/interface`       |
| DR9 | Reset mock data                             | Must (dev) | Automated          | 2     | `api/data`              |

### Interface and interaction requirements

| ID   | Requirement                                      | Priority | Coverage           | Tests | Where                                                                    |
| ---- | ------------------------------------------------ | -------- | ------------------ | ----- | ------------------------------------------------------------------------ |
| IR1  | Usable at 375px; tab bar below 768px _(revised)_ | Must     | Automated + manual | 1     | `pages/search`                                                           |
| IR2  | Keyboard access with visible focus               | Must     | Automated + manual | 1     | `components/Dropdown`                                                    |
| IR3  | Every input has a linked label                   | Must     | Automated          | 2     | `components/Dropdown`, `components/Form`                                 |
| IR4  | 4.5:1 contrast; never color alone                | Must     | Manual             | –     | –                                                                        |
| IR5  | Feedback within 100 ms; loading indicators       | Must     | Automated + manual | 1     | `components/Button`                                                      |
| IR6  | Field errors announced, next to the field        | Must     | Automated          | 2     | `components/Dropdown`, `components/Form`                                 |
| IR7  | Destructive actions confirm, named buttons       | Must     | Automated          | 1     | `components/Dialog`                                                      |
| IR8  | Contact buttons have a one-line description      | Must     | Automated          | 3     | `pages/interface`                                                        |
| IR9  | Side nav with current page marked _(revised)_    | Must     | Automated          | 4     | `routing/routing`                                                        |
| IR10 | Send Message within 3 clicks                     | Should   | Automated          | 2     | `pages/profile`, `pages/search`                                          |
| IR11 | Dialogs trap focus, Esc, return focus            | Should   | Automated          | 5     | `pages/home`, `pages/my-profile`, `components/Dialog`, `routing/routing` |
| IR12 | One h1 per page; tab title                       | Should   | Automated          | 2     | `pages/interface`                                                        |
| IR13 | Usable at 200% zoom                              | Nice     | Manual             | –     | –                                                                        |
| IR14 | Skip to main content link _(added)_              | Must     | Automated          | 2     | `routing/routing`                                                        |
| IR15 | Text alternatives and button names _(added)_     | Should   | Automated          | 1     | `pages/interface`                                                        |

### Constraint requirements

| ID  | Requirement                            | Priority | Coverage           | Tests | Where                                               |
| --- | -------------------------------------- | -------- | ------------------ | ----- | --------------------------------------------------- |
| CR1 | Runs in the browser, no server         | Must     | Automated + manual | 3     | `unit/project`                                      |
| CR2 | Northeastern-only accounts             | Must     | Automated          | 1     | `api/auth`                                          |
| CR3 | Mock verification code                 | Must     | Automated          | 1     | `api/auth`                                          |
| CR4 | Role rules enforced in the API         | Must     | Automated          | 3     | `api/conversations`, `api/posts`, `routing/routing` |
| CR5 | One-command setup; CI checks           | Must     | Automated          | 2     | `unit/project`                                      |
| CR6 | Chrome, Firefox, Safari                | Should   | Manual             | –     | –                                                   |
| CR7 | React 19 + plain CSS tokens, no UI kit | Should   | Automated + manual | 3     | `unit/project`                                      |

## What is not tested automatically

The tests run in jsdom, a simulated browser that has no real layout, rendering, or timing. Requirements about how things **look**, how **fast** they respond, or how they behave in **real browsers** are checked by hand. The table lists the must-have requirements that rely on a manual check, followed by the steps.

| Requirement                      | Priority | Why it isn't fully automated                                        | What the tests do cover                                                              |
| -------------------------------- | -------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| IR1 Usable at 375px              | Must     | jsdom has no layout, so it can't measure scrolling or screen widths | The mobile Filters toggle on Search                                                  |
| IR2 Keyboard access              | Must     | A full keyboard walk-through of every page is a judgment call       | Keyboard use of Dropdown, dialogs (focus trap, Esc), the Profile menu, the skip link |
| IR4 Contrast; never color alone  | Must     | jsdom doesn't render colors                                         | Nothing                                                                              |
| IR5 Feedback within 100 ms       | Must     | jsdom doesn't measure real time                                     | Buttons are disabled and marked `aria-busy` while saving                             |
| DR1 Survives closing the browser | Must     | Needs a real browser restart                                        | Data written by the API is still there after the app reloads from `localStorage`     |
| CR1 No server                    | Must     | "Works offline" needs a real browser                                | No source file calls `fetch` or a server; pages never import the seed data           |
| CR6 Chrome, Firefox, Safari      | Should   | Needs three real browsers                                           | Nothing                                                                              |
| IR13 Usable at 200% zoom         | Nice     | Needs real rendering                                                | Nothing                                                                              |

We also planned Playwright end-to-end tests for IR1, IR5, and CR6 but did not build them. [Changelog.md](Changelog.md#changes-to-how-requirements-are-tested) explains why.

### Manual checks

Start the app (`npm run dev`, then open http://localhost:5173; see [Instructions.md](Instructions.md)) and log in as **alex.chen@northeastern.edu** / **password** (student) or **maria.gonzalez@northeastern.edu** / **password** (alum).

**IR1: phone width (375px)**

1. In Chrome, open DevTools (F12 or ⌥⌘I), click the device toolbar icon, and choose **iPhone SE** (375 × 667).
2. Visit Home, Search (type a keyword), a profile, Messages, a chat thread, Calendar, Settings, and My Profile.
3. ✅ Pass if no page scrolls sideways and nothing is cut off, and the side nav has become a **tab bar at the bottom** of the screen (Home, Messages, Calendar, and your avatar for the Profile menu).

**IR2: keyboard only**

1. Without touching the mouse, log in, search for "Google", open Maria Gonzalez's profile, click **Send Message**, send "Hi", then open Calendar and open a chat's details. Use Tab, Shift+Tab, Enter, Space, the arrow keys (in dropdowns), and Esc.
2. ✅ Pass if every step can be done, focus moves in reading order, and a focus ring is visible on every stop.

**IR4: contrast, and status not shown by color alone**

1. Install the free **axe DevTools** browser extension. On each page from IR1, open DevTools → **axe DevTools** → **Scan all of my page**.
2. ✅ Pass if there are zero "Color contrast" issues. (Our last audit, commit `d4898f0`, found zero axe violations on every page.)
3. In DevTools → **Rendering** → **Emulate vision deficiencies**, choose **Achromatopsia** (no color).
4. ✅ Pass if networking-status badges, referral and invite statuses (Pending / Accepted / Declined), and form errors can still be told apart. Each has a text label, and errors have a warning icon.

**IR5: immediate feedback**

1. Open a chat thread, type a message, and click **Send**.
2. ✅ Pass if the message appears in the thread immediately, marked **Sending…**, and then gets its time stamp.
3. Go to My Profile, click **Edit Personal Info**, change something, and click **Save**.
4. ✅ Pass if the Save button immediately shows that it is busy until "Saved" appears. The fake API adds a 200 ms delay to every call, so loading indicators are also visible on page loads.

**IR13: 200% zoom (Nice)**

1. Press ⌘+ / Ctrl+ until the browser shows 200%, then visit the pages from IR1.
2. ✅ Pass if nothing overlaps or is cut off.

**DR1: changes survive closing the browser**

1. Go to My Profile, click **Edit Personal Info**, change your bio, and click **Save**.
2. Close the browser tab (or quit the browser), reopen http://localhost:5173, and log in again if needed.
3. ✅ Pass if the new bio is still there.

**CR1: no server**

1. Run `npm run build && npm run preview` and open the URL it prints (http://localhost:4173). Log in.
2. In DevTools → **Network**, set throttling to **Offline**.
3. Search for an alum, open their profile, and send them a message.
4. ✅ Pass if everything works. All data comes from the browser's `localStorage`.

**CR6: browsers (Should)**

1. Do the IR2 scenario with the mouse in the current Chrome, Firefox, and Safari.
2. ✅ Pass if it works the same in all three.

## Adding a test

Name every test after the requirement it checks, find elements the way a user would (`getByRole`, `getByLabelText`), and use `renderApp` for anything page-level. [tests/README.md](tests/README.md) has a worked example and tips.
