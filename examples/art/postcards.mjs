// Small original screen prints for the travel journal. Open postcards.html
// to render a set of editable, deterministic illustrations in a browser.
const plates = {
  port: [810, '#1583be', '#b0e5ec', '#196da1', '#043754', '#fff4d9', '#fa4627'],
  train: [680, '#1186b8', '#d8eee2', '#5c9998', '#183c46', '#fff2ca', '#ed391b'],
  oranges: [764, '#1c8dbb', '#91d8da', '#0186a5', '#073f58', '#fff3d6', '#f4690a'],
  lake: [910, '#497391', '#ffd5ac', '#387f84', '#143849', '#fff1d6', '#e14f2b'],
  town: [750, '#179eda', '#bfdedb', '#247db1', '#163969', '#fff3d4', '#ed5b33'],
  whale: [676, '#a8cedb', '#f8ecd6', '#297995', '#0d3645', '#fff4db', '#ee7a43'],
  pines: [864, '#123653', '#fcad6d', '#166170', '#0c2d3a', '#ffe5b4', '#fb7034'],
  sails: [765, '#da8693', '#fbb886', '#955a78', '#442e55', '#ffe0ae', '#c53539'],
  valley: [701, '#58add0', '#f9eecc', '#407a6d', '#153e3e', '#faf0d5', '#ee4221'],
  moon: [822, '#09254a', '#bd6b70', '#163857', '#091e36', '#ffdfa0', '#fea146'],
}
export const sheets = Object.entries(plates).map(([name, [height]]) => ({ name, height }))
export function paint(canvas, key, width = 900) {
  const [h, top, haze, water, night, paper, orange] = plates[key]
  const W = 600
  canvas.width = width
  canvas.height = Math.round((width * h) / W)
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.scale(width / W, width / W)
  let seed = 17097 + h
  const rand = (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + (b - a) * (seed / 4294967296)
  }
  const integer = (lo, hi) => Math.floor(rand(lo, hi))
  const pick = (arr) => arr[integer(0, arr.length)]
  const repeat = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i)
  }
  const gradient = (a, b, x = 0, y = 0, xx = 0, yy = h) => {
    const g = c.createLinearGradient(x, y, xx, yy)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  const rect = (x, y, w, v, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, v)
  }
  function circle(x, y, r, color, ry = r, angle = 0) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, Math.abs(r), Math.abs(ry), angle, 0, Math.PI * 2)
    c.fill()
  }
  function poly(color, ...points) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.fillStyle = color
    c.closePath()
    c.fill()
  }
  function line(color, weight, ...points) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.strokeStyle = color
    c.lineWidth = weight
    c.stroke()
  }
  function path(color, d) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function at(x, y, r, callback, angle = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(r, r)
    callback()
    c.restore()
  }
  function gull(x, y, r, color = night, angle = 0) {
    at(x, y, r, () => path(color, 'M-23 -6 Q-6 -6 1 1 Q7 -8 23 -7 Q9 -5 1 6 Q-8 -3 -23 -6Z'), angle)
  }
  function cloud(x, y, w, tint = paper) {
    const ht = w * rand(0.18, 0.42)
    c.save()
    c.beginPath()
    c.rect(x - w, y - ht * 2, 2 * w, 2 * ht)
    c.clip()
    for (let i = 0; i < w * 0.22; i++) {
      const t = rand(-0.5, 0.5),
        dx = t * w
      const k = (1 - 1.8 * Math.abs(t)) * rand(0.17, 0.66)
      circle(x + dx, y - k * ht, w * 0.145 * (1 - Math.abs(t)), tint, ht * (k + 0.16))
    }
    c.restore()
    repeat(7, () => rect(x + rand(-0.53, 0.38) * w, y + rand(0, 12), w * rand(0.04, 0.25), rand(1, 3), tint))
  }
  function hills(y, amplitude, color, slope = 0) {
    let p = [-5, h, -5, y]
    const shift = rand(-4, 4)
    let v = 0
    for (let x = -5; x <= W + 10; x += 5) {
      v = 0.62 * v + rand(-0.08, 0.08)
      const k =
        Math.sin(x * 0.012 + shift) * 0.43 +
        Math.cos(x * 0.026 + shift) * 0.21 +
        Math.cos(x * 0.046) * 0.04 +
        v
      p.push(x, y + amplitude * k + slope * (x / W - 0.5))
    }
    poly(color, ...p, W + 10, h)
  }
  function ocean(y, a = water, b = night, sun = null) {
    rect(0, y, W, h - y, gradient(a, b, 0, y))
    repeat(950, () => {
      const q = rand(),
        w = rand(0.5, 3 + q * 43)
      const x = rand(-65, 610)
      let k = pick([paper + '39', paper + '28', night + '40', haze + '55'])
      if (sun != null && Math.abs(x - sun) < rand(6, 60 + 110 * q)) k = paper + 'bd'
      rect(x, y + q * (h - y), w, rand(1, 1.8 + q * 4), k)
    })
  }
  function pine(x, y, height, col) {
    rect(x - height * 0.017, y - height, height * 0.034, height, col)
    repeat(34, (i) => {
      const a = i / 39
      const w = height * (0.04 + a * rand(0.07, 0.23))
      poly(
        col,
        x,
        y - height + height * a - 0.07 * height,
        x + w,
        y - height + height * a + 0.057 * height,
        x - 1,
        y - height + height * a + 0.026 * height,
        x - w * 0.81,
        y - height + height * a + 0.073 * height,
      )
    })
  }
  function boat(x, y, scale, sail = paper) {
    at(x, y, scale, () => {
      line(night, 2, 0, 1, 0, -96)
      poly(sail, -4, -94, -5, -13, -48, -14)
      poly(sail, 4, -80, 35, -18, 5, -14)
      poly(night, -52, -8, 50, -8, 34, 4, -37, 4)
      rect(-39, -6, 69, 3, orange)
      repeat(7, () => rect(rand(-39, 12), rand(5, 41), rand(5, 31), rand(1, 4), sail + 'a4'))
    })
  }
  function building(x, y, s, wall = paper, roof = orange) {
    at(x, y, s, () => {
      rect(-42, -73, 84, 73, wall)
      poly(wall, -43, -73, 0, -109, 43, -73)
      poly(night, 40, -73, 110, -73, 110, 0, 40, 0)
      poly(roof, 0, -109, 68, -109, 116, -70, 40, -70)
      line(roof, 7, -46, -68, 0, -109, 44, -69)
      rect(79, -116, 13, 27, roof)
      rect(-12, -42, 22, 42, night)
      rect(-30, -60, 15, 15, night)
      rect(14, -60, 15, 15, night)
      for (const z of [52, 80]) rect(z, -48, 16, 29, paper)
    })
  }
  function tower(x, y, s, n = false) {
    at(x, y, s, () => {
      poly(paper, -46, 0, -26, -225, 26, -225, 46, 0)
      poly(n ? '#785161' : '#9abbc0', 12, -221, 26, -225, 46, 0, 12, 0)
      poly(orange, -38, -101, -34, -150, 34, -150, 38, -101)
      rect(-8, -49, 17, 49, night)
      for (const y of [-186, -119, -84]) rect(-5, y, 10, 18, night)
      rect(-42, -225, 84, 12, night)
      for (let x = -40; x < 42; x += 10) line(night, 2, x, -240, x, -224)
      line(night, 3, -42, -240, 42, -240)
      rect(-20, -265, 40, 39, n ? '#fff6ce' : night)
      rect(-13, -259, 8, 25, n ? orange : paper)
      poly(orange, -30, -264, 0, -291, 30, -264)
      line(night, 3, 0, -282, 0, -309)
      circle(0, -308, 4, night)
    })
  }
  function leaves(n, minY, colors) {
    repeat(n, () => {
      const x = rand(-12, 630),
        y = rand(minY(x), h + 12),
        r = rand(2, 13)
      circle(x, y, r, pick(colors), r * rand(0.13, 0.5), rand(-1, 1))
    })
  }
  const stars = () =>
    repeat(115, () => circle(rand(0, 600), rand(0, h * 0.52), rand(0.45, 1.8), paper + 'c2'))
  rect(0, 0, W, h, gradient(top, haze, 0, 0, 0, h * 0.64))
  if (key === 'port') {
    circle(419, 133, 83, '#ffdb81')
    cloud(12, 205, 372)
    cloud(502, 302, 220)
    cloud(413, 329, 99)
    hills(409, 87, '#589dbb', 10)
    ocean(425, '#3fb5c6', '#05507e', 431)
    boat(414, 535, 0.74)
    boat(532, 482, 0.32)
    poly('#f5e9cf', 0, 367, 220, 393, 291, 418, 274, 493, 372, 535, 361, 588, 213, 621, 160, 716, 0, 724)
    poly(night, 0, 398, 274, 422, 250, 476, 347, 549, 292, 563, 305, 582, 72, 706, 0, 663)
    poly('#298365', 0, 354, 123, 358, 248, 389, 304, 429, 0, 423)
    building(59, 388, 0.79)
    tower(179, 394, 0.98)
    line(paper, 7, 0, 355, 71, 362, 173, 388, 214, 410, 224, 442)
    repeat(33, () => {
      const x = rand(0, 224)
      rect(x, 419, rand(3, 12), rand(24, 176), pick(['#6c9688', '#26445d', '#09546a']))
    })
    repeat(7, () => gull(rand(294, 560), rand(150, 320), rand(0.31, 1.03), night, rand(-0.3, 0.32)))
    hills(679, 107, '#2c8750', 140)
    leaves(280, (x) => 590 + x * 0.25, ['#ffc63b', '#f37424', '#faffda', '#1b5353', '#aabe34'])
    hills(765, 55, night, -95)
  }
  if (key === 'train') {
    cloud(450, 245, 426)
    cloud(257, 253, 201)
    cloud(6, 143, 176)
    hills(326, 73, '#7ab2b2', -62)
    hills(365, 96, '#2c7774', 89)
    hills(425, 65, '#27564c', -72)
    rect(0, 468, 600, 200, '#afc742')
    line(paper, 16, -40, 551, 675, 517)
    repeat(2100, () => {
      let x = rand(0, 600),
        y = rand(477, 690)
      line(pick(['#d7d358', '#a0bc2a', '#657f25']), rand(1, 3), x, y, x + rand(0, 6), y - 10)
    })
    at(
      0,
      447,
      1,
      () => {
        rect(-20, -11, 675, 23, night)
        rect(-30, 6, 695, 6, '#5a5c4e')
        repeat(9, (i) => {
          rect(6 + i * 79, 5, 20, 30, night)
        })
        repeat(3, (i) =>
          at(-182 + i * 229, -15, 1, () => {
            rect(-12, -100, 218, 98, orange)
            rect(-13, -93, 218, 11, paper)
            rect(-11, -103, 215, 8, '#39444b')
            repeat(6, (j) => {
              rect(j * 34, -75, 27, 38, night)
              rect(j * 34 + 1, -74, 22, 24, '#568e9b')
              rect(j * 34, -53, 27, 2, paper)
            })
            rect(-9, -26, 210, 6, '#ff9b42')
            rect(179, -31, 17, 10, paper)
            for (const i of [16, 125]) rect(i, -111, 31, 9, '#465464')
          }),
        )
        repeat(3, (i) => {
          rect(i * 283 - 16, -184, 6, 191, night)
          rect(i * 283 - 35, -167, 73, 5, night)
        })
        line(night, 2, -25, -156, 151, -151, 272, -156, 418, -149, 580, -156, 649, -150)
      },
      -0.046,
    )
    repeat(9, () => gull(rand(20, 480), rand(509, 586), rand(0.4, 0.96), paper, -0.21))
    hills(642, 56, '#477436', 51)
    leaves(185, (x) => 622 + x * 0.045, ['#ffb21c', paper, night])
  }
  if (key === 'oranges') {
    cloud(375, 197, 230)
    ocean(237, '#52bec9', '#03466b', 138)
    boat(272, 358, 0.9)
    boat(432, 309, 0.51)
    rect(0, 0, 82, 610, night)
    rect(49, 0, 20, 585, '#126275')
    rect(525, 0, 75, 608, night)
    rect(498, 0, 29, 568, '#084e6c')
    rect(0, 0, 600, 43, night)
    rect(0, 506, 600, 386, paper)
    poly('#f8ba4e', 0, 559, 547, 522, 600, 550, 600, 764, 0, 764)
    poly('#d44721', 0, 612, 251, 543, 315, 568, 0, 684)
    circle(299, 628, 173, night + 'a9', 48)
    circle(315, 598, 169, paper, 51)
    circle(315, 599, 142, '#e8a04b', 40)
    poly('#d5eee1', 229, 315, 420, 313, 394, 595, 256, 597)
    poly('#fb9f16', 241, 369, 408, 369, 386, 592, 264, 592)
    circle(325, 370, 83, '#ffe46d', 18)
    circle(324, 314, 95, '#d7ffffa8', 15)
    line(paper, 5, 230, 316, 250, 507, 257, 581)
    line(paper, 3, 419, 322, 390, 588)
    line(orange, 9, 342, 358, 392, 205, 465, 175)
    repeat(73, () => circle(rand(281, 383), rand(391, 562), rand(1, 4), '#fff2b4'))
    at(234, 318, 1, () => {
      circle(0, 0, 68, orange)
      circle(0, 0, 59, paper)
      circle(0, 0, 55, '#ffaa10')
      repeat(9, (i) => line(paper, 3, 0, 0, 57 * Math.cos((i * 6.28) / 9), 57 * Math.sin((i * 6.28) / 9)))
    })
    circle(476, 589, 75, '#ca490f', 68)
    circle(467, 574, 66, orange, 61)
    circle(433, 511, 53, '#087953', 19, 0.56)
    repeat(26, () => circle(rand(440, 470), rand(541, 564), rand(1, 3), '#ffc423'))
    repeat(18, () => {
      const x = rand(-77, 102),
        y = rand(34, 171)
      circle(x, y, rand(40, 80), pick(['#104c43', '#148656', '#297938']), 22, rand(-1.4, 1.3))
    })
  }

  if (key === 'lake' || key === 'valley') {
    const green = key === 'valley'
    circle(green ? 425 : 145, green ? 126 : 161, 75, green ? '#ffedaf' : '#ffbb76')
    cloud(24, 251, 262, paper)
    cloud(557, 157, 243, paper)
    hills(332, 112, '#99b7ae')
    for (const [x, y, s] of [
      [66, 264, 1.06],
      [530, 211, 0.83],
      [316, 119, 1.36],
    ]) {
      at(x, y, s, () => {
        poly(
          '#5b8087',
          -202,
          251,
          -111,
          111,
          -88,
          104,
          -53,
          68,
          -29,
          39,
          0,
          0,
          27,
          51,
          63,
          86,
          82,
          91,
          132,
          182,
          213,
          236,
          200,
          283,
          -192,
          296,
        )
        poly(
          '#224961',
          0,
          0,
          27,
          51,
          63,
          86,
          82,
          91,
          132,
          182,
          213,
          236,
          70,
          231,
          41,
          163,
          26,
          152,
          39,
          173,
          -19,
          116,
          7,
          103,
          -5,
          72,
        )
        poly(
          paper,
          -114,
          116,
          -83,
          97,
          -42,
          54,
          0,
          0,
          37,
          64,
          54,
          92,
          9,
          44,
          16,
          89,
          -5,
          72,
          -19,
          108,
          -32,
          67,
          -53,
          103,
          -45,
          83,
          -62,
          87,
          -71,
          116,
          -85,
          108,
        )
        poly('#d3e1d4', 0, 0, 27, 50, 63, 86, 26, 63, 11, 46, 18, 86, 3, 66, -5, 73)
      })
    }
    hills(402, 91, '#348881', -64)
    repeat(125, () => {
      const x = rand(0, 600)
      pine(x, 475, rand(19, 88), pick(['#276257', night]))
    })
    if (!green) {
      ocean(453, '#82c4b4', '#0e505b', 266)
      at(
        283,
        655,
        1,
        () => {
          circle(-2, 23, 96, '#153d4277', 9)
          path(orange, 'M-106 -26 Q-2 1 115 -27 L81 7 Q-25 30 -76 10Z')
          line(paper, 5, -92, -20, -25, -11, 41, -14, 101, -22)
          circle(15, -59, 9, night)
          rect(8, -51, 16, 36, night)
          line(night, 4, 4, -43, -50, -3, -79, 30)
        },
        -0.09,
      )
      for (const x of [-8, 66, 528, 602]) pine(x, 925, rand(224, 517), night)
      hills(861, 55, '#1b584b', -45)
      leaves(164, (x) => 843 - x * 0.03, ['#d5b651', '#aac464', '#1c5a50'])
    } else {
      hills(426, 86, '#adc351', -42)
      hills(483, 108, '#5c9a55', 78)
      repeat(680, () => {
        const x = rand(646),
          y = rand(524, 708)
        line('#376b32', 2, x, y, x + 6, y - 23)
        circle(x + 6, y - 24, rand(1, 7), pick([orange, '#ffd031', '#fffad1', '#ef6437', '#ffbd21']))
      })
      path('#f4c27a', 'M180 711 Q451 584 357 518 Q297 482 381 439 Q333 473 391 508 Q540 584 308 714Z')
      for (const x of [26, 55, 85, 530, 552, 590]) pine(x, 512, rand(109, 212), night)
      at(339, 457, 0.55, () => {
        building(0, 0, 1)
      })
      leaves(103, (x) => 690, ['#fcbf22', orange, '#ed5a22'])
    }
    repeat(3, (i) => gull(125 + 32 * i, 162 - 14 * i, 0.63, night, -0.21))
  }
  if (key === 'town') {
    circle(338, 167, 74, '#ffe5a7')
    ocean(325, '#119bc4', '#144679', 322)
    boat(320, 391, 0.55)
    poly('#e0ba7c', 0, 750, 122, 465, 354, 453, 600, 750)
    for (let j = 0; j < 12; j++) {
      const w = 34 + j * 18,
        y = 459 + j * 16 + j * j * 0.93
      rect(277 - w, y, 2 * w, 8 + j * 0.51, '#fff5d5')
    }
    for (const dir of [0, 1]) {
      c.save()
      if (dir) {
        c.translate(600, 80)
        c.scale(-1, 1)
      }
      for (let j = 3; j >= 0; j--) {
        const x = j * 33
        const y = j * 65 - 17
        poly(j % 2 ? '#d6753f' : paper, x, y, x + 134, y + 38, x + 134, 513 - j * 25, x, 741 - j * 72)
        poly('#e95528', x - 18, y - 3, x + 147, y + 38, x + 147, y + 52, x - 18, y + 12)
        for (let z = 0; z < 3; z++) {
          const px = x + 17,
            py = y + z * 106 + 52
          rect(px, py, 32, 70, night)
          rect(px + 9, py, 30, 67, '#215b90')
          line(paper, 2, px + 12, py + 5, px + 12, py + 59)
          rect(px - 3, py + 70, 51, 7, night)
        }
      }
      c.restore()
    }
    path('#f1e2ba', 'M-12 -22H607V608H477V313C477 72 130 72 130 313V662H-10Z')
    path(night, 'M-5 0H610V750H552V251C552 -25 30 -25 30 251V750H-5Z')
    path('#feefca', 'M-2 -4H605V666H525V261C525 -11 65 -11 65 261V666H-2Z')
    rect(499, 409, 34, 342, '#3176a1')
    repeat(380, () => {
      const x = rand(-40, 135),
        y = rand(210, 828)
      circle(x, y, rand(5, 22), pick(['#145442', '#284b2c', '#fa4466', '#c6194a']), rand(3, 12), rand(-1, 1))
    })
    repeat(75, () =>
      circle(rand(447, 614), rand(546, 744), rand(9, 33), pick(['#487f55', '#234636']), 12, rand(-2, 2)),
    )
    line(night, 3, 166, 248, 247, 261, 424, 246)
    for (const x of [215, 269, 327, 369])
      poly(pick([paper, orange, '#ffcc3d']), x, 257, x + 18, 257, x + 30, 283, x - 9, 286)
  }
  if (key === 'whale') {
    circle(174, 132, 84, '#fa6c35')
    cloud(514, 177, 333, paper)
    cloud(124, 228, 230, paper)
    hills(309, 84, '#668f9d')
    ocean(314, '#2a859e', '#062b45', 144)
    path(
      night,
      'M-10 696C40 619 135 572 189 551C264 520 316 476 324 400C329 340 317 302 284 291C184 275 170 247 130 180C217 230 275 193 348 241C395 191 506 184 563 124C552 226 481 287 406 303C365 324 389 384 423 432C472 492 552 509 610 527V706Z',
    )
    path(
      '#4f9096',
      'M293 291Q317 301 336 339Q344 290 411 288Q493 257 535 186Q470 257 370 271Q343 282 345 305Z',
    )
    repeat(46, () => {
      const x = rand(191, 500),
        y = rand(243, 279)
      circle(x, y, rand(0.7, 2), paper)
    })
    for (const x of [199, 210, 237, 244, 276, 417, 428, 486]) {
      line('#d3f4eeaa', rand(0.7, 2.2), x, 272, x + 7, rand(304, 424))
    }
    repeat(270, () => {
      const x = rand(0, 660)
      circle(
        x,
        538 + 32 * Math.sin(x * 0.024) + rand(-23, 50),
        rand(12, 63),
        pick([water, '#6096a1', paper]),
        rand(4, 19),
        -0.07,
      )
    })
    ocean(572, water, night)
    repeat(27, () => circle(rand(0, 560), rand(411, 547), rand(1, 4), paper))
    repeat(5, () => gull(rand(30, 498), rand(69, 129), rand(0.4, 1.1), night, rand(-0.2, 0.4)))
  }
  if (key === 'sails') {
    circle(278, 265, 132, paper)
    repeat(9, () => rect(rand(-22, 595), rand(162, 303), rand(41, 305), rand(2, 14), '#ef9d80b3'))
    hills(361, 97, '#c17774', -66)
    hills(418, 93, '#64406a', -12)
    ocean(418, '#e28478', '#41274c', 275)
    boat(134, 564, 1.16, '#fcc06f')
    boat(431, 613, 2.32, paper)
    boat(301, 493, 0.68, paper)
    repeat(11, () => gull(rand(10, 575), rand(78, 208), rand(0.27, 0.86), night, rand(-0.2, 0.26)))
    hills(755, 55, night, -60)
  }
  if (key === 'moon' || key === 'pines') {
    stars()
    circle(422, 147, 63, paper)
    hills(372, 144, '#465576', -63)
    hills(429, 84, '#253755', 38)
    if (key === 'moon') {
      ocean(452, water, night, 418)
      poly(night, 0, 373, 221, 422, 286, 490, 394, 523, 0, 605)
      poly('#ffdb9736', 173, 194, 643, 123, 624, 319, 173, 210)
      building(41, 416, 0.8, paper, orange)
      tower(178, 429, 0.92, true)
      repeat(28, () => {
        const x = rand(0, 360)
        rect(x, 472 + x * 0.13, rand(3, 8), rand(20, 50), '#30465a')
      })
      for (let i = 0; i < 7; i++) {
        const x = rand(324, 585)
        circle(x, 464, rand(1.7, 3), paper)
        repeat(6, () => rect(x + rand(-5, 3), rand(469, 508), rand(2, 8), 2, orange))
      }
      hills(754, 82, night, -25)
    } else {
      repeat(96, (i) => pine(i * 7, 554, rand(67, 228), '#235565'))
      repeat(58, (i) => pine(i * 11, 607, rand(90, 239), '#173f45'))
      hills(597, 112, '#143836')
      at(222, 611, 1.2, () => building(0, 0, 1.17, '#995536', '#46251c'))
      for (const x of [181, 241, 295, 334]) {
        rect(x, 531, 18, 29, paper)
        rect(x + 8, 531, 1.6, 29, orange)
      }
      path('#f4be6d', 'M206 617Q328 689 272 729T301 870H532Q308 787 348 721T218 617Z')
      for (const x of [-13, 37, 81, 128, 510, 550, 605]) pine(x, 745, rand(241, 608), night)
      leaves(182, (x) => 629 + x * 0.2, ['#446650', '#1b4937', '#c7873c'])
      hills(808, 101, night, 136)
      repeat(75, () => circle(rand(22, 555), rand(367, 786), rand(0.72, 2.55), paper))
    }
  }
  // Slight variation in pigment density across the same sheet.
  const output = c.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < output.data.length; i += 4) {
    const dust = (rand() + rand() - 1) * 29
    for (let j = 0; j < 3; j++) output.data[i + j] += dust
  }
  c.putImageData(output, 0, 0)
}
