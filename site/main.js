const STRINGS = {
  en: {},
  es: {
    'hero.eyebrow': 'Extensión de navegador · Gratis y de código abierto',
    'hero.title': 'Todos los puertos de tu equipo. A un clic.',
    'hero.lead': 'Mira qué está corriendo en localhost, con su nombre, icono y proceso. Haz clic para abrirlo.',
    'pt.1': 'Servidores de desarrollo, APIs y bases de datos',
    'pt.2': 'Fija, oculta y renombra puertos',
    'pt.3': 'Más de 40 ajustes, claro y oscuro',
    'pt.4': 'Privado: solo habla con localhost',
    'i.copy': 'Copiar',
    'i.copied': 'Copiado',
    'i.then': 'Luego arrastra la carpeta de Localdeck a chrome://extensions con el modo de desarrollador activado. macOS y Linux; Windows y Firefox en GitHub.',
    'demo.try': 'Demo real con datos de ejemplo. Pruébala.',
    'demo.light': 'Claro', 'demo.dark': 'Oscuro', 'demo.list': 'Lista', 'demo.grid': 'Rejilla', 'demo.flat': 'Todo', 'demo.grouped': 'Grupos',
    'demo.open': 'Abriría {url}',
    'demo.settings': 'Abriría los ajustes',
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

// Every translated node holds both languages stacked in one grid cell, and only
// the active one is visible. Its box is sized by the longer text, so switching
// language never moves anything on the page.
function stackTranslations() {
  document.querySelectorAll('[data-t]').forEach((node) => {
    if (node.dataset.live !== undefined) return
    const key = node.dataset.t
    const stack = document.createElement('span')
    stack.className = 'tx'
    for (const code of ['en', 'es']) {
      const span = document.createElement('span')
      span.lang = code
      span.textContent = code === 'es' ? (STRINGS.es[key] ?? english[key]) : english[key]
      stack.append(span)
    }
    node.replaceChildren(stack)
  })
}

function setLanguage(next) {
  lang = next === 'es' ? 'es' : 'en'
  document.documentElement.lang = lang
  document.querySelectorAll('.tx > span').forEach((span) => {
    const active = span.lang === lang
    span.toggleAttribute('aria-hidden', !active)
  })
  document.querySelectorAll('[data-t][data-live]').forEach((node) => (node.textContent = t(node.dataset.t)))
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
  delete note.dataset.t
  delete note.dataset.live
  note.textContent = event.data.type === 'open' ? t('demo.open', { url: event.data.url }) : t('demo.settings')
})

document.querySelector('#copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(document.querySelector('#command').textContent)
  toast(t('i.copied'))
})

stackTranslations()
syncToggles()
setLanguage(lang)
