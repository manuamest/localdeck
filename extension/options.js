import { applyAppearance, localize } from './lib/apply.js'
import { NATIVE_HOST } from './lib/native.js'
import { CHOICES, DEFAULTS, loadSettings, normalizeSettings, saveSettings, SETTINGS_KEY } from './lib/settings.js'
import { parsePortSpec } from './lib/ports.js'

const api = globalThis.chrome
const INSTALL_COMMAND = 'curl -fsSL https://raw.githubusercontent.com/manuamest/localdeck/main/install.sh | sh'
const PREVIEW_WIDTH = { narrow: 330, regular: 380, wide: 470 }

// type: seg (segmented), select, switch, spec (port list), text (textarea), number
const SECTIONS = [
  ['appearance', [
    ['theme', 'seg'], ['glass', 'seg'], ['contrast', 'seg'], ['density', 'seg'], ['width', 'seg'],
    ['fontSize', 'seg'], ['portStyle', 'seg'], ['motion', 'seg'], ['language', 'seg'],
  ]],
  ['list', [
    ['layout', 'seg'], ['defaultView', 'seg'], ['sortBy', 'seg'], ['groupBy', 'seg'],
    ['showSearch', 'switch'], ['showFavicons', 'switch'], ['showApis', 'switch'], ['showRemote', 'switch'],
  ]],
  ['details', [
    ['showFramework', 'switch'], ['showProcess', 'switch'], ['showPid', 'switch'], ['showResponseTime', 'switch'],
    ['showStatus', 'switch'], ['showContentType', 'switch'], ['showUrl', 'switch'],
  ]],
  ['ports', [['pinnedPorts', 'spec'], ['hiddenPorts', 'spec'], ['portNames', 'text'], ['extraPorts', 'spec']]],
  ['behavior', [
    ['openIn', 'select'], ['closeOnOpen', 'switch'], ['openHost', 'seg'], ['copyFormat', 'seg'],
    ['autoRefresh', 'select'], ['shortcut', 'custom'],
  ]],
  ['background', [['badge', 'switch'], ['backgroundInterval', 'select'], ['notify', 'switch']]],
  ['scanning', [['useNative', 'switch'], ['tryHttps', 'switch'], ['timeoutMs', 'number'], ['concurrency', 'number']]],
  ['helper', [['helperStatus', 'custom']]],
  ['data', [['dataActions', 'custom']]],
  ['about', [['aboutText', 'custom']]],
]
const NUMBER_STEP = { timeoutMs: [200, 10000, 100], concurrency: [1, 64, 1] }

let settings = { ...DEFAULTS }
let t = (key) => key
const $ = (selector) => document.querySelector(selector)
const h = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children.filter((child) => child !== null && child !== undefined))
  return node
}

function toast(message) {
  const node = $('#toast')
  node.textContent = message
  node.hidden = false
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => (node.hidden = true), 1600)
}

async function update(key, value) {
  settings = await saveSettings({ ...settings, [key]: value })
  toast(t('options.saved'))
}

function svgIcon(path) {
  const wrapper = document.createElement('span')
  wrapper.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
  return wrapper.firstChild
}

function controlFor(key, type) {
  const value = settings[key]
  if (type === 'seg') {
    const group = h('div', { className: 'segmented glass', role: 'radiogroup' })
    group.setAttribute('aria-label', t(key))
    for (const option of CHOICES[key]) {
      const button = h('button', { type: 'button', textContent: t(`${key}.${option}`) })
      button.setAttribute('role', 'radio')
      button.setAttribute('aria-checked', String(option === value))
      button.addEventListener('click', () => update(key, option))
      group.append(button)
    }
    return group
  }
  if (type === 'select') {
    const select = h('select')
    for (const option of CHOICES[key]) select.append(h('option', { value: String(option), textContent: t(`${key}.${option}`), selected: option === value }))
    select.addEventListener('change', () => update(key, typeof DEFAULTS[key] === 'number' ? Number(select.value) : select.value))
    return select
  }
  if (type === 'switch') {
    const input = h('input', { type: 'checkbox', checked: value })
    input.setAttribute('role', 'switch')
    input.setAttribute('aria-label', t(key))
    input.addEventListener('change', async () => {
      if (key === 'notify' && input.checked && api.permissions) {
        const granted = await api.permissions.request({ permissions: ['notifications'] }).catch(() => false)
        if (!granted) {
          input.checked = false
          return
        }
      }
      update(key, input.checked)
    })
    return h('label', { className: 'switch' }, input, h('span'))
  }
  if (type === 'number') {
    const [min, max, step] = NUMBER_STEP[key]
    const input = h('input', { type: 'number', className: 'field', value, min, max, step })
    input.addEventListener('change', () => update(key, Number(input.value)))
    return input
  }
  const multiline = type === 'text'
  const input = h(multiline ? 'textarea' : 'input', {
    className: 'field',
    value,
    spellcheck: false,
    placeholder: multiline ? '3000 = Frontend\n8000 = API' : '3000, 5173, 8000-8010',
  })
  input.setAttribute('aria-label', t(key))
  const commit = () => {
    if (!multiline) {
      try {
        parsePortSpec(input.value)
        input.removeAttribute('aria-invalid')
      } catch {
        input.setAttribute('aria-invalid', 'true')
        return
      }
    }
    if (input.value !== settings[key]) update(key, input.value)
  }
  input.addEventListener('change', commit)
  input.addEventListener('blur', commit)
  return input
}

function customRow(key) {
  if (key === 'shortcut') {
    const button = h('button', { type: 'button', className: 'pill ghost', textContent: t('shortcut.change') })
    button.addEventListener('click', () => {
      const firefox = navigator.userAgent.includes('Firefox')
      api.tabs.create({ url: firefox ? 'about:addons' : 'chrome://extensions/shortcuts' })
    })
    return settingRow(key, button)
  }
  if (key === 'helperStatus') {
    const status = h('div', { className: 'status' }, h('i'), h('span', { textContent: '…' }))
    const command = h('div', { className: 'command' }, h('code', { textContent: INSTALL_COMMAND }))
    const copy = h('button', { type: 'button', className: 'pill', textContent: t('copyCommand') })
    copy.addEventListener('click', async () => {
      await navigator.clipboard.writeText(INSTALL_COMMAND)
      toast(t('copied'))
    })
    command.append(copy)
    const row = h('div', { className: 'setting stack' }, status, h('div', { className: 'label' },
      h('strong', { textContent: t('helper.install') }), h('small', { textContent: t('helper.windows') })), command)
    row.dataset.search = `${t('section.helper')} ${t('helper.install')}`.toLowerCase()
    api.runtime
      .sendNativeMessage(NATIVE_HOST, { type: 'ping' })
      .then((reply) => {
        status.dataset.ok = 'true'
        status.lastChild.textContent = t('helper.installed', { v: reply?.version ?? '?' })
      })
      .catch(() => (status.lastChild.textContent = t('helper.missing')))
    return row
  }
  if (key === 'dataActions') {
    const exportButton = h('button', { type: 'button', className: 'pill ghost', textContent: t('export') })
    exportButton.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ localdeck: 1, settings }, null, 2)], { type: 'application/json' })
      const link = h('a', { href: URL.createObjectURL(blob), download: 'localdeck-settings.json' })
      link.click()
      URL.revokeObjectURL(link.href)
    })
    const importButton = h('button', { type: 'button', className: 'pill ghost', textContent: t('import') })
    importButton.addEventListener('click', () => $('#import-file').click())
    const clear = h('button', { type: 'button', className: 'pill ghost', textContent: t('clear') })
    clear.addEventListener('click', async () => {
      await api.storage.local.remove('lastScan')
      toast(t('cleared'))
    })
    const reset = h('button', { type: 'button', className: 'pill', textContent: t('reset') })
    reset.addEventListener('click', async () => {
      if (reset.dataset.armed !== 'true') {
        reset.dataset.armed = 'true'
        reset.textContent = t('reset.confirm')
        setTimeout(() => {
          reset.dataset.armed = 'false'
          reset.textContent = t('reset')
        }, 3000)
        return
      }
      settings = await saveSettings({ ...DEFAULTS })
      toast(t('options.saved'))
    })
    const row = h('div', { className: 'setting stack' },
      h('div', { className: 'label' }, h('small', { textContent: t('data.desc') })),
      h('div', { className: 'buttons' }, exportButton, importButton, clear, reset))
    row.dataset.search = [t('export'), t('import'), t('reset'), t('clear')].join(' ').toLowerCase()
    return row
  }
  const { version } = api.runtime.getManifest()
  const row = h('div', { className: 'setting stack about' },
    h('div', { className: 'label' },
      h('strong', { textContent: `Localdeck ${version}` }),
      h('small', { textContent: t('about.text') })),
    h('div', { className: 'buttons' },
      h('a', { href: 'https://github.com/manuamest/localdeck', target: '_blank', rel: 'noreferrer', textContent: 'GitHub' }),
      h('a', { href: 'https://manuamest.github.io/localdeck/', target: '_blank', rel: 'noreferrer', textContent: 'Web' })))
  row.dataset.search = 'about localdeck version github'
  return row
}

function settingRow(key, control) {
  const row = h('div', { className: 'setting' },
    h('div', { className: 'label' }, h('strong', { textContent: t(key) }), h('small', { textContent: t(`${key}.desc`) })),
    h('div', { className: 'control' }, control))
  row.dataset.search = `${t(key)} ${t(`${key}.desc`)} ${key}`.toLowerCase()
  return row
}

function render() {
  const focused = document.activeElement?.closest?.('.setting')?.dataset.key
  const sections = SECTIONS.map(([id, items]) => {
    const card = h('div', { className: 'card glass' })
    for (const [key, type] of items) {
      const row = type === 'custom' ? customRow(key) : settingRow(key, controlFor(key, type))
      if (type === 'spec' || type === 'text') row.classList.add('stack')
      row.dataset.key = key
      card.append(row)
    }
    const section = h('section', { className: 'section', id }, h('h2', { textContent: t(`section.${id}`) }), card)
    return section
  })
  $('#sections').replaceChildren(...sections)
  $('#nav').replaceChildren(...SECTIONS.map(([id]) => h('a', { href: `#${id}`, textContent: t(`section.${id}`) })))
  $('#preview').style.width = `${PREVIEW_WIDTH[settings.width] + 20}px`
  applyFilter()
  highlightNav()
  if (focused) document.querySelector(`.setting[data-key="${focused}"] input, .setting[data-key="${focused}"] select`)?.focus()
}

function applyFilter() {
  const needle = $('#filter').value.trim().toLowerCase()
  for (const section of document.querySelectorAll('.section')) {
    let visible = 0
    for (const row of section.querySelectorAll('.setting')) {
      const match = !needle || row.dataset.search.includes(needle) || section.querySelector('h2').textContent.toLowerCase().includes(needle)
      row.classList.toggle('filtered-out', !match)
      visible += match ? 1 : 0
    }
    section.classList.toggle('filtered-out', visible === 0)
  }
}

function highlightNav() {
  const sections = [...document.querySelectorAll('.section:not(.filtered-out)')]
  const current = sections.filter((section) => section.getBoundingClientRect().top < 160).pop() ?? sections[0]
  for (const link of document.querySelectorAll('.nav a')) link.setAttribute('aria-current', String(link.hash === `#${current?.id}`))
}

function applyAll(next) {
  settings = next
  applyAppearance(settings)
  t = localize(settings)
  document.title = t('options.title')
  render()
}

async function init() {
  applyAll(await loadSettings())
  $('#filter').addEventListener('input', applyFilter)
  document.addEventListener('scroll', highlightNav, { passive: true })
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !event.target.closest('input, textarea')) {
      event.preventDefault()
      $('#filter').focus()
    }
  })
  $('#import-file').addEventListener('change', async (event) => {
    const [file] = event.target.files
    event.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!data || typeof data !== 'object' || !('settings' in data)) throw new Error('not localdeck')
      settings = await saveSettings(normalizeSettings(data.settings))
      toast(t('imported'))
    } catch {
      toast(t('importFailed'))
    }
  })
  api.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes[SETTINGS_KEY]) applyAll(normalizeSettings(changes[SETTINGS_KEY].newValue))
  })
}

init()
