// Applies appearance settings and translations to a page.

import { resolveLanguage, translator } from './i18n.js'

export function applyAppearance(settings, root = document.documentElement) {
  Object.assign(root.dataset, {
    theme: settings.theme,
    glass: settings.glass,
    contrast: settings.contrast,
    density: settings.density,
    width: settings.width,
    font: settings.fontSize,
    motion: settings.motion,
    portStyle: settings.portStyle,
    layout: settings.layout,
    favicons: settings.showFavicons ? 'on' : 'off',
  })
}

export function localize(settings, root = document) {
  const language = resolveLanguage(settings.language)
  const t = translator(language)
  document.documentElement.lang = language
  for (const node of root.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n)
  for (const node of root.querySelectorAll('[data-i18n-title]')) {
    node.title = t(node.dataset.i18nTitle)
    node.setAttribute('aria-label', node.title)
  }
  for (const node of root.querySelectorAll('[data-i18n-placeholder]')) node.placeholder = t(node.dataset.i18nPlaceholder)
  return t
}
