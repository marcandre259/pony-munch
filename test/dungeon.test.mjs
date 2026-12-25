import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Dungeon, cols, rows, steps, xOf, yOf, spells, floors, xpNeeded, gear, rarity, gearPrice, retrainPrice } from '../src/dungeon.ts'
import { classes, roles, tree } from '../src/classes.ts'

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

for (const coop of [false,true]) test(`generated ${coop ? 'co-op' : 'solo'} floors are connected and winnable`, () => {
  const maps = new Set()
  for (let seed=0;seed<80;seed++) {
    const d = new Dungeon(coop,seed,false,seed%2===0)
    for (let floor=1;floor<=15;floor++) {
      assert.equal(d.floor, floor)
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
      for (const at of occupied) if (!seen.has(at)) {
        // The optional tonic is enclosed by breakable barricades.
        assert.equal(d.loot.get(at),'tonic')
        assert.ok(steps.some(s=>d.terrain.get(at+s)==='fence' && seen.has(at+2*s)))
      }
      assert.equal(!!d.boss,floor%3===0)
      assert.equal(d.rooms.size,12)
      assert.ok(d.signs.size>=22)
      assert.ok([...d.signs].every(([id,sign])=>d.tiles.has(id+sign.direction)))
      assert.equal([...d.loot.values()].filter(item => item === 'key').length, Number(!d.boss))
      assert.equal(d.monsters.filter(m=>m.boss).length, Number(!!d.boss))
      assert.equal(d.monsters.filter(m => m.kind === 'dragon').length, Number(d.final))
      assert.equal(d.fighting,false)
      if (!d.final) descend(d)
    }
  }
  assert.equal(maps.size,1200)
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
  assert.equal(foe.at,center+9)
  assert.equal(d.hero.at,center+2)
  assert.equal(d.fighting,true)
  assert.equal(d.moves,4)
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
  assert.equal(d.main,true)
  assert.equal(d.moves,4)
  assert.equal(m.at,center+3)
  d.spare.push('wand')
  d.equip(0)
  assert.equal(d.magic,2)
  assert.deepEqual(d.spare,['rose'])
  d.end()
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

test('movement can surround a bonus but main actions always advance combat',()=>{
  const d=arena()
  const foe=add(d,'ram',center+5)
  d.hero.hp=5
  assert.ok(d.move(center+2))
  assert.ok(d.use('tonic'))
  assert.ok(!d.quick('dash') && !d.use('mana'))
  assert.ok(d.move(center+2+4*cols))
  assert.equal(d.hero.at,center+2+2*cols)
  assert.equal(d.hero.hp,14)
  assert.equal(d.moves,0)
  assert.equal(d.move(d.hero.at+1),false)
  assert.equal(d.round,1)
  assert.ok(d.cast('bolt',foe.at))
  assert.deepEqual([d.moves,d.main,d.bonus,d.round],[4,true,true,2])
  assert.ok(d.quick('dash'))
  assert.equal(d.moves,7)
})

test('opportunity attacks are once per round; a bonus disengage or freeze protects the pony',()=>{
  for (const action of ['walk','disengage','frost']) {
    const d=arena()
    add(d,'jelly',center+1)
    if (action==='disengage') assert.ok(d.quick('disengage'))
    if (action==='frost') assert.ok(d.cast('frost',center+1))
    for (const id of [center-1,center,center-1]) assert.ok(d.move(id))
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
    d.end()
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
  assert.equal(d.main,true)
  assert.ok(d.heroes.every(p=>p.level===2))
  assert.equal(d.phase,'play')
})

test('every skill can be cast with a valid target and consumes the specified action',()=>{
  for (const [s,spec] of Object.entries(spells)) {
    const d=arena()
    const m=add(d,'archer',center+1,40)
    if (!d.hero.skills.includes(s)) {
      assert.equal(d.cast(s,m.at),false)
      d.hero.skills.push(s)
    }
    assert.ok(d.cast(s,d.targets(s)[0]),s)
    assert.equal(d.hero.mp,9-spec.cost,s)
    assert.equal(d.round,spec.quick?1:2,s)
    if (spec.quick) assert.equal(d.cast(s,d.targets(s)[0]),false,s)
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
  d.hero.at=d.crack-1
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
  assert.ok(e.choose(3))
})

test('refreshing in battle preserves sight, spent actions, dash movement and the next player',()=>{
  const d=new Dungeon(true,0)
  for (const input of [['move',216],['choose',1],['move',209],['dash'],['move',214]]) {
    assert.ok(d.command(input))
  }
  const resumed=Dungeon.restore(d.save())
  assert.deepEqual([resumed.moves,resumed.main,resumed.bonus],[6,true,false])
  assert.deepEqual(resumed.explored,d.explored)
  assert.deepEqual(resumed.visible,d.visible)
  for (const game of [d,resumed]) {
    game.command(['guard'])
    assert.equal(game.hero.name,'Skye')
    game.command(['end'])
  }
  assert.deepEqual(d,resumed)
})

test('Fireball branches grant larger reach, lingering fire or two hits at the center',()=>{
  for (const upgrade of ['inferno','scorch','twin']) {
    const d=arena()
    d.hero.skills.push('fireball')
    d.hero.known.push('fireball')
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

test('each class has two starters, ten distinct nodes and two specializations',()=>{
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
test('replacements keep upgrades in reserve and only camp lets a pony swap for free',()=>{
  const d=arena(), p=d.hero
  gainLevel(d,'fireball')
  gainLevel(d,'wall')
  assert.equal(d.phase,'mutation')
  assert.equal(new Set(d.mutationChoices).size,3)
  d.choose(0)
  gainLevel(d,'bolt')
  d.choose(0)
  assert.equal(p.upgrades.bolt,'thrift')
  gainLevel(d,'meteor')
  assert.equal(d.phase,'replace')
  assert.ok(!d.choose(9))
  d.choose(0)
  assert.equal(d.phase,'path')
  d.choose(1)
  assert.equal(p.path,'Chronomancer')
  assert.deepEqual(p.skills,['meteor','frost','fireball','wall'])
  assert.equal(d.cast('bolt',center),false)
  assert.ok(!d.command(['slot',0,0,'bolt']))
  d.hasKey=true
  d.exit=center+1
  d.move(d.exit)
  assert.equal(d.phase,'blessing')
  assert.ok(!d.command(['slot',0,0,'wall']))
  assert.ok(!d.command(['slot',0,4,'bolt']))
  assert.ok(!d.command(['slot',0,0,'stab']))
  assert.ok(d.command(['slot',0,0,'bolt']))
  assert.ok(d.command(['slot',0,3,'meteor']))
  assert.equal(d.cost('bolt'),1)
  assert.equal(p.skills.length,4)
  assert.equal(p.known.length,5)
  assert.equal(p.points,4)
  for (let stat=0;stat<4;stat++) assert.ok(d.command(['train',0,stat]))
  assert.ok(!d.command(['train',0,0]))
  assert.equal(p.stats[3],1)
  assert.equal(d.magic,1)
  d.choose(0)
  assert.deepEqual(p.skills,['bolt','frost','fireball','meteor'])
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
  assert.equal(d.round,3)
})

test('bonus stealth keeps the combat turn open for a main attack; no extra turn loop',()=>{
  const d=arena(false,['Trickster']), p=d.hero
  p.path='Assassin'
  p.skills.push('stab')
  add(d,'bat',center+1)
  add(d,'bat',center-1)
  add(d,'jelly',center+cols)
  for (const at of [center+1,center-1]) {
    p.mp=p.capacity
    assert.ok(d.cast('stealth',p.at))
    assert.equal(d.bonus,false)
    assert.equal(d.round,1)
    assert.ok(d.cast('stab',at))
  }
  assert.equal(d.kills,2)
  assert.equal(d.round,2)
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
  assert.equal(d.round,3)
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
  e.bag.mana=4
  e.choose(2)
  assert.equal(e.bag.mana,4)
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

test('stun, ranged interrupts and extra actions cannot duplicate an enemy phase',()=>{
  const d=arena(false,['Arcane'])
  d.hero.path='Chronomancer'
  const foe=add(d,'archer',center+5,50)
  for (let i=0;i<3;i++) assert.ok(d.cast('bolt',foe.at))
  assert.equal(d.round,3)
  assert.ok(d.log[0].includes('extra turn'))
  assert.ok(d.cast('bolt',foe.at))
  assert.equal(d.round,4)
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

test('co-op guard, bonus and cast order survive replay through all fifteen floors',async()=>{
  const {play}=await import('../scripts/playtest.mjs')
  const {d,passes}=play(['Guardian','Arcane'],0)
  assert.equal(d.phase,'won')
  assert.equal(d.floor,15)
  assert.equal(passes,0)
  for (const h of d.heroes) {
    assert.ok(h.path)
    assert.equal(h.skills.length,4)
    assert.ok(h.known.length>4)
    assert.ok(h.mutations.length>=4)
  }
  d.effects=[]
  assert.deepEqual(Dungeon.restore(d.save()),d)
})

test('backing out of an upgrade or replacement never awards a second level or point',()=>{
  const d=arena(),p=d.hero
  gainLevel(d,'bolt')
  assert.equal(d.phase,'upgrade')
  assert.ok(d.command(['reconsider']))
  assert.equal(d.phase,'learn')
  assert.equal(p.points,1)
  assert.ok(!d.command(['reconsider']))
  d.choose(d.lessons.findIndex(l=>l.spell==='fireball'))
  gainLevel(d,'wall')
  d.choose(0)
  gainLevel(d,'meteor')
  assert.equal(d.phase,'replace')
  assert.ok(d.command(['reconsider']))
  assert.equal(p.level,4)
  assert.equal(p.points,3)
  assert.equal(p.known.length,4)
  assert.ok(!p.upgrades.bolt)
  assert.ok(d.lessons.some(l=>l.spell==='meteor'))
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
  assert.ok(!d.command(['retrain',1,'fireball','swift']))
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
    const foe=add(d,'jelly',center-2,15)
    foe.root=2
    const before=d.hero.hp
    if (action==='dodge') assert.ok(d.move(center+1+cols))
    if (action==='kill') d.hit(caster,30,d.hero)
    d.end()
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

test('camp blessings can turn movement into attacks or decoys without spending the main action',()=>{
  const d=arena(),enemy=add(d,'jelly',center+1,12)
  d.blessings.add('cometBoots')
  d.blessings.add('veil')
  assert.ok(d.quick('dash'))
  assert.equal(enemy.hp,7)
  assert.equal(d.moves,7)
  assert.ok(d.main && !d.bonus)
  d.end()
  assert.ok(d.quick('disengage'))
  assert.equal(d.fields.get(center).kind,'decoy')
  assert.ok(d.main && !d.bonus)
})
