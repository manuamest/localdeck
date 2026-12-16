import assert from 'node:assert/strict'
import http from 'node:http'
import { test } from 'node:test'

import { classify } from '../extension/lib/classify.js'
import { listListeningPorts } from '../extension/lib/native.js'
import { BLOCKED_PORTS, DEFAULT_PORT_SPEC, isProbeable, mapLimit, parsePortSpec } from '../extension/lib/ports.js'
import { extractFavicon, extractTitle, probePort } from '../extension/lib/probe.js'
import { scan } from '../extension/lib/scan.js'

test('parsePortSpec expands ranges and removes duplicates', () => {
  assert.deepEqual(parsePortSpec('3000, 8000-8002,3000'), [3000, 8000, 8001, 8002])
  assert.throws(() => parsePortSpec('70000'), RangeError)
  assert.throws(() => parsePortSpec('9-1'), RangeError)
  assert.throws(() => parsePortSpec('abc'), RangeError)
})

test('default ports are valid and none is blocked by browsers', () => {
  const ports = parsePortSpec(DEFAULT_PORT_SPEC)
  assert.ok(ports.length > 50)
  assert.deepEqual(ports.filter((port) => BLOCKED_PORTS.has(port)), [])
  assert.equal(isProbeable(6000), false)
})

test('mapLimit keeps order and caps concurrency', async () => {
  let running = 0
  let peak = 0
  const result = await mapLimit([5, 1, 3, 2], 2, async (value) => {
    running += 1
    peak = Math.max(peak, running)
    await new Promise((resolve) => setTimeout(resolve, value))
    running -= 1
    return value * 2
  })
  assert.deepEqual(result, [10, 2, 6, 4])
  assert.equal(peak, 2)
})

test('extractTitle decodes entities and collapses whitespace', () => {
  assert.equal(extractTitle('<html><TITLE data-x>\n  Vite &amp; React\n</title>'), 'Vite & React')
  assert.equal(extractTitle('<title>&#x1F680; Rocket</title>'), '🚀 Rocket')
  assert.equal(extractTitle('<title> </title>'), null)
  assert.equal(extractTitle('{"ok":true}'), null)
})

test('extractFavicon prefers svg icons and resolves relative URLs', () => {
  const html = `
    <link rel="apple-touch-icon" href="/apple.png">
    <link rel="shortcut icon" href="/favicon.ico">
    <link href='/icon.svg?v=2' rel='icon'>`
  assert.equal(extractFavicon(html, 'http://localhost:5173/app/'), 'http://localhost:5173/icon.svg?v=2')
  assert.equal(extractFavicon('<p>none</p>', 'http://localhost:8000/'), 'http://localhost:8000/favicon.ico')
})

test('classify uses title, then port, then process name', () => {
  assert.deepEqual(classify('Swagger UI - FastAPI', 8000), { runtime: 'api', framework: 'Swagger' })
  assert.deepEqual(classify('', 5173), { runtime: 'javascript', framework: 'Vite' })
  assert.deepEqual(classify('', 9999, 'python3'), { runtime: 'python', framework: null })
  assert.deepEqual(classify('', 9999), { runtime: null, framework: null })
})

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler)
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

test('probePort reads title and favicon from a real HTML server', async () => {
  const server = await listen((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end('<title>My Vite App</title><link rel="icon" href="/vite.svg">')
  })
  const { port } = server.address()
  try {
    const result = await probePort(port, { host: '127.0.0.1' })
    assert.equal(result.kind, 'web')
    assert.equal(result.title, 'My Vite App')
    assert.equal(result.framework, 'Vite')
    assert.equal(result.favicon, `http://127.0.0.1:${port}/vite.svg`)
    assert.equal(result.url, `http://localhost:${port}/`)
  } finally {
    server.close()
  }
})

test('probePort reports JSON APIs as http and closed ports as null', async () => {
  const server = await listen((req, res) => {
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end('{"detail":"Not Found"}')
  })
  const { port } = server.address()
  try {
    const result = await probePort(port, { host: '127.0.0.1' })
    assert.equal(result.kind, 'http')
    assert.equal(result.status, 404)
    assert.equal(result.contentType, 'application/json')
  } finally {
    server.close()
  }
  assert.equal(await probePort(port, { host: '127.0.0.1', timeoutMs: 500 }), null)
})

test('probePort does not hang on endless streams', async () => {
  const server = await listen((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' })
    res.write('<title>Stream</title>')
    // Never ends.
  })
  const { port } = server.address()
  try {
    const result = await probePort(port, { host: '127.0.0.1', timeoutMs: 800 })
    assert.equal(result?.title ?? null, 'Stream')
  } catch (error) {
    assert.fail(error)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('scan in probe mode lists only ports that answer', async () => {
  const result = await scan({
    listPorts: async () => null,
    defaultSpec: '3000,5173,8000',
    probe: async (port) => (port === 5173 ? { port, kind: 'web', title: 'Vite', runtime: 'javascript', framework: 'Vite' } : null),
  })
  assert.equal(result.mode, 'probe')
  assert.deepEqual(result.services.map((service) => service.port), [5173])
})

test('scan in native mode keeps non-HTTP listeners and skips blocked ports', async () => {
  const probed = []
  const result = await scan({
    listPorts: async () => [
      { port: 5432, process: 'postgres', pid: 7, local: true },
      { port: 6000, process: 'Xorg', pid: 8, local: true },
      { port: 3000, process: 'node', pid: 9, local: true },
      { port: 3000, process: null, pid: null, local: true },
      { port: 9100, process: 'exporter', pid: 10, local: false },
    ],
    probe: async (port) => {
      probed.push(port)
      return port === 3000 ? { port, kind: 'web', title: 'Next', runtime: null, framework: null } : null
    },
  })
  assert.equal(result.mode, 'native')
  assert.deepEqual(probed.sort(), [3000, 5432])
  assert.deepEqual(
    result.services.map((service) => [service.port, service.kind, service.process, service.runtime]),
    [
      [3000, 'web', 'node', 'javascript'],
      [5432, 'tcp', 'postgres', 'database'],
      [6000, 'tcp', 'Xorg', null],
      [9100, 'tcp', 'exporter', null],
    ],
  )
})

test('listListeningPorts falls back to null when the helper is missing', async () => {
  assert.equal(await listListeningPorts(undefined), null)
  const failing = { sendNativeMessage: async () => { throw new Error('not found') } }
  assert.equal(await listListeningPorts(failing), null)
  const working = { sendNativeMessage: async () => ({ ports: [{ port: 22, process: 'sshd', pid: 1 }, { port: 'x' }] }) }
  assert.deepEqual(await listListeningPorts(working), [{ port: 22, process: 'sshd', pid: 1, local: true }])
})
