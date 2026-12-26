import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Dungeon,cols,steps,gear,gearPrice,rarity,slots,items,itemIds,prices,gifts} from '../src/dungeon.ts'
import {armorBlock,strikeBonus} from '../src/treasure.ts'

const start=cols*10+10
function room(coop=false) {
  const d=new Dungeon(coop,4)
  d.tiles.clear()
  for(let y=-8;y<=8;y++) for(let x=-8;x<=8;x++) d.tiles.add(start+y*cols+x)
  d.monsters=[]
  d.loot.clear()
  d.terrain.clear()
  d.explored.clear()
  d.heroes.forEach((p,i)=>p.at=start+i)
  d.exit=-1
  d.look()
  return d
}

test('every slot has twenty distinct pieces, and every supply reaches the market',()=>{
  assert.equal(Object.keys(gear).length,100)
  assert.equal(Object.keys(gifts).length,40)
  assert.equal(itemIds.length,20)
  for(const collection of [gear,gifts,items]) {
    const all=Object.values(collection)
    assert.equal(new Set(all.map(s=>s.name)).size,all.length)
    assert.ok(all.every(s=>s.info.length>0))
  }
  for(const slot of slots) {
    const ids=Object.keys(gear).filter(id=>gear[id].slot===slot)
    assert.equal(ids.length,20)
    assert.equal(new Set(ids.map(rarity)).size,3)
    for(const id of ids) assert.equal(gearPrice(id),{Common:8,Rare:16,Legendary:32}[rarity(id)])
  }
  const stock=new Set()
  const d=room()
  d.phase='shop'
  for(let floor=1;floor<=15;floor++) {
    d.floor=floor
    assert.equal(new Set(d.market).size,d.market.length)
    for(const [i,item] of d.market.entries()) {
      stock.add(item)
      d.bag[item]=0
      d.coins=prices[item]
      assert.ok(d.choose(i))
      assert.equal(d.coins,0)
      assert.equal(d.bag[item],1)
      assert.ok(!d.choose(i))
    }
  }
  assert.deepEqual(stock,new Set(itemIds))
})

test('all supplies spend one action and a single charge in solo and co-op',()=>{
  for(const coop of [false,true]) for(const item of itemIds) {
    const d=room(coop),p=d.hero
    const m=d.spawn('jelly',start+2)
    m.hp=m.max=30
    d.terrain.set(start-1,'trap')
    d.look()
    p.hp=10
    p.mp=1
    d.bag[item]=1
    d.guideSigns.clear()
    assert.ok(d.canUse(item),item)
    assert.ok(d.command(['use',item]),item)
    assert.equal(d.bag[item],0,item)
    assert.ok(!d.command(['use',item]),item)
    if (coop) {
      assert.equal(d.active,1,item)
      assert.equal(d.round,1,item)
      d.end()
    }
    assert.equal(d.round,2,item)
    if (item==='tonic' || item==='tea' || item==='honey' || item==='biscuit') assert.ok(p.hp>10,item)
    if (item==='mana' || item==='cordial' || item==='tea') assert.ok(p.mp>1,item)
    if (item==='smokeJar') assert.equal(p.stealth,2)
    if (item==='frostJar') assert.ok(m.chilled)
    if (item==='prismDust') assert.ok(m.marked)
    if (item==='seedBag') assert.equal(m.root,2)
    if (item==='gale') assert.ok(m.at>start+2)
    if (item==='flash') assert.ok(!d.terrain.has(start-1))
    if (item==='mapScroll') assert.ok(d.guideSigns.size)
    if (item==='whistle') assert.equal([...d.fields.values()].filter(f=>f.kind==='bunny').length,2)
    if (item==='echoStone') assert.equal(d.critIn(),1)
    if (['javelin','shuriken','bomb'].includes(item)) assert.ok(m.hp<30,item)
    if (item==='oil') assert.equal(d.fields.get(start+2).kind,'fire')
  }
})

test('unusable supplies cost nothing and throws respect cover and target distance',()=>{
  const d=room()
  for(const id of itemIds) d.bag[id]=1
  const far=d.spawn('jelly',start+5), near=d.spawn('jelly',start-2)
  d.tiles.delete(start-1)
  d.look()
  for (const id of ['tonic','mana','biscuit','cordial','tea','gale','frostJar','flash']) {
    assert.ok(!d.use(id),id)
    assert.equal(d.bag[id],1)
  }
  assert.equal(d.round,1)
  assert.ok(d.use('javelin'))
  assert.ok(far.hp<=0)
  assert.equal(near.hp,near.max)
})

test('dodge equipment triggers on the same step before control switches',()=>{
  for(const shoes of ['spur','dancer','thornstep','sparkstep','froststep','phantom','quakeStep','tide','sky','quarry']) {
    const d=room(true),p=d.hero
    const foe=d.spawn('jelly',start-1)
    d.look()
    p.mp=1
    p.shoes=shoes
    d.terrain.set(start-cols,'water')
    if (shoes==='tide') d.field(start+cols,'poison',2)
    if (shoes==='sky' || shoes==='quarry') d.terrain.set(start+cols,shoes==='sky'?'web':'trap')
    assert.ok(d.move(start+cols))
    assert.equal(d.active,1)
    assert.equal(d.round,1)
    if (shoes==='spur') assert.equal(foe.hp,foe.max-4)
    if (shoes==='dancer') assert.equal(p.mp,3)
    if (shoes==='thornstep') assert.equal(d.terrain.get(start),'trap')
    if (shoes==='sparkstep') assert.ok(foe.marked)
    if (shoes==='froststep') assert.equal(d.terrain.get(start-cols),'ice')
    if (shoes==='phantom') assert.equal(p.stealth,2)
    if (shoes==='quakeStep') assert.equal(foe.at,start-3)
    if (shoes==='tide') assert.ok(!d.fields.size)
    if (shoes==='sky') assert.equal(p.mp,2)
    if (shoes==='quarry') assert.equal(d.coins,2)
    assert.equal(p.hp,p.max)
  }
})

test('deterministic critical hits agree with the preview and trigger on-hit gear once',()=>{
  const d=room(),p=d.hero,m=d.spawn('jelly',start+1)
  m.hp=m.max=200
  m.damage=0
  p.weapon='hailblade'
  p.head='oracle'
  p.charm='rubyRing'
  p.shoes='leap'
  p.hp=10
  d.blessings.add('quickEye')
  d.blessings.add('radiance')
  d.look()
  const total=d.critIn()
  assert.equal(total,5)
  for(let n=total;n>0;n--) {
    const before=m.hp
    p.dodge=3
    assert.equal(d.critIn(),n)
    const expected=d.preview(m)
    assert.equal(expected,n===1 ? 8 : 3)
    d.move(m.at)
    assert.equal(before-m.hp,expected)
    assert.equal(p.hp,n===1?12:10)
  }
  assert.equal(p.dodge,0)
  assert.ok(m.marked)
  assert.equal(d.critIn(),total)
})

test('conditional bonuses use the actual angle, terrain, target and health',()=>{
  const d=room(),p=d.hero,m=d.spawn('beetle',start+4)
  m.face=4
  p.weapon='falcon'
  p.head='mask'
  p.charm='ash'
  d.field(m.at,'fire',2)
  assert.equal(strikeBonus(d,p,m),8)
  p.weapon='sickle'
  p.head='reedHat'
  p.charm='tusk'
  assert.equal(strikeBonus(d,p,m),0)
  d.terrain.set(m.at+cols,'water')
  m.hp=1
  assert.equal(strikeBonus(d,p,m),8)
  p.armor='silk'
  assert.equal(armorBlock(d,p,3,m),2)
  p.armor='pact'
  assert.equal(armorBlock(d,p,3,m),0)
  for (const s of steps.slice(0,2)) d.spawn('bat',start+s)
  assert.equal(armorBlock(d,p,3,m),2)
})

test('Phoenix protects once per floor, even if unequipped and put back on',()=>{
  const d=room(),p=d.hero
  p.armor='phoenix'
  d.hurt(p,100)
  assert.equal(p.hp,5)
  d.spare.push('bark')
  assert.ok(d.equip(0))
  assert.ok(d.equip(0))
  assert.equal(p.armor,'phoenix')
  d.hurt(p,100)
  assert.equal(p.hp,0)
})
