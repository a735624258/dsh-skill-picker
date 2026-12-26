// A slash query can fire on every keystroke. Coalesce requests per workspace
// and expire them quickly. Reopening the picker always refreshes the snapshot.
export function createVisibility(fetcher = fetch, now = Date.now) {
  const cache = new Map()
  function remember(cwd, value) {
    cache.delete(cwd)
    if (cache.size >= 32) cache.delete(cache.keys().next().value)
    const record = { value, expires: now() + 1500 }
    cache.set(cwd, record)
    return record
  }
  const names = (data) => new Set(Array.isArray(data?.hidden) ? data.hidden : [])
  return {
    update(cwd, catalog) { remember(cwd, names(catalog)) },
    get(cwd) {
      const entry = cache.get(cwd)
      if (entry?.expires > now()) return entry.value
      const query = cwd ? '?cwd=' + encodeURIComponent(cwd) : ''
      const record = remember(cwd, undefined)
      record.value = Promise.resolve()
        .then(() => fetcher('/dsh-skill-picker/visibility' + query, {
          headers: { accept: 'application/json' }, signal: AbortSignal.timeout(2000),
        }))
        .then(res => res.ok ? res.json() : null)
        .then(names, () => new Set())
        .then(value => {
          record.value = value
          return cache.get(cwd)?.value ?? value
        })
      return record.value
    },
  }
}
