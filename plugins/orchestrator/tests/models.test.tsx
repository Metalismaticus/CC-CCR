import { expect, test } from 'claude-code/testing'
import { defaults, GLOBAL_KEY, validate, contextFor } from '../hooks/preferences.js'
import { editor, effective, save } from '../hooks/storage.js'

const BAND = { component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 24,
  bodyColumns: 110, scroll: { offset: 0, bodyRows: 24 }, view: {} } } as const

function fixture($, on) {
  const files = new Map<string, string>(), stored = new Map<string, unknown>()
  const state = { root: '/projects/one', session: 'chat-1', modelCalls: 0, writes: 0 }
  on('session.root', () => ({ value: state.root }))
  on('session.id', () => ({ value: state.session }))
  on('session.model', () => ({ value: 'provider/current' }))
  on('config.list', () => ({ value: [] }))
  const canonical = path => path.replace(/\\/g, '/').replace(/^[A-Za-z]:/, '')
  on('fs.exists', ($, e) => ({ value: files.has(canonical(e.path)) }))
  on('fs.read', ($, e) => ({ value: files.get(canonical(e.path)) }))
  on('fs.write', ($, e) => { state.writes++; files.set(canonical(e.path), e.text); return { value: undefined } })
  on('store.get', ($, e) => ({ value: stored.get(e.key) }))
  on('store.set', ($, e) => { stored.set(e.key, e.value); return { value: undefined } })
  on('model.complete', () => { state.modelCalls++; throw new Error('Settings must not call a model') })
  // Pure storage checks use a fake API; native UI tests below exercise the actual hook runner.
  const api = {
    session: { root: async () => state.root, model: async () => 'provider/current' },
    fs: { exists: async p => files.has(p), read: async p => files.get(p),
      write: async (p, text) => { state.writes++; files.set(p, text) } },
    store: { get: async key => stored.get(key), set: async (key, value) => { stored.set(key, value) } },
    config: { list: async () => [] }
  }
  const invoke = async fn => fn(api)
  return { files, state, invoke, stored }
}

test('global choices persist across chats and projects without creating project files', async ($, on) => {
  const { state, invoke } = fixture($, on)
  const draft = await invoke(api => editor(api))
  draft.config.roles.implementation = 'provider/coder'
  await invoke(api => save(api, draft))
  state.root = '/projects/two'; state.session = 'chat-2'
  expect((await invoke(api => effective(api))).config.roles.implementation).toBe('provider/coder')
  expect((await invoke(api => effective(api))).source).toBe('global')
  expect(state.writes).toBe(0)
  expect(state.modelCalls).toBe(0)
})

test('existing project choices win over globals and are preserved by a global save', async ($, on) => {
  const { files, invoke } = fixture($, on)
  const config = defaults(); config.roles.research = 'project/research'
  const path = '/projects/one/.claude/orchestrator-models.local.json'
  const text = JSON.stringify(config); files.set(path, text)
  const draft = await invoke(api => editor(api))
  expect(draft.hasProject).toBe(true)
  draft.config.roles.research = 'global/research'; await invoke(api => save(api, draft))
  expect((await invoke(api => effective(api))).config.roles.research).toBe('project/research')
  expect(files.get(path)).toBe(text)
})

test('project save stays local and global choices still serve other projects', async ($, on) => {
  const { state, invoke } = fixture($, on)
  const draft = await invoke(api => editor(api, 'project')); draft.config.roles.review = 'project/review'
  await invoke(api => save(api, draft))
  expect((await invoke(api => effective(api))).config.roles.review).toBe('project/review')
  state.root = '/projects/other'
  expect((await invoke(api => effective(api))).config.roles.review).toBe('inherit')
})

test('invalid settings and stale drafts do not overwrite files or silently inherit', async ($, on) => {
  const { files, invoke } = fixture($, on)
  const draft = await invoke(api => editor(api, 'project'))
  files.set(draft.path, '{broken')
  expect((await invoke(api => effective(api))).error).toBeDefined()
  await expect(invoke(api => save(api, draft))).rejects.toThrow()
  expect(files.get(draft.path)).toBe('{broken')
  const global = defaults(); global.roles.main = 'https://example.invalid'
  expect(() => validate(global)).toThrow()
})

test('stale global drafts cannot undo another chat save', async ($, on) => {
  const { invoke } = fixture($, on)
  const a = await invoke(api => editor(api)), b = await invoke(api => editor(api))
  a.config.roles.research = 'first/research'; await invoke(api => save(api, a))
  b.config.roles.research = 'stale/research'
  await expect(invoke(api => save(api, b))).rejects.toThrow()
  expect((await invoke(api => effective(api))).config.roles.research).toBe('first/research')
})

for (const surface of ['desktop', 'terminal', 'vscode'] as const) {
  test(`${surface}: open, edit, cancel and save use native UI without model calls`, async ($, on) => {
    const { state, invoke } = fixture($, on)
    const ui = await $.ui.mount({ plugin: 'orchestrator', surface, ...BAND })
    await ui.press({ key: 'orchestrator-open' })
    expect((await ui.find({ key: 'orchestrator-scope' })).props.value).toBe('global')
    await ui.select({ key: 'model-implementation', value: '__enter_selector__' })
    await ui.input({ key: 'id-implementation', text: 'provider/coder' })
    await ui.press({ key: 'orchestrator-cancel' })
    expect((await invoke(api => effective(api))).config.roles.implementation).toBe('inherit')
    await ui.press({ key: 'orchestrator-open' })
    await ui.select({ key: 'model-implementation', value: '__enter_selector__' })
    await ui.input({ key: 'id-implementation', text: 'provider/coder' })
    await ui.press({ key: 'orchestrator-save' })
    expect((await invoke(api => effective(api))).config.roles.implementation).toBe('provider/coder')
    expect(await ui.find({ type: 'Text', text: /Сохранено для всех проектов/ })).toBeDefined()
    await ui.press({ key: 'orchestrator-save' })
    expect(await ui.find({ type: 'Text', text: /Сохранено для всех проектов/ })).toBeDefined()
    expect(state.writes).toBe(0); expect(state.modelCalls).toBe(0)
    await ui.press({ key: 'orchestrator-cancel' }); await ui.unmount()
  })
}

test('the namespaced command opens the panel without forwarding a skill to the model', async ($, on) => {
  const { state, invoke } = fixture($, on)
  let forwarded = 0
  on('command.run', () => { forwarded++; return { text: 'unexpected model skill' } })
  const result = await $.command.run({ command: 'orchestrator:models', args: '' })
  expect(result.text).toContain('Вызова ИИ нет')
  expect(forwarded).toBe(0); expect(state.modelCalls).toBe(0)
})

test('a failed native save shows an error and preserves the draft for retry', async ($, on) => {
  const { stored } = fixture($, on)
  const ui = await $.ui.mount({ plugin: 'orchestrator', surface: 'desktop', ...BAND })
  await ui.press({ key: 'orchestrator-open' })
  const changed = defaults(); changed.roles.review = 'other/review'
  stored.set(GLOBAL_KEY, changed)
  await ui.press({ key: 'orchestrator-save' })
  expect(await ui.find({ type: 'Text', text: /Не сохранено:/ })).toBeDefined()
  expect(stored.get(GLOBAL_KEY)).toEqual(changed)
  expect((await ui.find({ key: 'model-review' })).props.value).toBe('inherit')
  await ui.unmount()
})

test('preferences are attached once, again after a change or a new chat, never as a model call', async ($, on) => {
  const { state, invoke } = fixture($, on)
  const contexts = []
  on('prompt.submit', ($, e) => { contexts.push(e.context ?? []); return { text: e.text, context: e.context } })
  await $.prompt.submit({ text: 'first' })
  await $.prompt.submit({ text: 'second' })
  const draft = await invoke(api => editor(api)); draft.config.roles.research = 'provider/research'; await invoke(api => save(api, draft))
  await $.prompt.submit({ text: 'third' })
  state.session = 'chat-2'; await $.prompt.submit({ text: 'fourth' })
  expect(contexts.map(c => c.length)).toEqual([1, 0, 1, 1])
  expect(contexts[2][0]).toContain('provider/research')
  expect(state.modelCalls).toBe(0)
})

test('reported choices are not asserted as applied models', () => {
  expect(contextFor({ config: defaults(), source: 'global' })).toContain('not runtime proof')
})

test('native project save writes only its override and keeps global defaults intact', async ($, on) => {
  const { files, stored } = fixture($, on)
  const ui = await $.ui.mount({ plugin: 'orchestrator', surface: 'desktop', ...BAND })
  await ui.press({ key: 'orchestrator-open' })
  await ui.select({ key: 'orchestrator-scope', value: 'project' })
  await ui.select({ key: 'model-research', value: '__enter_selector__' })
  await ui.input({ key: 'id-research', text: 'project/researcher' })
  await ui.press({ key: 'orchestrator-save' })
  expect([...files.keys()]).toEqual(['/projects/one/.claude/orchestrator-models.local.json'])
  expect(JSON.parse(files.get('/projects/one/.claude/orchestrator-models.local.json')).roles.research).toBe('project/researcher')
  expect(stored.has(GLOBAL_KEY)).toBe(false)
  await ui.press({ key: 'orchestrator-cancel' }); await ui.unmount()
})

test('a rejected prompt does not consume the next turn model-preferences note', async ($, on) => {
  fixture($, on)
  const contexts = []; let rejected = false
  on('prompt.submit', ($, e) => {
    contexts.push(e.context ?? [])
    if (!rejected) { rejected = true; return { drop: 'test rejection' } }
    return { text: e.text, context: e.context }
  })
  await $.prompt.submit({ text: 'rejected' })
  await $.prompt.submit({ text: 'accepted' })
  await $.prompt.submit({ text: 'unchanged' })
  expect(contexts.map(c => c.length)).toEqual([1, 1, 0])
})
