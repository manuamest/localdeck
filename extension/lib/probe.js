// HTTP probing of localhost ports. Pure functions take `fetchImpl` so they can be tested.

import { classify } from './classify.js'

const MAX_BODY_BYTES = 64 * 1024
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', bull: '•',
  ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', copy: '©', reg: '®', trade: '™',
}

export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const value = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(value) && value > 0 && value < 0x110000 ? String.fromCodePoint(value) : match
    }
    return ENTITIES[code.toLowerCase()] ?? match
  })
}

export function extractTitle(html) {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)
  if (!match) return null
  const title = decodeEntities(match[1].replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim()
  return title || null
}

function attributes(tag) {
  const attrs = {}
  const pattern = /([a-z_:][-a-z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi
  let match
  // Skip the tag name itself.
  const body = tag.replace(/^<\s*[a-z]+/i, '').replace(/\/?>$/, '')
  while ((match = pattern.exec(body))) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '')
  }
  return attrs
}

// Prefer SVG, then PNG, then ICO; rel="icon" over "shortcut icon" over "apple-touch-icon".
export function extractFavicon(html, baseUrl) {
  const candidates = []
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const { rel = '', href } = attributes(tag)
    if (!href) continue
    const rels = new Set(rel.toLowerCase().split(/\s+/))
    let score
    if (rels.has('icon') && !rels.has('shortcut')) score = 0
    else if (rels.has('icon')) score = 10
    else if (rels.has('apple-touch-icon')) score = 20
    else continue
    const path = href.toLowerCase().split('?')[0]
    score += path.endsWith('.svg') ? 0 : path.endsWith('.png') ? 1 : path.endsWith('.ico') ? 2 : 3
    candidates.push({ score, href })
  }
  candidates.sort((a, b) => a.score - b.score)
  try {
    return new URL(candidates[0]?.href ?? '/favicon.ico', baseUrl).href
  } catch {
    return null
  }
}

async function readLimited(response) {
  if (!response.body?.getReader) return (await response.text()).slice(0, MAX_BODY_BYTES)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  try {
    while (size < MAX_BODY_BYTES) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      text += decoder.decode(value, { stream: true })
    }
  } catch {
    // Timed out mid-body (for example an endless stream): keep what arrived.
  } finally {
    reader.cancel().catch(() => {})
  }
  return text
}

async function fetchOnce(url, fetchImpl, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const started = Date.now()
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'follow',
    })
    const contentType = response.headers.get('content-type') ?? ''
    const isHtml = contentType.includes('text/html')
    const body = isHtml ? await readLimited(response) : ''
    if (!isHtml) response.body?.cancel?.().catch(() => {})
    return {
      url: response.url || url,
      status: response.status,
      contentType,
      isHtml,
      body,
      ms: Date.now() - started,
    }
  } finally {
    clearTimeout(timer)
  }
}

function isHttpsRequiredReply(result) {
  if (result.status !== 400) return false
  const text = result.body.toLowerCase()
  return text.includes('http request to an https server') || text.includes('plain http request was sent to https')
}

// Returns a service description for an HTTP(S) listener on `port`, or null if nothing answers.
export async function probePort(port, { fetchImpl = fetch, timeoutMs = 1500, host = 'localhost', tryHttps = true } = {}) {
  let result = null
  for (const protocol of tryHttps ? ['http', 'https'] : ['http']) {
    try {
      result = await fetchOnce(`${protocol}://${host}:${port}/`, fetchImpl, timeoutMs)
      if (protocol === 'http' && isHttpsRequiredReply(result)) continue
      result.protocol = protocol
      break
    } catch {
      result = null
    }
  }
  if (!result) return null

  const title = result.isHtml ? extractTitle(result.body) : null
  const { runtime, framework } = classify(title ?? '', port)
  return {
    port,
    protocol: result.protocol,
    url: `${result.protocol}://localhost:${port}/`,
    status: result.status,
    ms: result.ms,
    kind: result.isHtml ? 'web' : 'http',
    contentType: result.contentType.split(';')[0].trim() || null,
    title: title && !/^redirecting/i.test(title) ? title : null,
    favicon: result.isHtml ? extractFavicon(result.body, result.url) : null,
    runtime,
    framework,
  }
}
