// Deterministic balance smoke test. The bot knows the route to the objective but
// must explore, fight, spend resources and level up through ordinary commands.
import { Dungeon, distance, steps, gear, supplyLimit, cols, rows } from '../src/dungeon.ts'
import { availableTalents, pathSkill, roles, talents as talentTree } from '../src/classes.ts'
import { pathToFileURL } from 'node:url'

const builds = {
  Arcane: ['fireball','meteor','chain','bolt','frost','manaShield'],
  Guardian: ['hammer','cleave','quake','kick','taunt','counter'],
  Trickster: ['stab','knives','ambush','stealth','blink','decoy'],
  Nature: ['bloom','swarm','roots','thornbolt','bunny','briars'],
}
const iceBuild=['fireball','frost','bolt','meteor','chain','manaShield']
function best(options,priority) {
  const score=value=>priority.includes(value)?priority.indexOf(value):100
  return options.map((v,i)=>[i,score(v)]).sort((a,b)=>a[1]-b[1])[0]?.[0]
}
function reward(d,signature) {
  const p=d.heroes[d.pupil], order=signature && p.role==='Arcane' ? iceBuild : builds[p.role]
  switch(d.phase) {
    case 'event': return ['choose',1]
    case 'shop': return ['choose',d.coins>=5 && d.bag.tonic<supplyLimit?0:d.market.length]
    case 'chest': {
      const preference=['fang','mail','shell','plate','thorn','wand','rose','helm','thunder','velvet','boots','laurel']
      const i=best(d.offers,preference), item=d.offers[i], old=d.hero[gear[item].slot]
      return ['choose',old && best([item,old],preference)===1 ? 2 : i]
    }
    case 'blessing': return ['choose',best(d.choices,['harvest','hoof','picnic','spark','heart','flask','feast','well','grace','winter','focus'])]
    case 'path': return ['choose',Number((p.role==='Nature')!==signature)]
    case 'mastery': return ['choose',Number((d.seed+d.pupil)%2===1)]
    case 'perk': return ['choose',Number(!signature)]
    case 'mutation': return ['choose',best(d.mutationChoices,['spring','shellshock','shadow','echo','friends','unstable','lucky','tempest','petals','blood','tiny','glass'])]
    case 'upgrade': {
      if (signature) {
        const special=d.lessons.findIndex(l=>!['free','reach','ward','thrift'].includes(l.upgrade))
        if (special>=0) return ['choose',special]
      }
      return ['choose',best(d.lessons.map(l=>l.upgrade),['twin','free','thrift','ward'])]
    }
    case 'learn': {
      const talents=availableTalents(p)
      if (signature && p.level%2===0 && talents.length) {
        const column=['Arcane','Nature'].includes(p.role) ? 1 : 0
        const branch=talentTree(p.role).filter((_,i)=>i%2===column)
        const pick=talents.find(node=>branch.some(t=>t.id===node.id))
        return ['talent',(pick??talents[0]).id]
      }
      const i=best(d.lessons.map(l=>l.spell),order)
      if (i!==undefined && order.includes(d.lessons[i].spell)) return ['choose',i]
      const talent=talents[0]
      return talent ? ['talent',talent.id] : ['choose',0]
    }
    default: throw Error(`Unexpected ${d.phase}`)
  }
}
function navigate(d,here,target) {
  const parent=new Map([[here,here]])
  for(const id of parent.keys()){
    if (id===target) break
    for (const s of steps) if (!parent.has(id+s) && d.walkable(id+s) && (id+s!==d.exit || id+s===target)) parent.set(id+s,id)
  }
  if(!parent.has(target)) return
  const path=[]
  for(let id=target;id!==here;id=parent.get(id)) path.unshift(id)
  const end=path.findIndex(id=>!d.explored.has(id) || d.visible.has(id) && d.monster(id))
  const id=end<0?path.at(-1):end===0?path[0]:path[end-1]
  if(id && d.route(id).length) return ['move',id]
}
// Explore using only remembered tiles, the symbols on known doors and the
// same passage shortcut as a tap. Unknown neighbors might just be walls.
export function explore(d) {
  const start=d.hero.at
  const paths=new Map([[start,0]])
  const edges=[]
  const inside=id=>id>=0 && id<rows*cols
  const frontier=id=>steps.some(step=>inside(id+step) && !d.explored.has(id+step))
  for (const [id,n] of paths) {
    if (id===d.exit) {
      if (d.hasKey) return ['move',id]
      continue
    }
    if (d.loot.get(id)==='key') return ['move',id]
    if (id!==start && frontier(id)) edges.push({id,n})
    for (const s of steps) {
      const next=id+s
      if (paths.has(next) || !d.explored.has(next) || !d.walkable(next)) continue
      if (d.visible.has(next) && d.monster(next)) continue
      paths.set(next,n+1)
    }
  }
  for (const door of d.passages()) {
    const goal=door.guided || door.prize==='key' || door.guardian && !d.hasKey
    if (paths.has(door.at)) edges.push({id:door.at,sign:door.sign,n:goal ? -1 : paths.get(door.at)-8})
  }
  const target=edges.sort((a,b)=>a.n-b.n)[0]
  if (target) return target.sign!==undefined ? ['passage',target.sign] : ['move',target.id]
}
export function plan(d,signature=false,exploring=false,press=false) {
  if(d.phase!=='play') return reward(d,signature)
  const p=d.hero, here=p.at
  if (d.hasKey && distance(here,d.exit)===1) return ['move',d.exit]
  const can=(s,at)=>d.knows(s) && d.affordable(s) && d.targets(s).includes(at)
  if (!d.fighting || p.hp<=6) {
    if (p.hp<=p.max-8 && d.bag.tonic) return ['use','tonic']
    if (p.hp<=p.max-5 && d.canUse('biscuit')) return ['use','biscuit']
    if (p.hp<=p.max-4 && d.canUse('tea')) return ['use','tea']
    if (p.hp<=p.max-6 && d.canUse('honey') && !p.regen) return ['use','honey']
    if (p.hp<=p.max-7 && p.mp>=d.cost('bloom') && can('bloom',here)) return ['cast','bloom',here]
  }
  const foes=d.monsters.filter(m=>d.visible.has(m.at)).sort((a,b)=>distance(here,a.at)-distance(here,b.at))
  const danger=(id,now=false)=>d.eclipseTiles.has(id) || d.monsters.some(m=>(!now || !m.charge) && m.warning.includes(id)) || d.arrows.some(a=>a.route.slice(0,3).includes(id)) ||
    ['fire','poison'].includes(d.fields.get(id)?.kind)
  if (d.fighting || foes.some(m=>distance(here,m.at)<=6)) {
    const reachable=f=>distance(here,f.at)===1 || can('bolt',f.at) || can('thornbolt',f.at) || can('hammer',f.at)
    const m=foes.find(f=>f.kind==='wisp' && reachable(f)) ?? foes.find(reachable) ??
      foes.find(f=>d.route(f.at).length) ?? foes[0]
    // Retreat through the open gate when a distant patrol across a chasm
    // cannot be reached. A fallen partner in the passage can be moved.
    if (d.hasKey && (press || m && !reachable(m) && !d.route(m.at).length)) {
      const next=d.route(d.exit)[0]
      if (next!==undefined && (press || !danger(next))) return ['move',next]
    }
    if (d.rifts.size) {
      const seal=[...d.rifts].filter(id=>!danger(id) && d.route(id).includes(id))
        .sort((a,b)=>distance(here,a)-distance(here,b))[0]
      if (seal!==undefined) {
        return ['move',seal]
      }
    }
    if (!press && danger(here)) {
      // Interrupt the actual attacker, even when a closer enemy is visible.
      // An interrupt will not stop a flying arrow or an Eclipse pulse.
      const aimed=foes.filter(f=>f.warning.includes(here) && !f.charge)
      if (aimed.length===1 && !aimed[0].braced && !d.eclipseTiles.has(here) &&
          !d.arrows.some(a=>a.route.slice(0,3).includes(here))) {
        const foe=aimed[0]
        if (can('hammer',foe.at)) return ['cast','hammer',foe.at]
        if (can('timeLock',foe.at)) return ['cast','timeLock',foe.at]
        if (!foe.chilled && can('frost',foe.at)) return ['cast','frost',foe.at]
      }
      const id=steps.map(s=>here+s).filter(id=>d.free(id)&&!danger(id)&&d.visible.has(id)&&d.terrain.get(id)!=='trap')
        .sort((a,b)=>m ? distance(a,m.at)-distance(b,m.at) : 0)[0]
      if (id!==undefined) return ['move',id]
      // A slam covers all four neighbors. Cross an amber tile now if
      // there is a visible way out before the second enemy phase.
      if (foes.some(f=>f.charge && f.warning.includes(here))) {
        const open=id=>d.visible.has(id) && d.free(id) && d.terrain.get(id)!=='trap'
        const escape=steps.map(s=>here+s).find(id=>open(id) && !danger(id,true) &&
          steps.some(s=>open(id+s) && !danger(id+s)))
        if (escape!==undefined) return ['move',escape]
      }
    }
    if (!m) return ['guard']
    const down=d.heroes.find(h=>!h.hp && !h.rescued)
    if (down && distance(down.at,here)===1) return ['move',down.at]
    if (down && d.route(down.at).length && distance(down.at,here)<=3 && distance(m.at,here)>1) return ['move',down.at]
    const gap=distance(m.at,here)
    // A monster blocking a passage can recover every hit from a wisp.
    // Reach past the blocker, or save mana to break the link.
    if (press) {
      const wisp=d.protector(m)
      if (wisp && d.visible.has(wisp.at)) {
        for (const s of ['knives','frost','hammer','thornbolt','bolt','ambush','charge']) {
          if (can(s,wisp.at)) return ['cast',s,wisp.at]
        }
        if (p.mp<3 && p.skills.includes('knives')) return ['guard']
      }
    }
    const q=pathSkill(p)
    if (q && d.affordable(q)) {
      if (q==='roar' && d.area(q,here).includes(m.at) && (foes.length>1 || m.warning.length)) return ['cast',q,here]
      if (q==='feint' && (danger(here) || gap>1)) {
        const at=d.targets(q).find(id=>d.area(q,id).includes(m.at) && !danger(id) && d.terrain.get(id)!=='trap')
        if (at!==undefined) return ['cast',q,at]
      }
      if (q==='thunderhead') {
        const at=d.aimOptions(q)[0]
        if (at!==undefined && foes.some(f=>d.area(q,at).includes(f.at))) return ['cast',q,at]
      }
      if (can(q,m.at) && (q==='timeLock' && !m.braced || q==='sunLance' ||
          q==='vineCage' && !m.root || q==='hunt' && [...d.fields.values()].some(f=>f.kind==='bunny') ||
          q==='duskDart' && (m.hp*2<=m.max || p.stealth || gap>1))) return ['cast',q,m.at]
    }
    if (foes.length>1 && d.canUse('frostJar') && gap<=2 && !m.chilled) return ['use','frostJar']
    if (foes.length>1 && d.bag.bomb && d.bombTargets().includes(m.at)) return ['use','bomb']
    if (foes.length>1 && d.canUse('shuriken')) return ['use','shuriken']
    if (gap>=2 && m.hp>=7 && d.canUse('javelin')) return ['use','javelin']
    if (gap<=2 && foes.length>1 && d.canUse('gale')) return ['use','gale']
    if (p.mp<2 && d.canUse('cordial')) return ['use','cordial']
    if (signature && p.role==='Guardian') {
      const group=s=>foes.filter(f=>d.area(s,here).includes(f.at)).length
      if (can('quake',here) && group('quake')>=2) return ['cast','quake',here]
      if (can('cleave',here) && group('cleave')>=2) return ['cast','cleave',here]
      const interrupt=foes.find(f=>!f.braced && f.warning.length && can('hammer',f.at))
      if (interrupt) return ['cast','hammer',interrupt.at]
    }
    if (gap<=5 && !p.stealth && can('stealth',here) && (gap<=3 || can('knives',m.at))) return ['cast','stealth',here]
    if (gap===1 && d.preview(m)>=m.hp) return ['move',m.at]
    if (p.role==='Nature' && gap<=6) {
      const summon=p.skills.includes('swarm')?'swarm':'bunny'
      if (p.mp>=4 && !m.root && m.hp>12 && can('roots',m.at) &&
          [...d.fields.values()].some(f=>f.kind==='bunny' && f.turns>1)) return ['cast','roots',m.at]
      if (p.skills.includes(summon) && p.mp>=d.cost(summon) &&
          ![...d.fields.values()].some(f=>f.kind==='bunny') && (foes.length>1 || m.hp>10)) {
        const spot=d.targets(summon).filter(id=>distance(id,m.at)<=2 && d.line(id,m.at)).sort((a,b)=>distance(a,m.at)-distance(b,m.at))[0]
        if (spot!==undefined) return ['cast',summon,spot]
      }
    }
    if (signature && p.role==='Arcane' && p.skills.includes('frost') && d.affordable('frost') &&
        (foes.length>1 || foes.some(f=>f.warning.length))) {
      const at=d.aimOptions('frost')[0]
      const targets=foes.filter(f=>!f.chilled && d.area('frost',at).includes(f.at))
      if (can('frost',at) && (targets.length>1 || targets.some(f=>f.warning.length))) return ['cast','frost',at]
    }
    if (signature && gap>=2 && can('ambush',m.at) && !danger(m.at-m.face)) return ['cast','ambush',m.at]
    // Against one foe, alternate elements for Resonance and its guard.
    if (p.role==='Arcane' && foes.length===1) {
      if (p.element==='storm' && can('fireball',m.at) && !d.area('fireball',m.at).includes(here)) return ['cast','fireball',m.at]
      if (p.element!=='storm' && can('bolt',m.at)) return ['cast','bolt',m.at]
    }
    for (const s of ['kick','stab','meteor','fireball','chain','hammer','bolt','knives','thornbolt','frost']) {
      if (can(s,m.at)) return ['cast',s,m.at]
    }
    if (p.mp<2 && d.bag.mana && gap>1) return ['use','mana']
    if (gap===1 && d.preview(m)>0) return ['move',m.at]
    const route=d.route(m.at)
    if (route.length && d.pony(route[0])?.hp===0) return ['move',route[0]]
    const closer=steps.map(s=>here+s).find(id=>(d.free(id) || d.pony(id)?.hp===0) &&
      d.visible.has(id) && distance(id,m.at)<gap && d.line(id,m.at))
    // Step through a web even if the tile itself loses sight of the target.
    if (gap>1 && route.length && d.terrain.get(route.at(-1))==='web') return ['move',m.at]
    if (press && gap>1 && route.length) return ['move',m.at]
    if (gap>1 && closer!==undefined && (!route.length || distance(route[0],m.at)>=gap)) return ['move',closer]
    if (d.fighting && gap>1 && route.length && !d.sees(route.at(-1),m.at) && d.sees(here,m.at) &&
        !['archer','golem','cap','queen'].includes(m.kind) && !m.boss && !m.warning.length) return ['watch']
    // Don't run back around a pillar and lose sight again. Let the enemy
    // approach or give the other pony a chance to attack.
    if (gap>1 && closer===undefined && d.fighting && d.coop && d.heroes.some(h=>h!==p && h.hp && !d.hasActed(h)) &&
        (!route.length || !d.sees(route.at(-1),m.at))) return ['watch']
    if (d.fighting && gap>1 && gap<=5 && !p.stealth && !m.warning.length && !m.root &&
        ['jelly','bat','ram','spider','wolf','beetle'].includes(m.kind) && d.sees(here,m.at)) return ['watch']
    if (gap>1 && route.length && (distance(route.at(-1),m.at)<gap || d.line(route.at(-1),m.at))) return ['move',m.at]
    if (gap>1) {
      // Aim beside a foe if cover or range rules out a direct cast.
      for (const s of ['meteor','fireball','knives','frost']) {
        if (!p.skills.includes(s) || !d.affordable(s)) continue
        const target=d.targets(s).find(id=>distance(id,m.at)<=4 && d.area(s,id).includes(m.at))
        if (target!==undefined) return ['cast',s,target]
      }
      const barrel=d.targets('bolt').find(id=>d.terrain.get(id)==='barrel' && distance(m.at,id)<gap)
      if (barrel!==undefined && can('bolt',barrel)) return ['cast','bolt',barrel]
      if (barrel!==undefined && distance(here,barrel)===1) return ['move',barrel]
      if (closer!==undefined) return ['move',closer]
      if (!route.length) {
        const approach=[...d.visible].filter(id=>d.free(id) && distance(id,m.at)<gap && d.route(id).includes(id))
          .sort((a,b)=>distance(a,m.at)-distance(b,m.at))[0]
        if (approach!==undefined) return ['move',approach]
      }
    }
    if (gap===1 && !d.preview(m)) {
      const id=steps.map(s=>m.at+s).find(id=>d.free(id) && d.route(id).length)
      if(id!==undefined) return ['move',id]
    }
    return ['guard']
  }
  // A fallen pony can block the only path to a pack. If combat forces
  // a retreat, take the open gate instead of walking back into the trap.
  const down=d.heroes.find(h=>!h.hp && !h.rescued)
  if (down && d.hasKey && d.route(d.exit).includes(d.exit)) return ['move',d.exit]
  const targets=down ? [down.at] : []
  for (const [id,k] of d.loot) {
    if (!d.visible.has(id) || !d.route(id).includes(id)) continue
    if (['chest','vault','tonic','cache','shrine'].includes(k) && d.route(id).length<=6 ||
       k==='spring' && p.hp<p.max-5 && d.route(id).length<8) targets.push(id)
  }
  if (exploring) {
    if (d.guardianSight!==undefined) targets.push(d.guardianSight)
    for (const id of targets) if (d.explored.has(id) && d.route(id).length) return ['move',id]
    return explore(d) ?? ['end']
  }
  targets.push(d.hasKey?d.exit:d.boss?d.monsters.find(m=>m.boss)?.at:[...d.loot].find(e=>e[1]==='key')?.[0])
  for(const target of targets) {
    const cmd=navigate(d,here,target)
    if (cmd) return cmd
  }
  return ['end']
}
export function play(party,seed,eclipse=false,signature=false,exploring=false) {
  const d=new Dungeon(party.length===2,seed,false,eclipse,party)
  const early={damage:0,healing:0,tonics:0,heals:0,engagements:0,unhurt:0}
  let passes=0, battles=0, engagements=0, unhurt=0, warnings=0, fight
  const floors=[]
  // If a patrol and the pony keep circling cover or trading dodges without
  // landing a hit, commit to an approach for the next few rounds.
  let lastContact=0,leastHp=Infinity
  for (let i=0;i<(exploring?3500:2200) && !['won','lost'].includes(d.phase);i++) {
    const combat=d.fighting
    const foeHp=d.monsters.reduce((sum,m)=>sum+m.hp,0)
    if (foeHp<leastHp) {
      leastHp=foeHp
      lastContact=d.round
    }
    const cmd=plan(d,signature,exploring,combat && d.round-lastContact>=7)
    if(combat && d.phase==='play') {
      fight??={kills:d.kills,damage:false,warned:false}
      fight.warned||=d.monsters.some(m=>m.warning.some(id=>d.visible.has(id)))
    }
    const damage=d.damageTaken
    const floor=d.floor
    const stats=floors[floor-1]??={damage:0,healing:0,tonics:0,heals:0,fights:0,unhurt:0,turns:0,bossDamage:0,bossActions:0}
    const healed=d.healthRestored,round=d.round
    const boss=combat && d.phase==='play' && d.monsters.some(m=>m.boss && d.visible.has(m.at))
    if (cmd[0]==='end') passes++
    if (!d.command(cmd)) throw Error([seed,party,eclipse,d.floor,d.phase,d.hero.at,cmd].join(' '))
    if (!combat && !d.fighting || d.damageTaken>damage || d.floor!==floor) {
      lastContact=d.round
      leastHp=Infinity
    }
    stats.damage+=d.damageTaken-damage
    stats.healing+=d.healthRestored-healed
    stats.turns+=d.round-round
    if (cmd[0]==='use' && cmd[1]==='tonic') stats.tonics++
    if (cmd[0]==='use' && ['tonic','tea','honey','biscuit'].includes(cmd[1]) ||
        cmd[0]==='cast' && ['bloom','regrow','rally','wild','seedling'].includes(cmd[1])) {
      stats.heals++
      if (floor<=6) early.heals++
    }
    if (boss) {
      stats.bossDamage+=d.damageTaken-damage
      stats.bossActions++
    }
    if (!combat && d.fighting) battles++
    if(fight) {
      fight.damage||=d.damageTaken>damage
      if(!d.fighting || ['lost','won'].includes(d.phase)) {
        if(fight.damage || d.kills>fight.kills) {
          engagements++
          stats.fights++
          if (!fight.damage) stats.unhurt++
          if(!fight.damage) unhurt++
          if(fight.warned) warnings++
        }
        fight=undefined
      }
    }
    if (floor<=6) {
      early.damage=d.damageTaken
      early.healing=d.healthRestored
      if (cmd[0]==='use' && cmd[1]==='tonic') early.tonics++
      early.engagements=engagements
      early.unhurt=unhurt
    }
    if (d.heroes.some(p=>p.skills.length>10 || new Set(p.skills).size!==p.skills.length)) throw Error('Invalid skills')
  }
  return {d,passes,battles,engagements,unhurt,warnings,early,floors}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const count=Number(process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 5)
  const signature=process.argv.includes('--signature')
  const exploring=process.argv.includes('--explore')
  for (const eclipse of [false,true]) for (const party of [...roles.map(r=>[r]),['Guardian','Arcane'],['Nature','Trickster']]) {
    let wins=0,stalled=0,levels=0,rounds=0,passed=0,floors=0,fights=0
    let engagements=0,unhurt=0,warnings=0
    let damage=0,healing=0,tonics=0,earlyFights=0,earlyUnhurt=0,clears=0
    for (let seed=0;seed<count;seed++) {
      const result=play(party,seed,eclipse,signature,exploring)
      const {d,passes,battles}=result
      damage+=result.early.damage
      healing+=result.early.healing
      tonics+=result.early.tonics
      earlyFights+=result.early.engagements
      earlyUnhurt+=result.early.unhurt
      if (d.floor>6) clears++
      engagements+=result.engagements
      unhurt+=result.unhurt
      warnings+=result.warnings
      if (d.phase==='won') { wins++; levels+=d.hero.level; rounds+=d.round }
      else if (d.phase!=='lost') {
        if (!stalled) console.log('Stalled',seed,d.floor,d.hero.at,JSON.parse(d.save()).commands.slice(-4))
        stalled++
      }
      floors+=d.floor
      fights+=battles
      passed+=passes
    }
    const percent=n=>Math.round(n*100/(engagements||1))
    console.log(eclipse?'Eclipse':'Standard',party.join('+'),`${wins}/${count} wins, ${stalled} stalled, ${passed} passes, ${(fights/floors).toFixed(1)} fights/floor, ${percent(unhurt)}% unhurt, ${percent(warnings)}% telegraphed, avg win Lv ${(levels/(wins||1)).toFixed(1)}, ${Math.round(rounds/(wins||1))} rounds`)
    console.log(`  Floors 1–6: ${clears}/${count} cleared, ${(damage/count).toFixed(1)} damage, ${(healing/count).toFixed(1)} healed, ${(tonics/count).toFixed(1)} tonics, ${Math.round(earlyUnhurt*100/(earlyFights||1))}% unhurt`)
  }
}
