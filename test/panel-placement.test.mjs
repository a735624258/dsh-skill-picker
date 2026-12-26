import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'

import {
  computePanelPlacement,
  isOutsideElement,
  observePanelAnchor,
} from '../src/client/panel-placement.js'

test('desktop 1280x813 with expanded right sidebar (chat right=704) places panel left of sidebar at right=592', () => {
  const pos = computePanelPlacement({
    innerWidth: 1280,
    innerHeight: 813,
    buttonRect: { top: 752, right: 640 },
    seatRect: { right: 704 },
  })
  assert.deepEqual(pos, { bottom: 69, right: 592 })
})

test('falls back to button right edge when composerSeat ancestor is absent and clamps left overflow', () => {
  const withoutSeat = computePanelPlacement({
    innerWidth: 1280,
    innerHeight: 813,
    buttonRect: { top: 790, right: 688 },
    seatRect: null,
  })
  assert.deepEqual(withoutSeat, { bottom: 64, right: 608 })

  // Very narrow desktop chat column (`seatRect.right = 200` on `800px`): clamp so panel left stays >= 8px.
  const clampedLeft = computePanelPlacement({
    innerWidth: 800,
    innerHeight: 700,
    buttonRect: { top: 620, right: 180 },
    seatRect: { right: 200 },
  })
  assert.deepEqual(clampedLeft, { bottom: 88, right: 452 })
})

test('narrow viewport (<768px) anchors to right=8 while keeping vertical offset', () => {
  const pos = computePanelPlacement({
    innerWidth: 390,
    innerHeight: 844,
    buttonRect: { top: 770, right: 320 },
    seatRect: { right: 374 },
  })
  assert.deepEqual(pos, { bottom: 82, right: 8 })
})

test('isOutsideElement keeps panel open for clicks inside button box or portaled panel, closes outside', () => {
  const box = { contains: (node) => node === 'button' }
  const panel = { contains: (node) => node === 'search-input' }
  assert.equal(isOutsideElement('button', box, panel), false)
  assert.equal(isOutsideElement('search-input', box, panel), false)
  assert.equal(isOutsideElement('sidebar', box, panel), true)
  assert.equal(isOutsideElement(null, box, panel), true)
})

test('observePanelAnchor observes boxRef ancestors up to document.body, handles resize, and cleans up', () => {
  const body = { id: 'body', parentElement: null }
  const composerSeat = { id: 'composerSeat', parentElement: body }
  const buttonBox = { id: 'box', parentElement: composerSeat }
  const observed = []
  let disconnected = false
  let observerCallback = null
  const listeners = new Map()

  class FakeResizeObserver {
    constructor(cb) { observerCallback = cb }
    observe(el) { observed.push(el.id) }
    disconnect() { disconnected = true }
  }
  const fakeWin = {
    addEventListener(type, fn) { listeners.set(type, fn) },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) },
  }

  let calls = 0
  const dispose = observePanelAnchor(buttonBox, () => { calls += 1 }, {
    win: fakeWin,
    doc: { body },
    ResizeObserverCtor: FakeResizeObserver,
  })

  assert.deepEqual(observed, ['box', 'composerSeat'], 'stops before document.body')
  assert.equal(typeof listeners.get('resize'), 'function')

  observerCallback()
  assert.equal(calls, 1, 'ResizeObserver callback re-measures panel when sidebar resizes layout')

  listeners.get('resize')()
  assert.equal(calls, 2, 'window resize listener re-measures panel')

  dispose()
  assert.equal(disconnected, true, 'disconnects ResizeObserver on cleanup')
  assert.equal(listeners.has('resize'), false, 'removes window resize listener on cleanup')
})

test('SkillPickerButton portals panel into document.body with composerSeat anchor and outside-click check', async () => {
  const source = await readFile(new URL('../src/client/index.jsx', import.meta.url), 'utf8')
  assert.match(source, /createPortal\([\s\S]*?document\.body/)
  assert.ok(source.includes("closest('[class*=\"composerSeat\"]')"))
  assert.match(source, /maxWidth:\s*'calc\(100vw - 16px\)'/)
  assert.match(source, /observePanelAnchor\(/)
  assert.match(source, /isOutsideElement\(event\.target,\s*boxRef\.current,\s*panelRef\.current,\s*menuRef\.current\)/)
})
