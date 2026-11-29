export const ROLES = ['main', 'implementation', 'research', 'review']
export const LABELS = ['Основная работа', 'Реализация', 'Исследование', 'Ревью']
export const GLOBAL_KEY = 'model-defaults-v1'
export const CONFIG_NAME = '.claude/orchestrator-models.local.json'

export function defaults() {
  return { schema_version: 1, roles: Object.fromEntries(ROLES.map(role => [role, 'inherit'])) }
}

export function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).sort().join() !== 'roles,schema_version' || data.schema_version !== 1 ||
      !data.roles || Object.keys(data.roles).sort().join() !== [...ROLES].sort().join()) {
    throw new Error('Некорректный формат настроек моделей. Существующие значения не сброшены.')
  }
  for (const model of Object.values(data.roles)) {
    if (typeof model !== 'string' || !model.length || model.length > 512 || model.trim() !== model ||
        /\p{C}/u.test(model) || /(?:^sk-(?:ant-api|proj)-|^gh[pousr]_|^github_pat_|^AKIA[A-Z0-9]{16}$|PRIVATE.KEY|https?:\/\/)/i.test(model)) {
      throw new Error('Нужен точный ID/алиас модели или inherit, без пробелов по краям, адресов и ключей.')
    }
  }
  return { schema_version: 1, roles: Object.fromEntries(ROLES.map(role => [role, data.roles[role]])) }
}

export function parse(text) {
  let data
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')) }
  catch { throw new Error('Файл настроек содержит некорректный JSON. Он не изменён.') }
  return validate(data)
}

export function contextFor(settings) {
  if (settings.error) return 'Orchestrator model configuration error: ' + settings.error +
    ' Do not silently substitute models or overwrite settings; report the configuration blocker.'
  return 'Orchestrator saved model preferences (' + settings.source + '): ' +
    JSON.stringify(settings.config.roles) + '. Reuse without a setup interview. Explicit task choices ' +
    'take priority. These are requested selectors, not runtime proof. Follow model binding rules; ' +
    'inherit follows the actual main model. Native agent.spawn applies saved choices. Start each delegated ' +
    'prompt with [orchestrator-role: implementation], [orchestrator-role: research], or [orchestrator-role: review]. ' +
    'Only for an explicit owner task override add [orchestrator-model: exact-selector] after that role marker. ' +
    'Do not insert CCR tags yourself. Do not use fork for a different model. Never change provider routes or run probe agents.'
}
