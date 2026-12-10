# Database

The first piece of the real backend: a SQLite database that holds the same data as the fake API, filled from the same mock data in `src/data/*.json`.

**The frontend doesn't use it yet.** Pages still go through `src/api/`, which keeps data in `localStorage`. The next step is a small server that reads and writes this database, after which `src/api/` switches from `localStorage` to `fetch()` calls.

## Getting started

```sh
npm run db:reset
```

That creates `server/data/alumnu.db` and loads the mock data. Run it again any time to start over. The file is git-ignored, so everyone builds their own copy.

There's nothing to install: it uses `node:sqlite`, which is built into Node 22.13 and later. To browse the data, open the file in any SQLite viewer (e.g. [DB Browser for SQLite](https://sqlitebrowser.org/) or the VS Code "SQLite Viewer" extension), or use the `sqlite3` command that comes with macOS:

```sh
sqlite3 server/data/alumnu.db
sqlite> .tables
sqlite> SELECT first_name, current_company FROM users WHERE role = 'alumni';
```

## Files

| File                  | What it does                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `db/schema.sql`       | Every table, index and rule. Start here.                                                                                    |
| `db/connection.js`    | `openDatabase()`, `createSchema()`, `transaction()`                                                                         |
| `db/seed.js`          | `seedDatabase()` loads `src/data/*.json`. Passwords are hashed on the way in.                                               |
| `db/read.js`          | `readAll()`, `readUsers()`… turn rows back into the exact objects the frontend uses today (same field names, no passwords). |
| `db/passwords.js`     | `hashPassword()` / `verifyPassword()` with scrypt                                                                           |
| `scripts/db-reset.js` | `npm run db:reset`                                                                                                          |
| `../tests/server/`    | Tests: seed → read back gives the original mock data, constraints, account deletion                                         |

## Tables

```mermaid
erDiagram
    users ||--o{ user_skills : has
    users ||--o{ user_target_companies : "student targets"
    users ||--o{ user_target_roles : "student targets"
    users ||--o{ user_links : has
    users ||--o{ work_history : has
    users ||--o{ dismissed_suggestions : "student dismissed"
    users ||--o{ posts : "alum writes"
    posts ||--o{ post_tags : has
    users ||--o{ meetings : "alum / student"
    conversations ||--o{ conversation_participants : has
    users ||--o{ conversation_participants : "is in"
    conversations ||--o{ messages : has
    users ||--o{ messages : sends
    messages ||--o| coffee_invites : "if coffee_invite"
    messages ||--o| referral_requests : "if referral_request"
    coffee_invites }o--o| meetings : "accepted -> creates"
```

How the JSON maps onto tables:

- **Students and alumni share `users`.** Role-specific columns (`minor`, `resume_*` for students; `current_title`, `networking_status`… for alumni) are NULL for the other role.
- **Lists get their own table** (`user_skills`, `post_tags`, …) with a `position` column so their order is kept. That also makes them searchable with plain SQL, e.g. every alum who knows Python.
- **`workHistory` (students) and `jobHistory` (alumni) are both `work_history`.** It's the same shape with a different name.
- **A message's `invite` or `referral` details** live in `coffee_invites` / `referral_requests`, one row per message.
- **Settings** are a JSON column on `users`, since the set of preferences changes often and is always read whole.
- **Timestamps** are ISO strings like `2026-11-17T15:00:00.000Z`, the same as the JSON. SQLite has no date type, and ISO strings sort correctly as text.

## Rules the database enforces

The database blocks invalid data even if the API code has a bug:

- Allowed values for roles, post types, networking statuses, invite/referral/meeting statuses (same lists as `src/constants.js`)
- Unique email addresses, ignoring upper/lower case
- Every id that points at another row must exist (foreign keys), e.g. no post by a user who doesn't exist
- A meeting must end after it starts
- Deleting a user removes their posts, meetings, and every conversation they were in, the same as `deleteAccount()` in `src/api/auth.js`

Rules that depend on who's asking (only alumni can post, an invite can't overlap the alum's calendar) stay in the API code, which will move to the server next.
