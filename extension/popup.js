import { scan } from './lib/scan.js'

const api = globalThis.chrome
const ORIGINS = ['http://localhost/*', 'https://localhost/*', 'http://127.0.0.1/*', 'https://127.0.0.1/*']
const CACHE_KEY = 'lastScan'
const VIEW_KEY = 'view'

const $ = (selector) => document.querySelector(selector)
const els = {
  summary: $('#summary'),
  rescan: $('#rescan'),
  query: $('#query'),
  tabs: [...document.querySelectorAll('[data-view]')],
  permission: $('#permission'),
  grant: $('#grant'),
  list: $('#list'),
  empty: $('#empty'),
  mode: $('#mode'),
  helper: $('#helper'),
  row: $('#row'),
}

const state = { result: null, view: 'web', query: '', scanning: false }

function relativeTime(timestamp) {
  const seconds = Math.round((Date.now() - timestamp) / 1000)
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function visibleServices() {
  const services = state.result?.services ?? []
  const query = state.query.trim().toLowerCase()
  return services.filter((service) => {
    if (state.view === 'web' && service.kind === 'tcp') return false
    if (!query) return true
    return [service.port, service.title, service.framework, service.process]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query))
  })
}

function describe(service) {
  const title =
    service.title ?? service.framework ?? service.process ?? (service.kind === 'tcp' ? 'TCP listener' : `localhost:${service.port}`)
  const meta = []
  if (service.framework && service.framework !== title) meta.push(service.framework)
  if (service.process && service.process !== title) meta.push(service.process)
  if (service.kind === 'tcp') {
    if (service.pid) meta.push(`pid ${service.pid}`)
    meta.push('not HTTP')
  } else {
    if (service.protocol === 'https') meta.push('https')
    if (service.kind === 'http' && service.contentType) meta.push(service.contentType)
    if (service.status && service.status >= 400) meta.push(`HTTP ${service.status}`)
    if (Number.isFinite(service.ms)) meta.push(`${service.ms} ms`)
  }
  return { title, meta: meta.join(' · ') }
}

// The page's declared icon first, then /favicon.ico, which most dev servers and APIs serve.
function faviconCandidates(service) {
  if (!service.url) return []
  const fallback = new URL('/favicon.ico', service.url).href
  return [...new Set([service.favicon, fallback].filter(Boolean))]
}

function renderRow(service) {
  const node = els.row.content.firstElementChild.cloneNode(true)
  const { title, meta } = describe(service)
  node.dataset.kind = service.kind
  node.querySelector('.port').textContent = service.port
  node.querySelector('.title').textContent = title
  node.querySelector('.meta').textContent = meta
  node.querySelector('.icon b').textContent = (title.match(/[a-z0-9]/i) ?? ['•'])[0]

  const img = node.querySelector('.icon img')
  const icons = faviconCandidates(service)
  if (icons.length) {
    img.addEventListener('error', () => {
      icons.shift()
      if (icons.length) img.src = icons[0]
      else img.classList.add('broken')
    })
    img.src = icons[0]
  }

  const link = node.querySelector('.row-link')
  const copy = node.querySelector('.copy')
  if (service.url) {
    link.href = service.url
    link.title = service.url
    link.addEventListener('click', (event) => {
      event.preventDefault()
      openUrl(service.url, event.metaKey || event.ctrlKey)
    })
    copy.addEventListener('click', async () => {
      await navigator.clipboard.writeText(service.url)
      copy.dataset.done = 'true'
      setTimeout(() => delete copy.dataset.done, 1200)
    })
  }
  return node
}

function renderSkeleton(count = 4) {
  els.list.replaceChildren(
    ...Array.from({ length: count }, () => {
      const item = document.createElement('li')
      item.className = 'skeleton glass'
      return item
    }),
  )
}

function render() {
  const result = state.result
  const native = result?.mode === 'native'
  els.mode.dataset.mode = native ? 'native' : 'probe'
  els.mode.querySelector('span').textContent = native ? 'Native helper · all ports' : 'Browser probe · common ports'
  els.helper.hidden = native
  const all = els.tabs.find((tab) => tab.dataset.view === 'all')
  all.disabled = !native
  all.title = native ? '' : 'Install the native helper to list non-HTTP ports'
  if (!native && state.view === 'all') state.view = 'web'
  els.tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.view === state.view)))

  if (!result) {
    els.summary.textContent = 'Scanning…'
    els.empty.hidden = true
    if (!els.permission.hidden) els.list.replaceChildren()
    return
  }

  const open = result.services.filter((service) => state.view === 'all' || service.kind !== 'tcp').length
  const noun = state.view === 'all' ? 'port' : 'service'
  els.summary.textContent = `${open} ${noun}${open === 1 ? '' : 's'} · ${state.scanning ? 'scanning…' : relativeTime(result.scannedAt)}`

  const services = visibleServices()
  els.list.replaceChildren(...services.map(renderRow))
  els.empty.hidden = services.length > 0
  els.empty.textContent = state.query ? 'No port matches that filter.' : 'Nothing is listening on the scanned ports.'
}

async function openUrl(url, background) {
  await api.tabs.create({ url, active: !background })
  if (!background) window.close()
}

async function hasPermission() {
  try {
    return await api.permissions.contains({ origins: ORIGINS })
  } catch {
    return true
  }
}

async function runScan() {
  if (state.scanning) return
  if (!(await hasPermission())) {
    els.permission.hidden = false
    els.summary.textContent = 'Waiting for access'
    return
  }
  els.permission.hidden = true
  state.scanning = true
  els.rescan.setAttribute('aria-busy', 'true')
  if (!state.result) renderSkeleton()
  else render()
  try {
    state.result = await scan()
    await api.storage.local.set({ [CACHE_KEY]: state.result })
  } finally {
    state.scanning = false
    els.rescan.removeAttribute('aria-busy')
    render()
  }
}

function bind() {
  els.rescan.addEventListener('click', runScan)
  els.query.addEventListener('input', () => {
    state.query = els.query.value
    render()
  })
  els.query.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    const first = visibleServices().find((service) => service.url)
    if (first) openUrl(first.url, event.metaKey || event.ctrlKey)
  })
  els.tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      state.view = tab.dataset.view
      api.storage.local.set({ [VIEW_KEY]: state.view })
      render()
    }),
  )
  els.grant.addEventListener('click', async () => {
    const granted = await api.permissions.request({ origins: ORIGINS })
    if (granted) runScan()
  })
  document.addEventListener('keydown', (event) => {
    if (event.target === els.query) return
    if (event.key === '/') {
      event.preventDefault()
      els.query.focus()
    } else if (event.key.toLowerCase() === 'r' && !event.metaKey && !event.ctrlKey) {
      runScan()
    }
  })
  setInterval(() => !state.scanning && state.result && render(), 15_000)
}

async function init() {
  bind()
  const stored = await api.storage.local.get([CACHE_KEY, VIEW_KEY])
  state.view = stored[VIEW_KEY] === 'all' ? 'all' : 'web'
  state.result = stored[CACHE_KEY] ?? null
  render()
  runScan()
}

init()
