import { cleanMethod } from '../src/methods.mjs'
import { api, local } from './storage.mjs'
import { localGet, localSet } from './ui.mjs'
import { id, t, requireThat } from './common.mjs'
function browserMethods() {
  const raw = localGet('recipes', [])
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    try {
      const body = cleanMethod(item)
      if (!/^[a-f0-9-]{36}$/.test(item.id)) return []
      return [{ ...body, id: item.id }]
    } catch {
      return []
    }
  })
}
export function loadMethods(s, rows = local ? s.info.methods || [] : browserMethods()) {
  s.recipes = rows.filter((item) => ['arcbolt.recipe/1', 'arcbolt.recipe/2'].includes(item.schema))
  s.prompts = Object.fromEntries(rows.filter((x) => x.schema === 'arcbolt.prompt/1').map((p) => [p.id, p]))
  s.teams = rows.filter((x) => x.schema === 'arcbolt.team/1')
}
export async function addMethod(s, raw) {
  const v = cleanMethod(raw)
  if (local) {
    const item = await api('method-add', v)
    s.info.methods = [item, ...(s.info.methods || []).filter((x) => x.id !== item.id)]
    loadMethods(s)
    return item
  }
  const item = { ...v, id: id() }
  const list = [item, ...browserMethods()]
  requireThat(localSet('recipes', list), t('Could not save in this browser.', '此浏览器无法保存模板。'))
  loadMethods(s, list)
  return item
}
export async function removeMethod(s, id) {
  if (local) {
    await api('method-remove', { id })
    s.info.methods = s.info.methods.filter((x) => x.id !== id)
    loadMethods(s)
  } else {
    const rows = browserMethods().filter((x) => x.id !== id)
    requireThat(localSet('recipes', rows), t('Could not save changes.', '无法保存更改。'))
    loadMethods(s, rows)
  }
}
