import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Vitest settings (https://vitest.dev/config/)
  test: {
    css: false,
    // npm run test:coverage writes a summary to the terminal and an HTML
    // report to coverage/index.html.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}', 'server/**/*.js'],
      exclude: ['src/main.jsx', 'src/pages/StyleguidePage.jsx', 'server/scripts/**'],
      reporter: ['text-summary', 'text', 'html'],
    },
    // Two groups of tests that need different environments.
    projects: [
      {
        // The interface: components, pages, routing, and the fake API, run in
        // a simulated browser (jsdom) with localStorage.
        extends: true,
        test: {
          name: 'app',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.js'],
          include: ['tests/**/*.test.{js,jsx}'],
          exclude: ['tests/server/**'],
          // Tests seed from a frozen copy of the mock data (tests/fixtures/seed),
          // not src/data, so the demo data can change without breaking tests.
          alias: [
            {
              find: /^\.\.\/data\/(students|alumni|posts|conversations|meetings)\.json$/,
              replacement: fileURLToPath(new URL('./tests/fixtures/seed/$1.json', import.meta.url)),
            },
          ],
        },
      },
      {
        // The SQLite database layer (server/). It uses node:sqlite, which only
        // exists in Node, so these tests run in plain Node, not jsdom.
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: ['tests/server/**/*.test.js'],
        },
      },
    ],
  },
})
