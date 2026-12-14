import { clockRates } from './journey'

// All geometry is in a 640 × 400 drawing space. Scales and seals use the
// same numerals in both versions of the game.
export type Instrument = { time: number } & (
  | { kind: 'wind'; charge: number }
  | { kind: 'clock'; rate: number }
  | { kind: 'mind'; turns: readonly boolean[]; pulse: number }
  | { kind: 'city'; pressure: number }
)

type Context = CanvasRenderingContext2D
type Paint = string | CanvasGradient
const { PI, sin, cos } = Math
const turn = 2 * PI
const ink = '#102329',
  brass = '#dfac60',
  gold = '#ffe7a5',
  pearl = '#fff4ce'
const black = '#061a22'
const metal = ['#754126', '#edc474', '#fff1b9', '#cd8b40', '#774224', '#dead63', '#643a27']
const copper = ['#5f3123', '#db7947', '#ffca84', '#b85731', '#73351f', '#e49352', '#643723']
const green = ['#163133', '#3b8886', '#65b0a4', '#296367', '#164448', '#235458', '#0b252b']
const lacquer = ['#6d281f', '#de552e', '#ff9a54', '#d84822', '#892619', '#be3921', '#69221b']

function shade(c: Context, x: number, y: number, dx: number, dy: number, colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function glow(c: Context, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function paint(c: Context, path: Path2D, fill?: Paint, stroke?: Paint, width = 1.5) {
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(path)
  }
}

function draw(c: Context, d: string, fill?: Paint, stroke?: Paint, width = 1.5) {
  paint(c, new Path2D(d), fill, stroke, width)
}

function circle(c: Context, x: number, y: number, r: number, fill?: Paint, stroke?: Paint, width = 1.5) {
  c.beginPath()
  c.arc(x, y, r, 0, turn)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke()
  }
}

function arc(
  c: Context,
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  stroke: Paint,
  width = 1.5,
) {
  c.beginPath()
  c.arc(x, y, r, from, to)
  c.strokeStyle = stroke
  c.lineWidth = width
  c.stroke()
}

function plate(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: Paint,
  stroke: Paint = ink,
  width = 1.5,
) {
  const p = new Path2D()
  p.roundRect(x, y, w, h, r)
  paint(c, p, fill, stroke, width)
}

function band(c: Context, x: number, y: number, w: number, h: number, colors = metal, vertical = false) {
  plate(c, x, y, w, h, Math.min(4, w / 3, h / 3), shade(c, x, y, vertical ? w : 0, vertical ? 0 : h, colors))
}

function jewel(c: Context, x: number, y: number, r: number, colors = metal) {
  circle(c, x, y, r, shade(c, x - r * 0.68, y - r * 0.73, r * 1.36, r * 1.46, colors), ink, 1.8)
  if (r > 6) arc(c, x, y, r - 1.8, PI, PI * 1.56, '#fff4caac', 1.5)
}

function rivet(c: Context, x: number, y: number, r = 4.6) {
  jewel(c, x, y, r)
  draw(c, `M${x - r * 0.46} ${y + r * 0.46}l${r * 0.92} ${-r * 0.92}`, undefined, '#654230', 1.3)
}

function tube(c: Context, d: string, width = 12) {
  const route = new Path2D(d)
  paint(c, route, undefined, ink, width + 4)
  paint(c, route, undefined, '#824427', width)
  c.save()
  c.translate(-1, -1)
  paint(c, route, undefined, '#da8a48', width * 0.6)
  c.translate(-1, -1)
  paint(c, route, undefined, '#ffe69a', width * 0.2)
  c.restore()
}

function feet(c: Context, x: number, y: number, w: number) {
  plate(c, x - 10, y + 8, w + 20, 25, 12, '#03111950', '#0000')
  for (const px of [x + 9, x + w - 49]) band(c, px, y + 13, 40, 15)
  band(c, x + 6, y - 3, w - 12, 20, green)
  band(c, x + 1, y - 6, w - 2, 7)
  band(c, x, y + 13, w, 6)
  for (const px of [x + 19, x + w - 19]) rivet(c, px, y + 7, 4)
}

function star(c: Context, x: number, y: number, r: number, color: Paint) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  draw(c, 'M0 -1Q.08 -.08 .85 0Q.08 .08 0 1Q-.08 .08 -.85 0Q-.08 -.08 0 -1', color)
  c.restore()
}

function ticks(
  c: Context,
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  count: number,
  major: number,
  color: Paint,
  size = 9,
) {
  c.save()
  c.translate(x, y)
  c.rotate(from)
  for (let i = 0; i <= count; i++) {
    const key = i % major === 0
    c.fillStyle = color
    c.fillRect(
      r - (key ? size : size * 0.55),
      key ? -1.25 : -0.62,
      key ? size : size * 0.55,
      key ? 2.5 : 1.24,
    )
    c.rotate((to - from) / count)
  }
  c.restore()
}

function numeral(c: Context, s: string, x: number, y: number, size: number, color: Paint) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold ' + size + 'px Georgia, serif'
  c.fillText(s, x, y)
}

function glass(c: Context, x: number, y: number, w: number, h: number) {
  const shine = shade(c, x, y, w, 0, [
    '#effffa06',
    '#e2fff723',
    '#e8fff950',
    '#ffffff07',
    '#fff0',
    '#fff0',
    '#fff0',
    '#fff0',
    '#91d8ea37',
    '#fff0',
  ])
  plate(c, x, y, w, h, 6, shine, '#e3f5db72')
  plate(c, x + w * 0.13, y + 7, w * 0.062, h * 0.47, w * 0.026, '#fffbe89a', '#fff0')
}

function manometer(c: Context, x: number, y: number, q: number) {
  const start = PI * 0.76,
    end = PI * 2.24
  jewel(c, x, y, 80)
  circle(c, x, y, 72, '#744022', gold, 1.3)
  circle(c, x, y, 68, shade(c, x, y - 68, 0, 136, ['#b49268', '#feeeca', '#f0deb0', '#cfab70']), ink, 3)
  circle(c, x, y, 62, undefined, '#85663d', 1.2)
  arc(c, x, y, 57, start, end, '#b48955', 5)
  if (q > 0) arc(c, x, y, 57, start, start + q * (end - start), q > 0.98 ? '#217978' : '#c64829', 5)
  ticks(c, x, y, 52, start, end, 40, 5, '#423125', 10)
  numeral(c, '0', x - 27, y + 20, 13, ink)
  numeral(c, '50', x, y - 32, 13, ink)
  numeral(c, '100', x + 25, y + 20, 12, ink)
  for (const s of [-1, 1]) rivet(c, x + s * 53, y + 53, 4.3)
  c.save()
  c.translate(x, y)
  c.rotate(start + q * (end - start))
  draw(c, 'M-16 -3 L51 0 -16 3Z', '#be321b', '#6e251a', 1.2)
  circle(c, -12, 0, 4.3, '#ad2e1a')
  c.restore()
  jewel(c, x, y, 8)
  const on = q >= 0.99
  circle(c, x, y + 40, 10, on ? '#ffee91' : '#11393b', '#7b5438', 3)
  if (on) glow(c, x, y + 40, 30, '#ffdf6799')
  star(c, x, y + 40, 7, on ? pearl : '#6ca79e')
}

function bellows(c: Context, charge: number) {
  const top = 119 + 42 * (1 - cos(charge * PI * 6))
  const x = 137
  for (const s of [-1, 1]) {
    const stem = x + 88 * s
    band(c, stem - 6, 99, 12, 231, metal, true)
    band(c, stem - 12, 315, 24, 29, green, true)
    jewel(c, stem, 97, 10)
    band(c, stem - 9, 104, 18, 9)
  }
  band(c, x - 9, top - 47, 18, 58, metal, true)
  band(c, x - 69, top - 64, 138, 24, lacquer)
  for (const s of [-1, 1]) {
    band(c, x + 59 * s - 6, top - 66, 12, 28)
    jewel(c, x + 69 * s, top - 52, 8)
  }
  band(c, x - 17, top - 67, 34, 30, metal, true)
  rivet(c, x, top - 52, 7)
  const step = (317 - top) / 8
  plate(c, 81, top, 112, 317 - top, 3, '#42231d')
  for (let i = 0; i < 8; i++) {
    const y = top + i * step
    const bottom = y + step
    draw(
      c,
      `M81 ${y} H193 L210 ${y + step * 0.4} L193 ${bottom} H81 L64 ${y + step * 0.4}Z`,
      shade(c, 64, y, 0, step, ['#6c351f', '#d38544', '#a54b29', '#62241e', '#29191b']),
      ink,
      1,
    )
    draw(c, `M91 ${y + 2}h16l-9 ${step * 0.33}H75Z`, '#ffda8a59')
    draw(c, `M64 ${y + step * 0.4}h146`, undefined, '#f4af62', 1.6)
  }
  band(c, 39, top - 10, 196, 24, green)
  band(c, 37, top + 9, 200, 7)
  for (const s of [-1, 1]) rivet(c, x + 88 * s, top + 1, 6)
  band(c, 60, 314, 154, 18)
  band(c, 51, 331, 172, 12, green)
}

function pump(c: Context, t: number, q: number) {
  glow(c, 326, 206, 211, '#448e8c34')
  tube(c, 'M204 328 H269 Q309 328 309 288 V180')
  tube(c, 'M327 201 V241 Q327 268 354 268 H411 Q449 268 449 230')
  for (const x of [309, 327]) band(c, x - 11, 203, 22, 20, metal, true)
  band(c, 291, 222, 54, 8)
  band(c, 291, 233, 54, 8)
  // A sweep of air travelling through the delivery pipe.
  for (let i = 0; i < 4; i++) {
    const f = (i / 4 + t * 0.48) % 1
    const x = 346 + 73 * f
    star(c, x, 265, 3 + q * 4, pearl)
  }
  tube(c, 'M472 130V68Q472 46 495 46H519Q545 46 545 67V133', 10)
  tube(c, 'M550 301H571Q597 301 597 275V162Q597 140 569 140H550', 8)
  bellows(c, q)
  manometer(c, 318, 131, q)
  // Removable air cylinder, with a graduated glass sleeve.
  const y = 303 - 193 * q
  const w = 116,
    x = 451
  plate(c, x, 104, w, 206, 8, shade(c, x, 0, w, 0, ['#061f2a', '#285158', '#164048', '#06222d']), ink, 6)
  if (q > 0) {
    plate(c, x, y, w, 304 - y, 3, shade(c, x, y, 0, 304 - y, ['#ffde73', '#e19332', '#b85626']), '#efa545')
    glow(c, 510, y, 72, '#ffe57771')
    draw(c, `M452 ${y}H566`, undefined, pearl, 3.4)
    for (let i = 0; i < 24; i++) {
      const f = (t * (0.22 + (i % 7) * 0.018) + i * 0.614) % 1
      const py = 303 - f * 191
      if (py < y + 4) continue
      circle(c, 467 + ((i * 37) % 83) + 5 * sin(9 * f + i), py, 1 + (i % 3) * 0.5, '#fff5bdba')
    }
  }
  for (let i = 0; i <= 10; i++) {
    const major = i % 5 === 0
    const yy = 303 - 19.3 * i
    draw(c, `M559 ${yy}h${major ? -31 : -17}`, undefined, '#062634b3', major ? 4 : 3)
    draw(c, `M559 ${yy - 1}h${major ? -31 : -17}`, undefined, gold, major ? 2.4 : 1.5)
  }
  glass(c, x, 104, w, 206)
  for (const px of [442, 565]) band(c, px, 98, 11, 218, metal, true)
  for (const top of [78, 304]) {
    band(c, 434, top, 150, 30, green, true)
    band(c, 431, top, 156, 7)
    band(c, 431, top + 24, 156, 7)
    for (const px of [448, 570]) rivet(c, px, top + 15)
  }
  for (const px of [472, 545]) band(c, px - 12, 64, 24, 14)
  band(c, 450, 334, 118, 9)
  feet(c, 24, 346, 592)
}

const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
const finishes = [
  ['#331f23', '#8c432d', '#bb6940', '#823327', '#562828', '#65251e', '#321d1b'],
  ['#141b30', '#4d5a90', '#9c9dc2', '#3f5276', '#252e4e', '#3c5074', '#1a2033'],
  ['#1d3022', '#528060', '#c3c678', '#667f49', '#394d35', '#59714b', '#22351f'],
]

function waxSeal(c: Context, index: number) {
  c.save()
  c.translate(108, 260)
  draw(c, 'M-15 -40L10 -40L20 43L3 36L-9 47Z', shade(c, -12, 0, 27, 0, lacquer), ink, 2)
  draw(c, 'M-11 -38L-6 40M6 -38L15 37', undefined, brass, 2)
  rivet(c, -2, -37, 5)
  circle(c, 2, 2, 27, '#0f10136e')
  draw(
    c,
    'M-19 -19Q-12 -27 -3 -27Q10 -26 11 -24Q24 -20 26 -6L28 3Q26 19 12 24Q1 28 -10 25Q-25 22 -27 3Q-29 -8 -19 -19Z',
    shade(c, 0, -26, 0, 52, ['#ffad6b', '#e45028', '#85311c', '#c53923']),
    ink,
    1.8,
  )
  circle(c, 0, 0, 21, '#85221c', '#ffb054', 1.4)
  circle(c, 0, 0, 18, '#b3351e', '#7a240e', 1.2)
  numeral(c, roman[index + 1], 0, 2, 19, pearl)
  c.restore()
}

function clock(c: Context, x: number, t: number, index?: number) {
  const enamel = index === undefined ? green : finishes[index]
  c.save()
  c.translate(x, 0)
  glow(c, 0, 157, 163, '#5ca89e2d')
  const body = 'M-108 336V117A108 89 0 0 1 108 117V336Q108 348 95 348H-95Q-108 348 -108 336Z'
  draw(c, body, shade(c, -110, 0, 220, 0, enamel), ink, 5)
  draw(c, body, undefined, brass, 1.6)
  // Cutaway and the tick scale under the pendulum.
  plate(c, -92, 123, 184, 219, 33, shade(c, 0, 203, 0, 130, ['#061a20', '#153339', black]), ink, 5)
  plate(c, -90, 123, 180, 217, 33, '#0000', brass)
  for (let i = -3; i <= 3; i++) {
    const xx = i * 21
    band(c, xx - 3, 203, 6, 65 + Math.abs(i) * 8, metal, true)
  }
  arc(c, 0, 133, 199, 1.195, 1.946, '#ae8b52')
  ticks(c, 0, 133, 198, 1.21, 1.93, 24, 6, '#cdaf74', 8)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    band(c, 90, 121, 20, 219, metal, true)
    draw(
      c,
      'M86 118Q126 108 117 77Q115 67 108 71C98 77 116 91 104 96L86 100Z',
      shade(c, 97, 69, 17, 49, metal),
      ink,
      2,
    )
    jewel(c, 111, 77, 5)
    for (const top of [126, 212, 314]) {
      band(c, 85, top, 30, 15, enamel, true)
      band(c, 84, top - 3, 32, 7)
      band(c, 84, top + 11, 32, 6)
    }
    jewel(c, 95, 112, 15)
    rivet(c, 95, 112, 7)
    c.restore()
  }
  feet(c, -123, 344, 246)
  // A sliding brass glint stays world-oriented as the bob swings.
  const swing = 0.334 * sin(t * PI)
  c.save()
  c.translate(0, 133)
  c.rotate(swing)
  band(c, -7, 40, 14, 138, metal, true)
  band(c, -13, 128, 26, 9)
  c.translate(0, 162)
  c.rotate(-swing)
  jewel(c, 0, 0, 27)
  circle(c, 0, 0, 20, undefined, '#693d24', 1.2)
  circle(c, 0, 0, 17, undefined, gold, 1.3)
  star(c, 0, 0, 15, '#77512a')
  star(c, 0, 0, 11, pearl)
  c.restore()

  // Winding crown, bezel and ivory face.
  band(c, -14, 14, 28, 25, metal, true)
  band(c, -23, 12, 46, 10)
  jewel(c, 0, 130, 108)
  circle(c, 0, 130, 98, shade(c, -100, 0, 200, 0, enamel), ink, 2.5)
  circle(c, 0, 130, 94, undefined, gold, 2)
  circle(c, 0, 130, 88, shade(c, -36, 40, 72, 176, ['#ae8860', '#f7e5bd', '#fff0ca', '#d7b57c']), ink, 3)
  ticks(c, 0, 130, 83, 0, turn, 60, 5, '#493923', 9)
  circle(c, 0, 130, 46, undefined, '#b99560', 1.4)
  circle(c, 0, 130, 43, undefined, '#b99560', 0.8)
  for (let i = 0; i < 12; i++) {
    const a = (turn * i) / 12
    numeral(c, roman[i], sin(a) * 61, 131 - cos(a) * 61, 16, ink)
    if (i % 3 === 0) rivet(c, 102 * sin(a + 0.66), 130 - 102 * cos(a + 0.66), 4)
  }
  star(c, 0, 155, 12, '#aa8752')
  for (const [a, h] of [
    [-0.98, 45],
    [0.84, 64],
  ]) {
    c.save()
    c.translate(0, 130)
    c.rotate(a)
    draw(c, `M-3 7V-22L-6 -32L0 -${h}L6 -32L3 -22V7Z`, ink, '#59402a', 1)
    c.restore()
  }
  c.save()
  c.translate(0, 130)
  c.rotate((t * turn) / 4)
  draw(c, 'M-3 20V-58L0 -80L3 -58V20Z', '#d63619', '#922b1e', 0.9)
  circle(c, 0, 20, 6, '#d63619')
  c.restore()
  jewel(c, 0, 130, 8)
  circle(c, 0, 130, 3.8, '#762e20')
  draw(c, 'M-82 134 A82 82 0 0 1 23 51 Q-44 58 -82 134Z', '#fffff86b')
  arc(c, 0, 130, 86, 3.36, 4.63, '#fff4d390', 2)
  arc(c, 0, 130, 86, 0.13, 0.94, '#fff4d390', 2)
  if (index !== undefined) waxSeal(c, index)
  c.restore()
}

function gate(c: Context, x: number, angle: number, active: boolean, t: number, index: number) {
  const light = active ? gold : '#89acac'
  c.save()
  c.translate(x, 200)
  // A pair of hair springs holds the foil at its hinges.
  for (const s of [-1, 1]) {
    c.save()
    c.scale(1, s)
    band(c, -13, 65, 26, 34, metal, true)
    band(c, -22, 79, 44, 9)
    band(c, -26, 92, 52, 10)
    c.restore()
  }
  jewel(c, 0, 0, 73)
  circle(
    c,
    0,
    0,
    66,
    shade(c, -28, -65, 56, 130, ['#071921', '#14343b', active ? '#92602b' : '#23434a']),
    ink,
    3,
  )
  circle(c, 0, 0, 62, undefined, light, 1)
  ticks(c, 0, 0, 59, 0, turn, 32, 4, '#dbbd8070', 7)
  for (const a of [PI * 0.25, PI * 0.75, PI * 1.25, PI * 1.75]) rivet(c, 69 * cos(a), 69 * sin(a), 4.4)
  if (active) glow(c, 0, 0, 65, '#f5aa4642')
  // The through-channel darkens beyond the first obstruction.
  const open = angle < 0.1
  draw(c, 'M-76 -15H76V15H-76Z', black, ink, 1)
  for (const s of [-1, 1]) {
    for (const sign of [-1, 1]) {
      band(c, s * 69 - 8, sign * 16 - 7, 16, 14, metal, true)
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = (i - 1) * 7
    draw(c, `M-72 ${y}H${open ? 72 : 0}`, undefined, active ? '#ffc857a6' : '#57737550', 1.5)
  }
  // A tiny movement in the leaf remains visible when it lies in the stream.
  c.save()
  c.rotate(angle + (active && open ? 0.084 * sin(t * 7 - index * 1.2) : 0))
  const leaf = shade(c, 0, -12, 0, 24, ['#8c501d', '#fff397', '#ed9824', '#ffd561', '#864319'])
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, side)
    draw(c, 'M0 0Q27 -22 57 0Q31 16 0 0Z', leaf, '#9d5f2b', 2.5)
    draw(c, 'M7 -1Q27 -5 55 0', undefined, '#fff2a1', 2.4)
    for (let u = 18; u <= 40; u += 9) draw(c, `M${u} -1l10 -8M${u} 0l9 7`, undefined, '#82532877', 1)
    c.restore()
  }
  jewel(c, 0, 0, 12)
  circle(c, 0, 0, 6, active ? (open ? '#fff4ab' : '#da4726') : '#37615d', ink, 1.8)
  c.restore()
  jewel(c, 0, 114, 18)
  circle(c, 0, 114, 14, '#0f3436', ink, 1)
  numeral(c, roman[index + 1], 0, 115, 16, light)
  c.restore()
}

function lattice(c: Context, t: number, angles: readonly number[], pulse: number) {
  const xs = [160, 320, 480]
  const first = angles.findIndex((a) => a >= 0.1)
  const stop = first === -1 ? 591 : xs[first] - 9
  glow(c, 320, 200, 288, '#37817b3a')
  // Arched wire mesh behind the three linked gates.
  plate(
    c,
    59,
    85,
    522,
    230,
    110,
    shade(c, 0, 86, 0, 230, ['#17494f', '#071f29', '#061620', '#1e4b4e']),
    ink,
    4,
  )
  plate(c, 61, 87, 518, 226, 108, '#0000', '#bd9855', 2)
  c.save()
  c.clip(new Path2D('M175 92H465A108 108 0 0 1 465 308H175A108 108 0 0 1 175 92Z'))
  for (let i = -25; i < 36; i++) {
    draw(c, `M${i * 26} 92l218 216m-218 0l218 -216`, undefined, '#64a99b40', 1)
  }
  c.restore()
  for (let s = 0; s < 2; s++) {
    c.save()
    if (s) {
      c.translate(640, 400)
      c.scale(-1, -1)
    }
    tube(c, 'M66 171V119Q66 68 118 68H522Q574 68 574 119V169', 11)
    tube(c, 'M109 137V121Q109 112 119 112H519Q531 112 531 124V140', 6)
    for (let i = 0; i < 3; i++) {
      const x = xs[i]
      band(c, x - 7, 58, 14, 47, metal, true)
      if (!s) jewel(c, x, 62, 13)
    }
    c.restore()
  }
  band(c, 29, 174, 582, 52, green)
  plate(c, 30, 183, 580, 34, 11, black, brass)
  xs.forEach((x, i) => gate(c, x, angles[i], first === -1 || i <= first, t, i))
  // A continuous set of streamlines enters each aligned gate.
  glow(c, stop, 200, 49, '#ffbe374a')
  if (first !== -1) {
    // The stream strikes the upstream face of the closed leaf and fans out.
    for (let i = 0; i < 14; i++) {
      const f = (t * 1.28 + i * 0.683) % 1
      const y = 200 + (i % 2 ? -1 : 1) * f * (23 + 4 * (i % 6))
      circle(c, stop - 3 - f * f * (12 + (i % 3) * 9), y, 2.7 * (1 - f), '#ffde77')
    }
    glow(c, stop, 200, 35 + sin(t * 7) * 4, '#ffb82a85')
  }
  for (let i = 0; i < 3; i++) {
    const y = 200 + (i - 1) * 7
    const end = stop - 49
    const wobble = 5 * sin(4 * t + i)
    const curve = `M49 ${y}q${end / 4} ${wobble} ${end / 2} 0t${end / 2} 0`
    draw(c, curve, undefined, '#ffc85350', 5)
    draw(c, curve, undefined, '#fff29e', 1.25)
  }
  for (let i = 0; i < 31; i++) {
    const x = 49 + ((i * 89 + t * (108 + 12 * (i % 6))) % 542)
    if (x > stop) continue
    const y = 200 + ((i % 3) - 1) * 8 + 2 * sin(t * 4 + i)
    if (i % 4 === 0) star(c, x, y, 6, pearl)
    else circle(c, x, y, 1.8, pearl)
  }
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(640, 0)
      c.scale(-1, 1)
    }
    band(c, 20, 162, 37, 76, metal, true)
    band(c, 14, 174, 16, 52, green, true)
    band(c, 44, 157, 14, 86)
    jewel(c, 38, 200, 16)
    const lit = !side || first === -1
    circle(c, 38, 200, 10, lit ? '#ffda6b' : '#183943', ink, 2)
    if (lit) glow(c, 38, 200, 33, '#ffbe477a')
    star(c, 38, 200, 8, lit ? pearl : '#609089')
    c.restore()
  }
  if (first === -1 && pulse > 0) {
    const x = 38 + 564 * pulse
    glow(c, x, 200, 77, '#ffd241ba')
    glow(c, x, 200, 36, '#fff4bb')
    star(c, x, 200, 36, '#fffdda')
  }
}

function column(c: Context, x: number, f: number) {
  const top = 80,
    bottom = 300,
    y = bottom - (bottom - top) * f
  const fill = shade(c, x - 20, 0, 40, 0, ['#aa4620', '#ffc852', '#ffe678', '#e9871f', '#9c4b22'])
  band(c, x - 34, 54, 68, 275, green, true)
  plate(c, x - 23, 71, 46, 237, 6, black, brass, 2)
  plate(c, x - 19, y, 38, bottom - y + 5, 3, fill, '#ffd26c', 1.3)
  draw(c, `M${x - 21} ${y}h42`, undefined, pearl, 3)
  for (let i = 0; i <= 10; i++) {
    const yy = bottom - ((bottom - top) * i) / 10
    const d = `M${x + 22} ${yy}h${i % 5 === 0 ? -18 : -11}`
    draw(c, d, undefined, ink, 4)
    draw(c, d, undefined, pearl, 1.5)
  }
  glass(c, x - 22, 71, 44, 237)
  for (const py of [51, 311]) {
    band(c, x - 37, py, 74, 16, metal, true)
    band(c, x - 39, py + 11, 78, 6)
    rivet(c, x - 26, py + 6, 4)
    rivet(c, x + 26, py + 6, 4)
  }
  band(c, x - 17, 42, 34, 10)
  jewel(c, x, 37, 9)
  glow(c, x, y, 41, '#ffcb5766')
}

function spire(c: Context, x: number, y: number, size: number, lit: boolean) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  draw(c, 'M-25 0H25V180H-25Z', lit ? '#d49c62' : '#2b5555', ink, 2)
  draw(c, 'M-25 0H7V180H-25Z', lit ? '#f5d594' : '#61827a')
  for (let i = -1; i <= 1; i++) {
    const left = i * 15 - 4
    draw(c, `M${left} 41 v-19a4 6 0 0 1 8 0v19Z`, lit ? ink : '#ffc765', ink, 1.5)
    draw(c, `M${left} 80 v-19a4 6 0 0 1 8 0v19Z`, lit ? '#486361' : '#e6b56f', ink, 1)
  }
  band(c, -29, 43, 58, 6)
  draw(c, 'M-29 0Q-32 -22 -13 -33L0 -45L13 -33Q32 -22 29 0Z', shade(c, -30, 0, 60, 0, green), ink, 2)
  draw(c, 'M-9 0Q-10 -33 0 -45Q14 -32 12 0M0 -45V-59', undefined, brass, 2)
  band(c, -31, -2, 62, 8)
  jewel(c, 0, -59, 4)
  c.restore()
}

function skyline(c: Context, t: number, pressure: number) {
  const dome = new Path2D('M126 263V226A194 194 0 0 1 514 226V263Z')
  paint(c, dome, shade(c, 0, 29, 0, 224, ['#0e3347', '#47909b', '#ffba7c', '#ffd98f', '#914a30']), ink, 6)
  c.save()
  c.clip(dome)
  glow(c, 246, 151, 145, '#ffdd8fa8')
  circle(c, 246, 151, 34, '#ffe9aa')
  glow(c, 246, 151, 52, '#fff3b336')
  for (let i = 0; i < 42; i++) {
    const px = 131 + ((i * 73 + t * (4 + (i % 3))) % 375),
      py = 40 + ((i * 57) % 131) + 4 * sin(i + 2 * t)
    if (i % 10 === 0) star(c, px, py, 5, '#fff7cf')
    else circle(c, px, py, 1.3, '#fff7cf')
  }
  // Quarter-circle ribs recede through the sunset behind the buildings.
  draw(
    c,
    'M197 251Q198 65 310 33M443 251Q442 65 330 33M320 33V195M122 129Q320 215 518 129',
    undefined,
    '#153b463e',
    2.4,
  )
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 22; i++) {
      const x = i * 20 + 117,
        y = 147 + ((i * 47 + layer * 13) % 61) + layer * 34
      c.fillStyle = layer ? '#3e5960' : '#855e49b0'
      c.fillRect(x, y, 20, 266 - y)
      if (i % 3 === 1) circle(c, x + 10, y, 10, c.fillStyle)
      if (i % 2 === 0) c.fillRect(x + 8, y - 14, 4, 26)
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = 135 + ((t * 35 + 76 * j) % 398),
      y = 89 + ((j * 21) % 78)
    draw(c, `M${x} ${y}q-12 -6 -23 0t-23 0`, undefined, `rgba(255,246,205,${0.62 * (1 - pressure)})`, 2.4)
  }
  spire(c, 190, 184, 0.78, false)
  spire(c, 399, 149, 0.87, true)
  spire(c, 447, 208, 0.68, false)
  draw(c, 'M116 177Q250 270 320 152Q380 248 521 164', undefined, '#1b4248', 3)
  for (const x of [230, 264, 368, 476]) {
    band(c, x - 5, x === 368 ? 152 : 192, 10, 110, copper, true)
    band(c, x - 10, x === 368 ? 147 : 187, 20, 7)
  }
  tube(c, 'M131 241Q163 241 163 215V211Q163 202 176 202H279Q297 202 297 221V272', 8)
  tube(c, 'M343 274V230Q343 212 357 212H479Q495 212 495 232', 8)
  spire(c, 310, 143, 1.18, true)
  // The pennant hangs down completely when every pressure has equalized.
  const wind = 1 - pressure,
    flutter = 4 * sin(t * 7) * wind
  const dx = 11 + 34 * wind,
    dy = 32 * pressure + flutter
  draw(c, `M310 76q14 -5 ${dx} ${dy}l-10 5l10 10q-14 -6 ${-dx} ${-dy}Z`, '#d54a27', '#7d2d20', 1.2)
  for (let i = 0; i < 14; i++) {
    const x = 120 + i * 30,
      y = 212 + ((i * 7) % 31)
    draw(c, `M${x} 275V${y}l15 -12l15 12V275Z`, i % 2 ? '#22505a' : '#133740', ink, 1.3)
    for (let j = 0; j < 3; j++) {
      c.fillStyle = (i * 2 + j) % 4 === 1 ? '#2e6363' : '#ffce6e'
      c.fillRect(x + 5 + j * 8, y + 6, 4, 8)
    }
  }
  c.fillStyle = `rgba(12,37,71,${0.35 * pressure})`
  c.fillRect(122, 28, 396, 241)
  draw(c, 'M160 243Q144 116 279 48Q189 115 181 243Z', '#f7fdd427')
  arc(c, 320, 226, 185, 3.38, 4.39, '#effffe99', 3)
  arc(c, 320, 226, 185, 5.5, 6.18, '#effffe6a', 2)
  c.restore()
  paint(c, dome, undefined, brass, 4)
  paint(c, dome, undefined, pearl, 1)
  jewel(c, 320, 30, 11)
  band(c, 292, 30, 56, 7)
}

function city(c: Context, t: number, pressure: number) {
  glow(c, 320, 189, 220, '#7bb6ae3b')
  tube(c, 'M65 306V328Q65 347 84 347H227')
  tube(c, 'M575 81H524Q492 81 492 115V201')
  skyline(c, t, pressure)
  column(c, 64, 1)
  column(c, 576, pressure)
  // Under the city is the compressed air supply. The pipes deliver it upward.
  band(c, 116, 254, 408, 19, green, true)
  band(c, 106, 249, 428, 9)
  band(c, 111, 268, 418, 6)
  for (const x of [127, 147, 492, 512]) rivet(c, x, 263)
  for (const x of [212, 260, 320, 380, 428]) {
    band(c, x - 11, 273, 22, 44, copper, true)
    const y = 299 - ((t * 56 + x) % 25)
    draw(c, `M${x - 6} ${y}l6 -4l6 4`, undefined, '#ffecab', 2.4)
  }
  plate(c, 153, 295, 334, 74, 37, shade(c, 0, 295, 0, 74, green), ink, 3)
  plate(
    c,
    169,
    306,
    302,
    52,
    26,
    shade(c, 0, 306, 0, 52, ['#cf6020', '#ffcc47', '#ffec88', '#ffb139', '#954215']),
    ink,
    3,
  )
  for (let i = 0; i < 28; i++) {
    const x = 196 + ((i * 19 + t * 31) % 244),
      y = 318 + ((i * 8) % 31)
    circle(c, x, y, 1.3 + (i % 3) * 0.6, '#fffac794')
  }
  draw(c, 'M190 315H450', undefined, '#fff8d7a6', 2.6)
  for (const x of [207, 259, 381, 433]) {
    band(c, x - 8, 291, 16, 80, metal)
    rivet(c, x, 302, 4)
    rivet(c, x, 359, 4)
  }
  jewel(c, 320, 331, 44)
  circle(c, 320, 331, 36, black, gold)
  ticks(c, 320, 331, 33, 0, turn, 24, 3, brass, 6)
  c.save()
  c.translate(320, 331)
  c.rotate(t * 2)
  for (let i = 0; i < 6; i++) {
    c.rotate(turn / 6)
    draw(c, 'M1 -1Q5 -25 18 -17Q12 -12 15 -6Z', shade(c, 7, -19, 0, 16, [gold, '#c7803e']))
  }
  c.restore()
  jewel(c, 320, 331, 6)
  for (const x of [159, 481]) band(c, x - 8, 311, 16, 42, metal, true)
}

// Keep mechanical phase continuous when changing playback speeds. A pressure
// adjustment affects the next interval without displacing earlier air particles.
type Motion = {
  kind: Instrument['kind']
  at: number
  phase: number
  rate: number
  offset: number
  alignedAt: number
  angles: number[]
}
const history = new WeakMap<Context, Motion>()

function motion(c: Context, s: Instrument) {
  const rate = s.kind === 'clock' ? s.rate : s.kind === 'city' ? 1 - s.pressure : 1
  let m = history.get(c)
  if (!m || m.kind !== s.kind || s.time < m.at) {
    m = {
      kind: s.kind,
      at: s.time,
      phase: s.time * rate,
      rate,
      offset: 0,
      alignedAt: 0,
      angles: s.kind === 'mind' ? s.turns.map((open) => (open ? 0 : PI / 2)) : [],
    }
    history.set(c, m)
  }
  const dt = s.time - m.at
  if (s.kind === 'clock' && rate === 1) {
    if (m.rate !== 1) {
      // One turn of the seconds hand equals two full pendulum swings.
      const delta = m.phase - m.at
      m.offset = delta - 4 * Math.round(delta / 4)
      m.alignedAt = m.at
    }
    const u = Math.min(1, (s.time - m.alignedAt) / 0.45)
    m.phase = s.time + m.offset * (1 - u * u * (3 - 2 * u))
  } else if (s.kind === 'mind') {
    const step = dt * 11
    for (const [i, open] of s.turns.entries()) {
      m.angles[i] = open ? Math.max(0, m.angles[i] - step) : Math.min(PI / 2, m.angles[i] + step)
    }
  } else {
    m.phase += dt * rate
  }
  m.at = s.time
  m.rate = rate
  return m
}

export function drawInstrument(c: Context, state: Instrument) {
  const m = motion(c, state)
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  switch (state.kind) {
    case 'wind':
      pump(c, state.time, state.charge)
      break
    case 'clock': {
      const index = clockRates.findIndex((rate) => rate === state.rate)
      if (index < 0) throw new Error('Unknown clock rate for the comparison instrument')
      clock(c, 166, state.time)
      clock(c, 474, m.phase, index)
      break
    }
    case 'mind':
      lattice(c, state.time, m.angles, state.pulse)
      break
    case 'city':
      city(c, m.phase, state.pressure)
      break
  }
  c.restore()
}
