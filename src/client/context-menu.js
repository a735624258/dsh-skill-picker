export function visibleViewport(window) {
  const viewport = window.visualViewport
  return viewport
    ? { left: viewport.offsetLeft, top: viewport.offsetTop, width: viewport.width, height: viewport.height }
    : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
}

/** Clamp the menu using the header, padding, and actual number of rows. */
export function contextMenuPosition(clientX, clientY, viewport, disabled) {
  const height = 50 + (disabled ? 2 : 4) * 36
  return {
    x: Math.max(viewport.left + 8, Math.min(clientX, viewport.left + viewport.width - 208 - 8)),
    y: Math.max(viewport.top + 8, Math.min(clientY, viewport.top + viewport.height - height - 8)),
  }
}

export function isOutsidePicker(target, box, menu) {
  return box !== null && !box.contains(target) && !(menu && menu.contains(target))
}
