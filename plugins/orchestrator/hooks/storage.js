import { CONFIG_NAME, GLOBAL_KEY, defaults, parse, validate } from './preferences.js'
import { catalog, decodeRoute, resolveRoute } from './ccr.js'

export async function projectPath($) {
  const root = (await $.session.root()).replace(/[\\/]+$/, '')
  if (!root) throw new Error('Не удалось определить корень проекта.')
  return root + '/' + CONFIG_NAME
}

export async function projectText($, path) {
  return await $.fs.exists(path) ? await $.fs.read(path) : null
}

export async function globalConfig($) {
  const value = await $.store.get(GLOBAL_KEY)
  return value === undefined ? defaults() : validate(value)
}

export async function effective($) {
  try {
    const path = await projectPath($)
    const text = await projectText($, path)
    if (text !== null) return { config: parse(text), source: 'project', path }
    return { config: await globalConfig($), source: 'global', path }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Не удалось прочитать настройки.' }
  }
}

export async function editor($, scope = 'global') {
  const path = await projectPath($)
  const original = await projectText($, path)
  // Malformed project overrides remain visible errors; never silently replace them.
  const project = original === null ? null : parse(original)
  const global = await globalConfig($)
  const current = await $.session.model()
  const ccr = await catalog($, current)
  let offered = []
  try {
    const rows = await $.config.list()
    offered = rows.filter(row => row.provider?.plugin === 'engine' && /^model$/i.test(row.key))
      .flatMap(row => row.kind === 'choice' ? (row.options ?? []) : [])
      .filter(value => typeof value === 'string' && value.length > 0)
  } catch { /* A model catalog is optional; exact selectors can be entered once. */ }
  const config = scope === 'project' ? (project ?? global) : global
  if (ccr.rows.length) offered = ccr.rows.map(row => row.value)
  return { scope, path, original, globalOriginal: JSON.stringify(global), hasProject: project !== null,
    config: validate(config), current, offered, ccrRows: ccr.rows, message: '', custom: {} }
}

export async function save($, draft) {
  const config = validate(draft.config)
  if (Object.values(config.roles).some(value => decodeRoute(value))) {
    const current = await $.session.model()
    const ccr = await catalog($, current)
    for (const value of Object.values(config.roles)) {
      if (decodeRoute(value) && !resolveRoute(value, ccr.rows)) throw new Error('Выбранная модель отсутствует в активном списке CCR. Обновите панель.')
    }
  }
  if (await projectPath($) !== draft.path) throw new Error('Проект изменился. Откройте панель заново.')
  if (draft.scope === 'global') {
    const actual = await globalConfig($)
    if (JSON.stringify(actual) !== draft.globalOriginal) {
      throw new Error('Общие настройки изменились в другом чате. Откройте панель заново.')
    }
    await $.store.set(GLOBAL_KEY, config)
  } else {
    if (await projectText($, draft.path) !== draft.original) {
      throw new Error('Настройки проекта изменились. Откройте панель заново.')
    }
    await $.fs.write(draft.path, JSON.stringify(config, null, 2) + '\n')
  }
  return config
}
