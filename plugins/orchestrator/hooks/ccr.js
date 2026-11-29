// CCR's public gateway route IDs encode provider/model as UTF-8 hex, not credentials.
export function decodeRoute(id) {
  if (typeof id !== 'string') return null
  const match = /^(?:anthropic\/)?claude-ccr-h([a-f0-9]+)(?:\[1m\])?$/i.exec(id)
  if (!match || match[1].length % 2 || match[1].length > 4096) return null
  try {
    const route = decodeURIComponent(match[1].replace(/../g, byte => '%' + byte))
    return /^[^/<>\p{C}]+\/[^<>\p{C}]+$/u.test(route) ? route : null
  } catch { return null }
}

export function modelRows(config) {
  const rows = config?.modelPicker?.options ?? config?.inferenceModels ?? []
  if (!Array.isArray(rows)) return []
  const unique = new Map()
  for (const row of rows) {
    const name = row?.model ?? row?.name
    const route = decodeRoute(name)
    if (!route) continue
    const value = config.modelPrefer1mContext && row.supports1m && !name.endsWith('[1m]') ? name + '[1m]' : name
    const title = row.label ?? row.labelOverride ?? route
    unique.set(value, { value, route, label: typeof title === 'string' ? title : route })
  }
  return [...unique.values()]
}

export async function catalog($, current) {
  // Use effective host settings first; only selected model fields leave this function.
  try {
    const rows = modelRows(await $.settings.read())
    if (rows.length) return { rows, source: 'host' }
  } catch { /* Desktop deployments can keep their model list outside CLI settings. */ }
  const activeRoute = decodeRoute(current)
  if (!activeRoute) return { rows: [], source: 'none' }
  const local = await $.env.get('LOCALAPPDATA')
  const home = await $.env.get('HOME') ?? await $.env.get('USERPROFILE')
  const xdg = await $.env.get('XDG_CONFIG_HOME')
  const roots = local ? [local + '/Claude-3p', local + '/Claude', local + '/Claude Nest-3p'] :
    home ? [home + '/Library/Application Support/Claude', (xdg || home + '/.config') + '/Claude'] : []
  for (const root of roots) {
    const metaPath = root + '/configLibrary/_meta.json'
    if (!await $.fs.exists(metaPath)) continue
    let meta
    try { meta = JSON.parse(await $.fs.read(metaPath)) }
    catch { throw new Error('CCR: не удалось прочитать метаданные активного списка моделей.') }
    if (!/^[a-f0-9-]{36}$/i.test(meta.appliedId ?? '')) continue
    // Read only the applied profile, never backups, provider databases, logs or credentials stores.
    let config
    try { config = JSON.parse(await $.fs.read(root + '/configLibrary/' + meta.appliedId + '.json')) }
    catch { throw new Error('CCR: не удалось прочитать список моделей активного профиля.') }
    const rows = modelRows(config)
    if (rows.some(row => row.route === activeRoute)) return { rows, source: 'desktop-active-profile' }
  }
  return { rows: [], source: 'none' }
}

export function resolveRoute(choice, rows) {
  const decoded = decodeRoute(choice)
  const matches = rows.filter(row => row.value === choice || row.route === choice || (decoded && row.route === decoded))
  const routes = new Set(matches.map(row => row.route))
  return routes.size === 1 ? matches[0] : null
}

export function roleOf(event) {
  const match = /^\[orchestrator-role:\s*(implementation|research|review)\]\s*/.exec(event.prompt)
  if (match) return { role: match[1], prompt: event.prompt.slice(match[0].length) }
  const role = event.subagentType === 'producer:producer' ? 'implementation' :
    ['Explore', 'Plan'].includes(event.subagentType) ? 'research' : null
  return { role, prompt: event.prompt }
}

export function routeSpawn(event, choices, rows) {
  if (event.resume) return { event, status: 'resumed-unchanged' }
  const assignment = roleOf(event)
  const role = assignment.role
  let prompt = assignment.prompt
  if (!role) {
    if (['implementation', 'research', 'review'].some(r => choices[r] !== 'inherit')) {
      return { deny: 'Orchestrator: name the role with [orchestrator-role: implementation|research|review] at the start of the agent prompt.' }
    }
    return { event }
  }
  const override = /^\[orchestrator-model: (.+)\]\s*/.exec(prompt)
  const choice = override ? override[1] : choices[role]
  if (override) prompt = prompt.slice(override[0].length)
  if (choice === 'inherit') {
    // A pre-existing CCR tag would defeat actual inheritance.
    if (/<CCR-SUBAGENT-MODEL>/i.test(prompt)) return { deny: 'Orchestrator: remove the explicit CCR tag for an inherited role.' }
    return { event: { ...event, prompt, model: event.parentModel }, role, status: 'inherit' }
  }
  if (event.fork || event.subagentType === 'fork') return { deny: 'Orchestrator: a fork inherits its parent; use a normal agent for an explicitly selected role model.' }
  const target = resolveRoute(choice, rows)
  if (!target) {
    if (/claude-ccr-/i.test(choice) || (rows.length && /[\/,]/.test(choice))) return { deny: 'Orchestrator: the selected route is not in the active CCR model list. Refresh Models; no substitute was launched.' }
    // Preserve ordinary Claude aliases when CCR is not selected.
    return { event: { ...event, prompt, model: choice }, role, status: 'host-selector' }
  }
  if (/<\/?CCR-SUBAGENT-MODEL>/i.test(prompt)) {
    return { deny: 'Orchestrator: remove the manually supplied CCR tag; the plugin applies the saved role route.' }
  }
  return { event: { ...event, model: target.value,
    prompt: '<CCR-SUBAGENT-MODEL>' + target.route + '</CCR-SUBAGENT-MODEL>\n' + prompt },
    role, target, status: 'ccr-assigned' }
}
