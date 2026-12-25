import { cols, distance, ray, steps, xOf, yOf } from './vault.ts'
import type { Dungeon, Hero } from './dungeon.ts'

function foe(name: string,hp: number,hit: number,info: string) { return {name,hp,hit,info} }
export const bestiary = {
  jelly: foe('Mint jelly',5,2,'Hops one tile, then bites on its next turn.'),
  bat: foe('Velvet bat',4,2,'Flies two tiles per round.'),
  cap: foe('Sporecap',6,4,'Marks a spore blast. Step sideways to dodge.'),
  ram: foe('Ember ram',9,5,'Winds up a straight charge. Step sideways to dodge.'),
  wisp: foe('Glow wisp',5,2,'Heals a nearby monster for 3 every other round.'),
  archer: foe('Skeleton archer',6,5,'Aims, fires, reloads. Arrows travel 3 tiles each round. Duck behind cover!'),
  spider: foe('Silk spider',6,3,'Spins webs around you. Stepping in one ends movement.'),
  beetle: foe('Shield beetle',8,3,'Blocks hoof strikes from the golden side. Flank or freeze it.'),
  necromancer: foe('Necromancer',8,3,'Marks a fallen foe to raise it next round. Interrupt with Frost.'),
  wolf: foe('Moon wolf',7,2,'Flanks you. Deals +2 damage near a pack mate.'),
  queen: foe('Spore queen',10,4,'Spreads a growing ring of poison around the target.'),
  golem: foe('Crystal golem',12,7,'Charges a crushing blow for two rounds. Blocks arrows.'),
  mirror: foe('Mirror mage',9,4,'Swaps with a fragile illusion. The illusion vanishes on hit.'),
  dragon: foe('Dream Eater',32,6,'Marks a blast under each pony. Calls bats at half health.'),
}
export const bosses: Kind[] = ['spider','beetle','golem','queen','dragon']
export type Kind = keyof typeof bestiary
export type Monster = {
  kind: Kind; at: number; hp: number; max: number; damage: number; awake: boolean
  warning: number[]; frozen: boolean; markedBy?: Hero; summoned?: boolean; recovering?: boolean
  face: number; home: number; boss?: boolean; last?: number; search?: number; root?: number
  reacted?: boolean; charge?: number; illusion?: boolean; raised?: boolean; poison?: number
  elite?: 'Vampiric' | 'Explosive' | 'Armored' | 'Summoner' | 'Berserk'
  marked?: boolean; chilled?: boolean; trial?: boolean; furious?: boolean; rush?: boolean; blast?: boolean
  openedRift?: boolean
}

function face(from: number,to: number) {
  const dx=xOf(to)-xOf(from), dy=yOf(to)-yOf(from)
  return Math.abs(dx)>Math.abs(dy) ? Math.sign(dx) : cols*Math.sign(dy)
}

export function canPounce(d: Dungeon,m: Monster) {
  return d.eclipse && d.coop && d.floor>=4 && (m.kind==='wolf' || m.kind==='bat' || !!m.furious)
}

// Search back from the goal so a blocked first step can be routed around.
function chase(d: Dungeon,m: Monster,to: number) {
  if (m.root || m.at===to) return
  const path=new Map([[to,0]])
  for (const [id,n] of path) {
    if (id===m.at || n>16) break
    for (const s of steps) {
      const at=id+s
      if (!path.has(at) && (at===m.at || d.free(at))) path.set(at,n+1)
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
  const area=m.warning, blast=m.blast
  m.blast=false
  m.warning=[]
  m.recovering=true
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
  for (const id of area) d.effect(id,'','#ff809e',m.at)
  for (const p of d.heroes) if (p.hp) {
    if (area.includes(p.at)) d.hurt(p,m.damage,m)
    else if (area.some(id=>distance(id,p.at)===1)) {
      d.restore(p,1)
      d.effect(p.at,'Dodge!','#80ffd1')
    }
  }
  if (!blast && m.kind==='ram' && m.hp>0) for (const id of area) {
    if (!d.free(id)) break
    m.at=id
    d.trap(id)
    if (m.hp<=0) break
  }
}

export function act(d: Dungeon,m: Monster) {
  if (m.hp<=0) return
  if (m.frozen) { m.frozen=false; return }
  if (m.warning.length) { resolve(d,m); return }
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
  if (m.boss && !m.furious && m.hp*2<=m.max) {
    m.furious=true
    m.damage+=2
    d.effect(m.at,'Fury!','#ff9082')
    d.say(`${bestiary[m.kind].name} is furious! Dodge the marked tiles.`)
    if (m.kind!=='dragon') {
      // Each guardian's second phase asks for a different escape route.
      const ring=d.splash(to,2)
      m.warning=ring.filter(id=>{
        const x=Math.abs(xOf(to)-xOf(id)), y=Math.abs(yOf(to)-yOf(id))
        if (m.kind==='spider') return x===y || !x || !y
        if (m.kind==='beetle') return !x || !y
        if (m.kind==='queen') return x+y!==2
        return x+y<=2
      })
      return
    }
  }
  if (range>=4 && (d.eclipse || d.floor>=7)) m.rush=true
  if (d.eclipse && !m.illusion && !m.raised && !m.boss) {
    // Wake the rest of the pack when its first member sees the party.
    for (const friend of d.monsters) if (!friend.awake && distance(m.home,friend.home)<=6) {
      friend.awake=true
      friend.last=to
      friend.search=3
      friend.rush=true
    }
  }
  const decoy=[...d.fields].find(([id,f])=>f.kind==='decoy' && d.sees(m.at,id))
  if (decoy && !target.taunt) {
    if (distance(m.at,decoy[0])<=1) d.expire(decoy[0])
    else chase(d,m,decoy[0])
    return
  }
  if ((m.kind==='dragon' || m.elite==='Summoner') && !m.summoned && m.hp<=m.max/2) {
    m.summoned=true
    const spaces=d.splash(m.at,2).filter(id=>d.free(id) && !d.loot.has(id))
    for (const id of spaces.slice(0,2)) d.spawn('bat',id).raised=true
    d.say(`${bestiary[m.kind].name} called for bats!`)
    return
  }
  const resting=m.recovering
  m.recovering=false
  if (d.eclipse && !resting && m.elite && range>=2 && range<=5) {
    // Elites threaten the straight escape routes. Leave the cross, interrupt
    // the attack, or finish the elite before it can land.
    m.blast=true
    m.warning=[...new Set(targets.flatMap(p=>d.splash(p.at).filter(id=>distance(id,p.at)<=1)))]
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
    for (const s of steps) if (d.free(to+s) && !d.terrain.has(to+s) && !d.loot.has(to+s)) d.terrain.set(to+s,'web')
    m.recovering=true
    if (m.boss) m.warning=d.splash(to).filter(id=>distance(id,to)!==1)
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
  } else if (m.kind==='queen' && range<=6 && !(m.boss && range===1 && m.poison)) {
    const r=m.poison ?? 0
    for (const id of d.splash(to,r)) if (Math.max(Math.abs(xOf(id)-xOf(to)),Math.abs(yOf(id)-yOf(to)))===r) d.field(id,'poison',3)
    m.poison=(r+1)%3
  } else if (!resting && m.kind==='golem' && range<=5) {
    m.charge=1
    m.warning=d.splash(to,2)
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
