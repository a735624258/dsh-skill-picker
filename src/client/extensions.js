// Optional, local client integration. Only text crosses into the picker UI.
export function createExtensions() {
  const entries = new Map()
  const listeners = new Set()
  const notify = () => { for (const fn of listeners) fn() }
  const api = Object.freeze({
    version: 1,
    register(extension) {
      const id = extension?.id
      if (typeof id !== 'string' || !id.trim() || entries.has(id)) {
        throw new Error('Expected a unique, non-empty picker extension id')
      }
      const record = { ...extension }
      entries.set(id, record)
      notify()
      return () => {
        if (entries.get(id) !== record) return
        entries.delete(id)
        notify()
      }
    },
  })
  return {
    api,
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    tabs() {
      return [...entries.values()].filter(e => typeof e.label === 'string'
        && e.label.trim() && Array.isArray(e.items) && e.items.some(validItem))
    },
    visible(skill, sessionId) {
      for (const e of entries.values()) {
        try {
          if (e.visible?.(summary(skill), sessionId) === false) return false
        } catch { /* optional filter */ }
      }
      return true
    },
    badges(skill, sessionId) {
      const labels = []
      for (const e of entries.values()) {
        try {
          const badge = e.badge?.(summary(skill), sessionId)
          if (typeof badge === 'string' && badge.trim()) labels.push(badge.trim())
        } catch { /* optional metadata */ }
      }
      return labels.join(' · ')
    },
  }
}

function summary({ name, description }) {
  return { name, description: description ?? '' }
}

export function validItem(item) {
  return typeof item?.label === 'string' && item.label.trim() !== ''
    && typeof item.text === 'string' && item.text.trim() !== ''
}
