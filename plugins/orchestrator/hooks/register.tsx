import { ROLES, LABELS, contextFor } from './preferences.js'
import { editor, effective, save } from './storage.js'

// Each loaded session owns its draft; only an explicit Save writes shared preferences.
let draft = null
let error = ''
let lastContext = ''

async function open($, scope = 'global') {
  try { draft = await editor($, scope); error = '' }
  catch (failure) { draft = null; error = failure.message }
  $.ui.invalidate('ui.render')
}

async function handleCommand($) {
  await open($)
  return { text: error || 'Настройки моделей открыты над полем ввода. Вызова ИИ нет.' }
}

export function register(on) {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'orchestrator-models', description: 'Настроить модели без вызова ИИ' })
    return next(e)
  }).catch(($, e, next) => next(e))

  on('session.end', ($, e, next) => {
    draft = null; error = ''; lastContext = ''
    return next(e)
  })
  on('session.compact', ($, e, next) => { lastContext = ''; return next(e) })

  // Preserve the familiar skill command, but an empty invocation opens native UI without a model turn.
  on('command.run', { command: 'orchestrator-models' }, $ => handleCommand($))
    .catch(() => ({ text: 'Не удалось открыть настройки моделей. Ничего не изменено.' }))
  on('command.run', { command: 'orchestrator:models' }, ($, e, next) =>
    e.args.trim() ? next(e) : handleCommand($))
    .catch(() => ({ text: 'Не удалось открыть настройки моделей. Ничего не изменено.' }))

  on('prompt.submit', async ($, e, next) => {
    const settings = await effective($)
    const session = await $.session.id()
    const context = contextFor(settings)
    const signature = session + ':' + context
    if (signature === lastContext) return next(e)
    // Do not trigger a request: attach only to the user's already requested turn.
    const result = await next({ ...e, context: [...(e.context ?? []), context] })
    if (!result.drop) lastContext = signature
    return result
  }).catch(($, e, next) => next.called ? { drop: 'Orchestrator: prompt submission failed; not repeated.' } :
    next({ ...e, context: [...(e.context ?? []),
      'Orchestrator model settings could not be read. Do not silently reset configured model choices.'] }))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e).catch(() => undefined)
    if (e.props.hasSurvey) return below
    const { Box, Text, Button, Select, Input } = $.ui.resolve(e)
    const redraw = () => $.ui.invalidate('ui.render')
    const close = () => { draft = null; error = ''; redraw() }
    if (!draft) return <Box flexDirection="column">
      <Box flexDirection="row" gap={1}>
        <Button key="orchestrator-open" label="Модели" onPress={() => open($)} />
        {error && <Text color="error">{error}</Text>}
      </Box>{below}
    </Box>
    const selected = draft
    const choose = (role, value) => { selected.config.roles[role] = value; selected.message = ''; redraw() }
    const persist = async () => {
      try {
        await save($, selected)
        const scope = selected.scope
        await open($, scope)
        if (draft) draft.message = scope === 'global' ? 'Сохранено для всех проектов на этом компьютере.' : 'Сохранено только для этого проекта.'
      } catch (failure) { selected.message = failure.message }
      redraw()
    }
    const values = [...new Set(['inherit', ...selected.offered, ...Object.values(selected.config.roles)])]
    let customValue = '__enter_selector__'
    while (values.includes(customValue)) customValue += '_'
    const options = values
      .map(value => ({ value, label: value === 'inherit' ? 'Текущая модель чата (inherit)' : value }))
    options.push({ value: customValue, label: 'Указать другой ID / алиас…' })
    return <Box flexDirection="column" gap={1}>
      <Text bold>Модели Orchestrator</Text>
      <Select key="orchestrator-scope" label="Сохранить для" value={selected.scope}
        options={[{ value: 'global', label: 'Всех проектов' }, { value: 'project', label: 'Только этого проекта' }]}
        onSelect={scope => open($, scope)} />
      <Text>Сейчас в чате: {selected.current}</Text>
      {selected.hasProject && <Text color="warning">В этом проекте есть отдельные настройки: они важнее общих.</Text>}
      {selected.offered.length === 0 && <Text dimColor>Приложение не предоставило список моделей. Укажите нужные ID / алиасы один раз.</Text>}
      {ROLES.map((role, index) => <Box key={role} flexDirection="column">
        <Select key={'model-' + role} label={LABELS[index]} value={selected.custom[role] ? customValue : selected.config.roles[role]}
          options={options} onSelect={value => {
            selected.custom[role] = value === customValue
            if (!selected.custom[role]) choose(role, value)
            redraw()
          }} />
        {selected.custom[role] && <Input key={'id-' + role} label="ID / алиас" value={selected.config.roles[role]}
          onInput={value => choose(role, value)} onSubmit={value => choose(role, value)} />}
      </Box>)}
      <Text dimColor>Сохраняется выбор ролей. Основную модель переключает меню приложения; модель помощника подтверждается при рабочем запуске.</Text>
      <Box flexDirection="row" gap={1}>
        <Button key="orchestrator-all" label="Основную для всех" onPress={() => {
          for (const role of ROLES) selected.config.roles[role] = selected.config.roles.main
          selected.custom = {}; redraw()
        }} />
        <Button key="orchestrator-save" label="Сохранить" onPress={persist} />
        <Button key="orchestrator-cancel" label="Закрыть без сохранения" onPress={close} />
      </Box>
      {selected.message && <Text>{selected.message}</Text>}
      {below}
    </Box>
  }).catch(($, e, next) => next(e))
}
