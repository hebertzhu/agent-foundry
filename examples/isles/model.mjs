function checkedId(value) {
  if (
    typeof value !== 'string' ||
    !value ||
    value.length > 48 ||
    /[^A-Za-z0-9_-]/.test(value) ||
    value === 'prototype' ||
    Object.hasOwn(Object.prototype, value)
  ) {
    throw Error('Invalid ID')
  }
  return value
}

function text(value = '') {
  if (typeof value !== 'string') throw Error('Expected text')
  return value.trim()
}

function bounded(value, min, max) {
  const result = text(value)
  const length = [...result].length
  if (length < min || length > max) throw Error('Invalid text length')
  return result
}

function postTags(values = []) {
  if (!Array.isArray(values)) throw Error('Invalid tags')
  if (values.length > 32) throw Error('Too many tags')
  const tags = new Set()
  for (const value of values) tags.add(bounded(text(value).replace(/^#+/, ''), 1, 24))
  if (tags.size > 5) throw Error('Too many tags')
  return [...tags]
}

function newFields(posts, meta) {
  const id = checkedId(meta?.id)
  const stamp = meta.stamp
  if (!Number.isSafeInteger(stamp) || stamp < 0) {
    throw Error('Invalid stamp')
  }
  if (posts.some((post) => post.id === id || post.replies.some((reply) => reply.id === id))) {
    throw Error('Duplicate ID')
  }
  return { id, stamp }
}

function member(people, actor) {
  return Object.hasOwn(people, actor) ? people[actor] : { likes: [], saves: [], follows: [] }
}

function toggle(ids, id) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]
}

function validImage(image) {
  if (image.length > 540000) return false
  const match = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+)(={0,2})$/.exec(image)
  if (!match) return false
  const remainder = match[1].length % 4
  return match[2] ? remainder + match[2].length === 4 : remainder !== 1
}

export function apply(state, actor, event, meta) {
  checkedId(actor)
  const { posts, people } = state
  const type = event?.type

  if (type === 'create') {
    if (posts.length >= 500) throw Error('Post limit')
    const { kind } = event
    if (kind !== 'photo' && kind !== 'note') throw Error('Invalid post kind')
    const photo = kind === 'photo'
    const { id, stamp } = newFields(posts, meta)
    const title = bounded(event.title, photo ? 1 : 0, 60)
    const body = photo ? bounded(event.body, 0, 1000) : bounded(event.body, 1, 280)
    const tags = postTags(event.tags)
    const image = photo ? text(event.image) : ''
    const alt = photo ? bounded(event.alt, 1, 160) : ''
    if (photo && !validImage(image)) throw Error('Invalid photo image')
    const post = { id, author: actor, kind, title, body, tags, image, alt, stamp, hearts: 0, replies: [] }
    return { ...state, posts: [post, ...posts] }
  }

  if (!['reply', 'like', 'save', 'follow', 'remove'].includes(type)) throw Error('Unknown event')
  const id = checkedId(event.id)
  if (type === 'follow') {
    const current = member(people, actor)
    if (id === actor || (!current.follows.includes(id) && !posts.some((post) => post.author === id)))
      throw Error('Invalid follow target')
    return { ...state, people: { ...people, [actor]: { ...current, follows: toggle(current.follows, id) } } }
  }

  const post = posts.find((post) => post.id === id)
  if (!post) throw Error('Unknown post')
  const updatePost = (updated) => posts.map((item) => (item === post ? updated : item))

  if (type === 'reply') {
    if (post.replies.length >= 200) throw Error('Reply limit')
    const { id: replyId, stamp } = newFields(posts, meta)
    const reply = { id: replyId, author: actor, body: bounded(event.body, 1, 280), stamp }
    return { ...state, posts: updatePost({ ...post, replies: [...post.replies, reply] }) }
  }

  if (type === 'remove') {
    if (post.author !== actor) throw Error('Only the owner can remove a post')
    const remainingPeople = Object.fromEntries(
      Object.entries(people).map(([key, current]) => [
        key,
        {
          ...current,
          likes: current.likes.filter((value) => value !== id),
          saves: current.saves.filter((value) => value !== id),
        },
      ]),
    )
    return { ...state, posts: posts.filter((item) => item !== post), people: remainingPeople }
  }

  const current = member(people, actor)
  const list = type === 'like' ? 'likes' : 'saves'
  const updated = { ...current, [list]: toggle(current[list], id) }
  const updatedPeople = { ...people, [actor]: updated }
  if (type === 'save') return { ...state, people: updatedPeople }
  const hearts = Math.max(0, post.hearts + (current.likes.includes(id) ? -1 : 1))
  return { ...state, posts: updatePost({ ...post, hearts }), people: updatedPeople }
}

function normalize(value) {
  return value.normalize('NFKC').toLowerCase()
}

export function stream(state, actor, options = {}) {
  checkedId(actor)
  const { tab = 'photo', query, order } = options
  if (!['photo', 'note', 'saved', 'mine', 'following', 'all'].includes(tab)) throw Error('Invalid tab')
  const current = member(state.people, actor)
  const needle = normalize(text(query)).replace(/^#+/, '').trim()
  return state.posts
    .filter((post) => {
      const inTab =
        tab === 'all' ||
        tab === post.kind ||
        (tab === 'saved' && current.saves.includes(post.id)) ||
        (tab === 'mine' && post.author === actor) ||
        (tab === 'following' && current.follows.includes(post.author))
      return (
        inTab &&
        (!needle ||
          [post.title, post.body, ...post.tags, post.author].some((value) =>
            normalize(value).includes(needle),
          ))
      )
    })
    .sort(
      (a, b) =>
        (order === 'popular' ? b.hearts - a.hearts : 0) ||
        (a.stamp < b.stamp ? 1 : a.stamp > b.stamp ? -1 : 0),
    )
}
