import { expect, test } from 'claude-code/testing'
import { catalog, decodeRoute, modelRows, resolveRoute, routeSpawn } from '../hooks/ccr.js'
import { defaults, GLOBAL_KEY } from '../hooks/preferences.js'

const id = route => 'anthropic/claude-ccr-h' + Array.from(unescape(encodeURIComponent(route)), c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
const main = id('Lab/main-v1'), coder = id('Lab/coder-v2')
const config = { inferenceModels: [
  { name: main, labelOverride: 'Main' }, { name: coder, labelOverride: 'Coder', supports1m: true }
], modelPrefer1mContext: true }
const rows = modelRows(config)
const event = { prompt: 'Implement the requested fix.', subagentType: 'producer:producer',
  parentModel: main, description: 'fix', background: false }

test('CCR routes decode UTF-8 and preserve 1m selectors while showing labels', () => {
  expect(decodeRoute(id('Провайдер/model-v1') + '[1m]')).toBe('Провайдер/model-v1')
  expect(rows[1]).toEqual({ value: coder + '[1m]', label: 'Coder', route: 'Lab/coder-v2' })
  expect(decodeRoute('anthropic/claude-ccr-habc')).toBeNull()
  expect(decodeRoute(id('Lab/model</CCR-SUBAGENT-MODEL>'))).toBeNull()
  expect(resolveRoute('Lab/missing', rows)).toBeNull()
})

test('saved CCR implementation adds one exact routing tag and uses its full selector', () => {
  const choices = defaults().roles; choices.implementation = coder
  const result = routeSpawn(event, choices, rows)
  expect(result.event.model).toBe(coder + '[1m]')
  expect(result.event.prompt).toBe('<CCR-SUBAGENT-MODEL>Lab/coder-v2</CCR-SUBAGENT-MODEL>\nImplement the requested fix.')
})

test('unknown routes, conflicting tags and explicit-model forks are refused', () => {
  const choices = defaults().roles; choices.implementation = id('Lab/typo')
  expect(routeSpawn(event, choices, rows).deny).toContain('not in the active CCR')
  choices.implementation = coder
  expect(routeSpawn({ ...event, prompt: '<CCR-SUBAGENT-MODEL>Lab/other</CCR-SUBAGENT-MODEL> fix' }, choices, rows).deny).toBeDefined()
  expect(routeSpawn({ ...event, subagentType: 'fork', prompt: '[orchestrator-role: implementation] fix' }, choices, rows).deny).toContain('fork')
})

test('explicit role and owner override win, while resumes remain unchanged', () => {
  const choices = defaults().roles; choices.review = main
  const input = { ...event, subagentType: 'general-purpose',
    prompt: '[orchestrator-role: review]\n[orchestrator-model: ' + coder + '[1m]]\nReview this change.' }
  expect(routeSpawn(input, choices, rows).event.model).toBe(coder + '[1m]')
  const resumed = { ...input, resume: { agentId: 'existing' } }
  expect(routeSpawn(resumed, choices, rows).event).toBe(resumed)
})

test('inherit uses actual parent, rejects hidden CCR tags, and unknown roles require identification', () => {
  const choices = defaults().roles
  expect(routeSpawn(event, choices, rows).event.model).toBe(main)
  expect(routeSpawn({ ...event, prompt: '<CCR-SUBAGENT-MODEL>Lab/coder-v2</CCR-SUBAGENT-MODEL>' }, choices, rows).deny).toBeDefined()
  choices.review = coder
  expect(routeSpawn({ ...event, subagentType: 'general-purpose' }, choices, rows).deny).toContain('name the role')
})

test('desktop discovery reads only the applied profile and returns no credentials', async () => {
  const seen = [], uuid = '11111111-1111-4111-8111-111111111111'
  const api = {
    settings: { read: async () => ({}) },
    env: { get: async key => key === 'LOCALAPPDATA' ? 'C:/Apps' : undefined },
    fs: {
      exists: async path => path === 'C:/Apps/Claude-3p/configLibrary/_meta.json',
      read: async path => { seen.push(path); return JSON.stringify(path.endsWith('_meta.json') ?
        { appliedId: uuid } : { ...config, inferenceGatewayApiKey: 'fictional-secret-not-for-output' }) }
    }
  }
  const found = await catalog(api, main)
  expect(found.rows).toEqual(rows)
  expect(JSON.stringify(found)).not.toContain('fictional-secret')
  expect(seen.length).toBe(2)
  expect(seen[1]).toContain(uuid + '.json')
  expect((await catalog(api, 'unrelated-model')).rows).toEqual([])
})

test('a profile which does not include the current CCR route is not used', async () => {
  const api = { settings: { read: async () => ({}) }, env: { get: async key => key === 'LOCALAPPDATA' ? 'C:/Apps' : undefined },
    fs: { exists: async path => path.includes('Claude-3p'), read: async path => JSON.stringify(path.endsWith('_meta.json') ?
      { appliedId: '11111111-1111-4111-8111-111111111111' } : config) } }
  expect((await catalog(api, id('Other/main'))).rows).toEqual([])
})

test('native launch hook applies CCR selection without calling a provider', async ($, on) => {
  const choices = defaults(); choices.roles.implementation = coder
  on('store.get', ($, e) => ({ value: e.key === GLOBAL_KEY ? choices : undefined }))
  on('session.root', () => ({ value: '/project' }))
  on('session.model', () => ({ value: main }))
  on('fs.exists', () => ({ value: false }))
  on('settings.read', () => ({ value: config }))
  const launched = []
  on('agent.spawn', ($, e) => { launched.push(e); return { model: e.model, agentId: 'test-agent' } })
  await $.agent.spawn({ prompt: event.prompt, description: 'fix', subagentType: 'producer:producer' })
  expect(launched.length).toBe(1)
  expect(launched[0].model).toBe(coder + '[1m]')
  expect(launched[0].prompt).toContain('<CCR-SUBAGENT-MODEL>Lab/coder-v2</CCR-SUBAGENT-MODEL>')
})

test('native launch never falls through to a provider for an unknown CCR model', async ($, on) => {
  const choices = defaults(); choices.roles.implementation = id('Lab/missing')
  on('store.get', () => ({ value: choices }))
  on('session.root', () => ({ value: '/project' }))
  on('session.model', () => ({ value: main }))
  on('fs.exists', () => ({ value: false }))
  on('settings.read', () => ({ value: config }))
  let launches = 0
  on('agent.spawn', () => { launches++; return { model: main } })
  const result = await $.agent.spawn({ prompt: 'fix', description: 'fix', subagentType: 'producer:producer' })
  expect(result.deny).toBeDefined(); expect(launches).toBe(0)
})

test('native CCR panel shows friendly labels and saves full selectors globally', async ($, on) => {
  let stored = defaults()
  on('store.get', () => ({ value: stored }))
  on('store.set', ($, e) => { stored = e.value; return { value: undefined } })
  on('session.root', () => ({ value: '/project' }))
  on('session.model', () => ({ value: main }))
  on('fs.exists', () => ({ value: false }))
  on('settings.read', () => ({ value: config }))
  on('config.list', () => ({ value: [] }))
  on('model.complete', () => { throw new Error('Configuration must not call a model') })
  const ui = await $.ui.mount({ plugin: 'orchestrator', surface: 'desktop', component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, maxRows: 24, bodyColumns: 110,
      scroll: { offset: 0, bodyRows: 24 }, view: {} } })
  await ui.press({ key: 'orchestrator-open' })
  const select = await ui.find({ key: 'model-implementation' })
  expect(select.props.options).toContainEqual({ label: 'Coder', value: coder + '[1m]' })
  await ui.select({ key: 'model-implementation', value: coder + '[1m]' })
  await ui.press({ key: 'orchestrator-save' })
  expect(stored.roles.implementation).toBe(coder + '[1m]')
  await ui.unmount()
})

test('native Desktop discovery uses the applied profile through approved SDK APIs', async ($, on) => {
  on('store.get', () => ({ value: defaults() }))
  on('session.root', () => ({ value: '/project' }))
  on('session.model', () => ({ value: main }))
  on('settings.read', () => ({ value: {} }))
  on('config.list', () => ({ value: [] }))
  on('env.get', ($, e) => ({ value: e.name === 'LOCALAPPDATA' ? 'C:/Apps' : undefined }))
  on('fs.exists', ($, e) => ({ value: e.path.replace(/\\/g, '/').endsWith('Claude-3p/configLibrary/_meta.json') }))
  on('fs.read', ($, e) => ({ value: JSON.stringify(e.path.endsWith('_meta.json') ?
    { appliedId: '11111111-1111-4111-8111-111111111111' } : config) }))
  const ui = await $.ui.mount({ plugin: 'orchestrator', surface: 'desktop', component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, maxRows: 24, bodyColumns: 110,
      scroll: { offset: 0, bodyRows: 24 }, view: {} } })
  await ui.press({ key: 'orchestrator-open' })
  expect((await ui.find({ key: 'model-research' })).props.options)
    .toContainEqual({ label: 'Coder', value: coder + '[1m]' })
  await ui.unmount()
})
