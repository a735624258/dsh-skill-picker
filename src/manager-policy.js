import { createHash } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import path from 'node:path'

function identity(root) {
  const absolute = path.resolve(root)
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

export async function projectKeySuffix(cwd) {
  const root = await realpath(cwd).catch(() => cwd)
  return createHash('sha256').update(identity(root)).digest('hex').slice(0, 16)
}

// Read-only adapter for @michengai/dsh-skills-manager v1 state. Unknown
// versions or corrupt files never take the ordinary picker down.
export async function readManagerPolicy(home) {
  try {
    const json = await readFile(path.join(home, 'skills-manager', 'state.json'), 'utf8')
    const state = JSON.parse(json.replace(/^\uFEFF/, ''))
    if (state?.version !== 1) return
    return (key, root, name) => {
      if (state.sources?.[key] === false && !key.startsWith('project-dsh:')) {
        const pick = state.sourceSelections?.[key]
        return typeof pick?.rootPath === 'string' && identity(pick.rootPath) === identity(root)
          && Array.isArray(pick.names) && pick.names.includes(name)
      }
      const enabled = state.enabledSkills?.[key]
      if (Array.isArray(enabled) && enabled.includes(name)) return true
      const disabled = state.disabledSkills?.[key]
      return !Array.isArray(disabled) || !disabled.includes(name)
    }
  } catch {
    return undefined
  }
}
