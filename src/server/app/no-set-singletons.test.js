import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { setIds } from './set-features-test-support.js'
import { routeWithSetContext } from './shared/set-context.js'

const APP_DIR = path.dirname(fileURLToPath(import.meta.url))

const withoutComments = (source) =>
  source
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')

const FIXTURE_GATEWAY = path.resolve(
  APP_DIR,
  '../../../test/fixtures/second-set.js'
)

const sourceOf = (file) => ({
  name: path.basename(file),
  source: withoutComments(readFileSync(file, 'utf8'))
})

const withSetNamesNormalised = ({ name, source }) => ({
  name,
  source: source
    .replace(/\bsetId\b/g, 'SET_ID')
    .replace(/\bsetBase\b/g, 'SET_BASE')
})

const routeGatewayFiles = () =>
  readdirSync(APP_DIR)
    .filter((name) => /^routes-[a-z0-9-]+\.js$/.test(name))
    .map((name) => sourceOf(path.join(APP_DIR, name)))

const setBindingsFiles = () =>
  setIds.map((setDirectory) =>
    sourceOf(path.join(APP_DIR, 'sets', setDirectory, 'set-bindings.js'))
  )

const registrationFiles = () =>
  [path.join(APP_DIR, 'set-plugin.js'), FIXTURE_GATEWAY]
    .map(sourceOf)
    .map(withSetNamesNormalised)

const gatewayFiles = () => [
  ...routeGatewayFiles(),
  ...setBindingsFiles(),
  ...registrationFiles()
]

const callsOf = (source, name) => {
  const opener = new RegExp(`\\b${name}\\(`, 'g')
  const calls = []
  let match = opener.exec(source)
  while (match !== null) {
    let depth = 1
    let cursor = opener.lastIndex
    while (cursor < source.length && depth > 0) {
      if (source[cursor] === '(') {
        depth += 1
      }
      if (source[cursor] === ')') {
        depth -= 1
      }
      cursor += 1
    }
    calls.push(source.slice(opener.lastIndex, cursor - 1))
    match = opener.exec(source)
  }
  return calls
}

const SEAMS = [
  'configureObligationSet',
  'configureFulfilmentRegistry',
  'configureCommodityReference',
  'configureReadyForCheckYourAnswers',
  'configureJourneyFlow',
  'buildDispatch',
  'configureRecords',
  'configureSession'
]

describe('no set singletons — every gateway is keyed by its set', () => {
  it('Should find at least one gateway to check', () => {
    expect(gatewayFiles().length).toBeGreaterThan(0)
  })

  it('Should build every shipped gateway through buildSetPlugin with its own set id', () => {
    for (const { name, source } of routeGatewayFiles()) {
      expect(source, `${name} does not call buildSetPlugin`).toContain(
        'buildSetPlugin('
      )
      const setDirectory = name.replace(/^routes-|\.js$/g, '')
      expect(source, `${name} does not take its own set bindings`).toContain(
        `./sets/${setDirectory}/set-bindings.js`
      )
    }
    for (const { source } of setBindingsFiles()) {
      expect(source).toMatch(/setId:\s*SET_ID/)
    }
  })

  it.each(SEAMS)('Should pass the set id first to %s', (seam) => {
    for (const { name, source } of gatewayFiles()) {
      const calls = [
        ...source.matchAll(new RegExp(`\\b${seam}\\(([^,)]*)`, 'g'))
      ]
      for (const [, firstArgument] of calls) {
        expect(
          firstArgument.trim(),
          `${name} calls ${seam} without a set id first`
        ).toMatch(/^(setId|SET_ID)$/)
      }
    }
  })

  it('Should sandbox every lifecycle extension a gateway registers', () => {
    for (const { name, source } of registrationFiles()) {
      const extensions = [...source.matchAll(/server\.ext\(/g)]
      expect(
        extensions.length,
        `${name} registers no extension — has the gateway moved?`
      ).toBeGreaterThan(0)

      const sandboxed = [...source.matchAll(/\{ sandbox: 'plugin' \}/g)]
      expect(
        sandboxed.length,
        `${name} registers ${extensions.length} extension(s) but sandboxes ${sandboxed.length}`
      ).toBe(extensions.length)
    }
  })

  it('Should register a mount prefix for its set', () => {
    for (const { name, source } of registrationFiles()) {
      expect(source, `${name} never calls registerSetMount`).toContain(
        'registerSetMount(SET_ID, SET_BASE)'
      )
    }
  })

  it('Should run its registration inside its own set context', () => {
    for (const { name, source } of registrationFiles()) {
      expect(
        source,
        `${name} configures seams outside withSetContext`
      ).toContain('withSetContext(SET_ID')
    }
  })

  it('Should re-enter its own set around every entry guard it registers', () => {
    for (const { name, source } of registrationFiles()) {
      const entryGuards = callsOf(source, 'server\\.ext').filter((argument) =>
        argument.includes("'onPreHandler'")
      )
      expect(
        entryGuards.length,
        `${name} registers no onPreHandler — has the entry guard moved?`
      ).toBeGreaterThan(0)

      const wrapped = entryGuards.filter((argument) =>
        argument.includes('runInRequestContext(request, SET_ID')
      )
      expect(
        wrapped.length,
        `${name} registers ${entryGuards.length} onPreHandler extension(s) but binds request context in ${wrapped.length}`
      ).toBe(entryGuards.length)
    }
  })

  it('Should wrap its routes so handlers resolve their own set', () => {
    for (const { name, source } of registrationFiles()) {
      const registrations = callsOf(source, 'server\\.route')
      expect(
        registrations.length,
        `${name} registers no routes — has the gateway moved?`
      ).toBeGreaterThan(0)

      const wrapped = registrations.filter((argument) =>
        argument.includes('routeWithSetContext(SET_ID')
      )
      expect(
        wrapped.length,
        `${name} makes ${registrations.length} server.route call(s) but wraps ${wrapped.length}`
      ).toBe(registrations.length)
    }
  })

  it('Should register its journey cookies through the set-scoped seam', () => {
    for (const { name, source } of registrationFiles()) {
      expect(source, `${name} never registers its journey cookies`).toContain(
        'registerJourneyCookie(server)'
      )
    }
  })

  it('Should register journey cookies only after the session seam is configured', () => {
    for (const { name, source } of registrationFiles()) {
      expect(callsOf(source, 'configureSession'), name).toHaveLength(1)
      expect(callsOf(source, 'registerJourneyCookie'), name).toHaveLength(1)
      expect(
        source.indexOf('configureSession('),
        `${name} registers journey cookies before configuring the session`
      ).toBeLessThan(source.indexOf('registerJourneyCookie('))
    }
  })
})

describe('no set singletons — every declared route shape is wrapped', () => {
  const declaredMethods = (route) => [
    ['handler', route.handler],
    ['options.handler', route.options?.handler],
    ...[route.options?.pre ?? []]
      .flat()
      .map((entry, index) => [
        `options.pre[${index}]`,
        typeof entry === 'function' ? entry : entry?.method
      ])
  ]

  const wrappedValueOf = (route, key) => {
    const [head, ...rest] = key.split('.')
    if (head === 'handler') {
      return route.handler
    }
    const [name] = rest
    if (name === 'handler') {
      return route.options?.handler
    }
    const index = Number(/\[(?<index>\d+)]/.exec(name).groups.index)
    const entry = [route.options?.pre ?? []].flat()[index]
    return typeof entry === 'function' ? entry : entry?.method
  }

  it.each([
    ...setIds.map((setDirectory) => [
      setDirectory,
      `./sets/${setDirectory}/journeys/linear/features/index.js`,
      'allRoutes'
    ]),
    ['the second-set fixture', '../../../test/fixtures/second-set.js', 'routes']
  ])('Should wrap every method %s declares', async (_label, module, name) => {
    const routes = (await import(module))[name]
    expect(routes.length).toBeGreaterThan(0)

    for (const route of routes) {
      const wrapped = routeWithSetContext('any-set', route)
      for (const [key, method] of declaredMethods(route)) {
        if (typeof method === 'function') {
          expect(
            wrappedValueOf(wrapped, key),
            `${route.method} ${route.path} leaves ${key} unwrapped`
          ).not.toBe(method)
        }
      }
    }
  })
})

describe('no set singletons — the set base is derived, never spelled out', () => {
  it.each(setIds)(
    'Should take the %s mount prefix from its set id',
    async (setDirectory) => {
      const { SET_BASE, SET_ID } = await import(`./sets/${setDirectory}/set.js`)

      expect(SET_ID).toBe(setDirectory)
      expect(SET_BASE).toBe(`/${SET_ID}`)
    }
  )

  it.each(setIds)('Should never mount %s at the root', async (setDirectory) => {
    const { SET_BASE } = await import(`./sets/${setDirectory}/set.js`)

    expect(SET_BASE).not.toBe('')
    expect(SET_BASE).not.toBe('/')
  })
})
