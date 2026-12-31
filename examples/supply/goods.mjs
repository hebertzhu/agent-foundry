// Prices in fen. Inventory and displayed catalogue data originate here.
export const colors = {
  pine: ['海松绿', 'Pine', '#486d58'],
  fog: ['岩沙白', 'Dune', '#e6dbbe'],
  orange: ['营火橙', 'Fire', '#f16b2a'],
}
export const categories = {
  camp: ['营地', 'Camp'],
  travel: ['远足', 'Trail'],
  kitchen: ['餐饮', 'Kitchen'],
  gear: ['收纳与记录', 'Field kit'],
}
export const points = {
  A: ['东岬营地', 'East Cape'],
  B: ['白塔码头', 'Tower Pier'],
  C: ['森林驿站', 'Forest Station'],
}
export const methods = {
  standard: ['标准配送', 'Ground', '满 ¥300 免运费，其他 ¥12', '¥12, free at ¥300'],
  express: ['加急配送', 'Express', '运费 ¥26', '¥26'],
  pickup: ['到站自取', 'Pick up', '免运费', 'Free'],
}
export const items = [
  {
    id: 'sol',
    line: 'SOL 02',
    title: ['提梁营地灯', 'Camp lantern'],
    category: 'camp',
    price: 18900,
    colors: ['orange', 'pine', 'fog'],
    stock: [6, 3, 2],
    weight: 342,
    size: '126 × 205 mm',
    material: ['铝合金 · 乳白灯罩', 'Alloy · opal diffuser'],
    about: [
      '从晚饭到收营，转一下旋钮，调整灯光。提梁能挂在天幕下，收起后也能放在桌边。',
      'Turn the dimmer from dinner to lights out. Hang it from a tarp or set it on a table.',
    ],
  },
  {
    id: 'sea',
    line: 'SEA 08',
    title: ['双筒望远镜', 'Field binoculars'],
    category: 'travel',
    price: 46900,
    colors: ['pine', 'fog', 'orange'],
    stock: [3, 5, 0],
    weight: 415,
    size: '8 × 32',
    material: ['铝合金 · 橡胶护圈', 'Alloy · rubber guards'],
    about: [
      '沿海岸寻找鹭鸟。中央调焦轮、柔软眼罩与防滑护套，适合长时间观察远处的细节。',
      'Watch egrets from the headland with a center focusing wheel, soft eyecups and grippy barrels.',
    ],
  },
  {
    id: 'bay',
    line: 'BAY 04',
    title: ['提环保温瓶', 'Loop bottle'],
    category: 'kitchen',
    price: 12900,
    colors: ['fog', 'orange', 'pine'],
    stock: [7, 0, 9],
    weight: 301,
    size: '600 ml',
    material: ['不锈钢 · 硅胶', 'Stainless steel · silicone'],
    about: [
      '一只手就能提走的水瓶。环形瓶盖便于挂在包外，刻线沿瓶身排列，底部带独立保护套。',
      'A loop on the cap for clipping to a pack, measurement marks down the side and a protective boot.',
    ],
  },
  {
    id: 'dry',
    line: 'DRY 08',
    title: ['双扣收纳箱', 'Equipment case'],
    category: 'gear',
    price: 23900,
    colors: ['pine', 'orange', 'fog'],
    stock: [1, 5, 8],
    weight: 680,
    size: '222 × 155 × 90 mm',
    material: ['聚丙烯 · 橡胶密封圈', 'Polypropylene · rubber gasket'],
    about: [
      '把相机、充电线和小工具分开收好。双扣、加固箱角与顶盖凸棱，让装备有自己的位置。',
      'Stow gear in a ribbed case with two front latches, reinforced corners and a wide grip.',
    ],
  },
  {
    id: 'rim',
    line: 'RIM 03',
    title: ['双层露营杯', 'Camp mug'],
    category: 'kitchen',
    price: 6900,
    colors: ['fog', 'pine', 'orange'],
    stock: [12, 9, 7],
    weight: 156,
    size: '350 ml',
    material: ['不锈钢 · 粉末涂层', 'Powder-coated steel'],
    about: [
      '一只归手的弧形杯耳，细窄的金属杯沿。为清早的第一杯咖啡留个位置。',
      'A curved handle and a slim metal lip for the first cup of coffee at camp.',
    ],
  },
  {
    id: 'vela',
    line: 'VELA 01',
    title: ['便携调频收音机', 'Portable radio'],
    category: 'camp',
    price: 36800,
    colors: ['fog', 'pine', 'orange'],
    stock: [4, 2, 1],
    weight: 570,
    size: '188 × 116 × 68 mm',
    material: ['复合外壳 · 铝合金旋钮', 'Composite body · alloy dial'],
    about: [
      '七个可拆看的部件组成一台收音机。带上它出门前，试试旋钮和三维拆解。',
      'Seven assemblies in a portable radio. Explore the dial and pull it apart in the 3D viewer.',
    ],
  },
  {
    id: 'day',
    line: 'DAY 01',
    title: ['握柄手电', 'Hand torch'],
    category: 'travel',
    price: 9900,
    colors: ['orange', 'fog', 'pine'],
    stock: [5, 2, 4],
    weight: 182,
    size: '164 × 61 mm',
    material: ['铝合金 · 橡胶', 'Alloy · rubber'],
    about: [
      '握柄有纵向防滑纹，开关安在拇指够得到的位置。给夜间回营的路添一束光。',
      'Long ridges and a thumb switch on a compact aluminum torch. Keep it close for the walk back.',
    ],
  },
  {
    id: 'field',
    line: 'FIELD 03',
    title: ['野外记录本套装', 'Field notebook set'],
    category: 'gear',
    price: 4900,
    colors: ['pine', 'fog', 'orange'],
    stock: [16, 11, 3],
    weight: 230,
    size: '136 × 194 mm',
    material: ['纸张 · 布面硬壳', 'Paper · cloth cover'],
    about: [
      '写下地点和天气，在空白处画一幅速写。弹力带和侧边笔夹把笔记和铅笔放到一起。',
      'Keep a sketch, location and weather together. Includes an elastic closure and a pencil loop.',
    ],
  },
]
export const variants = items.flatMap((p) =>
  p.colors.map((color, i) => ({
    sku: p.id + '-' + color,
    item: p.id,
    color,
    price: p.price,
    stock: p.stock[i],
  })),
)
export function photo(item, color) {
  return item === 'vela'
    ? '../radio/assets/' + { fog: 'hero', pine: 'kelp', orange: 'ember' }[color] + '.webp'
    : 'assets/' + item + '-' + color + '.webp'
}
