import { applyAppearance, localize } from './lib/apply.js'
import { scan } from './lib/scan.js'
import { loadSettings, saveSettings, portSet, scanOptions, SETTINGS_KEY } from './lib/settings.js'
import { buildList, copyText, countLabel, serviceUrl } from './lib/view.js'

const api = globalThis.chrome
const ORIGINS = ['http://localhost/*', 'https://localhost/*', 'http://127.0.0.1/*', 'https://127.0.0.1/*']
const CACHE_KEY = 'lastScan'

const $ = (selector) => document.querySelector(selector)
const els = {
  summary: $('#summary'),
  rescan: $('#rescan'),
  settings: $('#settings'),
  controls: $('#controls'),
  query: $('#query'),
  tabs: [...document.querySelectorAll('[data-view]')],
  permission: $('#permission'),
  permissionText: $('#permission-text'),
  grant: $('#grant'),
  list: $('#list'),
  empty: $('#empty'),
  mode: $('#mode'),
  helper: $('#helper'),
  row: $('#row'),
}

const state = { result: null, settings: null, t: (key) => key, view: 'web', query: '', scanning: false, timer: null }

function relativeTime(timestamp) {
  const { t } = state
  const seconds = Math.round((Date.now() - timestamp) / 1000)
  if (seconds < 5) return t('justNow')
  if (seconds < 60) return t('secondsAgo', { n: seconds })
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return t('minutesAgo', { n: minutes })
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function faviconCandidates(service) {
  if (!service.url) return []
  const fallback = new URL('/favicon.ico', service.url).href
  return [...new Set([service.favicon, fallback].filter(Boolean))]
}

async function updatePorts(key, port, add) {
  const ports = portSet(state.settings[key])
  if (add) ports.add(port)
  else ports.delete(port)
  state.settings = await saveSettings({ ...state.settings, [key]: [...ports].sort((a, b) => a - b).join(', ') })
  render()
}

function renderRow({ service, title, meta, pinned }) {
  const { t, settings } = state
  const node = els.row.content.firstElementChild.cloneNode(true)
  const url = serviceUrl(service, settings)
  node.dataset.kind = service.kind
  node.dataset.pinned = String(pinned)
  node.querySelector('.port').textContent = service.port
  node.querySelector('.title').textContent = title
  node.querySelector('.meta').textContent = meta
  node.querySelector('.icon b').textContent = (title.match(/[a-z0-9]/i) ?? ['•'])[0]

  if (settings.showFavicons) {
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
  }

  const link = node.querySelector('.row-link')
  if (url) {
    link.href = url
    link.title = url
    link.addEventListener('click', (event) => {
      event.preventDefault()
      openUrl(url, event.metaKey || event.ctrlKey || event.button === 1)
    })
    link.addEventListener('auxclick', (event) => {
      if (event.button !== 1) return
      event.preventDefault()
      openUrl(url, true)
    })
  }

  const pin = node.querySelector('.pin')
  pin.title = t(pinned ? 'unpin' : 'pin')
  pin.addEventListener('click', () => updatePorts('pinnedPorts', service.port, !pinned))

  const copy = node.querySelector('.copy')
  copy.title = t('copy')
  copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(copyText(service, settings))
    copy.dataset.done = 'true'
    copy.title = t('copied')
    setTimeout(() => {
      delete copy.dataset.done
      copy.title = t('copy')
    }, 1200)
  })

  const hide = node.querySelector('.hide')
  hide.title = t('hide')
  hide.addEventListener('click', () => updatePorts('hiddenPorts', service.port, true))

  for (const button of [pin, copy, hide]) button.setAttribute('aria-label', button.title)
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
  const { result, settings, t } = state
  const native = result?.mode === 'native'
  els.mode.dataset.mode = native ? 'native' : 'probe'
  els.mode.querySelector('span').textContent = t(native ? 'modeNative' : 'modeProbe')
  els.helper.hidden = native || !settings.useNative
  const all = els.tabs.find((tab) => tab.dataset.view === 'all')
  all.disabled = !native
  all.title = native ? '' : t('helperOnly')
  const view = native ? state.view : 'web'
  els.tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.view === view)))
  els.controls.classList.toggle('no-search', !settings.showSearch)

  if (!result) {
    els.summary.textContent = t('scanning')
    els.empty.hidden = true
    return
  }

  els.summary.textContent = `${countLabel(result, view, t)} · ${state.scanning ? t('scanning') : relativeTime(result.scannedAt)}`

  const groups = buildList(result, { view, settings, query: state.query, t })
  const nodes = []
  for (const group of groups) {
    if (!group.items.length) continue
    if (group.label) {
      const label = document.createElement('li')
      label.className = 'group-label'
      label.textContent = group.label
      nodes.push(label)
    }
    nodes.push(...group.items.map(renderRow))
  }
  els.list.replaceChildren(...nodes)
  const empty = !groups.some((group) => group.items.length)
  els.empty.hidden = !empty
  els.empty.textContent = t(state.query ? 'noMatch' : 'nothing')
}

async function openUrl(url, background) {
  const { openIn, closeOnOpen } = state.settings
  if (background || openIn === 'backgroundTab') {
    await api.tabs.create({ url, active: false })
    return
  }
  if (openIn === 'currentTab') {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true })
    if (tab?.id !== undefined) await api.tabs.update(tab.id, { url })
    else await api.tabs.create({ url })
  } else if (openIn === 'newWindow') {
    await api.windows.create({ url })
  } else {
    await api.tabs.create({ url })
  }
  if (closeOnOpen) window.close()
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
    els.permissionText.textContent = state.t('needAccess', { host: 'localhost' })
    els.summary.textContent = state.t('waiting')
    return
  }
  els.permission.hidden = true
  state.scanning = true
  els.rescan.setAttribute('aria-busy', 'true')
  if (!state.result) renderSkeleton()
  else render()
  try {
    state.result = await scan(scanOptions(state.settings))
    await api.storage.local.set({ [CACHE_KEY]: state.result })
    api.runtime.sendMessage({ type: 'scanned', result: state.result }).catch(() => {})
  } finally {
    state.scanning = false
    els.rescan.removeAttribute('aria-busy')
    render()
  }
}

function scheduleRefresh() {
  clearInterval(state.timer)
  const seconds = state.settings.autoRefresh
  state.timer = setInterval(() => (seconds ? runScan() : !state.scanning && state.result && render()), (seconds || 15) * 1000)
}

function applySettings(settings) {
  state.settings = settings
  applyAppearance(settings)
  state.t = localize(settings)
  scheduleRefresh()
}

function bind() {
  els.rescan.addEventListener('click', runScan)
  els.settings.addEventListener('click', () => api.runtime.openOptionsPage())
  els.query.addEventListener('input', () => {
    state.query = els.query.value
    render()
  })
  els.query.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && els.query.value) {
      event.preventDefault()
      els.query.value = state.query = ''
      render()
    }
    if (event.key !== 'Enter') return
    const link = els.list.querySelector('.row-link[href]')
    if (link) openUrl(link.href, event.metaKey || event.ctrlKey)
  })
  els.tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      state.view = tab.dataset.view
      render()
    }),
  )
  els.grant.addEventListener('click', async () => {
    if (await api.permissions.request({ origins: ORIGINS })) runScan()
  })
  document.addEventListener('keydown', (event) => {
    if (event.target === els.query) return
    if (event.key === '/') {
      event.preventDefault()
      els.query.focus()
    } else if (event.key.toLowerCase() === 'r' && !event.metaKey && !event.ctrlKey) {
      runScan()
    } else if (event.key === ',') {
      api.runtime.openOptionsPage()
    }
  })
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !changes[SETTINGS_KEY]) return
    const before = state.settings
    loadSettings().then((settings) => {
      applySettings(settings)
      const rescan = ['useNative', 'extraPorts', 'hiddenPorts', 'tryHttps', 'timeoutMs', 'concurrency']
      if (rescan.some((key) => before[key] !== settings[key]) && before.hiddenPorts === settings.hiddenPorts) runScan()
      else render()
    })
  })
}

async function init() {
  applySettings(await loadSettings())
  state.view = state.settings.defaultView
  bind()
  const stored = await api.storage.local.get(CACHE_KEY)
  state.result = stored[CACHE_KEY] ?? null
  render()
  runScan()
}

init()
