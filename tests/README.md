# Tests

This is the quick guide for writing tests. For what the suite covers, requirement by requirement, and the manual checks, see **[Testing.md](../Testing.md)**.

Automated tests use **[Vitest](https://vitest.dev)** (test runner, built into Vite) and
**[React Testing Library](https://testing-library.com/docs/react-testing-library/intro)**
(renders components and interacts with them the way a user would).

```bash
npm test            # watch mode: reruns tests when you save
npm run test:run    # run once
npm run test:coverage  # run once with a coverage report (what CI runs)
```

## Layout

| Folder        | What's tested                                                                                                             | Status      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `api/`        | The fake API: auth, users/search, posts, conversations/referrals, meetings/invites                                        | Implemented |
| `components/` | Shared components: Button, form inputs, ProfileCard                                                                       | Implemented |
| `routing/`    | Route guards (login, verification, onboarding, role checks) and the role-aware nav bar                                    | Implemented |
| `pages/`      | Page tests that drive the real app like a user: auth, home, post, search, profile, my-profile, chat-calendar, settings    | Implemented |
| `unit/`       | Pure functions with no React (filter ↔ URL helpers, profile validation and formatting)                                    | Implemented |
| `server/`     | The SQLite database layer (`server/db`). Runs in plain Node, not jsdom (see `vite.config.js`)                             | Implemented |
| `fixtures/`   | `seed/`: the frozen demo data every test starts from                                                                      |             |
| `helpers/`    | `renderApp(route, { as })` renders the whole app logged in as any mock user; `renderWithRouter(ui)` for single components |             |
| `setup.js`    | Runs before every `app` test: resets mock data, logs out, and freezes the clock at `2026-11-19T12:00Z`                    |             |

Every test starts from the same seed data, so tests can't affect each other. Tests seed from a frozen copy in `fixtures/seed/` (wired up in `vite.config.js`), not `src/data/`, so the demo data can change without breaking tests.

## Naming tests after requirements

Every test name starts with the ID of the requirement it verifies, from [docs/REQUIREMENTS.md](../docs/REQUIREMENTS.md), e.g. `it('F-D2: filters by major', …)` or `describe('F-D1–F-D9 Alumni search', …)`. To find every test for a requirement, search the repo for its ID (`grep -rn "F-D6" tests`). Tests with no ID cover internal rules that aren't user-facing requirements.

## Writing a test

```jsx
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { it, expect } from 'vitest'
import { currentPath, renderApp } from '../helpers/renderApp'

it('F-E2: Send Message opens a chat with that alum', async () => {
  renderApp('/profile/a1', { as: 's1' }) // logged in as student Alex
  await userEvent.click(await screen.findByRole('link', { name: 'Send Message' }))
  await waitFor(() => expect(currentPath()).toBe('/chat/a1'))
})
```

Tips:

- Find elements the way a user would: `getByRole`, `getByLabelText`, `getByText`. If you can't find an element by role or label, it is probably not accessible either.
- Use `findBy…` (async) for anything that appears after data loads.
- Each test should map to a requirement from our spec, and its name should start with that ID. If a requirement is hard to test, it probably needs to be more specific.
