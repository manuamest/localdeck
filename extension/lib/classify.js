// Best-effort hint of what is behind a port, from its page title and port number.

const BY_NAME = [
  ['portainer', 'docker', 'Portainer'],
  ['pgadmin', 'docker', 'pgAdmin'],
  ['adminer', 'docker', 'Adminer'],
  ['dozzle', 'docker', 'Dozzle'],
  ['filebrowser', 'docker', 'File Browser'],
  ['file browser', 'docker', 'File Browser'],
  ['storybook', 'javascript', 'Storybook'],
  ['vite', 'javascript', 'Vite'],
  ['next.js', 'javascript', 'Next.js'],
  ['nextjs', 'javascript', 'Next.js'],
  ['astro', 'javascript', 'Astro'],
  ['react', 'javascript', 'React'],
  ['swagger', 'api', 'Swagger'],
  ['fastapi', 'python', 'FastAPI'],
  ['uvicorn', 'python', 'Uvicorn'],
  ['django', 'python', 'Django'],
  ['flask', 'python', 'Flask'],
  ['jupyter', 'python', 'Jupyter'],
  ['streamlit', 'ml', 'Streamlit'],
  ['gradio', 'ml', 'Gradio'],
  ['ollama', 'ml', 'Ollama'],
  ['langflow', 'ml', 'Langflow'],
  ['comfyui', 'ml', 'ComfyUI'],
  ['grafana', 'ops', 'Grafana'],
  ['prometheus', 'ops', 'Prometheus'],
  ['rabbitmq', 'ops', 'RabbitMQ'],
  ['mailhog', 'ops', 'MailHog'],
  ['mailpit', 'ops', 'Mailpit'],
]

const BY_PORT = new Map([
  [5173, ['javascript', 'Vite']],
  [4173, ['javascript', 'Vite preview']],
  [6006, ['javascript', 'Storybook']],
  [4321, ['javascript', 'Astro']],
  [4200, ['javascript', 'Angular']],
  [19006, ['javascript', 'Expo']],
  [8501, ['ml', 'Streamlit']],
  [7860, ['ml', 'Gradio']],
  [11434, ['ml', 'Ollama']],
  [8188, ['ml', 'ComfyUI']],
  [8888, ['python', 'Jupyter']],
  [5555, ['javascript', 'Prisma Studio']],
  [15672, ['ops', 'RabbitMQ']],
  [8025, ['ops', 'MailHog']],
])

// Process names reported by the native helper.
const BY_PROCESS = [
  [/^node|^bun|^deno/, 'javascript'],
  [/^python|^uvicorn|^gunicorn|^flask|^jupyter/, 'python'],
  [/docker|com\.docker|vpnkit|rootlesskit/, 'docker'],
  [/^ollama/, 'ml'],
  [/^postgres|^mysqld|^mariadb|^redis|^mongod/, 'database'],
]

export function classify(title, port, processName = '') {
  const haystack = title.toLowerCase()
  for (const [needle, runtime, framework] of BY_NAME) {
    if (haystack.includes(needle)) return { runtime, framework }
  }
  const byPort = BY_PORT.get(port)
  if (byPort) return { runtime: byPort[0], framework: byPort[1] }
  const proc = processName.toLowerCase()
  for (const [pattern, runtime] of BY_PROCESS) {
    if (pattern.test(proc)) return { runtime, framework: null }
  }
  return { runtime: null, framework: null }
}
