// Deterministic balance smoke test. The bot knows the route to the objective but
// must explore, fight, spend resources and level up through ordinary commands.
import { Dungeon, distance, steps, gear, supplyLimit } from '../src/dungeon.ts'
import { roles } from '../src/classes.ts'
import { pathToFileURL } from 'node:url'

const builds = {
  Arcane: ['fireball','meteor','chain','bolt','frost','manaShield'],
  Guardian: ['hammer','cleave','quake','kick','taunt','counter'],
  Trickster: ['stab','knives','ambush','stealth','blink','decoy'],
  Nature: ['bloom','swarm','roots','thornbolt','bunny','briars'],
}
function best(options,priority) {
  const score=value=>priority.includes(value)?priority.indexOf(value):100
  return options.map((v,i)=>[i,score(v)]).sort((a,b)=>a[1]-b[1])[0]?.[0]
}
function reward(d) {
  const p=d.heroes[d.pupil], order=builds[p.role]
  switch(d.phase) {
    case 'event': return ['choose',1]
    case 'shop': return ['choose',d.coins>=5 && d.bag.tonic<supplyLimit?0:3]
    case 'chest': {
      const preference=['fang','mail','shell','plate','thorn','wand','rose','helm','thunder','velvet','boots','laurel']
      const i=best(d.offers,preference), item=d.offers[i], old=d.hero[gear[item].slot]
      return ['choose',old && best([item,old],preference)===1 ? 2 : i]
    }
    case 'blessing': return ['choose',best(d.choices,['harvest','hoof','picnic','spark','heart','flask','feast','well','grace','winter','focus'])]
    case 'path': return ['choose',p.role==='Nature'?1:0]
    case 'mutation': return ['choose',best(d.mutationChoices,['spring','shellshock','shadow','echo','friends','unstable','lucky','tempest','petals','blood','tiny','glass'])]
    case 'upgrade': {
      // Keep an attack available after the bonus (Roots or Stealth).
      const main=['stab','knives','thornbolt'].includes(d.lessons[0].spell)
      return ['choose',best(d.lessons.map(l=>l.upgrade),main?['thrift','reach']:['swift','twin','free','thrift'])]
    }
    case 'replace': {
      const index=p.skills.findIndex(s=>!order.slice(0,4).includes(s))
      return ['choose',index<0?4:index]
    }
    case 'learn': {
      if (p.points) return ['train',d.pupil,p.level%3===0?3:['Arcane','Nature'].includes(p.role)?1:0]
      const i=best(d.lessons.map(l=>l.spell),order)
      return ['choose',i!==undefined && order.includes(d.lessons[i].spell)?i:d.lessons.length]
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
export function plan(d) {
  if(d.phase!=='play') return reward(d)
  const p=d.hero, here=p.at
  const can=(s,at)=>p.skills.includes(s) && d.affordable(s) && (!d.isBonus(s)||d.bonus) && d.targets(s).includes(at)
  if (p.hp<=p.max-8 && d.bonus && d.bag.tonic) return ['use','tonic']
  if (p.hp<=p.max-7 && can('bloom',here)) return ['cast','bloom',here]
  const foes=d.monsters.filter(m=>d.visible.has(m.at)).sort((a,b)=>distance(here,a.at)-distance(here,b.at))
  const danger=id=>d.eclipseTiles.has(id) || d.monsters.some(m=>m.warning.includes(id)) || d.arrows.some(a=>a.route.slice(0,3).includes(id)) ||
    ['fire','poison'].includes(d.fields.get(id)?.kind)
  if (d.fighting || foes.some(m=>distance(here,m.at)<=6)) {
    const m=foes.find(f=>distance(here,f.at)===1 || d.route(f.at).length || can('bolt',f.at) || can('thornbolt',f.at)) ?? foes[0]
    if (d.moves && d.rifts.size) {
      const seal=[...d.rifts].filter(id=>!danger(id) && d.route(id).includes(id))
        .sort((a,b)=>distance(here,a)-distance(here,b))[0]
      if (seal!==undefined) {
        if (d.bonus && foes.some(f=>d.threatens(f))) return ['disengage']
        return ['move',seal]
      }
    }
    if (d.moves && danger(here)) {
      const id=steps.map(s=>here+s).find(id=>d.free(id)&&!danger(id)&&d.visible.has(id))
      if (id!==undefined) return ['move',id]
    }
    if (!m) return ['guard']
    const down=d.heroes.find(h=>!h.hp)
    if (down && distance(down.at,here)===1 && (!down.rescued || d.moves)) return ['move',down.at]
    if (down && d.moves && d.route(down.at).length) return ['move',down.at]
    const gap=distance(m.at,here)
    if (foes.length>1 && d.bag.bomb && d.bombTargets().includes(m.at)) return ['use','bomb']
    if (gap<=5 && !p.stealth && can('stealth',here) && (gap<=d.moves+1 || can('knives',m.at))) return ['cast','stealth',here]
    if (gap<=2 && can('taunt',here) && (p.mp>=3 || !p.skills.includes('kick'))) return ['cast','taunt',here]
    if (gap===1 && d.preview(m)>=m.hp) return ['move',m.at]
    if (p.role==='Nature' && gap<=6) {
      if (p.mp>=4 && !m.root && d.isBonus('roots') && can('roots',m.at)) return ['cast','roots',m.at]
      const summon=p.skills.includes('swarm')?'swarm':'bunny'
      if (p.skills.includes(summon) && p.mp>=d.cost(summon) && (!d.isBonus(summon)||d.bonus) &&
          ![...d.fields.values()].some(f=>f.kind==='bunny') && (foes.length>1 || m.hp>10)) {
        const spot=d.targets(summon).filter(id=>distance(id,m.at)<=2 && d.line(id,m.at)).sort((a,b)=>distance(a,m.at)-distance(b,m.at))[0]
        if (spot!==undefined) return ['cast',summon,spot]
      }
    }
    for (const s of ['kick','stab','meteor','fireball','chain','hammer','bolt','knives','thornbolt','frost']) {
      if (can(s,m.at)) return ['cast',s,m.at]
    }
    if (p.mp<2 && d.bag.mana && d.bonus) return ['use','mana']
    if (gap===1 && d.preview(m)>0) return ['move',m.at]
    const route=d.route(m.at)
    if (d.moves && gap>1 && route.length && (distance(route.at(-1),m.at)<gap || d.line(route.at(-1),m.at))) return ['move',m.at]
    if (gap>1) {
      // Aim beside a foe if cover or range rules out a direct cast.
      for (const s of ['meteor','fireball','knives','frost']) {
        if (!p.skills.includes(s) || !d.affordable(s) || d.isBonus(s) && !d.bonus) continue
        const target=d.targets(s).find(id=>distance(id,m.at)<=4 && d.area(s,id).includes(m.at))
        if (target!==undefined) return ['cast',s,target]
      }
      const barrel=d.targets('bolt').find(id=>d.terrain.get(id)==='barrel' && distance(m.at,id)<gap)
      if (barrel!==undefined && can('bolt',barrel)) return ['cast','bolt',barrel]
      if (barrel!==undefined && distance(here,barrel)===1) return ['move',barrel]
      const closer=steps.map(s=>here+s).find(id=>d.free(id)&&d.visible.has(id)&&distance(id,m.at)<gap && d.line(id,m.at))
      if (d.moves && closer!==undefined) return ['move',closer]
      if (d.moves && !route.length) {
        const approach=[...d.visible].filter(id=>d.free(id) && distance(id,m.at)<gap && d.route(id).includes(id))
          .sort((a,b)=>distance(a,m.at)-distance(b,m.at))[0]
        if (approach!==undefined) return ['move',approach]
      }
    }
    if (d.moves && gap===1 && !d.preview(m)) {
      const id=steps.map(s=>m.at+s).find(id=>d.free(id) && d.route(id).length)
      if(id!==undefined) return ['move',id]
    }
    return ['guard']
  }
  const targets=[]
  for (const [id,k] of d.loot) {
    if (!d.visible.has(id) || !d.route(id).includes(id)) continue
    if (['chest','vault','tonic','rescue','shrine'].includes(k) && d.route(id).length<=6 ||
       k==='spring' && p.hp<p.max-5 && d.route(id).length<8) targets.push(id)
  }
  targets.push(d.hasKey?d.exit:d.boss?d.monsters.find(m=>m.boss)?.at:[...d.loot].find(e=>e[1]==='key')?.[0])
  for(const target of targets) {
    const cmd=navigate(d,here,target)
    if (cmd) return cmd
  }
  return ['end']
}
export function play(party,seed,eclipse=false) {
  const d=new Dungeon(party.length===2,seed,false,eclipse,party)
  let passes=0, battles=0
  for (let i=0;i<2200 && !['won','lost'].includes(d.phase);i++) {
    const cmd=plan(d), combat=d.fighting
    if (cmd[0]==='end') passes++
    if (!d.command(cmd)) throw Error([seed,party,eclipse,d.floor,d.phase,d.hero.at,cmd].join(' '))
    if (!combat && d.fighting) battles++
    if (d.heroes.some(p=>p.skills.length>4 || new Set(p.skills).size!==p.skills.length)) throw Error('Invalid skills')
  }
  return {d,passes,battles}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const count=Number(process.argv[2] || 5)
  for (const eclipse of [false,true]) for (const party of [...roles.map(r=>[r]),['Guardian','Arcane'],['Nature','Trickster']]) {
    let wins=0,stalled=0,levels=0,rounds=0,passed=0,floors=0,fights=0
    for (let seed=0;seed<count;seed++) {
      const {d,passes,battles}=play(party,seed,eclipse)
      if (d.phase==='won') { wins++; levels+=d.hero.level; rounds+=d.round }
      else if (d.phase!=='lost') {
        if (!stalled) console.log('Stalled',seed,d.floor,d.hero.at,JSON.parse(d.save()).commands.slice(-4))
        stalled++
      }
      floors+=d.floor
      fights+=battles
      passed+=passes
    }
    console.log(eclipse?'Eclipse':'Standard',party.join('+'),`${wins}/${count} wins, ${stalled} stalled, ${passed} passes, ${(fights/floors).toFixed(1)} fights/floor, avg win Lv ${(levels/(wins||1)).toFixed(1)}, ${Math.round(rounds/(wins||1))} rounds`)
  }
}
