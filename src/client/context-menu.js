/** Clamp the menu using the header, padding, and actual number of rows. */
export function contextMenuPosition(clientX, clientY, viewportWidth, viewportHeight, disabled) {
  const height = 50 + (disabled ? 2 : 4) * 36
  return {
    x: Math.max(8, Math.min(clientX, viewportWidth - 208 - 8)),
    y: Math.max(8, Math.min(clientY, viewportHeight - height - 8)),
  }
}
