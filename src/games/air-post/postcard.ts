// The preview and the saved PNG use the same physical artboard.
interface Postcard {
  image: HTMLImageElement
  chinese: boolean
  message: string
  signature: string
  serial: number
}
type Context = CanvasRenderingContext2D
const navy = '#183748',
  carmine = '#b43e30',
  brass = '#aa793f',
  ivory = '#fff3d9'
const { PI, sin, cos } = Math

function rule(c: Context, x: number, y: number, toX: number, toY: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(toX, toY)
  c.stroke()
}
function ring(c: Context, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * PI)
  c.stroke()
}
function star(c: Context, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 ? r * 0.28 : r
    c.lineTo(x + cos((i * PI) / 4) * radius, y + sin((i * PI) / 4) * radius)
  }
  c.fill()
}

function stationery(c: Context) {
  const stock = c.createRadialGradient(700, 500, 100, 730, 430, 1070)
  stock.addColorStop(0, '#fff9e9')
  stock.addColorStop(1, '#ecd7b4')
  c.fillStyle = stock
  c.fillRect(0, 0, 1600, 1020)
  // Two separate engraved plates, echoing traditional airmail envelopes.
  c.save()
  c.beginPath()
  c.rect(12, 12, 1576, 996)
  c.rect(30, 30, 1540, 960)
  c.clip('evenodd')
  for (let i = -20; i < 36; i++) {
    c.fillStyle = i % 2 ? carmine : navy
    c.beginPath()
    c.moveTo(i * 52, 0)
    c.lineTo(i * 52 + 31, 0)
    c.lineTo(i * 52 + 1051, 1020)
    c.lineTo(i * 52 + 1020, 1020)
    c.fill()
  }
  c.restore()
  c.lineWidth = 1.5
  c.strokeStyle = brass
  c.strokeRect(40, 40, 1520, 940)
  c.strokeRect(49, 49, 1502, 526)
  c.fillStyle = brass
  rule(c, 1136, 611, 1136, 754)
  star(c, 1136, 773, 10)
  rule(c, 1136, 792, 1136, 944)
  rule(c, 1196, 843, 1315, 843)
  star(c, 1336, 843, 10)
  rule(c, 1357, 843, 1476, 843)
}

// A miniature two-ink woodcut with individually engraved wing feathers.
function swallow(c: Context) {
  const red = '#a0352c'
  c.fillStyle = ivory
  c.strokeStyle = red
  c.lineWidth = 2
  const shape = new Path2D(
    'M-18 5 Q-23 -19 -62 -61 Q-11 -49 8 -16 ' +
      'Q21 -24 38 -20 Q52 -20 55 -13 L73 -9 L53 -7 ' +
      'Q43 8 21 13 Q-5 25 -53 55 L-27 21 L-76 29 Z',
  )
  c.fill(shape)
  c.stroke(shape)
  const wing = new Path2D('M29 -5 C8 -3 10 7 -3 17 C-21 32 -29 40 -35 64 ' + 'Q-9 49 16 28 Q33 12 29 -5Z')
  c.fill(wing)
  c.stroke(wing)
  c.lineWidth = 1.8
  c.beginPath()
  for (let i = 0; i < 4; i++) {
    c.moveTo(-42 + i * 7, -44 + i * 4)
    c.quadraticCurveTo(-18 + i * 3, -35 + i * 4, -7 + i * 4, -10)
    c.moveTo(-24 + 7 * i, 49 - 4 * i)
    c.quadraticCurveTo(-13 + i * 4, 28 + 2 * i, 12 + i * 4, 13 - 2 * i)
  }
  c.stroke()
  c.fillStyle = red
  c.beginPath()
  c.arc(44, -14, 2.8, 0, PI * 2)
  c.fill()
}

function stamp(c: Context) {
  c.save()
  c.translate(1408, 700)
  c.rotate(-0.075)
  const paper = new Path2D()
  paper.rect(-96, -112, 192, 224)
  const hole = (x: number, y: number) => {
    paper.moveTo(x + 4, y)
    paper.arc(x, y, 4, 0, 2 * PI)
  }
  for (let x = -88; x < 96; x += 16) {
    hole(x, -112)
    hole(x, 112)
  }
  for (let y = -104; y < 112; y += 16) {
    hole(-96, y)
    hole(96, y)
  }
  c.save()
  c.beginPath()
  c.rect(-96, -112, 192, 224)
  c.clip()
  c.fillStyle = ivory
  c.fill(paper, 'evenodd')
  c.restore()
  c.fillStyle = carmine
  c.fillRect(-84, -100, 168, 200)
  c.lineWidth = 1.8
  c.strokeStyle = ivory
  c.strokeRect(-79, -95, 158, 190)
  c.fillStyle = ivory
  for (const y of [-81, 81]) {
    star(c, 0, y, 8)
    for (const x of [-1, 1]) {
      rule(c, x * 13, y, x * 54, y)
      star(c, x * 64, y, 5)
    }
  }
  ring(c, 0, 0, 68)
  ring(c, 0, 0, 64)
  c.lineWidth = 0.9
  for (let i = 0; i < 96; i++) {
    const x = cos((i * PI) / 48),
      y = sin((i * PI) / 48)
    rule(c, x * 22, y * 22, x * 61, y * 61)
  }
  swallow(c)
  c.restore()
}

function cancellation(c: Context, serial: number) {
  c.save()
  c.translate(1260, 716)
  c.rotate(-0.16)
  c.globalAlpha = 0.86
  c.fillStyle = c.strokeStyle = navy
  c.lineWidth = 4
  ring(c, 0, 0, 85)
  c.lineWidth = 1.8
  ring(c, 0, 0, 79)
  ring(c, 0, 0, 62)
  for (let i = 0; i < 60; i++) {
    const x = cos((i * PI) / 30),
      y = sin((i * PI) / 30)
    rule(c, x * 66, y * 66, x * (i % 5 ? 70 : 76), y * (i % 5 ? 70 : 76))
  }
  for (const y of [-43, 43]) {
    star(c, 0, y, 8)
    for (const x of [-1, 1]) rule(c, 13 * x, y, 32 * x, y)
  }
  c.textAlign = 'center'
  c.font = '600 63px Cormorant, Georgia, serif'
  c.fillText(['V', 'I', 'II', 'III', 'IV'][serial], 0, 19)
  c.lineWidth = 3.5
  for (let j = -2; j <= 2; j++) {
    c.beginPath()
    for (let x = 94; x < 245; x++) c.lineTo(x, j * 18 + 6 * sin(((x - 94) * PI) / 46))
    c.stroke()
  }
  c.restore()
}

// Breaking on English words keeps names together. Chinese closing marks stay
// on the same line as the preceding character, even at the right margin.
function wrap(c: Context, text: string, zh: boolean, width: number) {
  const out: string[] = []
  for (const p of text.split('\n')) {
    const words = zh ? (p.match(/.[，。！？、；：”’）》」]*/gu) ?? []) : p.split(/\s+/u)
    let row = ''
    for (const word of words) {
      const next = row + (zh || !row ? '' : ' ') + word
      if (row && c.measureText(next).width > width) {
        out.push(row)
        row = word
      } else row = next
    }
    out.push(row)
  }
  return out
}

function write(c: Context, data: Postcard) {
  const zh = data.chinese
  const font = zh ? '"Songti SC", SimSun, serif' : 'Cormorant, Georgia, serif'
  const script = zh ? '500 ' : 'italic 500 '
  c.textAlign = 'center'
  c.font = '600 ' + (zh ? 61 : 69) + 'px ' + font
  c.fillStyle = navy
  c.fillText(zh ? '风邮局' : 'The Air Post', 1336, 927, 370)
  c.textAlign = 'left'
  c.fillStyle = '#973127'
  c.font = script + (zh ? 44 : 52) + 'px ' + font
  c.fillText(zh ? '致找到我们的你：' : 'To whoever finds us,', 92, 650)
  c.fillStyle = navy
  const width = 992
  let size = zh ? 42 : 46,
    lines: string[]
  do {
    c.font = '600 ' + size + 'px ' + font
    lines = wrap(c, data.message, zh, width)
    if (lines.length * size * 1.19 <= 227) break
    size--
  } while (size > 18)
  const leading = Math.min(1.24 * size, 225 / lines.length)
  lines.forEach((s, i) => c.fillText(s, 92, 665 + leading * (i + 0.8), width))
  c.font = script + (zh ? 41 : 54) + 'px ' + font
  c.textAlign = 'right'
  c.fillText(data.signature, 1080, 939, 870)
}

// Fix the grain to the image so that typing a signature never changes it.
function grain(c: Context) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 192
  const g = tile.getContext('2d')!
  const dots = g.createImageData(tile.width, tile.height)
  let seed = 143
  for (let i = 0; i < dots.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = seed >>> 24
    dots.data[i + 3] = 12
  }
  g.putImageData(dots, 0, 0)
  c.fillStyle = c.createPattern(tile, 'repeat')!
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
}

export function drawPostcard(canvas: HTMLCanvasElement, data: Postcard): void {
  canvas.width = 1600
  canvas.height = 1020
  const c = canvas.getContext('2d')
  if (!c) throw Error('The postcard needs a 2D canvas')
  stationery(c)
  const img = data.image
  const crop = Math.min(img.naturalHeight, (img.naturalWidth * 512) / 1488)
  c.drawImage(img, 0, (img.naturalHeight - crop) * 0.15, img.naturalWidth, crop, 56, 56, 1488, 512)
  c.strokeStyle = navy
  c.strokeRect(56, 56, 1488, 512)
  stamp(c)
  cancellation(c, data.serial)
  write(c, data)
  grain(c)
}
