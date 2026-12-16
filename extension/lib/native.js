// Optional native helper: lists every listening TCP port with its process.
// See native-host/ in the repository. Without it Localdeck falls back to probing common ports.

export const NATIVE_HOST = 'dev.localdeck.host'

export async function listListeningPorts(runtime = globalThis.chrome?.runtime, timeoutMs = 2000) {
  if (!runtime?.sendNativeMessage) return null
  try {
    const reply = await Promise.race([
      runtime.sendNativeMessage(NATIVE_HOST, { type: 'list' }),
      new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ])
    if (!reply || !Array.isArray(reply.ports)) return null
    return reply.ports
      .filter((entry) => Number.isInteger(entry?.port) && entry.port > 0 && entry.port < 65536)
      .map((entry) => ({
        port: entry.port,
        process: typeof entry.process === 'string' ? entry.process : null,
        pid: Number.isInteger(entry.pid) ? entry.pid : null,
        local: entry.local !== false,
      }))
  } catch {
    // Helper not installed, or the browser refused to start it.
    return null
  }
}
