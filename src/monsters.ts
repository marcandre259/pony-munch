import { cols, distance, ray, steps, xOf, yOf } from './vault.ts'
import type { Dungeon, Hero } from './dungeon.ts'

function foe(name: string,hp: number,hit: number,info: string) { return {name,hp,hit,info} }
export const bestiary = {
  jelly: foe('Mint jelly',5,2,'Hops one tile, then bites on its next turn.'),
  bat: foe('Velvet bat',4,2,'Flies two tiles per round.'),
  cap: foe('Sporecap',6,4,'Marks a spore blast. Step sideways to dodge.'),
  ram: foe('Ember ram',9,5,'Winds up a straight charge. Step sideways to dodge.'),
  wisp: foe('Glow wisp',5,2,'Shields allies within 3 tiles and heals them. Freeze it to break the link.'),
  archer: foe('Skeleton archer',6,5,'Aims, fires, reloads. Arrows travel 3 tiles each round. Duck behind cover!'),
  spider: foe('Silk spider',6,3,'Spins webs around you. Stepping in one delays your next dodge.'),
  beetle: foe('Shield beetle',8,3,'Blocks hoof strikes from the golden side. Flank or freeze it.'),
  necromancer: foe('Necromancer',8,3,'Marks a fallen foe to raise it next round. Interrupt with Frost.'),
  wolf: foe('Moon wolf',7,2,'Flanks you. Deals +2 damage near a pack mate.'),
  queen: foe('Spore queen',10,4,'Spreads a growing ring of poison around the target.'),
  golem: foe('Crystal golem',12,7,'Charges a crushing blow for two rounds. Blocks arrows.'),
  mirror: foe('Mirror mage',9,4,'Swaps with a fragile illusion. The illusion vanishes on hit.'),
  sentry: foe('Star sentry',7,5,'Marks a line across your tile. Step off it or lose HP and 1 MP.'),
  knight: foe('Dusk knight',10,5,'Leaps onto a marked tile. Step away, pin it or raise an ice wall. It rests after landing.'),
  dragon: foe('Dream Eater',32,6,'Marks a blast under each pony. Calls bats at half health.'),
}
export const bosses: Kind[] = ['spider','beetle','golem','queen','dragon']
export type Kind = keyof typeof bestiary
export const guardianMoves: Partial<Record<Kind,string>> = {
  spider:'Silk volley', beetle:'Shield rush', golem:'Crystal slam', queen:'Spore ring', dragon:'Starfire',
}
export const guardianHints:Partial<Record<Kind,string>>={
  spider:'Silk volleys leave webs. Interrupt the volley to delay the hatchlings.',
  beetle:'Sidestep the rush, then dodge the ring around its landing.',
  golem:'Take two straight steps out. The slam shatters ice and wakes a sentry at half HP.',
  queen:'Move one step on red, two on amber. Sporecaps emerge at half HP.',
  dragon:'Step off Starfire. At half HP, bats join and Firestorm gives you two steps to escape.',
}
export type Monster = {
  kind: Kind; at: number; hp: number; max: number; damage: number; awake: boolean
  warning: number[]; frozen: boolean; markedBy?: Hero; summoned?: boolean; recovering?: boolean
  face: number; home: number; boss?: boolean; last?: number; search?: number; root?: number
  reacted?: boolean; charge?: number; illusion?: boolean; raised?: boolean; poison?: number
  elite?: 'Vampiric' | 'Explosive' | 'Armored' | 'Summoner' | 'Berserk'
  marked?: boolean; chilled?: boolean; trial?: boolean; furious?: boolean; rush?: boolean; blast?: boolean
  openedRift?: boolean; shockwave?: boolean; braced?:boolean; firestorm?:boolean
  pack?: number; vault?: number; ambushed?: boolean; reinforcement?:boolean
}
export function killXP(m:Monster) {
  if (m.raised || m.illusion) return 0
  if (m.boss) return 12
  if (m.elite) return 7
  if (m.reinforcement) return 2
  return bestiary[m.kind].hp>=8 ? 4 : 3
}

// Each pair has a front line and a companion. Different regions favor
// different responses: interrupt webs, dodge charges, break up packs, etc.
const formations: [Kind,Kind][][] = [
  [['bat','archer'],['jelly','spider'],['bat','cap'],['spider','wisp']],
  [['beetle','archer'],['ram','wisp'],['wolf','wolf'],['ram','spider']],
  [['golem','archer'],['beetle','necromancer'],['wolf','wolf'],['ram','cap']],
  [['spider','queen'],['wolf','wolf'],['golem','wisp'],['bat','necromancer']],
  [['beetle','mirror'],['wolf','wolf'],['golem','queen'],['ram','necromancer']],
]
export function formation(region:number,index:number) {
  return formations[region][index]
}

function face(from: number,to: number) {
  const dx=xOf(to)-xOf(from), dy=yOf(to)-yOf(from)
  return Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : cols*Math.sign(dy)
}

export function canPounce(d: Dungeon,m: Monster) {
  if (m.pack!==undefined && (m.kind==='wolf' || m.kind==='bat')) return true
  return d.eclipse && d.coop && d.floor>=4 && (m.kind==='wolf' || m.kind==='bat' || !!m.furious)
}

// Only the first sighting from free travel gets an opening telegraph.
// It must survive until a player has had a full turn to move or interrupt.
export function ambush(d:Dungeon,m:Monster,to:number) {
  if ((!m.boss && m.pack===undefined) || m.ambushed || m.frozen || m.warning.length || m.recovering) return
  m.ambushed=true
  if (m.boss) guardianAim(d,m,[to])
  else if (m.vault!==undefined) {
    m.blast=true
    m.warning=cross(d,to)
  } else if (m.kind==='sentry') sentryAim(d,m,to)
  else if (m.kind==='knight' && !m.root && distance(m.at,to)>1) m.warning=[to]
  else if (m.kind==='archer') m.warning=ray(m.at,to,id=>d.open(id))
  else if (m.kind==='cap') m.warning=d.splash(to).filter(id=>distance(to,id)!==1)
  else if (m.kind==='golem') slam(d,m,to)
  else if (m.kind==='ram' && (xOf(m.at)===xOf(to) || yOf(m.at)===yOf(to))) {
    m.face=face(m.at,to)
    for (let i=1;i<=7 && d.walkable(m.at+i*m.face);i++) m.warning.push(m.at+i*m.face)
  }
}

function cross(d:Dungeon,to:number) {
  return d.splash(to,2).filter(id=>Math.abs(xOf(id)-xOf(to))===Math.abs(yOf(id)-yOf(to)))
}

function safeStep(d:Dungeon,id:number) {
  return d.free(id) && d.terrain.get(id)!=='trap' && !['fire','poison'].includes(d.fields.get(id)?.kind??'')
}

// Keep a route out of a blast when a wall cuts off the normal escape,
// or adjacent ponies would put each other's exits under the same attack.
// Only adjust marks while aiming. They stay fixed after the warning appears.
function leaveExit(d:Dungeon,m:Monster,targets:number[]) {
  const reserved=new Set<number>()
  for(const at of targets) {
    const first=steps.map(s=>at+s).filter(id=>safeStep(d,id))
    const second=m.charge ? first.flatMap(id=>steps.map(s=>id+s).filter(to=>safeStep(d,to))) : []
    const options=[...second,...first].filter(id=>!reserved.has(id))
    const exit=options.find(id=>!m.warning.includes(id))??options[0]
    if (exit===undefined) continue
    reserved.add(exit)
    if (m.warning.includes(exit)) m.warning=m.warning.filter(id=>id!==exit)
  }
}

// Sweep across the pony's escape route. In a narrow passage, rotate the
// beam to keep at least one free neighboring square outside it.
function sentryAim(d:Dungeon,m:Monster,to:number) {
  const side=Math.abs(face(m.at,to))===1 ? cols : 1
  const escape=steps.filter(s=>safeStep(d,to+s) && !d.monsters.some(o=>o!==m && !o.charge && o.warning.includes(to+s)))
  const axis=escape.length && escape.every(s=>Math.abs(s)===side) ? (side===1?cols:1) : side
  m.warning=[to]
  for (const dir of [-axis,axis]) for(let i=1;i<=2;i++) {
    const at=to+i*dir
    if (!d.open(at)) break
    m.warning.push(at)
  }
}
function slam(d:Dungeon,m:Monster,to:number) {
  m.charge=1
  // Two steps to escape. The outer corners break under a furious golem.
  m.warning=d.splash(to,2).filter(id=>distance(id,to)<=1 ||
    (xOf(id)!==xOf(to) && yOf(id)!==yOf(to) && (m.furious || distance(id,to)===2)))
  leaveExit(d,m,[to])
}

// Guardians change the arena on impact. The marks stay fixed if a pony
// moves, so another monster can be lured into the strike.
function guardianAim(d:Dungeon,m:Monster,targets:number[]) {
  const to=targets[0]
  m.face=face(m.at,to)
  switch (m.kind) {
    case 'spider':
      m.warning=cross(d,to)
      if (m.furious) {
        const sides=steps.map(s=>to+s).filter(id=>d.free(id))
        if (sides.length>1) m.warning.push(...sides.slice(0,-1))
      }
      break
    case 'beetle':
      m.warning=ray(m.at,to,id=>d.open(id))
      break
    case 'golem':
      slam(d,m,to)
      break
    case 'queen':
      m.charge=m.poison ? 1 : 0
      m.warning=d.splash(to,2).filter(id=>distance(id,to)!==(m.charge ? 2 : 1))
      m.poison=m.poison ? 0 : 1
      leaveExit(d,m,[to])
      break
    case 'dragon':
      // In fury, alternate the usual single step with a two-step escape.
      // The two patterns have different safe tiles, even in the same room.
      m.firestorm=!!m.furious && !m.firestorm
      m.charge=m.firestorm ? 1 : 0
      m.warning=[...new Set(targets.flatMap(at=>d.splash(at,2).filter(id=>
        m.firestorm ? distance(at,id)<2 : distance(at,id)!==1)))]
      leaveExit(d,m,targets)
      break
  }
}

function impact(d:Dungeon,m:Monster,area:number[]) {
  for (const id of area) {
    const other=d.monster(id)
    if (other && other!==m) d.hit(other,m.damage,d.hero,false)
    if (id===d.exit || id===m.at || d.loot.has(id)) continue
    if (m.kind==='spider' && !d.terrain.has(id) && d.free(id)) d.terrain.set(id,'web')
    if (m.kind==='golem' && d.terrain.get(id)==='ice' && d.free(id)) d.terrain.set(id,'trap')
    if (m.kind==='dragon') d.ignite(id)
    if ((m.kind==='queen' || m.kind==='dragon') && d.walkable(id) && !d.pony(id) && !d.fields.has(id)) {
      d.field(id,m.kind==='dragon'?'fire':'poison',m.furious?3:2,d.hero,m)
    }
  }
  if (m.kind==='spider' && !m.summoned && m.hp>0) {
    // Hatch only on empty web tiles. New monsters cannot act until next round.
    const nests=area.filter(id=>d.free(id) && d.terrain.get(id)==='web' &&
      !d.loot.has(id) && !d.fields.has(id) && d.heroes.every(p=>distance(p.at,id)>1))
    for (const at of nests.slice(0,d.coop?2:1)) {
      d.terrain.delete(at)
      const hatchling=d.spawn('spider',at)
      hatchling.raised=true
      hatchling.hp=hatchling.max=5
      hatchling.damage=3
      d.effect(at,'Hatch!')
      m.summoned=true
    }
    if (m.summoned) d.say('Spiders hatched in the webs!')
  }
  if (m.kind==='beetle' && !m.root && !m.shockwave) {
    for (const id of area) {
      if (d.terrain.get(id)==='barrel') d.ignite(id)
      if (m.hp<=0 || !d.free(id)) break
      m.at=id
      d.trap(id)
      if (m.hp<=0) break
    }
    if (m.hp>0 && d.heroes.some(p=>p.hp && distance(p.at,m.at)===1)) {
      // Four marked neighbors leave the diagonal tiles open to sidesteps.
      m.warning=steps.map(s=>m.at+s).filter(id=>d.walkable(id))
      m.shockwave=true
      d.say('Shield quake! Step off the red tiles.')
    }
  } else if (m.shockwave) {
    m.shockwave=false
  }
}

// Search back from the goal so a blocked first step can be routed around.
function chase(d: Dungeon,m: Monster,to: number) {
  if (m.root || m.at===to) return
  const path=new Map([[to,0]])
  for (const [id,n] of path) {
    if (id===m.at || n>16) break
    for (const s of steps) {
      const at=id+s
      // Plan up to a front pony blocking a narrow approach. The movement
      // check below still prevents stepping onto either pony.
      if (!path.has(at) && (at===m.at || d.free(at) || d.pony(at)?.hp)) path.set(at,n+1)
    }
  }
  const speed=m.kind==='bat' || m.kind==='wolf' || m.furious || m.rush ? 2 : 1
  m.rush=false
  for (let i=0;i<speed;i++) {
    const next=steps.map(s=>m.at+s).find(id=>path.get(id)!<path.get(m.at)! && d.free(id))
    if (next===undefined) return
    m.face=next-m.at
    m.at=next
    d.trap(next)
    if (m.hp<=0) return
  }
}

function resolve(d: Dungeon,m: Monster) {
  if (m.charge) { m.charge--; return }
  if (m.braced) m.braced=false
  const area=m.warning, blast=m.blast
  m.blast=false
  m.warning=[]
  m.recovering=true
  if (!blast && m.kind==='knight') {
    const to=area[0]
    if (m.root || !d.line(m.at,to)) { d.effect(m.at,'Stopped!'); return }
    // Landing on the old target is the whole attack. A successful dodge
    // puts the knight in melee range but never gives it an extra strike.
    if (d.free(to)) {
      m.at=to
      d.trap(to)
    } else {
      const victim=d.monster(to)
      if (victim && victim!==m) d.hit(victim,m.damage,d.hero,false)
    }
  }
  if (!blast && m.kind==='archer') {
    d.arrows.push({at:m.at,route:area,source:m})
    return
  }
  if (!blast && m.kind==='necromancer') {
    const at=area[0], kind=d.fallen.get(at)
    if (kind && d.free(at)) {
      const risen=d.spawn(kind,at)
      risen.hp=Math.ceil(risen.max/2)
      risen.raised=true
      d.fallen.delete(at)
      d.effect(at,'Rise!')
    }
    return
  }
  for (const id of area) {
    d.effect(id,'','#ff809e',m.at,undefined,blast ? undefined : m.kind)
    const field=d.fields.get(id)
    if (field && (field.kind==='flower' || field.kind==='bunny')) d.expire(id)
  }
  for (const p of d.heroes) if (p.hp) {
    if (area.includes(p.at)) {
      d.hurt(p,m.damage,m)
      if (m.kind==='sentry' && !blast && p.mp) {
        p.mp--
        d.effect(p.at,'−1 MP','#91e4ff')
      }
    }
    else if (area.some(id=>distance(id,p.at)===1)) {
      d.restore(p,1)
      d.effect(p.at,'Dodge!','#80ffd1')
    }
  }
  if (m.boss) impact(d,m,area)
  if (m.kind==='dragon' && m.furious) m.recovering=false
  if (!blast && m.kind==='ram' && m.hp>0) for (const id of area) {
    if (!d.free(id)) break
    m.at=id
    d.trap(id)
    if (m.hp<=0) break
  }
}

export function act(d: Dungeon,m: Monster) {
  if (m.hp<=0) return
  const enraged=m.boss && !m.furious && m.hp*2<=m.max
  if (enraged) {
    m.furious=true
    m.damage+=2
    m.recovering=false
    d.effect(m.at,'Fury!','#ff9082')
    d.say(`${bestiary[m.kind].name} is furious!`)
  }
  if (m.frozen) { m.frozen=false; return }
  if (m.warning.length) { resolve(d,m); return }
  m.shockwave=false
  m.blast=false
  m.charge=0
  const targets=d.heroes.filter(p=>p.hp && !p.stealth && d.sees(m.at,p.at)).sort((a,b)=>
    Number(!!b.taunt)-Number(!!a.taunt) || distance(a.at,m.at)-distance(b.at,m.at))
  if (!targets.length) {
    if (m.awake && m.last!==undefined && m.search && m.at!==m.last) {
      m.search--
      chase(d,m,m.last)
    } else {
      m.awake=false
      if (!m.boss && !m.root && (d.round+m.home)%3===0) {
        const next=m.at+steps[(Math.floor(d.round/3)+m.home)%4]
        if (d.free(next) && distance(next,m.home)<=2 && !d.terrain.has(next)) m.at=next
      }
    }
    return
  }
  m.awake=true
  m.search=3
  const target=targets[0]
  const to=m.last=target.at
  const range=distance(m.at,to)
  m.face=face(m.at,to)
  if (range>=4 && (m.pack!==undefined || d.eclipse || d.floor>=4) ||
      range===3 && m.pack!==undefined && !d.eclipse) m.rush=true
  if ((m.pack!==undefined || d.eclipse) && !m.illusion && !m.raised) {
    // Wake the rest of the pack when its first member sees the party.
    for (const friend of d.monsters) if (!friend.boss && !friend.awake &&
        (m.pack!==undefined ? friend.pack===m.pack : distance(m.home,friend.home)<=6)) {
      friend.awake=true
      friend.last=to
      friend.search=5
      friend.rush=true
    }
  }
  const decoy=[...d.fields].find(([id,f])=>f.kind==='decoy' && d.sees(m.at,id))
  if (decoy && !target.taunt) {
    if (distance(m.at,decoy[0])<=1) d.expire(decoy[0])
    else chase(d,m,decoy[0])
    return
  }
  const guard=m.boss && m.furious && (m.kind==='queen' || m.kind==='golem')
  if ((guard || m.kind==='dragon' || m.elite==='Summoner') && !m.summoned && m.hp<=m.max/2) {
    m.summoned=true
    const kind=guard ? m.kind==='queen'?'cap':'sentry' : 'bat'
    const spaces=d.splash(m.at,2).filter(id=>d.free(id) && !d.loot.has(id) && !d.fields.has(id) &&
      d.heroes.every(p=>!p.hp || distance(p.at,id)>1))
    for (const id of spaces.slice(0,kind==='sentry'?1:2)) {
      const helper=d.spawn(kind,id)
      helper.raised=true
      if (guard) helper.hp=helper.max=Math.ceil(helper.hp*.55)
      d.effect(id,'Rise!')
    }
    if (spaces.length) d.say(`${bestiary[m.kind].name} called for help!`)
    if (!m.boss) return
  }
  const resting=m.recovering
  m.recovering=false
  if (resting && m.kind==='knight') return
  if (resting && m.kind==='sentry') {
    // Do not camp on the opposite shore from a melee party.
    if (range>3) chase(d,m,to)
    return
  }
  if (m.boss && !resting) {
    guardianAim(d,m,targets.map(p=>p.at))
  } else if (m.vault!==undefined && !resting && range<=6) {
    m.blast=true
    m.warning=cross(d,to)
  } else if (d.eclipse && !resting && m.elite && range>=2 && range<=5) {
    m.blast=true
    m.warning=cross(d,to)
  } else if (m.kind==='knight' && !m.root && range>1) {
    m.warning=[to]
  } else if (m.kind==='sentry') {
    sentryAim(d,m,to)
  } else if (m.kind==='archer') {
    if (resting) { d.effect(m.at,'Reload'); return }
    m.warning=ray(m.at,to,id=>d.open(id))
  } else if (!resting && m.kind==='wisp') {
    const friend=d.monsters.find(o=>o!==m && o.hp<o.max && distance(o.at,m.at)<=3 && d.line(m.at,o.at))
    if (friend) {
      const gain=Math.min(3,friend.max-friend.hp)
      friend.hp+=gain
      m.recovering=true
      d.effect(friend.at,`+${gain}`,'#80ffd1',m.at)
      return
    }
  } else if (!resting && m.kind==='necromancer') {
    const id=[...d.fallen.keys()].find(id=>d.free(id) && d.sees(m.at,id))
    if (id!==undefined) m.warning=[id]
  } else if (!resting && m.kind==='spider' && range<=6) {
    // Web two escape lanes. Leave a clean side open for a one-step dodge.
    const lanes=steps.map(s=>to+s).filter(id=>d.free(id) && !d.terrain.has(id) && !d.loot.has(id))
    for (const id of lanes.slice(0,Math.min(2,lanes.length-1))) d.terrain.set(id,'web')
    m.recovering=true
  } else if (!resting && m.kind==='mirror' && !m.illusion) {
    const id=d.splash(m.at,2).find(id=>d.free(id) && d.visible.has(id))
    if (id!==undefined && !d.monsters.some(o=>o.illusion && d.sees(o.at,m.at))) {
      const copy=d.spawn('mirror',m.at)
      copy.illusion=true
      copy.hp=copy.max=copy.damage=1
      m.at=id
      m.recovering=true
      return
    }
  } else if (m.kind==='queen' && !m.boss && range<=6) {
    const r=m.poison ?? 0
    for (const id of d.splash(to,r)) if (Math.max(Math.abs(xOf(id)-xOf(to)),Math.abs(yOf(id)-yOf(to)))===r) d.field(id,'poison',3)
    m.poison=(r+1)%3
  } else if (!resting && m.kind==='golem' && range<=5) {
    slam(d,m,to)
  } else if (!resting && m.kind==='dragon' && range<=6) {
    m.warning=[...new Set(targets.flatMap(p=>d.splash(p.at,2).filter(id=>distance(p.at,id)!==1)))]
  } else if (!resting && m.kind==='cap' && range<=4) {
    m.warning=d.splash(to).filter(id=>distance(to,id)!==1)
  } else if (!resting && m.kind==='ram' && range<=5 && (xOf(m.at)===xOf(to) || yOf(m.at)===yOf(to))) {
    for (let i=1;i<=5 && d.walkable(m.at+i*m.face);i++) m.warning.push(m.at+i*m.face)
  }
  if (m.warning.length) {
    d.say(`${bestiary[m.kind].name} is aiming!`)
    return
  }
  // A swift hunter can spend its second step on a bite. It still has to
  // cross an open tile, so cover, snares and decoys can stop the pounce.
  if (range===2 && canPounce(d,m) && !m.root) {
    const landing=steps.map(s=>m.at+s).find(id=>d.free(id) && distance(id,to)===1)
    if (landing!==undefined) {
      m.at=landing
      m.face=to-landing
      d.trap(landing)
      d.overwatch(m)
      if (m.hp<=0 || m.root) return
    }
  }
  if (distance(m.at,to)===1) {
    if (resting && ['ram','cap','golem','dragon'].includes(m.kind)) return
    const pack=m.kind==='wolf' && d.monsters.some(o=>o!==m && o.kind==='wolf' && distance(m.at,o.at)<=3)
    d.hurt(target,m.damage+(pack ? 2 : 0),m)
  } else if (m.kind==='wolf') {
    const flank=to+face(m.at,to)
    chase(d,m,d.free(flank) && range<=3 ? flank : to)
  } else chase(d,m,to)
}
