import { cols, distance, layout, near, ray, sight, steps, within, xOf, yOf, type Field, type Terrain } from './vault.ts'
import { branches, spells, type Lesson, type Spell, type Upgrade } from './skills.ts'
import { classes, mutations, roles, tree, type Mutation, type Path, type Role } from './classes.ts'
import { act, bestiary, bosses, type Kind, type Monster } from './monsters.ts'
export { cols, rows, xOf, yOf, steps, distance } from './vault.ts'
export { spells, type Spell, bestiary, type Kind, type Monster }

export const floors = ['Dewdrop Ruins','Threadfall','The Silk Garden','Honeycomb Halls','Amber Market','The Golden Hive',
  'Frostbell Crypt','Snowdrop Pass','The Hollow Glacier','Bramble Vault','Mosslight Maze','The Spore Court',
  'Moonlit Belfry','Starless Stair','The Midnight Nest']
export const slots = ['weapon','armor','shoes','head','charm'] as const
export const gear = {
  rose: { name: 'Rose blade', slot: 'weapon', info: '+2 hoof damage.' },
  wand: { name: 'Moon wand', slot: 'weapon', info: '+2 damage with offensive magic.' },
  bell: { name: 'Echo bell', slot: 'weapon', info: 'Bolt also hits nearby foes for 3.' },
  fang: { name: 'Ruby fang', slot: 'weapon', info: 'Heal 1 HP on a successful hoof strike.' },
  shell: { name: 'Pearl shield', slot: 'charm', info: 'Take 1 less damage per hit.' },
  thorn: { name: 'Briar brooch', slot: 'charm', info: 'Return 3 damage when hit, even on guard.' },
  gem: { name: 'Ice crystal', slot: 'charm', info: 'Frost costs 1 less MP.' },
  feather: { name: 'Sky feather', slot: 'charm', info: 'Blink costs 1 MP and heals 1 HP in combat.' },
  velvet: { name: 'Velvet vest', slot: 'armor', info: 'Block 2 damage while below half HP.' },
  mail: { name: 'Silver mail', slot: 'armor', info: 'Block 1 damage from every hit.' },
  boots: { name: 'Cloud shoes', slot: 'shoes', info: '+1 movement.' },
  slippers: { name: 'Silk slippers', slot: 'shoes', info: 'Ignore webs and spikes.' },
  laurel: { name: 'Star laurel', slot: 'head', info: '+2 MP after each battle.' },
  helm: { name: 'Honey helm', slot: 'head', info: '+1 guard and +1 hoof damage.' },
  crown: { name: 'Frostflower crown', slot: 'head', info: 'Frozen foes explode on death for 6 damage.' },
  moon: { name: 'Moonlight shoes', slot: 'shoes', info: 'Teleporting leaves a decoy.' },
  plate: { name: 'Thornheart armor', slot: 'armor', info: 'Reflect half a hit when guarding.' },
  chime: { name: 'Bunny bell', slot: 'charm', info: 'Bunnies last two extra rounds.' },
  thunder: { name: 'Thunder wand', slot: 'weapon', info: 'Lightning jumps again and restores 1 MP on hit.' },
  eclipse: { name: 'Eclipse dagger', slot: 'weapon', info: 'Sneak kills teleport you onto the defeated enemy’s tile.' },
} as const
export type Gear = keyof typeof gear
const legendary: Gear[] = ['crown','moon','plate','chime','thunder','eclipse']
export const rarity = (id: Gear) => legendary.includes(id) ? 'Legendary' :
  ['shell','thorn','fang','wand','mail','boots','helm'].includes(id) ? 'Rare' : 'Common'
export const gearPrice = (id: Gear) => ({Common:8,Rare:16,Legendary:32})[rarity(id)]
export const retrainPrice=10
export const gifts = {
  heart: { name: 'Wild heart', info: '+4 maximum HP. Restore 4 more HP now.' },
  hoof: { name: 'Thunder hooves', info: 'Deal 1 extra damage with every hoof strike.' },
  spark: { name: 'Star magic', info: '+2 maximum MP and +1 spell damage.' },
  harvest: { name: 'Soul nectar', info: 'Recover 1 HP whenever you defeat a monster.' },
  focus: { name: 'Meditation', info: 'Guard blocks 2 more damage and restores 1 more MP.' },
  comet: { name: 'Comet trail', info: 'Blink hits all foes around your landing spot for 3.' },
  quiver: { name: 'Wind rider', info: 'Move one extra tile per turn.' },
  well: { name: 'Deep well', info: 'Recover 1 extra MP per hoof strike.' },
  grace: { name: 'Grace', info: 'Ignore opportunity attacks.' },
  luck: { name: 'Lucky star', info: 'Earn two extra coins per kill.' },
  feast: { name: 'Picnic', info: 'Double healing between floors.' },
  compass: { name: 'Stargazer', info: 'Reveal the gate and the key or guardian’s starting square.' },
  flask: { name: 'Alchemist', info: 'Receive a free tonic at every camp.' },
  swift: { name: 'First light', info: 'Start each floor with 3 extra movement for your first battle turn.' },
  winter: { name: 'Deep winter', info: 'Deal 3 extra damage when shattering chilled foes.' },
  treasure: { name: 'Treasure hunt', info: 'Every chest offers legendary gear.' },
  picnic: { name: 'Snacks', info: 'Heal 2 HP after each battle.' },
  powder: { name: 'Sunburst', info: 'Bombs deal 10 damage and interrupt aimed attacks.' },
  sentry: { name: 'Eagle eye', info: 'Overwatch hits for 5 more damage and pins its target.' },
  veil: { name: 'Moon dust', info: 'Disengage leaves a decoy on your tile for two rounds.' },
  cometBoots: { name: 'Shooting star', info: 'Dash deals 5 damage to adjacent monsters before you move.' },
  study: { name: 'Star scholar', info: 'Each pony immediately gains 3 attribute points.' },
  finisher: { name: 'Last light', info: 'Direct hits deal 4 extra damage to enemies below one quarter HP.' },
}
export type Gift = keyof typeof gifts
export const items = {
  tonic: { name: 'Berry tonic', info: 'Restore 9 HP to the active pony.' },
  mana: { name: 'Moon juice', info: 'Refill the active pony’s MP.' },
  bomb: { name: 'Sun bomb', info: 'Hit visible foes and barrels within 5 tiles for 6.' },
}
export const prices = { tonic: 5, mana: 4, bomb: 8 }
export type Item = keyof typeof items
export type Loot = Item | 'chest' | 'spring' | 'key' | 'shop' | 'shrine' | 'rescue' | 'curse' | 'trial' | 'vault'
export type Hero = {
  name: string; blue: boolean; at: number; hp: number; max: number; mp: number; capacity: number
  guard: number; weapon?: Gear; charm?: Gear; armor?: Gear; shoes?: Gear; head?: Gear; rescued: boolean; regen: number
  skills: Spell[]; upgrades: Partial<Record<Spell,Upgrade>>; level: number; xp: number
  counter?: boolean; taunt?: boolean; manaShield?: boolean
  role: Role; path?: Path; known: Spell[]; mutations: Mutation[]; stats: number[]; points: number
  stealth: number; courage: number; armorStacks: number; spellsCast: number; mainSpells: number
  element?: string; watch?: boolean; extraRound?: number; planted?: boolean; saved?: boolean; swift?: boolean; vanished?: boolean
  prepared?: boolean
}
export type Command = ['move' | 'choose' | 'equip', number] | ['cast', Spell, number] |
  ['guard' | 'end' | 'dash' | 'disengage' | 'watch' | 'reconsider'] | ['use', Item] |
  ['slot', number, number, Spell] | ['train', number, number] |
  ['buy', number, Gear] | ['retrain', number, Spell, Upgrade]
export type Effect = { at: number; text: string; color: string; from?: number }
type Phase = 'play' | 'chest' | 'blessing' | 'learn' | 'upgrade' | 'replace' | 'path' | 'mutation' | 'shop' | 'event' | 'won' | 'lost'
type Arrow = { at: number; route: number[]; source: Monster }
type ObserveAction = (m: Monster,from: number,hp: number[])=>void
const gold = '#ffe479', mint = '#80ffd1', red = '#ff809e', blue = '#88eaff'
export const xpNeeded = (p: Hero) => p.level===1 ? 7 : 10+Math.floor(2.6*p.level)
export const supplyLimit = 4

export class Dungeon {
  readonly seed: number
  readonly eclipse: boolean
  private state: number
  private history: Command[] = []
  floor = 1
  round = 1
  kills = 0
  coins = 0
  phase: Phase = 'play'
  heroes: Hero[]
  active = 0
  private acted = new Set<Hero>()
  moves = 4
  main = true
  bonus = true
  safe = false
  private walking = 0
  tiles = new Set<number>()
  visible = new Set<number>()
  explored = new Set<number>()
  terrain = new Map<number,Terrain>()
  fields = new Map<number,{ kind: Field; turns: number; owner: Hero }>()
  crack = -1
  private secret: number[] = []
  loot = new Map<number, Loot>()
  exit = -1
  hasKey = false
  monsters: Monster[] = []
  arrows: Arrow[] = []
  eclipseTiles = new Set<number>()
  rifts = new Set<number>()
  private eclipseSource?: Monster
  private eclipseClock=0
  fallen = new Map<number,Kind>()
  bag: Record<Item, number> = { tonic: 1, mana: 1, bomb: 1 }
  spare: Gear[] = []
  purchased=false
  blessings = new Set<Gift>()
  offers: Gear[] = []
  choices: Gift[] = []
  lessons: Lesson[] = []
  mutationChoices: Mutation[] = []
  event?: 'curse' | 'trial'
  rooms = new Map<number,string>()
  signs = new Map<number,{name:string; risk:boolean; direction:number}>()
  private eventAt = -1
  private trialAt = -1
  private engaged = false
  private battleKills = 0
  private bonusTime = false
  private extra = false
  private echo = false
  private resonance = 0
  private chaos = -1
  private sneaking = false
  private dealt = false
  private pendingLevel = false
  private atGate = false
  pupil = 0
  log: string[] = []
  effects: Effect[] = []
  private noise = -1
  constructor(coop = false, seed = Math.floor(Math.random() * 0x100000000), blue = false, eclipse = false, party: Role[] = []) {
    this.state = this.seed = seed >>> 0
    this.eclipse = eclipse
    this.heroes = (coop ? [false,true] : [blue]).map((blue,i) => {
      const role=party[i] ?? 'Arcane'
      if (!roles.includes(role)) throw Error('Unknown class')
      const {hp,mp,tree,stats}=classes[role], skills=tree.map(track=>track[0])
      return {
        name: blue ? 'Skye' : 'Blossom', blue, at: 0, hp, max: hp, mp, capacity: mp,
        guard: 0, rescued: false, regen: 0, skills, upgrades: {}, level: 1, xp: 0,
        role, known: [...skills], stats: [...stats], points: 0, mutations: [],
        stealth: 0, courage: 0, armorStacks: 0, spellsCast: 0, mainSpells: 0,
      }
    })
    if (coop) this.bag.tonic++
    if (eclipse) this.bag.bomb = 0
    this.generate()
  }
  command(input: Command) {
    this.effects=[]
    let accepted = false
    switch (input[0]) {
      case 'move': accepted = this.move(input[1]); break
      case 'choose': accepted = this.choose(input[1]); break
      case 'equip': accepted = this.equip(input[1]); break
      case 'guard': accepted = this.guard(); break
      case 'watch': accepted = this.watch(); break
      case 'reconsider':
        if (this.phase==='replace' || this.phase==='upgrade') {
          this.offerSkills(this.heroes[this.pupil])
          accepted=true
        }
        break
      case 'slot': accepted = this.slot(input[1],input[2],input[3]); break
      case 'train': accepted = this.train(input[1],input[2]); break
      case 'buy': {
        const p=this.heroes[input[1]],id=input[2]
        if (this.phase!=='blessing' || !p || this.purchased || !this.stock(p).includes(id) || this.coins<gearPrice(id)) break
        this.coins-=gearPrice(id)
        this.wear(id,p)
        this.purchased=true
        accepted=true
        break
      }
      case 'retrain': {
        const p=this.heroes[input[1]],s=input[2],up=input[3]
        if (this.phase!=='blessing' || !p?.known.includes(s) || !p.upgrades[s] || p.upgrades[s]===up ||
            !branches(s).includes(up) || this.coins<retrainPrice) break
        this.coins-=retrainPrice
        this.learn(p,s,up)
        accepted=true
        break
      }
      case 'use': accepted = this.use(input[1]); break
      case 'cast': accepted = this.cast(input[1], input[2]); break
      case 'end': accepted = this.end(); break
      case 'dash': case 'disengage': accepted = this.quick(input[0]); break
    }
    if (accepted) this.history.push(input)
    return accepted
  }
  save() {
    return JSON.stringify({ seed: this.seed, coop: this.coop, blue: this.heroes[0].blue,
      eclipse: this.eclipse, party: this.heroes.map(p=>p.role), commands: this.history })
  }
  static restore(save: string) {
    const { seed, coop, blue, eclipse, party, commands } = JSON.parse(save)
    if (!Number.isInteger(seed) || !Array.isArray(party) || !Array.isArray(commands) || commands.length > 30000) throw Error('Invalid run')
    const d = new Dungeon(coop,seed,blue,eclipse,party)
    for (const input of commands) if (!d.command(input)) throw Error('Incompatible run')
    d.effects = []
    return d
  }
  get hero() { return this.heroes[this.active] }
  hasActed(p: Hero) { return this.acted.has(p) }
  get coop() { return this.heroes.length > 1 }
  get final() { return this.floor === floors.length }
  get boss() { return this.floor%3===0 ? bosses[this.floor/3-1] : undefined }
  get fighting() {
    return this.rifts.size>0 || this.arrows.some(a=>a.route.some(id=>this.visible.has(id))) ||
      this.monsters.some(m=>m.warning.some(id=>this.visible.has(id)) || this.visible.has(m.at) &&
        this.heroes.some(p=>p.hp && (this.engaged || !p.stealth) && this.sees(p.at,m.at)))
  }
  get speed() {
    const p=this.hero
    return 4 + Number(this.blessings.has('quiver')) + Number(p.role==='Trickster') + Math.floor(p.stats[2]/3) +
      Number(p.shoes==='boots') + (p.mutations.includes('tiny') ? 2 : 0) + (p.swift ? 3 : 0)
  }
  get block() { return (this.blessings.has('focus') ? 4 : 2) + (this.hero.path==='Paladin'?2:0) + Number(this.hero.head==='helm') }
  get attack() {
    const p=this.hero
    return 3 + (p.weapon==='rose' ? 2 : 0) + Number(this.blessings.has('hoof')) + Math.floor(p.stats[0]/2) +
      p.courage + Number(p.head==='helm') - Number(p.mutations.includes('tiny')) +
      (p.path==='Berserker' ? p.hp*2<=p.max ? 5 : 2 : 0)
  }
  get magic() { return (this.hero.weapon==='wand'?2:0) + Number(this.blessings.has('spark')) + Math.floor(this.hero.stats[1]/3) + this.resonance }
  get campHeal() { return (this.eclipse ? 2 : 6)*(this.blessings.has('feast') ? 2 : 1) }
  get eclipseDamage() { return 5+Math.floor(this.floor/3) }
  get objective() {
    return this.hasKey ? 'Enter the glowing gate' : this.boss ? `Defeat ${bestiary[this.boss].name}` : 'Find the star key'
  }
  cost(s: Spell,p=this.hero) {
    const upgrade = p.upgrades[s]
    const discount = Number(s==='frost' && p.charm==='gem' || s==='blink' && p.charm==='feather')
    return upgrade==='free' ? 0 : Math.max(1,spells[s].cost-discount-Number(upgrade==='thrift'))
  }
  bloodCost(s: Spell) { return Math.max(0,this.cost(s)-this.hero.mp)*2 }
  affordable(s: Spell) { return !this.bloodCost(s) || this.hero.mutations.includes('blood') && this.hero.hp>this.bloodCost(s) }
  range(s: Spell,p=this.hero) { return spells[s].range + (p.upgrades[s]==='reach' ? 2 : 0) }
  isBonus(s: Spell,p=this.hero) { return spells[s].quick || p.upgrades[s]==='swift' }
  healing(amount: number) { return this.eclipse ? Math.ceil(amount*.6) : amount }
  private random(limit: number) {
    this.state = (Math.imul(1664525, this.state) + 1013904223) >>> 0
    return Math.floor(this.state / 0x100000000 * limit)
  }
  private shuffle<T>(list: T[]) {
    for (let i=list.length-1;i>0;i--) {
      const j = this.random(i+1)
      ;[list[i],list[j]] = [list[j],list[i]]
    }
    return list
  }
  say(text: string) {
    this.log.unshift(text)
    this.log.length = Math.min(this.log.length, 30)
  }
  effect(at: number, text: string, color = gold, from?: number) {
    if (this.visible.has(at) || this.pony(at)) this.effects.push({at,text,color,from: from!==undefined && this.visible.has(from) ? from : undefined})
  }
  private generate() {
    this.state = (this.seed + Math.imul(this.floor, 0x9e3779b9)) >>> 0
    const map = layout(n=>this.random(n),this.floor)
    const {rooms,start,far} = map
    this.tiles = map.tiles
    this.terrain = map.terrain
    this.crack = map.crack
    this.secret = map.secret
    this.loot.clear()
    this.fields.clear()
    this.explored.clear()
    this.fallen.clear()
    this.acted.clear()
    this.active = this.walking = 0
    this.noise = -1
    this.hasKey = false
    this.purchased=false
    this.exit = -1
    this.monsters = []
    this.rooms.clear()
    this.signs.clear()
    this.engaged=this.atGate=this.bonusTime=this.extra=false
    this.battleKills=0
    this.arrows = []
    this.rifts.clear()
    this.clearEclipse()
    this.effects = []
    this.phase = 'play'
    const origin = rooms[start].center
    this.heroes.forEach((p,i)=>{
      p.at = origin+i
      p.guard = p.regen = 0
      p.rescued = p.taunt = p.counter = p.manaShield = false
      p.stealth=p.courage=p.armorStacks=0
      p.watch=p.planted=p.saved=p.vanished=p.prepared=false
      p.element=undefined
      p.swift=this.blessings.has('swift')
    })
    this.resetBudget()
    this.loot.set(origin-2-cols,'chest')
    this.terrain.set(origin+cols*2+1,'grass')
    this.terrain.set(origin+cols*2+2,'grass')
    this.terrain.set(origin+cols*2+3,'grass')
    const others = this.shuffle(map.order)
    for (const room of rooms) this.shuffle(room.cells)
    const take = (i: number) => rooms[i].cells.pop()!
    if (!this.final) {
      this.exit = rooms[far].center
      rooms[far].cells.splice(rooms[far].cells.indexOf(this.exit),1)
    }
    // Four groups leave quiet routes around optional encounters. The key has a guard.
    const keyRoom=others.find(i=>distance(rooms[i].center,origin)>=22)!
    others.splice(others.indexOf(keyRoom),1)
    others.unshift(keyRoom)
    const target=this.boss ? this.spawn(this.boss,take(far),true).at : take(keyRoom)
    if (!this.boss) this.loot.set(target,'key')
    if (this.blessings.has('compass')) {
      this.explored.add(target)
      if (!this.final) this.explored.add(this.exit)
    }
    const rewards: Loot[]=['chest','rescue','vault','bomb','spring','shop','shrine','mana','curse','trial']
    const names=['Treasure nest','Prisoner camp','Champion’s vault','Ambush','Resting pool','Moon market',
      'Star shrine','Briar maze','Cursed shrine','Trial of stars']
    this.rooms.set(origin,'Landing')
    this.rooms.set(rooms[far].center,this.boss ? 'Guardian’s court' : 'Star gate')
    rewards.forEach((loot,i)=>{
      const room=rooms[others[i]]
      this.rooms.set(room.center,names[i])
      if (i===7) {
        // The optional cache is enclosed. Keep the juice on the open perimeter.
        const cache=room.center
        this.loot.set(room.cells.find(id=>Math.abs(xOf(id)-xOf(cache))===room.w)!,loot)
        this.loot.set(cache,'tonic')
        for (const step of steps) this.terrain.set(cache+step,'fence')
      } else this.loot.set(take(others[i]),loot)
    })
    if (this.coop) this.loot.set(take(others[5]),'chest')
    const enemies: Kind[] = ['bat','jelly','cap','archer','spider','archer']
    if (this.floor>=2) enemies.push('ram','beetle')
    if (this.floor>=3) enemies.push('wolf','wolf','wisp')
    if (this.floor>=5) enemies.push('necromancer','golem')
    if (this.floor>=7) enemies.push('mirror','queen')
    const count = 8 + Math.floor(this.floor/4) + (this.coop ? 4 : 0) + (this.eclipse ? 3 : 0)
    this.shuffle(enemies)
    // Put ranged and melee foes together, leaving a few quiet rooms for recovery.
    const nests = others.slice(0,this.boss ? 3 : 4)
    if (this.boss) nests.push(far)
    const threats=nests.map(i=>rooms[i].center)
    for (const {at,destination} of map.doors) {
      const dx=xOf(destination)-xOf(at),dy=yOf(destination)-yOf(at)
      const direction=Math.abs(dx)>Math.abs(dy)?Math.sign(dx):Math.sign(dy)*cols
      this.signs.set(at,{name:this.rooms.get(destination)!,risk:threats.includes(destination),direction})
    }
    const wolf=enemies.indexOf('wolf')
    if (wolf>=0) {
      enemies.splice(enemies.lastIndexOf('wolf'),1)
      enemies.splice(wolf,1)
      enemies.unshift('wolf')
      enemies.splice(nests.length,0,'wolf')
    }
    for (let n=0;n<count;n++) {
      const i = nests[n%nests.length], cells = rooms[i].cells
      const index = cells.findIndex(id=>this.heroes.every(p=>distance(p.at,id)>8) && distance(id,rooms[i].center)<=4)
      const foe=this.spawn(enemies[n] ?? enemies[this.random(enemies.length)],cells.splice(index,1)[0])
      if (n===2 || this.eclipse && (n===1 || this.coop && (n===0 || n===3) && this.floor>=4)) {
        foe.elite=this.shuffle<NonNullable<Monster['elite']>>(['Vampiric','Explosive','Armored','Summoner','Berserk'])[0]
        foe.hp=foe.max+=4+Math.floor(this.floor/3)
      }
    }
    this.look()
    this.say(`Floor ${this.floor} · ${this.objective}.`)
  }
  spawn(kind: Kind, at: number, boss=false) {
    const stats = bestiary[kind]
    const tier=Math.floor((this.floor-1)/3)
    const elite = this.eclipse ? (this.coop ? 6 : 3)+tier*2 : 0
    const max = stats.hp + (boss ? this.floor*(this.coop?7:4)+(this.coop ? 20 : 6) :
      tier*(this.coop ? 4 : 3)+Number(this.coop)) + elite
    const m: Monster = { at, kind, hp:max, max, boss, awake:false, frozen:false, warning:[], face:cols,
      damage:stats.hit + tier + (this.eclipse ? 1+tier : 0) +
        (this.eclipse && this.coop ? tier : 0), home:at }
    this.monsters.push(m)
    return m
  }
  monster(at: number) { return this.monsters.find(m=>m.at===at) }
  pony(at: number) { return this.heroes.find(p=>p.at===at) }
  open(id: number) { return this.tiles.has(id) && this.fields.get(id)?.kind!=='wall' && this.fields.get(id)?.kind!=='smoke' }
  line(a: number,b: number) { return a===b || ray(a,b,id=>this.open(id)).at(-1)===b }
  // Test detection along the same ray used to draw the pony's sight. Rounding
  // diagonal steps in the opposite direction can otherwise hide a visible foe.
  sees(a: number,b: number) {
    return within(a,b,7) && (this.pony(b) ? this.line(b,a) : this.line(a,b))
  }
  look() {
    this.visible.clear()
    for (const p of this.heroes) if (p.hp) for (const id of sight(p.at,id=>this.open(id))) {
      this.visible.add(id)
      this.explored.add(id)
    }
    for (const [at,f] of this.fields) if (f.kind==='bunny') {
      for (const id of sight(at,id=>this.open(id))) {
        this.visible.add(id)
        this.explored.add(id)
      }
    }
    for (const m of this.monsters) if (this.visible.has(m.at)) {
      const target=this.heroes.find(p=>p.hp && !p.stealth && this.sees(m.at,p.at))
      if (!target) continue
      m.awake=true
      m.search=3
      m.last=target.at
    }
    if (!this.engaged && this.fighting) {
      this.engaged=true
      this.effect(this.hero.at,'Battle!',red)
      this.say('Battle! Move and use a bonus before your main action.')
    }
  }
  walkable(id: number) {
    const t = this.terrain.get(id)
    return this.tiles.has(id) && t!=='water' && t!=='barrel' && t!=='fence' && this.fields.get(id)?.kind!=='wall'
  }
  free(id: number) { return this.walkable(id) && id!==this.exit && !this.monster(id) && !this.pony(id) }
  route(to: number) {
    const from = this.hero.at, combat = this.fighting
    if (to===from || !this.explored.has(to)) return []
    if (distance(from,to)===1 && (this.visible.has(to) && this.monster(to) || this.pony(to) || to===this.crack || this.terrain.get(to)==='barrel' || this.terrain.get(to)==='fence')) return [to]
    const parent = new Map([[from,from]])
    for (const id of parent.keys()) {
      if (id===to) break
      if (id===this.exit) continue
      for (const step of steps) {
        const next=id+step
        if (parent.has(next) || !this.explored.has(next) || !this.walkable(next)) continue
        if (this.visible.has(next) && this.monster(next) && next!==to) continue
        if (combat && this.pony(next) && next!==to) continue
        parent.set(next,id)
      }
    }
    if (!parent.has(to)) return []
    const path: number[]=[]
    for (let id=to;id!==from;id=parent.get(id)!) path.unshift(id)
    if (this.visible.has(to) && this.monster(to)) path.pop()
    const route: number[]=[]
    for (const id of path.slice(0,combat ? this.moves : undefined)) {
      route.push(id)
      if (this.loot.has(id) || ['web','trap'].includes(this.terrain.get(id) ?? '')) break
    }
    return route
  }
  targets(s: Spell) {
    const from=this.hero.at, spec=spells[s]
    if (spec.target==='self') return [from]
    const candidates=[...this.visible].filter(id=>{
      if ((!this.tiles.has(id) && !(s==='charge' && id===this.crack)) || distance(from,id)>this.range(s) || !this.line(from,id)) return false
      if (spec.target==='ally') return !!this.pony(id)?.hp
      if (spec.target==='empty') return this.free(id) && (s==='blink' || !this.loot.has(id)) && (s!=='snare' || !this.terrain.has(id))
      if (spec.target==='tile') return true
      if (s==='ambush') {
        const foe=this.monster(id)
        return !!foe && this.free(id-foe.face) && this.visible.has(id-foe.face)
      }
      if (s==='charge') return (!!this.monster(id) || id===this.crack || this.terrain.get(id)==='fence') && (xOf(id)===xOf(from) || yOf(id)===yOf(from)) &&
        ray(from,id,i=>this.open(i)).slice(0,-1).every(i=>this.free(i) && !this.loot.has(i))
      return !!this.monster(id) || s==='bolt' && ['barrel','water'].includes(this.terrain.get(id) ?? '')
    })
    return candidates.sort((a,b)=>Number(!!this.monster(b))-Number(!!this.monster(a)) || distance(a,from)-distance(b,from))
  }
  splash(at: number,r=1) {
    const area: number[]=[]
    for (let y=-r;y<=r;y++) for (let x=-r;x<=r;x++) {
      const id=at+x+y*cols
      if (this.tiles.has(id) && this.line(at,id)) area.push(id)
    }
    return area
  }
  area(s: Spell,at: number) {
    if (s==='wall') {
      const step=Math.abs(xOf(at)-xOf(this.hero.at))>Math.abs(yOf(at)-yOf(this.hero.at)) ? cols : 1
      return [at,at-step,at+step].filter(id=>this.free(id) && !this.loot.has(id) && this.visible.has(id))
    }
    if (['meteor','quake','nova'].includes(s) || s==='fireball' && this.hero.upgrades[s]==='inferno') return this.splash(at,2)
    if (['frost','fireball','roots','poison','smoke','briars','knives','cleave','cometfall','mirage'].includes(s)) return this.splash(at)
    return [at]
  }
  private heal(p: Hero, amount: number) {
    if (!p.hp || p.hp===p.max) return
    const gain=Math.min(this.healing(amount),p.max-p.hp)
    p.hp+=gain
    this.effect(p.at,`+${gain}`,mint)
  }
  restore(p: Hero, amount: number) { p.mp=Math.min(p.capacity,p.mp+amount) }
  private xp(amount: number,at: number) {
    for (const p of this.heroes) p.xp+=amount
    this.effect(at,`+${amount} XP`,mint)
    this.say(`Party gained ${amount} XP.`)
  }
  private bonusTurn(p: Hero) {
    if (p.extraRound===this.round || !this.engaged) return
    this.extra=true
    p.extraRound=this.round
    this.effect(p.at,'Encore!',mint)
  }
  private direct(m: Monster,damage: number,p: Hero,sneak: boolean) {
    if (m.hp*4<m.max && this.blessings.has('finisher')) damage+=4
    if (m.markedBy && m.markedBy!==p) damage+=2
    if (m.marked) damage+=4
    if (p.path==='Druid' && m.root) damage+=3
    if (sneak) damage+=p.path==='Assassin' ? 11 : 6
    else if (p.role==='Trickster' && p.at===m.at-m.face) damage+=3
    if (m.chilled) damage+=this.blessings.has('winter') ? 6 : 3
    if (p.mutations.includes('friends')) damage+=Math.min(6,this.heroes.filter(h=>h!==p && h.hp).length+
      [...this.fields.values()].filter(f=>f.kind==='bunny').length)
    if (p.mutations.includes('glass')) damage=Math.ceil(damage*1.75)
    return Math.max(1,damage-Number(m.elite==='Armored')*2)
  }
  private element(s: Spell) {
    return ['bolt','chain'].includes(s) ? 'storm' : ['frost','nova'].includes(s) ? 'ice' :
      ['fireball','meteor'].includes(s) ? 'fire' : undefined
  }
  private elementalBonus(s: Spell) {
    const p=this.hero, element=this.element(s)
    return p.role==='Arcane' && element && p.element && p.element!==element ? p.path==='Elementalist'?4:2 : 0
  }
  preview(m: Monster,s?: Spell) {
    const p=this.hero, magic=this.magic+(s ? this.elementalBonus(s) : 0)
    if (!s && this.blocked(m)) return 0
    const hits: Partial<Record<Spell,number>>={
      bolt:4+magic, chain:4+magic, frost:2+magic, fireball:(p.upgrades.fireball==='twin'?3:4)+magic,
      meteor:8+magic, thornbolt:(m.root?9:4)+magic, briars:4+magic, nova:3+magic,
      charge:5+Math.floor(p.stats[0]/2), kick:this.attack, cleave:this.attack+3, hammer:this.attack+1,
      quake:this.attack+4, knives:4+Math.floor(p.stats[0]/2), ambush:6+Math.floor(p.stats[0]/2),
      stab:(p.stealth || p.at===m.at-m.face ? 9 : 5)+Math.floor(p.stats[0]/2),
    }
    let hit=s ? hits[s] : this.attack
    if (hit===undefined) return
    if ((s==='bolt' || s==='chain') && steps.some(step=>this.terrain.get(m.at+step)==='water')) hit*=2
    const echo=s && p.mutations.includes('echo') && (p.spellsCast+1)%3===0 ? 2 : 1
    const first=this.direct(m,hit,p,!!p.stealth)
    const second=s==='kick' || s==='fireball' && p.upgrades.fireball==='twin' ?
      this.direct({...m,hp:m.hp-first*echo,marked:false,chilled:false,markedBy:p},hit,p,!!p.stealth) : 0
    return (first+second)*echo
  }
  private blocked(m: Monster) {
    return m.kind==='beetle' && this.hero.at===m.at+m.face && !this.hero.stealth && !m.frozen && !m.chilled
  }
  private burst(at: number,radius: number,damage: number,p: Hero) {
    for (const id of this.splash(at,radius)) {
      const foe=this.monster(id)
      if (foe) this.hit(foe,damage,p,false)
      this.effect(id,'',mint)
    }
  }
  hit(m: Monster, damage: number, source: Hero, combo=true) {
    if (m.hp<=0 || !this.monsters.includes(m) || this.phase==='won') return
    const linked=combo && m.markedBy && m.markedBy!==source
    const sneak=combo && (!!source.stealth || this.sneaking)
    const icy=m.chilled || m.frozen
    let crit=false
    if (combo) {
      this.dealt=true
      damage=this.direct(m,damage,source,sneak)
      if (m.chilled) this.effect(m.at,'Shatter!',blue)
      m.chilled=m.marked=false
      m.markedBy=source
      if (sneak) { source.stealth=0; this.sneaking=true }
      if (source.role==='Nature' && !source.planted) {
        source.planted=true
        if (!this.fields.has(source.at)) this.field(source.at,'flower',3,source)
      }
      if (this.chaos===0) m.frozen=true
      if (this.chaos===1) this.field(m.at,'fire',2,source)
      if (this.chaos===2) damage+=4
      crit=sneak || (source.stats[2]>0 && this.random(100)<source.stats[2]*3)
      if (crit && !sneak) damage=Math.ceil(damage*1.5)
      if (this.echo) damage*=2
    }
    m.awake=true
    m.hp-=damage
    const tag=sneak ? 'Sneak! ' : crit ? 'Crit! ' : linked ? 'Duo! ' : ''
    this.effect(m.at,`${tag}-${damage}`,gold,source.at)
    if (crit && source.mutations.includes('tempest')) {
      const next=this.monsters.find(o=>o!==m && distance(m.at,o.at)<=4 && this.line(m.at,o.at))
      if (next) this.hit(next,5,source,false)
      this.restore(source,1)
    }
    const name=bestiary[m.kind].name
    if (m.hp>0) {
      if (this.visible.has(m.at)) this.say(`${tag}${name} took ${damage} damage.`)
      return
    }
    if (!this.monsters.includes(m)) return
    this.monsters.splice(this.monsters.indexOf(m),1)
    if (this.eclipseSource===m) this.clearEclipse()
    if (m.illusion) return
    if (this.visible.has(m.at)) this.say(`${name} defeated!`)
    this.kills++
    if (!m.raised) {
      this.coins+=this.blessings.has('luck') ? 3 : 1
      this.battleKills++
      this.xp(m.boss ? 12 : m.elite ? 7 : bestiary[m.kind].hp>=8 ? 4 : 3,m.at)
      if (!m.boss) this.fallen.set(m.at,m.kind)
      if (this.blessings.has('harvest')) this.heal(source,1)
    }
    if (combo && sneak && source.path==='Assassin') this.bonusTurn(source)
    if (combo && source.mutations.includes('shadow') && !source.vanished) {
      source.stealth=2
      source.vanished=true
    }
    if (combo && sneak && source.weapon==='eclipse' && this.free(m.at) && !this.loot.has(m.at)) {
      this.teleport(m.at)
      this.trap(m.at)
    }
    if (source.head==='crown' && (icy || m.frozen)) this.burst(m.at,1,6,source)
    if (m.elite==='Explosive') {
      for (const p of this.heroes) if (near(p.at,m.at)) this.hurt(p,4)
      this.burst(m.at,1,5,source)
    }
    if (m.trial && !this.monsters.some(o=>o.trial)) {
      this.loot.set(this.trialAt,'vault')
      this.say('Trial complete! A legendary chest awaits.')
    }
    if (m.kind==='dragon') {
      this.phase=this.heroes.some(h=>h.hp) ? 'won':'lost'
      // Settle the final XP in the results without making the player pick a
      // skill for an adventure that has ended.
      for (const p of this.heroes) while (p.xp>=xpNeeded(p)) {
        p.xp-=xpNeeded(p)
        p.level++
      }
    }
    else if (m.boss) { this.hasKey=true; this.say('Guardian defeated! The gate is open.') }
  }
  hurt(p: Hero, amount: number, m?: Monster) {
    if (!p.hp) return
    if (m?.elite==='Berserk' && m.hp<=m.max/2) amount*=2
    let damage=Math.max(0,amount-p.guard-Number(p.charm==='shell')-Number(p.armor==='mail')-
      (p.armor==='velvet' && p.hp*2<p.max ? 2 : 0)-p.armorStacks)
    if (p.manaShield) {
      const used=Math.min(p.mp,Math.ceil(damage/3))
      p.mp-=used
      damage=Math.max(0,damage-used*3)
    }
    p.hp=Math.max(0,p.hp-damage)
    if (!p.hp && !p.saved && p.mutations.includes('spring')) { p.hp=1; p.saved=true; this.effect(p.at,'Reborn!',mint) }
    if (m?.elite==='Vampiric' && m.hp>0) m.hp=Math.min(m.max,m.hp+damage)
    if (m && p.role==='Guardian') p.courage=Math.min(4,p.courage+1)
    if (m && p.mutations.includes('shellshock') && ++p.armorStacks>=3) {
      p.armorStacks=0
      this.burst(p.at,2,8,p)
    }
    this.effect(p.at,damage ? `-${damage}` : 'Block',red,m?.at)
    this.say(!p.hp ? `${p.name} is down!` : damage ? `${p.name} took ${damage} damage.` : `${p.name} blocked the hit!`)
    const reflect=(p.counter ? 5 : 0)+(p.charm==='thorn' ? 3 : 0)+(p.guard && p.armor==='plate' ? Math.ceil(amount/2) : 0)
    if (m && m.hp>0 && reflect) this.hit(m,reflect,p,false)
  }
  field(id: number,kind: Field,turns: number,owner=this.hero) {
    if (this.tiles.has(id) && this.fields.get(id)?.kind!=='wall') this.fields.set(id,{kind,turns,owner})
  }
  ignite(at: number,owner=this.hero) {
    const tile=this.terrain.get(at)
    if (this.fields.get(at)?.kind==='poison') {
      this.fields.delete(at)
      this.burst(at,1,4,owner)
    }
    if (tile==='barrel') {
      this.terrain.delete(at)
      this.effect(at,'Boom!',red)
      for (const id of this.splash(at)) {
        const m=this.monster(id), p=this.pony(id)
        if (m) this.hit(m,6,owner,false)
        if (p) this.hurt(p,4)
        this.ignite(id,owner)
      }
    } else if (tile==='grass' || tile==='web' || tile==='fence') {
      this.terrain.delete(at)
      this.field(at,'fire',2,owner)
      for (const s of steps) this.ignite(at+s,owner)
    }
  }
  trap(id: number) {
    if (this.terrain.get(id)!=='trap') return
    this.terrain.delete(id)
    const m=this.monster(id), p=this.pony(id)
    if (m) this.hit(m,5,this.hero,false)
    if (p && p.shoes!=='slippers') this.hurt(p,3)
  }
  private push(m: Monster,count: number) {
    const step=(m.at-this.hero.at)/distance(m.at,this.hero.at)
    while (m.hp>0 && count-- && this.free(m.at+step)) {
      m.at+=step
      this.trap(m.at)
    }
    m.warning=[]
  }
  private collect() {
    const p=this.hero, item=this.loot.get(p.at)
    if (!item) return
    this.loot.delete(p.at)
    if (item==='key') {
      this.hasKey=true
      this.xp(5,p.at)
      this.effect(p.at,'Key!')
      this.say('Star key found! The gate is open.')
    } else if (item==='spring') {
      for (const ally of this.heroes) { this.heal(ally,6); this.restore(ally,3) }
      this.say(`Moon spring: +${this.healing(6)} HP and +3 MP for the party.`)
    } else if (item==='shop') this.phase='shop'
    else if (item==='rescue') {
      this.xp(4,p.at)
      this.pack('tonic')
      this.say('You freed a little foal! +4 XP.')
    } else if (item==='curse' || item==='trial') {
      this.event=item
      this.eventAt=p.at
      this.phase='event'
    }
    else if (item==='shrine') {
      this.xp(4,p.at)
    } else if (item==='chest' || item==='vault') this.chest(item==='vault')
    else this.pack(item)
  }
  private pack(item: Item) {
    if (this.bag[item]>=supplyLimit) {
      this.coins+=2
      this.say(`Full stack of ${items[item].name}. Received 2 coins.`)
    } else {
      this.bag[item]++
      this.say(`Packed ${items[item].name}.`)
    }
  }
  private suitable(p: Hero) {
    return (id: Gear)=>{
      if (id==='chime') return p.role==='Nature'
      if (id==='feather' || id==='moon') return p.role==='Trickster'
      if (['bell','gem','thunder'].includes(id)) return p.role==='Arcane'
      if (id==='wand') return p.role==='Arcane' || p.role==='Nature'
      if (id==='crown') return this.heroes.some(h=>h.role==='Arcane') || p.mutations.includes('unstable')
      if (id==='eclipse') return p.role==='Trickster' || p.mutations.includes('shadow')
      return true
    }
  }
  stock(p: Hero) {
    // Browsing the forge must never advance the run's random sequence.
    const pool=(Object.keys(gear) as Gear[]).filter(this.suitable(p)).filter(id=>p[gear[id].slot]!==id)
    const result: Gear[]=[]
    for (const tier of ['Common','Rare','Legendary']) {
      const options=pool.filter(id=>rarity(id)===tier)
      if (options.length) result.push(options[(this.seed+this.floor)%options.length])
    }
    return result
  }
  private chest(vault=false) {
    const owned=[...this.spare,...this.heroes.flatMap(h=>slots.map(slot=>h[slot]))]
    const draw=(pool: Gear[])=>this.shuffle(pool.filter(this.suitable(this.hero))).sort((a,b)=>Number(owned.includes(a))-Number(owned.includes(b)))
    const all=Object.keys(gear) as Gear[]
    this.offers=draw(all.filter(id=>!legendary.includes(id))).slice(0,2)
    if (vault || this.blessings.has('treasure') || this.random(100)<12) {
      const signature={Guardian:'plate',Arcane:'thunder',Nature:'chime',Trickster:'eclipse'} as const
      const preferred=signature[this.hero.role]
      this.offers[0]=!owned.includes(preferred) && this.random(2) ? preferred : draw([...legendary])[0]
      this.effect(this.hero.at,'Legendary!')
    }
    this.phase='chest'
  }
  private wear(id: Gear,p=this.hero) {
    const slot=gear[id].slot, old=p[slot]
    if (old) this.spare.push(old)
    p[slot]=id
    this.say(`${p.name} equipped ${gear[id].name}.`)
  }
  private levelUp() {
    if (this.pendingLevel) {
      const p=this.heroes[this.pupil]
      if (p.level===5 && !p.path) { this.phase='path'; return }
      if (p.level%3===0 && p.mutations.length<Math.floor(p.level/3)) {
        const options=(Object.keys(mutations) as Mutation[]).filter(id=>{
          if (id==='petals' && p.role!=='Nature') return false
          if (id==='friends' && !this.coop && p.role!=='Nature') return false
          return !p.mutations.includes(id)
        })
        this.mutationChoices=this.shuffle(options).slice(0,3)
        if (this.mutationChoices.length) { this.phase='mutation'; return }
      }
      this.pendingLevel=false
    }
    const index=this.heroes.findIndex(p=>p.xp>=xpNeeded(p))
    if (index<0) return
    this.pupil=index
    const p=this.heroes[index]
    p.xp-=xpNeeded(p)
    p.level++
    p.points++
    this.pendingLevel=true
    this.restore(p,2)
    this.effect(p.at,`Level ${p.level}!`)
    this.say(`${p.name} reached level ${p.level}! +1 attribute point, +2 MP.`)
    this.offerSkills(p)
  }
  private offerSkills(p: Hero) {
    this.lessons=tree(p.role).filter(n=>n.level<=p.level && p.known.includes(n.parent) &&
      !p.known.includes(n.spell)).map(({spell})=>({spell}))
    this.lessons.push(...p.known.filter(s=>!p.upgrades[s]).map(spell=>({spell})))
    this.phase='learn'
  }
  private slot(hero: number,index: number,s: Spell) {
    const p=this.heroes[hero]
    if (this.phase!=='blessing' || !p || !p.skills[index] || !p.known.includes(s) || p.skills.includes(s)) return false
    p.skills[index]=s
    return true
  }
  private train(hero: number,index: number) {
    const p=this.heroes[hero]
    if (!['learn','blessing','play'].includes(this.phase) || this.phase==='play' && this.fighting ||
      !p?.points || !Number.isInteger(index) || index<0 || index>3) return false
    p.points--
    p.stats[index]++
    if (index===3) { p.max+=3; if (p.hp) p.hp+=3 }
    if (index===1 && p.stats[1]%2===0) { p.capacity++; this.restore(p,1) }
    if (this.phase==='play') this.resetBudget()
    return true
  }
  choose(index: number) {
    if (this.phase==='event' && (index===0 || index===1)) {
      if (index===0 && this.event==='curse') {
        if (this.hero.hp<=5) return false
        this.hero.hp-=5
        this.event=undefined
        this.chest(true)
        return true
      }
      if (index===0 && this.event==='trial') {
        const spots=this.shuffle(this.splash(this.eventAt,3).filter(id=>this.free(id) && !this.loot.has(id) && !this.terrain.has(id)))
        if (!spots.length) return false
        this.trialAt=this.eventAt
        for (const [i,at] of spots.slice(0,this.coop ? 4 : 3).entries()) this.spawn(i ? 'wolf':'archer',at).trial=true
        this.say('Defeat the challengers to reveal the vault!')
      }
      this.event=undefined
      this.phase='play'
      this.finish()
      return true
    }
    const student=this.heroes[this.pupil]
    if (this.phase==='chest' && (this.offers[index] || index===2)) {
      if (index===2) this.pack('mana')
      else this.wear(this.offers[index])
      this.offers=[]
    } else if (this.phase==='learn' && this.lessons[index]) {
      const p=this.heroes[this.pupil], {spell}=this.lessons[index]
      if (p.known.includes(spell)) {
        this.lessons=branches(spell).map(upgrade=>({spell,upgrade}))
        this.phase='upgrade'
        return true
      }
      if (p.skills.length===4) {
        this.lessons=[{spell}]
        this.phase='replace'
        return true
      }
      this.learn(p,spell)
    } else if (this.phase==='learn' && index===this.lessons.length) {
      student.points++
      this.lessons=[]
    } else if (this.phase==='replace' && index>=0 && index<=4 && Number.isInteger(index)) {
      this.learn(student,this.lessons[0].spell,undefined,index)
    } else if (this.phase==='path' && classes[student.role].paths[index]) {
      student.path=classes[student.role].paths[index]
    } else if (this.phase==='mutation' && this.mutationChoices[index]) {
      const id=this.mutationChoices[index]
      student.mutations.push(id)
      if (id==='glass') {
        student.max=Math.ceil(student.max*.6)
        student.hp=Math.min(student.hp,student.max)
      }
      this.mutationChoices=[]
    } else if (this.phase==='upgrade' && this.lessons[index]) {
      const {spell,upgrade}=this.lessons[index]
      this.learn(this.heroes[this.pupil],spell,upgrade)
    } else if (this.phase==='shop') {
      if (index!==3) {
        const item=(Object.keys(prices) as Item[])[index]
        if (!item || this.coins<prices[item] || this.bag[item]>=supplyLimit) return false
        this.coins-=prices[item]
        this.bag[item]++
        return true
      }
    } else if (this.phase==='blessing' && this.choices[index]) {
      const gift=this.choices[index]
      this.blessings.add(gift)
      if (this.blessings.has('flask')) this.pack('tonic')
      this.choices=[]
      for (const p of this.heroes) {
        if (gift==='heart') p.max+=4
        if (gift==='spark') p.capacity+=2
        if (gift==='study') p.points+=3
        p.hp=Math.min(p.max,p.hp+this.campHeal+(gift==='heart' ? 4 : 0))
        p.mp=p.capacity
      }
      this.floor++
      this.round++
      this.generate()
      return true
    } else return false
    this.phase='play'
    this.finish()
    return true
  }
  private learn(p: Hero,spell: Spell,upgrade?: Upgrade,index=p.skills.length) {
    if (upgrade) p.upgrades[spell]=upgrade
    else {
      p.known.push(spell)
      if (index<4) p.skills[index]=spell
    }
    this.say(`${p.name} ${upgrade ? 'upgraded' : 'learned'} ${spells[spell].name}!`)
    this.lessons=[]
  }
  equip(index: number) {
    if (this.phase!=='play' || !this.bonus || !this.spare[index]) return false
    this.effects=[]
    this.bonus=false
    this.wear(this.spare.splice(index,1)[0])
    this.finish()
    return true
  }
  bombTargets() {
    return this.targets('bolt').filter(id=>distance(id,this.hero.at)<=5 && (this.monster(id) || this.terrain.get(id)==='barrel'))
  }
  use(item: Item) {
    const p=this.hero
    if (this.phase!=='play' || !this.bag[item] || (item==='bomb' ? !this.main : !this.bonus) ||
      item==='tonic' && p.hp===p.max || item==='mana' && p.mp===p.capacity) return false
    const victims=item==='bomb' ? this.bombTargets() : []
    if (item==='bomb' && !victims.length) return false
    this.effects=[]
    this.bag[item]--
    this.say(`${p.name} used ${items[item].name}.`)
    if (item==='bomb') {
      this.main=false
      p.stealth=0
      this.noise=p.at
      for (const id of victims) {
        const m=this.monster(id)
        if (m) {
          const powder=this.blessings.has('powder')
          if (powder) m.warning=[]
          this.hit(m,powder?10:6,p,false)
        }
        else this.ignite(id)
      }
    } else {
      this.bonus=false
      if (item==='tonic') this.heal(p,9)
      else { this.restore(p,p.capacity); this.effect(p.at,'MP!',blue) }
    }
    this.finish()
    return true
  }
  quick(action: 'dash' | 'disengage') {
    if (this.phase!=='play' || !this.bonus || !this.fighting) return false
    this.effects=[]
    this.bonus=false
    this.say(action==='dash' ? 'Dash! +3 movement.' : 'Disengaged. Move away safely.')
    if (action==='dash') {
      this.moves+=3
      if (this.blessings.has('cometBoots')) {
        this.burst(this.hero.at,1,5,this.hero)
        this.finish()
      }
    } else {
      this.safe=true
      if (this.blessings.has('veil') && !this.fields.has(this.hero.at)) this.field(this.hero.at,'decoy',2)
    }
    return true
  }
  guard() {
    if (this.phase!=='play' || !this.main) return false
    this.effects=[]
    this.main=false
    for (const ally of this.heroes) if (ally.hp && distance(ally.at,this.hero.at)<=1) {
      ally.guard=Math.max(ally.guard,this.block)
      this.effect(ally.at,ally===this.hero ? 'Guard' : 'Cover',blue)
    }
    if (this.fighting) this.restore(this.hero,1+Number(this.blessings.has('focus')))
    if (this.fighting && this.hero.path==='Paladin') for (const h of this.heroes) this.heal(h,2)
    this.say(`${this.hero.name} guards.`)
    this.finish()
    return true
  }
  private watch() {
    if (this.phase!=='play' || !this.main || !this.fighting) return false
    this.effects=[]
    this.main=false
    this.hero.watch=true
    this.say(`${this.hero.name} watches for movement.`)
    this.finish()
    return true
  }
  private lightning(at: number,chain: boolean) {
    const wet=new Set<number>()
    for (const id of [at,...steps.map(s=>at+s)]) if (this.terrain.get(id)==='water') wet.add(id)
    for (const id of wet) for (const s of steps) if (this.terrain.get(id+s)==='water') wet.add(id+s)
    const victims=new Set(this.monsters.filter(m=>m.at===at || steps.some(s=>wet.has(m.at+s)) ||
      !chain && this.hero.weapon==='bell' && near(at,m.at) && this.line(at,m.at)))
    const jumps=(chain ? 2 : 0)+Number(this.hero.weapon==='thunder')+Number(this.hero.path==='Elementalist')
    const origin=at
    for (let i=0;i<jumps;i++) {
      const next=this.monsters.find(m=>!victims.has(m) && distance(m.at,at)<=3 && this.line(at,m.at))
      if (!next) break
      victims.add(next)
      at=next.at
    }
    for (const id of wet) this.effect(id,'',blue)
    for (const m of victims) {
      const damage=chain || origin===m.at ? 4+this.magic : 3+this.magic
      this.hit(m,steps.some(s=>wet.has(m.at+s)) ? damage*2 : damage,this.hero)
    }
    if (victims.size && this.hero.weapon==='thunder') this.restore(this.hero,1)
  }
  private teleport(at: number) {
    const p=this.hero
    if (p.shoes==='moon' || p.path==='Illusionist') this.field(p.at,'decoy',3)
    p.at=at
  }
  private summon(at: number,count: number,p: Hero) {
    const places=[at,...this.splash(at,2).filter(id=>id!==at)]
    let left=8-[...this.fields.values()].filter(f=>f.kind==='bunny' && f.owner===p).length
    for (const id of places) {
      if (left<=0 || count<=0) break
      if (!this.free(id) || this.fields.has(id) || this.loot.has(id)) continue
      this.field(id,'bunny',p.charm==='chime' ? 5 : 3,p)
      count--; left--
    }
  }
  expire(id: number) {
    const f=this.fields.get(id)
    if (!f) return
    this.fields.delete(id)
    if (f.kind==='decoy' && f.owner.path==='Illusionist') this.burst(id,1,6,f.owner)
    if (f.kind==='bunny' && f.owner.mutations.includes('petals')) {
      this.burst(id,1,5,f.owner)
      this.field(id,'flower',3,f.owner)
    }
    if (f.kind==='starfall') this.burst(id,1,8+Math.floor(f.owner.stats[1]/3),f.owner)
  }
  cast(s: Spell,at: number) {
    const p=this.hero
    if (this.phase!=='play' || !p.skills.includes(s) || (this.isBonus(s) ? !this.bonus : !this.main) ||
      !this.affordable(s) || !this.targets(s).includes(at)) return false
    const m=this.monster(at)!, area=this.area(s,at), ally=this.pony(at)!
    const combat=this.fighting
    this.effects=[]
    if (this.isBonus(s)) { this.bonus=false; this.bonusTime=!combat }
    else this.main=false
    if (s!=='stealth' && s!=='mirage') this.noise=p.at
    // Defensive magic cast in exploration survives its own world tick.
    if (!combat) {
      if (['taunt','counter','fortify','manaShield'].includes(s)) p.prepared=true
      if (s==='shield') for (const h of this.heroes) h.prepared=true
    }
    p.hp-=this.bloodCost(s)
    p.mp=Math.max(0,p.mp-this.cost(s))
    this.resonance=this.elementalBonus(s)
    if (this.element(s)) p.element=this.element(s)
    this.echo=(p.spellsCast+1)%3===0 && p.mutations.includes('echo')
    if (p.mutations.includes('unstable')) this.chaos=this.random(3)
    if (!this.isBonus(s) && ++p.mainSpells%3===0 && p.path==='Chronomancer') this.bonusTurn(p)
    this.effect(at,spells[s].name,blue,p.at)
    switch (s) {
      case 'blink':
        if (p.charm==='feather' && combat) this.heal(p,1)
        this.teleport(at)
        if (this.blessings.has('comet')) for (const foe of [...this.monsters]) {
          if (near(foe.at,at) && this.line(at,foe.at)) this.hit(foe,3,p)
        }
        this.land()
        break
      case 'bolt': case 'chain':
        if (this.terrain.get(at)==='barrel') this.ignite(at)
        this.lightning(at,s==='chain')
        break
      case 'kick':
        this.hit(m,this.attack,p)
        this.hit(m,this.attack,p)
        this.push(m,2)
        break
      case 'charge':
        p.at=at-(at-p.at)/distance(at,p.at)
        if (at===this.crack) this.secretRoom()
        else if (m) { this.hit(m,5+Math.floor(p.stats[0]/2),p); this.push(m,1) }
        else this.terrain.delete(at)
        this.land()
        break
      case 'stab': this.hit(m,(p.stealth || p.at===m.at-m.face ? 9 : 5)+Math.floor(p.stats[0]/2),p); break
      case 'stealth': p.stealth=4; break
      case 'snare': this.terrain.set(at,'trap'); break
      case 'ambush':
        this.teleport(at-m.face)
        this.hit(m,6+Math.floor(p.stats[0]/2),p)
        this.land()
        break
      case 'mirage':
        p.stealth=3
        for (const id of area) if (this.free(id) && !this.loot.has(id)) this.field(id,'decoy',3)
        break
      case 'prism': m.marked=true; break
      case 'cometfall': this.field(at,'starfall',1); break
      case 'fortify': p.guard+=3; p.courage=Math.min(4,p.courage+2); break
      case 'rally':
        for (const h of this.heroes) this.heal(h,5)
        for (const id of this.splash(at)) if (this.terrain.get(id)==='web') this.terrain.delete(id)
        break
      case 'hammer': m.warning=[]; this.hit(m,this.attack+1,p); break
      case 'thornbolt': this.hit(m,(m.root ? 9 : 4)+this.magic,p); break
      case 'seedling': this.field(at,'flower',4); break
      case 'wild':
        for (const f of this.fields.values()) if (f.owner===p && ['flower','bunny'].includes(f.kind)) f.turns+=2
        this.heal(p,3)
        break
      case 'briars': case 'cleave': case 'knives': case 'quake':
        for (const id of area) {
          const foe=this.monster(id)
          if (foe) {
            if (s==='quake') { foe.frozen=true; foe.warning=[] }
            this.hit(foe,s==='briars' ? 4+this.magic : s==='knives' ? 4+Math.floor(p.stats[0]/2) :
              this.attack+(s==='quake'?4:3),p)
          }
          if (s==='briars' && this.fields.get(id)?.kind==='flower') {
            this.fields.delete(id)
            this.burst(id,1,4,p)
          }
        }
        break
      case 'taunt': p.taunt=true; p.guard=Math.max(p.guard,2); break
      case 'shield': for (const h of this.heroes) h.guard=5; break
      case 'counter': p.counter=true; break
      case 'manaShield': p.manaShield=true; break
      case 'bloom': this.heal(ally,7); break
      case 'regrow': ally.regen=3; break
      case 'swap':
        m.at=p.at
        this.teleport(at)
        m.warning=[]
        this.land()
        break
      case 'decoy': this.field(at,s,2); break
      case 'bunny': case 'swarm': this.summon(at,(s==='swarm'?3:1)+(p.path==='Beastmaster'?2:0),p); break
      case 'wall': case 'smoke': case 'poison':
        for (const id of area) this.field(id,s,s==='poison' ? 3 : 2)
        break
      case 'fireball': case 'meteor': case 'roots': case 'frost': case 'nova':
        for (const id of area) {
          const foe=this.monster(id)
          if (s==='roots') { if (foe) foe.root=2; continue }
          if (s==='frost' || s==='nova') {
            if (this.terrain.get(id)==='water') this.terrain.set(id,'ice')
            if (this.fields.get(id)?.kind==='fire') this.fields.delete(id)
            if (foe) {
              foe.frozen=true; foe.warning=[]
              this.hit(foe,(s==='nova'?3:2)+this.magic,p)
              foe.chilled=true
            }
          } else {
            this.ignite(id)
            if (s==='fireball' && p.upgrades[s]==='scorch') this.field(id,'fire',2)
            if (foe) {
              const twin=s==='fireball' && p.upgrades[s]==='twin'
              this.hit(foe,(s==='meteor' ? 8 : twin ? 3 : 4)+this.magic,p)
              if (twin && at===id) this.hit(foe,3+this.magic,p)
            }
          }
        }
        break
    }
    if (this.dealt) {
      p.spellsCast++
      if (this.echo) this.effect(p.at,'Echo!',blue)
    }
    if (['kick','cleave','quake','hammer','charge'].includes(s)) p.courage=0
    this.resonance=0
    this.chaos=-1
    this.echo=false
    this.finish()
    return true
  }
  private land() {
    const id=this.hero.at
    if (this.rifts.delete(id)) {
      for (const p of this.heroes) this.restore(p,2)
      this.effect(id,'Sealed!',mint)
      this.say('Rift sealed! Both ponies regain up to 2 MP.')
    }
    this.trap(id)
    if (this.terrain.get(id)==='web' && this.hero.shoes!=='slippers') {
      this.moves=0
      this.terrain.delete(id)
      this.say('Sticky web! Movement spent.')
    }
    if (this.hero.hp && this.phase==='play') this.collect()
    this.look()
  }
  threatens(m: Monster) {
    return !this.safe && !this.hero.stealth && !this.blessings.has('grace') && !m.frozen && !m.chilled && !m.reacted && !m.warning.length &&
      !['archer','wisp','necromancer','mirror'].includes(m.kind) && distance(m.at,this.hero.at)===1
  }
  private secretRoom() {
    for (const id of [this.crack,...this.secret]) this.tiles.add(id)
    this.loot.set(this.secret[0],'chest')
    if (this.floor%3===2) this.loot.set(this.secret[1],'shop')
    this.crack=-1
    this.coins+=5
    this.xp(4,this.hero.at)
    this.say('Secret vault! +5 coins and +4 XP.')
  }
  private follow(friend: Hero,next: number) {
    if (distance(friend.at,next)<=2 && this.line(friend.at,next)) return
    // Trace back from the leader. Grass and unopened loot must not strand
    // the follower, but never drag them through a trap or a burning tile.
    const leader=this.hero.at
    const trail=new Map([[leader,leader]])
    for (const id of trail.keys()) {
      if (trail.has(friend.at)) break
      for (const step of steps) {
        const at=id+step
        if (trail.has(at) || !this.explored.has(at)) continue
        if (at!==friend.at && (!this.free(at) || this.terrain.get(at)==='trap' ||
            ['fire','poison'].includes(this.fields.get(at)?.kind ?? ''))) continue
        trail.set(at,id)
      }
    }
    for (let i=0;i<2;i++) {
      const at=trail.get(friend.at)
      if (at===undefined || at===next) break
      friend.at=at
      if (at===leader || distance(at,next)<=1 || this.terrain.get(at)==='web') break
    }
  }
  move(to: number) {
    if (this.phase!=='play') return false
    const path=this.route(to)
    if (!path.length) return false
    const first=path[0], p=this.hero, ally=this.pony(first), m=this.monster(first)
    const combat=this.fighting
    if (first===this.exit && !this.hasKey) return false
    this.effects=[]
    if (m || ally && !ally.hp && !ally.rescued || this.terrain.get(first)==='barrel' || this.terrain.get(first)==='fence') {
      if (!this.main) return false
      this.main=false
      this.noise=p.at
      if (m) {
        if (this.blocked(m)) this.effect(m.at,'Block',blue)
        else {
          this.hit(m,this.attack,p)
          p.courage=0
          if (p.weapon==='fang') this.heal(p,1)
        }
        this.restore(p,1+Number(this.blessings.has('well')))
      } else if (ally) {
        ally.rescued=true
        ally.hp=7
        this.effect(ally.at,'Rescued!',mint)
      } else if (this.terrain.get(first)==='fence') this.terrain.delete(first)
      else this.ignite(first)
    } else if (first===this.crack) {
      if (combat && !this.moves) return false
      this.secretRoom()
      this.moves--
    } else {
      if (combat && !this.moves) return false
      const friend=this.heroes.find(h=>h!==p && h.hp)
      for (const id of path) {
        if (id===this.exit) {
          if (!this.hasKey) break
          this.atGate=true
          break
        }
        if (this.monster(id) || !this.walkable(id)) break
        if (combat) {
          for (const foe of [...this.monsters]) if (this.threatens(foe) && distance(foe.at,id)>1) {
            foe.reacted=true
            this.hurt(p,Math.ceil(foe.damage/2),foe)
          }
          if (!p.hp || this.phase!=='play') break
          this.moves--
        }
        const other=this.pony(id)
        if (other) other.at=p.at
        else if (!combat && friend) this.follow(friend,id)
        p.at=id
        this.land()
        if (!combat && ++this.walking>=4 && !this.fighting && this.phase==='play') {
          this.walking=0
          this.advance()
          this.look()
        }
        if (this.phase!=='play' || !p.hp || !combat && this.fighting || combat && !this.moves) break
      }
      // Resolve a retreat once at the end of the path. A pillar can
      // temporarily break sight during a single move toward an enemy.
      if (combat && !this.fighting && !this.atGate && this.phase==='play' && p.hp) {
        this.advance()
        this.look()
        this.resetBudget()
        this.acted.clear()
      }
    }
    this.finish()
    return true
  }
  private resetBudget() {
    this.moves=this.speed
    this.main=this.bonus=true
    this.safe=false
  }
  private finish() {
    if (this.dealt && !this.main && this.hero.mutations.includes('lucky') && this.random(100)<15) this.bonusTurn(this.hero)
    this.dealt=this.sneaking=false
    this.look()
    if (this.phase!=='play') return
    if (!this.heroes.some(p=>p.hp)) { this.phase='lost'; return }
    // Only commit the turn after pending chest or shop decisions. A bonus cast
    // outside battle still ticks the world once, without changing the leader.
    if (this.extra && !this.main && this.hero.hp && this.fighting) {
      this.extra=false
      this.resetBudget()
      this.say(`${this.hero.name} earned an extra turn!`)
      return
    }
    if (!this.main || !this.hero.hp || !this.fighting) this.extra=false
    if (!this.main || this.bonusTime || !this.hero.hp) {
      const battle=this.engaged || this.fighting
      const outsideCast=this.bonusTime
      this.bonusTime=false
      if (battle && !outsideCast) this.hero.swift=false
      if (battle && this.fighting && !outsideCast) this.pass()
      else {
        this.advance()
        if (!this.hero.hp) this.active=Math.max(0,this.heroes.findIndex(p=>p.hp))
        this.resetBudget()
      }
      this.look()
      if (!this.heroes.some(p=>p.hp)) { this.phase='lost'; return }
      if (this.phase!=='play') return
    }
    if (!this.fighting || this.atGate) {
      if (this.engaged && !this.atGate) {
        this.walking=0
        this.say(this.battleKills ? 'Battle cleared! Party recovers MP.' : 'Out of sight. Free travel resumed.')
      }
      if (this.battleKills) {
        for (const p of this.heroes) {
          this.restore(p,p.head==='laurel' ? 4 : 2)
          if (this.blessings.has('picnic')) this.heal(p,2)
        }
        this.effect(this.hero.at,'Clear! +2 MP',blue)
        this.battleKills=0
      }
      this.engaged=false
      this.clearEclipse()
      for (const p of this.heroes) p.planted=p.vanished=false
      this.resetBudget()
      this.acted.clear()
      this.levelUp()
      if (this.atGate && this.phase==='play') {
        this.phase='blessing'
        const pool=(Object.keys(gifts) as Gift[]).filter(g=>!this.blessings.has(g))
        const useful=(g: Gift)=>g==='comet' ? this.heroes.some(p=>p.role==='Trickster') :
          g==='winter' ? this.heroes.some(p=>p.role==='Arcane') : g!=='veil' || !this.blessings.has('grace')
        this.choices=this.shuffle(pool.filter(useful)).slice(0,3)
      }
    }
  }
  end() {
    if (this.phase!=='play') return false
    this.effects=[]
    if (!this.fighting && this.heroes.filter(p=>p.hp).length>1) {
      this.active=1-this.active
      this.resetBudget()
    } else this.pass()
    this.finish()
    return true
  }
  private pass(observe?: ObserveAction) {
    this.extra=false
    this.hero.swift=false
    this.acted.add(this.hero)
    const next=this.heroes.findIndex(p=>p.hp && !this.acted.has(p))
    if (next>=0) this.active=next
    else {
      this.advance(observe)
      this.acted.clear()
      const first=this.heroes.findIndex(p=>p.hp)
      if (first>=0) this.active=first
    }
    this.resetBudget()
  }
  private shoot() {
    this.arrows=this.arrows.filter(a=>{
      for (let i=0;i<3 && a.route.length;i++) {
        const id=a.route.shift()!
        if (!this.open(id)) return false
        this.effect(id,'',red,a.at)
        a.at=id
        const p=this.pony(id), m=this.monster(id)
        if (p) this.hurt(p,a.source.damage,a.source)
        else if (m) this.hit(m,a.source.damage,this.hero,false)
        else if (this.terrain.get(id)==='barrel') this.ignite(id)
        else continue
        return false
      }
      return !!a.route.length
    })
  }
  private clearEclipse() {
    this.eclipseSource=undefined
    this.eclipseTiles.clear()
    this.eclipseClock=0
  }
  private resolveRifts() {
    if (!this.eclipse || !this.coop || this.floor<4 || !this.engaged) return
    for (const at of this.rifts) {
      if (!this.free(at)) continue
      const wolf=this.spawn('wolf',at)
      wolf.raised=true
      this.effect(at,'Ambush!',red)
    }
    this.rifts.clear()
    const caster=this.monsters.find(m=>(m.elite || m.boss) && !m.openedRift && this.visible.has(m.at) &&
      this.heroes.some(p=>p.hp && !p.stealth && this.sees(p.at,m.at)))
    if (!caster) return
    // Give each pony a chance to seal a flanking route before the next
    // enemy phase. A caster can only open rifts once, even after retreat.
    caster.openedRift=true
    for (const p of this.heroes) {
      if (!p.hp || p.stealth || !this.sees(p.at,caster.at)) continue
      const at=this.splash(p.at,3).filter(id=>distance(id,p.at)===3 && this.free(id) &&
        !this.loot.has(id) && !this.terrain.has(id) && !this.fields.has(id) && !this.eclipseTiles.has(id) &&
        [...this.rifts].every(other=>distance(other,id)>=3))
        .sort((a,b)=>distance(b,caster.at)-distance(a,caster.at))[0]
      if (at!==undefined) this.rifts.add(at)
      if (this.rifts.size && this.floor<7 && !caster.boss) break
    }
    if (this.rifts.size) this.say('Step on orange rifts before wolves emerge!')
  }
  // A visible elite or guardian anchors the curse. The party has a full
  // round to escape, lure foes into it, or defeat its caster.
  private eclipsePulse() {
    if (!this.eclipse || this.floor<4 || !this.engaged) return
    if (this.eclipseSource) {
      const source=this.eclipseSource
      for (const at of this.eclipseTiles) {
        this.effect(at,'','#de79fc')
        const p=this.pony(at), m=this.monster(at)
        if (p) this.hurt(p,this.eclipseDamage)
        if (m && m!==source) this.hit(m,this.eclipseDamage,this.hero,false)
      }
      this.clearEclipse()
      return
    }
    const caster=this.monsters.find(m=>(m.elite || m.boss) && this.heroes.some(p=>p.hp && !p.stealth && this.sees(p.at,m.at)))
    if (!caster) { this.eclipseClock=0; return }
    if (++this.eclipseClock<2) return
    this.eclipseSource=caster
    for (const p of this.heroes) if (p.hp && !p.stealth && this.sees(p.at,caster.at)) {
      for (const id of this.splash(p.at,2)) {
        if (xOf(id)===xOf(p.at) || yOf(id)===yOf(p.at)) this.eclipseTiles.add(id)
      }
    }
    this.say(`${bestiary[caster.kind].name} casts Eclipse! Leave the violet cross or defeat the caster.`)
  }
  // Forecast on demand. The copy preserves references between monsters, their
  // marked heroes and field owners without advancing the live RNG or turn.
  forecast() {
    const copy: Dungeon=Object.setPrototypeOf(structuredClone({...this,history:[],effects:[],log:[]}),Dungeon.prototype)
    const predictions=new Map<Monster,string>()
    const original=new Map(copy.monsters.map((m,i)=>[m,this.monsters[i]]))
    // Use the same active pony for traps and reactions as an actual pass.
    if (copy.heroes.some(p=>p!==copy.hero && p.hp && !copy.hasActed(p))) copy.end()
    copy.pass((m,from,hp)=>{
      const current=original.get(m)
      if (!current || !this.visible.has(from)) return
      const hits=copy.heroes.flatMap((h,i)=>h.hp<hp[i] ? [`${h.name} −${hp[i]-h.hp} HP`] : [])
      let intent='Holds position.'
      if (current.frozen) intent='Frozen. Skips this action.'
      else if (current.warning.length) {
        intent=current.charge ? 'Winds up for one more round.' : current.kind==='archer' && !current.blast ?
          'Fires down the marked line.' : current.kind==='necromancer' && !current.blast ? 'Attempts to raise a fallen foe.' : 'Strikes the red tiles.'
      } else if (m.warning.length) intent=`Aims at ${m.warning.length} tile${m.warning.length===1?'':'s'}.`
      else if (m.at!==from) intent=`Moves ${distance(from,m.at)} tile${distance(from,m.at)===1?'':'s'}.`
      else if (current.kind==='archer' && current.recovering) intent='Reloads.'
      else if (m.summoned && !current.summoned) intent='Calls for bats.'
      else if (m.kind==='spider' && m.recovering) intent='Spins a web.'
      else if (m.kind==='wisp' && m.recovering) intent='Heals a nearby foe.'
      else if (m.kind==='queen' && m.poison!==current.poison) intent='Spreads poison.'
      else if (m.root) intent='Pinned in place.'
      if (hits.length) intent=`Hits ${hits.join(', ')}.`
      predictions.set(current,intent)
    })
    copy.finish() // Include any recovery earned for clearing the battle.
    return {predictions,health:copy.heroes.map(p=>p.hp)}
  }
  overwatch(m: Monster) {
    for (const p of this.heroes) {
      if (!p.watch || !p.hp || m.hp<=0 || distance(p.at,m.at)>5 || !this.sees(p.at,m.at)) continue
      p.watch=false
      this.effect(m.at,'Overwatch!',blue,p.at)
      const sentry=this.blessings.has('sentry')
      if (sentry) m.root=Math.max(m.root ?? 0,2)
      this.hit(m,(sentry?10:5)+Math.floor(p.stats[2]/2),p,false)
    }
  }
  private advance(observe?: ObserveAction) {
    this.walking=0
    for (const m of [...this.monsters]) {
      if (this.phase!=='play' || !this.heroes.some(p=>p.hp)) break
      if (this.noise>=0 && !m.awake && distance(m.at,this.noise)<=6) {
        m.awake=true; m.last=this.noise; m.search=3
      }
      const from=m.at
      const hp=observe ? this.heroes.map(p=>p.hp) : []
      if (!m.frozen) m.chilled=false
      act(this,m)
      observe?.(m,from,hp)
      if (m.hp>0 && from!==m.at) this.overwatch(m)
      if (m.root) m.root--
      m.reacted=false
    }
    this.noise=-1
    if (this.phase!=='play') return
    this.shoot()
    this.eclipsePulse()
    this.resolveRifts()
    for (const [id,f] of [...this.fields]) {
      if (this.fields.get(id)!==f) continue
      const p=this.pony(id), m=this.monster(id)
      if (f.kind==='fire' || f.kind==='poison') {
        if (p) this.hurt(p,2)
        if (m) this.hit(m,3,f.owner,false)
      } else if (f.kind==='flower') {
        for (const ally of this.heroes) if (near(ally.at,id)) {
          this.heal(ally,f.owner.path==='Druid'?4:2)
          if (ally===f.owner && ally.role==='Nature') this.restore(ally,1)
        }
      } else if (f.kind==='bunny') {
        const foe=this.monsters.find(m=>distance(m.at,id)<=3 && this.line(id,m.at))
        if (foe) {
          this.effect(foe.at,'',mint,id)
          this.hit(foe,3+Math.floor(f.owner.stats[1]/5)+(foe.root?2:0),f.owner,false)
          if (foe.hp<=0 && f.owner.path==='Beastmaster') this.summon(foe.at,1,f.owner)
        }
      }
      if (!--f.turns) this.expire(id)
    }
    for (const p of this.heroes) {
      if (!p.prepared) {
        p.guard=0
        p.taunt=p.counter=p.manaShield=false
      }
      p.prepared=false
      p.stealth=Math.max(0,p.stealth-1)
      p.watch=false
      if (p.regen) { p.regen--; this.heal(p,2) }
    }
    this.round++
  }
  isEclipseCaster(m: Monster) { return m===this.eclipseSource }
}
