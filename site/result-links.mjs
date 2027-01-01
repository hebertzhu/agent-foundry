import scores from '../records/4/comparisons.json' with { type: 'json' }

export const selections = Object.entries(scores).flatMap(([key, batch]) =>
  ['flash-high', 'flash-off'].flatMap((level) =>
    ['codex', 'astra'].filter((other) => batch[other] && batch[level]).map((other) => [key, level, other]),
  ),
)

export const comparePath = (ids) => '?compare=' + ids.join('.') + '#compare'
export const issuePath = (id) => '?issue=' + id + '#repairs'
export const siteURL = (cn, path) => 'https://hebertzhu.github.io/arcbolt/' + (cn ? 'zh/' : '') + path
