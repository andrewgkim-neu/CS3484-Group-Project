# AlumNU: Northeastern Alumni Connection

A web app that connects Northeastern students with alumni for referrals, career advice, and coffee chats.

**Team:** Kevin Eng, Andrew Kim, Christina Lin, Lok Ye Young, Aidan Zheng

**Live app:** https://alumnu.vercel.app (demo logins in [Instructions.md](Instructions.md#what-you-should-see))

| Document                                     | What's in it                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| [Instructions.md](Instructions.md)           | How to install, run, and test the app, plus the demo accounts           |
| [Testing.md](Testing.md)                     | What the tests cover, requirement by requirement, and the manual checks |
| [Changelog.md](Changelog.md)                 | Every change to the requirements since the specification, and why       |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | The requirements the interface is built and tested against              |

## Problem and solution

Students looking for their first or second co-op often can't get interviews, and the people best placed to help (alumni at the companies they're applying to) are hard to reach. LinkedIn is crowded, and existing alumni networks aren't built for Northeastern students or are complicated to use. Our primary users are Northeastern undergraduates with small professional networks. Our secondary users are Northeastern alumni willing to give referrals, advice, or coffee chats, some of whom also recruit.

AlumNU is a Northeastern-only space where both groups sign up with an `@northeastern.edu` email. Students build a profile and find alumni by keyword, major (including combined majors), company, and job role. They can message an alum or send a structured **referral request** (company, role, job link, resume) that the alum accepts or declines. Alumni post referral and hiring openings, answer requests, search for students, and **invite students to coffee chats** at a date and time they choose. Accepted chats appear on both people's calendars. Several of these flows came directly from prototype testing. For example, only alumni can send coffee chat invites, and every contact button now says what it will do, because testers couldn't tell "Request Coffee Chat" from "Send Message."

## Architecture

### Platform and stack

| Layer        | Choice                                                              | Why                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platform     | Web browser (desktop and phone), single-page app                    | Nothing to install, and it works on any laptop or phone. Students and alumni already live in the browser.                                                                 |
| Language     | JavaScript (ES2022) + JSX, with JSDoc on the API                    | Everyone on the team knew JavaScript. JSDoc gives editor hints without making everyone learn TypeScript mid-project.                                                      |
| UI framework | React 19                                                            | Shared pieces (cards, buttons, form fields) are written once and reused across five people's pages.                                                                       |
| Routing      | React Router 7                                                      | Every screen has a real URL (`/profile/a1`, `/search?major=Data+Science`), so links, Back, refresh, and bookmarks work, and pages hand off to each other through the URL. |
| Build        | Vite                                                                | Instant dev server and a one-command production build.                                                                                                                    |
| Styling      | Plain CSS + design tokens (`src/styles/tokens.css`)                 | No framework to learn. Colors, spacing, radii, and motion are set in one place.                                                                                           |
| Data         | Fake async API + JSON seed data + `localStorage`                    | The whole interface works without a server (see decision 1 below).                                                                                                        |
| Quality      | Vitest + React Testing Library, oxlint, Prettier, GitHub Actions CI | Tests drive the app like a user, and CI checks lint, tests (with coverage), and the build on every push.                                                                  |

### Layers

The app is layered Model–View–Controller. React puts view and controller logic in the same component, so we keep the layers apart by **where code lives** and by one rule: **data flows one way, and only `src/api` touches data.**

```mermaid
flowchart TD
    User([Student / Alum in the browser])

    subgraph View["View: what the user sees"]
        Layout["Layout shell<br/>skip link · side nav · Profile menu · Dev toolbar"]
        Pages["Feature pages<br/>auth · landing · home · search · profile · chat · calendar · settings"]
        Shared["Shared components<br/>Button · Dialog · Dropdown · form fields · ProfileCard · Breadcrumbs …"]
        Sections["Profile sections<br/>one definition per section, used by onboarding AND My Profile"]
    end

    subgraph Controller["Controller: state and navigation"]
        Router["Router + guards<br/>App.jsx · routes.js · RequireAuth"]
        Session["SessionContext<br/>useSession()"]
        Hooks["Hooks<br/>useApi · useSearchFilters · useSectionEditor"]
    end

    subgraph Model["Model: data and rules"]
        API["Fake API (src/api)<br/>auth · users · posts · conversations · meetings"]
        DB["Mock database (db.js)<br/>commit() · subscribe()"]
        Seed[("JSON seed data<br/>src/data")]
        LS[("localStorage")]
    end

    User -->|URL / clicks| Router
    Router -->|checks login, verification, onboarding, role| Session
    Router --> Layout --> Pages
    Pages --> Shared
    Pages --> Sections
    Pages --> Hooks
    Pages -->|writes in event handlers| API
    Hooks --> API
    Session --> API
    API --> DB
    Seed -->|first load, or when a seed file changes| DB
    DB <-->|persist| LS
    DB -.->|change events| Hooks
    DB -.->|change events| Session
```

| Component         | Where                                           | Layer               | Responsibility                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------- | ----------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seed data         | `src/data/*.json`                               | Model (storage)     | Demo students, alumni, posts, conversations (including referral requests and coffee chat invites), and meetings.                                                                                                                                                                                                                                                                               |
| Fake API          | `src/api/`                                      | Model (rules)       | **The only way to read or change data.** Async functions, one file per domain, each documented with JSDoc, that validate input, enforce role rules (only alumni post or send invites, only students request referrals, invites can't overlap the alum's calendar), never return passwords, and throw `ApiError` with a friendly message and an HTTP-like status, the way a real backend would. |
| Mock database     | `src/api/db.js`                                 | Model (persistence) | Loads the seed data, saves every change to `localStorage`, and tells subscribers when data changed. Re-seeds automatically if a seed file is edited.                                                                                                                                                                                                                                           |
| Session           | `src/context/SessionContext.jsx`                | Controller          | Who is logged in, and whether they are a student or an alum. `useSession()` exposes `login`, `logout`, `signup`, `isStudent`, `isAlumni`, `refreshUser`.                                                                                                                                                                                                                                       |
| Router + guards   | `src/App.jsx`, `src/routes.js`, `RequireAuth`   | Controller          | Maps URLs to pages in four groups: logged out, signing up, logged in, alumni only. Guards send users to log in, verify their email, finish onboarding, or leave a page for the other role. `routes.js` is the single list of every path.                                                                                                                                                       |
| Hooks             | `src/hooks/`, page folders                      | Controller          | `useApi` runs an API call and tracks loading/error/data (and can reload on change events). `useSearchFilters` keeps search filters **in the URL**. `useSectionEditor` runs edit → validate → save → "Saved" for one profile section.                                                                                                                                                           |
| Layout shell      | `src/components/Layout`, `NavBar`, `DevToolbar` | View                | What's on every page: skip link, the role-aware side nav (a bottom tab bar on phones), the Profile menu, and the main area. The dev toolbar (development only) switches users and resets data.                                                                                                                                                                                                 |
| Shared components | `src/components/` (16 folders)                  | View                | Accessible building blocks: `Button`, `Dialog` / `ConfirmDialog` (focus trap, Esc, focus return), `Dropdown`, form fields with linked labels and announced errors, `ProfileCard`, `Breadcrumbs`, loading/error/empty states. All are shown live at `/styleguide`.                                                                                                                              |
| Profile sections  | `src/pages/profile/sections/`                   | View                | A registry of profile sections (Personal Info, Education, Work History, …). Each entry declares its roles, its read-only view, its edit fields, `validate()`, and `toPatch()`. **Onboarding steps and My Profile editing are both built from this registry**, so a field's input, validation, and saving are written once.                                                                     |
| Feature pages     | `src/pages/<area>/`                             | View                | One folder per area. Pages compose shared components, load data through hooks, and call the API in event handlers.                                                                                                                                                                                                                                                                             |
| Database layer    | `server/`                                       | Model (next step)   | A SQLite database with the same data in 15 tables, and the API's rules also enforced as constraints. **Not used by the interface yet** (see below).                                                                                                                                                                                                                                            |

### How the pieces connect

- **Data flows one way.** Pages never import seed data or touch `localStorage`. They call `src/api`, and only the API touches the database. A test (`tests/unit/project.test.js`) fails if any page breaks this rule. Replacing the fake API with `fetch()` calls to a real server would change `src/api/` and nothing else.
- **Change events keep every screen in sync.** Every write calls `commit()`, which saves and notifies subscribers. `useApi(…, { live: true })` reloads on those events, so when a student accepts a coffee chat invite, the chat card, both calendars, and the alum's Home update without any page refetching by hand. The nav bar updates the same way after a name change.
- **Pages hand off through URLs, not shared state.** The profile page's **Send Message** links to `/chat/a1`, and the chat page reads `a1` from the URL and opens (or creates) that conversation. **Schedule Coffee Chat** links to `/schedule/s1`. Search filters live in the query string, so a search can be bookmarked, shared, and restored with Back or the **Search results** breadcrumb.
- **Rules are enforced twice.** The interface hides controls a user can't use (students never see Schedule Coffee Chat), and the API refuses the action anyway (CR4). Route guards in one place (`RequireAuth`) mean no page can forget a login or role check.

```mermaid
sequenceDiagram
    actor S as Student
    participant P as ProfilePage
    participant R as Router
    participant C as ChatPage
    participant A as Fake API
    S->>P: clicks "Send Message" on Maria's profile
    P->>R: link to /chat/a1
    R->>C: render ChatPage, useParams() gives userId "a1"
    C->>A: getOrCreateConversation(me.id, "a1")
    A-->>C: conversation + messages
    S->>C: types and sends a message
    C->>A: sendMessage({ conversationId, senderId, body })
    A-->>C: change event, so the thread reloads
```

### Key design decisions

1. **A fake API in the browser instead of a real backend.** This is an interface course, so the effort went into the interface rather than servers, hosting, and auth security. Because the API is async, adds a 200 ms delay, and throws real errors, the UI still has to handle loading and failure honestly. _Trade-off:_ data lives in one browser, so two people can't message each other across devices. The dev toolbar's user switcher simulates both sides on one machine.
2. **A single-page app with real URLs.** The session, nav, and shared components persist across screens, and URLs carry the handoffs between pages. _Trade-off:_ a host must send every URL to `index.html` (one line in `vercel.json`; `npm run preview` does it already).
3. **Hand-built components instead of a UI library.** We wanted a Northeastern look and full control of accessibility (labels, focus, ARIA). The set we needed is small, and `/styleguide` documents it.
4. **Plain CSS with design tokens** instead of Tailwind or CSS-in-JS. Nothing extra to learn, and a test makes sure component styles use tokens rather than raw hex colors.
5. **One folder per area, plus a shared core**, which kept five people out of each other's files. Shared files (`api/`, `components/`, `App.jsx`) changed through small, separate pull requests.
6. **Centralized route guards**, so no page can skip a login, verification, onboarding, or role check, and every new user goes through sign up → verify → onboarding.
7. **Mock email verification.** An `@northeastern.edu` address is required, but the code is always `123456`, so the full verification flow works without an email service.
8. **Times are stored as UTC strings and shown in the viewer's time zone** (the device's, or the one chosen in Settings), so a student and an alum in different time zones each see a coffee chat at their own correct local time.
9. **Shared profile sections.** Onboarding and Edit Profile ask for the same information, so both are built from one section registry instead of two sets of forms. This is how F-B5 and F-B7 apply everywhere at once, and why adding a profile field is a one-file change.
10. **State that should survive navigation lives in the URL.** Search filters, the conversation being viewed, and the profile being viewed are all in the URL, so Back, refresh, and shared links all work without extra state management. That's also why there is no global store (Redux, Zustand): the only truly global state is "who is logged in."

### What changed from the specification's architecture

The structure is the one described in the Requirements Specification. These parts changed while building it ([Changelog.md](Changelog.md) has dates and full reasons):

- **Coffee chats became invites instead of booked slots.** The specification's seed data had "availability slots" for students to book. After prototype testing (TF2), alumni send an invite with a date and time, stored as a `coffee_invite` message in the conversation. Accepting it creates a meeting on both calendars. The slot data and API were removed.
- **The profile section registry was added** (decision 9), so that onboarding and My Profile could share the same forms. The specification described sharing forms between them (Anticipated Challenge 3), and the registry is how we did it.
- **New pages:** a landing page (`/`), a post page (`/posts/:postId`), and Settings (`/settings`, which the specification marked "new route needed").
- **Navigation:** a side nav (Home, Messages, Calendar, plus New post for alumni) that becomes a bottom tab bar on phones, with Profile, Settings, and Sign out in a Profile menu, and breadcrumbs instead of Back buttons.
- **A SQLite database layer** (`server/`, added in December) as the first step toward a real backend. It holds the same data in 15 tables with constraints (allowed values, unique emails, foreign keys, meetings that end after they start), seeded from the same JSON. The interface **does not use it yet**, so the app still runs entirely in the browser (CR1). The next step is a small server over this database, after which `src/api/` would switch to `fetch()`. See [server/README.md](server/README.md).
- **Testing:** tests seed from a frozen copy of the data (`tests/fixtures/seed/`), and the test runner has two projects, one in jsdom for the interface and one in plain Node for the database. Coverage reporting was added, and CI runs on Node 22 and 24.

### Extending it

| To add…                 | Do this                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| A page                  | Create it in `src/pages/<area>/`, add its path to `routes.js`, and add a `<Route>` in `App.jsx` inside the right guard group.         |
| A data operation        | Add an async function to `src/api/<domain>.js`, call `commit()` after any write, and export it from `src/api/index.js`.               |
| A profile field/section | Add a View and a Fields component, then an entry in `src/pages/profile/sections/index.js`. Onboarding and My Profile both pick it up. |
| A message type          | Add it to `MESSAGE_TYPES` in `constants.js`, add a send function in `conversations.js`, and render a card for it in the chat thread.  |
| A shared component      | Add it under `src/components/`, export it from `components/index.js`, and show it on `/styleguide`.                                   |
| A real backend          | Replace the function bodies in `src/api/` with `fetch()` calls. Names and return shapes stay the same, so no page changes.            |

## Repository structure

```
Instructions.md, Testing.md, Changelog.md   Setup, test guide, requirement changes
docs/
  REQUIREMENTS.md     The requirements (IDs like F-D6 are used in test names)
src/
  main.jsx            Entry point: router + session provider
  App.jsx             The route table, grouped by guard
  routes.js           Every URL in the app, plus helpers like paths.chat(id)
  constants.js        Roles, majors, networking statuses, post types, message types
  api/                Fake API (the only way to read or change data) and db.js
  data/               JSON seed data for the demo
  context/            SessionContext: who is logged in
  hooks/              useApi (loading/error/data), useDocumentTitle
  components/         Shared components: Button, Dialog, Dropdown, Form fields, NavBar, ProfileCard…
  pages/
    landing/          Landing page (/)
    auth/             Log in, sign up, verify, reset password, student and alumni onboarding
    home/             Student and alumni Home, post page, create post
    search/           Alumni search (students) and student search (alumni), filters in the URL
    profile/          Other people's profiles, My Profile, and the shared profile sections
    chat/             Messages: conversation list, thread, referral and coffee invite cards
    calendar/         Calendar and the Schedule Coffee Chat form
    settings/         Password, preferences, accessibility, delete account
  styles/             tokens.css (design tokens) and global.css
  utils/              Formatting (dates in the viewer's time zone) and password rules
server/
  db/                 SQLite schema, seeding, and reading rows back (not used by the UI yet)
  scripts/            npm run db:reset
tests/                See Testing.md
  pages/ api/ components/ routing/ unit/ server/   Test files, by kind
  helpers/            renderApp(route, { as: user }) and dropdown helpers
  fixtures/seed/      Frozen copy of the seed data that tests start from
.github/workflows/    CI: lint, tests with coverage, and build on Node 22 and 24
vercel.json           Hosting config: send every URL to the app
```
