import { heart, ink, pixels, pony, rect, sparkle, surface, type Pen } from './art'
import { nightSky } from './keep'

const letters: Record<string, string[]> = {
  P: ['11111110','11111111','11100111','11100111','11111111','11111110','11100000','11100000','11100000'],
  O: ['01111110','11111111','11100111','11100111','11100111','11100111','11100111','11111111','01111110'],
  N: ['111000111','111100111','111100111','111110111','111111111','111011111','111001111','111001111','111000111'],
  Y: ['11100111','11100111','11100111','11100111','01111110','00111100','00111100','00111100','00111100'],
  M: ['1110000111','1111001111','1111111111','1111111111','1111111111','1110110111','1110000111','1110000111','1110000111'],
  U: ['11100111','11100111','11100111','11100111','11100111','11100111','11100111','11111111','01111110'],
  C: ['01111110','11111111','11100111','11100000','11100000','11100000','11100111','11111111','01111110'],
  H: ['11100111','11100111','11100111','11111111','11111111','11111111','11100111','11100111','11100111'],
  '!': ['1111','1111','1111','1111','1111','0000','0000','1111','1111'],
}
export function logo(g: Pen) {
  const star = pixels([
    '.....x.....',
    '....xwx....',
    '....xyx....',
    '.xxxwyyxxx.',
    'xwyyyyyyyox',
    '.xyyyyyyox.',
    '..xyyyyox..',
    '..xyyyyox..',
    '.xyyoxyyox.',
    '.xoxx.xxox.',
    '.xx.....xx.',
  ], {x:ink, w:'#fffdd8', y:'#ffe951', o:'#ff9937'})
  const candy = ['#ffe7f1','#ffbadb','#ff99ca','#ff99ca','#ff7fbb','#ff7fbb','#ff64a8','#ff64a8','#fa4f96']
  const gold = ['#fffed8','#ffef93','#ffe86b','#ffe86b','#ffdc4c','#ffdc4c','#ffc539','#ffc539','#ffa636']
  for (const flip of [false, true]) {
    g.save()
    if (flip) { g.translate(g.canvas.width, 0); g.scale(-1, 1) }
    g.imageSmoothingEnabled = false
    g.drawImage(star, 4, 1)
    sparkle(g, 2, 12, 2, '#fffbc9')
    sparkle(g, 12, 16, 1, '#fff')
    g.restore()
  }
  for (const layer of [0, 1, 2, 3]) {
    let x = 18
    for (const c of 'PONY MUNCH!') {
      if (c === ' ') { x += 4; continue }
      const pink = x < 55
      const glyph = letters[c]
      glyph.forEach((line, y) => [...line].forEach((bit, j) => {
        if (bit === '0') return
        const l = x + j, t = y + 3
        if (layer === 0) {
          rect(g, l - 1, t, 3, 6, '#fff8ff')
          rect(g, l - 2, t + 1, 5, 4, '#fff8ff')
        } else if (layer === 1) {
          rect(g, l - 1, t - 1, 3, 5, ink)
          rect(g, l - 2, t, 5, 3, ink)
        } else if (layer === 2) rect(g, l, t + 1, 1, y === 8 ? 2 : 1, pink ? '#bd3778' : '#dd5939')
        else {
          const shine = (y === 1 && j === 1) || (y === 2 && j === 0)
          rect(g, l, t, 1, 1, shine ? '#fffcfd' : (pink ? candy : gold)[y])
        }
      }))
      x += glyph[0].length + 2
    }
  }
}

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const ponies = [false, true].map(blue => [
  pony(blue), pony(blue, 0, true), pony(blue, 0, false, false, true),
])

export function landscape(canvas: HTMLCanvasElement, level: number) {
  if (document.body.classList.contains('delving')) {
    nightSky(canvas)
    return () => {}
  }
  const screen = canvas.getContext('2d')!
  const { innerWidth: w, innerHeight: h } = window
  const scale = Math.max(1.5, Math.min(w / 540, h / 330))
  const W = canvas.width = Math.ceil(w / scale), H = canvas.height = Math.ceil(h / scale)
  screen.imageSmoothingEnabled = false
  const g = surface(W, H)
  const rnd = random(543)
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2))
      rect(g, x - r, y + i, r * 2 + 1, 1, color)
    }
  }
  const gradient = g.createLinearGradient(0, 0, 0, H * .72)
  const skies = [
    ['#719af7','#a9ceff','#ffd4ec','#ffebca'],
    ['#bc8af2','#ffc0dd','#ffe7ae','#fff5d5'],
    ['#524598','#946ace','#ffa2c5','#ffcaab'],
  ]
  skies[level].forEach((c, i) => gradient.addColorStop(i / 3, c))
  g.fillStyle = gradient
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 100; i++) {
    sparkle(g, Math.floor(rnd() * W), Math.floor(rnd() * H * 0.6), i < 20 ? 2 : 1, i % 2 ? '#fff3a9' : '#fff9ff')
  }
  function puff(x: number, y: number, s: number) {
    const pieces = [[0, 0, 36, 4], [-19,-4,13,7], [-8,-9,12,11], [4,-11,13,15], [17,-5,10,9], [28,-2,7,5]]
    for (const [i, c] of ['#e4cefa','#ffedf5','#fffdf8'].entries()) {
      for (const [dx, dy, rx, ry] of pieces) {
        oval(x + dx * s, y + (dy + (2 - i) * 2) * s,
          Math.round(rx * s), Math.round(ry * s), c)
      }
    }
    rect(g, x - 29 * s, y + s, 30 * s, 3, '#fff0f8')
    rect(g, x + 35 * s, y + 4 * s, 6 * s, 2, '#ffedf9')
  }
  for (const left of [true, false]) {
    const at = (x: number) => left ? x : W - x
    puff(at(8), H * (left ? .276 : .235), 2)
    if (W > 390) puff(at(W * .18), H * (left ? .142 : .33), 1)
    puff(at(W * .067), H * (left ? .46 : .41), 1)
  }
  for (let i = 0; i <= W + 60; i += 53) puff(i, H * .67 + rnd() * 18, 2)

  // Distant ridges and pine trees
  for (let i = -20; i < W + 100; i += 65) {
    const y = H * (.52 + rnd() * .12)
    const radius = 35 + Math.floor(rnd() * 30)
    oval(i, y + 64, radius, 64, '#b39aed')
    oval(i - 5, y + 69, radius - 4, 68, '#d2b5fa')
    oval(i - 10, y + 11, 3, 6, '#e5cbff')
  }
  for (let x = 0; x < W; x++) {
    const y = Math.round(H * .68 + Math.sin(x / 43) * 10 + Math.cos(x / 13) * 3)
    if (rnd() < .22) {
      const ht = Math.floor(5 + rnd() * 13)
      for (let u = 0; u < ht; u++) {
        const r = Math.floor(u * .37)
        rect(g, x - r, y - ht + u, r * 2 + 1, 1, '#9389db')
      }
    }
    rect(g, x, y, 1, H - y, '#9389db')
    const green = Math.round(H * .699 - Math.sin(x / 51) * 8)
    rect(g, x, green, 1, H - green, '#8bd4be')
  }
  if (level === 1) {
    function tower(x: number, y: number, size: number) {
      const r = size
      rect(g, x - r, y, 2 * r, 54, '#b282d4')
      rect(g, x - r + 2, y, r + 4, 54, '#ffdae2')
      rect(g, x - r, y, 2 * r, 4, '#cf92c8')
      for (let i = 0; i < 2; i++) {
        rect(g, x - 3, y + 9 + i * 13, 5, 7, '#77569f')
        rect(g, x - 2, y + 8 + i * 13, 3, 2, '#77569f')
        rect(g, x - 2, y + 10 + i * 13, 2, 5, '#fff597')
      }
      for (let i = 0; i <= r + 4; i++) {
        rect(g, x - i, y - 2 * (r + 4 - i), 2 * i + 1, 2, '#9c4ba6')
        rect(g, x - i, y - 2 * (r + 4 - i), i + 1, 2, '#e763aa')
      }
      const tip = y - 2 * (r + 4)
      rect(g, x, tip - 11, 1, 11, '#975177')
      rect(g, x + 1, tip - 11, 11, 6, '#ff5679')
      rect(g, x + 1, tip - 11, 11, 1, '#fff89a')
      sparkle(g, x, tip, 3, '#fffb92')
    }
    for (const x of [Math.round(W * .095), Math.round(W * .905)]) {
      const y = Math.round(H * .46)
      tower(x - 23, y + 12, 8)
      tower(x + 22, y + 8, 9)
      tower(x, y - 4, 13)
      puff(x, y + 52, 2)
    }
  } else if (level === 2) {
    for (let x = 0; x < W; x += 27) {
      const base = Math.round(H * .735)
      const top = Math.round(H * (.39 + rnd() * .18))
      rect(g, x - 3, top + 20, 7, base - top, '#614488')
      for (let y = top; y < base - 18; y += 13) {
        const size = Math.min(24, 11 + (y - top) / 4)
        for (let i = 0; i < size; i++) {
          rect(g, x - i, y + i, 2 * i + 1, 1, '#54569a')
          rect(g, x - i, y + i, i + 1, 1, '#7561b7')
        }
        sparkle(g, x + Math.round(rnd() * 12 - 6), y + 8, 2, '#fff2a6')
      }
    }
  }
  const lawn = Math.round(H * .812)
  for (let x = 0; x < W + 20; x += 13) {
    const y = lawn - Math.round(10 + rnd() * 21)
    const r = Math.floor(12 + rnd() * 12)
    oval(x, y + 20, r + 1, 30, '#379696')
    oval(x, y + 16, r, 25, '#63c88e')
    oval(x, y + 2, r - 3, 10, '#90de88')
    oval(x - 3, y - 4, 3, 2, '#c2f389')
    oval(x + 5, y, 2, 1, '#c2f389')
  }
  // Fence
  rect(g, 0, lawn - 10, W, 7, '#aa6480')
  rect(g, 0, lawn - 9, W, 4, '#ffcd99')
  rect(g, 0, lawn - 9, W, 1, '#fff4ca')
  for (let x = 6; x < W; x += 24) {
    rect(g, x - 1, lawn - 15, 9, 17, '#ae6985')
    rect(g, x + 1, lawn - 17, 5, 2, '#ae6985')
    rect(g, x, lawn - 14, 7, 16, '#efa484')
    rect(g, x, lawn - 14, 5, 14, '#ffe4ae')
    rect(g, x + 1, lawn - 16, 5, 2, '#fffbd2')
    rect(g, x + 2, lawn - 10, 2, 2, '#b07782')
  }
  rect(g, 0, lawn, W, H - lawn, '#9ce475')
  rect(g, 0, lawn, W, 3, '#dcf58b')
  for (let i = 0; i < W * .95; i++) {
    const x = rnd() * W, y = lawn + rnd() * (H - lawn)
    const c = rnd() > .4 ? '#78d16d' : '#d6f58b'
    rect(g, x, y, Math.floor(rnd() * 6) + 1, 1, c)
    if (i % 2) rect(g, x + 2, y - 1, 1, 2, c)
  }
  function flower(x: number, y: number, big: boolean) {
    const c = ['#fffef1','#ff8da9','#ffe06b','#ffb7cd'][Math.floor(rnd() * 4)]
    const d = big ? 2 : 1
    rect(g, x, y, d, 5 * d, '#40a574')
    rect(g, x - d * 2, y + d * 2, d * 2, d, '#53b858')
    rect(g, x + d, y + d * 3, d * 2, d, '#53b858')
    rect(g, x - d * 2, y, 5 * d, 2 * d, '#e26786')
    rect(g, x - d, y - d * 2, 3 * d, 5 * d, c)
    rect(g, x - d * 2, y - d, 5 * d, 2 * d, c)
    rect(g, x, y, d, d, '#ff9e33')
  }
  for (let i = 0; i < W / 18; i++) flower(rnd() * W, lawn + rnd() * (H - lawn), false)
  const board = document.querySelector('.cabinet')!.getBoundingClientRect()
  const footer = [...document.querySelectorAll<HTMLElement>('footer > div')].find(el => el.offsetWidth)!.getBoundingClientRect()
  const gap = board.left / scale
  const small = w / h <= 1.1
  const foot = small ? H - 10 : H * .895
  const space = foot - footer.bottom / scale
  const underKeys = space > W * .12
  const below = underKeys ? Math.min(W * .345, space * .84) : Math.min(footer.left / scale * .94, (foot - board.bottom / scale) * .92)
  const pw = small ? below : Math.min(gap * .915, H * .32)
  const mid = Math.round(small ? underKeys ? W * .225 : footer.left / scale * .5 : gap * .51)
  const buttons = document.querySelectorAll<HTMLElement>('.pick')
  buttons.forEach((button, i) => {
    button.style.width = `${100 * pw / W}%`
    button.style.height = `${100 * pw / H}%`
    button.style.top = `${100 * (foot - pw) / H}%`
    button.style.left = `${100 * ((i ? W - mid : mid) - pw / 2) / W}%`
  })
  for (const x of [mid, W - mid]) {
    oval(x, foot - pw * .025, Math.floor(pw * .4), Math.max(2, Math.floor(pw * .05)), '#61c475')
    sparkle(g, Math.round(x - pw * .36), Math.round(foot - pw * .73), 3, '#fffde3')
    sparkle(g, Math.round(x + pw * .37), Math.round(foot - pw * .88), 4, '#fff5a5')
  }
  for (let x = 0; x < W + 9; x += 9) {
    const y = H - Math.floor(rnd() * 8)
    oval(x, y + 4, 10, 9, '#62c46d')
    oval(x, y, 7, 4, '#83d95f')
    if (rnd() > .25) flower(x, y - 5, true)
  }
  const draw = (time: number, celebrate = false) => {
    screen.drawImage(g.canvas, 0, 0)
    if (pw < 30) return
    for (const side of [0, 1]) {
      screen.save()
      if (side) { screen.translate(W, 0); screen.scale(-1, 1) }
      const frame = time + side * 2340
      const active = buttons[side].matches(':hover, :focus-visible')
      if (celebrate || active) screen.translate(0, -Math.round(Math.abs(Math.sin(frame / 160)) * 6))
      const rise = Math.round(Math.sin(frame / 470) * 2)
      const hx = Math.round(mid - pw * .19), hy = Math.round(foot - pw * .96) + rise
      screen.drawImage(heart, hx - 7, hy, 14, 12)
      screen.drawImage(heart, hx - 17, hy - 7, 9, 8)
      const size = Math.round(pw * .92) + Math.round(Math.sin(frame / 390))
      const blink = active || frame % 4600 < 160
      const twitch = frame % 3400 < 400 && frame % 200 < 110
      screen.drawImage(ponies[side][blink ? 1 : twitch ? 2 : 0],
        Math.round(mid - pw / 2), Math.round(foot - size), Math.round(pw), size)
      screen.restore()
    }
  }
  draw(600)
  return draw
}
