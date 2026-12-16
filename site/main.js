const STRINGS = {
  en: {},
  es: {
    'nav.features': 'Funciones',
    'nav.install': 'Instalar',
    'hero.eyebrow': 'Extensión de navegador · Gratis y de código abierto',
    'hero.title': 'Todos los puertos de tu equipo. A un clic.',
    'hero.lead': 'Localdeck te enseña qué está corriendo en localhost: servidores de desarrollo, APIs, notebooks, bases de datos y el proceso que hay detrás de cada uno. Haz clic para abrir. Nada que configurar.',
    'hero.install': 'Instalar',
    'hero.source': 'Código en GitHub',
    'hero.fine': 'Chrome, Edge, Brave, Arc y Firefox. macOS, Linux y Windows.',
    'demo.try': 'Pruébalo. Es el popup real, con datos de ejemplo.',
    'demo.light': 'Claro', 'demo.dark': 'Oscuro', 'demo.list': 'Lista', 'demo.grid': 'Cuadrícula', 'demo.flat': 'Sin agrupar', 'demo.grouped': 'Agrupado',
    'demo.open': 'Abriría {url}',
    'demo.settings': 'Abriría los ajustes',
    'f.title': 'Sabe qué está corriendo. Al instante.',
    'f.sub': 'Se acabó adivinar qué terminal arrancó qué, o escribir localhost:5173 de memoria.',
    'f1.title': 'Cada puerto, con nombre e icono',
    'f1.text': 'Cada servicio muestra el título y el favicon de su página, y Localdeck reconoce Vite, Next.js, FastAPI, Jupyter, Streamlit, Ollama, Storybook y más.',
    'f2.title': 'También bases de datos',
    'f2.text': 'Con el pequeño helper de puertos aparecen Postgres, Redis y cualquier otra cosa que escuche, con su proceso y PID.',
    'f3.title': 'Fija, oculta, renombra',
    'f3.text': 'Tu app principal siempre arriba, fuera el ruido, y el puerto 3000 se llama “Frontend”.',
    'f4.title': 'A tu manera',
    'f4.text': 'Claro u oscuro, lista o cuadrícula, compacto o amplio, más o menos cristal. Más de cuarenta ajustes, con vista previa en vivo.',
    'f5.title': 'Siempre a la vista',
    'f5.text': 'Un contador en el icono de la barra, y un aviso cuando un servidor nuevo empieza a responder.',
    'f6.title': 'Pensado para el teclado',
    'k.open': 'Abrir Localdeck', 'k.filter': 'Filtrar por puerto o nombre', 'k.enter': 'Abrir el primer resultado',
    'k.bg': 'Abrir en segundo plano', 'k.r': 'Volver a buscar', 'k.settings': 'Ajustes',
    'p.title': 'Privado por diseño.',
    'p.text': 'Sin cuenta. Sin analíticas. Sin servidores. Localdeck solo habla con localhost, no envía cookies, y el helper solo lee la tabla de puertos: nunca abre, cierra ni se conecta a nada.',
    's.browsers': 'Navegadores', 's.systems': 'Sistemas', 's.without': 'Sin helper', 's.withoutv': '86 puertos de desarrollo comunes, HTTP',
    's.with': 'Con helper', 's.withv': 'Todos los puertos TCP en escucha, con su proceso', 's.deps': 'Dependencias', 's.depsv': 'Ninguna',
    's.languages': 'Idiomas', 's.price': 'Precio', 's.pricev': 'Gratis, licencia MIT',
    'i.title': 'Se instala en una línea.',
    'i.sub': 'En macOS y Linux, pega esto en una terminal. Sin sudo y sin instalar nada más.',
    'i.copy': 'Copiar',
    'i.copied': 'Copiado',
    'i.s1': 'Ejecuta el comando. Prepara Localdeck y el helper de puertos para cada navegador que encuentre.',
    'i.s2': 'En chrome://extensions, activa el modo de desarrollador.',
    'i.s3': 'Arrastra la carpeta de Localdeck a la página. En Mac ya la tienes abierta en el Finder.',
    'i.other': 'Windows: clona el repositorio, carga la carpeta extension y ejecuta native-host\\install.ps1. Firefox: carga extension/manifest.json desde about:debugging.',
    'foot.by': 'Hecho por', 'foot.license': 'Licencia MIT',
  },
}
const EN_EXTRA = { 'demo.open': 'Would open {url}', 'demo.settings': 'Would open settings', 'i.copied': 'Copied' }

const params = new URLSearchParams(location.search)
let lang = params.get('lang') ?? (navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en')
const english = {}
document.querySelectorAll('[data-t]').forEach((node) => (english[node.dataset.t] ??= node.textContent))

const t = (key, vars = {}) => {
  const text = (lang === 'es' ? STRINGS.es[key] : undefined) ?? english[key] ?? EN_EXTRA[key] ?? key
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '')
}

const demo = document.querySelector('#demo')
const demoSettings = { theme: 'light', layout: 'list', groupBy: 'none' }
const narrow = matchMedia('(max-width: 460px)').matches
const sendDemo = (settings) => demo.contentWindow?.postMessage({ source: 'localdeck-site', settings }, '*')

function setLanguage(next) {
  lang = next === 'es' ? 'es' : 'en'
  document.documentElement.lang = lang
  document.querySelectorAll('[data-t]').forEach((node) => (node.textContent = t(node.dataset.t)))
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)))
  document.title = lang === 'es' ? 'Localdeck · Todos los puertos de tu equipo, a un clic' : 'Localdeck · Every port on your machine, one click away'
  const url = new URL(location.href)
  url.searchParams.set('lang', lang)
  history.replaceState(null, '', url)
  sendDemo({ language: lang })
}

function syncToggles() {
  document.querySelectorAll('[data-setting]').forEach((group) => {
    group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.value === demoSettings[group.dataset.setting])))
  })
}

function toast(message) {
  const node = document.querySelector('#toast')
  node.textContent = message
  node.hidden = false
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => (node.hidden = true), 1800)
}

document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLanguage(b.dataset.lang)))
document.querySelectorAll('[data-setting]').forEach((group) =>
  group.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    demoSettings[group.dataset.setting] = button.dataset.value
    syncToggles()
    sendDemo({ [group.dataset.setting]: button.dataset.value })
  }),
)

if (matchMedia('(prefers-color-scheme: dark)').matches) demoSettings.theme = 'dark'
demo.addEventListener('load', () => sendDemo({ ...demoSettings, language: lang, closeOnOpen: false, width: narrow ? 'narrow' : 'regular' }))
window.addEventListener('message', (event) => {
  if (event.data?.source !== 'localdeck-demo') return
  const note = document.querySelector('#demo-note')
  note.textContent = event.data.type === 'open' ? t('demo.open', { url: event.data.url }) : t('demo.settings')
})

document.querySelector('#copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(document.querySelector('#command').textContent)
  toast(t('i.copied'))
})

syncToggles()
setLanguage(lang)
