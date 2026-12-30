// Shared executable example used by the static tour and the local Git exercise.
export function original(holder, queue) {
  return { holder, queue }
}

export function quick(holder, queue) {
  return { holder: null, queue }
}

export function firstTry(holder, queue) {
  const [next, ...rest] = queue
  return { holder: next ?? null, queue: rest }
}

export function fixed(holder, queue) {
  const [next, ...rest] = new Set(queue)
  return { holder: next ?? null, queue: rest }
}

export function evaluate(release) {
  const first = release('Lin', ['Mia', 'Noah'])
  const duplicate = release('Lin', ['Mia', 'Mia', 'Noah'])
  const empty = release('Lin', [])
  return [
    first.holder === 'Mia' && first.queue.join(',') === 'Noah',
    duplicate.holder === 'Mia' && duplicate.queue.join(',') === 'Noah',
    empty.holder === null && empty.queue.length === 0,
  ]
}

export function source(fn) {
  return 'export ' + String(fn).replace('function ' + fn.name, 'function release') + '\n'
}
