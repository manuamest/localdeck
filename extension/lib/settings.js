// User settings: defaults, validation and storage. Stored in storage.sync so they follow the browser profile.

import { parsePortSpec } from './ports.js'

export const SETTINGS_KEY = 'settings'

// Allowed values for every enum setting. The first value is never assumed to be the default.
export const CHOICES = {
  theme: ['system', 'light', 'dark'],
  glass: ['off', 'subtle', 'normal', 'strong'],
  contrast: ['standard', 'high'],
  density: ['compact', 'comfortable', 'spacious'],
  width: ['narrow', 'regular', 'wide'],
  fontSize: ['small', 'medium', 'large'],
  motion: ['system', 'reduced', 'full'],
  language: ['auto', 'en', 'es'],
  portStyle: ['filled', 'outline', 'plain'],
  layout: ['list', 'grid'],
  defaultView: ['web', 'all'],
  sortBy: ['port', 'name', 'response', 'process'],
  groupBy: ['none', 'type', 'process'],
  openIn: ['newTab', 'backgroundTab', 'currentTab', 'newWindow'],
  openHost: ['localhost', '127.0.0.1'],
  copyFormat: ['url', 'hostPort', 'port'],
  autoRefresh: [0, 5, 10, 30, 60],
  backgroundInterval: [0, 1, 5, 15, 30],
}

export const DEFAULTS = Object.freeze({
  // Appearance
  theme: 'system',
  glass: 'normal',
  contrast: 'standard',
  density: 'comfortable',
  width: 'regular',
  fontSize: 'medium',
  motion: 'system',
  language: 'auto',
  portStyle: 'filled',
  // List
  layout: 'list',
  defaultView: 'web',
  sortBy: 'port',
  groupBy: 'none',
  showSearch: true,
  showFavicons: true,
  showFramework: true,
  showProcess: true,
  showPid: false,
  showResponseTime: true,
  showStatus: true,
  showContentType: true,
  showUrl: false,
  showApis: true,
  showRemote: false,
  // Ports
  pinnedPorts: '',
  hiddenPorts: '',
  portNames: '',
  // Behavior
  openIn: 'newTab',
  closeOnOpen: true,
  openHost: 'localhost',
  copyFormat: 'url',
  autoRefresh: 0,
  badge: true,
  backgroundInterval: 5,
  notify: false,
  // Scanning
  useNative: true,
  extraPorts: '',
  tryHttps: true,
  timeoutMs: 1500,
  concurrency: 24,
})

const RANGES = { timeoutMs: [200, 10000], concurrency: [1, 64] }

function validSpec(value) {
  try {
    parsePortSpec(value)
    return true
  } catch {
    return false
  }
}

// Turn anything (stored, imported, partial) into a complete, valid settings object.
export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? raw : {}
  const settings = { ...DEFAULTS }
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = input[key]
    if (value === undefined) continue
    if (CHOICES[key]) {
      if (CHOICES[key].includes(value)) settings[key] = value
    } else if (typeof fallback === 'boolean') {
      if (typeof value === 'boolean') settings[key] = value
    } else if (typeof fallback === 'number') {
      const [min, max] = RANGES[key]
      if (Number.isFinite(value)) settings[key] = Math.min(max, Math.max(min, Math.round(value)))
    } else if (typeof value === 'string') {
      const text = value.slice(0, 4000)
      if (key === 'portNames' || validSpec(text)) settings[key] = text
    }
  }
  return settings
}

export function portSet(spec) {
  try {
    return new Set(parsePortSpec(spec))
  } catch {
    return new Set()
  }
}

// "3000 = Frontend" per line (also "3000: Frontend") -> Map(3000 => 'Frontend').
export function parsePortNames(text) {
  const names = new Map()
  for (const line of String(text).split(/\r?\n/)) {
    const match = /^\s*(\d{1,5})\s*[=:]\s*(.+?)\s*$/.exec(line)
    if (!match) continue
    const port = Number(match[1])
    if (port >= 1 && port <= 65535) names.set(port, match[2].slice(0, 80))
  }
  return names
}

export function scanOptions(settings) {
  return {
    useNative: settings.useNative,
    extraPorts: settings.extraPorts,
    skipPorts: portSet(settings.hiddenPorts),
    tryHttps: settings.tryHttps,
    timeoutMs: settings.timeoutMs,
    concurrency: settings.concurrency,
  }
}

export async function loadSettings(storage = globalThis.chrome?.storage) {
  try {
    const stored = await storage.sync.get(SETTINGS_KEY)
    return normalizeSettings(stored[SETTINGS_KEY])
  } catch {
    return { ...DEFAULTS }
  }
}

export async function saveSettings(settings, storage = globalThis.chrome?.storage) {
  const clean = normalizeSettings(settings)
  await storage.sync.set({ [SETTINGS_KEY]: clean })
  return clean
}
