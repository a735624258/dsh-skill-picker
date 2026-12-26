/**
 * Pure placement & observation helpers for the floating ⚡ skill picker panel.
 *
 * Kept framework-free so viewport/sidebar math and ResizeObserver lifecycle
 * execute directly under `node --test` (same pattern as `./session-view.js`).
 */

export const PANEL_WIDTH = 340
export const VIEWPORT_GUTTER = 8
export const SIDEBAR_GAP = 16
export const MOBILE_BREAKPOINT = 768

/**
 * Compute fixed viewport offsets for the panel:
 * - Vertically above the ⚡ button (`bottom`), clamped so it stays reachable.
 * - Horizontally anchored left of the composer column's right edge
 *   (`[class*="composerSeat"]`) on desktop so an expanded right sidebar never
 *   covers it, while clamping the left edge inside the viewport; on narrow
 *   viewports (`< 768px`), aligned to the right gutter with `maxWidth` cap.
 */
export function computePanelPlacement({ innerWidth, innerHeight, buttonRect, seatRect }) {
  const bottom = Math.min(Math.max(VIEWPORT_GUTTER, innerHeight - 184),
    Math.max(64, Math.round(innerHeight - buttonRect.top + VIEWPORT_GUTTER)))
  if (innerWidth < MOBILE_BREAKPOINT) {
    return { bottom, right: VIEWPORT_GUTTER }
  }
  const anchorRight = seatRect ? seatRect.right : buttonRect.right
  const panelWidth = Math.min(PANEL_WIDTH, Math.max(0, innerWidth - VIEWPORT_GUTTER * 2))
  const maxRight = Math.max(VIEWPORT_GUTTER, Math.round(innerWidth - panelWidth - VIEWPORT_GUTTER))
  const right = Math.min(maxRight, Math.max(VIEWPORT_GUTTER, Math.round(innerWidth - anchorRight + SIDEBAR_GAP)))
  return { bottom, right }
}

/**
 * True when an event target falls outside all of the provided element containers
 * (for example, the button wrapper `boxRef` AND the portaled panel `panelRef`).
 */
export function isOutsideElement(target, ...containers) {
  if (target == null) return true
  return containers.every((container) => !container?.contains?.(target))
}

/**
 * Observe the button wrapper and its layout ancestors up to `document.body`,
 * plus viewport `resize`, and return an idempotent teardown callback.
 */
export function observePanelAnchor(boxEl, onMeasure, {
  win = globalThis.window,
  doc = globalThis.document,
  ResizeObserverCtor = globalThis.ResizeObserver,
} = {}) {
  win?.addEventListener?.('resize', onMeasure)
  let observer = null
  if (typeof ResizeObserverCtor === 'function') {
    observer = new ResizeObserverCtor(onMeasure)
    let node = boxEl
    while (node && node !== doc?.body) {
      observer.observe(node)
      node = node.parentElement
    }
  }
  return () => {
    win?.removeEventListener?.('resize', onMeasure)
    observer?.disconnect()
  }
}
