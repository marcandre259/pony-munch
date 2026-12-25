export const width = 25, height = 17
export const moves = {
  left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1],
} as const
export type Direction = keyof typeof moves
const directions = Object.keys(moves) as Direction[]
export type Phase = 'ready' | 'playing' | 'paused' | 'hurt' | 'cleared' | 'lost' | 'won'
export type Food = 'dot' | 'berry' | 'apple' | 'star'
export type Sound = Food | 'pop' | 'hurt' | 'win' | 'lost' | 'start' | 'trick'
export type Mode = 'classic' | 'rivals' | 'friends'
export const tricks = ['Bubble', 'Magnet', 'Banana', 'Mischief', 'Shield', 'Whistle'] as const
export type Trick = typeof tricks[number]
export const recharge = 10
export const levels = ['Strawberry Fields', 'Cloud Castle', 'Moonlit Woods']

// Each row includes the centre tile. Mirror the rest to form the right half.
const garden = [
  '#############',
  '#.....#.....#',
  '#.###.#.###.#',
  '#.###.#.###.#',
  '#............',
  '###.#.###.###',
  '###.#...#...#',
  '###.###.###.#',
  '....#........',
  '###.#.###.###',
  '###.#...#.###',
  '#.....#......',
  '#.###.###.###',
  '#...#.....#..',
  '#.#.###.###.#',
  '#...........#',
  '#############',
]
const castle = [
  '#############',
  '#...........#',
  '#.###.#####.#',
  '#.#...#......',
  '#.#.###.#.###',
  '#.......#...#',
  '###.###.###.#',
  '###.#...###.#',
  '....#........',
  '###.###.#.###',
  '###.....#...#',
  '#...###.###.#',
  '#.###........',
  '#.....#.#####',
  '#.###.#.#####',
  '#............',
  '#############',
]
const woods = [
  '#############',
  '#...#........',
  '#.#.#.###.###',
  '#.#...#...#..',
  '#.###.#.###.#',
  '#...#........',
  '###.###.###.#',
  '###...#.###.#',
  '....#........',
  '###.###.#.###',
  '#...#...#...#',
  '#.###.#####.#',
  '#.....#......',
  '#.###.#.#.###',
  '#.###...#...#',
  '#.....#####..',
  '#############',
]
export const maps = [garden, castle, woods].map(rows =>
  rows.map(row => row + [...row].reverse().slice(1).join('')))
// Open the centre lane and add mirrored shortcuts between long loops.
const shortcuts = [
  [[6, 1], [12, 1], [3, 2], [3, 3], [5, 7], [11, 9], [11, 10], [7, 12], [4, 13], [12, 15]],
  [[12, 1], [3, 2], [6, 3], [8, 5], [5, 6], [11, 9], [8, 10], [3, 12], [10, 13], [10, 14]],
  [[4, 1], [6, 3], [10, 3], [5, 6], [11, 9], [4, 10], [9, 11], [6, 12], [11, 13], [12, 14]],
]
const duoMaps = maps.map((map, level) => map.map((line, y) =>
  [...line].map((c, x) => y === 8 || shortcuts[level].some(([u, v]) =>
    y === v && Math.min(x, width - 1 - x) === u) ? '.' : c).join('')))
export const tile = (x: number, y: number) => y * width + x
export const col = (id: number) => id % width
export const row = (id: number) => Math.floor(id / width)
const centre = tile(12, 8)
const reverse: Record<Direction, Direction> = {
  left: 'right', right: 'left', down: 'up', up: 'down',
}

export function neighbour(id: number, dir: Direction) {
  const [dx, dy] = moves[dir]
  return tile((col(id) + dx + width) % width, row(id) + dy)
}

function actor(home: number, dir: Direction) {
  return { home, id: home, dir, fraction: 0, rest: 0 }
}
export type Actor = ReturnType<typeof actor>
export function position(a: Actor) {
  const [dx, dy] = moves[a.dir]
  return { x: col(a.id) + dx * a.fraction, y: row(a.id) + dy * a.fraction }
}

function distance(a: Actor, b: Actor) {
  const p = position(a), q = position(b)
  const dx = Math.abs(p.x - q.x)
  return Math.hypot(Math.min(dx, width - dx), p.y - q.y)
}

function player(i: number, mode: Mode) {
  const home = mode === 'classic' ? centre : centre + (i ? 2 : -2)
  return {
    ...actor(home, home < centre ? 'left' : 'right'),
    wish: undefined as Direction | undefined, walking: false, score: 0, power: 0,
    item: (mode === 'rivals' ? tricks[0] : undefined) as Trick | undefined,
    nextItem: 1, charge: 0, shield: 0, bubble: 0, spin: 0, mischief: 0, whistle: 0,
    grace: 0, magnet: 0,
  }
}
export type Player = ReturnType<typeof player>

export class Game {
  mode: Mode = 'classic'
  level = 0
  lives = 3
  phase: Phase = 'ready'
  food = new Map<number, Food>()
  private fruit = new Map<number, Food>()
  players: Player[] = []
  peels: { owner: Player, id: number }[] = []
  clouds: Actor[] = []
  timer = 0
  seconds = 60
  get fruitRush() {
    return this.mode === 'rivals' && ((this.seconds <= 30 && this.seconds > 27) || (this.seconds <= 10 && this.seconds > 7))
  }
  private beforePause: 'ready' | 'playing' = 'ready'
  sound: (name: Sound) => void = () => {}
  get map() { return (this.mode === 'classic' ? maps : duoMaps)[this.level] }
  get pony() { return this.players[0] }
  get power() { return Math.max(...this.players.map(p => p.power)) }
  get score() { return this.players.reduce((sum, p) => sum + p.score, 0) }

  constructor(mode: Mode = 'classic') { this.restart(mode) }

  load() {
    this.seconds = 60
    this.food.clear()
    this.fruit.clear()
    const treats = [
      [[5, 4], [9, 11], [3, 8], [7, 15]],
      [[5, 5], [7, 10], [3, 8], [7, 15]],
      [[5, 5], [9, 12], [3, 8], [7, 14]],
    ][this.level]
    this.map.forEach((line, y) => [...line].forEach((c, x) => {
      if (c === '#' || (y === 8 && Math.abs(x - 12) < (this.mode === 'classic' ? 3 : 4))) return
      const side = Math.min(x, width - 1 - x)
      const index = treats.findIndex(([u, v]) => u === side && v === y)
      const star = side === 1 && (y === 1 || y === 15)
      const food = star ? 'star' : index < 0 ? 'dot' :
        (index % 2 === 0) === (x < 12) ? 'berry' : 'apple'
      this.food.set(tile(x, y), food)
      if (index >= 0) this.fruit.set(tile(x, y), food)
    }))
    this.respawn()
  }

  respawn() {
    this.phase = 'ready'
    this.peels = []
    this.players = Array.from({ length: this.mode === 'classic' ? 1 : 2 }, (_, i) => {
      const p = player(i, this.mode)
      p.score = this.players[i]?.score ?? 0
      return p
    })
    const starts = this.mode === 'classic' ? [
      [[3, 4], [17, 4], [5, 11], [21, 11]],
      [[3, 5], [17, 3], [5, 12], [21, 10]],
      [[3, 3], [17, 5], [5, 12], [21, 12]],
    ][this.level] : [
      [[3, 4], [21, 4]],
      [[3, 5], [21, 5]],
      [[3, 5], [21, 5], [12, 12]],
    ][this.level]
    this.clouds = starts.map(([x, y], i) => actor(tile(x, y), i % 2 ? 'left' : 'right'))
  }

  restart(mode = this.mode) {
    this.mode = mode
    this.players = []
    this.level = 0
    this.lives = 3
    this.load()
  }

  action() {
    switch (this.phase) {
      case 'ready': case 'playing':
        this.beforePause = this.phase
        this.phase = 'paused'
        break
      case 'paused': this.phase = this.beforePause; break
      case 'cleared':
        this.level++
        this.lives = Math.min(3, this.lives + 1)
        this.load()
        break
      case 'won': case 'lost': this.restart(); break
    }
  }

  open(id: number, dir: Direction) {
    const next = neighbour(id, dir)
    return this.map[row(next)]?.[col(next)] === '.'
  }

  steer(dir: Direction, index = 0) {
    const a = this.players[index]
    if (!a || (this.phase !== 'ready' && this.phase !== 'playing')) return
    if (a.mischief) dir = reverse[dir]
    a.wish = dir
    if (this.phase === 'ready') {
      if (this.players.some(p => !p.wish)) return
      this.phase = 'playing'
      this.sound('start')
    }
    if (dir === reverse[a.dir] && a.fraction) {
      a.id = neighbour(a.id, a.dir)
      a.dir = dir
      a.fraction = 1 - a.fraction
    }
  }

  use(index: number) {
    const p = this.players[index], rival = this.players[1 - index]
    if (this.phase !== 'playing' || !p?.item || !rival || p.rest || p.spin || p.bubble) return
    const item = p.item
    p.item = undefined
    this.sound('trick')
    if (item === 'Banana') {
      this.peels.push({ owner: p, id: p.id })
    } else if (item === 'Shield') {
      p.shield = 6
      p.mischief = p.whistle = 0
    } else if (item === 'Magnet') {
      p.magnet = .4
      this.collectNearby(p, 3)
    } else if (!rival.shield && !rival.grace && !rival.rest) {
      if (item === 'Bubble') rival.bubble = 2
      if (item === 'Mischief') rival.mischief = 4
      if (item === 'Whistle') rival.whistle = 5
    }
  }

  private collectNearby(p: Player, radius: number) {
    const pos = position(p)
    for (const [id, food] of this.food) {
      if (food === 'star' || (this.mode === 'friends' && food !== 'dot')) continue
      const dx = Math.abs(col(id) - pos.x)
      if (Math.hypot(Math.min(dx, width - dx), row(id) - pos.y) <= radius) this.eat(id, [p], true)
    }
  }

  private choose(a: Actor | Player) {
    if ('wish' in a) {
      if (a.wish && this.open(a.id, a.wish)) {
        a.dir = a.wish
        a.wish = undefined
      } else if (this.mode !== 'classic' && !this.open(a.id, a.dir)) {
        const turns = directions.filter(d => d !== reverse[a.dir] && this.open(a.id, d))
        if (turns.length === 1) a.dir = turns[0]
      }
      return this.open(a.id, a.dir)
    }
    const paths = directions.filter(d => d !== reverse[a.dir] && this.open(a.id, d))
    if (!paths.length) a.dir = reverse[a.dir]
    else {
      const active = this.players.filter(p => !p.rest && !p.grace)
      const target = active.find(p => p.whistle) ?? active.sort((p, q) => distance(a, p) - distance(a, q))[0]
      const wander = this.mode === 'classic' ? .42 : .56
      if (!target || (!target.whistle && Math.random() < wander - this.level * 0.08)) {
        a.dir = paths[Math.floor(Math.random() * paths.length)]
      } else {
        const gap = (dir: Direction) => distance({ ...a, id: neighbour(a.id, dir), fraction: 0 }, target)
        a.dir = paths.sort((l, r) => (gap(l) - gap(r)) * (target.power ? -1 : 1))[0]
      }
    }
    return true
  }

  private advance(a: Actor, distance: number): boolean {
    if (a.fraction === 0 && !this.choose(a)) return false
    a.fraction += distance
    if (a.fraction >= 1) {
      a.id = neighbour(a.id, a.dir)
      a.fraction -= 1
      if (!this.choose(a)) {
        a.fraction = 0
        return false
      }
    }
    return true
  }

  private eat(id: number, eaters: Player[], silent = false) {
    const item = this.food.get(id)
    if (!item) return
    this.food.delete(id)
    for (const p of eaters) {
      p.score += { dot: 10, star: 100, berry: 50, apple: 50 }[item] / eaters.length
      if (this.mode === 'rivals' && !p.item) {
        if (++p.charge >= recharge || item === 'apple' || item === 'berry') {
          p.item = tricks[p.nextItem++ % tricks.length]
          p.charge = 0
        }
      }
    }
    if (item === 'star') {
      for (const p of this.mode === 'friends' ? this.players : eaters) p.power = 7
    } else if (this.mode === 'friends' && (item === 'berry' || item === 'apple')) {
      this.lives = Math.min(3, this.lives + 1)
    }
    if (this.mode === 'friends' && this.food.size === 10) {
      for (const p of this.players) p.power = 7
    }
    if (!silent) this.sound(item)
    if (!this.food.size) this.finishLevel()
  }

  private finishLevel() {
    this.phase = this.level === levels.length - 1 ? 'won' : 'cleared'
    this.sound('win')
  }

  private hit(p: Player) {
    if (this.mode !== 'rivals' && --this.lives === 0) {
      this.phase = 'lost'
      this.sound('lost')
      return
    }
    this.sound('hurt')
    if (this.mode === 'classic') {
      this.phase = 'hurt'
      this.timer = 1
      return
    }
    if (this.mode === 'rivals') p.score = Math.max(0, p.score - 50)
    if (this.mode === 'friends') {
      for (const friend of this.players) friend.grace = 3
    }
    p.walking = false
    p.wish = undefined
    p.bubble = p.spin = p.mischief = p.whistle = 0
    p.rest = 1
  }

  private movePlayer(p: Player, dt: number) {
    for (const key of ['power', 'shield', 'whistle', 'mischief', 'grace', 'bubble', 'spin', 'magnet'] as const) {
      p[key] = Math.max(0, p[key] - dt)
    }
    if (p.rest) {
      p.rest = Math.max(0, p.rest - dt)
      if (!p.rest) {
        Object.assign(p, actor(p.home, p.home < centre ? 'left' : 'right'))
        p.grace = 3
      }
      return false
    }
    if (p.bubble || p.spin) {
      p.walking = false
      return false
    }
    const old = p.id
    p.walking = this.advance(p, dt * (p.power ? 6.4 : 5.5))
    const peel = this.peels.findIndex(t => t.owner !== p && t.id === p.id && p.fraction < .5)
    if (peel >= 0) {
      this.peels.splice(peel, 1)
      if (!p.shield && !p.grace) {
        p.spin = 1.25
        this.sound('trick')
      }
    }
    return old !== p.id
  }

  // The renderer supplies steps of at most 1/60 s so collisions cannot skip a tile.
  tick(dt: number) {
    if (this.phase === 'hurt') {
      this.timer -= dt
      if (this.timer <= 0) this.respawn()
      return
    }
    if (this.phase !== 'playing') return
    if (this.mode === 'rivals') {
      const previous = this.seconds
      this.seconds = Math.max(0, this.seconds - dt)
      if ((previous > 30 && this.seconds <= 30) || (previous > 10 && this.seconds <= 10)) {
        for (const [id, fruit] of this.fruit) this.food.set(id, fruit)
        this.sound('berry')
      }
      if (this.seconds < 1e-8) {
        this.seconds = 0
        this.finishLevel()
        return
      }
    }
    // Resolve simultaneous arrivals together so neither keyboard layout wins ties.
    const arrivals = this.players.filter(p => this.movePlayer(p, dt))
    for (const p of arrivals) this.eat(p.id, arrivals.filter(q => q.id === p.id))
    if (this.mode === 'friends') {
      for (const p of arrivals) if (p.power) this.collectNearby(p, 2.25)
    }
    if (this.phase !== 'playing') return
    for (const cloud of this.clouds) {
      if (cloud.rest > 0) {
        cloud.rest -= dt
        continue
      }
      const speed = this.mode === 'classic' ? 3.15 + this.level * .38 : 2.8 + this.level * .25
      this.advance(cloud, dt * (this.players.every(p => p.power) ? 2.3 : speed))
      const touching = this.players.filter(p => !p.rest && distance(p, cloud) <= .8)
      const catchers = touching.filter(p => p.power)
      if (catchers.length) {
        for (const p of catchers) p.score += 200 / catchers.length
        Object.assign(cloud, actor(cloud.home, cloud.dir), { rest: 3 })
        this.sound('pop')
      } else {
        for (const p of touching) {
          if (!p.grace) this.hit(p)
          if (this.phase !== 'playing') return
        }
      }
    }
  }
}
