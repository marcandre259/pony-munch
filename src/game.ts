import { courses, features, levels, lineup } from './mazes.ts'
export { levels }
export const maps = courses.map(maze => maze.classic)
export const width = 25, height = 17
export const moves = {
  left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1],
} as const
export type Direction = keyof typeof moves
const directions = Object.keys(moves) as Direction[]
export type Phase = 'ready' | 'playing' | 'paused' | 'hurt' | 'cleared' | 'lost' | 'won'
export type Food = 'dot' | 'berry' | 'apple' | 'star'
export type Sound = Food | 'pop' | 'hurt' | 'win' | 'lost' | 'start' | 'trick' | 'warning' | 'rescue' | 'blast'
export type Mode = 'classic' | 'rivals' | 'friends'
export const tricks = ['Bubble', 'Magnet', 'Banana', 'Swap', 'Shield', 'Mischief', 'Fence', 'Whistle', 'Fake fruit'] as const
export type Trick = typeof tricks[number]
export const bonuses = ['Carrot', 'Horseshoe', 'Snowflake', 'Golden apple', 'Butterfly', 'Watch'] as const
export type Bonus = typeof bonuses[number]
export const bonusTips: Record<Bonus,string> = {
  Carrot: 'Dash through clouds for 4s', Horseshoe: 'Absorb one hit', Snowflake: 'Freeze clouds for 3.5s',
  'Golden apple': 'Double points for 8s', Butterfly: 'Pull in dots for 6s', Watch: 'Slow clouds for 7s',
}
export const presets = {
  Cozy:     { hearts: 5, power: 10, late: .72, pace: 4.65, clouds: 2, speed: 2.35, wander: .55 },
  Classic:  { hearts: 3, power: 7, late: .55, pace: 5.5, clouds: 3, speed: 2.95, wander: .43 },
  Expert:   { hearts: 3, power: 5, late: .34, pace: 5.5, clouds: 4, speed: 3.4, wander: .32 },
  Practice: { hearts: Infinity, power: 10, late: .72, pace: 4.65, clouds: 2, speed: 2.35, wander: .55 },
}
export type Difficulty = keyof typeof presets
export const personalities = ['Grumpy','Sneaky','Sleepy','Greedy'] as const
export type Cloud = Actor & { kind: typeof personalities[number]; warp: number }
type Trap = { owner: Player; id: number; kind: 'Banana' | 'Fake fruit' | 'Fence'; life: number }
export const recharge = 10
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

export function distance(a: Actor, b: Actor) {
  const p = position(a), q = position(b)
  const dx = Math.abs(p.x - q.x)
  return Math.hypot(Math.min(dx, width - dx), p.y - q.y)
}
function gap(a: number, b: number) {
  const dx = Math.abs(col(a) - col(b))
  return Math.hypot(Math.min(dx,width-dx),row(a)-row(b))
}

function player(i: number, mode: Mode) {
  const home = mode === 'classic' ? centre : centre + (i ? 2 : -2)
  return {
    ...actor(home, home < centre ? 'left' : 'right'),
    wish: undefined as Direction | undefined, walking: false, score: 0, power: 0,
    item: (mode === 'rivals' ? tricks[0] : undefined) as Trick | undefined,
    nextItem: 1, charge: 0, shield: 0, bubble: 0, spin: 0, mischief: 0, whistle: 0,
    grace: 0, magnet: 0, dash: 0, shoe: false, double: 0, butterfly: 0, glide: 0,
    chain: 0, captured: 0, match: 0, fruit: undefined as Food | undefined, reached: home, corrected: false, waiting: 0,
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
  private refillDots: number[] = []
  players: Player[] = []
  traps: Trap[] = []
  clouds: Cloud[] = []
  terrain = features(0)
  elapsed = 0
  freeze = 0
  slow = 0
  blast = 0
  drops = new Map<number,Bonus>()
  private nextDrop = 0
  private dropIndex = 0
  private lastDrop = 0
  private notice = ''
  private noticeTime = 0
  get message() { return this.noticeTime ? this.notice : '' }
  popups: { x: number; y: number; text: string; life: number }[] = []
  private solo: Difficulty
  get difficulty() { return this.mode === 'classic' ? this.solo : 'Classic' }
  get rules() { return presets[this.difficulty] }
  get easy() { return this.difficulty === 'Cozy' || this.difficulty === 'Practice' }
  // Only entrances change. An actor already crossing a shortcut may finish.
  shortcut(id: number) {
    const kind = this.terrain.get(id)
    const y = row(id), x = Math.min(col(id), width-1-col(id))
    let duration = 6, offset = 0
    if (kind === 'gate') offset = x===4 || y===13 ? 3 : 0
    else if (kind === 'vent') {
      duration = 4
      offset = y>8 ? 4 : 0
    } else if (kind === 'gear') {
      duration = 5
      offset = (x===5) === (y<8) ? 5 : 0
    } else return
    const t = (this.elapsed+offset) % (2*duration)
    return { open: t<duration, remaining: duration-t%duration, duration }
  }
  warpExit(id: number) {
    return this.terrain.get(id)==='warp' ? tile(col(id),height-1-row(id)) : id
  }
  get retreat() { return this.elapsed % 18 >= (this.easy ? 13 : this.difficulty === 'Expert' ? 16 : 15) }
  get rush() { return this.mode === 'rivals' && this.seconds <= 15 }
  get cost() { return this.rush ? 5 : recharge }
  get chain() { return Math.max(...this.players.map(p => p.chain)) }
  timer = 0
  seconds = 60
  get fruitRush() {
    return this.mode === 'rivals' && ((this.seconds <= 30 && this.seconds > 27) || (this.seconds <= 10 && this.seconds > 7))
  }
  private beforePause: 'ready' | 'playing' = 'ready'
  sound: (name: Sound) => void = () => {}
  order: readonly number[] = []
  get championship() { return this.mode==='rivals' && this.order.length===levels.length }
  get canSetRounds() { return this.mode==='rivals' && !this.started && this.phase==='ready' }
  selectChampionship(enabled: boolean) {
    if (this.canSetRounds && this.championship!==enabled) this.restart('rivals',enabled)
  }
  private firstLevel = 0
  get fullClear() { return this.phase==='won' && !this.firstLevel && this.order.length===levels.length }
  get fullHeal() { return this.mode!=='rivals' && (this.level===3 || this.level===6) && this.difficulty!=='Practice' }
  get mapIndex() { return this.order[this.level] }
  get map() {
    const maze = courses[this.mapIndex]
    return this.mode === 'classic' ? maze.classic : maze.multiplayer
  }
  get canSelect() {
    return this.mode !== 'rivals' && this.phase === 'ready' && !this.started
  }
  private started = false
  get fruitHeals() {
    return this.mode === 'friends' || this.difficulty === 'Cozy' ||
      (this.mode === 'classic' && this.difficulty === 'Classic' && this.lives === 1)
  }
  selectDifficulty(difficulty: Difficulty) {
    if (this.mode !== 'classic' || !this.canSelect || !Object.hasOwn(presets, difficulty)) return
    this.solo = difficulty
    this.lives = this.rules.hearts
    this.load()
  }
  selectLevel(index: number) {
    if (!this.canSelect || !Number.isInteger(index) || !levels[index]) return
    this.firstLevel = this.level = index
    this.load()
  }
  get pony() { return this.players[0] }
  get power() { return Math.max(...this.players.map(p => p.power)) }
  get score() { return this.players.reduce((sum, p) => sum + p.score, 0) }

  random: () => number
  constructor(mode: Mode = 'classic', difficulty: Difficulty = 'Classic', random = () => Math.random()) {
    this.solo = difficulty
    this.random = random
    this.restart(mode)
  }

  load() {
    this.seconds = 60
    this.terrain = features(this.mapIndex)
    this.elapsed = 0
    this.nextDrop = 6
    this.dropIndex = this.mapIndex
    this.lastDrop = 0
    this.drops.clear()
    this.food.clear()
    this.fruit.clear()
    this.refillDots = []
    const treats = courses[this.mapIndex].fruit
    this.map.forEach((line, y) => [...line].forEach((c, x) => {
      if (c === '#' || (y === 8 && Math.abs(x - 12) < (this.mode === 'classic' ? 3 : 4))) return
      const side = Math.min(x, width - 1 - x)
      const index = treats.findIndex(([u, v]) => u === side && v === y)
      const star = side === 1 && (y === 1 || y === 15)
      const food = star ? 'star' : index < 0 ? 'dot' :
        (index % 2 === 0) === (x < 12) ? 'berry' : 'apple'
      this.food.set(tile(x, y), food)
      if (index >= 0) this.fruit.set(tile(x, y), food)
      if (this.mode==='rivals' && food==='dot' && (side+y)%2===0) this.refillDots.push(tile(x,y))
    }))
    this.respawn()
  }

  respawn(recovering = false) {
    this.phase = 'ready'
    this.traps = []
    this.popups = []
    this.noticeTime = this.freeze = this.slow = this.blast = 0
    this.players = Array.from({ length: this.mode === 'classic' ? 1 : 2 }, (_, i) => {
      const p = player(i, this.mode)
      p.score = this.players[i]?.score ?? 0
      if (recovering) p.grace = this.easy ? 4 : 2
      return p
    })
    const maze = courses[this.mapIndex]
    const starts = this.mode === 'classic' ? maze.solo : maze.duo
    const count = this.mode === 'classic' ? this.rules.clouds + Number(this.level >= (this.easy ? 4 : 3)) : starts.length
    this.clouds = starts.slice(0, count).map(([x, y], i) => ({
      ...actor(tile(x, y), i % 2 ? 'left' : 'right'), warp: 0,
      kind: personalities[this.easy && i === 1 ? 2 : this.easy && i === 2 ? 1 : i],
    }))
    if (this.mode==='friends' && this.level>=4) {
      this.clouds.push({...actor(tile(12,1),'right'),warp:0,kind:'Greedy'})
    }
  }

  restart(mode = this.mode, championship = this.championship) {
    this.mode = mode
    this.order = lineup(mode === 'rivals', this.random, championship)
    this.players = []
    this.firstLevel = this.level = 0
    this.started = false
    this.lives = this.rules.hearts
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
        this.lives = this.fullHeal ? this.rules.hearts : Math.min(this.rules.hearts, this.lives + (this.easy ? 2 : 1))
        this.level++
        this.load()
        break
      case 'won': case 'lost': this.restart(); break
    }
  }

  open(id: number, dir: Direction, p?: Player) {
    const next = neighbour(id, dir)
    if (p && this.traps.some(t => t.kind === 'Fence' && t.owner !== p && t.id === next && !p.shield && !p.grace)) return false
    return this.map[row(next)]?.[col(next)] === '.' || this.terrain.get(next)==='warp' || !!this.shortcut(next)?.open
  }

  steer(dir: Direction, index = 0) {
    const a = this.players[index]
    if (!a || a.captured || (this.phase !== 'ready' && this.phase !== 'playing')) return
    if (a.mischief) dir = reverse[dir]
    a.wish = dir
    if (this.phase === 'ready') {
      if (this.players.some(p => !p.wish)) return
      this.phase = 'playing'
      this.started = true
      this.sound('start')
    }
    if (dir === reverse[a.dir] && a.fraction) {
      a.id = neighbour(a.id, a.dir)
      a.dir = dir
      a.fraction = 1 - a.fraction
      a.glide = 0
    } else if (a.fraction && a.id===a.reached && !a.corrected && dir !== a.dir &&
      a.fraction <= Math.min(.85,this.rules.late*(1+a.glide/this.rules.pace)) &&
      this.open(a.id,dir,a) && !this.open(neighbour(a.id,a.dir),dir,a)) {
      // Correct a missed turn once. At adjacent junctions, a new input is
      // for the upcoming turn, so rapid inputs cannot keep snapping back.
      a.dir = dir
      a.fraction = a.glide = 0
      a.wish = undefined
      a.corrected = true
    }
  }

  use(index: number) {
    const p = this.players[index], rival = this.players[1 - index]
    if (this.phase !== 'playing' || !p?.item || !rival || p.rest || p.spin || p.bubble) return
    const item = p.item
    p.item = undefined
    this.sound('trick')
    if (item === 'Banana' || item === 'Fake fruit' || item === 'Fence') {
      this.traps.push({ owner: p, id: p.id, kind: item, life: item === 'Fence' ? 4 : 20 })
    } else if (item === 'Shield') {
      p.shield = 6
      p.mischief = p.whistle = 0
    } else if (item === 'Magnet') {
      p.magnet = .4
      this.collectNearby([p], 3, false)
    } else if (rival.shield || rival.grace || rival.rest) {
      this.popup(rival,'Blocked!')
    } else {
      if (item === 'Bubble') rival.bubble = 2
      if (item === 'Mischief') rival.mischief = 4
      if (item === 'Whistle') rival.whistle = 5
      if (item === 'Swap') {
        const travel = ({id, dir, fraction, reached, corrected}: Player) => ({id, dir, fraction, reached, corrected})
        const old = travel(p)
        Object.assign(p, travel(rival))
        Object.assign(rival, old)
        for (const q of this.players) {
          q.wish = undefined
          q.grace = Math.max(q.grace, .85)
          q.glide = 0
          this.popup(q,'Swap!')
        }
      }
    }
  }

  private collectNearby(ponies: Player[], radius: number, dotsOnly = true) {
    const magnets = ponies.map(p => ({p,...position(p)}))
    for (const [id, food] of this.food) {
      if (food === 'star' || (dotsOnly && food !== 'dot')) continue
      const inRange = magnets.filter(({x,y}) => {
        const dx = Math.abs(col(id) - x)
        return Math.hypot(Math.min(dx, width - dx), row(id) - y) <= radius
      })
      if (inRange.length) this.eat(id, inRange.map(m=>m.p), true)
    }
  }

  flow(id: number): Direction | undefined {
    const feature = this.terrain.get(id)
    if (feature === 'belt') return (col(id) < 12) === (row(id) < 8) ? 'right' : 'left'
    if (feature === 'current') return (this.elapsed % 12 < 6) === (row(id) < 8) ? 'down' : 'up'
  }

  hidden(p: Player) {
    return this.terrain.get(p.fraction > .5 ? neighbour(p.id,p.dir) : p.id) === 'bush'
  }

  private target(a: Cloud, p: Player) {
    if (p.whistle || p.power) return p.id
    if (this.retreat) return a.home
    if (a.kind === 'Sneaky') {
      let ahead = p.id
      let dir = p.dir
      // On late mazes Sneaky can anticipate the pony's shortcut.
      for (let i = 0; i < 4; i++) {
        if (p.wish && this.open(ahead, p.wish)) dir = p.wish
        if (!this.open(ahead, dir)) break
        ahead = this.warpExit(neighbour(ahead, dir))
      }
      return ahead
    }
    if (a.kind === 'Greedy' && distance(a,p) > 3) {
      let best = Infinity, prize = p.id
      for (const [id,item] of this.food) if (item !== 'dot') {
        const cost = gap(id,p.id) + gap(id,a.id) * .4
        if (cost < best) { best = cost; prize = id }
      }
      return prize
    }
    return p.id
  }
  private choose(a: Cloud | Player) {
    if ('wish' in a) {
      const old = a.dir
      if (a.wish && this.open(a.id, a.wish, a)) {
        a.dir = a.wish
        a.wish = undefined
      } else if (!this.open(a.id, a.dir, a)) {
        const turns = directions.filter(d => d !== reverse[a.dir] && this.open(a.id, d, a))
        if (turns.length === 1) a.dir = turns[0]
      }
      if (old !== a.dir) a.glide = 0
      return this.open(a.id, a.dir, a)
    }
    const paths = directions.filter(d => d !== reverse[a.dir] && this.open(a.id, d))
    if (!paths.length) a.dir = reverse[a.dir]
    else if (paths.length === 1) a.dir = paths[0]
    else {
      const active = this.players.filter(p => !p.rest && !p.grace && !p.captured && !this.hidden(p))
      if (active.length > 1 && this.random() < .5) active.reverse()
      const target = active.find(p => p.whistle) ?? active.sort((p, q) => distance(a, p) - distance(a, q))[0]
      const wander = this.mode === 'classic' ? this.rules.wander : .48
      const sleepy = target && a.kind === 'Sleepy' && distance(a,target) > 5
      if (!target || (!target.whistle && (sleepy || this.random() < wander - this.pressure * .05))) {
        a.dir = paths[Math.floor(this.random() * paths.length)]
      } else {
        const goal = this.target(a,target)
        const rank = (dir: Direction) => {
          const next = neighbour(a.id,dir)
          const crowded = this.clouds.some(c => c !== a && !c.rest && (c.id === next || neighbour(c.id,c.dir) === next))
          return gap(next,goal) * (target.power ? -1 : 1) + (crowded ? 2 : 0)
        }
        a.dir = paths.sort((l, r) => rank(l) - rank(r))[0]
      }
    }
    return true
  }

  private advance(a: Cloud | Player, distance: number): boolean {
    if (a.fraction === 0 && !this.choose(a)) return false
    a.fraction += distance
    if (a.fraction >= 1) {
      a.id = neighbour(a.id, a.dir)
      a.fraction -= 1
      if ('wish' in a && this.terrain.get(a.id)==='warp') {
        this.popup(a,'Warp!')
        a.id=this.warpExit(a.id)
        a.grace=Math.max(a.grace,.9)
        this.sound('trick')
      }
      if (!this.choose(a)) {
        a.fraction = 0
        return false
      }
    }
    return true
  }

  private popup(a: Actor, text: string) {
    this.popups.push({...position(a), text, life: .9})
  }
  private announce(text: string) {
    this.notice = text
    this.noticeTime = 2.4
  }
  private award(p: Player, points: number) {
    const value = points * (p.double ? 2 : 1)
    p.score += value
    return value
  }
  private refill(p: Player) {
    p.item = tricks[p.nextItem++ % tricks.length]
    p.charge = 0
  }
  private powerUp(ponies: Player[]) {
    for (const p of ponies) {
      if (!p.power) p.chain = 0
      p.power = this.rules.power
    }
  }
  private resetCloud(c: Cloud, seconds: number) {
    Object.assign(c, actor(c.home,c.dir), { rest: seconds, warp: 0 })
  }
  private star(eaters: Player[]) {
    if (this.mode === 'friends') {
      const friend = this.players.find(q => q.captured)
      if (friend) this.rescue(friend)
      if (this.power) {
        this.blast = .8
        for (const c of this.clouds) if (!c.rest) {
          this.popup(c,`+${this.award(eaters[0],100)}`)
          this.resetCloud(c,4)
        }
        this.announce('Rainbow blast! All clouds cleared.')
        this.sound('blast')
      }
      this.powerUp(this.players)
    } else this.powerUp(eaters)
  }

  private eat(id: number, eaters: Player[], silent = false) {
    const item = this.food.get(id)
    if (!item) return
    this.food.delete(id)
    for (const p of eaters) {
      const fruit = item === 'apple' || item === 'berry'
      const points = fruit ? (this.rush ? 100 : 50) : item === 'star' ? 100 : 10
      this.award(p, points / eaters.length)
      if (this.mode === 'rivals' && !p.item) {
        if (++p.charge >= this.cost || fruit) this.refill(p)
      }
      if (this.mode === 'friends' && fruit && eaters.length === 1) {
        const other = this.players.find(q => p !== q)!
        if (other.match && other.fruit === item) {
          this.popup(p,`+${this.award(p,150)}`)
          this.announce('Matching fruit! Team bonus')
          other.match = p.match = 0
          this.sound('rescue')
        } else {
          p.match = 6
          p.fruit = item
        }
      }
    }
    if (item === 'star') {
      this.star(eaters)
    } else if (this.fruitHeals && (item === 'berry' || item === 'apple')) {
      if (this.lives < this.rules.hearts) {
        this.lives++
        this.popup(eaters[0],'+1 HP')
      }
    }
    if (this.mode === 'friends' && this.food.size === 10) {
      this.powerUp(this.players)
    }
    if (!silent) this.sound(item)
    if (!this.food.size) this.finishLevel()
  }

  private finishLevel() {
    this.phase = this.level === this.order.length - 1 ? 'won' : 'cleared'
    this.sound('win')
  }

  // Drops are optional: they never replace food or delay a level clear.
  private spawnBonus() {
    this.drops.clear()
    this.nextDrop = this.elapsed + 14
    if (this.food.size <= 10) return
    const rivals = this.mode === 'rivals'
    const mirror = (id: number) => tile(width-1-col(id),row(id))
    const free = (id: number) => !this.terrain.has(id) && (!this.food.has(id) || this.food.get(id) === 'dot') &&
      this.players.every(p => gap(p.id,id) > 1.5) && !this.traps.some(t => t.id === id)
    const spots = new Set<number>()
    for (const [id,item] of this.food) {
      if (item !== 'dot' || !free(id) || (rivals && (col(id) === 12 || !free(mirror(id))))) continue
      spots.add(rivals ? Math.min(id,mirror(id)) : id)
    }
    if (!spots.size) return
    const near = [...spots].filter(id => this.players.some(p => gap(p.id,id) <= 7 || rivals && gap(p.id,mirror(id)) <= 7))
    const pool = near.length ? near : [...spots]
    const at = pool[Math.floor(this.random() * pool.length)]
    const bonus = bonuses[this.dropIndex++ % bonuses.length]
    this.drops.set(at,bonus)
    if (rivals) this.drops.set(mirror(at),bonus)
    this.lastDrop = this.elapsed
    this.announce(`${bonus} · ${bonusTips[bonus]}`)
  }
  get dropTime() { return Math.max(0, 11 - (this.elapsed - this.lastDrop)) }

  private collectBonus(id: number, eaters: Player[]) {
    const item = this.drops.get(id)
    if (!item) return
    this.drops.delete(id)
    const recipients = this.mode === 'friends' ? this.players : eaters
    if (item === 'Snowflake') this.freeze = 3.5
    if (item === 'Watch') this.slow = 7
    for (const p of recipients) {
      if (item === 'Carrot') p.dash = 4
      if (item === 'Horseshoe') p.shoe = true
      if (item === 'Golden apple') p.double = 8
      if (item === 'Butterfly') p.butterfly = 6
    }
    this.popup(eaters[0], item)
    this.announce(bonusTips[item]+'!')
    this.sound('trick')
  }

  private rescue(p: Player) {
    p.captured = 0
    this.popup(p,'Saved!')
    this.announce('Rescued! No hearts lost.')
    this.sound('rescue')
    for (const q of this.players) q.grace = 2.5
  }
  private hit(p: Player) {
    if (this.mode === 'friends' && !this.players.some(q => q.captured)) {
      p.captured = 6
      p.walking = false
      p.wish = undefined
      this.popup(p,'Help!')
      this.sound('hurt')
      return
    }
    this.loseHeart(p)
  }
  private loseHeart(p: Player) {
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
      for (const friend of this.players) {
        friend.captured = 0
        friend.grace = 3
      }
      this.announce('Lost a heart. Grab fruit to heal!')
    }
    p.walking = false
    p.wish = undefined
    p.bubble = p.spin = p.mischief = p.whistle = 0
    p.rest = 1
  }

  private movePlayer(p: Player, dt: number) {
    const warn = p.power > 1.8
    for (const key of ['power', 'shield', 'whistle', 'mischief', 'grace', 'bubble', 'spin', 'magnet',
      'dash', 'butterfly', 'double', 'match'] as const) {
      p[key] = Math.max(0, p[key] - dt)
    }
    if (warn && p.power <= 1.8 && (this.mode !== 'friends' || p === this.pony)) this.sound('warning')
    if (!p.power) p.chain = 0
    if (p.captured) {
      p.captured = Math.max(0,p.captured-dt)
      if (!p.captured) this.loseHeart(p)
      return false
    }
    if (p.rest) {
      p.rest = Math.max(0, p.rest - dt)
      if (!p.rest) {
        Object.assign(p, actor(p.home, p.home < centre ? 'left' : 'right'), {reached:p.home,glide:0,corrected:false})
        p.grace = 3
      }
      return false
    }
    if (p.bubble || p.spin) {
      p.walking = false
      return false
    }
    const old = p.id, dir = p.dir, sheltered = this.hidden(p)
    const speed = this.rules.pace + (p.power ? .9 : 0) + (p.dash ? 1.8 : 0)
    p.walking = this.advance(p, dt * Math.min(8.5,(speed + p.glide) * this.flowFactor(p)))
    p.waiting = p.walking ? 0 : p.waiting+dt
    if (sheltered && !this.hidden(p)) p.grace = Math.max(p.grace,.65)
    if (old !== p.id) {
      p.reached = p.id
      p.corrected = false
      p.glide = this.terrain.get(p.id) === 'ice' && dir === p.dir ? Math.min(2.4, p.glide+.55) : 0
    }
    const trap = this.traps.findIndex(t => t.kind !== 'Fence' && t.owner !== p && t.id === p.id && p.fraction < .5)
    if (trap >= 0) {
      const [t] = this.traps.splice(trap, 1)
      if (!p.shield && !p.grace) {
        if (t.kind === 'Banana') p.spin = 1.25
        else {
          const loss = Math.min(p.score,80)
          p.score -= loss
          this.popup(p,loss?`Fake! -${loss}`:'Fake!')
        }
        this.sound('trick')
      }
    }
    return old !== p.id
  }

  private flowFactor(a: Actor) {
    const dir = this.flow(a.id)
    if (!dir) return 1
    if (this.terrain.get(a.id) === 'belt') return a.dir === dir ? 1.38 : 1
    return a.dir === dir ? 1.32 : a.dir === reverse[dir] ? .8 : 1
  }
  private get pressure() {
    // The last three layouts add timing pressure. Keep some room to outrun a cloud.
    return Math.min(this.level,2) + Math.max(0,Math.min(this.level,6)-2) * .45 + Math.max(0,this.level-6)*.18
  }
  private moveCloud(c: Cloud, dt: number) {
    if (this.freeze) return
    if (c.rest > 0) {
      c.rest = Math.max(0,c.rest-dt)
      return
    }
    if (c.warp > 0) {
      c.warp = Math.max(0,c.warp-dt)
      return
    }
    const base = this.mode === 'classic' ? this.rules.speed : this.mode==='friends' ? 3.25 : 2.8
    const intro = this.mode==='classic' && this.difficulty==='Classic' && this.level===0
    const pace = base + this.pressure * (this.easy ? .16 : this.mode==='classic' ? .255 : .3) - (intro ? .25 : 0)
    const speed = this.players.every(p => p.power) ? 2.25 : pace
    const old = c.id
    this.advance(c, dt * speed * (this.slow ? .5 : 1) * this.flowFactor(c))
    if (old !== c.id && this.terrain.get(c.id) === 'portal') {
      c.id = tile(width-1-col(c.id),height-1-row(c.id))
      c.warp = 1.25
      c.fraction = 0
    }
  }
  private catchCloud(c: Cloud, catchers: Player[]) {
    const team = this.mode === 'friends' ? this.players : catchers
    for (const p of team) p.chain = Math.min(4,p.chain+1)
    let points = 0
    for (const p of catchers) points += this.award(p,200*p.chain/catchers.length)
    this.popup(c, `+${points}`)
    this.resetCloud(c,3)
    this.sound('pop')
  }

  // The renderer supplies steps of at most 1/60 s so collisions cannot skip a tile.
  tick(dt: number) {
    if (this.phase === 'hurt') {
      this.timer -= dt
      if (this.timer <= 0) this.respawn(true)
      return
    }
    if (this.phase !== 'playing') return
    this.elapsed += dt
    this.freeze = Math.max(0,this.freeze-dt)
    this.slow = Math.max(0,this.slow-dt)
    this.blast = Math.max(0,this.blast-dt)
    this.noticeTime = Math.max(0,this.noticeTime-dt)
    if (this.popups.length) this.popups = this.popups.filter(e => (e.life -= dt) > 0)
    if (this.traps.length) this.traps = this.traps.filter(t => (t.life -= dt) > 0)
    if (this.elapsed >= this.nextDrop) this.spawnBonus()
    if (!this.dropTime) this.drops.clear()
    if (this.mode === 'rivals') {
      const previous = this.seconds
      this.seconds = Math.max(0, this.seconds - dt)
      if (previous > 15 && this.rush) {
        for (const p of this.players) if (!p.item && p.charge >= this.cost) this.refill(p)
        this.sound('blast')
      }
      if ((previous > 30 && this.seconds <= 30) || (previous > 10 && this.seconds <= 10)) {
        if (previous > 30) {
          for (const id of this.refillDots) this.food.set(id,'dot')
          this.announce('Halfway! Dots and fruit are back.')
        }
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
    if (this.phase !== 'playing') return
    for (const p of arrivals) {
      const together = arrivals.filter(q => q.id === p.id)
      this.collectBonus(p.id,together)
      this.eat(p.id,together)
    }
    if (this.mode === 'friends') {
      const friend = this.players.find(p => p.captured)
      if (friend && distance(this.players[0],this.players[1]) <= 1) this.rescue(friend)
    }
    const butterflies = arrivals.filter(p=>p.butterfly)
    if (butterflies.length) this.collectNearby(butterflies,2.8)
    for (const p of arrivals) {
      if (!p.butterfly && this.mode === 'friends' && p.power) {
        // Pull only down connected lanes. A wall keeps the next lane separate.
        for (const dir of directions) {
          if (!this.open(p.id,dir)) continue
          const next = neighbour(p.id,dir)
          if (this.food.get(next)==='dot') this.eat(next,[p],true)
        }
      }
    }
    if (this.phase !== 'playing') return
    for (const cloud of this.clouds) {
      this.moveCloud(cloud,dt)
      if (cloud.rest || cloud.warp) continue
      const touching = this.players.filter(p => !p.rest && !p.captured && distance(p, cloud) <= (this.easy && !p.power ? .68 : .8))
      const catchers = touching.filter(p => p.power)
      if (catchers.length) {
        this.catchCloud(cloud,catchers)
      } else if (!this.freeze) {
        for (const p of touching) {
          if (p.grace || p.dash || this.hidden(p)) continue
          if (p.shoe) {
            p.shoe = false
            p.grace = 2
            this.popup(p,'Blocked!')
            this.sound('trick')
          } else this.hit(p)
          if (this.phase !== 'playing') return
        }
      }
    }
  }
}
