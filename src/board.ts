import { apple, berry, cloud, heart, ink, peel, pony, rect, sparkle, star, surface, type Pen } from './art'
import { col, Game, height, position, row, width, type Actor } from './game'

const w = width * 16, h = height * 16
const ponies = [false, true].map(blue => Array.from({ length: 8 }, (_, n) =>
  pony(blue, n % 4 === 3 ? 0 : n % 4, n % 4 === 3, n >= 4)))
const clouds = Array.from({ length: 5 }, (_, n) => cloud(n % 4, n === 4))
const food = { berry, apple, star }
const rainbow = ['#ff6aa5','#ffda6c','#78ffcd','#6dc9ff','#cb8dff']
const team = ['#ff82b5', '#65eaff']
// Edge, highlight, top, face, shade, bottom and sparkle.
const walls = [
  ['#6240ba','#ffe2ff','#dba4ff','#af75f5','#9059e0','#6639b6','#ce97ff'],
  ['#903c9c','#fff0ee','#ffbadd','#fd87c8','#db5cba','#a242a3','#ffb3d8'],
  ['#3f58bb','#e5feff','#9feeff','#6ec9f8','#508ce6','#4656b6','#abf7f6'],
  ['#ad3167','#fff6da','#ffb9b6','#ff7888','#e64b78','#b7336c','#ffd5bf'],
  ['#265994','#e0fff0','#91fbe0','#45d9c2','#249fb6','#3071a9','#8dffe0'],
  ['#4a53ac','#f4ffff','#c8f6ff','#9ad8ff','#7192f6','#635cd5','#edfffd'],
  ['#a34870','#fffde7','#ffed9e','#ffbd59','#f08751','#bd5363','#fff5ad'],
]
const rings = [walls[1], walls[6], walls[4], walls[2], walls[0]]

function maze(game: Game) {
  const g = surface(w, h)
  const solid = new Uint8Array(w * h)
  const wall = (x: number, y: number) => game.map[y]?.[x] === '#'
  // Expand joined edges before rounding the corners of each wall.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x >> 4, v = y >> 4
      if (!wall(u, v)) continue
      const sx = x % 16 < 8 ? -1 : 1, sy = y % 16 < 8 ? -1 : 1
      const dx = Math.min(x % 16, 15 - x % 16), dy = Math.min(y % 16, 15 - y % 16)
      const a = wall(u + sx, v), b = wall(u, v + sy)
      if (!a && dx < 3 || !b && dy < 3) continue
      if (!a && !b && dx + dy < 8) continue
      if (a && b && !wall(u + sx, v + sy) && dx + dy < 2) continue
      solid[y * w + x] = 1
    }
  }
  const stage = game.mapIndex
  function palette(x: number, y: number) {
    if (stage !== 6) return walls[stage]
    const depth = Math.min(x, w - 1 - x, y, h - 1 - y)
    return rings[Math.round(depth / 32)]
  }
  rect(g, 0, 0, w, h, stage === 4 ? '#102e4e' : stage === 5 ? '#191f4e' : '#231944')
  for (let n = 0; n < 500; n++) {
    rect(g, (n * 7919) % w, (n * 2711) % h, 1, 1, '#382758')
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!solid[i]) {
        if (solid[i - w] || solid[i - w * 2]) rect(g, x, y, 1, 1, '#160f33')
        continue
      }
      const [edge, light, top, face, shade, bottom] = palette(x, y)
      let color = !solid[i + w] ? edge : !solid[i - w] ? light :
        !solid[i + w * 2] ? bottom : !solid[i - 1] ? top : !solid[i + 1] ? shade :
        !solid[i - 2 * w] ? top : !solid[i + w * 3] ? shade : face
      if (color === face) {
        if (stage === 3 && (x + y) % 16 < 5) color = top
        if (stage === 4 && x % 10 === 4 && y % 8 === 4) color = top
        if (stage === 5 && (x + y) % 23 < 3) color = top
      }
      rect(g, x, y, 1, 1, color)
      if (color === light && solid[i + 2] === 0) rect(g, x, y, 1, 1, top)
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (solid[i] && !solid[i - w] && !solid[i - 1] && solid[i + 4]) {
        const light = palette(x, y)[1]
        rect(g, x + 1, y + 1, 3, 1, light)
        rect(g, x + 5, y + 1, 1, 1, light)
      }
    }
  }
  for (let v = 0; v < height - 1; v++) {
    for (let u = 0; u < width - 1; u++) {
      if (![v, v + 1].every(y => wall(u, y) && wall(u + 1, y))) continue
      if (wall(u - 1, v) && wall(u - 1, v + 1)) continue
      let end = u + 1
      while (wall(end + 1, v) && wall(end + 1, v + 1)) end++
      const x = (end + u + 1) * 8, y = (v + 1) * 16 - 1
      if (x < 20 || x > w - 20) continue
      const [, light,,, shade,, accent] = palette(x, y)
      sparkle(g, x, y + 1, 5, shade)
      sparkle(g, x, y, 4, light)
      for (const d of [-9, 9]) sparkle(g, x + d, y, 1, accent)
    }
  }
  return g.canvas
}

export class Board {
  skin = 0
  backdrop?: HTMLCanvasElement
  map?: string[]
  facing = [1, 1]
  trails: {x: number, y: number}[][] = [[], []]
  lastTrail = 0

  render(g: Pen, game: Game, time: number) {
    if (!this.backdrop || this.map !== game.map) {
      this.map = game.map
      this.backdrop = maze(game)
    }
    g.imageSmoothingEnabled = false
    g.drawImage(this.backdrop, 0, 0, w * 2, h * 2)
    for (const [id, item] of game.food) {
      const x = col(id) * 32 + 16, y = row(id) * 32 + 16
      if (game.mode !== 'classic' && game.food.size <= 10) {
        sparkle(g, x, y, 10 + Math.round(3 * Math.sin(time / 120)), '#ff87bc')
      }
      if (item === 'dot') {
        rect(g, x - 3, y - 3, 6, 6, '#ffad80')
        rect(g, x - 3, y - 3, 6, 4, '#ffe2a5')
        rect(g, x - 3, y - 3, 2, 2, '#fffadd')
      } else if (item === 'star') {
        const bounce = Math.round(2 * Math.sin(time / 280))
        g.drawImage(star, x - 17, y - 16 + bounce, 34, 32)
        sparkle(g, x + 15, y + 8, 3 + bounce, '#fff8aa')
        sparkle(g, x - 13, y - 11, 3 - bounce, '#fff8aa')
      } else {
        if (game.fruitRush) sparkle(g, x + 11, y - 8, Math.round(6 + Math.sin(time / 85) * 3), '#fffaae')
        g.drawImage(food[item], x - 14, y - 13, 28, 26)
        if (game.fruitHeals && game.lives === 1) g.drawImage(heart, x + 4, y - 18, 14, 12)
      }
    }
    const draw = (a: Actor, fn: (x: number, y: number) => void) => {
      const pos = position(a)
      const x = Math.round(pos.x * 32) + 16, y = Math.round(pos.y * 32) + 16
      fn(x, y)
      if (x < 30 || x > 2 * w - 30) fn(x + (x < 30 ? 2 * w : -2 * w), y)
    }
    for (const { id, owner } of game.peels) {
      const x = col(id) * 32, y = row(id) * 32
      rect(g, x + 6, y + 27, 20, 3, team[game.players.indexOf(owner)])
      g.drawImage(peel, x + 2, y + 3, 28, 24)
    }
    game.players.forEach((p, index) => {
      const trail = this.trails[index]
      if (p.power && time - this.lastTrail > 25) {
        trail.unshift(position(p))
        trail.length = Math.min(15, trail.length)
      } else if (!p.power) trail.length = 0
      trail.forEach(({ x, y }, i) => {
        g.globalAlpha = 0.87 - i * 0.055
        rect(g, x * 32 + 10, y * 32 + 10, 12, 12, rainbow[i % 5])
      })
    })
    if (time - this.lastTrail > 25) this.lastTrail = time
    g.globalAlpha = 1
    game.clouds.forEach((c, i) => {
      if (c.rest > 0) return
      const scared = game.players.every(p => p.power > 1.8 || p.power && Math.floor(time / 150) % 2)
      const offset = Math.round(Math.sin(time / 230 + i * 3) * 2)
      draw(c, (x, y) => g.drawImage(clouds[scared ? 4 : i], x - 21, y - 18 + offset, 42, 38))
    })
    const duo = game.mode !== 'classic'
    game.players.forEach((p, i) => {
      if (p.dir === 'left' || p.dir === 'right') this.facing[i] = p.dir === 'left' ? -1 : 1
      const gallop = p.walking && game.phase !== 'hurt'
      const frame = gallop ? 1 + Math.floor(time / 110) % 2 : time % 3800 < 150 ? 3 : 0
      const bob = Math.round(Math.sin(time / (gallop ? 68 : 320)) * 1.6)
      draw(p, (x, y) => {
        g.save()
        g.translate(x, y + bob)
        if (p.magnet) {
          g.strokeStyle = '#ffeb76'
          g.lineWidth = 3
          g.beginPath()
          g.arc(0, 0, p.magnet * 240, 0, Math.PI * 2)
          g.stroke()
        }
        if (p.grace && Math.floor(time / 90) % 2) g.globalAlpha = .55
        g.save()
        g.scale(this.facing[i], 1)
        if (game.phase === 'hurt' || p.spin || p.rest) g.rotate((p.spin || p.rest || game.timer) * Math.PI * 2)
        g.drawImage(ponies[duo ? i : this.skin][frame + (p.power ? 4 : 0)], -29, -27, 58, 53)
        g.restore()
        if (game.phase === 'ready' || p.power) {
          sparkle(g, -23, -15, 4 + bob, '#ffec8f')
          sparkle(g, 24, 13, 4 - bob, '#fff')
        }
        if (p.bubble || p.shield) {
          g.lineWidth = 4
          for (let j = 0; j < 10; j++) {
            g.strokeStyle = p.bubble ? '#a6f8ff' : rainbow[j % 5]
            g.beginPath()
            g.arc(0, 0, 29, j * Math.PI / 5, (j + 1) * Math.PI / 5 + .02)
            g.stroke()
          }
          if (p.bubble) {
            g.fillStyle = '#89dfff66'
            g.beginPath()
            g.arc(0, 0, 29, 0, Math.PI * 2)
            g.fill()
            sparkle(g, -17, -18, 6, '#fff')
          }
        }
        if (duo) {
          const offset = i ? 6 : -6
          for (let j = 0; j < 4; j++) {
            rect(g, offset - 9 + j * 2, -38 + j * 2, 18 - j * 4, 4, ink)
            rect(g, offset - 7 + j * 2, -38 + j * 2, 14 - j * 4, 2, team[i])
          }
          if (p.mischief || p.whistle) {
            g.font = '16px "Press Start 2P"'
            g.fillStyle = '#ffec65'
            g.fillText(p.mischief ? '?' : '!', -8, -41)
          }
        }
        g.restore()
      })
      if (p.power) {
        const x = duo ? (i ? 600 : 32) : w - 84
        rect(g, x, 9, 168, 10, ink)
        rect(g, x + 2, 11, Math.ceil(164 * p.power / 7), 6, duo ? team[i] : '#ffe962')
      }
    })
  }
}
