// Port lists and helpers shared by the popup and the tests.

// Ports that common local dev servers, databases' web UIs and AI tools use.
// Probed when the native helper is not installed.
export const DEFAULT_PORT_SPEC = [
  '80', '1313', '1337', '2368', '3000-3010', '3333', '4000', '4173', '4200', '4321',
  '4567', '5000-5010', '5050', '5173-5176', '5500', '5555', '6006', '6274', '7000',
  '7860', '8000-8010', '8025', '8050', '8069', '8080-8090', '8100', '8188', '8443',
  '8501-8505', '8787', '8888-8890', '9000', '9090', '9443', '11434', '15672', '19006',
].join(',')

// Ports browsers refuse to fetch (the "unsafe ports" list of the Fetch spec).
// They are still listed when the native helper reports them, but never probed.
export const BLOCKED_PORTS = new Set([
  1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77, 79, 87, 95,
  101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123, 135, 137, 139, 143, 161,
  179, 389, 427, 465, 512, 513, 514, 515, 526, 530, 531, 532, 540, 548, 554, 556, 563,
  587, 601, 636, 989, 990, 993, 995, 1719, 1720, 1723, 2049, 3659, 4045, 4190, 5060,
  5061, 6000, 6566, 6665, 6666, 6667, 6668, 6669, 6679, 6697, 10080,
])

export function parsePortSpec(spec) {
  const ports = []
  const seen = new Set()
  for (const raw of String(spec).split(',')) {
    const part = raw.trim()
    if (!part) continue
    const [startRaw, endRaw = startRaw] = part.split('-', 2)
    const start = toPort(startRaw)
    const end = toPort(endRaw)
    if (start > end) throw new RangeError(`Invalid port range: ${part}`)
    for (let port = start; port <= end; port += 1) {
      if (!seen.has(port)) {
        seen.add(port)
        ports.push(port)
      }
    }
  }
  return ports
}

function toPort(value) {
  const text = String(value).trim()
  const port = Number(text)
  if (!/^\d+$/.test(text) || port < 1 || port > 65535) {
    throw new RangeError(`Port out of range: ${value}`)
  }
  return port
}

export function isProbeable(port) {
  return !BLOCKED_PORTS.has(port)
}

// Run `task` over `items` with at most `limit` in flight. Keeps result order.
export async function mapLimit(items, limit, task) {
  const results = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await task(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}
