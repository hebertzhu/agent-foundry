// Shared by the HTTP validators and the offline studio. No browser or Node dependencies.
export const classicMeasures = Object.freeze(['sum', 'avg', 'count', 'min', 'max', 'distinct'])
export const measures = Object.freeze([
  ...classicMeasures,
  'median',
  'q1',
  'q3',
  'stdev',
  'valid',
  'missing',
  'ratio',
  'share',
])
export const predicates = Object.freeze([
  'ne',
  'eq',
  'contains',
  'notContains',
  'startsWith',
  'notStartsWith',
  'gt',
  'ge',
  'lt',
  'le',
  'present',
  'empty',
])
export const countMeasure = (op) => ['count', 'distinct', 'valid', 'missing'].includes(op)
export const validDecimals = (n) => Number.isInteger(n) && n >= 0 && n <= 6
export const extendedView = (v) =>
  v.decimals != null ||
  !classicMeasures.includes(v.op) ||
  v.filters.some((f) => ['startsWith', 'notStartsWith'].includes(f.test))
