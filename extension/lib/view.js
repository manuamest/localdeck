// Pure functions that turn a scan result and settings into what the popup shows.

import { parsePortNames, portSet } from './settings.js'

export function serviceUrl(service, settings) {
  if (!service.url) return null
  const url = new URL(service.url)
  url.hostname = settings.openHost
  return url.href
}

export function copyText(service, settings) {
  const url = serviceUrl(service, settings)
  if (!url) return String(service.port)
  if (settings.copyFormat === 'port') return String(service.port)
  if (settings.copyFormat === 'hostPort') return `${settings.openHost}:${service.port}`
  return url
}

function titleOf(service, names, t) {
  return (
    names.get(service.port) ??
    service.title ??
    service.framework ??
    service.process ??
    (service.kind === 'tcp' ? t('tcpListener') : `localhost:${service.port}`)
  )
}

export function describe(service, settings, t, names = parsePortNames(settings.portNames)) {
  const title = titleOf(service, names, t)
  const meta = []
  const add = (value) => value && value !== title && !meta.includes(value) && meta.push(value)
  if (settings.showUrl) add(`${settings.openHost}:${service.port}`)
  if (names.has(service.port)) add(service.title)
  if (settings.showFramework) add(service.framework)
  if (settings.showProcess) add(service.process)
  if (settings.showPid && service.pid) add(`pid ${service.pid}`)
  if (service.kind === 'tcp') {
    add(t('notHttp'))
  } else {
    if (service.protocol === 'https') add('https')
    if (settings.showContentType && service.kind === 'http') add(service.contentType)
    if (settings.showStatus && service.status >= 400) add(`HTTP ${service.status}`)
    if (settings.showResponseTime && Number.isFinite(service.ms)) add(`${service.ms} ms`)
  }
  return { title, meta: meta.join(' · ') }
}

export function isVisible(service, { view, settings, query = '', names, hidden }) {
  if (hidden.has(service.port)) return false
  if (service.local === false && !(view === 'all' && settings.showRemote)) return false
  if (view === 'web') {
    if (service.kind === 'tcp') return false
    if (service.kind === 'http' && !settings.showApis) return false
  }
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [service.port, names.get(service.port), service.title, service.framework, service.process]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle))
}

const SORTERS = {
  port: () => 0,
  name: (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
  response: (a, b) => (a.service.ms ?? Infinity) - (b.service.ms ?? Infinity),
  process: (a, b) => (a.service.process ?? '￿').localeCompare(b.service.process ?? '￿'),
}

// Returns [{ key, label, items: [{ service, title, meta, pinned }] }]. One unlabeled group when not grouping.
export function buildList(result, { view, settings, query, t }) {
  const names = parsePortNames(settings.portNames)
  const hidden = portSet(settings.hiddenPorts)
  const pinned = portSet(settings.pinnedPorts)
  const items = (result?.services ?? [])
    .filter((service) => isVisible(service, { view, settings, query, names, hidden }))
    .map((service) => ({ service, ...describe(service, settings, t, names), pinned: pinned.has(service.port) }))
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) || SORTERS[settings.sortBy](a, b) || a.service.port - b.service.port,
    )

  if (settings.groupBy === 'none') return [{ key: 'all', label: null, items }]

  const groups = new Map()
  const groupOf = (item) => {
    if (item.pinned) return ['pinned', t('pinned')]
    if (settings.groupBy === 'process') {
      return item.service.process ? [`p:${item.service.process}`, item.service.process] : ['p:', t('noProcess')]
    }
    const runtime = item.service.runtime
    return runtime ? [`r:${runtime}`, t(`runtime.${runtime}`)] : ['r:', t('other')]
  }
  for (const item of items) {
    const [key, label] = groupOf(item)
    if (!groups.has(key)) groups.set(key, { key, label, items: [] })
    groups.get(key).items.push(item)
  }
  // Pinned first, the catch-all group last, the rest alphabetically.
  return [...groups.values()].sort((a, b) => {
    const rank = (g) => (g.key === 'pinned' ? 0 : g.key.endsWith(':') ? 2 : 1)
    return rank(a) - rank(b) || a.label.localeCompare(b.label)
  })
}

export function countLabel(result, view, t) {
  const services = result?.services ?? []
  const n = services.filter((s) => s.local !== false && (view === 'all' || s.kind !== 'tcp')).length
  return view === 'all' ? t(n === 1 ? 'count.port' : 'count.ports', { n }) : t(n === 1 ? 'count.service' : 'count.services', { n })
}
