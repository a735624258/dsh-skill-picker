import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contextMenuPosition, isOutsidePicker, visibleViewport } from '../src/client/context-menu.js';

const layoutViewport = { left: 0, top: 0, width: 1280, height: 800 };

test('contextMenuPosition clamps enabled and disabled menus within viewport margins', () => {
  assert.deepEqual(contextMenuPosition(1200, 800, layoutViewport, false), { x: 1064, y: 598 });
  assert.deepEqual(contextMenuPosition(1200, 800, layoutViewport, true), { x: 1064, y: 670 });
  assert.deepEqual(contextMenuPosition(-20, 0, layoutViewport, false), { x: 8, y: 8 });
});

test('visual viewport dimensions and offsets determine menu bounds', () => {
  const viewport = visibleViewport({ innerWidth: 1280, innerHeight: 800, visualViewport: {
    offsetLeft: 120, offsetTop: 240, width: 320, height: 300,
  } });
  assert.deepEqual(viewport, { left: 120, top: 240, width: 320, height: 300 });
  assert.deepEqual(contextMenuPosition(1000, 1000, viewport, false), { x: 224, y: 338 });
  assert.deepEqual(contextMenuPosition(0, 0, viewport, true), { x: 128, y: 248 });
  assert.deepEqual(contextMenuPosition(300, 300, { left: 120, top: 240, width: 100, height: 90 }, false), { x: 128, y: 248 });
});

test('layout viewport is used when visualViewport is unavailable', () => {
  assert.deepEqual(visibleViewport({ innerWidth: 1280, innerHeight: 800 }), layoutViewport);
});

test('native mousedown preserves portal action through mouseup and click; outside dismisses', () => {
  const document = new EventTarget();
  const boxChild = {};
  const menuChild = {};
  const outside = {};
  const box = { contains: (node) => node === boxChild };
  const menu = { contains: (node) => node === menuChild };
  let open = true;
  let clicked = 0;
  document.addEventListener('mousedown', (event) => {
    if (isOutsidePicker(event.targetNode, box, menu)) open = false;
  });
  const dispatch = (type, target) => {
    const event = new Event(type);
    event.targetNode = target;
    document.dispatchEvent(event);
    if (type === 'click' && target === menuChild && open) clicked++;
  };
  for (const type of ['mousedown', 'mouseup', 'click']) dispatch(type, menuChild);
  assert.equal(open, true);
  assert.equal(clicked, 1);
  dispatch('mousedown', boxChild);
  assert.equal(open, true);
  dispatch('mousedown', outside);
  assert.equal(open, false);
  assert.equal(isOutsidePicker(outside, box, null), true);
  assert.equal(isOutsidePicker(outside, null, null), false);
});
