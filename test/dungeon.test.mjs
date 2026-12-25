import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Dungeon, bestiary, cols, rows, steps, xOf, yOf } from '../src/dungeon.ts'

const square = (x,y) => y * cols + x
const center = square(8,6)
function arena(coop = false) {
  const d = new Dungeon(coop,17)
  d.loot.clear()
  d.monsters = []
  d.tiles = new Set()
  for (let x=1;x<cols-1;x++) for (let y=1;y<rows-1;y++) d.tiles.add(square(x,y))
  d.heroes.forEach((p,i) => p.at = center + i)
  d.exit = square(16,10)
  return d
}
function add(d, kind, at, hp = bestiary[kind].hp) {
  const m = { kind, at, hp, max: hp, damage: bestiary[kind].hit, awake: false, warning: [], frozen: false }
  d.monsters.push(m)
  return m
}
function descend(d) {
  d.monsters = []
  d.hasKey = true
  d.hero.at = d.exit - 1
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
    for (let floor=1;floor<=5;floor++) {
      assert.equal(d.floor, floor)
      maps.add([...d.tiles].join())
      const seen = new Set([d.hero.at])
      for (const at of seen) {
        assert.ok(xOf(at)>0 && xOf(at)<cols-1 && yOf(at)>0 && yOf(at)<rows-1)
        for (const step of steps) {
          if (d.tiles.has(at+step) && at+step !== d.exit) seen.add(at+step)
        }
      }
      assert.equal(seen.size, d.tiles.size - Number(!d.final))
      const occupied = [...d.heroes,...d.monsters].map(actor => actor.at).concat([...d.loot.keys()])
      assert.equal(new Set(occupied).size, occupied.length)
      assert.ok(occupied.every(at => seen.has(at)))
      assert.equal([...d.loot.values()].filter(item => item === 'key').length, Number(!d.final))
      assert.equal(d.monsters.filter(m => m.kind === 'dragon').length, Number(d.final))
      assert.equal(d.fighting,false)
      if (!d.final) descend(d)
    }
  }
  assert.equal(maps.size,400)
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
  const d = new Dungeon(true,82,false,true)
  const chest = [...d.loot].find(([id,k]) => k === 'chest' && d.targets('blink').includes(id))[0]
  assert.equal(d.command(['move',-1]),false)
  assert.ok(d.command(['cast','blink',chest]))
  const restored = Dungeon.restore(d.save())
  assert.equal(restored.phase,'chest')
  assert.deepEqual(restored.offers,d.offers)
  assert.ok(d.command(['choose',1]))
  assert.ok(restored.command(['choose',1]))
  assert.equal(restored.active,1)
  assert.equal(restored.eclipse,true)
  assert.ok(restored.command(['guard']))
  assert.ok(d.command(['guard']))
  assert.deepEqual(restored,d)
  assert.equal(Dungeon.restore(restored.save()).round,2)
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
  assert.equal(d.hero.mp,7)
  d.loot.set(center+1,'mana')
  d.move(center+5)
  assert.equal(d.hero.at,center+1)
  assert.equal(d.bag.mana,2)
  const foe = add(d,'jelly',center+7)
  assert.deepEqual(d.route(center+5),[center+2])
  d.move(center+5)
  assert.equal(foe.at,center+6)
  assert.equal(d.stride,1)
})

test('walks pass a partner in exploration and never cut through a blocked tile', () => {
  const d = arena(true)
  d.move(center+3)
  assert.deepEqual(d.heroes.map(p=>p.at),[center+3,center+1])
  d.exit = center+2
  const path = d.route(center+4)
  assert.ok(!path.includes(d.exit))
  assert.equal(d.move(d.exit),false)
  assert.equal(d.active,1)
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
  d.guard()
  d.move(a.at+1)
  d.move(b.at-1)
  assert.equal(a.hp,0)
  assert.equal(d.hero,b)
  d.monsters=[]
  d.move(b.at+1)
  d.move(a.at)
  assert.equal(a.hp,7)
  assert.equal(d.hero,a)
  a.hp=1
  add(d,'jelly',a.at+1)
  d.move(a.at+1)
  d.move(b.at-1)
  d.monsters=[]
  d.move(b.at+1)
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
  const m = add(d,'jelly',center+4)
  d.loot.set(center+2,'chest')
  assert.ok(d.cast('blink',center+2))
  assert.equal(d.phase,'chest')
  assert.equal(d.hero.mp,5)
  assert.equal(d.guard(),false)
  assert.equal(m.at,center+4)
  assert.equal(new Set(d.offers).size,2)
  d.offers=['rose','fang']
  d.choose(0)
  assert.equal(d.attack,5)
  assert.equal(m.at,center+3)
  d.spare.push('wand')
  d.equip(0)
  assert.equal(d.magic,2)
  assert.deepEqual(d.spare,['rose'])
  assert.equal(d.hero.hp,16)
  d.cast('bolt',m.at)
  assert.equal(d.kills,1)
})

test('equipment and blessings modify hits, costs, guard and area effects', () => {
  const d = arena()
  const p = d.hero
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
  assert.equal(p.mp,7)
  p.hp=8
  p.weapon='fang'
  p.charm='shell'
  d.move(a.at)
  assert.equal(p.hp,9)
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
  d.use('mana')
  assert.equal(b.mp,7)
  assert.equal(d.bag.mana,0)
  const hidden=add(d,'jelly',center-4)
  d.tiles.delete(center-2)
  add(d,'bat',center+2)
  d.use('bomb')
  assert.deepEqual(d.monsters,[hidden])
  assert.equal(hidden.hp,5)
  assert.equal(d.bag.bomb,0)
})

test('either pony can take the party through the gate; blessings persist', () => {
  const d = arena(true)
  d.exit=center+2
  d.loot.set(center-1,'key')
  d.move(center-1)
  assert.ok(d.hasKey)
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
  d.floor=5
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
