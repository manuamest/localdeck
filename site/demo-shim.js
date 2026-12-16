// Runs the real Localdeck popup on a web page with sample data, for the landing page demo.
// It stands in for the browser extension APIs and for the local servers.
;(() => {
  const icon = (bg, letter, fg = '#fff') =>
    'data:image/svg+xml,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${bg}"/><text x="16" y="22" font-family="-apple-system,Segoe UI,sans-serif" font-size="17" font-weight="700" text-anchor="middle" fill="${fg}">${letter}</text></svg>`,
    )
  const page = (title, favicon) => ({ type: 'text/html', body: `<title>${title}</title><link rel="icon" href="${favicon}">` })
  const SERVERS = {
    3000: page('Acme Dashboard', icon('#111', 'A')),
    5173: page('Portfolio · Vite + React', icon('#7c5cff', 'P')),
    6006: page('Storybook', icon('#ff4785', 'S')),
    8000: page('Swagger UI - FastAPI', icon('#05998b', 'F')),
    8501: page('Streamlit', icon('#ff4b4b', 'S')),
    8888: page('JupyterLab', icon('#f37726', 'J')),
    11434: { type: 'text/plain', body: 'Ollama is running' },
    4000: { type: 'application/json', body: '{"status":"ok"}', status: 200 },
  }
  const PROCESSES = {
    3000: ['node', 4211], 5173: ['node', 4380], 6006: ['node', 4402], 8000: ['python3', 5120], 8501: ['python3', 5188],
    8888: ['python3', 5230], 11434: ['ollama', 912], 4000: ['bun', 6011], 5432: ['postgres', 702], 6379: ['redis-server', 731],
    27017: ['mongod', 745],
  }

  // Never load images from the visitor's own localhost: the popup's /favicon.ico fallback gets a sample icon.
  const FALLBACK_ICONS = { 11434: icon('#000', 'O'), 4000: icon('#fbf0df', 'B', '#000') }
  const srcDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    ...srcDescriptor,
    set(value) {
      try {
        const url = new URL(value, location.href)
        if (['localhost', '127.0.0.1'].includes(url.hostname)) value = FALLBACK_ICONS[Number(url.port)] ?? 'data:,'
      } catch {}
      srcDescriptor.set.call(this, value)
    },
  })

  // ?ports=5173,8000 limits the sample machine to those ports (used by the README animation).
  const only = new URLSearchParams(location.search).get('ports')
  if (only) {
    const keep = new Set(only.split(',').map(Number))
    for (const table of [SERVERS, PROCESSES]) for (const port of Object.keys(table)) if (!keep.has(Number(port))) delete table[port]
  }

  const realFetch = globalThis.fetch.bind(globalThis)
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url)
    if (!['localhost', '127.0.0.1'].includes(url.hostname)) return realFetch(input, init)
    const server = SERVERS[Number(url.port)]
    if (!server || url.protocol !== 'http:') throw new TypeError('Failed to fetch')
    await new Promise((resolve) => setTimeout(resolve, 60 + Math.random() * 260))
    const response = new Response(server.body, { status: server.status ?? 200, headers: { 'content-type': server.type } })
    Object.defineProperty(response, 'url', { value: url.href })
    return response
  }

  const listeners = { sync: [], local: [] }
  const onChanged = { addListener: (fn) => listeners.sync.push(fn) }
  const area = (name) => {
    const data = {}
    return {
      async get(keys) {
        const list = keys == null ? Object.keys(data) : [].concat(keys)
        return Object.fromEntries(list.filter((key) => key in data).map((key) => [key, structuredClone(data[key])]))
      },
      async set(values) {
        const changes = {}
        for (const [key, value] of Object.entries(values)) {
          changes[key] = { oldValue: data[key], newValue: structuredClone(value) }
          data[key] = structuredClone(value)
        }
        listeners.sync.forEach((fn) => fn(changes, name))
      },
      async remove(key) {
        delete data[key]
      },
    }
  }

  const tell = (message) => window.parent?.postMessage({ source: 'localdeck-demo', ...message }, '*')
  globalThis.chrome = {
    storage: { sync: area('sync'), local: area('local'), onChanged },
    permissions: { contains: async () => true, request: async () => true },
    runtime: {
      sendMessage: async () => {},
      openOptionsPage: () => tell({ type: 'settings' }),
      getManifest: () => ({ version: 'demo' }),
      sendNativeMessage: async () => ({
        version: 'demo',
        ports: Object.entries(PROCESSES).map(([port, [process, pid]]) => ({ port: Number(port), process, pid, local: true })),
      }),
    },
    tabs: {
      create: async ({ url }) => tell({ type: 'open', url }),
      query: async () => [],
      update: async () => {},
    },
    windows: { create: async ({ url }) => tell({ type: 'open', url }) },
  }
  globalThis.close = () => {}

  // The landing page changes the demo's settings through messages.
  window.addEventListener('message', async (event) => {
    if (event.data?.source !== 'localdeck-site') return
    const stored = await chrome.storage.sync.get('settings')
    await chrome.storage.sync.set({ settings: { ...(stored.settings ?? {}), ...event.data.settings } })
  })
})()
