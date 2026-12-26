import test from 'node:test'
import assert from 'node:assert/strict'
import { createExtensions, validItem } from '../src/client/extensions.js'
import { createVisibility } from '../src/client/visibility.js'
import { installSlashFuzzy, wrapSkillSource } from '../src/client/slash-source.js'
import { t } from '../src/client/locale.js'

test('extensions are optional, reversible and isolate failed providers', () => {
  const registry = createExtensions()
  const skill = { name: 'demo' }
  let changes = 0
  const off = registry.subscribe(() => ++changes)
  registry.api.register({
    id: 'failed', label: 'empty', items: [{}],
    visible() { throw new Error() }, badge() { throw new Error() },
  })
  assert.equal(registry.visible(skill), true)
  assert.deepEqual(registry.tabs(), [])
  assert.equal(validItem({ label: 'x', text: '  ' }), false)
  const remove = registry.api.register({
    id: 'test', label: 'Workflow', items: [{ label: 'Demo', text: 'draft only' }],
    visible(s, id) { s.name = 'changed'; return id !== 'hidden' },
    badge: s => s.name,
  })
  assert.throws(() => registry.api.register({ id: 'test' }))
  assert.equal(registry.tabs().length, 1)
  assert.equal(registry.visible(skill, 'hidden'), false)
  assert.equal(registry.badges(skill), 'demo')
  remove()
  const replacement = registry.api.register({ id: 'test', badge: () => 'new' })
  remove()
  assert.equal(registry.badges(skill), 'new')
  off()
  replacement()
  assert.equal(changes, 4)
})

test('visibility deduplicates requests, refreshes after TTL and separates workspaces', async () => {
  let requests = 0, now = 0
  const vis = createVisibility(async url => ({
    ok: true, json: () => ({ hidden: [url, String(++requests)] }),
  }), () => now)
  const [first, second] = await Promise.all([vis.get('a b'), vis.get('a b')])
  assert.equal(first, second)
  assert.ok(first.has('/dsh-skill-picker/visibility?cwd=a%20b'))
  assert.ok(vis.get('a b').has('1'))
  assert.ok((await vis.get('other')).has('2'))
  now = 2000
  assert.ok((await vis.get('a b')).has('3'))
  const stale = vis.get('pending')
  vis.update('pending', { hidden: ['latest'] })
  assert.ok((await stale).has('latest'))
  const failed = createVisibility(() => { throw new Error('offline') })
  assert.equal((await failed.get('home')).size, 0)
})

test('slash filter runs before rank on fresh and cached candidates and preserves later wrappers', async () => {
  const source = { candidates: async () => ['a', 'b'] }
  let hidden = 'a'
  const restore = wrapSkillSource(source, {
    rank: items => items.slice(0, 1),
    filter: async items => items.filter(s => s !== hidden),
  })
  const session = { sessionId: 'policy' }
  assert.deepEqual(await source.candidates(session), ['b'])
  hidden = 'b'
  assert.deepEqual(await source.candidates(session), ['a'])
  const newer = source.candidates = () => []
  restore()
  assert.equal(source.candidates, newer)
})

test('absent official source uses the same filter, handles failed RPC and cleans up', async () => {
  let current
  const detach = installSlashFuzzy({
    registerSource(source) { current = source; return () => { current = null } },
  }, {
    list(session) { if (!session) throw new Error(); return ['x', 'y'] },
    filter: items => items.slice(1),
  }, { attempts: 0 })
  assert.deepEqual(await current.candidates({}), ['y'])
  assert.deepEqual(await current.candidates(), [])
  detach()
  assert.equal(current, null)
})

test('localized strings follow the current document and preserve literal placeholders', () => {
  globalThis.document = { documentElement: { lang: 'ru-RU' } }
  try {
    assert.equal(t('tab.skills'), 'Навыки')
    document.documentElement.lang = 'en-GB'
    assert.equal(t('tab.skills'), 'Skills')
    assert.ok(t('status.loadFailed', { error: '$&' }).includes('$&'))
    document.documentElement.lang = 'fr'
    assert.equal(t('tab.skills'), '技能')
  } finally { delete globalThis.document }
})


test('partially read-only sources are rolled back without changing their candidates', () => {
  const candidates = () => []
  const source = { candidates }
  Object.defineProperty(source, 'order', { value: 2, writable: false })
  assert.equal(wrapSkillSource(source, { rank: items => items, order: -1 }), undefined)
  assert.equal(source.candidates, candidates)
  assert.equal(source.order, 2)
})

test('invalid shortcut settings cannot steal ordinary typing', async () => {
  const { matchesShortcut } = await import('../src/client/shortcut.js')
  const event = { code: 'KeyK', key: 'k', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }
  for (const config of ['k', 'bad+k', '', null]) assert.equal(matchesShortcut(event, config), false)
})
