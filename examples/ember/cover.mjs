// Title art in a 1600 × 900 coordinate system. The lens, sky, monster,
// water and vessel use separate drawing passes. No downloaded textures.
const full = Math.PI * 2
export function poster(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false })
  let seed = 471192
  const random = (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + ((b - a) * seed) / 4294967296
  }
  const n = (count, fn) => {
    for (let i = 0; i < count; i++) fn(i)
  }
  const gradient = (x, y, x2, y2, colors) => {
    const g = ctx.createLinearGradient(x, y, x2, y2)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }
  const glow = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    box(x - r, y - r, 2 * r, 2 * r, g)
  }
  const box = (x, y, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  const draw = (p, fill, line = '', w = 1) => {
    const path = typeof p === 'string' ? new Path2D(p) : p
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill(path)
    }
    if (line) {
      ctx.strokeStyle = line
      ctx.lineWidth = w
      ctx.stroke(path)
    }
    return path
  }
  const line = (x, y, x1, y1, c, w = 1) => {
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x1, y1)
    ctx.stroke()
  }
  const dot = (x, y, r, c, ry = r, theta = 0) => {
    const path = new Path2D()
    path.ellipse(x, y, r, ry, theta, 0, full)
    return draw(path, c)
  }
  const crop = (path, fn) => {
    ctx.save()
    ctx.clip(path)
    fn()
    ctx.restore()
  }
  const dark = '#06121f',
    deep = '#0b2632',
    cream = '#ffeca7',
    white = '#fcffda',
    light = '#a2f0d1',
    red = '#ff5030',
    gold = '#ffb03d'
  function sky() {
    box(0, 0, 1600, 900, gradient(0, 0, 0, 700, ['#07111e', '#0c273c', '#186470', '#799d88', '#ffc16d']))
    glow(1040, 342, 639, '#f28f4060')
    n(870, () => {
      dot(random(0, 1600), random(0, 540), random(0.2, 1.4), random() > 0.4 ? '#ffebb185' : '#bdecf1bb')
    })
    n(19, () => {
      const x = random(100, 1570),
        y = random(0, 450)
      draw(`M${x - 3} ${y}l2.3 -1 1 -5 1 5 3 1 -3 1 -1 5 -1 -5Z`, '#ffe9a4')
    })
    const x = 1023,
      y = 340
    glow(x, y, 425, '#ffbe52cf')
    n(4, (i) => {
      const p = new Path2D()
      p.arc(x, y, 224 + i * i * 4, 0, full)
      draw(p, null, '#ffc75960', i < 2 ? 0.8 : 0.5)
    })
    const moon = dot(x, y, 215, gradient(x, 126, x, 560, ['#fff3bd', '#ffcb68', '#ee7040']))
    crop(moon, () => {
      n(690, () => {
        dot(random(803, 1248), random(114, 555), random(2, 92), '#ffeba525', random(0.4, 1.5), -0.08)
      })
      n(120, () => {
        dot(random(803, 1248), random(125, 570), random(3, 19), '#b25d4111', random(1, 7), -0.08)
      })
      n(58, (i) => {
        box(800, 434 + i * 2, 450, random(0.1, 1.7), '#a140312f')
      })
    })
    for (const [a, b, w, sign] of [
      [773, 230, 519, -1],
      [956, 367, 773, -1],
      [840, 276, 609, -1],
      [1229, 221, 371, 1],
      [1357, 120, 328, 1],
      [847, 456, 654, -1],
      [1313, 351, 378, 1],
      [1136, 514, 432, -1],
    ]) {
      n(46, () => {
        const distance = random(-0.15, 0.96)
        const cx = a + sign * w * distance,
          cy = b - 0.17 * sign * w * distance + random(-1, 1) * (2 + 40 * Math.max(0, distance))
        dot(
          cx,
          cy,
          random(12, 85) + Math.max(distance, 0) * 112,
          random() > 0.3 ? '#0c243c67' : '#12364c82',
          random(1, 8) * (1 + Math.max(0, distance)),
          random(-0.185, -0.135),
        )
        if (random() > 0.55) dot(cx, cy + 5, random(18, 148), '#ffc96566', random(0.3, 1.5), -0.16)
      })
    }
    n(10, (i) => {
      const x = random(833, 976),
        y = random(273, 452),
        s = random(0.28, 0.8),
        r = random(-0.45, 0.5)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(r)
      ctx.scale(s, s)
      draw('M-24 -7Q-7 -9 0 -1Q5 -12 27 -13Q7 -8 0 5Q-9 -4 -24 -7', dark)
      ctx.restore()
    })
    // Broken headlands
    for (const [b, c] of [
      [529, '#2b5656'],
      [555, '#1a4149'],
      [579, '#0d2836'],
    ]) {
      let path = 'M0 ' + b
      for (let x = 0; x <= 1610; x += random(13, 49)) {
        path +=
          ' L' + x + ' ' + (b - Math.max(0, Math.abs(990 - x) - 180) * random(0.15, 0.25) - random(0, 39))
      }
      draw(path + 'V660H0Z', c)
    }
  }
  function colossus() {
    // The far fin and hooked, barnacle-covered crown
    draw(
      'M994 562 Q976 488 966 382 C1031 465 1090 465 1247 401 L1427 644Z',
      gradient(1040, 389, 1040, 558, ['#0a2631', '#30464c']),
    )
    draw('M981 490 C939 405 1044 335 1113 306 Q1028 373 1037 459Z', dark)
    draw('M1000 426Q1012 374 1113 306 Q1052 335 1024 362Z', '#b14a2e')
    const back = draw(
      'M951 514 C940 480 1025 406 1077 391 Q1057 344 1145 255 L1138 295 L1189 246 Q1190 210 1260 146 L1251 202 C1369 142 1380 90 1443 52 L1413 139 L1514 74 L1480 157 L1640 119 V700L1142 642Z',
      dark,
    )
    crop(back, () => {
      n(180, (i) => {
        const x = random(1020, 1590),
          y = random(50, 421)
        draw(`M${x} ${y} q40 -6 89 -64 l-37 72Z`, random() > 0.6 ? '#2f5959' : '#0d3548')
        line(x, y, x + 30, y - 12, '#e39752', 0.75)
      })
    })
    const head = draw(
      'M930 505 C970 456 1068 416 1117 370 C1231 250 1397 243 1488 174 Q1586 143 1648 118 L1700 697 Q1460 635 1287 604 L1211 570 Q1094 582 958 528Z',
      gradient(1221, 289, 1365, 632, ['#1f4956', '#082336', '#061321', '#020e1a']),
    )
    crop(head, () => {
      n(104, (i) => {
        const x = 913 + i * 6,
          y = 407 + 120 * Math.sin(i * 0.041) + random(-58, 52)
        draw(`M${x} ${y}q125 -59 259 -233q-59 155 -259 233Z`, random() > 0.52 ? '#42817f30' : '#07132079')
      })
      n(2300, () => {
        const x = random(930, 1610),
          y = random(229, 625)
        dot(x, y, random(0.3, 3.5), random() > 0.4 ? '#85d2b947' : '#06122387', random(0.2, 1.7), -0.63)
      })
    })
    draw('M939 504 C996 456 1069 423 1117 370 Q1207 271 1403 226 C1245 284 1253 327 1111 408Z', '#397474')
    draw('M947 491 C1053 427 1107 393 1159 331 L1136 376 L1060 436Z', '#d87739')
    // Long sunlit tusk with worn rings
    const horn = draw(
      'M977 475 C888 395 1021 309 1140 239 Q984 373 1087 418Z',
      gradient(951, 371, 1066, 427, ['#df994e', '#402b2a', '#06141f', '#153a43']),
    )
    crop(horn, () => {
      n(27, (i) =>
        draw(
          `M925 ${335 + i * 6} Q1001 ${411 + i * 4} 1090 ${329 + i * 5}`,
          null,
          i % 5 === 0 ? '#f98231' : '#932d15',
          i % 5 === 0 ? 2 : 0.62,
        ),
      )
    })
    draw('M965 444C942 378 1004 322 1140 239C1008 312 930 368 965 444', cream)
    draw('M944 502 Q1036 453 1117 392 Q1243 308 1307 309 L1252 363 Q1156 400 1118 431 L976 499Z', deep)
    draw('M961 501 Q1047 448 1137 395 L1081 443 L1073 436Z', '#409396')
    draw('M1048 463 Q1070 420 1163 403 L1131 441L1105 452Z', dark)
    // Sunken furnace eye
    glow(1107, 432, 88, '#ff3e17bc')
    draw('M1067 448 Q1091 413 1152 409 C1131 423 1114 459 1067 448Z', '#db310c')
    draw('M1075 445Q1091 425 1140 417Q1110 449 1075 445Z', gold)
    dot(1105, 432, 10, cream, 7, -0.41)
    dot(1107, 432, 1.8, dark, 7, 0.25)
    draw('M1038 459 Q1128 410 1176 343 L1166 376 L1250 335 Q1196 406 1138 410Z', '#061220')
    draw('M1053 450 Q1142 406 1176 343 Q1159 394 1115 426Z', '#f9ad49')
    draw(
      'M1133 440L1202 408L1231 428L1270 384L1310 399L1374 307L1410 301L1516 209L1417 313L1378 317L1314 409L1273 389L1231 432L1202 412Z',
      '#b73723',
    )
    n(46, () => {
      const x = random(1179, 1522),
        y = 395 - (x - 1179) * 0.52 + random(-24, 69)
      dot(x, y, random(1, 5), random() < 0.5 ? red : gold, random(0.3, 1.3), -0.65)
    })
    draw('M954 520Q1068 562 1232 477Q1106 605 1001 551Z', '#010a12')
    n(35, (i) => {
      const x = 978 + i * 7,
        y = 532 + 0.12 * i - 0.038 * i * i
      const h = random(5, 13)
      draw(`M${x} ${y}l6 1 -3 ${h}Z`, i > 20 ? '#8e5b37' : '#d8b77c')
    })
    draw('M945 507 Q1008 556 1228 475 Q1074 565 940 517Z', '#0e3443')
    draw('M935 505Q985 549 1140 504Q1023 552 942 516Z', '#387c80')
    draw('M971 544 Q1133 587 1210 507 Q1131 615 1013 583Z', deep)
    for (let i = 0; i < 7; i++) {
      const x = 1263 + i * 41
      const y = 404 - i * 27
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(0.3)
      draw('M0 0 C62 33 58 100 30 163 L35 80 L12 35Z', '#092233')
      draw('M7 5 Q69 61 30 147 Q56 59 7 5Z', i === 2 || i === 3 ? red : '#a94429')
      draw('M12 10L24 18L43 58 L21 28Z', gold)
      ctx.restore()
    }
    // Ribbons of brine falling from the monster
    for (const [x, y] of [
      [961, 529],
      [983, 534],
      [1011, 574],
      [1088, 597],
      [1181, 544],
      [1346, 514],
      [1510, 384],
    ]) {
      n(42, () => {
        const off = random(-17, 21),
          length = random(17, 235)
        const a = x + off,
          b = y + random(-5, 8)
        draw(
          `M${a} ${b} Q${a - 3} ${b + length * 0.32} ${a + random(3, 42)} ${b + length}`,
          null,
          random() > 0.6 ? '#61b9ae90' : '#36879195',
          random(0.4, 2.1),
        )
      })
    }
  }

  function tide(origin, height, amp, tint, crest) {
    const rise = (x) =>
      Math.sin(x * 0.015 + origin) * 0.61 +
      Math.cos(x * 0.032 + origin) * 0.18 +
      Math.sin(0.007 * x - origin) * 0.8 +
      Math.sin(0.11 * x) * 0.038
    const y = (x) => height + amp * rise(x)
    let path = 'M-10 940'
    for (let x = -10; x < 1630; x += 5) path += 'L' + x + ' ' + y(x)
    path += 'V940Z'
    const area = draw(path, tint, crest, 3)
    crop(area, () => {
      n(480, (i) => {
        const x = random(-107, 1630),
          span = random(10, 177),
          color = random() > 0.3 ? '#28637987' : '#8dd4bc73'
        const off = random(2, 5) + Math.pow(random(), 1.6) * amp * 1.57
        ctx.beginPath()
        for (let k = 0; k < span; k += 6) {
          ctx.lineTo(x + k, y(x + k) + off + k * 0.17 + 6 * Math.sin(k * 0.03))
        }
        ctx.lineWidth = random(0.25, 1.65)
        ctx.strokeStyle = color
        ctx.stroke()
      })
    })
    n(450, (i) => {
      const x = random(-10, 1600)
      const hx = y(x)
      const lift = Math.max(-0.3, -rise(x))
      const r = random(0, 11) * Math.max(0.13, lift + 0.12)
      dot(
        x,
        hx - random(-3, 6) * lift,
        r,
        random() > 0.47 ? crest : tint,
        r * random(0.15, 0.68),
        Math.atan2(y(x + 8) - hx, 8),
      )
      if (i % 2 === 0 && lift > 0) dot(x - 11, hx - random(7, 32) * lift, random(0.6, 2.8), crest)
    })
  }
  function curl(x, y, size, mirror = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(mirror * size, size)
    draw(
      'M-94 193 Q96 117 154 21 C208 -60 288 -45 312 -4 Q257 -34 215 63 Q191 123 148 227Z',
      gradient(204, -15, 110, 180, [light, '#236b78', '#0c344b', dark]),
    )
    for (let i = 0; i < 62; i++) {
      const k = i * 2.5
      draw(
        `M${-102 + 2 * k} 187 Q${106 + k * 0.57} ${103 + k * 0.18} ${158 + k * 0.49} ${12 + k * 0.19}Q${215 + k * 0.26} ${-72 + k * 0.33} 300 -11`,
        null,
        i % 7 === 0 ? light : i % 3 === 0 ? '#31888e' : '#071e3377',
        random(0.4, 2.6),
      )
    }
    n(800, (i) => {
      const a = random(3.25, 5.76)
      const x = 252 + 94 * Math.cos(a),
        y = 63 + 96 * Math.sin(a)
      const dist = Math.pow(random(), 3) * 73
      dot(
        x + dist * 0.42,
        y - dist + random(-8, 15),
        random(0.3, 6) * (1 - dist / 82),
        i % 4 === 1 ? light : '#d1f5ce',
      )
    })
    n(27, (i) =>
      draw(
        `M${225 + random(-21, 38)} -32 q${random(34, 76)} ${random(-24, 36)} ${random(58, 90)} ${random(1, 91)}`,
        null,
        i % 3 ? light : cream,
        random(0.8, 3.8),
      ),
    )
    ctx.restore()
  }
  function ship() {
    ctx.save()
    ctx.translate(934, 688)
    ctx.rotate(-0.14)
    glow(-9, -58, 156, '#ff521272')
    draw('M-93 -31L46 -24L102 -47L53 3L-55 7Z', dark)
    draw('M-94 -34L48 -29L106 -51L57 -34L41 -22L-91 -30Z', gold)
    draw('M-79 -23L51 -15L88 -35L53 -7L-67 -11Z', '#632626')
    line(-12, -178, -8, -20, dark, 5)
    line(-13, -172, 82, -42, '#f9bb63', 1.3)
    line(-14, -171, -77, -28, '#71372c', 2)
    draw(
      'M-9 -162 Q65 -112 75 -58 Q29 -68 -12 -39 Q2 -96 -9 -162',
      gradient(2, -150, 24, -24, [gold, '#ff6923', '#b4301a']),
      cream,
      2.2,
    )
    draw('M-16 -151Q-71 -116 -96 -59Q-63 -69 -16 -41Z', '#a92a1c', red, 1.5)
    n(8, (i) => draw(`M-8 ${-161 + i * 15} L${2 + i * 8} ${-152 + i * 13}`, null, '#ffbc54', 1))
    draw('M30 -123L48 -90L32 -99L9 -87L26 -116L30 -100Z', cream)
    draw('M-12 -175 C-46 -202 -82 -160 -111 -191 Q-97 -157 -56 -170 L-71 -156 Q-36 -174 -12 -162Z', red)
    draw('M-127 -26L-103 -33L-75 -8Z', white)
    glow(-49, -46, 31, '#ff8400')
    dot(-49, -46, 6, cream, 9)
    ctx.restore()
  }
  function sea() {
    box(0, 577, 1600, 333, gradient(0, 577, 0, 900, ['#387674', '#0a4658', '#09263c']))
    n(210, () =>
      dot(
        random(702, 1150),
        random(574, 688),
        random(2, 46),
        random() < 0.5 ? '#ffcd87' : '#ffc96a66',
        random(0.4, 2),
      ),
    )
    tide(2, 612, 20, '#164758', '#77b8a3')
    curl(1710, 501, 1.14, -1)
    curl(478, 562, 0.9)
    tide(13, 672, 33, '#0c4758', '#73cabc')
    ship()
    tide(2.7, 727, 35, '#0e374e', '#a2ead5')
    curl(1740, 621, 1.63, -1)
    curl(335, 651, 1.37, 1)
    tide(15, 820, 59, '#0a2638', '#67b9ae')
    tide(4.7, 912, 73, '#061724', '#3e7c80')
  }
  function embers() {
    n(201, () => {
      const x = random(342, 1600),
        y = random(266, 892),
        r = random(0.12, 1) ** 3 * 4
      if (x > 808 && x < 1178 && y < 526) return
      if (r > 2.5) glow(x, y, r * 6, '#ff702331')
      dot(x, y, r, random() > 0.2 ? '#ff782e' : '#ffda74', r * 0.39, random(-1, -0.3))
    })
  }
  function ink() {
    const noise = document.createElement('canvas')
    noise.width = noise.height = 180
    const c = noise.getContext('2d')
    const img = c.createImageData(180, 180)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = random(0, 1) > 0.42 ? 255 : 0
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = random(0, 16)
    }
    c.putImageData(img, 0, 0)
    box(0, 0, 1600, 900, ctx.createPattern(noise, 'repeat'))
  }
  const scale = Math.min(1.7, Math.max(0.8, (innerWidth * devicePixelRatio) / 1600))
  canvas.width = Math.round(1600 * scale)
  canvas.height = Math.round(900 * scale)
  ctx.scale(canvas.width / 1600, canvas.height / 900)
  sky()
  colossus()
  sea()
  box(
    0,
    0,
    1060,
    900,
    gradient(0, 0, 1060, 0, ['#020b16', '#061321f2', '#081726c9', '#0c1c2c13', '#0b203000']),
  )
  embers()
  ink()
}
