import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Dungeon, cols, rows, steps, xOf, yOf, distance, spells, floors, xpNeeded, gear, rarity, gearPrice, retrainPrice } from '../src/dungeon.ts'
import { availableTalents, classes, roles, talents, talentSkills, inactiveTalents, growth, tree, pathSkills, pathSkill, perks, recharge } from '../src/classes.ts'
import { branches } from '../src/skills.ts'
import { killXP } from '../src/monsters.ts'

const square = (x,y) => y * cols + x
const center = square(8,6)
function arena(coop = false,party=[]) {
  const d = new Dungeon(coop,17,false,false,party)
  d.loot.clear()
  d.monsters = []
  d.terrain.clear()
  d.explored.clear()
  d.tiles = new Set()
  for (let x=1;x<cols-1;x++) for (let y=1;y<rows-1;y++) d.tiles.add(square(x,y))
  d.heroes.forEach((p,i) => p.at = center + i)
  d.exit = square(16,10)
  d.look()
  return d
}
function add(d, kind, at, hp) {
  const m = d.spawn(kind,at)
  if (hp) m.hp=m.max=hp
  d.look()
  return m
}
function descend(d) {
  d.monsters = []
  d.hasKey = true
  d.hero.at = d.exit - 1
  d.look()
  assert.ok(d.move(d.exit))
  assert.equal(d.phase, 'blessing')
  assert.equal(new Set(d.choices).size, 3)
  assert.ok(d.choices.every(id => !d.blessings.has(id)))
  assert.ok(d.choose(0))
}

test('each class grows automatically and cannot spend points manually',()=>{
  for (const role of roles) {
    const d=arena(false,[role]),p=d.hero
    const {hp,mp,stat}=growth[role]
    const stats=[...p.stats], {capacity,max}=p
    stats[stat]++
    p.xp=xpNeeded(p)
    d.end()
    assert.deepEqual(p.stats,stats)
    assert.deepEqual([p.hp,p.max,p.mp,p.capacity],[max+hp,max+hp,capacity+mp,capacity+mp])
    assert.ok(!d.command(['train',0,0]))
    assert.equal(d.phase,'learn')
  }
})

for (const coop of [false,true]) test(`generated ${coop ? 'co-op' : 'solo'} floors are connected and winnable`, () => {
  const maps = new Set()
  for (let seed=0;seed<80;seed++) {
    const d = new Dungeon(coop,seed,false,seed%2===0)
    for (let floor=1;floor<=15;floor++) {
      assert.equal(d.floor, floor)
      assert.equal(d.loot.get(d.hero.at-2-cols),floor%3===1?'chest':undefined)
      maps.add([...d.tiles].join())
      const seen = new Set([d.hero.at])
      for (const at of seen) {
        assert.ok(xOf(at)>0 && xOf(at)<cols-1 && yOf(at)>0 && yOf(at)<rows-1)
        for (const step of steps) {
          if (d.walkable(at+step) && at+step !== d.exit) seen.add(at+step)
        }
      }
      assert.ok(d.final || steps.some(s=>seen.has(d.exit+s)))
      assert.ok(steps.some(s=>seen.has(d.crack+s)))
      assert.ok(d.explored.size<d.tiles.size/2)
      const occupied = [...d.heroes,...d.monsters].map(actor => actor.at).concat([...d.loot.keys()])
      assert.equal(new Set(occupied).size, occupied.length)
      for (const at of occupied) assert.ok(seen.has(at),`unreachable ${at} on ${seed}:${floor}`)
      for (const at of d.tiles) if (at!==d.exit && d.walkable(at)) assert.ok(seen.has(at))
      assert.ok(!d.tiles.has(d.crack))
      assert.ok(d.secret.every(id=>!d.tiles.has(id)))
      assert.equal(!!d.boss,floor%3===0)
      assert.ok(d.rooms.size>=9 && d.rooms.size<=12)
      assert.ok(d.signs.size>=2*(d.rooms.size-1))
      for (const [id,sign] of d.signs) {
        assert.ok(!d.terrain.has(id) && !d.loot.has(id))
        assert.equal(sign.path[0],id+sign.direction)
        assert.ok(sign.path.every((at,i)=>seen.has(at)&&steps.includes(at-(i ? sign.path[i-1] : id))))
        assert.equal(d.signs.get(sign.path.at(-1)).path.at(-1),id)
      }
      assert.equal([...d.loot.values()].filter(item => item === 'key').length, Number(!d.boss))
      assert.equal(d.monsters.filter(m=>m.boss).length, Number(!!d.boss))
      assert.equal(d.monsters.filter(m => m.kind === 'dragon').length, Number(d.final))
      assert.equal(d.fighting,false)
      if (!d.final) descend(d)
    }
  }
  assert.equal(maps.size,1200)
})

test('diagonal spawn sight uses the same radius as monster detection',()=>{
  const d=new Dungeon(true,599,false,true)
  d.floor=15
  d.generate()
  assert.ok(!d.fighting)
  assert.ok(d.monsters.every(m=>!d.visible.has(m.at)))
})
test('gold arrows guide every room to the gate without a loop or a map reveal',()=>{
  for (let seed=0;seed<120;seed++) {
    const d=new Dungeon(false,seed)
    const key=[...d.loot].find(([,item])=>item==='key')[0]
    const hints=[...d.signs.keys()].filter(at=>d.prizeAt(at)==='key')
    assert.ok(hints.length>0)
    assert.equal(d.guideSigns.size,0)
    d.hero.at=key
    const before=d.explored.size
    d.collect()
    assert.ok(d.explored.has(d.exit))
    assert.ok(d.explored.size<=before+1)
    assert.ok(hints.every(at=>d.prizeAt(at)!=='key'))
    const route=new Map()
    for (const at of d.guideSigns) {
      const sign=d.signs.get(at)
      route.set(d.signs.get(sign.path.at(-1)).destination,sign.destination)
    }
    assert.equal(route.size,d.rooms.size-1)
    for (const room of d.rooms.keys()) {
      let here=room
      for (let n=0;n<d.rooms.size && here!==d.exit;n++) here=route.get(here)
      assert.equal(here,d.exit)
    }
  }
})
test('shrines, exploration and Stargazer guide the party before a key or guardian',()=>{
  for (const floor of [1,3,15]) {
    const d=new Dungeon(false,11)
    d.floor=floor
    d.generate()
    const before=new Set(d.explored)
    const start=d.hero.at
    assert.equal(d.guideSigns.size,0)
    const rooms=[...d.rooms.keys()].slice(0,5)
    for (const at of rooms) d.explored.add(at)
    d.look()
    assert.equal(d.guideSigns.size,d.rooms.size-1)
    const guide=[...d.guideSigns]
    d.generate()
    d.loot.set(start,'shrine')
    d.collect()
    assert.deepEqual(d.explored,before)
    assert.deepEqual([...d.guideSigns],guide)
    d.blessings.add('compass')
    d.generate()
    assert.deepEqual([...d.guideSigns],guide)
    if (d.boss) assert.equal(d.guardianSight,d.monsters.find(m=>m.boss).at)
    assert.ok(!d.explored.has(-1))
  }
})

test('the guardian marker follows on mapped tiles and stops at the fog',()=>{
  const d=arena()
  const m=d.spawn('spider',center+4,true)
  d.look()
  assert.equal(d.guardianSight,center+4)
  d.hero.at=center+15
  m.at=center+2
  d.look()
  assert.equal(d.guardianSight,center+2)
  m.at=center+12*cols
  d.look()
  assert.equal(d.guardianSight,center+2)
  assert.ok(!d.explored.has(m.at))
  m.at=center+3
  d.hero.at=center
  d.look()
  assert.equal(d.guardianSight,center+3)
  d.hit(m,1000,d.hero)
  assert.equal(d.guardianSight,undefined)
})
test('a pack can approach a visible pony even when a partner holds the passage',()=>{
  const d=arena(true)
  const [a,b]=d.heroes
  d.tiles=new Set(Array.from({length:7},(_,i)=>center+i))
  const m=add(d,'jelly',center+6)
  a.taunt=true
  d.end()
  d.end()
  assert.equal(m.at,center+5)
  assert.equal(b.at,center+1)
})

test('map passage shortcuts stop at the edge of known ground and reveal new tiles',()=>{
  for (let seed=0;seed<30;seed++) {
    const d=new Dungeon(false,seed)
    const paths=d.passages()
    assert.ok(paths.length)
    const known=d.explored.size
    assert.ok(paths.every(p=>d.explored.has(p.at) && d.route(p.at).length))
    assert.ok(d.move(paths[0].at))
    assert.ok(d.explored.size>known)
  }
})

test('a resting partner cannot block the only route through a passage',()=>{
  const d=arena(true)
  d.tiles=new Set(Array.from({length:7},(_,i)=>center+i))
  const partner=d.heroes[1]
  partner.hp=0
  partner.rescued=true
  add(d,'jelly',center+6)
  for (let i=1;i<=3;i++) {
    assert.ok(d.move(center+3))
    assert.equal(d.hero.at,center+i)
  }
  assert.equal(d.hero.at,center+3)
  assert.equal(partner.at,center)
  assert.equal(partner.hp,0)
})
test('clicking an explored crack approaches the wall and opens it once',()=>{
  const d=arena()
  const wall=d.crack=center+4
  d.tiles.delete(wall)
  d.secret=[wall+1,wall+2,wall+cols]
  d.look()
  assert.equal(d.crack,wall)
  assert.ok(d.move(wall))
  assert.equal(d.hero.at,wall-1)
  assert.equal(d.coins,5)
  assert.equal(d.crack,-1)
  assert.ok(d.move(wall))
  assert.equal(d.coins,5)
})

test('walking takes a short detour around spikes, but honors a direct tap and protective shoes',()=>{
  const d=arena()
  const trap=center+1
  d.terrain.set(trap,'trap')
  assert.equal(d.route(center+2).length,4)
  assert.ok(!d.route(center+2).includes(trap))
  assert.deepEqual(d.route(trap),[trap])
  d.hero.shoes='slippers'
  assert.deepEqual(d.route(center+2),[trap,center+2])
  d.hero.shoes=undefined
  d.tiles=new Set([center,trap,center+2])
  assert.deepEqual(d.route(center+2),[trap])
})

test('movement previews include reactions and the enemy phase without changing either pony',()=>{
  for (const coop of [false,true]) {
    const d=arena(coop)
    d.hero.dodge=2
    const attacker=add(d,'jelly',center-1)
    const archer=add(d,'archer',center+cols*4)
    archer.warning=[center+cols*3,center+cols*2,center+cols,center]
    const before=structuredClone({...d})
    const preview=d.previewMove(center+cols)
    assert.deepEqual({...d},before)
    assert.equal(preview.at,center+cols)
    const hp=d.hero.hp-Math.ceil(attacker.damage/2)
    assert.equal(preview.hp,coop ? hp : hp-archer.damage)
    assert.equal(preview.after,hp-archer.damage)
    assert.ok(d.move(center+cols))
    assert.equal(d.heroes[0].hp,preview.hp)
    if (coop) d.end()
    assert.equal(d.heroes[0].hp,preview.after)
  }
})

test('target previews show the response to the spell and let the other pony pass once',()=>{
  for (const coop of [false,true]) for (const spell of ['bolt','frost']) {
    const d=arena(coop,['Arcane','Guardian'])
    const sentry=add(d,'sentry',center+3,40)
    sentry.warning=[center,center+1]
    const before=structuredClone({...d})
    const preview=d.aimPreview(spell,sentry.at,true)
    assert.deepEqual({...d},before)
    assert.deepEqual(preview.losses,d.heroes.map(()=>0))
    assert.equal(preview.after[0].hp,d.hero.hp-(spell==='bolt'?sentry.damage:0))
    assert.equal(preview.after[0].mp,d.hero.mp-d.cost(spell)-Number(spell==='bolt'))
    assert.ok(d.cast(spell,sentry.at))
    if (coop) d.end()
    assert.equal(d.round,before.round+1)
    assert.deepEqual(preview.after,d.heroes.map(({hp,mp})=>({hp,mp})))
  }
})

test('impact effects only identify enemies in sight',()=>{
  const d=arena()
  const m=add(d,'sentry',center+4)
  m.warning=[center]
  d.end()
  assert.ok(d.effects.some(f=>f.at===center && f.impact==='sentry' && f.from===m.at))
  d.effects=[]
  d.visible.delete(m.at)
  d.effect(center,'','#ff809e',m.at,undefined,m.kind)
  assert.equal(d.effects.length,1)
  assert.equal(d.effects[0].from,undefined)
  assert.equal(d.effects[0].impact,undefined)
})

test('replaying a seed preserves floors even when different chests are opened', () => {
  const a = new Dungeon(false,1234), b = new Dungeon(false,1234)
  assert.deepEqual(a,b)
  a.loot.set(a.hero.at+1,'chest')
  assert.ok(a.move(a.hero.at+1))
  a.choose(0)
  descend(a)
  descend(b)
  assert.deepEqual(a.tiles,b.tiles)
  assert.deepEqual(a.monsters,b.monsters)
  assert.deepEqual(a.loot,b.loot)
})

test('a saved co-op game restores the current turn and pending treasure choice', () => {
  const d = new Dungeon(true,82,false,true,['Trickster','Nature'])
  const chest = [...d.loot].find(([id,k]) => k === 'chest' && d.targets('blink').includes(id))[0]
  assert.equal(d.command(['move',-1]),false)
  assert.ok(d.command(['cast','blink',chest]))
  const restored = Dungeon.restore(d.save())
  assert.equal(restored.phase,'chest')
  assert.deepEqual(restored.offers,d.offers)
  assert.ok(d.command(['choose',1]))
  assert.ok(restored.command(['choose',1]))
  assert.equal(restored.active,0)
  assert.equal(restored.eclipse,true)
  assert.ok(restored.command(['end']))
  assert.ok(d.command(['end']))
  assert.equal(d.active,1)
  assert.deepEqual(restored,d)
  assert.equal(Dungeon.restore(restored.save()).round,d.round)
  assert.throws(() => Dungeon.restore('{"seed":4,"commands":[["move",-1]]}'))
})

test('invalid actions are free; strides stop at loot and when a monster wakes', () => {
  const d = arena()
  assert.equal(d.move(-1),false)
  assert.equal(d.use('tonic'),false)
  assert.equal(d.use('bomb'),false)
  assert.equal(d.cast('bolt',center+1),false)
  assert.equal(d.cast('blink',center+5),false)
  assert.equal(d.round,1)
  assert.equal(d.hero.mp,9)
  d.loot.set(center+1,'mana')
  d.move(center+5)
  assert.equal(d.hero.at,center+1)
  assert.equal(d.bag.mana,2)
  const foe = add(d,'jelly',center+9)
  assert.equal(d.fighting,false)
  d.move(center+5)
  assert.equal(foe.at,center+8)
  assert.equal(d.hero.at,center+2)
  assert.equal(d.fighting,true)
  assert.equal(d.round,3)
})

test('walks pass a partner in exploration and never cut through a blocked tile', () => {
  const d = arena(true)
  d.move(center+3)
  assert.equal(d.hero.at,center+3)
  assert.ok(d.heroes[1].at!==d.hero.at)
  d.exit = center+2
  d.heroes[1].at=center+1
  d.end()
  const path = d.route(center+4)
  assert.ok(!path.includes(d.exit))
  assert.equal(d.move(d.exit),false)
  assert.equal(d.active,1)
})

test('the co-op follower catches up across grass and treasure without taking the loot',()=>{
  const d=arena(true), friend=d.heroes[1]
  friend.at=center-6
  d.tiles=new Set(Array.from({length:14},(_,i)=>center-6+i))
  d.terrain.set(center-5,'grass')
  d.loot.set(center-4,'chest')
  d.look()
  d.move(center+5)
  assert.equal(d.hero.at,center+5)
  assert.ok(friend.at>=center+3 && friend.at<d.hero.at)
  assert.equal(d.loot.get(center-4),'chest')
  assert.equal(d.phase,'play')
})

test('both players act before monsters, alternate attacks get +2 and guard covers a friend', () => {
  const d = arena(true)
  const [a,b] = d.heroes
  const ram = add(d,'ram',center+3,18)
  d.cast('bolt',ram.at)
  assert.equal(d.active,1)
  assert.equal(d.round,1)
  assert.deepEqual(ram.warning,[])
  d.cast('bolt',ram.at)
  assert.equal(ram.hp,8)
  assert.ok(ram.warning.includes(a.at))
  assert.equal(d.round,2)
  assert.equal(d.active,0)
  d.guard()
  assert.equal(b.guard,2)
  d.cast('bolt',ram.at)
  assert.deepEqual([a.hp,b.hp],[15,15])
  assert.equal(b.guard,0)
  assert.equal(d.round,3)
})

test('co-op supports swapping, reviving once per floor, and continuing alone', () => {
  const d = arena(true)
  const [a,b] = d.heroes
  d.move(b.at)
  assert.deepEqual([a.at,b.at],[center+1,center])
  a.hp=1
  add(d,'jelly',a.at+1)
  d.guard()
  assert.equal(a.hp,1)
  d.guard()
  assert.equal(a.hp,1)
  d.move(a.at+1)
  d.end()
  assert.equal(a.hp,0)
  assert.equal(d.hero,b)
  d.monsters=[]
  d.move(a.at)
  assert.equal(a.hp,7)
  d.end()
  assert.equal(d.hero,a)
  a.hp=1
  add(d,'jelly',a.at+1)
  d.move(a.at+1)
  d.end()
  d.monsters=[]
  d.move(a.at)
  assert.equal(a.hp,0)
  assert.equal(d.hero,b)
  descend(d)
  assert.equal(a.rescued,false)
  assert.ok(a.hp>0)
})

test('bat flies twice, spore telegraph can be dodged, frost cancels attacks and freezes a group', () => {
  const d = arena()
  const bat = add(d,'bat',center+5)
  const cap = add(d,'cap',center-3)
  d.guard()
  assert.equal(bat.at,center+3)
  assert.ok(cap.warning.includes(center))
  d.hero.mp=5
  d.move(center+cols)
  d.end()
  assert.equal(d.hero.hp,18)
  assert.equal(d.hero.mp,6)
  assert.equal(cap.warning.length,0)
  bat.at=cap.at+1
  cap.warning=[d.hero.at]
  d.cast('frost',cap.at)
  assert.equal(cap.hp,4)
  assert.equal(bat.hp,2)
  assert.equal(bat.at,cap.at+1)
  assert.equal(cap.warning.length,0)
  assert.equal(d.hero.hp,18)
  assert.equal(d.hero.mp,2)
  assert.equal(d.cast('frost',cap.at),false)
})

test('wisps heal injured monsters but cannot heal on consecutive turns', () => {
  const d = arena()
  const foe = add(d,'jelly',center+2,10)
  add(d,'wisp',center+3)
  foe.hp=1
  d.guard()
  assert.equal(foe.hp,4)
  d.guard()
  assert.equal(foe.hp,4)
})

test('blink collects gear and chests pause enemy actions until a selection', () => {
  const d = arena()
  d.hero.skills.push('blink')
  const m = add(d,'jelly',center+4)
  d.loot.set(center+2,'chest')
  assert.ok(d.cast('blink',center+2))
  assert.equal(d.phase,'chest')
  assert.equal(d.hero.mp,7)
  assert.equal(d.guard(),false)
  assert.equal(m.at,center+4)
  assert.equal(new Set(d.offers).size,2)
  d.offers=['rose','fang']
  d.choose(0)
  assert.equal(d.attack,5)
  assert.equal(d.round,2)
  assert.equal(m.at,center+3)
  d.spare.push('wand')
  d.equip(0)
  assert.equal(d.magic,2)
  assert.deepEqual(d.spare,['rose'])
  assert.equal(d.round,3)
  assert.equal(d.hero.hp,16)
  d.cast('bolt',m.at)
  assert.equal(d.kills,1)
})

test('equipment and blessings modify hits, costs, guard and area effects', () => {
  const d = arena()
  const p = d.hero
  p.skills.push('blink')
  p.charm='gem'
  assert.equal(d.cost('frost'),3)
  p.weapon='bell'
  const a=add(d,'jelly',center+1,20), b=add(d,'bat',center+2,15)
  d.cast('bolt',a.at)
  assert.equal(a.hp,16)
  assert.equal(b.hp,12)
  d.monsters=[a]
  p.charm='thorn'
  d.blessings.add('focus')
  d.guard()
  assert.equal(a.hp,13)
  assert.equal(p.mp,9)
  p.hp=8
  p.weapon='fang'
  p.charm='shell'
  d.move(a.at)
  assert.equal(p.hp,8)
  d.blessings.add('comet')
  p.charm='feather'
  assert.equal(d.cost('blink'),1)
  d.cast('blink',a.at+cols)
  assert.equal(a.hp,7)
})

test('a chest can equip a compatible partner without transferring the turn',()=>{
  const d=new Dungeon(true,1,false,false,['Arcane','Guardian'])
  assert.ok(!d.command(['give',0]))
  assert.ok(d.command(['move',d.hero.at-2-cols]))
  assert.equal(d.phase,'chest')
  const first=d.offers[0]
  d.offers[0]='wand'
  assert.ok(!d.command(['give',0]))
  d.offers[0]=first
  assert.ok(!d.command(['give',2]))
  const item=d.offers[1], slot=gear[item].slot
  assert.ok(d.command(['give',1]))
  assert.equal(d.heroes[1][slot],item)
  assert.equal(d.active,0)
  assert.ok(!d.hero[slot])
  assert.ok(!d.command(['give',1]))
  assert.deepEqual(Dungeon.restore(d.save()),d)
  const solo=new Dungeon(false,1)
  assert.ok(solo.command(['move',solo.hero.at-2-cols]))
  assert.ok(!solo.command(['give',0]))
})

test('each co-op chest has a wearable alternative for the other class',()=>{
  for (const first of roles) for (const second of roles) {
    const d=arena(true,[first,second])
    const partner=d.heroes[1]
    Object.assign(partner,{head:'helm',weapon:'rose',charm:'shell',armor:'mail',shoes:'boots'})
    for (let i=0;i<24;i++) {
      d.chest(i%2===0)
      assert.ok(d.canGive(1))
      assert.notEqual(d.offers[0],d.offers[1])
      assert.ok(d.offers.every(d.suitable(d.hero)))
      if (i%2===0) assert.equal(rarity(d.offers[0]),'Legendary')
    }
  }
})

test('party inventory is shared, potions are capped, and bombs respect walls', () => {
  const d=arena(true)
  const [a,b]=d.heroes
  a.hp=13
  b.mp=1
  d.use('tonic')
  assert.equal(a.hp,18)
  assert.equal(d.bag.tonic,1)
  d.end()
  d.use('mana')
  assert.equal(b.mp,9)
  assert.equal(d.bag.mana,0)
  d.end()
  const hidden=add(d,'jelly',center-4)
  d.tiles.delete(center-2)
  add(d,'bat',center+2)
  d.use('bomb')
  assert.deepEqual(d.monsters,[hidden])
  assert.equal(hidden.hp,hidden.max)
  assert.equal(d.bag.bomb,0)
})

test('either pony can take the party through the gate; blessings persist', () => {
  const d = arena(true)
  d.exit=center+2
  d.loot.set(center-1,'key')
  d.move(center-1)
  assert.ok(d.hasKey)
  d.end()
  d.move(d.exit)
  assert.equal(d.phase,'blessing')
  d.choices=['heart','hoof','spark']
  d.choose(0)
  assert.equal(d.floor,2)
  assert.equal(d.active,0)
  assert.ok(d.heroes.every(p => p.max===22 && p.hp===22))
  assert.equal(d.hasKey,false)
  descend(d)
  assert.ok(d.blessings.has('heart'))
})

test('the boss summons bats at half health; victory and defeat stop turns', () => {
  const d=arena()
  d.floor=floors.length
  const boss=add(d,'dragon',center+1)
  boss.hp=18
  d.cast('bolt',boss.at)
  assert.equal(d.monsters.filter(m=>m.kind==='bat').length,2)
  d.guard()
  assert.ok(boss.warning.includes(center))
  boss.hp=1
  d.move(boss.at)
  assert.equal(d.phase,'won')
  assert.equal(d.guard(),false)
  const lost=arena()
  lost.hero.hp=1
  add(lost,'jelly',center-1)
  lost.move(center-1)
  assert.equal(lost.phase,'lost')
  assert.equal(lost.use('tonic'),false)
})

test('guardian attacks stay on marked tiles and change the arena',()=>{
  const open=kind=>{
    const d=arena()
    const m=d.spawn(kind,center+5,true)
    d.look()
    assert.ok(m.warning.includes(center))
    assert.equal(d.hero.hp,d.hero.max)
    assert.equal(d.round,1)
    return {d,m}
  }
  for (const kind of ['spider','queen','dragon']) {
    const {d,m}=open(kind)
    assert.ok(!m.warning.includes(center+cols))
    const before=d.save()
    assert.deepEqual(d.forecast().health,[d.hero.hp-m.damage])
    assert.equal(d.save(),before)
    d.move(center+cols)
    assert.equal(d.hero.hp,d.hero.max)
    if (kind==='spider') assert.equal(d.terrain.get(center),'web')
    else assert.equal(d.fields.get(center).kind,kind==='dragon'?'fire':'poison')
  }
  const {d,m}=open('golem')
  d.terrain.set(center+cols,'ice')
  d.move(center-1)
  assert.equal(d.hero.hp,d.hero.max)
  assert.equal(m.charge,0)
  d.move(center-3)
  assert.equal(d.terrain.get(center+cols),'trap')
  assert.equal(d.hero.hp,d.hero.max)
})

test('the beetle rush can hit its own pack, and Frost cancels the rush',()=>{
  for (const interrupt of [false,true]) {
    const d=arena()
    const m=d.spawn('beetle',center+4,true)
    d.look()
    assert.deepEqual(m.warning,[center+3,center+2,center+1,center])
    const friend=add(d,'jelly',center+2,1)
    if (interrupt) {
      d.cast('frost',m.at)
      assert.equal(m.at,center+4)
      assert.equal(friend.hp,1)
      assert.deepEqual(m.warning,[])
    } else {
      d.move(center+cols)
      assert.equal(m.at,center)
      assert.equal(friend.hp,1-m.damage)
    }
    assert.equal(d.hero.hp,d.hero.max)
  }
})

test('a charging guardian crosses half health without losing its warning',()=>{
  const d=arena()
  const m=d.spawn('golem',center+5,true)
  d.look()
  const warning=[...m.warning], base=m.damage
  m.hp=Math.floor(m.max/2)
  d.end()
  assert.deepEqual(m.warning,warning)
  assert.ok(m.furious)
  assert.equal(m.damage,base+2)
  d.end()
  assert.equal(m.damage,base+2)
  assert.equal(d.hero.hp,d.hero.max-base-2)
})

test('walls, closed corners and radius mask enemies, paths and spell targeting; the party remembers terrain',()=>{
  const d=arena()
  assert.ok(d.visible.has(center+7))
  assert.ok(!d.visible.has(center+8))
  assert.deepEqual(d.route(center+8),[])
  d.tiles.delete(center+1)
  d.tiles.delete(center+cols)
  const foe=add(d,'bat',center+3)
  assert.ok(d.visible.has(center+1))
  assert.ok(!d.visible.has(center+cols+1))
  assert.ok(!d.visible.has(foe.at))
  assert.ok(d.explored.has(foe.at))
  assert.equal(d.cast('bolt',foe.at),false)
  assert.equal(d.cast('blink',center+2),false)
  const pair=arena(true)
  pair.tiles.delete(center+2)
  pair.heroes[1].at=center+5
  pair.look()
  assert.ok(pair.visible.has(center+6))
  assert.equal(pair.targets('blink').includes(center+3),false)
  pair.heroes[1].hp=0
  pair.look()
  assert.equal(pair.visible.has(center+6),false)
})

test('steps, item use and spells each spend exactly one turn',()=>{
  const d=arena()
  const foe=add(d,'jelly',center+5,20)
  d.hero.hp=5
  assert.ok(d.move(center+2))
  assert.equal(d.hero.at,center+1)
  assert.equal(foe.at,center+4)
  assert.equal(d.round,2)
  assert.ok(d.use('tonic'))
  assert.ok(!d.command(['dash']) && !d.use('mana'))
  assert.equal(d.hero.hp,14)
  assert.equal(foe.at,center+3)
  assert.equal(d.round,3)
  assert.ok(d.cast('bolt',foe.at))
  assert.equal(d.round,4)
  assert.equal(foe.at,center+2)
  assert.ok(d.use('mana'))
  assert.equal(d.round,5)
  assert.equal(d.hero.hp,12)
})

test('automatic dodge and freezing protect a retreat while a spent dodge risks a free hit',()=>{
  for (const action of ['walk','dodge','frost']) {
    const d=arena()
    add(d,'jelly',center+1)
    if (action!=='dodge') d.hero.dodge=3
    if (action==='frost') assert.ok(d.cast('frost',center+1))
    assert.ok(d.move(center-1))
    if (action==='dodge') assert.equal(d.hero.dodge,d.dodgeDelay()-1)
    assert.equal(d.hero.hp,action==='walk' ? 17 : 18)
  }
})

test('archers lock their line, reload and fire three tiles each round; walls and other monsters intercept',()=>{
  for (const obstacle of ['wall','friend','dodge','none']) {
    const d=arena()
    const a=add(d,'archer',center+7)
    d.end()
    assert.equal(a.warning.length,7)
    assert.equal(d.arrows.length,0)
    d.end()
    assert.equal(d.arrows[0].at,center+4)
    if (obstacle==='wall') d.field(center+2,'wall',2)
    const b=obstacle==='friend' ? add(d,'golem',center+2) : undefined
    if (obstacle==='dodge') d.move(center+cols)
    else d.end()
    assert.equal(a.warning.length,0)
    if (b) assert.equal(b.hp,b.max-a.damage)
    if (obstacle==='dodge' || obstacle==='none') assert.equal(d.arrows[0].at,center+1)
    else assert.equal(d.arrows.length,0)
    d.end()
    assert.equal(d.hero.hp,obstacle==='none' ? 13 : 18)
  }
})

test('XP waits for safety, then each pony independently chooses a class skill or upgrade',()=>{
  const d=arena(true,['Arcane','Guardian'])
  add(d,'archer',center+2,1)
  d.heroes.forEach(h=>h.xp=4)
  add(d,'jelly',center-1,1)
  d.move(center-1)
  assert.equal(d.phase,'play')
  assert.equal(d.hero.xp,7)
  d.move(center+2)
  assert.equal(d.phase,'learn')
  assert.ok(d.lessons.every(({spell})=>spells[spell].family==='Arcane'))
  const skill=d.lessons[0].spell
  assert.ok(!['meteor','bunny','swap','counter'].includes(skill))
  assert.equal(d.cast(skill,center),false)
  d.choose(0)
  assert.equal(d.pupil,1)
  assert.equal(d.phase,'learn')
  d.choose(d.lessons.findIndex(l=>l.spell==='kick'))
  assert.equal(d.phase,'upgrade')
  const upgrade=d.lessons[0]
  d.choose(0)
  assert.equal(d.heroes[1].upgrades[upgrade.spell],upgrade.upgrade)
  assert.ok(d.heroes[0].skills.includes(skill))
  assert.equal(d.round,2)
  assert.ok(d.heroes.every(p=>p.level===2))
  assert.equal(d.phase,'play')
})

test('every skill can be cast with a valid target and consumes the specified action',()=>{
  for (const [s,spec] of Object.entries(spells)) {
    const d=arena()
    const m=add(d,'archer',center+1,40)
    if (!d.hero.skills.includes(s)) {
      assert.equal(d.cast(s,m.at),false)
      const path=Object.keys(pathSkills).find(key=>pathSkills[key]===s)
      if (path) d.hero.path=path
      else d.hero.skills.push(s)
    }
    assert.ok(d.cast(s,d.targets(s)[0]),s)
    assert.equal(d.hero.mp,9-spec.cost,s)
    assert.equal(d.round,2,s)
  }
})

test('Frost creates a bridge, water conducts lightning and fire chains through webs and barrels',()=>{
  const d=arena()
  d.terrain.set(center+1,'water')
  d.terrain.set(center+2,'water')
  const a=add(d,'jelly',center+3,10)
  d.cast('bolt',center+1)
  assert.equal(a.hp,4)
  assert.ok(!d.walkable(center+1))
  d.cast('frost',center+1)
  assert.ok(d.walkable(center+1))
  const e=arena()
  e.hero.skills.push('fireball')
  const b=add(e,'jelly',center+6,10)
  for (const [i,t] of ['grass','web','barrel','barrel'].entries()) e.terrain.set(center+2+i,t)
  e.cast('fireball',center+2)
  assert.equal(b.hp,4)
  assert.equal(e.fields.get(center+3).kind,'fire')
  assert.ok(!e.terrain.has(center+5))
})

test('kicks trigger traps; beetles resist frontal hoof strikes; necromancers can be interrupted',()=>{
  const d=arena()
  const b=add(d,'beetle',center+1,18)
  b.face=-1
  d.move(b.at)
  assert.equal(b.hp,18)
  d.hero.skills.push('kick')
  d.terrain.set(center+3,'trap')
  d.cast('kick',b.at)
  assert.equal(b.hp,7)
  assert.equal(b.at,center+2) // Pushed onto spikes, then takes a step back.
  const e=arena()
  const n=add(e,'necromancer',center+3)
  add(e,'jelly',center+1,1)
  e.move(center+1)
  assert.deepEqual(n.warning,[center+1])
  e.cast('frost',n.at)
  assert.equal(e.monsters.length,1)
  e.end()
  e.end()
  assert.ok(e.monster(center+1).raised)
})

test('secret treasure, shrines and merchants reward exploration and check coin balances',()=>{
  const d=new Dungeon(false,5)
  d.monsters=[]
  d.hero.at=steps.map(s=>d.crack+s).find(id=>d.walkable(id))
  d.look()
  const wall=d.crack
  assert.ok(d.move(wall))
  assert.equal(d.coins,5)
  assert.ok(d.tiles.has(wall))
  assert.ok(d.loot.get(d.secret[0])==='chest')
  const e=arena()
  e.loot.set(center+1,'shrine')
  e.move(center+1)
  assert.equal(e.hero.xp,4)
  e.loot.set(center+2,'shop')
  e.move(center+2)
  assert.equal(e.choose(0),false)
  e.coins=5
  assert.ok(e.choose(0))
  assert.equal(e.coins,0)
  assert.equal(e.bag.tonic,2)
  assert.ok(e.choose(e.market.length))
})

test('refreshing in battle preserves sight, dodge recharge and the next player',async()=>{
  const {plan}=await import('../scripts/playtest.mjs')
  const d=new Dungeon(true,0)
  for(let i=0;!d.fighting && i<40;i++) assert.ok(d.command(plan(d)))
  const next=steps.map(s=>d.hero.at+s).find(id=>d.free(id)&&!d.terrain.has(id)&&!d.loot.has(id))
  assert.ok(d.command(['move',next]))
  const resumed=Dungeon.restore(d.save())
  assert.equal(resumed.heroes[0].dodge,resumed.dodgeDelay(resumed.heroes[0]))
  assert.deepEqual(resumed.explored,d.explored)
  assert.deepEqual(resumed.visible,d.visible)
  for (const game of [d,resumed]) {
    assert.equal(game.hero.name,'Skye')
    game.command(['guard'])
    assert.equal(game.hero.name,'Blossom')
    game.command(['end'])
  }
  assert.deepEqual(d,resumed)
})

test('Fireball branches grant larger reach, lingering fire or two hits at the center',()=>{
  for (const upgrade of ['inferno','scorch','twin']) {
    const d=arena()
    d.hero.skills.push('fireball')
    d.hero.xp=3
    d.phase='learn'
    d.lessons=[{spell:'fireball'}]
    d.choose(0)
    assert.equal(d.lessons.length,3)
    d.choose(d.lessons.findIndex(l=>l.upgrade===upgrade))
    const target=add(d,'jelly',center+3,12)
    const edge=add(d,'jelly',center+5,12)
    assert.ok(d.cast('fireball',target.at))
    assert.equal(edge.hp,upgrade==='inferno'?8:upgrade==='scorch'?9:12)
    assert.equal(target.hp,upgrade==='twin'?6:upgrade==='scorch'?5:8)
    assert.equal(d.fields.has(target.at),upgrade==='scorch')
  }
})

test('new adventures always reset levels, skills, gear, blessings and mutations',()=>{
  const d=new Dungeon(false,43)
  d.hero.skills.push('roots')
  d.hero.mutations.push('glass')
  d.hero.weapon='fang'
  for (let i=0;i<14;i++) descend(d)
  const next=new Dungeon(false,43)
  assert.deepEqual(next.hero.skills,['bolt','frost'])
  assert.equal(next.hero.level,1)
  assert.equal(next.hero.weapon,undefined)
  assert.deepEqual(next.hero.mutations,[])
  assert.equal(next.blessings.size,0)
})

test('each class has two starters, ten distinct active skills and two specializations',()=>{
  const all=new Set()
  for (const role of roles) {
    const d=arena(false,[role]), nodes=tree(role)
    assert.equal(nodes.length,10)
    assert.equal(d.hero.skills.length,2)
    assert.equal(classes[role].paths.length,2)
    for (const {spell,parent,level} of nodes) {
      assert.equal(spells[spell].family,role)
      assert.equal(d.hero.skills.includes(spell),level===1)
      if (level>1) assert.ok(nodes.some(n=>n.spell===parent && n.level<level))
      all.add(spell)
    }
  }
  assert.equal(all.size,40)
})

function gainLevel(d,spell) {
  const p=d.hero
  p.xp=xpNeeded(p)
  d.end()
  assert.equal(d.phase,'learn')
  const index=d.lessons.findIndex(l=>l.spell===spell)
  assert.notEqual(index,-1,spell)
  assert.ok(d.choose(index))
}
test('the loadout warns only when the last skill supporting a talent leaves the bar',()=>{
  for (const role of roles) for (const node of talents(role)) {
    for (const spell of talentSkills[node.id]??[]) assert.equal(spells[spell].family,role)
  }
  const talentsKnown=['conduit','rime','permafrost','shards','static']
  assert.deepEqual(inactiveTalents(talentsKnown,['bolt','frost']),[])
  assert.deepEqual(inactiveTalents(talentsKnown,['chain','frost']),['static'])
  assert.deepEqual(inactiveTalents(talentsKnown,['bolt','fireball']),['rime','permafrost'])
  assert.deepEqual(inactiveTalents(['pounce','twins','nectar'],['swarm']),['twins'])
})

test('the eight paths add a separate battle skill and a level 8 branch without spending a slot',()=>{
  assert.equal(new Set(Object.values(pathSkills)).size,8)
  assert.deepEqual([5,10,11,13,14,15].map(recharge),[5,5,4,4,3,3])
  for (const role of roles) for (const [i,path] of classes[role].paths.entries()) {
    const d=arena(false,[role]),p=d.hero,skills=[...p.skills],s=pathSkills[path]
    const nodes=talents(role)
    assert.equal(spells[s].family,role)
    for (let level=2;level<=8;level++) {
      p.xp=xpNeeded(p)
      assert.ok(d.end())
      assert.ok(!d.lessons.some(l=>l.spell===s))
      assert.ok(d.command(['talent',nodes[level-2].id]))
      if (level===5) {
        assert.equal(d.phase,'path')
        assert.ok(d.choose(i))
        assert.equal(pathSkill(p),s)
        assert.ok(d.knows(s))
        assert.ok(!d.knows(pathSkills[classes[role].paths[1-i]]))
      }
      if (level%3===0) assert.ok(d.choose(0))
      if (level===8) {
        assert.equal(d.phase,'mastery')
        assert.equal(d.lessons.length,2)
        assert.deepEqual(d.lessons.map(l=>l.upgrade),branches(s))
        assert.ok(!d.command(['reconsider']))
        assert.ok(!d.choose(2))
        assert.ok(d.choose(i))
        assert.equal(p.upgrades[s],branches(s)[i])
      }
      assert.equal(d.phase,'play')
    }
    assert.deepEqual(p.skills,skills)
    assert.ok(!d.affordable(s))
    d.phase='blessing'
    d.coins=retrainPrice
    assert.ok(!d.command(['retrain',0,s,'thrift']))
    assert.ok(d.command(['retrain',0,s,branches(s)[1-i]]))
    assert.equal(p.upgrades[s],branches(s)[1-i])
    assert.equal(d.coins,0)
  }
})

function specialist(path,upgrade) {
  const role=spells[pathSkills[path]].family
  const d=arena(true,[role,'Arcane']),p=d.hero
  p.path=path
  p.level=8
  p.upgrades[pathSkills[path]]=upgrade
  return d
}

test('path skills use one turn and their own round clock, also in co-op',()=>{
  const d=specialist('Paladin','beacon'), [a,b]=d.heroes
  b.path='Chronomancer'
  b.level=14
  const m=add(d,'archer',center+4,150)
  const round=d.round
  assert.equal(d.pathWait(),0)
  assert.ok(!d.cast('roar',center))
  const preview=d.aimPreview('sunLance',m.at)
  assert.equal(preview.statuses.get(m),'Mark')
  assert.equal(d.pathWait(),0)
  assert.ok(d.cast('sunLance',m.at))
  assert.equal(d.hero,b)
  assert.equal(d.round,round)
  assert.equal(d.pathWait(a),5)
  assert.equal(d.pathWait(b),0)
  assert.ok(d.heroes.every(p=>p.guard===2))
  assert.equal(d.preview(m),d.attack+4+2) // Beacon and the partner's follow-up.
  assert.ok(d.cast('timeLock',m.at))
  assert.equal(d.round,round+1)
  assert.equal(d.pathWait(b),2)
  assert.equal(d.pathWait(a),4)
  const mp=a.mp
  assert.ok(!d.cast('sunLance',m.at))
  assert.equal(a.mp,mp)
  for(let i=0;i<4;i++) { d.guard(); d.guard() }
  assert.equal(d.pathWait(),0)
  assert.ok(d.cast('sunLance',m.at))
})

test('Guardian path upgrades can shelter allies, build courage or punish low health',()=>{
  const d=specialist('Paladin','refugeLight')
  const foe=add(d,'jelly',center+2,50)
  d.field(center,'poison',3)
  d.field(center+1,'fire',3)
  assert.ok(d.cast('sunLance',foe.at))
  assert.equal(d.fields.size,0)
  assert.ok(d.heroes.every(h=>h.guard===4))
  for (const up of ['redMist','fervor']) {
    const r=specialist('Berserker',up),p=r.hero
    p.hp=p.max/2
    p.courage=1
    const a=add(r,'jelly',center-1,50)
    const b=add(r,'archer',center+cols*2,50)
    b.warning=[center]
    const damage=r.attack+2+(up==='redMist'?6:0)
    assert.ok(r.cast('roar',center))
    assert.deepEqual([a.hp,b.hp],[50-damage,50-damage])
    assert.equal(a.at,center-2)
    assert.equal(b.warning.length,0)
    assert.equal(p.courage,up==='fervor'?4:0)
  }
})

test('Arcane paths change storm size, interrupt on resonance and stop incoming arrows',()=>{
  for (const up of ['downpour','thunderclap']) {
    const d=specialist('Elementalist',up),p=d.hero
    p.element='ice'
    const m=add(d,'archer',center+3,50)
    const side=add(d,'jelly',m.at+cols*2,50)
    m.warning=[center]
    assert.ok(d.cast('thunderhead',m.at))
    assert.equal(p.guard,2)
    assert.ok(m.marked)
    assert.equal(m.warning.length,up==='downpour'?1:0)
    assert.equal(side.hp,up==='downpour'?41:50)
  }
  for (const up of ['rewind','hourFrost']) {
    const d=specialist('Chronomancer',up),p=d.hero
    p.mp=4
    p.dodge=3
    const m=add(d,'archer',center+3,50),side=add(d,'jelly',m.at+1,20)
    m.warning=[center]
    d.arrows.push({at:center+2,route:[center+1,center],source:m})
    assert.ok(d.cast('timeLock',m.at))
    assert.equal(p.mp,up==='rewind'?5:1)
    assert.equal(p.dodge,0)
    assert.equal(d.arrows.length,0)
    assert.ok(m.chilled && m.frozen)
    assert.equal(side.frozen,up==='hourFrost')
  }
})

test('Vine Cage rewards a centered cast, Wild Hunt counts only the caster’s pack',()=>{
  for (const up of ['wildRose','thornRing']) {
    const d=specialist('Druid',up),p=d.hero
    p.planted=true
    const m=add(d,'jelly',center+3,50),side=add(d,'jelly',m.at+1,50)
    assert.ok([m.at,side.at].includes(d.aimOptions('vineCage')[0]))
    assert.ok(d.cast('vineCage',m.at))
    assert.equal(m.hp,42)
    assert.equal(m.root,2)
    assert.equal(side.root,2)
    assert.equal(side.hp,up==='thornRing'?45:50)
    assert.equal(d.fields.has(p.at),up==='wildRose')
  }
  for (const up of ['trail','rallyPack']) {
    const d=specialist('Beastmaster',up)
    const m=add(d,'jelly',center+3,50)
    d.field(center-1,'bunny',3)
    d.field(center-2,'bunny',3,d.heroes[1])
    assert.equal(d.comboHint('hunt'),'Pack +2')
    assert.ok(d.cast('hunt',m.at))
    assert.ok(m.marked)
    assert.equal(m.hp,44)
    assert.equal(!!m.root,up==='trail')
    assert.equal(d.fields.get(center-1).turns,up==='rallyPack'?5:3)
    assert.equal(d.fields.get(center-2).turns,3)
  }
})

test('Trickster paths reward finishing blows and let the pony strike while relocating',()=>{
  for (const up of ['silencer','fan']) {
    const d=specialist('Assassin',up),p=d.hero
    const m=add(d,'archer',center+3,40),side=add(d,'jelly',m.at-1,40)
    m.hp=11
    m.warning=[center]
    assert.equal(d.aimOptions('duskDart')[0],m.at)
    assert.ok(d.cast('duskDart',m.at))
    assert.ok(m.hp<=0)
    assert.equal(p.stealth,2)
    assert.equal(side.hp,up==='fan'?34:40)
  }
  const s=specialist('Assassin','silencer')
  const aiming=add(s,'archer',center+3,50)
  aiming.warning=[center]
  s.cast('duskDart',aiming.at)
  assert.equal(aiming.warning.length,0)
  for (const up of ['veilStep','trapdoor']) {
    const d=specialist('Illusionist',up),p=d.hero
    const close=add(d,'jelly',center-1,50),far=add(d,'archer',center+4,50)
    const target=center+3
    const preview=d.aimPreview('feint',target)
    assert.deepEqual(preview.landings,[target])
    assert.equal(p.at,center)
    assert.ok(d.cast('feint',target))
    assert.equal(p.at,target)
    assert.equal(d.fields.get(center).kind,'decoy')
    assert.equal(close.hp,up==='trapdoor'?44:50)
    assert.equal(far.hp,44)
    assert.equal(p.stealth,up==='veilStep'?2:0)
  }
})

test('sentries leave a side exit, even in a narrow passage, and drain only on their line',()=>{
  for (const narrow of [false,true]) {
    const d=arena()
    if (narrow) {
      d.terrain.set(center-1,'barrel')
      d.terrain.set(center+1,'fence')
    }
    const m=d.spawn('sentry',center+4)
    m.pack=2
    d.look()
    assert.ok(m.warning.includes(center))
    const step=narrow?cols:1
    assert.ok(!m.warning.includes(center+step))
    const {hp,mp}=d.hero
    const forecast=d.forecast()
    assert.deepEqual(forecast.health,[hp-m.damage])
    assert.deepEqual(forecast.mana,[mp-1])
    assert.match(forecast.predictions.get(m),/−1 MP/)
    assert.equal(d.hero.mp,mp)
    assert.equal(d.previewMove(center+step).mp,mp)
    assert.ok(d.move(center+step))
    assert.equal(d.hero.hp,hp)
    assert.equal(d.hero.mp,mp)
    assert.equal(m.warning.length,0)
  }
  const d=arena(),m=add(d,'sentry',center+4)
  const {hp,mp}=d.hero
  d.end()
  assert.ok(m.warning.includes(center))
  d.end()
  assert.equal(d.hero.hp,hp-m.damage)
  assert.equal(d.hero.mp,mp-1)
})

test('a knight leaps to the old tile without an extra attack; pinning and new cover stop the leap',()=>{
  for (const defense of ['step','pin','wall','wait']) {
    const d=arena(),p=d.hero
    const m=add(d,'knight',center+4)
    d.end()
    assert.deepEqual(m.warning,[center])
    if (defense==='pin') m.root=1
    if (defense==='wall') d.field(center+2,'wall',3)
    if (defense==='step') {
      assert.equal(d.previewMove(center+cols).after,p.max)
      d.move(center+cols)
      assert.equal(d.threatens(m),false)
      assert.match(d.forecast().predictions.get(m),/Recovers/)
      d.end()
      assert.equal(m.recovering,false)
    } else {
      const {health:forecast,predictions}=d.forecast()
      if (defense==='pin') assert.match(predictions.get(m),/blocked/)
      d.end()
      assert.deepEqual(forecast,[p.hp])
    }
    assert.equal(p.hp,defense==='wait'?p.max-m.damage:p.max)
    assert.equal(m.at,defense==='step'?center:center+4)
    assert.equal(m.warning.length,0)
  }
})

test('blast marks expire exposed flowers and bunnies, leaving the others intact',()=>{
  const d=arena(false,['Nature'])
  const m=add(d,'cap',center+3)
  m.warning=[center,center+cols]
  d.field(center,'flower',3)
  d.field(center+cols,'bunny',3)
  d.field(center-cols,'bunny',3)
  d.move(center-1)
  assert.ok(!d.fields.has(center))
  assert.ok(!d.fields.has(center+cols))
  assert.equal(d.fields.get(center-cols).turns,2)
})

test('the golem and queen call fragile allies only once at half HP',()=>{
  for (const [kind,helper,count] of [['golem','sentry',1],['queen','cap',2]]) {
    const d=arena()
    const m=d.spawn(kind,center+4,true)
    m.hp=Math.floor(m.max/2)
    d.look()
    assert.ok(m.warning.length)
    for(let i=0;i<2 && m.warning.length;i++) assert.ok(d.end())
    assert.equal(d.monsters.length,1)
    d.end()
    const helpers=d.monsters.filter(o=>o.kind===helper)
    assert.equal(helpers.length,count)
    assert.ok(helpers.every(o=>killXP(o)===0 && !o.warning.length && distance(o.at,center)>1))
    d.end()
    assert.equal(d.monsters.length,count+1)
  }
})

test('a cornered pony can escape a slam, and overlapping dragon marks leave two exits',()=>{
  const d=arena()
  for (const s of [-1,1,-cols,2*cols,cols-1,cols+1]) d.terrain.set(center+s,'fence')
  const golem=d.spawn('golem',center-4,true)
  d.look()
  assert.ok(golem.warning.includes(center))
  assert.ok(!golem.warning.includes(center+cols))
  const marked=[...golem.warning]
  d.move(center+cols)
  assert.deepEqual(golem.warning,marked)
  d.end()
  assert.equal(d.hero.hp,d.hero.max)
  const pair=arena(true)
  const dragon=add(pair,'dragon',center+5,100)
  dragon.boss=true
  pair.end()
  pair.end()
  const exits=pair.heroes.map(p=>{
    assert.ok(dragon.warning.includes(p.at))
    return steps.map(s=>p.at+s).find(id=>pair.free(id) && !dragon.warning.includes(id))
  })
  assert.ok(exits.every(id=>id!==undefined))
  assert.notEqual(exits[0],exits[1])
  for(const id of exits) assert.ok(pair.move(id))
  assert.ok(pair.heroes.every(p=>p.hp===p.max))
})

test('the furious Dream Eater alternates two-step Firestorm with one-step Starfire',()=>{
  const d=arena()
  const m=add(d,'dragon',center+5,100)
  m.boss=true
  m.summoned=true
  m.hp=50
  d.end()
  assert.ok(m.furious && m.firestorm)
  assert.equal(m.charge,1)
  const marks=[...m.warning]
  assert.ok(marks.includes(center))
  assert.ok(marks.includes(center+cols))
  assert.ok(!marks.includes(center+cols*2))
  assert.deepEqual(d.forecast().health,[d.hero.max])
  assert.ok(d.move(center+cols))
  assert.deepEqual(m.warning,marks)
  assert.equal(m.charge,0)
  assert.deepEqual(d.forecast().health,[d.hero.max-m.damage])
  assert.ok(d.move(center+cols*2))
  assert.equal(d.hero.hp,d.hero.max)
  assert.equal(d.fields.get(center+cols).kind,'fire')
  d.end()
  assert.equal(m.firestorm,false)
  assert.equal(m.charge,0)
  assert.ok(m.warning.includes(d.hero.at))
  assert.ok(!m.warning.includes(d.hero.at+cols))
})

test('Eclipse elites protect the next marked attack after an interrupt',()=>{
  for(const eclipse of [false,true]) {
    const d=arena(false,['Guardian'])
    d.eclipse=eclipse
    d.hero.skills.push('hammer')
    const m=add(d,'archer',center+3,80)
    m.elite='Armored'
    d.end()
    assert.ok(m.warning.includes(center))
    assert.ok(d.cast('hammer',m.at))
    assert.equal(!!m.braced,eclipse)
    assert.ok(m.warning.includes(center))
    const hp=d.hero.hp
    assert.ok(d.cast('hammer',m.at))
    assert.equal(d.hero.hp,eclipse?hp-m.damage:hp)
    assert.ok(!m.braced)
  }
})

test('level 11 offers two class perks after the normal skill choice and preserves the toolbar',()=>{
  const selected=new Set()
  for (const role of roles) for(const i of [0,1]) {
    const d=arena(false,[role]),p=d.hero
    p.level=10
    p.path=classes[role].paths[i]
    p.xp=xpNeeded(p)
    d.end()
    assert.equal(d.phase,'learn')
    const skills=[...p.skills]
    assert.ok(d.command(['talent',talents(role)[0].id]))
    assert.equal(d.phase,'perk')
    assert.ok(!d.choose(2))
    assert.ok(d.choose(i))
    assert.equal(p.perk,perks[role][i][0])
    selected.add(p.perk)
    assert.equal(d.phase,'play')
    assert.deepEqual(p.skills,skills)
    assert.equal(d.round,2)
  }
  assert.equal(selected.size,8)
})

test('each level 11 perk modifies its own class ability, including previews',()=>{
  for(const i of [0,1]) for(const role of roles) {
    const d=arena(true,[role,'Nature']),p=d.hero
    p.perk=perks[role][i][0]
    const m=add(d,'jelly',center-1,80)
    if (role==='Guardian') {
      p.courage=2
      assert.equal(d.comboHint('kick'),`Courage +${i?2:4}`)
      assert.equal(d.preview(m),i?6:8)
      d.move(m.at)
      assert.equal(m.hp,i?74:72)
      assert.equal(p.courage,0)
      assert.equal(p.guard,i?3:0)
    } else if (role==='Arcane') {
      p.element='ice'
      assert.equal(d.preview(m,'bolt'),i?6:9)
      d.cast('bolt',m.at)
      assert.equal(m.hp,i?74:71)
      assert.equal(p.guard,i?5:2)
    } else if (role==='Nature') {
      assert.equal(d.aimPreview('thornbolt',m.at).statuses.get(m),i?undefined:'Pin')
      d.cast('thornbolt',m.at)
      assert.equal(m.root??0,i?0:2)
      assert.equal(p.guard,i?4:0)
      const other=add(d,'jelly',center-3,30)
      d.hit(other,4,p)
      assert.ok(!other.root)
    } else {
      p.stealth=2
      p.dodge=3
      const before=d.critIn()
      assert.equal(d.preview(m),i?9:13)
      d.move(m.at)
      assert.equal(p.dodge,i?0:3)
      assert.equal(d.critIn(p),before)
    }
  }
})

test('Standard co-op introduces a single sealable rift on floor 6',()=>{
  for(const floor of [5,6,15]) {
    const d=arena(true)
    d.floor=floor
    const elite=add(d,'archer',center+5,60)
    elite.elite='Summoner'
    d.end()
    d.end()
    assert.equal(d.rifts.size,floor<6?0:1)
    if (floor>=6) {
      const [rift]=d.rifts
      assert.ok(d.move(rift))
      assert.equal(d.rifts.size,0)
      d.end()
      assert.ok(!d.monsters.some(m=>m.kind==='wolf'))
    }
  }
})

test('v6 replays restore pending path, mastery and perk choices and reject older command streams',async()=>{
  const {plan}=await import('../scripts/playtest.mjs')
  const d=new Dungeon(true,0,false,false,['Guardian','Arcane'])
  const save=JSON.parse(d.save())
  assert.equal(save.version,6)
  assert.throws(()=>Dungeon.restore(JSON.stringify({...save,version:5})),/Incompatible/)
  const phases=new Set(['path','mastery','perk'])
  for(let i=0;i<2800 && phases.size && !['lost','won'].includes(d.phase);i++) {
    if (phases.delete(d.phase)) {
      d.effects=[]
      assert.deepEqual(Dungeon.restore(d.save()),d)
    }
    assert.ok(d.command(plan(d,false,true)))
  }
  assert.equal(phases.size,0)
})

test('passives require their own branch and level, exclude the other capstone and use no slot',()=>{
  for(const role of roles) {
    const d=arena(false,[role]), p=d.hero, nodes=talents(role)
    assert.equal(nodes.length,10)
    assert.equal(new Set(nodes.map(n=>n.id)).size,10)
    assert.deepEqual(availableTalents(p),[])
    assert.ok(!d.command(['talent',nodes[0].id]))
    const starters=[...p.skills]
    for (const [index,node] of nodes.slice(0,9).entries()) {
      p.xp=xpNeeded(p)
      assert.ok(d.end())
      assert.equal(d.phase,'learn')
      if (index<8) assert.ok(!d.command(['talent',nodes[9].id]))
      assert.ok(d.command(['talent',node.id]))
      if (['mutation','path','mastery'].includes(d.phase)) assert.ok(d.choose(0))
      assert.deepEqual(p.skills,starters)
    }
    assert.equal(p.talents.length,9)
    assert.deepEqual(availableTalents(p),[])
  }
})
test('a co-op talent purchase survives replay and leaves the other pony a choice',async()=>{
  const {plan}=await import('../scripts/playtest.mjs')
  const d=new Dungeon(true,17,false,false,['Arcane','Nature'])
  for(let i=0;d.phase!=='learn'&&i<80;i++) assert.ok(d.command(plan(d)))
  assert.ok(!d.command(['talent','forage']))
  assert.ok(!d.command(['talent','surge']))
  assert.ok(d.command(['talent','rime']))
  assert.equal(d.pupil,1)
  assert.equal(d.cost('frost',d.heroes[0]),3)
  const resumed=Dungeon.restore(d.save())
  assert.ok(resumed.command(['talent','burrow']))
  assert.deepEqual(resumed.heroes.map(p=>p.talents),[['rime'],['burrow']])
})
test('elemental talents alter lightning, range and frost footprint',()=>{
  const d=arena()
  d.hero.talents=['static','conduit','plasma','permafrost']
  const first=add(d,'jelly',center+1,30), second=add(d,'cap',center+6,30)
  d.terrain.set(second.at,'grass')
  assert.equal(d.area('frost',center).length,25)
  assert.ok(d.cast('bolt',first.at))
  assert.ok(second.hp<30)
  assert.equal(d.fields.get(center+6).kind,'fire')
})
test('kicks can ignite a barrel or slam two monsters together',()=>{
  const d=arena(false,['Guardian'])
  const front=add(d,'jelly',center+1,30), back=add(d,'jelly',center+3,30)
  d.cast('kick',front.at)
  assert.equal(back.hp,27)
  assert.equal(front.hp,19)
  const e=arena(false,['Guardian'])
  const foe=add(e,'jelly',center+1,30)
  e.terrain.set(center+3,'barrel')
  e.cast('kick',foe.at)
  assert.ok(!e.terrain.has(center+3))
  assert.equal(foe.hp,16)
})
test('a champion marks a dodgeable X and drops its vault once',()=>{
  const d=arena(), m=add(d,'bat',center+4,18)
  m.vault=center+6
  d.end()
  assert.ok(m.warning.includes(center))
  assert.ok(m.warning.includes(center+cols+1))
  assert.ok(!m.warning.includes(center+1))
  d.hit(m,100,d.hero)
  assert.equal(d.loot.get(m.at),'vault')
  assert.equal([...d.loot.values()].filter(v=>v==='vault').length,1)
})
test('entering a nest gives the player one turn to escape a marked opening shot',()=>{
  const d=arena()
  const archer=d.spawn('archer',center+9)
  archer.root=2
  archer.pack=1
  d.look()
  assert.ok(!d.fighting)
  assert.ok(d.move(center+5))
  assert.equal(d.hero.at,center+2)
  assert.ok(archer.warning.includes(d.hero.at))
  assert.equal(d.round,3)
  assert.equal(d.arrows.length,0)
  d.move(d.hero.at+cols)
  assert.equal(d.arrows.length,1)
  d.end()
  d.end()
  assert.equal(d.hero.hp,d.hero.max)
  assert.equal(d.arrows.length,0)
})
test('doorway shortcuts respect explored space, pickups and combat',()=>{
  const d=arena()
  d.signs.clear()
  d.signs.set(center+1,{direction:1,path:[center+2,center+3,center+4,center+5]})
  d.signs.set(center+5,{direction:-1,path:[center+4,center+3,center+2,center+1]})
  assert.equal(d.travelTarget(center+1),center+5)
  d.explored.delete(center+4)
  assert.equal(d.travelTarget(center+1),center+3)
  d.look()
  d.loot.set(center+2,'mana')
  assert.ok(d.move(d.travelTarget(center+1)))
  assert.equal(d.hero.at,center+2)
  add(d,'bat',center+6)
  assert.equal(d.travelTarget(center+1),center+1)
})
test('one arrow follows a bend as it comes into sight and replays from a single command',()=>{
  const d=new Dungeon(false,0)
  const route=d.passages().find(p=>p.prize==='curse')
  const beyond=d.signs.get(route.sign).path.at(-1)
  assert.ok(!d.explored.has(beyond))
  assert.ok(!d.command(['passage',beyond]))
  assert.ok(d.command(['passage',route.sign]))
  assert.equal(d.hero.at,beyond)
  assert.equal(JSON.parse(d.save()).commands.length,1)
  d.effects=[]
  assert.deepEqual(Dungeon.restore(d.save()),d)
})

test('automatic travel stops when a foe or a new hazard comes into sight',()=>{
  const d=new Dungeon(false,1)
  const road=d.passages()[0]
  assert.ok(d.command(['passage',road.sign]))
  assert.ok(d.fighting)
  assert.ok(d.monsters.some(m=>d.visible.has(m.at)))
  assert.ok(!d.command(['passage',road.sign]))
  for (const kind of ['loot','trap']) {
    const g=new Dungeon(false,0)
    const {sign,at}=g.passages()[0]
    const next=g.signs.get(sign).path.at(-2)
    assert.ok(!g.explored.has(next))
    if (kind==='loot') g.loot.set(next,'mana')
    else g.terrain.set(next,'trap')
    assert.ok(g.command(['passage',sign]))
    assert.equal(g.hero.at,next-1)
    assert.ok(g.hero.at>=at && g.visible.has(next))
    assert.equal(g.hero.hp,g.hero.max)
    assert.ok(g.loot.has(next) || g.terrain.has(next))
  }
})

test('wisp protection respects cover and freezing, including damage previews',()=>{
  const d=arena()
  const m=add(d,'jelly',center+1,20), w=add(d,'wisp',center+4)
  assert.equal(d.protector(m),w)
  assert.equal(d.preview(m,'bolt'),2)
  d.tiles.delete(center+3)
  assert.equal(d.preview(m,'bolt'),4)
  d.tiles.add(center+3)
  d.cast('frost',w.at)
  assert.equal(d.protector(m),undefined)
  assert.equal(d.preview(m,'bolt'),6) // Switching elements adds 2.
  d.hero.upgrades.bolt='ward'
  assert.ok(d.cast('bolt',m.at))
  assert.equal(m.hp,17) // Hit for 6, then the wisp heals 3 on its turn.
})
test('aim previews show chain targets and restrict Twin Flame to the center',()=>{
  const d=arena(), p=d.hero
  const a=add(d,'bat',center+2,20), b=add(d,'bat',center+3,20), c=add(d,'bat',center+5,20)
  p.upgrades.fireball='twin'
  p.talents=['static']
  const before=structuredClone({...d})
  assert.deepEqual([...d.projectedHits('fireball',a.at)],[[a,6],[b,3]])
  assert.deepEqual([...d.projectedHits('bolt',a.at)],[[a,4],[b,3]])
  assert.deepEqual([...d.projectedHits('chain',a.at)],[[a,4],[b,4],[c,4]])
  assert.deepEqual({...d},before)
  d.cast('bolt',a.at)
  assert.deepEqual([a.hp,b.hp,c.hp],[16,17,20])
})
test('aiming shows knockback, trap and barrel damage, including danger to a partner',()=>{
  const g=arena(true,['Guardian','Arcane'])
  const foe=add(g,'ram',center-1,40)
  g.terrain.set(center-2,'trap')
  const before=structuredClone({...g})
  const kick=g.aimPreview('kick',foe.at)
  assert.deepEqual(kick.landings,[center-3])
  assert.equal(kick.hits.get(foe),g.attack*2+5)
  assert.deepEqual({...g},before)
  assert.ok(g.cast('kick',foe.at))
  assert.equal(foe.at,kick.landings[0])
  assert.equal(40-foe.hp,kick.hits.get(foe))
  const a=arena(true,['Arcane','Guardian'])
  const victim=add(a,'jelly',center+3,20)
  a.terrain.set(center+2,'barrel')
  const bolt=a.aimPreview('bolt',center+2)
  assert.deepEqual(bolt.losses,[0,4])
  assert.equal(bolt.hits.get(victim),6)
  assert.ok(a.cast('bolt',center+2))
  assert.equal(victim.hp,14)
  assert.equal(a.hero.hp,a.hero.max-4)
})
test('ambush previews use the actual landing side and do not consume randomness',()=>{
  const d=arena(true,['Trickster','Arcane'])
  d.hero.skills.push('ambush')
  d.hero.stats[2]=0
  d.hero.talents=['precision']
  const foe=add(d,'jelly',center-3,40)
  foe.face=1
  const before=structuredClone({...d})
  const leap=d.aimPreview('ambush',foe.at)
  assert.deepEqual(leap.landings,[center-4])
  assert.equal(leap.hits.get(foe),12)
  assert.deepEqual({...d},before)
  d.cast('ambush',foe.at)
  assert.equal(foe.hp,28)
})
test('aiming suggests a group or an interrupt without considering unseen monsters',()=>{
  const d=arena()
  const near=add(d,'jelly',center-2,30)
  const a=add(d,'jelly',center+3-cols,30), b=add(d,'jelly',center+3+cols,30)
  const archer=add(d,'archer',center-4,30)
  archer.warning=[center]
  d.visible.delete(near.at)
  const before=structuredClone({...d})
  const [group]=d.aimOptions('fireball')
  assert.deepEqual(new Set(d.projectedHits('fireball',group).keys()),new Set([a,b]))
  const options=d.aimOptions('frost')
  assert.ok(options.every(at=>d.projectedHits('frost',at).size))
  const ice=d.aimPreview('frost',options[0])
  assert.deepEqual([...ice.statuses],[[archer,'Freeze']])
  assert.equal(d.aimOptions('hammer')[0],archer.at)
  assert.equal(d.aimPreview('hammer',archer.at).statuses.get(archer),'Interrupt')
  assert.deepEqual({...d},before)
})

test('healing and control previews show actual HP gains, marks and pins',()=>{
  const d=arena(true,['Nature','Guardian'])
  const [p,friend]=d.heroes
  friend.hp-=5
  p.hp-=2
  const m=add(d,'jelly',center-3,30)
  assert.deepEqual(d.aimOptions('bloom'),[friend.at,p.at])
  assert.deepEqual(d.aimPreview('bloom',friend.at).gains,[0,5])
  assert.deepEqual(d.aimPreview('bloom',p.at).gains,[2,0])
  assert.equal(d.aimPreview('prism',m.at).statuses.get(m),'Mark')
  assert.equal(d.aimPreview('roots',m.at).statuses.get(m),'Pin')
  assert.equal(m.marked,undefined)
  assert.equal(m.root,undefined)
})

test('advanced Guardian strikes refund a timed interrupt, pin after stun and spend courage on Charge',()=>{
  const d=arena(true,['Guardian','Nature'])
  const p=d.hero
  p.skills=['hammer','quake','charge']
  p.upgrades={hammer:'rebound',quake:'fault'}
  const foe=add(d,'archer',center+3,50)
  foe.warning=[center]
  const mana=p.mp
  assert.ok(d.cast('hammer',foe.at))
  assert.equal(p.mp,mana)
  assert.deepEqual(foe.warning,[])
  const g=arena(false,['Guardian'])
  g.hero.skills=p.skills
  g.hero.upgrades=p.upgrades
  const victim=add(g,'jelly',center+2,50)
  assert.ok(g.cast('quake',g.hero.at))
  assert.equal(victim.root,1)
  g.end()
  assert.equal(victim.at,center+2)
  g.hero.mp=4
  g.hero.courage=3
  const expected=g.attack+2
  assert.equal(g.preview(victim,'charge'),expected)
  const hp=victim.hp
  assert.ok(g.cast('charge',victim.at))
  assert.equal(hp-victim.hp,expected)
  assert.equal(g.hero.courage,0)
})

test('Spectrum and Closed Circuit reward groups without double-hitting a lone foe',()=>{
  const d=arena(false,['Arcane'])
  d.hero.skills=['chain','prism']
  d.hero.upgrades={chain:'circuit',prism:'spectrum'}
  const a=add(d,'jelly',center+3,40)
  assert.equal(d.preview(a,'chain'),4)
  const b=add(d,'jelly',center+4,40)
  assert.ok(d.cast('prism',a.at))
  assert.ok(a.marked && b.marked)
  const hits=d.projectedHits('chain',a.at)
  assert.deepEqual([hits.get(a),hits.get(b)],[12,8])
  assert.ok(d.cast('chain',a.at))
  assert.deepEqual([a.hp,b.hp],[28,32])
})

test('Barbed Roots pins and Flourish strikes only from the casting pony’s flowers',()=>{
  const d=arena(true,['Nature','Nature'])
  const [p,friend]=d.heroes
  p.skills=['roots','wild']
  p.upgrades={roots:'thorns',wild:'flourish'}
  const a=add(d,'jelly',center+3,40)
  const b=add(d,'jelly',center+4,40)
  d.field(center+2,'flower',3,p)
  d.field(center+5,'flower',3,friend)
  assert.deepEqual([...d.projectedHits('wild',p.at).values()],[4])
  assert.equal(d.fields.get(center+2).turns,3)
  assert.ok(d.cast('roots',a.at))
  assert.deepEqual([a.hp,b.hp,a.root,b.root],[38,38,2,2])
  d.end()
  assert.ok(d.cast('wild',p.at))
  assert.deepEqual([a.hp,b.hp],[34,38])
  assert.equal(d.fields.get(center+2).turns,4)
})

test('Bullseye marks only the center and Diversion leaves a decoy before the leap',()=>{
  const d=arena(false,['Trickster'])
  const p=d.hero
  p.stats[2]=0
  p.skills=['knives','ambush']
  p.upgrades={knives:'bullseye',ambush:'diversion'}
  const a=add(d,'jelly',center+4,40),b=add(d,'jelly',center+4+cols,40)
  assert.ok(d.cast('knives',a.at))
  assert.ok(a.marked && !b.marked)
  a.face=-1
  const hp=a.hp
  assert.ok(d.cast('ambush',a.at))
  assert.equal(hp-a.hp,13)
  assert.ok(!a.marked)
  assert.equal(d.fields.get(center).kind,'decoy')
})

test('starter upgrades are offered by class and change positioning, control and terrain',()=>{
  function upgraded(role,upgrades) {
    const d=arena(false,[role])
    for (const s of d.hero.skills) assert.ok(branches(s).includes(upgrades[s]))
    d.hero.upgrades=upgrades
    return d
  }
  const g=upgraded('Guardian',{kick:'shockwave',taunt:'challenge'})
  const front=add(g,'jelly',center+1,30), side=add(g,'jelly',center+3+cols,30)
  assert.ok(g.cast('taunt',center))
  assert.ok(front.marked && !side.marked)
  g.cast('kick',front.at)
  assert.equal(side.hp,27)
  const a=upgraded('Arcane',{bolt:'repulse',frost:'hail'})
  const archer=add(a,'archer',center+2+cols,30)
  archer.warning=[center]
  assert.equal(a.preview(archer,'frost'),6)
  assert.ok(a.cast('frost',archer.at))
  assert.equal(archer.hp,24)
  assert.ok(a.cast('bolt',archer.at))
  assert.equal(archer.at,center+3+cols)
  const n=upgraded('Nature',{thornbolt:'bloomshot',bunny:'bramble'})
  const foe=add(n,'jelly',center+3,10)
  assert.ok(n.cast('bunny',center+2))
  assert.equal(foe.at,center+3)
  assert.equal(foe.hp,5)
  assert.ok(n.cast('thornbolt',foe.at))
  assert.equal(n.fields.get(foe.at).kind,'flower')
  const t=upgraded('Trickster',{stealth:'ruse',blink:'caltrops'})
  assert.ok(t.cast('stealth',center))
  assert.ok(t.cast('blink',center+3))
  assert.equal(t.fields.get(center).kind,'decoy')
  assert.equal(t.terrain.get(center),'trap')
})
test('all ten skills stay equipped with their upgrades through camp',()=>{
  const d=arena(), p=d.hero
  gainLevel(d,'fireball')
  gainLevel(d,'wall')
  assert.equal(d.phase,'mutation')
  assert.equal(new Set(d.mutationChoices).size,3)
  d.choose(0)
  gainLevel(d,'bolt')
  d.choose(0)
  assert.equal(p.upgrades.bolt,'thrift')
  p.xp=xpNeeded(p)
  d.end()
  assert.ok(!d.lessons.some(l=>l.spell==='meteor'))
  assert.ok(d.command(['talent','static']))
  assert.equal(d.phase,'path')
  d.choose(1)
  assert.equal(p.path,'Chronomancer')
  p.xp=xpNeeded(p)
  d.end()
  assert.ok(d.command(['talent','conduit']))
  assert.equal(d.phase,'mutation')
  d.choose(0)
  gainLevel(d,'meteor')
  assert.equal(d.phase,'play')
  assert.ok(!d.choose(9))
  assert.deepEqual(p.skills,['bolt','frost','fireball','wall','meteor'])
  for (const s of ['chain','manaShield','prism','nova','cometfall']) {
    gainLevel(d,s)
    if (['mutation','mastery','perk'].includes(d.phase)) d.choose(0)
  }
  assert.equal(p.skills.length,10)
  assert.equal(new Set(p.skills).size,10)
  const all=[...p.skills]
  assert.ok(!d.command(['slot',0,0,'bolt']))
  d.hasKey=true
  d.exit=center+1
  d.move(d.exit)
  assert.equal(d.phase,'blessing')
  assert.ok(!d.command(['slot',0,0,'wall']))
  assert.equal(d.cost('bolt'),1)
  d.choose(0)
  assert.deepEqual(p.skills,all)
})

test('stealth works before combat, prevents reactions and breaks on a sneak attack',()=>{
  const d=arena(false,['Trickster']), p=d.hero
  assert.ok(d.cast('stealth',p.at))
  assert.equal(d.round,2)
  assert.equal(p.stealth,3)
  assert.equal(p.mp,5)
  const m=add(d,'beetle',center+3,24)
  m.face=-1
  assert.equal(d.fighting,false)
  assert.ok(d.move(center+2))
  assert.ok(!d.threatens(m))
  assert.equal(m.awake,false)
  const before=p.hp
  assert.ok(d.move(m.at))
  assert.ok(d.effects.some(f=>f.text.startsWith('Sneak!')))
  assert.equal(m.hp,15)
  assert.equal(p.stealth,0)
  assert.ok(p.hp<before)
  assert.equal(d.fighting,true)
  assert.equal(d.round,5)
})

test('stealth and Assassin strikes each give enemies a turn',()=>{
  const d=arena(false,['Trickster']), p=d.hero
  p.path='Assassin'
  p.skills.push('stab')
  add(d,'bat',center+1)
  add(d,'bat',center-1)
  add(d,'jelly',center+cols)
  for (const at of [center+1,center-1]) {
    p.mp=p.capacity
    const round=d.round
    assert.ok(d.cast('stealth',p.at))
    assert.equal(d.round,round+1)
    assert.ok(d.cast('stab',at))
  }
  assert.equal(d.kills,2)
  assert.equal(d.round,5)
})

test('a scout reveals distant tiles without locking travel, while walls and residual fire allow exploration',()=>{
  const d=arena(false,['Nature'])
  const m=add(d,'bat',center+10)
  assert.ok(d.cast('bunny',center+5))
  assert.ok(d.explored.has(m.at))
  assert.equal(d.fighting,false)
  d.field(center+2,'wall',3)
  d.field(center+1,'fire',2)
  m.awake=true
  assert.equal(d.fighting,false)
  d.move(center-4)
  assert.equal(d.hero.at,center-4)
  assert.equal(d.round,6)
  assert.equal(d.fields.size,0)
})

test('out-of-combat healing, freeze, and breaking barricades spend time and MP',()=>{
  const d=arena()
  d.hero.hp=4
  d.hero.skills.push('bloom','charge')
  assert.ok(d.cast('bloom',center))
  assert.equal(d.hero.hp,11)
  d.terrain.set(center+2,'water')
  assert.ok(d.cast('frost',center+2))
  assert.ok(d.walkable(center+2))
  d.terrain.set(center+3,'fence')
  assert.ok(d.cast('charge',center+3))
  assert.equal(d.hero.at,center+2)
  assert.equal(d.hero.mp,0)
  assert.ok(d.walkable(center+3))
  assert.equal(d.round,4)
})

test('overwatch reacts to movement once and delayed magic lands after the enemy step',()=>{
  const d=arena()
  const m=add(d,'jelly',center+5,20)
  assert.ok(d.command(['watch']))
  assert.equal(m.hp,15)
  assert.equal(d.round,2)
  assert.equal(d.hero.watch,false)
  d.hero.skills.push('cometfall')
  d.cast('cometfall',center+2)
  assert.equal(m.at,center+3)
  assert.equal(m.hp,7)
  assert.equal(d.fields.size,0)
})

test('elemental resonance, shattering, echo and water synergy increase damage',()=>{
  const d=arena(),p=d.hero
  p.path='Elementalist'
  p.mutations.push('echo')
  const m=add(d,'ram',center+3,80)
  d.cast('frost',m.at)
  assert.equal(m.hp,78)
  d.cast('bolt',m.at)
  assert.equal(m.hp,67)
  d.terrain.set(m.at+cols,'water')
  d.cast('bolt',m.at)
  assert.equal(m.hp,51)
})

test('optional trials, cursed shrines and limited supplies',()=>{
  const d=arena()
  d.loot.set(center+1,'trial')
  d.move(center+1)
  assert.equal(d.phase,'event')
  d.choose(0)
  assert.equal(d.monsters.filter(m=>m.trial).length,3)
  for (const m of [...d.monsters]) d.hit(m,100,d.hero)
  assert.equal(d.loot.get(center+1),'vault')
  const e=arena()
  e.loot.set(center+1,'curse')
  e.move(center+1)
  e.hero.hp=5
  assert.equal(e.choose(0),false)
  e.hero.hp=6
  e.choose(0)
  assert.equal(e.hero.hp,1)
  assert.equal(e.phase,'chest')
  assert.ok(gear[e.offers[0]])
  assert.equal(rarity(e.offers[0]),'Legendary')
  const supply=e.chestSupply
  e.bag[supply]=4
  e.choose(2)
  assert.equal(e.bag[supply],4)
  assert.equal(e.coins,2)
})

test('mana addiction spends health only when the cast leaves the pony alive',()=>{
  const d=arena(),p=d.hero
  p.mutations.push('blood')
  p.hp=6
  p.mp=1
  assert.ok(!d.cast('frost',center))
  assert.equal(p.mp,1)
  p.hp++
  assert.ok(d.cast('frost',center))
  assert.equal(p.hp,1)
  assert.equal(p.mp,0)
})

test('forecast shows enemy actions without changing the board, XP or the next turn',()=>{
  const d=arena(true,['Guardian','Trickster'])
  const m=add(d,'jelly',center-1),bat=add(d,'bat',center+6)
  const hidden=add(d,'wolf',center+11)
  d.hero.charm='thorn'
  const before=structuredClone({...d})
  const {predictions:forecast,health}=d.forecast()
  assert.match(forecast.get(m),/Blossom −2 HP/)
  assert.match(forecast.get(bat),/Moves 2/)
  assert.ok(!forecast.has(hidden))
  assert.deepEqual({...d},before)
  d.end()
  d.end()
  assert.deepEqual(health,d.heroes.map(p=>p.hp))
  assert.equal(d.hero.hp,22)
  assert.equal(m.hp,m.max-3)
})

test('prepared defenses survive the cast and expire when the monsters next act',()=>{
  const d=arena(false,['Guardian'])
  d.hero.skills.push('counter')
  assert.ok(d.cast('counter',center))
  assert.ok(d.hero.counter)
  const foe=add(d,'jelly',center-1,15)
  d.guard()
  assert.equal(foe.hp,10)
  assert.ok(!d.hero.counter)
  assert.equal(d.hero.courage,1)
  assert.equal(d.hero.hp,d.hero.max)
  d.move(foe.at)
  assert.equal(foe.hp,5)
})

test('a forecast includes healing after the last enemy dies to a field',()=>{
  const d=arena()
  d.hero.hp=10
  d.blessings.add('picnic')
  const foe=add(d,'jelly',center+4,2)
  foe.root=2
  d.field(foe.at,'fire',2)
  assert.deepEqual(d.forecast().health,[12])
  assert.equal(d.hero.hp,10)
  d.end()
  assert.equal(d.hero.hp,12)
  assert.ok(!d.fighting)
})

test('a Beastmaster’s bunny scouts, multiplies on a kill and blooms when it expires',()=>{
  const d=arena(false,['Nature'])
  d.hero.path='Beastmaster'
  d.hero.mutations=['petals']
  d.hero.charm='chime'
  const victim=add(d,'jelly',center+4,1)
  assert.ok(d.cast('bunny',center+2))
  const bunnies=()=>[...d.fields.values()].filter(f=>f.kind==='bunny')
  assert.ok(victim.hp<=0)
  assert.equal(bunnies().length,4)
  assert.equal(d.fields.get(center+2).turns,4)
  for (let i=0;i<4;i++) d.end()
  assert.equal(d.fields.get(center+2)?.kind,'flower')
  assert.equal(bunnies().length,1)
})

test('Illusionist decoys draw enemies and burst when touched',()=>{
  const d=arena(false,['Trickster'])
  d.hero.path='Illusionist'
  const foe=add(d,'jelly',center+1,12)
  d.cast('blink',center-2)
  assert.equal(foe.hp,6)
  assert.equal(foe.at,center+1)
  assert.equal(d.hero.hp,d.hero.max)
})

test('the third Chronomancer cast freezes a foe without skipping the world tick',()=>{
  const d=arena(false,['Arcane'])
  d.hero.path='Chronomancer'
  const foe=add(d,'archer',center+5,50)
  for (let i=0;i<3;i++) assert.ok(d.cast('bolt',foe.at))
  assert.equal(d.round,4)
  assert.ok(d.effects.some(e=>e.text==='Time stop!'))
  assert.ok(foe.recovering)
  assert.ok(d.cast('bolt',foe.at))
  assert.equal(d.round,5)
})

test('frostflower crown bursts on shatter, and fire ignites poison',()=>{
  const d=arena(),p=d.hero
  p.head='crown'
  const foe=add(d,'jelly',center+4,7)
  d.cast('frost',foe.at)
  const victim=add(d,'jelly',foe.at+1,10)
  d.cast('bolt',foe.at)
  assert.equal(victim.hp,4)
  d.field(victim.at,'poison',3)
  d.ignite(victim.at)
  assert.ok(!d.monsters.includes(victim))
  assert.ok(!d.fields.has(victim.at))
})

test('extra pack members award less XP, and revived enemies cannot be farmed',()=>{
  const d=new Dungeon(true,4,false,true)
  const pairs=d.monsters.filter(m=>!m.reinforcement)
  assert.equal(pairs.length,8)
  assert.ok(pairs.every(m=>killXP(m)>=3))
  const extra=d.monsters.filter(m=>m.reinforcement)
  assert.equal(extra.length,7)
  assert.ok(extra.every(m=>killXP(m)===2))
  const m=extra[0]
  d.hit(m,100,d.hero)
  assert.deepEqual(d.heroes.map(p=>p.xp),[2,2])
  const risen=d.spawn(m.kind,m.at)
  risen.raised=true
  assert.equal(killXP(risen),0)
  d.hit(risen,100,d.hero)
  assert.deepEqual(d.heroes.map(p=>p.xp),[2,2])
})

test('combo hints reflect current elements, courage, pins and stealth',()=>{
  const d=arena()
  const m=add(d,'jelly',center+3,30)
  d.cast('bolt',m.at)
  assert.equal(d.comboHint('frost'),'Resonance +2')
  assert.equal(d.comboHint('bolt'),undefined)
  d.hero.path='Elementalist'
  assert.equal(d.comboHint('frost'),'Resonance +4')
  d.hero.courage=3
  assert.equal(d.comboHint('kick'),'Courage +3')
  m.root=2
  assert.equal(d.comboHint('thornbolt'),'Pinned +5')
  d.hero.stealth=2
  assert.equal(d.comboHint('knives'),'Sneak +6')
})

test('exploration, co-op guard and cast order survive replay through all fifteen floors',async()=>{
  const {play}=await import('../scripts/playtest.mjs')
  const {d,passes}=play(['Guardian','Arcane'],1,false,false,true)
  assert.equal(d.phase,'won')
  assert.equal(d.floor,15)
  assert.equal(passes,0)
  for (const h of d.heroes) {
    assert.ok(h.path)
    assert.ok(h.skills.length>4)
    assert.ok(h.mutations.length>=4)
  }
  d.effects=[]
  assert.deepEqual(Dungeon.restore(d.save()),d)
})

test('backing out of an upgrade never awards extra stat growth',()=>{
  const d=arena(),p=d.hero
  gainLevel(d,'bolt')
  assert.equal(d.phase,'upgrade')
  assert.ok(d.command(['reconsider']))
  assert.equal(d.phase,'learn')
  assert.equal(p.stats[1],3)
  assert.ok(!d.command(['reconsider']))
  d.choose(d.lessons.findIndex(l=>l.spell==='fireball'))
  gainLevel(d,'wall')
  d.choose(0)
  gainLevel(d,'chain')
  assert.equal(d.phase,'play')
  assert.ok(!d.command(['reconsider']))
  assert.equal(p.level,4)
  assert.equal(p.stats[1],5)
  assert.equal(p.skills.length,5)
  assert.ok(!p.upgrades.bolt)
  assert.ok(p.skills.includes('chain'))
})

test('the forge changes the selected pony, keeps replaced gear and enforces a shared purchase limit',async()=>{
  const {plan}=await import('../scripts/playtest.mjs')
  const d=new Dungeon(true,0,false,false,['Guardian','Arcane'])
  assert.ok(!d.command(['buy',1,'wand']))
  for (let i=0;i<600 && !(d.phase==='blessing' && d.coins>=50);i++) assert.ok(d.command(plan(d)))
  assert.equal(d.phase,'blessing')
  const p=d.heroes[1],coins=d.coins
  const [id]=d.stock(p),slot=gear[id].slot,old=p[slot]
  assert.ok(d.command(['buy',1,id]))
  if (old) assert.ok(d.spare.includes(old))
  assert.equal(p[slot],id)
  assert.ok(!d.command(['buy',0,d.stock(d.heroes[0])[0]]))
  assert.ok(!d.command(['retrain',1,'fireball','ward']))
  const up=p.upgrades.fireball==='twin'?'scorch':'twin'
  assert.ok(d.command(['retrain',1,'fireball',up]))
  assert.ok(!d.command(['retrain',1,'fireball',up]))
  assert.equal(p.upgrades.fireball,up)
  assert.equal(d.coins,coins-gearPrice(id)-retrainPrice)
  assert.deepEqual(Dungeon.restore(d.save()),d)
  d.choose(0)
  assert.ok(!d.purchased)
  assert.ok(!d.command(['retrain',1,'fireball','inferno']))
})

test('Eclipse crosses give a full round to dodge, hit foes, and vanish when their caster falls',()=>{
  for (const action of ['dodge','wait','kill']) {
    const d=arena()
    d.eclipse=true
    d.floor=6
    const caster=add(d,'jelly',center+4,20)
    caster.elite='Armored'
    caster.root=4
    d.end()
    assert.equal(d.eclipseTiles.size,0)
    d.end()
    assert.ok(d.isEclipseCaster(caster))
    assert.equal(d.eclipseTiles.size,9)
    assert.ok(d.eclipseTiles.has(center))
    const foe=add(d,'jelly',center-1-cols,15)
    foe.root=2
    const before=d.hero.hp
    if (action==='dodge') assert.ok(d.move(center+1))
    if (action==='kill') d.hit(caster,30,d.hero)
    if (action!=='dodge') d.end()
    assert.equal(d.eclipseTiles.size,0)
    assert.equal(d.hero.hp,before-(action==='wait'?d.eclipseDamage:0))
    assert.equal(foe.hp,15-(action==='kill'?0:d.eclipseDamage))
  }
})

test('co-op rifts can be sealed for MP before wolves arrive, once per caster',()=>{
  const d=arena(true)
  d.eclipse=true
  d.floor=7
  const elite=add(d,'jelly',center+5,70)
  elite.elite='Summoner'
  for (const p of d.heroes) p.mp=1
  d.end()
  d.end()
  assert.equal(d.rifts.size,2)
  const at=[...d.rifts].find(id=>d.route(id).includes(id))
  assert.ok(d.move(at))
  assert.deepEqual(d.heroes.map(h=>h.mp),[3,3])
  assert.equal(d.rifts.size,1)
  const forecast=d.forecast()
  assert.equal(d.rifts.size,1)
  d.end()
  d.end()
  assert.deepEqual(d.heroes.map(h=>h.hp),forecast.health)
  assert.equal(d.rifts.size,0)
  const wolves=d.monsters.filter(m=>m.kind==='wolf')
  assert.equal(wolves.length,1)
  assert.ok(wolves[0].raised)
  assert.ok(elite.openedRift)
})

test('a flying pounce can be interrupted by traps, roots or a lethal overwatch shot',()=>{
  for (const defense of ['none','trap','root','overwatch','sentry']) {
    const d=arena(true)
    d.floor=4
    d.eclipse=true
    const m=add(d,'bat',center-2,defense==='sentry'?20:4)
    if (defense==='trap') d.terrain.set(center-1,'trap')
    if (defense==='root') m.root=2
    if (defense==='sentry') d.blessings.add('sentry')
    if (defense==='overwatch' || defense==='sentry') d.command(['watch'])
    else d.end()
    d.end()
    assert.equal(d.heroes[0].hp,defense==='none'?18-m.damage:18,defense)
    if (defense==='sentry') assert.equal(m.hp,10)
  }
})

test('Nature flowers return mana to their owner and rooted targets take stronger bunny bites',()=>{
  const d=arena(false,['Nature']),p=d.hero
  const m=add(d,'jelly',center+4,30)
  p.mp=6
  d.cast('thornbolt',m.at)
  assert.equal(p.mp,5)
  assert.equal(m.hp,26)
  assert.equal(d.fields.get(p.at).kind,'flower')
  m.root=2
  assert.ok(d.cast('bunny',center+2))
  assert.equal(m.hp,21)
  assert.equal(p.mp,3)
})

test('bunnies prioritize pinned enemies for the full duration, then finish weak foes',()=>{
  const d=arena(false,['Nature'])
  const weak=add(d,'archer',center+4,3)
  const target=add(d,'jelly',center+4+cols,20)
  target.root=2
  d.field(center+3,'bunny',3)
  d.end()
  d.end()
  assert.equal(target.hp,10)
  assert.equal(target.root,0)
  assert.equal(weak.hp,3)
  d.end()
  assert.equal(weak.hp,0)
  assert.equal(target.hp,10)
})

test('camp blessings trigger on a ready dodge and spend one turn',()=>{
  const d=arena(),enemy=add(d,'jelly',center+1,12)
  enemy.frozen=true
  d.blessings.add('cometBoots')
  d.blessings.add('veil')
  assert.ok(d.move(center-1))
  assert.equal(enemy.hp,7)
  assert.equal(d.round,2)
  assert.equal(d.fields.get(center).kind,'decoy')
  assert.ok(d.move(center-2))
  assert.equal(d.round,3)
  assert.ok(!d.fields.has(center-1))
})
