import { apply as change } from './model.mjs'

export const authors = {
  kite: ['初夏', 'Kite'],
  north: ['沈舟', 'Rowan'],
  maya: ['玛雅', 'Maya'],
  echo: ['海盐', 'Echo'],
  kami: ['阿澄', 'Kami'],
  loon: ['闻溪', 'Wen'],
  lee: ['李未', 'Lee'],
}
const stories = [
  [
    'port',
    'kite',
    '去有灯塔的地方',
    'The way to the lighthouse',
    '从码头走到白塔要二十分钟。快到的时候记得回头，能看到两道颜色不一样的海。',
    'It takes twenty minutes from the pier. Look back before you reach the tower, where two colors of water meet.',
    '灯塔 海岸',
    'lighthouse coast',
    283,
  ],
  [
    'train',
    'north',
    '列车开过夏天',
    'Summer by rail',
    '最后一班慢车只有两节车厢。它过桥时，田里的白鸟全飞起来了。',
    'The last local has just two cars. Crossing the bridge, it lifts a field of white birds into the air.',
    '慢车 山野',
    'rail hills',
    156,
  ],
  [
    'oranges',
    'maya',
    '窗边的橘子汽水',
    'Citrus by the window',
    '小店只在下午开，桌子对着港口。橙子是老板从自家院子摘的。',
    'Open in the afternoon, with a table facing the port and oranges from the garden.',
    '小店 夏天',
    'cafe summer',
    196,
  ],
  [
    'lake',
    'echo',
    '雪线以下，湖水以上',
    'Below the snowline',
    '清晨的第一艘小船。山顶的积雪还没有化，一路都能听见冰水落进湖里。',
    'The first boat at dawn. You can hear meltwater falling into the lake.',
    '雪山 划船',
    'lake peaks',
    324,
  ],
  [
    'town',
    'kami',
    '在海边迷一次路',
    'Lost in a seaside town',
    '关掉地图，沿着石阶往下走。穿过蓝色门洞的那一刻，海突然出现在面前。',
    'I put the map away and followed the steps. Through the blue arch the whole sea appeared.',
    '小城 散步',
    'town coast',
    172,
  ],
  [
    'whale',
    'loon',
    '看见鲸的那天',
    'Whale watch',
    '等了一个下午，看见一面黑色的尾巴，几秒后只剩一条白色的线。',
    'After an afternoon of waiting, a black tail and a line of white foam.',
    '观鲸 海岸',
    'whales sea',
    412,
  ],
  [
    'pines',
    'lee',
    '松林最后一公里',
    'The last mile',
    '树林里有很多脚印，只有一行通向那间亮着灯的小屋。',
    'There were tracks in every direction and just one set leading up to the lit cabin.',
    '山野 夜宿',
    'hills camp',
    106,
  ],
  [
    'sails',
    'north',
    '粉色的晚潮',
    'Last light',
    '风停后，帆船在同一片晚霞里静静待了很久。',
    'After the wind dropped, the boats lingered in the evening light.',
    '海岸 傍晚',
    'coast dusk',
    272,
  ],
  [
    'valley',
    'kite',
    '沿山路去看花',
    'Wildflower walk',
    '不用走到最高处，半山腰的野花已经开成了一片。',
    'No need to reach the top. Wildflowers fill the hillside halfway up.',
    '山野 徒步',
    'hills hiking',
    86,
  ],
  [
    'moon',
    'echo',
    '月亮升起来之前',
    'Just before moonrise',
    '坐在最靠外的防波堤上，等一盏盏灯从海面亮起来。',
    'On the far breakwater I waited for the lamps to come on at sea.',
    '灯塔 夜色',
    'lighthouse night',
    147,
  ],
]
const notes = [
  [
    'north',
    '最喜欢的那一站没有站名牌，司机会在进站前喊一句「下车看海了」。',
    'My favorite stop has no sign. The driver just calls out “Sea, next stop.”',
    '慢车',
    'rail',
  ],
  [
    'maya',
    '旅行清单再加一项。寄张明信片给一个月以后的自己，写下今天听到的声音。',
    'One more thing for the packing list. A postcard to myself a month from now, filled with the sounds I heard today.',
    '书信',
    'letters',
  ],
  [
    'echo',
    '如果只在岛上停留一个下午，会选沙滩，还是灯塔？',
    'One afternoon on the island. The beach or the lighthouse?',
    '海岸',
    'coast',
  ],
  [
    'kami',
    '刚刚在巷子里闻到了晒棉被的味道。好像回到小时候外婆家。',
    'That smell of sun-dried linen along a side street. Back at my grandmother’s house again.',
    '小城',
    'town',
  ],
]
const posts = stories.map(([key, author, title, enTitle, body, enBody, tags, enTags, hearts], i) => ({
  id: 'view-' + key,
  kind: 'photo',
  title,
  body,
  tags: tags.split(' '),
  author,
  hearts,
  image: 'assets/' + key + '.webp',
  alt: title,
  stamp: Date.UTC(2026, 6, 25 - i),
  replies: [],
  english: { title: enTitle, alt: enTitle, body: enBody, tags: enTags.split(' ') },
}))
notes.forEach(([author, body, enBody, tag, enTag], i) =>
  posts.push({
    id: 'entry-' + i,
    kind: 'note',
    title: '',
    image: '',
    alt: '',
    body,
    author,
    hearts: 58 - i * 13,
    tags: [tag],
    stamp: Date.UTC(2026, 6, 25 - i, 1),
    replies: [],
    english: { body: enBody, tags: [enTag] },
  }),
)
posts.sort((a, b) => b.stamp - a.stamp)
export function initial() {
  return { posts, people: {} }
}
export function apply(state, actor, event, meta) {
  if (event.type === 'create' && event.kind === 'photo') {
    if (
      typeof event.image !== 'string' ||
      !/^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)/.test(event.image)
    )
      throw Error('Invalid photo')
  }
  return change(state, actor, event, meta)
}
export function view(state, actor) {
  const me = state.people[actor]
  return { posts: state.posts, people: me ? { [actor]: me } : {} }
}
