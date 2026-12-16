import { classify } from './classify.js'
import { listListeningPorts } from './native.js'
import { DEFAULT_PORT_SPEC, isProbeable, mapLimit, parsePortSpec } from './ports.js'
import { probePort } from './probe.js'

const CONCURRENCY = 24

// Scan localhost. Uses the native helper's port list when available,
// otherwise probes a curated list of development ports.
export async function scan({
  listPorts = listListeningPorts,
  probe = probePort,
  defaultSpec = DEFAULT_PORT_SPEC,
} = {}) {
  const listeners = await listPorts()
  const mode = listeners ? 'native' : 'probe'
  const entries = listeners
    ? listeners
    : parsePortSpec(defaultSpec).map((port) => ({ port, process: null, pid: null, local: true }))

  const byPort = new Map()
  for (const entry of entries) {
    const known = byPort.get(entry.port)
    if (!known || (!known.process && entry.process)) byPort.set(entry.port, entry)
  }
  const unique = [...byPort.values()].sort((a, b) => a.port - b.port)

  const probed = await mapLimit(unique, CONCURRENCY, async (entry) =>
    entry.local && isProbeable(entry.port) ? probe(entry.port) : null,
  )

  const services = []
  unique.forEach((entry, index) => {
    const result = probed[index]
    if (!result && mode === 'probe') return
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
    services.push({ ...base, process: entry.process, pid: entry.pid })
  })

  return { mode, scannedAt: Date.now(), services }
}
