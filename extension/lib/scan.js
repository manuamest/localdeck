import { classify } from './classify.js'
import { listListeningPorts } from './native.js'
import { DEFAULT_PORT_SPEC, isProbeable, mapLimit, parsePortSpec } from './ports.js'
import { probePort } from './probe.js'

function safeSpec(spec) {
  try {
    return parsePortSpec(spec)
  } catch {
    return []
  }
}

// Scan localhost. Uses the native helper's port list when available (and allowed),
// otherwise probes a curated list of development ports plus any extra ports.
export async function scan({
  listPorts = listListeningPorts,
  probe = probePort,
  defaultSpec = DEFAULT_PORT_SPEC,
  useNative = true,
  extraPorts = '',
  skipPorts = new Set(),
  tryHttps = true,
  timeoutMs = 1500,
  concurrency = 24,
} = {}) {
  const listeners = useNative ? await listPorts() : null
  const mode = listeners ? 'native' : 'probe'
  const blank = (port) => ({ port, process: null, pid: null, local: true, guessed: true })
  const entries = listeners
    ? [...listeners, ...safeSpec(extraPorts).map(blank)]
    : [...safeSpec(defaultSpec), ...safeSpec(extraPorts)].map(blank)

  const byPort = new Map()
  for (const entry of entries) {
    if (skipPorts.has(entry.port)) continue
    const known = byPort.get(entry.port)
    if (!known || (known.guessed && !entry.guessed) || (!known.process && entry.process)) byPort.set(entry.port, entry)
  }
  const unique = [...byPort.values()].sort((a, b) => a.port - b.port)

  const probed = await mapLimit(unique, concurrency, async (entry) =>
    entry.local && isProbeable(entry.port) ? probe(entry.port, { timeoutMs, tryHttps }) : null,
  )

  const services = []
  unique.forEach((entry, index) => {
    const result = probed[index]
    // Guessed ports (default list, extra ports) are only real if something answered.
    if (!result && entry.guessed) return
    const base = result ?? {
      port: entry.port,
      protocol: null,
      url: null,
      status: null,
      kind: 'tcp',
      contentType: null,
      title: null,
      favicon: null,
      ...classify('', entry.port, entry.process ?? ''),
    }
    if (!base.runtime && entry.process) Object.assign(base, classify(base.title ?? '', entry.port, entry.process))
    services.push({ ...base, process: entry.process, pid: entry.pid, local: entry.local })
  })

  return { mode, scannedAt: Date.now(), services }
}
