// Keeps the toolbar badge up to date and announces new services. Runs only when the
// badge or alerts are on and a background interval is set.
import { resolveLanguage, translator } from './lib/i18n.js'
import { scan } from './lib/scan.js'
import { loadSettings, portSet, scanOptions, SETTINGS_KEY } from './lib/settings.js'

const api = globalThis.chrome
const ALARM = 'localdeck-scan'
const CACHE_KEY = 'lastScan'

function webServices(result, settings) {
  const hidden = portSet(settings.hiddenPorts)
  return (result?.services ?? []).filter(
    (s) => s.kind !== 'tcp' && s.local !== false && !hidden.has(s.port) && (settings.showApis || s.kind === 'web'),
  )
}

async function updateBadge(result, settings) {
  const count = settings.badge && result ? webServices(result, settings).length : 0
  await api.action.setBadgeBackgroundColor({ color: '#0a0a0a' })
  api.action.setBadgeTextColor?.({ color: '#ffffff' })
  await api.action.setBadgeText({ text: count ? String(count) : '' })
}

async function notifyNew(previous, result, settings) {
  if (!settings.notify || !previous || !api.notifications) return
  const before = new Set(webServices(previous, settings).map((s) => s.port))
  const fresh = webServices(result, settings).filter((s) => !before.has(s.port))
  const t = translator(resolveLanguage(settings.language))
  for (const service of fresh.slice(0, 3)) {
    api.notifications.create(`localdeck-${service.port}`, {
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title: `localhost:${service.port}`,
      message: service.title ?? service.framework ?? t('tcpListener'),
      silent: true,
    })
  }
}

async function backgroundScan() {
  const settings = await loadSettings()
  const stored = await api.storage.local.get(CACHE_KEY)
  const result = await scan(scanOptions(settings))
  await api.storage.local.set({ [CACHE_KEY]: result })
  await updateBadge(result, settings)
  await notifyNew(stored[CACHE_KEY], result, settings)
}

async function schedule() {
  const settings = await loadSettings()
  await api.alarms.clear(ALARM)
  const stored = await api.storage.local.get(CACHE_KEY)
  await updateBadge(stored[CACHE_KEY], settings)
  if (settings.backgroundInterval && (settings.badge || settings.notify)) {
    api.alarms.create(ALARM, { periodInMinutes: settings.backgroundInterval, delayInMinutes: 0.1 })
  }
}

api.runtime.onInstalled.addListener(schedule)
api.runtime.onStartup.addListener(schedule)
api.alarms.onAlarm.addListener((alarm) => alarm.name === ALARM && backgroundScan().catch(() => {}))
api.storage.onChanged.addListener((changes, area) => area === 'sync' && changes[SETTINGS_KEY] && schedule())
api.runtime.onMessage.addListener((message) => {
  if (message?.type === 'scanned') loadSettings().then((settings) => updateBadge(message.result, settings))
})
api.notifications?.onClicked.addListener((id) => {
  const port = Number(id.replace('localdeck-', ''))
  if (port) api.tabs.create({ url: `http://localhost:${port}/` })
})
