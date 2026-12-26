import test from 'node:test'
import assert from 'node:assert/strict'
import { installShortcut, matchesShortcut } from '../src/client/shortcut.js'

const key = (options = {}) => Object.assign(new Event('keydown', { cancelable: true }), { key: 'k', code: 'KeyK', altKey: true, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, isComposing: false, ...options })

test('matches exact modifiers, ignores disabled, composition, repeats and AltGraph', () => {
  assert.equal(matchesShortcut(key(), 'Alt+K'), true)
  assert.equal(matchesShortcut(key({ key: '˚' }), 'Alt+K'), true)
  assert.equal(matchesShortcut(key({ shiftKey: true }), 'Alt+K'), false)
  assert.equal(matchesShortcut(key(), 'off'), false)
  assert.equal(matchesShortcut(key({ repeat: true }), 'Alt+K'), false)
  assert.equal(matchesShortcut(key({ isComposing: true }), 'Alt+K'), false)
  assert.equal(matchesShortcut(key({ getModifierState: () => true }), 'Alt+K'), false)
  assert.equal(matchesShortcut(key({ altKey: false, metaKey: true, shiftKey: true }), 'Meta+Shift+K'), true)
})

test('listener opens once, honors host handling, and is removed on dispose', () => {
  const target = new EventTarget()
  let config = 'Alt+K'
  let available = true
  let opened = 0
  const dispose = installShortcut(target, () => config, () => available, () => { opened++ })
  const matched = key()
  target.dispatchEvent(matched)
  assert.equal(opened, 1)
  assert.equal(matched.defaultPrevented, true)
  const prevented = key(); prevented.preventDefault(); target.dispatchEvent(prevented)
  available = false; target.dispatchEvent(key())
  available = true; config = 'off'; target.dispatchEvent(key())
  assert.equal(opened, 1)
  dispose(); config = 'Alt+K'; target.dispatchEvent(key())
  assert.equal(opened, 1)
})
