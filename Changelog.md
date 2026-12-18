# Changelog

This file lists every change to our requirements since the Requirements Specification we submitted on 2026-11-20. That specification had 95 requirements, and it is kept in [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

**In short:** we revised 17 requirements (in 12 entries below), added 8, and removed none. Most revisions came from building against our Final Prototype and from things we noticed once the pages were real (for example, a Back button that meant something different on every page). The added requirements are edge cases we ran into while building. Each one now has an automated test. Planned changes to _how_ some requirements are tested, and changes to the architecture that did not change a requirement, are listed at the end.

Every requirement not listed here was built and tested as written in the specification.

---

## Revised requirements

## F-A9 Sign out — 2026-11-28

**Change:** Revised requirement F-A9.

**Original:** When a user chooses **Sign Out** from the Profile Menu → their session ends, they land on `/login`, and pressing the browser Back button does not show any logged-in page.

**Revised:** When a user chooses **Sign out** from the Profile Menu → their session ends, they land on the **landing page** (`/`), and opening any logged-in page again (for example with the browser Back button) redirects to `/login`.

**Reason:** We added a landing page (F-A11) as the front door for logged-out visitors. A student who signs out on a shared or library computer should leave the next person on that page, which explains what AlumNU is, not on a login form that assumes they already have an account. The landing page has a **Log in** button in the same place, so signing back in costs one extra click. The security part of the requirement is unchanged: route guards still block every logged-in page.

## F-B3 Student onboarding steps — 2026-11-28

**Change:** Revised requirement F-B3.

**Original:** Student onboarding has three steps in order: **1. Personal Info** (first and last name, bio), **2. Education** (major, minor, degree, graduation year), **3. Portfolio & Skills** (resume, skills, LinkedIn).

**Revised:** Student onboarding has three steps in order: **1. Personal Info** (first and last name, pronouns, bio), **2. Education** (degree, major, minor, graduation year; major and graduation year are required), **3. Portfolio & Skills** (work history, target companies and roles, skills, links, and resume). Clicking **Finish** saves everything and opens `/home`.

**Reason:** Recommended Connections (F-C1) matches students on target company and target role, but the original steps never asked for them, so a new student's Home page started empty. We added **Career Goals** (target companies and roles) to step 3. We also added work history, since co-op and internship experience is what alumni most need to see before referring someone. It reuses the alumni Work History component (F-B5). Links use the same Platform + URL rows as alumni (F-B7) instead of a single LinkedIn field, because students also have GitHub and portfolio links.

## F-B5 / F-B7 Work history and links — 2026-11-28

**Change:** Revised requirements F-B5 and F-B7 (scope widened).

**Original:** F-B5 applied to "the Work History step" (alumni step 2). F-B7 applied to "the Contact Information step" (alumni step 4).

**Revised:** **+ Add Experience** / **Remove** (F-B5) and the **Platform** dropdown with URL checking (F-B7) work the same way everywhere they appear: alumni onboarding, student onboarding step 3, and Edit Profile.

**Reason:** In our architecture, onboarding sections are shared components that Edit Profile reuses (Anticipated Challenge 3 in the specification). Once student onboarding and Edit Profile used the same sections (see F-B3), these behaviors came with them. We widened the requirements so the tests cover every place a user meets them.

## F-C1 / F-C2 Recommended Connections — 2026-11-28

**Change:** Revised requirements F-C1 and F-C2.

**Original:** F-C1: Recommended Connections shows up to 6 alumni who share the student's major, a target company, or a target role, each with a reason. F-C2 (Nice): the **›** arrow shows the next set.

**Revised:** Recommended Connections shows up to 6 alumni, **3 at a time**, with **‹ / ›** arrows to page between them. Real matches (major, target company, target role) come first, each with its reason. If there are fewer than 6, the row is **topped up with alumni who are open to helping** (never alumni marked "Not available"), and a note asks the student to add their major and goals to get better matches. A student can dismiss a suggestion with **×** (Not interested), and an **Undo** button brings it back. Dismissed alumni stay hidden.

**Reason:** In the Final Prototype each Home row had side arrows, and 3 cards fit across a laptop screen, so we built the row to page rather than wrap. A brand-new student who hadn't filled in their goals got an empty row, a dead end on the first screen they see. Topping up with alumni who have said they are willing to help always gives them someone to contact. We added dismissal because without it the same alumni filled the row on every visit, even after the student had decided they weren't relevant.

## F-C3 / F-C4 Open Referrals open a post page — 2026-11-28

**Change:** Revised requirements F-C3 and F-C4 (new destination added).

**Original:** Open Referrals cards show the company and apply-by date. Clicking **Message** on a post opens `/chat/:authorId`.

**Revised:** Clicking anywhere on an Open Referrals card opens a **post page** (`/posts/:postId`) with the full description, the apply-by date, who posted it, and a **Message** button. **Message** on the card still opens `/chat/:authorId` directly. The post's author also gets **Delete post** on this page (see F-C9).

**Reason:** Cards had to cut long descriptions short, so a student couldn't read the details of an opening (team, eligibility, how to apply) before messaging the alum. The post page gives that detail a home without making the Home feed longer.

## F-D4 Company and job role filters — 2026-12-11 and 2026-12-18

**Change:** Revised requirement F-D4.

**Original:** When a user enters a **Company** or **Job role** → results include alumni whose current _or past_ company/title matches.

**Revised:** **Company** and **Job role** each accept **several values**, entered as chips. An alum matches if their current or past company/title matches **any** of the chips. Job roles also match other forms of the same words, so "Software Engineering", "Software Engineers", and "Software Engineer" find the same alumni.

**Reason:** Students rarely target one company. They usually have a short list (Home already asks for target companies), and one filter value forced them to run the same search several times. The word-form matching came from testing with our larger demo data set. Searching "Software Engineering" returned nobody, even though many alumni had the title "Software Engineer", because the old match was an exact substring.

## F-D8 / F-E4 Breadcrumbs instead of Back buttons — 2026-11-28

**Change:** Revised requirements F-D8 and F-E4.

**Original:** F-D8: when a user opens a profile from the results and then clicks **Back** → the same keyword, filters, and results are shown again. F-E4: the Profile Hidden message appears "with a Back button".

**Revised:** Profile, post, and hidden-profile pages show a **breadcrumb trail** that names where the user came from (for example **Home › Search results › Maria Gonzalez**, or **Home › Messages › Maria Gonzalez**). Clicking **Search results** restores the same keyword, filters, and results. The browser's own Back button does the same, because the filters live in the URL.

**Reason:** A profile can be opened from Search, Home, a chat, or a post. A single "Back" button was ambiguous, because it went somewhere different each time and didn't say where. It also duplicated the browser's Back button. A breadcrumb says exactly where it goes ("Search results", "Messages"), and it still works when the page was opened from a shared link with no history.

## F-D10 / F-E5 Search for alumni users — 2026-11-28

**Change:** Revised requirements F-D10 and F-E5.

**Original:** F-D10 (Nice): when an alum opens Search → they can search students by major, graduation year, and skills. F-E5: an unknown profile id shows "We couldn't find that profile" with a link to Search.

**Revised:** When an alum opens `/search` they always get **student search** (by major, graduation year, and skill). Alumni do not search other alumni. On the "We couldn't find that profile" page, students get a link to alumni search and alumni get a link home.

**Reason:** Our problem statement is about connecting students with alumni, and in Part 1 the alum's reason to search was recruiting. Giving alumni two search modes added a choice that none of our scenarios needed. Since alumni can't use alumni search, the F-E5 link to it would have bounced them, so they get a link to Home instead.

## F-G3 / F-G4 Coffee chat cards link to the calendar — 2026-11-28

**Change:** Revised requirements F-G3 and F-G4 (addition).

**Original:** A pending invite shows a **Request Pending** card in both chat threads. Accepting changes it to "Coffee Chat Confirmed" and adds the meeting to both calendars.

**Revised:** As before, and in addition a pending invite card links to **its day on the calendar**, so the student can check what else they have that day before accepting. A confirmed card links to the calendar.

**Reason:** To decide whether to accept, a student needs to know if the time works. Without the link they had to leave the chat, open Calendar, and find the right month and day by hand.

## IR9 Side navigation items — 2026-11-28

**Change:** Revised requirement IR9.

**Original:** The side nav (Home, Messages, Calendar, Profile) is visible on every logged-in page, and the current section is highlighted and marked `aria-current="page"`.

**Revised:** The side nav is visible on every logged-in page, with **Home, Messages, and Calendar** for students and **Home, New post, Messages, and Calendar** for alumni. **Profile** is in the **Profile menu** at the bottom of the nav, next to Settings and Sign out. Search starts from the search box at the top of Home, so **Home stays highlighted on search results**. The current section is marked `aria-current="page"`.

**Reason:** Our state diagrams already put View/Edit Profile, Settings, and Sign out in one Profile Menu (D3), and listing Profile in both places was redundant. Search lives on Home in the Final Prototype, and F-C5 makes the Home search box the way in, so it's part of Home rather than a separate section. Posting is the main thing alumni do that students don't, so it got its own nav item.

## IR1 Navigation on phones — 2026-11-28

**Change:** Revised requirement IR1.

**Original:** Every page can be used at a screen width of 375px or wider with no horizontal scrolling, and the side nav collapses into a menu button below 768px.

**Revised:** Every page can be used at a screen width of 375px or wider with no horizontal scrolling. Below 768px the side nav becomes a **bottom tab bar** with the same items (Home, Messages, Calendar, and the Profile menu; plus New post for alumni).

**Reason:** There are only three or four destinations, so they all fit as tabs. A menu button would hide every destination behind an extra tap and make the user remember what's inside. Tabs at the bottom of the screen are also within thumb reach on a phone, and they match the bottom navigation students already know from mobile apps.

---

## Added requirements

All eight were added on **2026-11-28**, while building the pages they belong to. Each covers an edge case or a piece of the interface that the specification assumed but never stated.

## F-A10 Email already registered — 2026-11-28

**Change:** Added new requirement F-A10 (Must).

**Revised:** When the account form is submitted with an email that already has an account → "An account with this email already exists" appears with a **Sign in instead** link, and no second account is created.

**Reason:** The specification covered a non-Northeastern email (F-A5) but not a duplicate one. The API already rejected duplicates, but the sign-up page only showed a generic error, and a returning user who forgot they had an account had no way forward.

## F-A11 Landing page — 2026-11-28

**Change:** Added new requirement F-A11 (Must).

**Revised:** When a logged-out visitor opens `/` → a landing page explains what AlumNU is and shows **Create an account** and **Log in** buttons. A logged-in user who opens `/` goes to `/home`.

**Reason:** Diagram 1 started at the Login screen, but a first-time visitor arriving from a link had no idea what the site was for, and our target users include people with little technical confidence. A logged-in user should never have to see it.

## F-A12 Wrong-role pages and unknown URLs — 2026-11-28

**Change:** Added new requirement F-A12 (Must).

**Revised:** When a user opens a page meant for the other role (for example a student opens `/posts/new` or `/schedule/:id`) → they are redirected to `/home`. When anyone opens a URL that doesn't exist → a "Page not found" page appears with a link home.

**Reason:** Our route guards (Architecture decision 6) already did this, but no requirement said so, so nothing would catch a regression. Bad or out-of-date links are also common when people share URLs.

## F-C8 No matching alumni on Home — 2026-11-28

**Change:** Added new requirement F-C8 (Should).

**Revised:** When a student has no alumni matching their major, target companies, or target roles → Recommended Connections still shows alumni who are open to helping, with a note that links to their profile and asks them to add a major and goals. Only if there is truly nobody left to suggest does it show "No suggestions yet. Add your target companies and roles…".

**Reason:** This is the empty state for F-C1 (see the F-C1 revision above). A brand-new student is the user most likely to hit it.

## F-C9 Delete a post — 2026-11-28

**Change:** Added new requirement F-C9 (Nice).

**Revised:** When an alum clicks **Delete post** on one of their own posts and confirms → the post disappears from the feed for everyone. Students and other alumni see no Delete button.

**Reason:** Referral openings close. Without a way to remove a post, students would keep messaging the alum about a role that was already filled.

## F-F10 Messaging yourself — 2026-11-28

**Change:** Added new requirement F-F10 (Nice).

**Revised:** Your own profile shows no Message button, and opening your own profile id goes to My Profile. Opening `/chat/<your own id>` explains "You can't message yourself" and creates nothing. Nobody can open a conversation they aren't part of.

**Reason:** `/chat/:userId` takes any id from the URL, so these cases are reachable by editing a link. The API already refused them, and this requirement makes sure the interface explains the refusal instead of failing silently.

## IR14 Skip link — 2026-11-28

**Change:** Added new requirement IR14 (Must).

**Revised:** When a keyboard user presses Tab once on any page → a **Skip to main content** link appears first, and activating it moves focus to the page's main content.

**Reason:** The layout already had a skip link, listed under "Layout shell" in our architecture, but IR2 (keyboard access) didn't require it. With a side nav on every page, keyboard users would otherwise tab through every nav item on every page.

## IR15 Text alternatives — 2026-11-28

**Change:** Added new requirement IR15 (Should).

**Revised:** Every image has a text alternative (or an empty `alt` if it's decorative), initials avatars next to a name are hidden from screen readers, and every button and link, including icon-only ones like **×** and **‹ / ›**, has an accessible name.

**Reason:** Our accessibility audit (commit `d4898f0`, axe-core against WCAG 2.2 A/AA on every page) found controls whose names didn't say enough, such as a list of identical "Review" buttons that didn't say whose request each one opened. IR3 covered form labels, but no requirement covered names for buttons, links, and images, so nothing would catch a new icon-only button with no name.

---

## Changes to how requirements are tested

The specification's "How to test" column planned **Playwright end-to-end tests** for IR1, IR5, IR10, CR6, and the two-user coffee chat flow (F-G3, F-G4). **We did not build the Playwright suite.** What we did instead:

| Requirement                         | Planned                                  | What we did                                                                                                                                     |
| ----------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| F-G3, F-G4 (two-user flow)          | E2E with the dev toolbar's user switcher | Component tests render the app as the alum, then as the student, against the same stored data. They check both chat threads and both calendars. |
| IR10 (three clicks to Send Message) | E2E click count                          | A component test counts the clicks from search results to the chat.                                                                             |
| IR1 (no horizontal scroll at 375px) | E2E at a 375px viewport                  | A component test covers the mobile Filters toggle. Layout is checked by hand (see [Testing.md](Testing.md#manual-checks)).                      |
| IR5 (feedback within 100 ms)        | E2E timing                               | A component test checks that buttons are disabled and marked busy while saving. The 100 ms timing is checked by hand.                           |
| CR6 (Chrome, Firefox, Safari)       | Playwright in three browsers             | Checked by hand.                                                                                                                                |

**Reason:** jsdom-based component tests could already drive both sides of every two-user flow, because the fake API stores everything in one place. That covered the scenarios we most wanted end-to-end tests for, without adding a browser download of several hundred MB to every grader's and teammate's setup. What jsdom can't measure (real layout, timing, browser differences) is in the manual checklist in [Testing.md](Testing.md#manual-checks).

---

## Architecture changes (no requirement changed)

These are in [README.md](README.md#architecture), and are listed here so the history is in one place.

- **2026-11-28: Coffee chats are invites, not booked slots.** The specification's architecture listed "availability slots" in the seed data, from the early design where students booked an alum's open times. After TF2 we changed the flow so that alumni send invites. Invites are stored as a `coffee_invite` message in the conversation, and accepting one creates a meeting. Slots were removed from the data and the API.
- **2026-11-28: Settings page built** at `/settings`. The specification marked it "new route needed".
- **2026-12-10: SQLite database layer added** (`server/`). This is the first step toward a real backend: the same data in 15 tables, with the rules the API enforces also enforced as database constraints. **The interface does not use it yet**, so CR1 ("runs entirely in the browser with no server") still holds. It has its own tests in `tests/server/`.
- **2026-12-18: Tests seed from frozen fixtures** (`tests/fixtures/seed/`) instead of `src/data/`, so the demo data can grow without changing test results.
- **2026-12-18: The test runner is split into two projects.** The interface tests run in jsdom, and the database tests run in plain Node, because `node:sqlite` is a Node-only module. Before this, the database tests could not load on Node 22.
- **2026-12-18: Coverage reporting added** (`npm run test:coverage`), and CI now runs on Node 22 and 24.
