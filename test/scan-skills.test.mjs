/**
 * Regression tests for the skill scan: a skill that lives behind a symlink or a
 * Windows junction must be listed exactly like a real directory (issue #6), and
 * `user-invocable: false` skills must never be offered by the picker (issue
 * #10) — the official `skills/list` Remote filters them, so the fallback scan
 * has to agree or the panel offers gestures DSH then refuses to load.
 *
 * The scan reads its roots from `DSH_AGENTS_HOME` / `DSH_HOME`, so every test
 * runs against a throwaway home and never touches the real one.
 */

import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { readFile } from 'node:fs/promises'
import { projectKeySuffix } from '../src/manager-policy.js'
import { scanSkills, scanCatalog } from '../src/index.js'

/** Windows needs a junction (no admin/developer mode); POSIX uses a dir link. */
const LINK_TYPE = process.platform === 'win32' ? 'junction' : 'dir'

/** Write `<dir>/SKILL.md` with flat frontmatter. */
async function writeSkill(dir, name, description = `${name} description`) {
  await mkdir(dir, { recursive: true })
  await writeFile(
    path.join(dir, 'SKILL.md'),
    `---\nname: ${name}\ndescription: ${description}\n---\n\nBody of ${name}.\n`,
    'utf8',
  )
}

/** Run `fn` with a temporary DSH home and restore the environment afterwards. */
async function withTempHome(fn) {
  const home = await mkdtemp(path.join(os.tmpdir(), 'skill-picker-scan-'))
  const agentsHome = path.join(home, 'agents')
  const dshHome = path.join(home, 'dsh')
  const previous = {
    DSH_AGENTS_HOME: process.env.DSH_AGENTS_HOME,
    DSH_HOME: process.env.DSH_HOME,
  }
  process.env.DSH_AGENTS_HOME = agentsHome
  process.env.DSH_HOME = dshHome
  try {
    await mkdir(path.join(agentsHome, 'skills'), { recursive: true })
    await mkdir(dshHome, { recursive: true })
    return await fn({ home, agentsHome, dshHome })
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
    await rm(home, { recursive: true, force: true })
  }
}

test('lists a plain directory skill', async () => {
  await withTempHome(async ({ agentsHome }) => {
    await writeSkill(path.join(agentsHome, 'skills', 'code-review'), 'code-review')
    const names = (await scanSkills()).map((skill) => skill.name)
    assert.deepEqual(names, ['code-review'])
  })
})

test('follows a symlink/junction skill directory (issue #6)', async () => {
  await withTempHome(async ({ home, agentsHome }) => {
    const real = path.join(home, 'repos', 'icraft-toolkit', 'skills', 'neat')
    await writeSkill(real, 'neat')
    await symlink(real, path.join(agentsHome, 'skills', 'neat'), LINK_TYPE)

    const skills = await scanSkills()
    assert.deepEqual(skills.map((skill) => skill.name), ['neat'])
    assert.equal(skills[0].description, 'neat description')
  })
})

test('treats link and real skills identically, alongside each other', async () => {
  await withTempHome(async ({ home, agentsHome }) => {
    await writeSkill(path.join(agentsHome, 'skills', 'eli5'), 'eli5')
    const real = path.join(home, 'elsewhere', 'find-crux')
    await writeSkill(real, 'find-crux')
    await symlink(real, path.join(agentsHome, 'skills', 'find-crux'), LINK_TYPE)
    await writeSkill(path.join(home, 'dsh', 'skills', 'backup-memory'), 'backup-memory')

    const names = (await scanSkills()).map((skill) => skill.name)
    assert.deepEqual(names, ['backup-memory', 'eli5', 'find-crux'])
  })
})

test('skips a broken link without throwing', async () => {
  await withTempHome(async ({ home, agentsHome }) => {
    await writeSkill(path.join(agentsHome, 'skills', 'plain'), 'plain')
    await symlink(path.join(home, 'gone'), path.join(agentsHome, 'skills', 'dangling'), LINK_TYPE)

    const names = (await scanSkills()).map((skill) => skill.name)
    assert.deepEqual(names, ['plain'])
  })
})

test('skips a linked directory with no SKILL.md and a link to a plain file', async (t) => {
  await withTempHome(async ({ home, agentsHome }) => {
    const empty = path.join(home, 'empty-target')
    await mkdir(empty, { recursive: true })
    await symlink(empty, path.join(agentsHome, 'skills', 'no-skill-md'), LINK_TYPE)

    const file = path.join(home, 'notes.md')
    await writeFile(file, 'not a skill\n', 'utf8')
    try {
      await symlink(file, path.join(agentsHome, 'skills', 'file-link'), 'file')
    } catch (error) {
      // Windows only grants file symlinks to admin/developer mode; the
      // directory-link cases above already cover the follow-the-link logic.
      if (error.code === 'EPERM') return t.skip('file symlinks need privileges on this machine')
      throw error
    }

    assert.deepEqual(await scanSkills(), [])
  })
})

test('project-level link skills are scanned when a cwd is given', async () => {
  await withTempHome(async ({ home, agentsHome }) => {
    await writeSkill(path.join(agentsHome, 'skills', 'user-level'), 'user-level')
    const project = path.join(home, 'workspace')
    const real = path.join(home, 'shared', 'project-skill')
    await writeSkill(real, 'project-skill')
    await mkdir(path.join(project, '.agents', 'skills'), { recursive: true })
    await symlink(real, path.join(project, '.agents', 'skills', 'project-skill'), LINK_TYPE)

    const names = (await scanSkills(project)).map((skill) => skill.name)
    assert.deepEqual(names, ['project-skill', 'user-level'])
  })
})

/** Write `<dir>/SKILL.md` with caller-supplied extra frontmatter lines. */
async function writeSkillWithMeta(dir, name, lines) {
  await mkdir(dir, { recursive: true })
  const body = ['---', `name: ${name}`, `description: ${name} description`, ...lines, '---', '', `Body of ${name}.`, ''].join('\n')
  await writeFile(path.join(dir, 'SKILL.md'), body, 'utf8')
}

test('hides a skill carrying `user-invocable: false` (issue #10)', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    await writeSkill(path.join(dir, 'visible'), 'visible')
    await writeSkillWithMeta(path.join(dir, 'hidden'), 'hidden', ['user-invocable: false'])

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['visible'])
  })
})

test('keeps a skill with `user-invocable: true` or with the key omitted', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    await writeSkillWithMeta(path.join(dir, 'explicit'), 'explicit', ['user-invocable: true'])
    await writeSkill(path.join(dir, 'omitted'), 'omitted')

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['explicit', 'omitted'])
  })
})

test('hides every accepted false spelling of `user-invocable`', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    // Same accepted forms as the official provider: YAML booleans plus the
    // case-insensitive true/false, yes/no, on/off and 1/0 words.
    const spellings = ['false', 'FALSE', 'False', 'no', 'No', 'off', 'OFF', '0']
    for (const [index, value] of spellings.entries()) {
      await writeSkillWithMeta(path.join(dir, `hidden-${index}`), `hidden-${index}`, [`user-invocable: ${value}`])
    }
    await writeSkillWithMeta(path.join(dir, 'yes'), 'yes', ['user-invocable: yes'])
    await writeSkillWithMeta(path.join(dir, 'on'), 'on', ['user-invocable: on'])
    await writeSkillWithMeta(path.join(dir, 'one'), 'one', ['user-invocable: 1'])

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['on', 'one', 'yes'])
  })
})

test('drops a skill whose `user-invocable` value is not a boolean', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    await writeSkill(path.join(dir, 'fine'), 'fine')
    // The official provider drops the whole skill rather than silently
    // permitting the surface; the picker must not offer what `/` cannot load.
    await writeSkillWithMeta(path.join(dir, 'bogus'), 'bogus', ['user-invocable: maybe'])

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['fine'])
  })
})

test('drops a skill carrying a legacy invocation key', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    await writeSkill(path.join(dir, 'fine'), 'fine')
    for (const [index, key] of ['userInvocable', 'modelInvocable', 'disableModelInvocation'].entries()) {
      const name = `legacy-${index}`
      await writeSkillWithMeta(path.join(dir, name), name, [`${key}: true`])
    }

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['fine'])
  })
})

test('`disable-model-invocation: true` keeps the skill user-invocable', async () => {
  await withTempHome(async ({ agentsHome }) => {
    const dir = path.join(agentsHome, 'skills')
    // Model-facing exclusion is a different surface: `/` must still offer it.
    await writeSkillWithMeta(path.join(dir, 'model-blocked'), 'model-blocked', ['disable-model-invocation: true'])

    assert.deepEqual((await scanSkills()).map((skill) => skill.name), ['model-blocked'])
  })
})

test('manager v1: filter by source and name, keep permitted duplicates, never rewrite state', async () => {
  await withTempHome(async ({ home, agentsHome, dshHome }) => {
    const user = path.join(dshHome, 'skills')
    const agent = path.join(agentsHome, 'skills')
    const cwd = path.join(home, 'project')
    await writeSkill(path.join(user, 'shared'), 'shared')
    await writeSkill(path.join(agent, 'shared'), 'shared', 'visible')
    await writeSkill(path.join(user, 'one'), 'one')
    await writeSkill(path.join(user, 'two'), 'two')
    await writeSkill(path.join(cwd, '.agents/skills', 'three'), 'three')
    await writeSkill(path.join(cwd, '.dsh/skills', 'four'), 'four')
    const suffix = await projectKeySuffix(cwd)
    const json = JSON.stringify({
      version: 1,
      sources: { dsh: false, [`project-agents:${suffix}`]: false },
      sourceSelections: { dsh: { rootPath: user, names: ['two'] } },
      disabledSkills: { [`project-dsh:${suffix}`]: ['four'] },
    })
    const dir = path.join(dshHome, 'skills-manager')
    await mkdir(dir)
    const file = path.join(dir, 'state.json')
    await writeFile(file, json)
    const { skills, hidden } = await scanCatalog(cwd)
    assert.deepEqual(skills.map(s => s.name), ['shared', 'two'])
    assert.equal(skills[0].description, 'visible')
    assert.deepEqual(hidden.sort(), ['four', 'one', 'three'])
    assert.equal(await readFile(file, 'utf8'), json)
    await writeFile(file, JSON.stringify({ version: 1, disabledSkills: { dsh: ['one'] } }))
    assert.deepEqual((await scanCatalog(cwd)).hidden, ['one'])
  })
})

test('missing, invalid or unknown manager state leaves ordinary skills intact', async () => {
  await withTempHome(async ({ dshHome }) => {
    const dir = path.join(dshHome, 'skills-manager')
    await mkdir(dir)
    await writeSkill(path.join(dshHome, 'skills/demo'), 'demo')
    for (const value of [undefined, 'broken', '{"version":2,"sources":{"dsh":false}}']) {
      if (value) await writeFile(path.join(dir, 'state.json'), value)
      assert.equal((await scanSkills())[0].name, 'demo')
      assert.deepEqual(await scanCatalog(undefined, true), { hidden: [] })
    }
  })
})
