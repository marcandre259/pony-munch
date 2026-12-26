import { cols, distance, layout, near, ray, sight, steps, within, xOf, yOf, type Field, type Terrain } from './vault.ts'
import { branches, isPathSkill, spells, type Lesson, type Spell, type Upgrade } from './skills.ts'
import { availableTalents, classes, growth, growthInfo, mutations, pathSkill, perks, recharge, roles, tree, type Mutation, type Path, type Perk, type Role, type Talent } from './classes.ts'
import { act, ambush, bestiary, bosses, formation, killXP, type Kind, type Monster } from './monsters.ts'
import { finds, armorBlock, stepBlock, strikeBonus, supplies, blessings } from './treasure.ts'
export { cols, rows, xOf, yOf, steps, distance } from './vault.ts'
export { spells, type Spell, bestiary, type Kind, type Monster }

export const runVersion=6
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
  boots: { name: 'Cloud shoes', slot: 'shoes', info: 'Dodge recharges one round faster.' },
  slippers: { name: 'Silk slippers', slot: 'shoes', info: 'Ignore webs and spikes.' },
  laurel: { name: 'Star laurel', slot: 'head', info: '+2 MP after each battle.' },
  helm: { name: 'Honey helm', slot: 'head', info: '+1 guard and +1 hoof damage.' },
  crown: { name: 'Frostflower crown', slot: 'head', info: 'Frozen foes explode on death for 6 damage.' },
  moon: { name: 'Moonlight shoes', slot: 'shoes', info: 'Teleporting leaves a decoy.' },
  plate: { name: 'Thornheart armor', slot: 'armor', info: 'Reflect half a hit when guarding.' },
  chime: { name: 'Bunny bell', slot: 'charm', info: 'Bunnies last two extra rounds.' },
  thunder: { name: 'Thunder wand', slot: 'weapon', info: 'Lightning jumps again and restores 1 MP on hit.' },
  eclipse: { name: 'Eclipse dagger', slot: 'weapon', info: 'Sneak kills teleport you onto the defeated enemy’s tile.' },
  ...finds,
} as const
export type Gear = keyof typeof gear
export function rarity(id: Gear) {
  const spec=gear[id]
  if ('tier' in spec) return spec.tier
  return ['crown','moon','plate','chime','thunder','eclipse'].includes(id) ? 'Legendary' :
    ['shell','thorn','fang','wand','mail','boots','helm'].includes(id) ? 'Rare' : 'Common'
}
const legendary=(Object.keys(gear) as Gear[]).filter(id=>rarity(id)==='Legendary')
export const gearPrice = (id: Gear) => ({Common:8,Rare:16,Legendary:32})[rarity(id)]
export const retrainPrice=10
export const gifts = {
  heart: { name: 'Wild heart', info: '+4 maximum HP. Restore 4 more HP now.' },
  hoof: { name: 'Thunder hooves', info: 'Deal 1 extra damage with every hoof strike.' },
  spark: { name: 'Star magic', info: '+2 maximum MP and +1 spell damage.' },
  harvest: { name: 'Soul nectar', info: 'Recover 1 HP whenever you defeat a monster.' },
  focus: { name: 'Meditation', info: 'Guard blocks 2 more damage and restores 1 more MP.' },
  comet: { name: 'Comet trail', info: 'Blink hits all foes around your landing spot for 3.' },
  quiver: { name: 'Wind rider', info: 'Dodge recharges one round faster.' },
  well: { name: 'Deep well', info: 'Recover 1 extra MP per hoof strike.' },
  grace: { name: 'Grace', info: 'Ignore opportunity attacks.' },
  luck: { name: 'Lucky star', info: 'Earn two extra coins per kill.' },
  feast: { name: 'Picnic', info: 'Double healing between floors.' },
  compass: { name: 'Stargazer', info: 'Reveal the gate and light the way to the key or guardian on every floor.' },
  flask: { name: 'Alchemist', info: 'Receive a free tonic at every camp.' },
  swift: { name: 'First light', info: 'Block 4 damage on your first battle turn each floor.' },
  winter: { name: 'Deep winter', info: 'Deal 3 extra damage when shattering chilled foes.' },
  treasure: { name: 'Treasure hunt', info: 'Every chest offers legendary gear.' },
  picnic: { name: 'Snacks', info: 'Heal 2 HP after each battle.' },
  powder: { name: 'Sunburst', info: 'Bombs deal 10 damage and interrupt aimed attacks.' },
  sentry: { name: 'Eagle eye', info: 'Overwatch hits for 5 more damage and pins its target.' },
  veil: { name: 'Moon dust', info: 'Dodging leaves a decoy for two rounds.' },
  cometBoots: { name: 'Shooting star', info: 'Dodging hits nearby foes for 5 before you move.' },
  study: { name: 'Star scholar', info: 'Each pony gains 3 points in their class stat.' },
  finisher: { name: 'Last light', info: 'Direct hits deal 4 extra damage to enemies below one quarter HP.' },
  ...blessings,
}
export type Gift = keyof typeof gifts
export const items=supplies
export type Item = keyof typeof items
export const itemIds=Object.keys(items) as Item[]
export const prices=Object.fromEntries(itemIds.map(id=>[id,items[id].price])) as Record<Item,number>
export type Loot = Item | 'chest' | 'spring' | 'key' | 'shop' | 'shrine' | 'cache' | 'curse' | 'trial' | 'vault'
export type Hero = {
  name: string; blue: boolean; at: number; hp: number; max: number; mp: number; capacity: number
  guard: number; weapon?: Gear; charm?: Gear; armor?: Gear; shoes?: Gear; head?: Gear; rescued: boolean; regen: number
  skills: Spell[]; upgrades: Partial<Record<Spell,Upgrade>>; level: number; xp: number
  counter?: boolean; taunt?: boolean; manaShield?: boolean
  role: Role; path?: Path; perk?: Perk; readyAt?: number; mutations: Mutation[]; stats: number[]
  talents: Talent[]
  stealth: number; courage: number; armorStacks: number; damagingSpells: number; spellsCast: number
  element?: string; watch?: boolean; planted?: boolean; saved?: boolean; swift?: boolean; vanished?: boolean
  hits: number; attacks: number; dodge: number
  prepared?: boolean; reborn?: boolean
}
export type Command = ['move' | 'passage' | 'choose' | 'equip', number] | ['cast', Spell, number] |
  ['guard' | 'end' | 'watch' | 'reconsider'] | ['use', Item] | ['talent', Talent] |
  ['buy', number, Gear] | ['retrain', number, Spell, Upgrade] | ['give', number]
export type Effect = { at: number; text: string; color: string; from?: number; spell?: Spell; impact?: Kind }
type Phase = 'play' | 'chest' | 'blessing' | 'learn' | 'upgrade' | 'path' | 'mastery' | 'perk' | 'mutation' | 'shop' | 'event' | 'won' | 'lost'
type Arrow = { at: number; route: number[]; source: Monster }
type ObserveAction = (m: Monster,from: number,before: {hp:number;mp:number}[])=>void
type Sign = {
  name:string; risk:boolean; direction:number; path:number[]; destination:number
  reward?:number; objective?:number; guardian?:Kind
}
const gold = '#ffe479', mint = '#80ffd1', red = '#ff809e', blue = '#88eaff'
export const xpNeeded = (p: Hero) => p.level===1 ? 10 : 16+4*p.level
export const supplyLimit = 4

export class Dungeon {
  readonly seed: number
  readonly eclipse: boolean
  private state: number
  private history: Command[] = []
  floor = 1
  round = 1
  kills = 0
  damageTaken=0
  healthRestored=0
  coins = 0
  phase: Phase = 'play'
  heroes: Hero[]
  active = 0
  private acted = new Set<Hero>()
  // A chest or shop can pause an action. Remember who spent the turn until
  // the decision is complete, even if the move revealed an enemy.
  private pending?: 'walk' | 'party' | 'battle'
  tiles = new Set<number>()
  visible = new Set<number>()
  explored = new Set<number>()
  terrain = new Map<number,Terrain>()
  fields = new Map<number,{ kind: Field; turns: number; owner: Hero; caster?:Monster }>()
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
  bag=Object.fromEntries(itemIds.map(id=>[id,Number(id==='tonic' || id==='mana' || id==='bomb')])) as Record<Item,number>
  spare: Gear[] = []
  purchased=false
  blessings = new Set<Gift>()
  offers: Gear[] = []
  choices: Gift[] = []
  lessons: Lesson[] = []
  mutationChoices: Mutation[] = []
  event?: 'curse' | 'trial'
  rooms = new Map<number,string>()
  signs = new Map<number,Sign>()
  guideSigns=new Set<number>()
  private goalRoom=-1
  guardianSight?:number
  private eventAt = -1
  private trialAt = -1
  private engaged = false
  private battleKills = 0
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
        role, stats: [...stats], hits: 0, attacks: 0, dodge: 0, mutations: [], talents: [],
        stealth: 0, courage: 0, armorStacks: 0, damagingSpells: 0, spellsCast: 0,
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
      case 'passage': accepted=this.move(input[1],true); break
      case 'choose': accepted = this.choose(input[1]); break
      case 'give': accepted=this.choose(input[1],true); break
      case 'equip': accepted = this.equip(input[1]); break
      case 'guard': accepted = this.guard(); break
      case 'watch': accepted = this.watch(); break
      case 'reconsider':
        if (this.phase==='upgrade') {
          this.offerSkills(this.heroes[this.pupil])
          accepted=true
        }
        break
      case 'talent': {
        if (this.phase!=='learn') break
        const p=this.heroes[this.pupil], talent=availableTalents(p).find(t=>t.id===input[1])
        if (!talent) break
        p.talents.push(talent.id)
        this.say(`${p.name} learned ${talent.name}!`)
        this.lessons=[]
        this.phase='play'
        this.finish()
        accepted=true
        break
      }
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
        if (this.phase!=='blessing' || !p || !this.knows(s,p) || !p.upgrades[s] || p.upgrades[s]===up ||
            !branches(s).includes(up) || this.coins<retrainPrice) break
        this.coins-=retrainPrice
        this.learn(p,s,up)
        accepted=true
        break
      }
      case 'use': accepted = this.use(input[1]); break
      case 'cast': accepted = this.cast(input[1], input[2]); break
      case 'end': accepted = this.end(); break
    }
    if (accepted) this.history.push(input)
    return accepted
  }
  save() {
    return JSON.stringify({ version:runVersion, seed: this.seed, coop: this.coop, blue: this.heroes[0].blue,
      eclipse: this.eclipse, party: this.heroes.map(p=>p.role), commands: this.history })
  }
  static restore(save: string) {
    const { version, seed, coop, blue, eclipse, party, commands } = JSON.parse(save)
    if (version!==runVersion) throw Error('Incompatible run')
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
  private supply(offset:number) {
    return itemIds[3+(this.seed+this.floor*7+offset)%(itemIds.length-3)]
  }
  get market():Item[] { return ['tonic','mana','bomb',this.supply(2),this.supply(3),this.supply(4)] }
  get chestSupply():Item { return this.supply(this.hero.at) }
  get boss() { return this.floor%3===0 ? bosses[this.floor/3-1] : undefined }
  get fighting() {
    return this.rifts.size>0 || this.arrows.some(a=>a.route.some(id=>this.visible.has(id))) ||
      this.monsters.some(m=>m.warning.some(id=>this.visible.has(id)) || this.visible.has(m.at) &&
        this.heroes.some(p=>p.hp && (this.engaged || !p.stealth) && this.sees(p.at,m.at)))
  }
  dodgeDelay(p=this.hero) {
    return Math.max(2,5-Number(this.blessings.has('quiver'))-Number(p.role==='Trickster')-
      Number(p.shoes==='boots')-Number(p.talents.includes('stride')))
  }
  critIn(p=this.hero) {
    return Math.max(1,Math.max(2,6-Math.min(3,Math.ceil(p.stats[2]/5))-Number(p.head==='oracle'))-p.hits)
  }
  get block() { return (this.blessings.has('focus') ? 4 : 2) + (this.hero.path==='Paladin'?2:0) + Number(this.hero.head==='helm') }
  get courageBonus() { return this.hero.courage*(this.hero.perk==='valor'?2:1) }
  get attack() {
    const p=this.hero
    return 3 + (p.weapon==='rose' ? 2 : 0) + Number(this.blessings.has('hoof')) + Math.floor(p.stats[0]/2) +
      this.courageBonus + Number(p.head==='helm') + Number(p.shoes==='bronze' && p.dodge>0) - Number(p.mutations.includes('tiny')) +
      (p.path==='Berserker' ? p.hp*2<=p.max ? 5 : 2 : 0)
  }
  get magic() { return (this.hero.weapon==='wand'?2:0) + Number(this.blessings.has('spark')) + Math.floor(this.hero.stats[1]/3) + this.resonance }
  get campHeal() { return (this.eclipse ? 2 : 3)*(this.blessings.has('feast') ? 2 : 1) }
  get eclipseDamage() { return 5+Math.floor(this.floor/3) }
  get objective() {
    return this.hasKey ? 'Enter the glowing gate' : this.boss ? `Defeat ${bestiary[this.boss].name}` : 'Find the star key'
  }
  cost(s: Spell,p=this.hero) {
    const upgrade = p.upgrades[s]
    const discount = Number(s==='frost' && p.charm==='gem' || s==='blink' && p.charm==='feather') +
      Number(s==='frost' && p.talents.includes('rime') || s==='blink' && p.talents.includes('phase')) +
      Number(p.head==='focusCap' && spells[s].cost>=4)
    return upgrade==='free' ? 0 : Math.max(1,spells[s].cost-discount-Number(upgrade==='thrift'))
  }
  bloodCost(s: Spell) { return Math.max(0,this.cost(s)-this.hero.mp)*2 }
  knows(s:Spell,p=this.hero) { return isPathSkill(s) ? pathSkill(p)===s : p.skills.includes(s) }
  pathWait(p=this.hero) { return Math.max(0,(p.readyAt??0)-this.round) }
  affordable(s: Spell) {
    if (isPathSkill(s) && (!this.fighting || this.pathWait())) return false
    return !this.bloodCost(s) || this.hero.mutations.includes('blood') && this.hero.hp>this.bloodCost(s)
  }
  range(s: Spell,p=this.hero) { return spells[s].range + (p.upgrades[s]==='reach' ? 2 : 0) + Number(p.head==='lens' && spells[s].range>1) }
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
  effect(at: number, text: string, color = gold, from?: number, spell?:Spell, impact?:Kind) {
    if (!this.visible.has(at) && !this.pony(at)) return
    // A visible impact must not identify a hidden attacker.
    if (from!==undefined && !this.visible.has(from)) {
      from=undefined
      impact=undefined
    }
    this.effects.push({at,text,color,from,spell,impact})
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
    this.active = 0
    this.pending=undefined
    this.noise = -1
    this.hasKey = false
    this.purchased=false
    this.exit = -1
    this.monsters = []
    this.rooms.clear()
    this.signs.clear()
    this.guideSigns.clear()
    this.guardianSight=undefined
    this.engaged=this.atGate=false
    this.battleKills=0
    this.arrows = []
    this.rifts.clear()
    this.clearEclipse()
    this.effects = []
    this.phase = 'play'
    const origin = rooms[start].center
    this.heroes.forEach((p,i)=>{
      p.at = origin+i
      p.guard = p.regen = p.dodge = 0
      p.readyAt=undefined
      p.rescued = p.taunt = p.counter = p.manaShield = false
      p.stealth=p.courage=p.armorStacks=0
      p.watch=p.planted=p.saved=p.vanished=p.prepared=p.reborn=false
      p.element=undefined
      p.swift=this.blessings.has('swift')
    })
    if (this.floor%3===1) this.loot.set(origin-2-cols,'chest')
    this.terrain.set(origin+cols*2+1,'grass')
    this.terrain.set(origin+cols*2+2,'grass')
    if (!map.doors.some(door=>door.at===origin+cols*2+3)) this.terrain.set(origin+cols*2+3,'grass')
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
    this.goalRoom=rooms[this.boss ? far : keyRoom].center
    if (!this.boss) this.loot.set(target,'key')
    if (this.blessings.has('compass')) {
      this.explored.add(target)
      if (this.boss) this.guardianSight=target
      if (!this.final) this.explored.add(this.exit)
    }
    const pool=this.shuffle<Loot>(['shop','shrine','mana','curse','trial','chest',this.supply(1),'cache','spring'])
    const rewards: Loot[]=['chest','cache','vault',this.supply(0),'spring',...pool.slice(0,others.length-5)]
    const names: Partial<Record<Loot,string>>={chest:'Treasure nest',cache:'Sunberry grove',vault:'Champion’s vault',
      bomb:'Powder store',spring:'Resting pool',shop:'Moon market',shrine:'Star shrine',mana:'Crystal well',
      curse:'Cursed shrine',trial:'Trial of stars',key:'Star key',tonic:'Healing pool'}
    const prizes=new Map<number,number>()
    this.rooms.set(origin,'Landing')
    this.rooms.set(rooms[far].center,this.boss ? 'Guardian’s court' : 'Star gate')
    let vault=-1
    rewards.forEach((loot,i)=>{
      const center=rooms[others[i]].center
      this.rooms.set(center,names[loot]??items[loot as Item].name)
      const id=take(others[i])
      prizes.set(center,id)
      if (loot==='vault') vault=id
      else this.loot.set(id,loot)
    })
    if (this.coop) this.loot.set(take(others[5]),'chest')
    const region=Math.floor((this.floor-1)/3)
    const pairs=this.shuffle([0,1,2,3]).map(index=>formation(region,index))
    const reinforcements: Kind[]=['bat','ram','beetle','spider','wolf']
    // Stagger the first six floors and put an extra flanker on the
    // middle floor of the later regions. Extra guards give little XP.
    const early=this.floor<=6 && !this.eclipse
    const pressure=[3,4,4,4,5,5,4,5,4,4,5,4,4,5,5][this.floor-1]
    const count = 8 + Math.floor(this.floor/4) + (this.coop ? 4 : 0) +
      (this.eclipse && this.floor===4 ? 3 : pressure)
    // Put ranged and melee foes together, leaving a few quiet rooms for recovery.
    const nests = others.slice(0,this.boss ? 3 : 4)
    if (this.boss) {
      nests.push(far)
      this.monsters.find(m=>m.boss)!.pack=far
    }
    const threats=nests.map(i=>rooms[i].center)
    for (const {at,destination,direction,path} of map.doors) {
      this.signs.set(at,{name:this.rooms.get(destination)!,risk:threats.includes(destination),direction,path,
        reward:prizes.get(destination),destination,guardian:destination===rooms[far].center ? this.boss : undefined,
        objective:destination===rooms[keyRoom].center && !this.boss ? target : undefined})
    }
    const safeSpawn=(id:number)=>this.heroes.every(p=>distance(p.at,id)>8 && !within(p.at,id,7))
    for (let n=0;n<count;n++) {
      const group=n%nests.length, i=nests[group], cells=rooms[i].cells
      const rank=Math.floor(n/nests.length)
      const pair=pairs[group]
      const support=rank===2 && region===0 && this.boss && group===3 && !this.eclipse
      // A sentry covers the key. In guardian chambers it protects the
      // approach instead, keeping a clear route out of the boss's marks.
      const sentry=rank===2 && (group===(this.boss?1:0) || this.floor>=7 && group===2)
      const diver=rank===2 && region>=1 && (group===(this.boss?3:1) || region>=3 && group===3)
      // A fast flanker guards the key on the middle floor of each region.
      const flanker=rank===3 && group===0 && this.floor%3===2
      const coveringFire=this.coop && rank===3 && !pair.includes('archer') && (group===0 || group===3)
      let kind:Kind
      if (rank<2) kind=pair[rank]
      else if (sentry) kind='sentry'
      else if (diver) kind='knight'
      else if (coveringFire) kind='archer'
      else if (flanker) kind=region<2?'bat':'wolf'
      else if (support) kind=pair.includes('archer')?'bat':'archer'
      else if (region===4 && rank===3 && group===1) kind='sentry'
      else kind=reinforcements[this.random(region+1)]
      const front=this.monsters.find(m=>m.pack===i)
      const index=cells.findIndex(id=>safeSpawn(id) &&
        distance(id,rooms[i].center)<=4 && (!front || distance(id,front.at)<=4 && this.line(id,front.at)))
      const position=index<0 ? cells.findIndex(safeSpawn) : index
      if (position<0) throw Error('No safe monster spawn')
      const foe=this.spawn(kind,cells.splice(position,1)[0])
      foe.pack=i
      // The front rank must survive an opening Bolt or Overwatch shot.
      // Reinforcements stay fragile enough to pick off with area attacks.
      if (rank===0 || rank===1 && this.coop) {
        const guard=this.eclipse ? 1 : (this.coop ? 5 : 3)+(early ? Math.min(3,this.floor-1) : 3)
        foe.hp=foe.max+=guard
        if (!this.eclipse || this.floor>=2 && this.floor<=6) foe.damage++
      } else if (!this.eclipse && this.floor>=2 && rank===1) {
        foe.hp=foe.max+=2+region
      } else if (!this.eclipse && rank>=2 && this.floor>=3) {
        foe.hp=foe.max+=Number(this.coop)+1
      }
      if (!this.eclipse && rank===1 && this.floor>=2) foe.damage++
      if (rank>=pairs[group].length) foe.reinforcement=true
      const secondElite=this.eclipse || this.floor>=(this.coop?4:7)
      const keyGuard=this.coop && n===0 && this.floor>=(this.eclipse?4:5)
      if (n===2 || n===1 && secondElite || keyGuard || this.eclipse && this.coop && n===3 && this.floor>=4) {
        foe.elite=this.shuffle<NonNullable<Monster['elite']>>(['Vampiric','Explosive','Armored','Summoner','Berserk'])[0]
        foe.hp=foe.max+=4+Math.floor(this.floor/3)
        if (n===2) {
          foe.vault=vault
          foe.hp=foe.max+=4+region
        }
      }
    }
    if (this.blessings.has('compass')) this.guideTo(this.goalRoom)
    this.look()
    this.say(`Floor ${this.floor} · ${this.objective}.`)
  }
  spawn(kind: Kind, at: number, boss=false) {
    const stats = bestiary[kind]
    const tier=Math.floor((this.floor-1)/3)
    const extraHP = this.eclipse ? (this.coop ? 6 : tier ? 2 : 1)+tier*2 :
      !boss && this.floor>1 ? 1+tier*2 : 0
    const extraDamage=this.eclipse ? 1+tier+(this.coop ? tier : -Number(tier>=2)) :
      this.coop ? tier+Number(tier>0)+Number(tier>=2) : Math.ceil(tier/2)
    // Leave time to see each guardian's second phase even with a full
    // toolbar. The golem already has a long, two-round attack cycle.
    const guardianHP=this.floor*(this.coop?7:4)+(this.coop?40:17)+
      [6,0,1,9,21][tier]*(this.coop && tier>=2?2:1)
    const packHP=tier*(this.coop ? this.eclipse?4:5 : 3)+Number(this.coop)
    const max=stats.hp+(boss?guardianHP:packHP)+extraHP
    const m: Monster = { at, kind, hp:max, max, boss, awake:false, frozen:false, warning:[], face:cols,
      damage:stats.hit + tier + extraDamage + (boss && kind!=='golem' ? 2 : 0), home:at }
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
    // Once the party has explored much of the floor, prevent long searches
    // for the last branch. Only mark passages the party can already see.
    if (!this.hasKey && !this.guideSigns.size &&
        [...this.rooms.keys()].filter(id=>this.explored.has(id)).length>=5) {
      this.guideTo(this.goalRoom)
      this.say(`Follow gold arrows to the ${this.boss?'guardian':'star key'}.`)
    }
    // Once spotted, a guardian remains marked on mapped ground. Never reveal
    // a tile beyond the fog, even if the guardian pursues a hidden pony.
    if (this.guardianSight!==undefined) {
      const guardian=this.monsters.find(m=>m.boss)
      if (guardian && this.explored.has(guardian.at)) this.guardianSight=guardian.at
    }
    for (const m of this.monsters) if (this.visible.has(m.at)) {
      if (m.boss) this.guardianSight=m.at
      const target=this.heroes.find(p=>p.hp && !p.stealth && this.sees(m.at,p.at))
      if (!target) continue
      m.awake=true
      m.search=3
      m.last=target.at
      if (!this.engaged && !this.pending) ambush(this,m,target.at)
    }
    if (!this.engaged && this.fighting) {
      this.engaged=true
      this.effect(this.hero.at,'Battle!',red)
      this.say('Battle! One step or action each. Dodge the red tiles.')
    }
  }
  walkable(id: number) {
    const t = this.terrain.get(id)
    return this.tiles.has(id) && t!=='water' && t!=='barrel' && t!=='fence' && this.fields.get(id)?.kind!=='wall'
  }
  free(id: number) { return this.walkable(id) && id!==this.exit && !this.monster(id) && !this.pony(id) }
  prizeAt(id:number) {
    const sign=this.signs.get(id)
    if (sign?.objective!==undefined && !this.hasKey) return 'key'
    if (sign?.reward===undefined) return
    if (this.monsters.some(m=>m.vault===sign.reward)) return 'vault'
    return this.loot.get(sign.reward)
  }
  private openGate() {
    this.hasKey=true
    this.explored.add(this.exit)
    this.guideTo(this.exit)
  }
  get guideName() { return this.hasKey ? 'gate' : this.boss ? 'guardian' : 'star key' }
  private guideTo(destination:number) {
    this.guideSigns.clear()
    // Work back from the goal, marking one exit per room. Even where the
    // passages loop, following the marked arrows always gets closer.
    const found=new Set([destination])
    for (const room of found) for (const [id,sign] of this.signs) {
      if (sign.destination!==room) continue
      const origin=this.signs.get(sign.path.at(-1)!)!.destination
      if (found.has(origin)) continue
      found.add(origin)
      this.guideSigns.add(id)
    }
  }
  travelTarget(id:number) {
    const sign=this.signs.get(id)
    if (!sign || this.fighting || !this.explored.has(id)) return id
    // Follow the arrow only through known passage tiles. Normal routing still
    // stops on the first pickup, trap, or sighting of a hostile creature.
    let target=id
    for (const next of sign.path) {
      if (!this.explored.has(next) || !this.walkable(next) || next===this.exit) break
      target=next
      if (this.signs.has(target)) break
    }
    return target
  }
  passages() {
    if (this.fighting) return []
    const routes=new Map<number,{sign:number;at:number;label:string;prize?:Loot;guardian?:Kind;guided:boolean;steps:number}>()
    for (const [id,door] of this.signs) {
      if (!this.explored.has(id)) continue
      const guided=this.guideSigns.has(id)
      if (this.explored.has(door.destination) && (!guided || this.route(door.destination).length)) continue
      const at=this.travelTarget(id)
      if (at===this.hero.at || !steps.some(s=>!this.explored.has(at+s))) continue
      const length=this.route(at).length
      const previous=routes.get(door.destination)
      if (!length || previous && (previous.guided && !guided || previous.guided===guided && previous.steps<=length)) continue
      const prize=this.prizeAt(id)
      const label=prize==='key' ? 'Star key' : door.name
      routes.set(door.destination,{sign:id,at,label,prize,guardian:door.guardian,guided,steps:length})
    }
    return [...routes.values()].sort((a,b)=>Number(b.guided)-Number(a.guided) || a.steps-b.steps)
  }
  stopsTravel(id:number) {
    const tile=this.terrain.get(id)
    const field=this.fields.get(id)?.kind
    const shoes=this.hero.shoes
    return this.loot.has(id) || field==='fire' || field==='poison' ||
      shoes!=='slippers' && (tile==='trap' && shoes!=='quarry' || tile==='web' && shoes!=='sky')
  }
  private findPath(to:number,combat:boolean,detour=false) {
    const from=this.hero.at
    const parent = new Map([[from,from]])
    for (const id of parent.keys()) {
      if (id===to) break
      if (id===this.exit || detour && id!==from && this.stopsTravel(id)) continue
      for (const step of steps) {
        const next=id+step
        if (parent.has(next) || !this.explored.has(next) || (!this.walkable(next) && !(next===to && to===this.crack))) continue
        if (this.visible.has(next) && this.monster(next) && next!==to) continue
        const partner=this.pony(next)
        if (combat && partner && (partner.hp || !partner.rescued) && next!==to) continue
        parent.set(next,id)
      }
    }
    if (!parent.has(to)) return []
    const path: number[]=[]
    for (let id=to;id!==from;id=parent.get(id)!) path.unshift(id)
    if (this.visible.has(to) && this.monster(to)) path.pop()
    return path
  }
  route(to: number) {
    const from = this.hero.at, combat = this.fighting
    if (to===from || !this.explored.has(to)) return []
    if (distance(from,to)===1 && (this.visible.has(to) && this.monster(to) || this.pony(to) || to===this.crack || this.terrain.get(to)==='barrel' || this.terrain.get(to)==='fence')) return [to]
    let path=this.findPath(to,combat)
    // A short detour is better than spending the turn on a web. Keep direct
    // taps on hazards legal, and only bypass incidental loot during combat.
    if (path.some((id,i)=>i<path.length-1 && this.stopsTravel(id) && (combat || !this.loot.has(id)))) {
      const safe=this.findPath(to,combat,true)
      if (safe.length && safe.length<=path.length+6) path=safe
    }
    const route: number[]=[]
    for (const id of path.slice(0,combat ? 1 : undefined)) {
      route.push(id)
      if (this.stopsTravel(id)) break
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
      if (s==='swap' && this.monster(id)?.braced) return false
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
  // Shortlist useful cursor positions for Next. Every legal tile remains
  // selectable on the map, including empty ground and destructible terrain.
  aimOptions(s:Spell,targets=this.targets(s)) {
    if (spells[s].target==='ally') {
      const missing=(id:number)=>this.pony(id)!.max-this.pony(id)!.hp
      return [...targets].sort((a,b)=>missing(b)-missing(a))
    }
    if (s==='hammer' || s==='timeLock' || s==='thornbolt' || s==='duskDart') {
      const bonus=(at:number)=>{
        const foe=this.monster(at)!
        if (s==='thornbolt') return foe.root
        if (s==='duskDart') return foe.hp*2<=foe.max
        return !foe.braced && foe.warning.length
      }
      return [...targets].sort((a,b)=>Number(!!bonus(b))-Number(!!bonus(a)))
    }
    if (s==='feint') {
      const score=(at:number)=>this.monsters.filter(m=>this.visible.has(m.at) && near(m.at,at) && this.line(at,m.at)).length-
        (this.terrain.get(at)==='trap' || this.eclipseTiles.has(at) || this.monsters.some(m=>m.warning.includes(at)) ||
          ['fire','poison'].includes(this.fields.get(at)?.kind??'') ? 10 : 0)
      return targets.map(at=>({at,n:score(at)})).sort((a,b)=>b.n-a.n).map(t=>t.at)
    }
    if (spells[s].target!=='tile' || s==='smoke') return targets
    const foes=this.monsters.filter(m=>this.visible.has(m.at))
    if (!foes.length) return targets
    const groups=new Map<string,{at:number;score:number}>()
    for (const at of targets) {
      const area=this.area(s,at)
      const group=foes.filter(m=>area.includes(m.at))
      if (!group.length) continue
      const key=group.map(m=>m.at).join(',')
      const center=(s==='vineCage'||s==='thunderhead'||s==='fireball' && this.hero.upgrades[s]==='twin') && group.some(m=>m.at===at)
      const interrupt=s==='frost' || s==='thunderhead' && this.hero.upgrades[s]==='thunderclap' && this.elementalBonus(s)
      const interrupts=interrupt ? group.filter(m=>!m.braced && m.warning.length).length : 0
      const score=group.length*2+interrupts*3+(center ? s==='vineCage'?3:1 : 0)
      if ((groups.get(key)?.score??0)<score) groups.set(key,{at,score})
    }
    return groups.size ? [...groups.values()].sort((a,b)=>b.score-a.score).map(g=>g.at) : targets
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
    if (s==='thunderhead') return this.splash(at,this.hero.upgrades[s]==='downpour'?2:1)
    if (s==='roar') return this.splash(at,2)
    if (s==='vineCage' || s==='feint' || s==='timeLock' && this.hero.upgrades[s]==='hourFrost' ||
        s==='duskDart' && this.hero.upgrades[s]==='fan') return this.splash(at)
    if (s==='prism' && this.hero.upgrades.prism==='spectrum') return this.splash(at)
    if (s==='wall') {
      const step=Math.abs(xOf(at)-xOf(this.hero.at))>Math.abs(yOf(at)-yOf(this.hero.at)) ? cols : 1
      return [at,at-step,at+step].filter(id=>this.free(id) && !this.loot.has(id) && this.visible.has(id))
    }
    if (['meteor','quake','nova'].includes(s) || s==='fireball' && this.hero.upgrades[s]==='inferno' ||
        s==='frost' && this.hero.talents.includes('permafrost')) return this.splash(at,2)
    if (['frost','fireball','roots','poison','smoke','briars','knives','cleave','cometfall','mirage'].includes(s)) return this.splash(at)
    return [at]
  }
  private heal(p: Hero, amount: number) {
    if (!p.hp || p.hp===p.max) return
    const gain=Math.min(this.healing(amount),p.max-p.hp)
    p.hp+=gain
    this.healthRestored+=gain
    this.effect(p.at,`+${gain}`,mint)
  }
  restore(p: Hero, amount: number) { p.mp=Math.min(p.capacity,p.mp+amount) }
  private xp(amount: number,at: number) {
    for (const p of this.heroes) p.xp+=amount
    this.effect(at,`+${amount} XP`,mint)
    this.say(`Party gained ${amount} XP.`)
  }
  protector(m: Monster) {
    if (m.kind==='wisp') return
    return this.monsters.find(w=>w.kind==='wisp' && !w.frozen && !w.chilled && w.hp>0 &&
      distance(w.at,m.at)<=3 && this.line(w.at,m.at))
  }
  private direct(m: Monster,damage: number,p: Hero,sneak: boolean) {
    damage+=strikeBonus(this,p,m)
    if (m.hp===m.max && this.blessings.has('firstBlood')) damage+=2
    if (m.boss && this.blessings.has('giant')) damage+=2
    if (p.hp*2<p.max && this.blessings.has('corner')) damage+=2
    if (m.hp*4<m.max && this.blessings.has('finisher')) damage+=4
    if (m.markedBy && m.markedBy!==p) damage+=2
    if (m.marked) damage+=4
    if (p.path==='Druid' && m.root) damage+=3
    if (sneak) damage+=this.sneakBonus(p)
    else if (p.role==='Trickster' && p.at===m.at-m.face) damage+=3
    if (p.talents.includes('precision') && p.at===m.at-m.face) damage+=3
    if (m.chilled) damage+=3+3*Number(this.blessings.has('winter'))+3*Number(p.talents.includes('shards'))
    if (p.mutations.includes('friends')) damage+=Math.min(6,this.heroes.filter(h=>h!==p && h.hp).length+
      [...this.fields.values()].filter(f=>f.kind==='bunny').length)
    if (p.mutations.includes('glass')) damage=Math.ceil(damage*1.75)
    if (this.protector(m)) damage=Math.ceil(damage/2)
    return Math.max(1,damage-Number(m.elite==='Armored')*2)
  }
  sneakBonus(p=this.hero) {
    return (p.path==='Assassin'?11:6)+Math.floor(p.stats[2]/3)+(p.perk==='hiddenBlade'?4:0)
  }
  private element(s: Spell) {
    return ['bolt','chain','thunderhead'].includes(s) ? 'storm' : ['frost','nova','timeLock'].includes(s) ? 'ice' :
      ['fireball','meteor'].includes(s) ? 'fire' : undefined
  }
  private elementalBonus(s: Spell) {
    const p=this.hero, element=this.element(s)
    if (p.role!=='Arcane' || !element || !p.element || p.element===element) return 0
    return (p.path==='Elementalist'?4:2)+(p.perk==='overtone'?3:0)
  }
  comboHint(s:Spell) {
    const p=this.hero
    const bonus=this.elementalBonus(s)
    if (bonus) return `Resonance +${bonus}`
    if (p.courage && ['kick','cleave','hammer','quake','charge','sunLance','roar'].includes(s)) return `Courage +${this.courageBonus}`
    if (p.stealth && ['stab','knives','ambush','duskDart','feint'].includes(s)) return `Sneak +${this.sneakBonus(p)}`
    if (s==='hunt') {
      const count=[...this.fields.values()].filter(f=>f.owner===p && f.kind==='bunny').length
      if (count) return `Pack +${Math.min(3,count)*2}`
    }
    if (s==='duskDart' && this.targets(s).some(id=>this.monster(id)!.hp*2<=this.monster(id)!.max)) return 'Finish +5'
    if (s==='thornbolt' && this.targets(s).some(at=>this.monster(at)?.root)) return 'Pinned +5'
    if (s==='stab' && this.monsters.some(m=>p.at===m.at-m.face)) return 'Backstab'
    if (s==='hammer' && p.upgrades.hammer==='rebound' && this.targets(s).some(at=>!this.monster(at)?.braced && this.monster(at)?.warning.length)) return 'Rebound'
    if (s==='frost' && p.upgrades.frost==='hail' && this.monsters.some(m=>m.warning.length && this.visible.has(m.at))) return 'Hail +4'
    if (p.path==='Chronomancer' && p.spellsCast%3===2) return 'Freeze'
    if (p.weapon==='starfire' && p.spellsCast%3===2) return 'Burst'
  }
  preview(m: Monster,s?: Spell,target=m.at) {
    if (s) return this.projectedHits(s,target).get(m)
    const damage=this.direct(m,this.hoofDamage(m),this.hero,!!this.hero.stealth)
    return this.blocked(m) ? 0 : this.critIn()===1 || this.hero.stealth ? this.critical(damage,!!this.hero.stealth) : damage
  }
  private hoofDamage(m:Monster) {
    return this.attack+(this.fields.get(m.at)?.kind==='fire' && this.blessings.has('flint')?4:0)
  }
  private critical(damage:number,sneak:boolean) {
    return (sneak ? damage : Math.ceil(damage*1.5))+(this.blessings.has('quickEye') ? 3 : 0)
  }
  projectedHits(s:Spell,at:number) {
    return this.aimPreview(s,at).hits
  }
  // Capture the spell separately from any damage the enemy phase adds.
  // Only the targeting UI needs the second part of the simulation.
  aimPreview(s:Spell,at:number,includeResponse=false) {
    const copy=this.simulation()
    const foes=[...copy.monsters]
    copy.applySpell(s,at)
    const hits=new Map<Monster,number>()
    const statuses=new Map<Monster,string>()
    const landings:number[]=[]
    if (copy.hero.at!==this.hero.at) landings.push(copy.hero.at)
    for (const [i,m] of this.monsters.entries()) {
      if (!this.visible.has(m.at)) continue
      const next=foes[i]
      if (next.hp<m.hp) hits.set(m,m.hp-next.hp)
      if (next.hp<=0) continue
      if (!m.frozen && next.frozen) statuses.set(m,'Freeze')
      else if (m.warning.length && !next.warning.length) statuses.set(m,'Interrupt')
      else if ((next.root??0)>(m.root??0)) statuses.set(m,'Pin')
      else if (!m.marked && next.marked) statuses.set(m,'Mark')
      if (next.at!==m.at && next.hp>0 && this.visible.has(next.at)) landings.push(next.at)
    }
    const losses=this.heroes.map((p,i)=>Math.max(0,p.hp-copy.heroes[i].hp))
    const gains=this.heroes.map((p,i)=>Math.max(0,copy.heroes[i].hp-p.hp))
    let after
    if (includeResponse && this.fighting) {
      copy.finish()
      copy.completePreviewRound(this.round)
      if (copy.round!==this.round || copy.phase==='lost' || copy.phase==='won') {
        after=copy.heroes.map(p=>({hp:p.hp,mp:p.mp}))
      }
    }
    return {hits,landings,losses,gains,statuses,after}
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
  // An interruption buys one opening. Guardians and Eclipse elites
  // protect the next warning until it lands.
  private interrupt(m:Monster,freeze=false) {
    if (m.hp<=0 || m.braced) return false
    const aimed=m.warning.length>0
    if (m.boss && (aimed || freeze) || this.eclipse && m.elite && aimed) {
      m.braced=true
      this.effect(m.at,'Braced!',gold)
      this.say(`${bestiary[m.kind].name} braced! Dodge the next attack.`)
    }
    if (freeze) m.frozen=true
    m.warning=[]
    return aimed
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
      if (m.chilled) {
        this.effect(m.at,'Shatter!',blue)
        if (source.talents.includes('avalanche')) this.splashDamage(m,6,source)
      }
      m.chilled=m.marked=false
      m.markedBy=source
      if (sneak) {
        source.stealth=0
        this.sneaking=true
        if (source.role==='Trickster') source.guard=Math.max(source.guard,2)
        if (source.perk==='footwork') source.dodge=0
      }
      if (source.role==='Nature' && !source.planted) {
        source.planted=true
        if (source.perk==='tendrils') m.root=Math.max(2,m.root??0)
        if (source.perk==='bark') source.guard=Math.max(source.guard,4)
        if (!this.fields.has(source.at)) this.field(source.at,'flower',3,source)
      }
      if (this.chaos===0) this.interrupt(m,true)
      if (this.chaos===1) this.field(m.at,'fire',2,source)
      if (this.chaos===2) damage+=4
      crit=sneak || this.critIn(source)===1
      if (!sneak) source.hits=crit ? 0 : source.hits+1
      if (crit) damage=this.critical(damage,sneak)
      if (this.echo) damage*=2
    }
    m.awake=true
    m.hp-=damage
    const tag=sneak ? 'Sneak! ' : crit ? 'Crit! ' : linked ? 'Duo! ' : ''
    this.effect(m.at,`${tag}-${damage}`,gold,source.at)
    if (crit) {
      if (this.blessings.has('radiance')) m.marked=true
      if (source.weapon==='hailblade') this.interrupt(m,true)
      if (source.shoes==='leap') source.dodge=0
      if (source.charm==='rubyRing') this.heal(source,2)
      if (source.charm==='blueRing') this.restore(source,3)
      if (source.charm==='ironRing') source.guard=Math.max(3,source.guard)
      if (source.charm==='singularity') for (const foe of this.monsters) {
        if (distance(m.at,foe.at)<=2 && this.line(m.at,foe.at)) foe.root=Math.max(2,foe.root??0)
      }
      if (source.head==='eclipseCrown') this.splashDamage(m,5,source)
    }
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
      this.xp(killXP(m),m.at)
      if (!m.boss) this.fallen.set(m.at,m.kind)
      if (this.blessings.has('harvest')) this.heal(source,1)
      if (source.charm==='hourglass') source.dodge=0
      if (source.charm==='clover' && (m.boss || m.elite)) this.coins+=2
      if (source.charm==='soul') for (const h of this.heroes) this.restore(h,2)
      if (source.armor==='eclipseMail') source.guard=Math.max(source.guard,3)
      if (combo && source.charm==='bellflower' && !this.fields.has(m.at)) this.field(m.at,'flower',3,source)
    }
    if (combo && sneak && source.path==='Assassin') source.guard=Math.max(source.guard,4)
    if (sneak && source.talents.includes('pilfer')) this.restore(source,2)
    if (combo && (source.mutations.includes('shadow') || source.talents.includes('vanish')) && !source.vanished) {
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
    if (m.vault!==undefined) {
      const at=this.free(m.at) && !this.loot.has(m.at) ? m.at : m.vault
      this.loot.set(at,'vault')
      for (const sign of this.signs.values()) if (sign.reward===m.vault) sign.reward=at
      this.effect(at,'Vault!',gold)
      this.say('Champion defeated! A legendary chest appeared.')
    }
    if (m.boss) this.guardianSight=undefined
    if (m.kind==='dragon') {
      this.phase=this.heroes.some(h=>h.hp) ? 'won':'lost'
      // Settle the final XP in the results without making the player pick a
      // skill for an adventure that has ended.
      for (const p of this.heroes) while (p.xp>=xpNeeded(p)) {
        p.xp-=xpNeeded(p)
        this.grow(p)
      }
    }
    else if (m.boss) { this.openGate(); this.say('Guardian defeated! The gate is open.') }
  }
  private splashDamage(target: Monster,amount:number,source:Hero) {
    for (const foe of [...this.monsters]) if (target!==foe && near(foe.at,target.at) && this.line(target.at,foe.at)) {
      this.hit(foe,amount,source,false)
    }
  }
  private courage(p: Hero,amount: number) {
    p.courage=Math.min(p.talents.includes('resolve')?7:4,p.courage+amount)
  }
  private spendCourage(p:Hero) {
    if (p.courage && p.perk==='bulwark') p.guard=Math.max(p.guard,3)
    p.courage=0
  }
  hurt(p: Hero, amount: number, m?: Monster) {
    if (!p.hp) return
    if (m?.elite==='Berserk' && m.hp<=m.max/2) amount+=Math.min(amount,2+Math.floor(this.floor/3))
    let damage=Math.max(0,amount-p.guard-armorBlock(this,p,amount,m)-Number(p.charm==='shell')-Number(p.armor==='mail')-
      (p.armor==='velvet' && p.hp*2<p.max ? 2 : 0)-(p.hp*4<p.max && this.blessings.has('refuge')?2:0)-p.armorStacks)
    if (p.manaShield) {
      const used=Math.min(p.mp,Math.ceil(damage/3))
      p.mp-=used
      damage=Math.max(0,damage-used*3)
    }
    const before=p.hp
    p.hp=Math.max(0,p.hp-damage)
    if (!p.hp && p.armor==='phoenix' && !p.reborn) {
      p.reborn=true
      p.hp=Math.min(p.max,5)
      this.effect(p.at,'Phoenix!',gold)
    }
    if (!p.hp && !p.saved && p.mutations.includes('spring')) { p.hp=1; p.saved=true; this.effect(p.at,'Reborn!',mint) }
    this.damageTaken+=Math.min(before,damage)
    if (damage && this.blessings.has('moonwell')) this.restore(p,1)
    if (p.armor==='willow' && damage>=5) this.restore(p,2)
    if (m && damage && p.armor==='glacierMail' && distance(p.at,m.at)===1) this.interrupt(m,true)
    if (m?.elite==='Vampiric' && m.hp>0) m.hp=Math.min(m.max,m.hp+damage)
    if (m && p.role==='Guardian') this.courage(p,1)
    if (m && p.mutations.includes('shellshock') && ++p.armorStacks>=3) {
      p.armorStacks=0
      this.burst(p.at,2,8,p)
    }
    this.effect(p.at,damage ? `-${damage}` : 'Block',red,m?.at)
    this.say(!p.hp ? `${p.name} is down!` : damage ? `${p.name} took ${damage} damage.` : `${p.name} blocked the hit!`)
    const reflect=(p.counter ? 5 : 0)+(p.charm==='thorn' ? 3 : 0)+(p.guard && p.armor==='plate' ? Math.ceil(amount/2) : 0)+
      (p.guard && p.talents.includes('reprisal') ? 3 : 0)+(p.guard && p.armor==='coral'?4:0)+
      (m && p.head==='mirrorHelm' && distance(p.at,m.at)>1?3:0)+(p.guard && this.blessings.has('mirrorGift')?2:0)
    if (m && m.hp>0 && reflect) this.hit(m,reflect,p,false)
  }
  field(id: number,kind: Field,turns: number,owner=this.hero,caster?:Monster) {
    if (kind==='flower' && owner.talents.includes('forage') || kind==='bunny' && owner.talents.includes('burrow')) turns++
    if (kind==='wall' && owner.talents.includes('glacier')) turns+=2
    if (kind==='flower' && owner.head==='ivy') turns+=2
    if (kind==='flower' && this.blessings.has('glade')) turns++
    if (this.tiles.has(id) && this.fields.get(id)?.kind!=='wall') this.fields.set(id,{kind,turns,owner,caster})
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
    if (m) this.hit(m,this.blessings.has('brambleGift')?9:5,this.hero,false)
    if (p?.shoes==='quarry') { this.coins+=2; this.effect(id,'+2 coins') }
    else if (p && p.shoes!=='slippers') this.hurt(p,3)
  }
  private push(m: Monster,count: number) {
    if (m.braced) return
    const dx=xOf(m.at)-xOf(this.hero.at), dy=yOf(m.at)-yOf(this.hero.at)
    const step=Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : Math.sign(dy)*cols
    while (m.hp>0 && count--) {
      const next=m.at+step, other=this.monster(next)
      if (this.terrain.get(next)==='barrel') { this.ignite(next); break }
      if (other) {
        this.hit(other,3,this.hero,false)
        this.hit(m,3,this.hero,false)
        this.interrupt(other)
        break
      }
      if (!this.free(next)) {
        const damage=(this.hero.talents.includes('impact')?5:0)+(this.blessings.has('aftershock')?4:0)
        if (!this.open(next) && damage) this.hit(m,damage,this.hero,false)
        break
      }
      m.at+=step
      this.trap(m.at)
    }
    this.interrupt(m)
  }
  private collect() {
    const p=this.hero, item=this.loot.get(p.at)
    if (!item) return
    this.loot.delete(p.at)
    if (item==='key') {
      this.openGate()
      if (p.charm==='compassRose') { this.heal(p,5); this.restore(p,3) }
      this.xp(5,p.at)
      this.effect(p.at,'Key!')
      this.say('Star key found! Follow gold arrows to the gate.')
    } else if (item==='spring') {
      for (const ally of this.heroes) { this.heal(ally,6); this.restore(ally,ally.head==='pearl'?5:3) }
      this.say(`Moon spring: +${this.healing(6)} HP and +3 MP for the party.`)
    } else if (item==='shop') this.phase='shop'
    else if (item==='cache') {
      this.xp(4,p.at)
      this.pack('tonic')
      this.effect(p.at,'+Tonic',mint)
      this.say('Sunberries! +4 XP and a tonic.')
    } else if (item==='curse' || item==='trial') {
      this.event=item
      this.eventAt=p.at
      this.phase='event'
    }
    else if (item==='shrine') {
      this.xp(4,p.at)
      if (!this.hasKey) this.guideTo(this.goalRoom)
      this.say(`Star shrine! +4 XP. Follow gold arrows to the ${this.guideName}.`)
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
    if (this.blessings.has('moondrop')) for (const p of this.heroes) this.restore(p,2)
    if (this.hero.head==='miner') { this.coins+=5; this.effect(this.hero.at,'+5 coins') }
    const owned=[...this.spare,...this.heroes.flatMap(h=>slots.map(slot=>h[slot]))]
    const draw=(pool: Gear[])=>this.shuffle(pool.filter(this.suitable(this.hero))).sort((a,b)=>Number(owned.includes(a))-Number(owned.includes(b)))
    const all=Object.keys(gear) as Gear[]
    const ordinary=draw(all.filter(id=>!legendary.includes(id)))
    this.offers=ordinary.slice(0,2)
    if (vault || this.blessings.has('treasure') || this.random(100)<(this.floor<=6?5:12)) {
      const signature={Guardian:'plate',Arcane:'thunder',Nature:'chime',Trickster:'eclipse'} as const
      const preferred=signature[this.hero.role]
      this.offers[0]=!owned.includes(preferred) && this.random(2) ? preferred : draw([...legendary])[0]
      this.effect(this.hero.at,'Legendary!')
    }
    // Keep a wearable option for the other pony, even if the leader draws
    // class-specific treasure. Reuse this chest's shuffle for replay.
    const partner=this.heroes[1-this.active]
    if (partner && !this.canWear(partner,this.offers[1])) {
      this.offers[1]=ordinary.find(id=>id!==this.offers[0] && this.canWear(partner,id))!
    }
    this.phase='chest'
  }
  private wear(id: Gear,p=this.hero,fromBag=false) {
    const slot=gear[id].slot, old=p[slot]
    if (old) this.spare.push(old)
    if (old && !fromBag && this.blessings.has('magnet')) this.coins+=3
    p[slot]=id
    this.say(`${p.name} equipped ${gear[id].name}.`)
  }
  private levelUp() {
    if (this.pendingLevel) {
      const p=this.heroes[this.pupil]
      if (p.level===5 && !p.path) { this.phase='path'; return }
      const skill=pathSkill(p)
      if (p.level===8 && skill && !p.upgrades[skill]) {
        this.lessons=branches(skill).map(upgrade=>({spell:skill,upgrade}))
        this.phase='mastery'
        return
      }
      if (p.level===11 && !p.perk) { this.phase='perk'; return }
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
    this.grow(p)
    this.pendingLevel=true
    this.effect(p.at,`Level ${p.level}!`)
    this.say(`${p.name} reached level ${p.level}! ${growthInfo(p.role)}`)
    this.offerSkills(p)
  }
  private offerSkills(p: Hero) {
    this.lessons=tree(p.role).filter(n=>n.level<=p.level && p.skills.includes(n.parent) &&
      !p.skills.includes(n.spell)).map(({spell})=>({spell}))
    this.lessons.push(...p.skills.filter(s=>!p.upgrades[s]).map(spell=>({spell})))
    this.phase='learn'
  }
  private grow(p:Hero) {
    const {hp,mp,stat}=growth[p.role]
    p.level++
    p.stats[stat]++
    p.max+=hp
    if (p.hp) p.hp+=hp
    if (this.blessings.has('renewal')) this.heal(p,3)
    p.capacity+=mp
    this.restore(p,mp)
  }
  canWear(p:Hero,item:Gear) {
    return p[gear[item].slot]!==item && this.suitable(p)(item)
  }
  canGive(index:number) {
    const partner=this.heroes[1-this.active], item=this.offers[index]
    return this.phase==='chest' && Number.isInteger(index) && !!partner && !!item &&
      this.canWear(partner,item)
  }
  choose(index: number,give=false) {
    if (give && !this.canGive(index)) return false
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
      if (index===2) this.pack(this.chestSupply)
      else this.wear(this.offers[index],give ? this.heroes[1-this.active] : this.hero)
      this.offers=[]
    } else if (this.phase==='learn' && this.lessons[index]) {
      const p=this.heroes[this.pupil], {spell}=this.lessons[index]
      if (p.skills.includes(spell)) {
        this.lessons=branches(spell).map(upgrade=>({spell,upgrade}))
        this.phase='upgrade'
        return true
      }
      this.learn(p,spell)
    } else if (this.phase==='learn' && !this.lessons.length && !availableTalents(student).length && index===0) {
      this.restore(student,2)
    } else if (this.phase==='path' && classes[student.role].paths[index]) {
      student.path=classes[student.role].paths[index]
    } else if (this.phase==='perk' && perks[student.role][index]) {
      const [id,name]=perks[student.role][index]
      student.perk=id
      this.say(`${student.name} gained ${name}!`)
    } else if (this.phase==='mutation' && this.mutationChoices[index]) {
      const id=this.mutationChoices[index]
      student.mutations.push(id)
      if (id==='glass') {
        student.max=Math.ceil(student.max*.6)
        student.hp=Math.min(student.hp,student.max)
      }
      this.mutationChoices=[]
    } else if ((this.phase==='upgrade' || this.phase==='mastery') && this.lessons[index]) {
      const {spell,upgrade}=this.lessons[index]
      this.learn(this.heroes[this.pupil],spell,upgrade)
    } else if (this.phase==='shop') {
      if (index!==this.market.length) {
        const item=this.market[index]
        if (!item || this.coins<prices[item] || this.bag[item]>=supplyLimit) return false
        this.coins-=prices[item]
        this.bag[item]++
        return true
      }
    } else if (this.phase==='blessing' && this.choices[index]) {
      const gift=this.choices[index]
      this.blessings.add(gift)
      if (this.blessings.has('flask')) this.pack('tonic')
      if (this.blessings.has('fortune')) this.pack(this.supply(5))
      this.choices=[]
      for (const p of this.heroes) {
        if (gift==='heart') p.max+=4
        if (gift==='spark') p.capacity+=2
        if (gift==='study') p.stats[growth[p.role].stat]+=3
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
  private learn(p: Hero,spell: Spell,upgrade?: Upgrade) {
    if (upgrade) p.upgrades[spell]=upgrade
    else p.skills.push(spell)
    this.say(`${p.name} ${upgrade ? 'upgraded' : 'learned'} ${spells[spell].name}!`)
    this.lessons=[]
  }
  equip(index: number) {
    if (this.phase!=='play' || !this.spare[index] || !this.canWear(this.hero,this.spare[index])) return false
    this.effects=[]
    this.spend()
    this.wear(this.spare.splice(index,1)[0],this.hero,true)
    this.finish()
    return true
  }
  bombTargets() {
    return this.targets('bolt').filter(id=>distance(id,this.hero.at)<=5 && (this.monster(id) || this.terrain.get(id)==='barrel'))
  }
  private itemFoes(item:Item) {
    const p=this.hero
    const range=item==='frostJar' ? 3 : item==='gale' ? 2 : Infinity
    const foes=this.monsters.filter(m=>this.visible.has(m.at) && this.sees(p.at,m.at) && distance(p.at,m.at)<=range)
    return item==='javelin' ? foes.sort((a,b)=>distance(a.at,p.at)-distance(b.at,p.at)).slice(0,1) : foes
  }
  private hazards() {
    return [...this.visible].filter(id=>{
      const tile=this.terrain.get(id),field=this.fields.get(id)?.kind
      return tile==='web' || tile==='trap' || field==='fire' || field==='poison'
    })
  }
  canUse(item:Item) {
    const p=this.hero
    if (this.phase!=='play' || !this.bag[item]) return false
    switch (item) {
      case 'tonic': return p.hp<p.max
      case 'mana': return p.mp<p.capacity || p.charm==='flaskRing' && p.hp<p.max
      case 'tea': return p.hp<p.max || p.mp<p.capacity
      case 'honey': return p.regen<5
      case 'biscuit': return this.heroes.some(h=>h.hp && h.hp<h.max)
      case 'cordial': return this.heroes.some(h=>h.hp && h.mp<h.capacity)
      case 'bomb': return !!this.bombTargets().length
      case 'mapScroll': return !this.guideSigns.size && !this.hasKey
      case 'shellJar': return this.fighting
      case 'smokeJar': return p.stealth<2
      case 'flash': return this.arrows.some(a=>this.visible.has(a.at) || a.route.some(id=>this.visible.has(id))) || !!this.hazards().length
      case 'whistle': return [...this.fields.values()].filter(f=>f.kind==='bunny' && f.owner===p).length<8 &&
        this.splash(p.at,2).some(id=>this.free(id) && !this.fields.has(id) && !this.loot.has(id))
      case 'echoStone': return this.critIn()>1 || p.mp<p.capacity
      default: return !!this.itemFoes(item).length
    }
  }
  use(item: Item) {
    const p=this.hero
    if (!this.canUse(item)) return false
    this.effects=[]
    this.spend()
    this.bag[item]--
    this.say(`${p.name} used ${items[item].name}.`)
    this.effect(p.at,items[item].name,mint)
    if ((item==='tonic' || item==='mana') && this.blessings.has('overflow')) p.guard+=2
    if (item==='bomb') {
      p.stealth=0
      this.noise=p.at
      for (const id of this.bombTargets()) {
        const m=this.monster(id)
        if (m) {
          const powder=this.blessings.has('powder')
          if (powder) this.interrupt(m)
          this.hit(m,powder?10:6,p,false)
        }
        else this.ignite(id)
      }
    } else switch (item) {
      case 'tonic': this.heal(p,p.head==='sunhat'?12:9); break
      case 'mana':
        this.restore(p,p.capacity)
        if (p.charm==='flaskRing') this.heal(p,4)
        break
      case 'tea': this.heal(p,4); this.restore(p,4); break
      case 'honey': p.regen=5; break
      case 'biscuit': for (const ally of this.heroes) this.heal(ally,5); break
      case 'cordial': for (const ally of this.heroes) if (ally.hp) this.restore(ally,5); break
      case 'smokeJar': p.stealth=3; this.field(p.at,'decoy',3); break
      case 'shellJar': p.guard=Math.max(6,p.guard); p.counter=true; break
      case 'mapScroll':
        this.guideTo(this.goalRoom)
        if (!this.final) this.explored.add(this.exit)
        break
      case 'flash':
        this.arrows=this.arrows.filter(a=>!this.visible.has(a.at) && !a.route.some(id=>this.visible.has(id)))
        for (const id of this.hazards()) {
          const t=this.terrain.get(id),f=this.fields.get(id)?.kind
          if (t==='trap' || t==='web') this.terrain.delete(id)
          if (f==='fire' || f==='poison') this.fields.delete(id)
        }
        break
      case 'whistle': this.summon(p.at,2,p); break
      case 'echoStone': p.hits+=this.critIn()-1; this.restore(p,2); break
      default:
        p.stealth=0
        this.noise=p.at
        for (const m of this.itemFoes(item)) {
          this.effect(m.at,'',blue,p.at)
          switch (item) {
            case 'javelin': this.interrupt(m); this.hit(m,10,p,false); break
            case 'shuriken': this.hit(m,4,p,false); break
            case 'frostJar': this.interrupt(m,true); m.chilled=true; break
            case 'prismDust': m.marked=true; break
            case 'gale': this.push(m,3); break
            case 'seedBag': m.root=Math.max(3,m.root??0); break
            case 'oil': this.field(m.at,'fire',3,p); break
          }
        }
    }
    this.finish()
    return true
  }
  private dodge(p:Hero) {
    p.dodge=this.dodgeDelay(p)
    p.guard=Math.max(p.guard,p.mutations.includes('tiny') ? 5 : 2)
    if (p.talents.includes('momentum')) this.courage(p,2)
    if (p.talents.includes('slip')) this.restore(p,1)
    if (p.shoes==='dancer') this.restore(p,2)
    if (p.shoes==='phantom') p.stealth=Math.max(p.stealth,2)
    if (p.shoes==='froststep') for (const s of steps) {
      if (this.terrain.get(p.at+s)==='water') this.terrain.set(p.at+s,'ice')
    }
    if (p.shoes==='thornstep' && !this.terrain.has(p.at) && !this.loot.has(p.at)) this.terrain.set(p.at,'trap')
    if (p.shoes==='quakeStep') for (const foe of [...this.monsters]) {
      if (distance(p.at,foe.at)===1) this.push(foe,2)
    }
    if (p.shoes==='spur' || p.shoes==='sparkstep') {
      const foe=this.closest(p)
      if (foe && p.shoes==='sparkstep') foe.marked=true
      else if (foe && distance(p.at,foe.at)<=3) this.hit(foe,4,p,false)
    }
    if ((this.blessings.has('veil') || p.talents.includes('lure')) && !this.fields.has(p.at)) this.field(p.at,'decoy',2)
    if (this.blessings.has('cometBoots')) this.burst(p.at,1,5,p)
    this.effect(p.at,'Dodge',mint)
  }
  guard() {
    if (this.phase!=='play') return false
    this.effects=[]
    this.spend()
    const talents=this.hero.talents
    if (this.fighting && talents.includes('brace')) this.courage(this.hero,2)
    if (talents.includes('aegis')) this.hero.counter=true
    for (const ally of this.heroes) if (ally.hp && distance(ally.at,this.hero.at)<=(talents.includes('sanctuary')?4:1)) {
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
    if (this.phase!=='play' || !this.fighting) return false
    this.effects=[]
    this.spend()
    this.hero.watch=true
    this.say(`${this.hero.name} watches for movement.`)
    this.finish()
    return true
  }
  private conduction(at: number,chain: boolean) {
    const wet=new Set<number>()
    for (const id of [at,...steps.map(s=>at+s)]) if (this.terrain.get(id)==='water') wet.add(id)
    for (const id of wet) for (const s of steps) if (this.terrain.get(id+s)==='water') wet.add(id+s)
    const victims=new Set(this.monsters.filter(m=>m.at===at || steps.some(s=>wet.has(m.at+s)) ||
      !chain && this.hero.weapon==='bell' && near(at,m.at) && this.line(at,m.at)))
    const talents=this.hero.talents
    const jumps=(chain ? (talents.includes('stormfront') ? 6 : 2) : Number(talents.includes('static')))+
      Number(this.hero.weapon==='thunder')+Number(this.hero.path==='Elementalist')
    for (let i=0;i<jumps;i++) {
      const next=this.monsters.find(m=>!victims.has(m) && distance(m.at,at)<=(talents.includes('conduit')?5:3) && this.line(at,m.at))
      if (!next) break
      victims.add(next)
      at=next.at
    }
    return {victims,wet}
  }
  private lightning(origin: number,chain: boolean) {
    const {victims,wet}=this.conduction(origin,chain)
    const first=this.monster(origin)
    for (const id of wet) this.effect(id,'',blue)
    for (const m of victims) {
      const damage=chain || origin===m.at ? 4+this.magic : 3+this.magic
      this.hit(m,steps.some(s=>wet.has(m.at+s)) ? damage*2 : damage,this.hero)
      if (this.hero.talents.includes('plasma') && ['web','grass'].includes(this.terrain.get(m.at) ?? '')) this.ignite(m.at)
    }
    if (chain && first && victims.size>=2 && this.hero.upgrades.chain==='circuit') this.hit(first,4,this.hero,false)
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
    if (f.kind==='decoy') {
      const damage=6*Number(f.owner.path==='Illusionist')+4*Number(f.owner.talents.includes('powderKeg'))
      if (damage) this.burst(id,1,damage,f.owner)
    }
    if (f.kind==='flower' && f.owner.talents.includes('orchard')) this.burst(id,1,7,f.owner)
    if (f.kind==='bunny' && f.owner.mutations.includes('petals')) {
      this.burst(id,1,5,f.owner)
      this.field(id,'flower',3,f.owner)
    }
    if (f.kind==='starfall') this.burst(id,1,8+Math.floor(f.owner.stats[1]/3),f.owner)
  }
  cast(s: Spell,at: number) {
    const p=this.hero
    if (this.phase!=='play' || !this.knows(s) ||
      !this.affordable(s) || !this.targets(s).includes(at)) return false
    this.applySpell(s,at)
    this.finish()
    return true
  }
  private applySpell(s:Spell,at:number) {
    const p=this.hero
    const m=this.monster(at)!, area=this.area(s,at), ally=this.pony(at)!
    const combat=this.fighting
    this.effects=[]
    this.spend()
    if (p.upgrades[s]==='ward') p.guard=Math.max(p.guard,2)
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
    this.echo=(p.damagingSpells+1)%3===0 && p.mutations.includes('echo')
    if (p.mutations.includes('unstable')) this.chaos=p.damagingSpells%3
    this.effect(at,spells[s].name,blue,p.at,s)
    if (isPathSkill(s)) p.readyAt=this.round+recharge(p.level)
    switch (s) {
      case 'sunLance':
        for (const h of this.heroes) if (h.hp) {
          const shelter=p.upgrades[s]==='refugeLight'
          h.guard=Math.max(h.guard,shelter?4:2)
          if (shelter && ['fire','poison'].includes(this.fields.get(h.at)?.kind??'')) this.fields.delete(h.at)
        }
        this.hit(m,this.attack+2,p)
        if (p.upgrades[s]==='beacon') m.marked=true
        this.spendCourage(p)
        break
      case 'roar': {
        const power=this.attack+2+(p.upgrades[s]==='redMist' && p.hp*2<=p.max ? 6 : 0)
        const targets=this.monsters.filter(o=>area.includes(o.at)).sort((a,b)=>distance(p.at,b.at)-distance(p.at,a.at))
        this.spendCourage(p)
        for (const foe of targets) {
          if (foe.hp<=0) continue
          this.hit(foe,power,p)
          this.push(foe,1)
          if (p.upgrades[s]==='fervor') this.courage(p,2)
        }
        break
      }
      case 'thunderhead':
        for (const foe of [...this.monsters]) if (area.includes(foe.at)) {
          this.hit(foe,5+this.magic,p)
          if (foe===m) foe.marked=true
          if (this.resonance && p.upgrades[s]==='thunderclap') this.interrupt(foe)
        }
        break
      case 'timeLock':
        if (m.warning.length && p.upgrades[s]==='rewind') this.restore(p,4)
        this.hit(m,4+this.magic,p)
        for (const foe of this.monsters) if (area.includes(foe.at)) {
          this.interrupt(foe,true)
          foe.chilled=true
        }
        p.dodge=0
        this.arrows=this.arrows.filter(a=>!this.visible.has(a.at) && !a.route.some(id=>this.visible.has(id)))
        break
      case 'vineCage':
        if (p.upgrades[s]==='wildRose' && !this.fields.has(p.at)) this.field(p.at,'flower',3)
        for (const foe of [...this.monsters]) if (area.includes(foe.at)) {
          foe.root=Math.max(2,foe.root??0)
          if (foe===m) this.hit(foe,5+this.magic,p)
          else if (p.upgrades[s]==='thornRing') this.hit(foe,5,p,false)
        }
        break
      case 'hunt': {
        const pack=[...this.fields.values()].filter(f=>f.kind==='bunny' && f.owner===p)
        this.hit(m,4+this.magic+2*Math.min(3,pack.length),p)
        m.marked=true
        if (p.upgrades[s]==='trail') m.root=Math.max(2,m.root??0)
        if (p.upgrades[s]==='rallyPack') for (const f of pack) f.turns+=2
        break
      }
      case 'duskDart':
        this.hit(m,6+Math.floor(p.stats[2]/3)+(m.hp*2<=m.max?5:0),p)
        if (p.upgrades[s]==='silencer') this.interrupt(m)
        if (p.upgrades[s]==='fan') this.splashDamage(m,6,p)
        if (m.hp<=0) p.stealth=2
        break
      case 'feint': {
        const from=p.at
        this.teleport(at)
        if (p.upgrades[s]==='trapdoor' && this.fields.get(from)?.kind==='decoy') {
          this.expire(from)
          this.field(from,'decoy',3)
        }
        for (const foe of [...this.monsters]) if (area.includes(foe.at)) this.hit(foe,6+Math.floor(p.stats[2]/3),p)
        if (p.upgrades[s]==='veilStep') p.stealth=2
        this.land()
        break
      }
      case 'blink':
        if (p.upgrades.blink==='caltrops' && !this.terrain.has(p.at) && !this.loot.has(p.at)) this.terrain.set(p.at,'trap')
        if (p.charm==='feather' && combat) this.heal(p,1)
        if (p.talents.includes('afterimage')) this.field(p.at,'decoy',3)
        this.teleport(at)
        if (p.talents.includes('nightfall')) this.burst(at,1,6,p)
        if (this.blessings.has('comet')) for (const foe of [...this.monsters]) {
          if (near(foe.at,at) && this.line(at,foe.at)) this.hit(foe,3,p)
        }
        this.land()
        break
      case 'bolt': case 'chain':
        if (this.terrain.get(at)==='barrel') this.ignite(at)
        this.lightning(at,s==='chain')
        if (s==='bolt' && m && p.upgrades.bolt==='repulse') this.push(m,1)
        break
      case 'kick':
        this.hit(m,this.attack,p)
        this.hit(m,this.attack,p)
        this.push(m,p.talents.includes('drive') ? 4 : 2)
        if (p.upgrades.kick==='shockwave') this.splashDamage(m,3,p)
        break
      case 'charge':
        p.at=at-(at-p.at)/distance(at,p.at)
        if (at===this.crack) this.secretRoom()
        else if (m) { this.hit(m,this.attack+2,p); this.push(m,1) }
        else this.terrain.delete(at)
        this.land()
        break
      case 'stab': this.hit(m,(p.stealth || p.at===m.at-m.face ? 9 : 5)+Math.floor(p.stats[0]/2),p); break
      case 'stealth':
        p.stealth=4
        if (p.upgrades.stealth==='ruse') this.field(p.at,'decoy',3)
        break
      case 'snare': this.terrain.set(at,'trap'); break
      case 'ambush':
        if (p.upgrades.ambush==='diversion') this.field(p.at,'decoy',3)
        this.teleport(at-m.face)
        this.hit(m,6+Math.floor(p.stats[0]/2),p)
        this.land()
        break
      case 'mirage':
        p.stealth=3
        for (const id of area) if (this.free(id) && !this.loot.has(id)) this.field(id,'decoy',3)
        break
      case 'prism':
        for (const id of area) {
          const foe=this.monster(id)
          if (foe) foe.marked=true
        }
        break
      case 'cometfall': this.field(at,'starfall',1); break
      case 'fortify': p.guard+=3; this.courage(p,2); break
      case 'rally':
        for (const h of this.heroes) this.heal(h,5)
        for (const id of this.splash(at)) if (this.terrain.get(id)==='web') this.terrain.delete(id)
        break
      case 'hammer':
        this.hit(m,this.attack+1,p)
        if (this.interrupt(m) && p.upgrades.hammer==='rebound') this.restore(p,this.cost(s))
        break
      case 'thornbolt':
        this.hit(m,(m.root ? 9 : 4)+this.magic,p)
        if (m.hp<=0 && p.upgrades.thornbolt==='bloomshot') this.field(at,'flower',3)
        if (p.talents.includes('tangle')) m.root=Math.max(1,m.root??0)
        break
      case 'seedling': this.field(at,'flower',4); break
      case 'wild':
        for (const [id,f] of this.fields) if (f.owner===p && (f.kind==='flower' || f.kind==='bunny')) {
          f.turns+=2
          if (f.kind==='flower' && p.upgrades.wild==='flourish') this.burst(id,1,4,p)
        }
        this.heal(p,3)
        break
      case 'briars': case 'cleave': case 'knives': case 'quake':
        for (const id of area) {
          const foe=this.monster(id)
          if (foe) {
            if (s==='quake') {
              this.interrupt(foe,true)
              if (p.upgrades.quake==='fault') foe.root=Math.max(2,foe.root??0)
            }
            this.hit(foe,s==='briars' ? 4+this.magic : s==='knives' ? 4+Math.floor(p.stats[0]/2) :
              this.attack+(s==='quake'?4:3),p)
            if (s==='knives' && at===id && p.upgrades.knives==='bullseye') foe.marked=true
          }
          if (s==='briars' && this.fields.get(id)?.kind==='flower') {
            this.fields.delete(id)
            this.burst(id,1,4,p)
          }
        }
        break
      case 'taunt':
        p.taunt=true
        p.guard=Math.max(p.guard,2)
        if (p.upgrades.taunt==='challenge') {
          const closest=this.monsters.filter(o=>this.visible.has(o.at) && this.sees(p.at,o.at))
            .sort((a,b)=>distance(p.at,a.at)-distance(p.at,b.at))[0]
          if (closest) closest.marked=true
        }
        if (p.talents.includes('rallying')) for (const h of this.heroes) {
          h.guard=Math.max(h.guard,3)
          if (!combat) h.prepared=true
        }
        break
      case 'shield': for (const h of this.heroes) h.guard=5; break
      case 'counter': p.counter=true; break
      case 'manaShield': p.manaShield=true; break
      case 'bloom': this.heal(ally,7); break
      case 'regrow': ally.regen=3; break
      case 'swap':
        m.at=p.at
        this.teleport(at)
        this.interrupt(m)
        this.land()
        break
      case 'decoy': this.field(at,s,2); break
      case 'bunny': case 'swarm':
        this.summon(at,(s==='swarm'?3:1+Number(p.talents.includes('twins')))+(p.path==='Beastmaster'?2:0)+
          2*Number(p.talents.includes('stampede')),p)
        if (s==='bunny' && p.upgrades.bunny==='bramble' && this.fields.get(at)?.kind==='bunny') {
          for (const id of this.splash(at)) {
            const foe=this.monster(id)
            if (foe) foe.root=Math.max(foe.root??0,2)
          }
        }
        break
      case 'wall': case 'smoke': case 'poison':
        for (const id of area) this.field(id,s,s==='poison' ? 3 : 2)
        break
      case 'fireball': case 'meteor': case 'roots': case 'frost': case 'nova':
        for (const id of area) {
          const foe=this.monster(id)
          if (s==='roots') {
            if (foe) {
              foe.root=2
              if (p.upgrades.roots==='thorns') this.hit(foe,2,p,false)
            }
            continue
          }
          if (s==='frost' || s==='nova') {
            if (this.terrain.get(id)==='water') this.terrain.set(id,'ice')
            if (this.fields.get(id)?.kind==='fire') this.fields.delete(id)
            if (foe) {
              const hail=s==='frost' && p.upgrades.frost==='hail' && foe.warning.length ? 4 : 0
              this.hit(foe,(s==='nova'?3:2)+this.magic+hail,p)
              this.interrupt(foe,true)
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
    if (++p.spellsCast%3===0) {
      if (p.weapon==='starfire') this.burst(p.at,2,6,p)
      const foe=p.path==='Chronomancer' && this.closest(p)
      if (foe && !foe.braced) { this.interrupt(foe,true); this.effect(foe.at,'Time stop!',blue) }
    }
    if (this.dealt) {
      if (this.resonance) p.guard=Math.max(p.guard,p.perk==='refraction'?5:2)
      if (this.resonance && p.talents.includes('surge')) this.restore(p,1)
      p.damagingSpells++
      if (this.echo) this.effect(p.at,'Echo!',blue)
    }
    if (['kick','cleave','quake','hammer','charge'].includes(s)) this.spendCourage(p)
    this.resonance=0
    this.chaos=-1
    this.echo=false
  }
  private closest(p:Hero) {
    return this.monsters.filter(m=>this.visible.has(m.at) && this.sees(p.at,m.at))
      .sort((a,b)=>distance(p.at,a.at)-distance(p.at,b.at))[0]
  }
  private land() {
    const id=this.hero.at
    const p=this.hero
    if (this.pending==='battle') {
      p.guard+=stepBlock(this,p)
      if (p.shoes==='drift' && this.terrain.get(id)==='ice') this.restore(p,2)
      if (p.shoes==='tide') for (const tile of this.splash(id)) {
        const f=this.fields.get(tile)
        if (f && (f.kind==='fire' || f.kind==='poison')) this.fields.delete(tile)
      }
    }
    if (p.shoes==='moss' && this.terrain.get(id)==='grass' && !this.fields.has(id)) {
      this.terrain.delete(id)
      this.field(id,'flower',2)
    }
    if (this.rifts.delete(id)) {
      for (const p of this.heroes) this.restore(p,2)
      this.effect(id,'Sealed!',mint)
      this.say('Rift sealed! Both ponies regain up to 2 MP.')
    }
    this.trap(id)
    if (this.terrain.get(id)==='web' && p.shoes==='sky') {
      this.terrain.delete(id)
      this.restore(p,1)
    } else if (this.terrain.get(id)==='web' && this.hero.shoes!=='slippers') {
      this.hero.dodge=Math.max(this.hero.dodge,3)
      this.terrain.delete(id)
      this.say('Sticky web! Dodge delayed.')
    }
    if (this.hero.hp && this.phase==='play') this.collect()
  }
  threatens(m: Monster) {
    return this.hero.dodge>0 && this.hero.shoes!=='hush' && !this.hero.stealth && !this.blessings.has('grace') && !m.frozen && !m.chilled && !m.reacted && !m.warning.length &&
      !(m.kind==='knight' && m.recovering) &&
      !['archer','wisp','necromancer','mirror','sentry'].includes(m.kind) && distance(m.at,this.hero.at)===1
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
  move(to: number,passage=false) {
    if (this.phase!=='play') return false
    const door=passage ? this.signs.get(to) : undefined
    if (passage && (!door || this.fighting || !this.explored.has(to))) return false
    const target=door ? this.travelTarget(to) : to
    const path=this.route(target)
    if (!path.length) return false
    const first=path[0], p=this.hero, ally=this.pony(first), m=this.monster(first)
    const combat=this.fighting
    if (first===this.exit && !this.hasKey) return false
    this.effects=[]
    if (m || ally && !ally.hp && !ally.rescued || this.terrain.get(first)==='barrel' || this.terrain.get(first)==='fence') {
      this.spend()
      this.noise=p.at
      if (m) {
        if (this.blocked(m)) this.effect(m.at,'Block',blue)
        else {
          this.hit(m,this.hoofDamage(m),p)
          if (p.weapon==='ember') this.field(m.at,'fire',2,p)
          if (p.weapon==='tether') m.root=Math.max(m.root??0,2)
          if (p.weapon==='breaker') this.interrupt(m)
          if (p.weapon==='crusher') this.push(m,1)
          if (p.weapon==='fork') {
            const next=this.monsters.find(o=>o!==m && distance(o.at,m.at)<=3 && this.line(m.at,o.at))
            if (next) this.hit(next,3,p,false)
          }
          if (p.talents.includes('tremor')) this.splashDamage(m,5,p)
          this.spendCourage(p)
          if (p.weapon==='fang') this.heal(p,1)
        }
        this.restore(p,1+Number(this.blessings.has('well')))
      } else if (ally) {
        ally.rescued=true
        ally.hp=7
        this.effect(ally.at,'Rescued!',mint)
      } else if (this.terrain.get(first)==='fence') this.terrain.delete(first)
      else this.ignite(first)
    } else {
      const friend=this.heroes.find(h=>h!==p && h.hp)
      for (const id of path) {
        if (id===this.crack) {
          this.spend()
          this.secretRoom()
          break
        }
        if (id===this.exit) {
          if (!this.hasKey) break
          this.atGate=true
          break
        }
        if (this.monster(id) || !this.walkable(id)) break
        this.spend(true)
        if (combat) {
          if (!p.dodge) this.dodge(p)
          else for (const foe of [...this.monsters]) if (this.threatens(foe) && distance(foe.at,id)>1) {
            foe.reacted=true
            this.hurt(p,Math.ceil(foe.damage/2),foe)
          }
          if (!p.hp || this.phase!=='play') break
        }
        const other=this.pony(id)
        if (other) other.at=p.at
        else if (!combat && friend) this.follow(friend,id)
        const stop=this.stopsTravel(id)
        p.at=id
        this.land()
        this.finish()
        if (combat || stop || this.phase!=='play' || !p.hp || this.fighting || this.hero!==p) return true
        // Follow a tapped arrow through bends as they come into view. Never
        // commit to a step past the far door or into a newly spotted hazard.
        if (door && id===path.at(-1) && (id===to || door.path.includes(id))) {
          const next=door.path[door.path.indexOf(id)+1]
          if (next!==undefined && this.visible.has(next) && this.walkable(next) &&
              !this.monster(next) && !this.stopsTravel(next) && !this.fields.has(next)) path.push(next)
        }
        if (id===path.at(-1)) return true
      }
    }
    this.finish()
    return true
  }
  private spend(walk=false) {
    this.pending=this.fighting ? 'battle' : walk ? 'walk' : 'party'
    if (this.pending==='battle' && this.hero.swift) {
      this.hero.swift=false
      this.hero.guard=Math.max(4,this.hero.guard)
    }
  }
  private finish() {
    if (this.dealt && ++this.hero.attacks%4===0 && this.hero.mutations.includes('lucky')) {
      this.hero.guard=Math.max(4,this.hero.guard)
      this.restore(this.hero,2)
      this.effect(this.hero.at,'Lucky!',gold)
    }
    this.dealt=this.sneaking=false
    this.look()
    if (this.phase!=='play') return
    if (!this.heroes.some(p=>p.hp)) { this.phase='lost'; return }
    if (this.pending) {
      const action=this.pending
      this.pending=undefined
      if (action==='battle' && this.fighting) this.pass()
      else {
        this.acted.clear()
        this.advance(undefined,action==='walk')
        if (!this.hero.hp) this.active=Math.max(0,this.heroes.findIndex(p=>p.hp))
      }
      this.look()
      if (!this.heroes.some(p=>p.hp)) { this.phase='lost'; return }
      if (this.phase!=='play') return
    }
    if (!this.fighting || this.atGate) {
      if (this.engaged && !this.atGate) {
        this.say(this.battleKills ? 'Battle cleared! Party recovers MP.' : 'Out of sight. Travel resumed.')
      }
      if (this.battleKills) {
        for (const p of this.heroes) {
          this.restore(p,p.head==='laurel' || p.head==='pearl' ? 4 : 2)
          if (this.blessings.has('picnic')) this.heal(p,2)
        }
        this.effect(this.hero.at,'Clear! +2 MP',blue)
        this.battleKills=0
      }
      this.engaged=false
      this.clearEclipse()
      for (const p of this.heroes) p.planted=p.vanished=false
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
    } else this.pass()
    this.finish()
    return true
  }
  private pass(observe?: ObserveAction) {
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
    if (!this.coop || this.floor<(this.eclipse?4:6) || !this.engaged) return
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
      const at=this.splash(p.at,1).filter(id=>distance(id,p.at)===1 && this.free(id) &&
        !this.loot.has(id) && !this.terrain.has(id) && !this.fields.has(id) && !this.eclipseTiles.has(id) &&
        [...this.rifts].every(other=>distance(other,id)>=2))
        .sort((a,b)=>distance(b,caster.at)-distance(a,caster.at))[0]
      if (at!==undefined) this.rifts.add(at)
      if (this.rifts.size && (!this.eclipse || this.floor<7 && !caster.boss)) break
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
        if (Math.abs(xOf(id)-xOf(p.at))===Math.abs(yOf(id)-yOf(p.at))) this.eclipseTiles.add(id)
      }
    }
    this.say(`${bestiary[caster.kind].name} casts Eclipse! Leave the violet X or defeat the caster.`)
  }
  // Forecast on demand. The copy preserves references between monsters, their
  // marked heroes and field owners without advancing the live RNG or turn.
  private simulation():Dungeon {
    return Object.setPrototypeOf(structuredClone({...this,history:[],effects:[],log:[]}),Dungeon.prototype)
  }
  private completePreviewRound(round:number) {
    // In co-op assume the other pony passes, unless the action has
    // already advanced time or opened a choice that needs player input.
    if (this.round===round && this.phase==='play' && this.fighting) this.end()
  }
  previewMove(to:number) {
    if (!this.fighting || !this.visible.has(to) || !this.free(to)) return
    const copy=this.simulation(), actor=copy.hero
    if (!copy.move(to) || actor.at===this.hero.at && actor.hp===this.hero.hp) return
    const hp=actor.hp, at=actor.at
    if (copy.phase!=='play' && copy.phase!=='lost') return
    copy.completePreviewRound(this.round)
    return {at,hp,after:actor.hp,mp:actor.mp}
  }
  forecast() {
    const copy=this.simulation()
    const predictions=new Map<Monster,string>()
    const original=new Map(copy.monsters.map((m,i)=>[m,this.monsters[i]]))
    // Use the same active pony for traps and reactions as an actual pass.
    if (copy.heroes.some(p=>p!==copy.hero && p.hp && !copy.hasActed(p))) copy.end()
    copy.pass((m,from,before)=>{
      const current=original.get(m)
      if (!current || !this.visible.has(from)) return
      const hits=copy.heroes.flatMap((h,i)=>{
        const hp=before[i].hp-h.hp,mp=before[i].mp-h.mp
        const losses=[hp>0 && `−${hp} HP`,mp>0 && `−${mp} MP`].filter(Boolean)
        return losses.length ? [`${h.name} ${losses.join(', ')}`] : []
      })
      let intent='Holds position.'
      if (current.frozen) intent='Frozen. Skips this action.'
      else if (current.warning.length) {
        if (current.charge) intent='Winds up for one more round.'
        else if (current.blast) intent='Strikes the marked X.'
        else if (current.kind==='archer') intent='Fires down the marked line.'
        else if (current.kind==='necromancer') intent='Attempts to raise a fallen foe.'
        else if (current.kind==='knight') intent=current.root || !this.line(from,current.warning[0]) ?
          'Leap blocked.' : 'Leaps to the marked tile.'
        else if (current.kind==='sentry') intent='Fires along the red line.'
        else intent='Strikes the red tiles.'
      } else if (m.warning.length) intent=`Aims at ${m.warning.length} tile${m.warning.length===1?'':'s'}.`
      else if (m.at!==from) intent=`Moves ${distance(from,m.at)} tile${distance(from,m.at)===1?'':'s'}.`
      else if (current.kind==='archer' && current.recovering) intent='Reloads.'
      else if (current.recovering && (current.kind==='sentry' || current.kind==='knight')) intent='Recovers. No attack.'
      else if (m.summoned && !current.summoned) intent='Calls for help.'
      else if (m.kind==='spider' && m.recovering) intent='Spins a web.'
      else if (m.kind==='wisp' && m.recovering) intent='Heals a nearby foe.'
      else if (m.kind==='queen' && m.poison!==current.poison) intent='Spreads poison.'
      else if (m.root) intent='Pinned in place.'
      if (hits.length) intent=`Hits ${hits.join('; ')}.`
      predictions.set(current,intent)
    })
    copy.finish() // Include any recovery earned for clearing the battle.
    return {predictions,health:copy.heroes.map(p=>p.hp),mana:copy.heroes.map(p=>p.mp)}
  }
  watchDamage(p=this.hero) {
    return (this.blessings.has('sentry')?10:5)+Math.floor(p.stats[2]/2)+(p.head==='featherCap'?3:0)
  }
  overwatch(m: Monster) {
    for (const p of this.heroes) {
      if (!p.watch || !p.hp || m.hp<=0 || distance(p.at,m.at)>(p.weapon==='cometBow'?7:5) || !this.sees(p.at,m.at)) continue
      p.watch=false
      this.effect(m.at,'Overwatch!',blue,p.at)
      const sentry=this.blessings.has('sentry')
      if (sentry) m.root=Math.max(m.root ?? 0,2)
      this.hit(m,this.watchDamage(p),p,false)
      if (p.weapon==='cometBow') this.hit(m,this.watchDamage(p),p,false)
    }
  }
  private advance(observe?: ObserveAction,exploring=false) {
    for (const m of [...this.monsters]) {
      if (this.phase!=='play' || !this.heroes.some(p=>p.hp)) break
      if (this.noise>=0 && !m.awake && distance(m.at,this.noise)<=6) {
        m.awake=true; m.last=this.noise; m.search=3
      }
      const from=m.at
      const before=observe ? this.heroes.map(({hp,mp})=>({hp,mp})) : []
      if (!m.frozen) m.chilled=false
      // An opening mark must survive the step that revealed it. Ordinary
      // pursuers still move, but cannot land a surprise hit from the fog.
      const newcomer=exploring && this.heroes.find(p=>p.hp && !p.stealth && this.sees(m.at,p.at))
      if (newcomer) ambush(this,m,newcomer.at)
      if (!newcomer || m.frozen || !m.warning.length && distance(newcomer.at,m.at)>2) act(this,m)
      observe?.(m,from,before)
      if (m.hp>0 && from!==m.at) this.overwatch(m)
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
        if (m && m!==f.caster) this.hit(m,3,f.owner,false)
      } else if (f.kind==='flower') {
        for (const ally of this.heroes) if (near(ally.at,id) ||
            f.owner.talents.includes('canopy') && distance(ally.at,id)<=2 && this.line(ally.at,id)) {
          this.heal(ally,(f.owner.path==='Druid'?4:2)+Number(f.owner.talents.includes('nectar')))
          if (ally===f.owner && ally.role==='Nature') this.restore(ally,1)
        }
      } else if (f.kind==='bunny') {
        const range=f.owner.talents.includes('pounce')?5:3
        const foe=this.monsters.filter(m=>distance(m.at,id)<=range && this.line(id,m.at))
          .sort((a,b)=>Number(!!b.root)-Number(!!a.root) || a.hp-b.hp)[0]
        if (foe) {
          this.effect(foe.at,'',mint,id)
          this.hit(foe,3+Math.floor(f.owner.stats[1]/5)+(foe.root?f.owner.talents.includes('fangs')?4:2:0),f.owner,false)
          if (foe.hp<=0 && f.owner.path==='Beastmaster') this.summon(foe.at,1,f.owner)
        }
      }
      if (!--f.turns) this.expire(id)
    }
    // A two-round pin applies to both enemy movement and both volleys of bites.
    for (const m of this.monsters) if (m.root) m.root--
    for (const p of this.heroes) {
      if (p.dodge) p.dodge--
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
