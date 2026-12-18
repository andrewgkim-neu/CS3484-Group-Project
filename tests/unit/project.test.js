// Constraint requirements checked against the project itself.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..', '..')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? sourceFiles(path) : [path]
  })
}
const sources = sourceFiles(join(ROOT, 'src')).filter((f) => /\.(jsx?|css)$/.test(f))

describe('CR1 Runs in the browser with no server', () => {
  it('CR1: no source file talks to a server; data comes only from the fake API', () => {
    const offenders = sources.filter((f) =>
      /\bfetch\(|XMLHttpRequest|axios|new WebSocket/.test(readFileSync(f, 'utf8')),
    )
    expect(offenders).toEqual([])
  })

  it('CR1: pages never read the seed data directly', () => {
    const offenders = sources
      .filter((f) => !f.includes(`${join('src', 'api')}`))
      .filter((f) => /from ['"][./]*data\//.test(readFileSync(f, 'utf8')))
    expect(offenders).toEqual([])
  })
})

describe('CR5 One-command setup and CI', () => {
  it('CR5: the dev, lint, test, and build scripts exist, and CI runs them', () => {
    for (const script of ['dev', 'lint', 'test:run', 'test:coverage', 'build']) {
      expect(pkg.scripts).toHaveProperty(script)
    }
    // CI runs the whole suite through test:coverage (vitest run --coverage).
    expect(pkg.scripts['test:coverage']).toBe('vitest run --coverage')
    const ci = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8')
    for (const step of ['npm ci', 'npm run lint', 'npm run test:coverage', 'npm run build']) {
      expect(ci).toContain(step)
    }
  })
})

describe('CR7 React 19 and plain CSS, no UI kit', () => {
  it('CR7: uses React 19 and no third-party UI component library', () => {
    expect(pkg.dependencies.react).toMatch(/\^?19/)
    const uiKits =
      /^(@mui|@chakra-ui|antd|react-bootstrap|bootstrap|tailwindcss|@radix-ui|@headlessui|semantic-ui|@mantine)/
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })
    expect(deps.filter((d) => uiKits.test(d))).toEqual([])
  })

  it('CR7: component and page styles use the design tokens, not raw hex colors', () => {
    const offenders = sources
      // tokens.css defines the colors; the dev toolbar only exists in development.
      .filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css') && !f.includes('DevToolbar'))
      .flatMap((f) =>
        readFileSync(f, 'utf8')
          .split('\n')
          .filter((line) => /#[0-9a-fA-F]{3,6}\b/.test(line))
          .map((line) => `${f.replace(ROOT, '')}: ${line.trim()}`),
      )
    expect(offenders).toEqual([])
  })
})
