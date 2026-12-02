import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contextMenuPosition } from '../src/client/context-menu.js';

test('contextMenuPosition clamps enabled and disabled menus within viewport margins', () => {
  // Bottom-right corner click for enabled menu (height = 50 + 4 * 36 = 194)
  const enabledPos = contextMenuPosition(1200, 800, 1280, 800, false);
  assert.equal(enabledPos.x, 1280 - 208 - 8);
  assert.equal(enabledPos.y, 800 - 194 - 8);

  // Bottom-right corner click for disabled menu (height = 50 + 2 * 36 = 122)
  const disabledPos = contextMenuPosition(1200, 800, 1280, 800, true);
  assert.equal(disabledPos.x, 1280 - 208 - 8);
  assert.equal(disabledPos.y, 800 - 122 - 8);

  // Negative / top-left coordinates clamp to 8px margin
  const topLeft = contextMenuPosition(-20, 0, 1024, 768, false);
  assert.deepEqual(topLeft, { x: 8, y: 8 });
});
