import assert from 'node:assert/strict'
import { test } from 'node:test'

import { missingKeys, resolveLanguage, translator } from '../extension/lib/i18n.js'
import { CHOICES, DEFAULTS, normalizeSettings, parsePortNames, scanOptions } from '../extension/lib/settings.js'
import { buildList, copyText, countLabel, describe, serviceUrl } from '../extension/lib/view.js'

const t = translator('en')
const svc = (port, extra = {}) => ({
  port, kind: 'web', title: null, framework: null, process: null, pid: null, runtime: null,
  url: `http://localhost:${port}/`, protocol: 'http', status: 200, ms: 10, contentType: 'text/html', local: true, ...extra,
})

test('every default is a valid choice and normalizes to itself', () => {
  for (const [key, values] of Object.entries(CHOICES)) assert.ok(values.includes(DEFAULTS[key]), key)
  assert.deepEqual(normalizeSettings(DEFAULTS), DEFAULTS)
})

test('normalizeSettings drops bad values and clamps numbers', () => {
  const settings = normalizeSettings({
    theme: 'neon', glass: 'strong', badge: 'yes', timeoutMs: 999999, concurrency: 0,
    hiddenPorts: '3000, nope', pinnedPorts: '5173,8000-8002', portNames: '3000 = Web', unknown: 1,
  })
  assert.equal(settings.theme, 'system')
  assert.equal(settings.glass, 'strong')
  assert.equal(settings.badge, true)
  assert.equal(settings.timeoutMs, 10000)
  assert.equal(settings.concurrency, 1)
  assert.equal(settings.hiddenPorts, '')
  assert.equal(settings.pinnedPorts, '5173,8000-8002')
  assert.equal('unknown' in settings, false)
  assert.deepEqual(normalizeSettings(null), DEFAULTS)
})

test('parsePortNames reads one name per line', () => {
  assert.deepEqual([...parsePortNames('3000 = Front\n 8000: API \nbad\n99999 = x')], [[3000, 'Front'], [8000, 'API']])
})

test('scanOptions passes hidden ports as a set', () => {
  const options = scanOptions(normalizeSettings({ hiddenPorts: '22, 5432', useNative: false }))
  assert.deepEqual([...options.skipPorts], [22, 5432])
  assert.equal(options.useNative, false)
})

test('translations are complete and pick the browser language', () => {
  assert.deepEqual(missingKeys(), { en: [], es: [] })
  assert.equal(resolveLanguage('auto', 'es-ES'), 'es')
  assert.equal(resolveLanguage('auto', 'fr-FR'), 'en')
  assert.equal(resolveLanguage('en', 'es-ES'), 'en')
  assert.equal(translator('es')('count.services', { n: 3 }), '3 servicios')
})

test('describe respects detail toggles and custom names', () => {
  const service = svc(3000, { title: 'Vite App', framework: 'Vite', process: 'node', pid: 42, ms: 12 })
  const all = { ...DEFAULTS, showPid: true, showUrl: true, portNames: '3000 = Frontend' }
  assert.deepEqual(describe(service, all, t), { title: 'Frontend', meta: 'localhost:3000 · Vite App · Vite · node · pid 42 · 12 ms' })
  const none = { ...DEFAULTS, showFramework: false, showProcess: false, showResponseTime: false }
  assert.deepEqual(describe(service, none, t), { title: 'Vite App', meta: '' })
})

test('buildList filters, pins, sorts and groups', () => {
  const result = {
    services: [
      svc(8000, { title: 'API', kind: 'http', runtime: 'python', ms: 5 }),
      svc(5173, { title: 'Vite', runtime: 'javascript', ms: 30 }),
      svc(3000, { title: 'Next', runtime: 'javascript', ms: 20 }),
      svc(5432, { kind: 'tcp', url: null, process: 'postgres', runtime: 'database' }),
      svc(9100, { kind: 'tcp', url: null, local: false }),
    ],
  }
  const ports = (groups) => groups.flatMap((g) => g.items.map((i) => i.service.port))
  const base = { ...DEFAULTS }
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: base, query: '', t })), [3000, 5173, 8000])
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: { ...base, showApis: false }, query: '', t })), [3000, 5173])
  assert.deepEqual(ports(buildList(result, { view: 'all', settings: base, query: '', t })), [3000, 5173, 5432, 8000])
  assert.deepEqual(ports(buildList(result, { view: 'all', settings: { ...base, showRemote: true }, query: '', t })), [3000, 5173, 5432, 8000, 9100])
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: { ...base, sortBy: 'response' }, query: '', t })), [8000, 3000, 5173])
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: { ...base, sortBy: 'name', pinnedPorts: '8000' }, query: '', t })), [8000, 3000, 5173])
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: { ...base, hiddenPorts: '3000' }, query: '', t })), [5173, 8000])
  assert.deepEqual(ports(buildList(result, { view: 'web', settings: base, query: 'vit', t })), [5173])

  const grouped = buildList(result, { view: 'all', settings: { ...base, groupBy: 'type', pinnedPorts: '5432' }, query: '', t })
  assert.deepEqual(grouped.map((g) => [g.label, g.items.map((i) => i.service.port)]), [
    ['Pinned', [5432]], ['JavaScript', [3000, 5173]], ['Python', [8000]],
  ])
})

test('open address and copy format follow settings', () => {
  const service = svc(5173)
  assert.equal(serviceUrl(service, { ...DEFAULTS, openHost: '127.0.0.1' }), 'http://127.0.0.1:5173/')
  assert.equal(copyText(service, { ...DEFAULTS, copyFormat: 'hostPort' }), 'localhost:5173')
  assert.equal(copyText(service, { ...DEFAULTS, copyFormat: 'port' }), '5173')
  assert.equal(copyText(service, DEFAULTS), 'http://localhost:5173/')
  assert.equal(countLabel({ services: [service] }, 'web', t), '1 service')
})
