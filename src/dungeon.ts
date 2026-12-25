export const cols = 19, rows = 13
export const floors = ['Dewdrop Ruins', 'Honeycomb Halls', 'Frostbell Crypt', 'Bramble Vault', 'The Midnight Nest']
export const xOf = (id: number) => id % cols
export const yOf = (id: number) => Math.floor(id / cols)
export const steps = [-1, 1, -cols, cols]
export const distance = (a: number, b: number) => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b))
const near = (a: number, b: number) => Math.max(Math.abs(xOf(a) - xOf(b)), Math.abs(yOf(a) - yOf(b))) <= 1

export const bestiary = {
  jelly: { name: 'Mint jelly', hp: 5, hit: 2, info: 'Hops one tile, then bites on its next turn.' },
  bat: { name: 'Velvet bat', hp: 4, hit: 2, info: 'Flies two tiles each turn. Keep your distance!' },
  cap: { name: 'Sporecap', hp: 6, hit: 4, info: 'Marks a spore blast. Leave the red tiles before it bursts.' },
  ram: { name: 'Ember ram', hp: 9, hit: 5, info: 'Winds up a straight charge. Step sideways to dodge.' },
  wisp: { name: 'Glow wisp', hp: 5, hit: 2, info: 'Heals a nearby monster for 3 every other turn.' },
  dragon: { name: 'Dream Eater', hp: 32, hit: 6, info: 'Marks a blast under each pony. Calls bats at half health.' },
}
export type Kind = keyof typeof bestiary
export type Monster = {
  kind: Kind; at: number; hp: number; max: number; damage: number; awake: boolean
  warning: number[]; frozen: boolean; markedBy?: Hero; summoned?: boolean; recovering?: boolean
}
export const gear = {
  rose: { name: 'Rose blade', slot: 'weapon', info: '+2 hoof damage.' },
  wand: { name: 'Moon wand', slot: 'weapon', info: '+2 damage with Bolt and Frost.' },
  bell: { name: 'Echo bell', slot: 'weapon', info: 'Bolt also hits nearby foes for 3.' },
  fang: { name: 'Ruby fang', slot: 'weapon', info: 'Heal 2 HP with every hoof strike.' },
  shell: { name: 'Pearl shield', slot: 'charm', info: 'Take 1 less damage per hit.' },
  thorn: { name: 'Briar brooch', slot: 'charm', info: 'Return 3 damage when hit, even on guard.' },
  gem: { name: 'Ice crystal', slot: 'charm', info: 'Frost costs 1 less MP.' },
  feather: { name: 'Sky feather', slot: 'charm', info: 'Blink costs 1 MP and heals 1 HP in combat.' },
} as const
export type Gear = keyof typeof gear
export const gifts = {
  heart: { name: 'Wild heart', info: '+4 maximum HP. Restore 4 more HP now.' },
  hoof: { name: 'Thunder hooves', info: 'Deal 1 extra damage with every hoof strike.' },
  spark: { name: 'Star magic', info: '+2 maximum MP and +1 spell damage.' },
  harvest: { name: 'Soul nectar', info: 'Recover 2 HP whenever you defeat a monster.' },
  focus: { name: 'Meditation', info: 'Guard blocks 2 more damage and restores 1 more MP.' },
  comet: { name: 'Comet trail', info: 'Blink hits all foes around your landing spot for 3.' },
}
export type Gift = keyof typeof gifts
export const items = {
  tonic: { name: 'Berry tonic', info: 'Restore 9 HP to the active pony.' },
  mana: { name: 'Moon juice', info: 'Refill the active pony’s MP.' },
  bomb: { name: 'Sun bomb', info: 'Hit every foe within 5 steps for 6.' },
}
export type Item = keyof typeof items
export type Loot = Item | 'chest' | 'spring' | 'key'
export type Hero = {
  name: string; blue: boolean; at: number; hp: number; max: number; mp: number; capacity: number
  guard: number; weapon?: Gear; charm?: Gear; rescued: boolean
}
export const spells = {
  bolt: { name: 'Bolt', range: 5, cost: 2 },
  frost: { name: 'Frost', range: 4, cost: 4 },
  blink: { name: 'Blink', range: 4, cost: 2 },
}
export type Spell = keyof typeof spells
export type Command = ['move' | 'choose' | 'equip', number] | ['cast', Spell, number] | ['guard'] | ['use', Item]
export type Effect = { at: number; text: string; color: string; from?: number }
type Phase = 'play' | 'chest' | 'blessing' | 'won' | 'lost'
const gold = '#ffe479', mint = '#80ffd1', red = '#ff809e', blue = '#88eaff'

export class Dungeon {
  readonly seed: number
  readonly eclipse: boolean
  private state: number
  private history: Command[] = []
  floor = 1
  round = 1
  kills = 0
  phase: Phase = 'play'
  heroes: Hero[]
  active = 0
  private acted = new Set<Hero>()
  tiles = new Set<number>()
  loot = new Map<number, Loot>()
  exit = -1
  hasKey = false
  monsters: Monster[] = []
  bag: Record<Item, number> = { tonic: 1, mana: 1, bomb: 1 }
  spare: Gear[] = []
  blessings = new Set<Gift>()
  offers: Gear[] = []
  choices: Gift[] = []
  log: string[] = []
  effects: Effect[] = []

  constructor(coop = false, seed = Math.floor(Math.random() * 0x100000000), blue = false, eclipse = false) {
    this.state = this.seed = seed >>> 0
    this.eclipse = eclipse
    this.heroes = (coop ? [false, true] : [blue]).map(blue => ({
      name: blue ? 'Skye' : 'Blossom', blue, at: 0, hp: 18, max: 18, mp: 7, capacity: 7,
      guard: 0, rescued: false,
    }))
    if (coop) this.bag.tonic++
    if (eclipse) this.bag.bomb = 0
    this.generate()
  }

  // Replay player decisions instead of serializing live object references (marks, turns).
  command(input: Command) {
    let accepted = false
    switch (input[0]) {
      case 'move': accepted = this.move(input[1]); break
      case 'choose': accepted = this.choose(input[1]); break
      case 'equip': accepted = this.equip(input[1]); break
      case 'guard': accepted = this.guard(); break
      case 'use': accepted = this.use(input[1]); break
      case 'cast': accepted = this.cast(input[1], input[2]); break
    }
    if (accepted) this.history.push(input)
    return accepted
  }
  save() {
    return JSON.stringify({ seed: this.seed, coop: this.coop, blue: this.heroes[0].blue,
      eclipse: this.eclipse, commands: this.history })
  }
  static restore(save: string) {
    const { seed, coop, blue, eclipse, commands } = JSON.parse(save)
    if (!Number.isInteger(seed) || !Array.isArray(commands) || commands.length > 10000) throw Error('Invalid run')
    const d = new Dungeon(coop, seed, blue, eclipse)
    for (const input of commands) if (!d.command(input)) throw Error('Incompatible run')
    d.effects = []
    return d
  }

  get hero() { return this.heroes[this.active] }
  get coop() { return this.heroes.length > 1 }
  get final() { return this.floor === floors.length }
  get fighting() { return this.monsters.some(m => m.awake || this.inReach(m)) }
  get stride() { return this.fighting ? 1 : 3 }
  get block() { return this.blessings.has('focus') ? 4 : 2 }
  get attack() { return 3 + (this.hero.weapon === 'rose' ? 2 : 0) + Number(this.blessings.has('hoof')) }
  get magic() { return (this.hero.weapon === 'wand' ? 2 : 0) + Number(this.blessings.has('spark')) }
  cost(s: Spell) {
    return spells[s].cost - Number(s === 'frost' && this.hero.charm === 'gem' || s === 'blink' && this.hero.charm === 'feather')
  }

  private random(limit: number) {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0
    return Math.floor(this.state / 0x100000000 * limit)
  }
  private shuffle<T>(list: T[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = this.random(i + 1)
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  private say(text: string) {
    this.log.unshift(text)
    this.log.length = Math.min(this.log.length, 30)
  }
  private effect(at: number, text: string, color = gold, from?: number) {
    this.effects.push({ at, text, color, from })
  }

  // Six rooms, a randomized spanning tree, then one or two extra routes.
  private generate() {
    // Skipping a chest on a replay must not change the layout of the next floor.
    this.state = (this.seed + Math.imul(this.floor, 0x9e3779b9)) >>> 0
    this.tiles.clear()
    this.loot.clear()
    this.acted.clear()
    this.active = 0
    this.hasKey = false
    this.exit = -1
    this.monsters = []
    this.effects = []
    this.phase = 'play'
    const rooms = Array.from({ length: 6 }, (_, i) => {
      const w = 4 + this.random(2), h = 4 + this.random(2)
      const x = 1 + i % 3 * 6 + this.random(6 - w)
      const y = 1 + Math.floor(i / 3) * 6 + this.random(6 - h)
      const cells: number[] = []
      for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) {
        const at = v * cols + u
        cells.push(at)
        this.tiles.add(at)
      }
      return { x, y, w, h, cells: this.shuffle(cells) }
    })
    const edges = this.shuffle([[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]])
    const labels = rooms.map((_, i) => i)
    let extra = 1 + this.random(2)
    for (const [a, b] of edges) {
      const left = labels[a], right = labels[b]
      if (left === right) {
        if (!extra) continue
        extra--
      }
      labels.forEach((n, i) => { if (n === right) labels[i] = left })
      const p = rooms[a], q = rooms[b], horizontal = b === a + 1
      const low = horizontal ? Math.max(p.y, q.y) : Math.max(p.x, q.x)
      const high = horizontal ? Math.min(p.y + p.h, q.y + q.h) : Math.min(p.x + p.w, q.x + q.w)
      const lane = low + this.random(high - low)
      const length = high - lane > 1 && this.random(3) === 0 ? 2 : 1
      for (let i = 0; i < length; i++) {
        const start = horizontal ? p.x + p.w : p.y + p.h
        const end = horizontal ? q.x : q.y
        for (let j = start; j < end; j++) this.tiles.add(horizontal ? (lane + i) * cols + j : j * cols + lane + i)
      }
    }
    const start = this.random(2) * 3 + (this.floor > 1 && this.random(2) ? 2 : 0)
    const origin = rooms[start]
    this.heroes.forEach((p, i) => {
      p.at = (origin.y + 2) * cols + origin.x + 1 + i
      p.guard = 0
      p.rescued = false
      origin.cells.splice(origin.cells.indexOf(p.at), 1)
    })
    const far = 5 - start
    const others = this.shuffle([0,1,2,3,4,5].filter(i => i !== start && i !== far))
    // Interior columns create cover without closing a doorway or dividing a room.
    for (const i of others) {
      const room = rooms[i]
      if (this.floor === 1 || !this.random(3)) continue
      const spot = room.cells.findIndex(id => xOf(id) > room.x && xOf(id) < room.x + room.w - 1 &&
        yOf(id) > room.y && yOf(id) < room.y + room.h - 1)
      this.tiles.delete(room.cells.splice(spot,1)[0])
    }
    const put = (i: number, loot: Loot) => this.loot.set(rooms[i].cells.pop()!, loot)
    if (!this.final) {
      const room = rooms[far]
      const inside = room.cells.findIndex(id => xOf(id) > room.x && xOf(id) < room.x + room.w - 1 &&
        yOf(id) > room.y && yOf(id) < room.y + room.h - 1)
      this.exit = room.cells.splice(inside, 1)[0]
      put(others.find(i => i % 3 !== start % 3)!, 'key')
    } else this.spawn('dragon', rooms[far].cells.pop()!)
    put(start, 'chest')
    put(others[0], 'chest')
    put(others[1], 'spring')
    put(others[2], 'tonic')
    put(others[3], this.random(2) ? 'mana' : 'bomb')
    if (this.coop) put(far, 'chest')

    const pack: Kind[] = ['jelly', 'bat', 'cap', 'jelly', 'bat']
    if (this.floor >= 2) pack.splice(3, 1, 'ram')
    if (this.floor >= 3) pack.splice(4, 1, 'wisp')
    this.shuffle(pack)
    const nests = [...others, far]
    const count = 5 + Math.floor(this.floor / 2) + (this.coop ? 3 : 0) + (this.eclipse ? 2 : 0)
    for (let n = 0; n < count; n++) {
      const room = rooms[nests[n % nests.length]]
      const index = room.cells.findIndex(id => this.heroes.every(p => distance(p.at, id) >= 6))
      const [id] = room.cells.splice(Math.max(0, index), 1)
      this.spawn(pack[n] ?? pack[this.random(pack.length)], id)
    }
    this.say(this.final ? 'Defeat the Dream Eater to rescue the stars!' : `Floor ${this.floor}: find the star key and reach the gate.`)
  }

  private spawn(kind: Kind, at: number) {
    const stats = bestiary[kind]
    const max = stats.hp + (kind === 'dragon' ? (this.coop ? 23 : 0) : this.floor - 1 + Number(this.coop)) + (this.eclipse ? 2 : 0)
    this.monsters.push({ at, kind, hp: max, max, awake: false, frozen: false, warning: [],
      damage: stats.hit + (this.floor >= 3 && kind !== 'dragon' ? 1 : 0) + Number(this.eclipse) })
  }

  monster(at: number) { return this.monsters.find(m => m.at === at) }
  pony(at: number) { return this.heroes.find(p => p.at === at) }
  // Spells travel around corners, but never through a wall.
  private paths(start: number, limit = Infinity) {
    const seen = new Map<number, number>([[start, 0]])
    for (const [id, d] of seen) {
      if (d >= limit) continue
      for (const delta of steps) {
        const next = id + delta
        if (!seen.has(next) && this.tiles.has(next)) seen.set(next, d + 1)
      }
    }
    return seen
  }
  private inReach(m: Monster, at = this.hero.at) {
    const reach = this.paths(m.at, m.kind === 'dragon' ? 8 : 5)
    return this.heroes.some(p => p.hp && reach.has(p === this.hero ? at : p.at))
  }
  route(to: number) {
    const from = this.hero.at
    if (!this.tiles.has(to) || to === from) return []
    const stride = this.stride
    // Keep real predecessors: two equally close squares need not both be passable.
    const parent = new Map([[from, from]])
    for (const id of parent.keys()) {
      if (id === to) break
      if (id !== from && (this.monster(id) || id === this.exit || this.pony(id)?.hp && stride === 1)) continue
      for (const s of steps) {
        const next = id + s
        if (!parent.has(next) && this.tiles.has(next)) parent.set(next, id)
      }
    }
    if (!parent.has(to)) return []
    const path: number[] = []
    for (let id = to; id !== from; id = parent.get(id)!) path.unshift(id)
    const route: number[] = []
    for (const id of path.slice(0, stride)) {
      const ally = this.pony(id)
      if (this.monster(id) || ally && (id === to || !ally.hp)) {
        if (!route.length) route.push(id)
        break
      }
      route.push(id)
      if (this.loot.has(id) || id === this.exit || this.monsters.some(m => this.inReach(m,id))) break
    }
    if (route.length > 1 && this.pony(route.at(-1)!)) route.pop()
    return route
  }
  targets(s: Spell) {
    const reach = this.paths(this.hero.at, spells[s].range)
    return [...reach.keys()].filter(id => s === 'blink' ? !this.monster(id) && !this.pony(id) && id !== this.exit : this.monster(id))
  }
  splash(at: number) { return [...this.tiles].filter(id => near(id, at)) }
  private heal(p: Hero, amount: number) {
    if (!p.hp || p.hp === p.max) return
    const gain = Math.min(amount, p.max - p.hp)
    p.hp += gain
    this.effect(p.at, `+${gain}`, mint)
  }
  private restore(p: Hero, amount: number) { p.mp = Math.min(p.capacity, p.mp + amount) }
  private hit(m: Monster, damage: number, source: Hero, combo = true) {
    const linked = combo && m.markedBy && m.markedBy !== source
    if (linked) damage += 2
    m.markedBy = source
    m.awake = true
    m.hp -= damage
    this.effect(m.at, `${linked ? 'Duo! ' : ''}-${damage}`, gold, source.at)
    const name = bestiary[m.kind].name
    if (m.hp <= 0) {
      this.monsters.splice(this.monsters.indexOf(m), 1)
      this.kills++
      this.say(`${source.name} defeated ${name}!`)
      if (this.blessings.has('harvest')) this.heal(source, 2)
      if (m.kind === 'dragon') this.phase = 'won'
    } else this.say(`${linked ? 'Duo! ' : ''}${source.name} hit ${name} for ${damage}.`)
  }
  private collect() {
    const p = this.hero, item = this.loot.get(p.at)
    if (!item) return
    this.loot.delete(p.at)
    if (item === 'key') {
      this.hasKey = true
      this.effect(p.at, 'Key!')
      this.say('Star key found! The gate is open.')
    } else if (item === 'spring') {
      for (const ally of this.heroes) {
        this.heal(ally, 6)
        this.restore(ally, 3)
      }
      this.say('Moon spring: +6 HP and +3 MP for the party.')
    } else if (item === 'chest') {
      const owned = [...this.spare, ...this.heroes.flatMap(h => [h.charm, h.weapon])]
      this.offers = this.shuffle(Object.keys(gear) as Gear[]).sort((a,b) => Number(owned.includes(a)) - Number(owned.includes(b))).slice(0, 2)
      this.phase = 'chest'
    } else {
      this.bag[item]++
      this.effect(p.at, '+1')
      this.say(`Packed ${items[item].name}.`)
    }
  }
  private wear(id: Gear) {
    const slot = gear[id].slot, old = this.hero[slot]
    if (old) this.spare.push(old)
    this.hero[slot] = id
    this.say(`${this.hero.name} equipped ${gear[id].name}.`)
  }
  choose(index: number) {
    if (this.phase === 'chest' && (this.offers[index] || index === 2)) {
      if (index === 2) {
        this.bag.mana++
        this.say('Packed Moon juice and kept the old gear.')
      } else this.wear(this.offers[index])
      this.offers = []
      this.phase = 'play'
      this.finish()
    } else if (this.phase === 'blessing' && this.choices[index]) {
      const gift = this.choices[index]
      this.blessings.add(gift)
      this.choices = []
      for (const p of this.heroes) {
        if (gift === 'heart') p.max += 4
        if (gift === 'spark') p.capacity += 2
        p.hp = Math.min(p.max, p.hp + this.campHeal + (gift === 'heart' ? 4 : 0))
        p.mp = p.capacity
      }
      this.floor++
      this.round++
      this.generate()
    } else return false
    return true
  }
  get campHeal() { return this.eclipse ? 3 : 6 }
  equip(index: number) {
    if (this.phase !== 'play' || !this.spare[index]) return false
    this.effects = []
    this.wear(this.spare.splice(index, 1)[0])
    this.finish()
    return true
  }
  use(item: Item) {
    const p = this.hero
    if (this.phase !== 'play' || !this.bag[item] || item === 'tonic' && p.hp === p.max || item === 'mana' && p.mp === p.capacity) return false
    const victims = this.targets('bolt').map(id => this.monster(id)!)
    if (item === 'bomb' && !victims.length) return false
    this.effects = []
    this.bag[item]--
    this.say(`${p.name} used ${items[item].name}.`)
    if (item === 'tonic') this.heal(p, 9)
    if (item === 'mana') { this.restore(p, p.capacity); this.effect(p.at, 'MP!', blue) }
    if (item === 'bomb') for (const m of victims) this.hit(m, 6, p)
    this.finish()
    return true
  }
  guard() {
    if (this.phase !== 'play') return false
    this.effects = []
    this.hero.guard = this.block
    const ally = this.heroes.find(p => p.hp && distance(p.at, this.hero.at) === 1)
    if (ally) {
      ally.guard = this.block
      this.effect(ally.at, 'Cover', blue)
    }
    this.restore(this.hero, 1 + Number(this.blessings.has('focus')))
    this.effect(this.hero.at, 'Guard', blue)
    this.say(`${this.hero.name} guards and focuses.`)
    this.finish()
    return true
  }
  cast(s: Spell, at: number) {
    const p = this.hero
    if (this.phase !== 'play' || p.mp < this.cost(s) || !this.targets(s).includes(at)) return false
    this.effects = []
    p.mp -= this.cost(s)
    this.effect(at, spells[s].name, blue, p.at)
    if (s === 'blink') {
      if (p.charm === 'feather' && this.fighting) this.heal(p, 1)
      p.at = at
      if (this.blessings.has('comet')) {
        for (const m of this.monsters.filter(m => near(m.at, at))) this.hit(m, 3, p)
      }
      if (this.phase === 'play') this.collect()
    } else {
      const victims = this.monsters.filter(m => m.at === at || near(m.at, at) && (s === 'frost' || p.weapon === 'bell'))
      for (const m of victims) {
        if (s === 'frost') { m.frozen = true; m.warning = [] }
        this.hit(m, s === 'frost' ? 2 + this.magic : m.at === at ? 4 + this.magic : 3, p)
      }
    }
    this.finish()
    return true
  }
  move(to: number) {
    if (this.phase !== 'play') return false
    const path = this.route(to)
    if (!path.length) return false
    const id = path.at(-1)!, p = this.hero, ally = this.pony(id), m = this.monster(id)
    if (id === this.exit && !this.hasKey) return false
    this.effects = []
    if (m) {
      this.hit(m, this.attack, p)
      this.restore(p, 1)
      if (p.weapon === 'fang') this.heal(p, 2)
    } else if (ally && !ally.hp && !ally.rescued) {
      ally.rescued = true
      ally.hp = 7
      this.effect(ally.at, 'Rescued!', mint)
      this.say(`${p.name} helped ${ally.name} back up!`)
    } else if (id === this.exit) {
      this.phase = 'blessing'
      this.choices = this.shuffle((Object.keys(gifts) as Gift[]).filter(g => !this.blessings.has(g))).slice(0, 3)
    } else {
      if (ally) ally.at = p.at
      p.at = id
      this.collect()
    }
    this.finish()
    return true
  }

  private hurt(p: Hero, m: Monster) {
    const damage = Math.max(0, m.damage - p.guard - Number(p.charm === 'shell'))
    p.hp = Math.max(0, p.hp - damage)
    this.effect(p.at, damage ? `-${damage}` : 'Block', red, m.at)
    this.say(!p.hp ? `${p.name} is down!` : damage ? `${bestiary[m.kind].name} hit ${p.name} for ${damage}.` : `${p.name} blocked the hit!`)
    if (p.charm === 'thorn' && m.hp > 0) this.hit(m, 3, p, false)
  }
  private act(m: Monster) {
    if (m.hp <= 0 || (!m.awake && !this.inReach(m))) return
    m.awake = true
    if (m.frozen) { m.frozen = false; return }
    const alive = this.heroes.filter(p => p.hp)
    if (!alive.length) return
    if (m.warning.length) {
      for (const id of m.warning) this.effect(id, '', red, m.at)
      for (const p of alive) {
        if (m.warning.includes(p.at)) this.hurt(p, m)
        else if (m.warning.some(id => distance(id,p.at) === 1)) {
          this.restore(p, 1)
          this.effect(p.at, 'Dodge!', mint)
        }
      }
      if (m.kind === 'ram') {
        for (const id of m.warning) {
          if (this.pony(id) || this.monster(id) || id === this.exit) break
          m.at = id
        }
      }
      m.warning = []
      m.recovering = true
      return
    }
    const reach = this.paths(m.at)
    const target = alive.sort((a,b) => reach.get(a.at)! - reach.get(b.at)!)[0]
    const d = reach.get(target.at)!
    if (m.kind === 'dragon' && !m.summoned && m.hp <= m.max / 2) {
      m.summoned = true
      const spaces = [...reach.keys()].filter(id => !this.pony(id) && !this.monster(id) && !this.loot.has(id))
      for (const id of spaces.slice(0, 2)) this.spawn('bat', id)
      this.say('The Dream Eater called two bats!')
      return
    }
    const recovering = m.recovering
    m.recovering = false
    if (!recovering && m.kind === 'wisp') {
      const friend = this.monsters.find(other => other !== m && other.hp < other.max && reach.get(other.at)! <= 3)
      if (friend) {
        const gain = Math.min(3, friend.max - friend.hp)
        friend.hp += gain
        m.recovering = true
        this.effect(friend.at, `+${gain}`, mint, m.at)
        return
      }
    }
    if (recovering && d === 1 && m.kind !== 'wisp') return
    if (!recovering && m.kind === 'dragon' && d <= 5) {
      m.warning = [...new Set(alive.flatMap(p => [...this.paths(p.at, 2)].filter(([,n]) => n !== 1).map(([id]) => id)))]
    } else if (!recovering && m.kind === 'cap' && d <= 4) {
      m.warning = this.splash(target.at).filter(id => distance(target.at, id) !== 1)
    } else if (!recovering && m.kind === 'ram' && d <= 5 && distance(m.at, target.at) === d &&
      (xOf(m.at) === xOf(target.at) || yOf(m.at) === yOf(target.at))) {
      const step = (target.at - m.at) / d
      for (let i = 1; i <= 5 && this.tiles.has(m.at + step * i); i++) m.warning.push(m.at + step * i)
    }
    if (m.warning.length) {
      this.say(`${bestiary[m.kind].name} is aiming! Dodge the red tiles.`)
      return
    }
    if (d === 1) { this.hurt(target, m); return }
    // Choose a route around the locked gate, fallen ponies and other foes.
    const path = new Map([[target.at, 0]])
    for (const [at, depth] of path) {
      if (at === m.at) break
      for (const s of steps) {
        const id = at+s
        if (this.tiles.has(id) && !path.has(id) && id !== this.exit &&
          (id === m.at || !this.monster(id) && !this.pony(id))) path.set(id, depth+1)
      }
    }
    for (let i = 0; i < (m.kind === 'bat' ? 2 : 1); i++) {
      const next = steps.map(s => m.at + s).find(id => path.get(id)! < path.get(m.at)! &&
        !this.pony(id) && !this.monster(id) && id !== this.exit)
      if (next === undefined) break
      m.at = next
    }
  }
  private finish() {
    if (this.phase !== 'play') return
    this.acted.add(this.hero)
    const next = this.heroes.findIndex(p => p.hp && !this.acted.has(p))
    if (next >= 0) { this.active = next; return }
    for (const m of [...this.monsters]) {
      this.act(m)
      if (this.phase !== 'play') return
    }
    this.heroes.forEach(p => { p.guard = 0 })
    this.acted.clear()
    if (!this.heroes.some(p => p.hp)) { this.phase = 'lost'; return }
    this.active = this.heroes.findIndex(p => p.hp)
    this.round++
  }
}
