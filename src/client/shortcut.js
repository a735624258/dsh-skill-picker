export function matchesShortcut(event, configured) {
  if (typeof configured !== 'string' || configured.toLowerCase() === 'off' || event.repeat || event.isComposing || event.defaultPrevented || event.getModifierState?.('AltGraph')) return false
  const parts = configured.toLowerCase().split('+').map((part) => part.trim())
  const key = parts.pop()
  if (!key || !parts.length || parts.some(part => !['ctrl', 'shift', 'alt', 'meta'].includes(part))) return false
  const keyMatches = /^[a-z]$/.test(key) && event.code ? event.code === 'Key' + key.toUpperCase() : event.key?.toLowerCase() === key
  return keyMatches && event.altKey === parts.includes('alt')
    && event.ctrlKey === parts.includes('ctrl') && event.metaKey === parts.includes('meta')
    && event.shiftKey === parts.includes('shift')
}

export function installShortcut(target, getConfig, canOpen, open) {
  const onKeyDown = (event) => {
    if (!matchesShortcut(event, getConfig()) || !canOpen()) return
    event.preventDefault()
    event.stopPropagation()
    open()
  }
  target.addEventListener('keydown', onKeyDown)
  return () => target.removeEventListener('keydown', onKeyDown)
}
