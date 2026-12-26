import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, moves, presets, position, row, col, tile, levels, bonuses, neighbour } from '../src/game.ts'

function frames(g,n) {
  for (let i=0;i<n;i++) g.tick(1/60)
}
function start(level=0,mode='classic',difficulty='Classic') {
  const g=new Game(mode,difficulty,()=>.01)
  g.selectLevel(level)
  g.steer('right')
  if (g.players.length===2) g.steer('left',1)
  return g
}
function place(actor,x,y,dir='right',fraction=0) {
  const id=tile(x,y)
  Object.assign(actor,{id,dir,fraction})
  if ('wish' in actor) Object.assign(actor,{wish:undefined,reached:id})
}

test('presets set cloud counts, star duration and hearts; only solo gets a choice',()=>{
  for (const [name,count,hearts,power] of [['Cozy',2,5,10],['Practice',2,Infinity,10],['Classic',3,3,7],['Expert',4,3,5]]) {
    const g=new Game()
    g.selectDifficulty(name)
    assert.equal(g.lives,hearts)
    assert.equal(g.clouds.length,count)
    g.steer('right')
    g.selectDifficulty(name==='Classic'?'Expert':'Classic')
    assert.equal(g.difficulty,name)
    g.food.set(tile(13,8),'star')
    for (let i=0;i<20 && !g.power;i++) g.tick(1/60)
    assert.equal(g.power,power)
    g.restart('friends')
    assert.equal(g.rules,presets.Classic)
    g.selectDifficulty('Expert')
    assert.equal(g.rules,presets.Classic)
    g.restart('rivals')
    assert.equal(g.rules,presets.Classic)
    g.restart('classic')
    assert.equal(g.difficulty,name)
  }
})

test('Cozy heals with fruit and two hearts on clear, Practice never runs out',()=>{
  const g=start(0,'classic','Cozy')
  g.lives=1
  g.food=new Map([[tile(13,8),'apple']])
  frames(g,14)
  assert.equal(g.lives,2)
  assert.equal(g.phase,'cleared')
  g.action()
  assert.equal(g.lives,4)
  const practice=start(0,'classic','Practice')
  for (let i=0;i<8;i++) {
    practice.steer('right')
    practice.pony.grace=0
    practice.clouds[0].id=practice.pony.id
    frames(practice,62)
    assert.equal(practice.lives,Infinity)
    assert.equal(practice.phase,'ready')
    assert.equal(practice.canSelect,false)
  }
})

test('Candy Carnival and Rainbow Palace refill hearts before the next maze',()=>{
  for (const level of [3,6]) for (const [mode,difficulty] of [['friends','Classic'],['classic','Expert'],['classic','Cozy']]) {
    const g=start(level,mode,difficulty)
    g.lives=1
    g.food=new Map([[neighbour(g.pony.id,'right'),'dot']])
    frames(g,14)
    assert.equal(g.phase,'cleared')
    g.action()
    assert.equal(g.lives,g.rules.hearts)
  }
})

test('solo follows bends, accepts a late turn, and buffers turns outside the grace window',()=>{
  const g=start(), p=g.pony
  g.clouds=[]
  place(p,2,1,'left')
  frames(g,11)
  assert.equal(p.dir,'down')
  place(p,15,8,'right',.35)
  g.steer('down')
  assert.equal(p.dir,'down')
  assert.equal(p.fraction,0)
  place(p,15,8,'right',.78)
  g.steer('down')
  assert.equal(p.dir,'right')
  assert.equal(p.wish,'down')
  const before=position(p)
  g.steer('left')
  assert.deepEqual(position(p),before)
})

test('rapid turns in adjacent lanes of Cloud Castle keep the pony moving',()=>{
  const g=start(1), p=g.pony
  g.clouds=[]
  place(p,18,7,'down',.42)
  g.steer('right')
  assert.equal(p.dir,'down')
  assert.equal(p.wish,'right')
  frames(g,7)
  assert.equal(p.id,tile(18,8))
  assert.equal(p.dir,'right')
  frames(g,4)
  g.steer('up')
  frames(g,7)
  assert.equal(p.id,tile(19,8))
  assert.equal(p.dir,'up')
})

test('all mirrored features have valid lanes and closed gates never cut off treats',()=>{
  for (const mode of ['classic','friends']) for (const i of levels.keys()) {
    const g=start(i,mode)
    if (i) assert.ok(g.terrain.size)
    for (const [id,kind] of g.terrain) {
      assert.equal(g.terrain.get(tile(24-col(id),row(id))),kind)
      const bridge=g.shortcut(id) || kind==='warp'
      assert.equal(g.map[row(id)][col(id)],bridge?'#':'.')
      if (bridge) {
        assert.ok(Object.keys(moves).filter(d=>g.open(id,d)).length>=2)
        assert.ok(!g.food.has(id))
      }
    }
    for (g.elapsed=0;g.elapsed<12;g.elapsed++) {
      const visited=new Set([g.pony.id])
      for (const id of visited) {
        const exits=Object.keys(moves).filter(dir=>g.open(id,dir))
        assert.ok(exits.length>=2,`${levels[i]}: ${col(id)},${row(id)} at ${g.elapsed}s`)
        for (const dir of exits) visited.add(g.warpExit(neighbour(id,dir)))
      }
      assert.ok([...g.food.keys()].every(id=>visited.has(id)),`${levels[i]} at ${g.elapsed}s`)
    }
  }
})

test('steam, palace gates and clockwork junctions switch in mirrored pairs and pause safely',()=>{
  for (const [level,x,y,otherX,otherY,period] of [[6,5,4,4,7,6],[7,4,5,4,12,4],[8,4,4,5,3,5]]) {
    const g=start(level)
    g.clouds=[]
    const id=tile(x,y)
    g.elapsed=period-.01
    assert.ok(g.shortcut(id).open)
    assert.ok(g.shortcut(id).remaining<.02)
    assert.ok(!g.shortcut(tile(otherX,otherY)).open)
    g.action()
    frames(g,60)
    assert.ok(g.shortcut(id).open)
    g.action()
    frames(g,1)
    assert.ok(!g.shortcut(id).open)
    if (level===6) g.elapsed+=3
    assert.ok(g.shortcut(tile(otherX,otherY)).open)
    assert.ok(Object.keys(moves).filter(dir=>g.open(id,dir)).length>=2)
  }
})

test('summit rings carry ponies across the maze once and shield the exit',()=>{
  const g=start(9,'friends')
  for (const [i,p] of g.players.entries()) place(p,i?21:3,3,i?'left':'right',.99)
  place(g.clouds[0],4,13)
  frames(g,1)
  for (const [i,p] of g.players.entries()) {
    assert.equal(p.id,tile(i?20:4,13))
    assert.ok(p.grace && !p.captured)
  }
  frames(g,11)
  assert.equal(g.pony.id,tile(5,13))
})

test('Rivals championship plays every maze once, locks after start and rematches',()=>{
  const g=new Game('rivals','Classic',()=>.52)
  g.selectChampionship(true)
  assert.equal(new Set(g.order).size,10)
  for (let i=0;i<10;i++) {
    assert.equal(g.level,i)
    g.steer('right')
    g.steer('left',1)
    g.selectChampionship(false)
    assert.ok(g.championship)
    g.seconds=.01
    frames(g,1)
    assert.equal(g.fullClear,i===9)
    g.action()
  }
  assert.ok(g.championship)
  g.selectChampionship(false)
  assert.equal(g.order.length,3)
})

test('closing a rainbow gate permits exit and blocks new entry until it reopens',()=>{
  const g=start(6)
  g.clouds=[]
  g.elapsed=5.99
  place(g.pony,5,3,'down',.95)
  frames(g,1)
  assert.equal(g.pony.id,tile(5,4))
  assert.equal(g.open(tile(5,3),'down'),false)
  frames(g,11)
  assert.equal(g.pony.id,tile(5,5))
  g.elapsed=12
  assert.ok(g.open(tile(5,3),'down'))
})

test('teleports show a harmless warning and freeze while paused',()=>{
  const g=start(1)
  const c=g.clouds[0]
  place(c,4,3,'left',.99)
  place(g.pony,21,13,'left')
  frames(g,1)
  assert.equal(c.id,tile(21,13))
  assert.equal(c.warp,1.25)
  assert.equal(g.phase,'playing')
  g.action()
  frames(g,100)
  assert.equal(c.warp,1.25)
  g.action()
  frames(g,77)
  assert.equal(c.warp,0)
})

test('bushes hide ponies and grant a short safe exit',()=>{
  const g=start(2)
  place(g.pony,8,1)
  place(g.clouds[0],8,1,'left')
  assert.ok(g.hidden(g.pony))
  frames(g,12)
  assert.equal(g.phase,'playing')
  assert.ok(!g.hidden(g.pony))
  assert.ok(g.pony.grace>0)
})

test('candy belts speed up travel, currents reverse, ice builds speed and allows braking',()=>{
  const belt=start(3)
  place(belt.pony,2,1)
  frames(belt,8)
  assert.equal(belt.pony.id,tile(3,1))
  const sea=start(4)
  place(sea.pony,1,11,'up')
  assert.equal(sea.flow(sea.pony.id),'up')
  sea.elapsed=6
  assert.equal(sea.flow(sea.pony.id),'down')
  frames(sea,11)
  assert.equal(sea.pony.id,tile(1,11))
  const ice=start(5)
  ice.clouds=[]
  place(ice.pony,3,1)
  frames(ice,32)
  assert.ok(ice.pony.glide>1)
  ice.steer('left')
  assert.equal(ice.pony.glide,0)
})

test('six optional magic treats grant distinct effects and never block a clear',()=>{
  const effects={Carrot:'dash',Horseshoe:'shoe',Snowflake:'freeze','Golden apple':'double',Butterfly:'butterfly',Watch:'slow'}
  for (const item of bonuses) {
    const g=start()
    g.drops.set(tile(13,8),item)
    g.drops.set(tile(14,8),'Watch')
    g.food=new Map([[tile(13,8),'dot']])
    frames(g,11)
    const effect=effects[item]
    assert.ok(g[effect]||g.pony[effect],item)
    assert.equal(g.score,item==='Golden apple'?20:10)
    assert.equal(g.phase,'cleared')
    g.action()
    assert.equal(g.drops.size,0)
    assert.ok(!g[effect]&&!g.pony[effect])
  }
})

test('horseshoe absorbs one hit; a frozen cloud cannot move or hurt the pony',()=>{
  const g=start(),p=g.pony,c=g.clouds[0]
  c.id=p.id
  p.shoe=true
  frames(g,1)
  assert.ok(!p.shoe && p.grace)
  p.grace=0
  g.freeze=1
  const before=position(c)
  frames(g,6)
  assert.deepEqual(position(c),before)
  assert.equal(g.lives,3)
  g.freeze=0
  frames(g,1)
  assert.equal(g.phase,'hurt')
})

test('cloud catches increase in value and a single warning sounds before power ends',()=>{
  const g=start()
  const sounds=[]
  g.sound=s=>sounds.push(s)
  g.pony.power=2
  for (const c of g.clouds) c.id=g.pony.id
  frames(g,1)
  assert.equal(g.score,200+400+600)
  assert.equal(g.chain,3)
  frames(g,121)
  assert.equal(g.chain,0)
  assert.equal(sounds.filter(s=>s==='warning').length,1)
})

test('clouds chase, intercept, wander and guard different routes at the same junction',()=>{
  const decision = (kind,x,y,dir)=>{
    const g=new Game('classic','Expert',()=>.99)
    g.steer(dir)
    place(g.pony,x,y,dir)
    const c=g.clouds.find(c=>c.kind===kind)
    g.clouds=[c]
    place(c,5,4,'down')
    g.food=new Map([[tile(5,11),'star']])
    frames(g,1)
    return c.dir
  }
  assert.equal(decision('Grumpy',3,4,'right'),'left')
  assert.equal(decision('Sneaky',3,4,'right'),'right')
  assert.equal(decision('Sleepy',3,4,'right'),'left')
  assert.equal(decision('Sleepy',11,4,'left'),'down')
  assert.equal(decision('Grumpy',9,4,'right'),'right')
  assert.equal(decision('Greedy',9,4,'right'),'down')
})

test('a friend can rescue by touch or star; expiry costs one heart',()=>{
  for (const method of ['touch','star','timeout']) {
    const g=start(0,'friends')
    const [a,b]=g.players
    place(a,5,8)
    place(b,16,8)
    g.clouds[0].id=a.id
    frames(g,1)
    assert.equal(a.captured,6)
    assert.equal(g.lives,3)
    g.clouds=[]
    if (method==='touch') place(b,5,8)
    if (method==='star') g.food.set(tile(17,8),'star')
    if (method==='timeout') {
      g.food=new Map([[tile(1,1),'dot']])
      a.captured=.12
    }
    frames(g,12)
    assert.equal(a.captured,0)
    assert.equal(g.lives,method==='timeout'?2:3)
    assert.ok(a.grace && b.grace)
    if (method==='star') assert.ok(a.power && b.power)
  }
})

test('fruit pairs reward teamwork; back-to-back shared stars clear clouds',()=>{
  const g=start(0,'friends')
  const [a,b]=g.players
  for (const [x,item] of [[9,'berry'],[15,'berry'],[8,'star'],[16,'star']]) g.food.set(tile(x,8),item)
  place(a,10,8,'left')
  place(b,14,8)
  frames(g,11)
  assert.equal(g.score,250)
  frames(g,11)
  assert.ok(g.blast && a.power && b.power)
  assert.ok(g.clouds.every(c=>c.rest>0))
  // Matched fruit, two stars, two clouds and two adjacent dots.
  assert.equal(g.score,250+200+200+20)
})

test('fences block only the opponent, shields bypass traps, fake apples cost points',()=>{
  const g=start(0,'rivals')
  const [a,b]=g.players
  g.clouds=[]
  a.item='Fence'
  g.use(0)
  assert.ok(g.open(a.id+1,'left',a))
  assert.ok(!g.open(a.id+1,'left',b))
  b.shield=1
  assert.ok(g.open(a.id+1,'left',b))
  frames(g,242)
  assert.equal(g.traps.length,0)
  a.item='Fake fruit'
  place(a,10,8,'left')
  place(b,11,8,'left')
  b.score=100
  g.use(0)
  frames(g,11)
  assert.equal(b.score,20)
  assert.equal(g.traps.length,0)
})

test('swap trades exact positions and keeps points, inventory and brief safety',()=>{
  const g=start(0,'rivals')
  const [a,b]=g.players
  frames(g,5)
  a.score=200
  a.item='Swap'
  const before=g.players.map(position)
  g.use(0)
  assert.deepEqual(g.players.map(position),before.reverse())
  assert.ok(a.grace && b.grace)
  assert.equal(a.score,200)
  assert.equal(b.item,'Bubble')
})

test('Rivals refills mirrored lanes halfway, charges faster and doubles fruit in the final rush',()=>{
  const g=start(0,'rivals')
  g.clouds=[]
  g.food.clear()
  g.seconds=30.01
  frames(g,1)
  assert.ok(g.food.size>60)
  for (const id of g.food.keys()) assert.ok(g.food.has(tile(24-col(id),row(id))))
  g.pony.item=undefined
  g.pony.charge=5
  g.seconds=15.01
  frames(g,1)
  assert.equal(g.cost,5)
  assert.equal(g.pony.item,'Magnet')
  place(g.pony,2,8)
  frames(g,11)
  assert.equal(g.pony.score,100)
})

test('Rivals splits dots between simultaneous butterflies',()=>{
  const g=start(0,'rivals')
  g.clouds=[]
  for (const p of g.players) p.butterfly=1
  g.food=new Map([[tile(12,8),'dot']])
  frames(g,11)
  assert.deepEqual(g.players.map(p=>p.score),[5,5])
  assert.equal(g.phase,'cleared')
})

test('Rivals places paired bonuses even if all remaining dots are on the right',()=>{
  const g=start(0,'rivals')
  g.clouds=[]
  for (const id of g.food.keys()) if (col(id)<13) g.food.delete(id)
  g.elapsed=5.99
  frames(g,1)
  assert.equal(g.drops.size,2)
  for (const [id,item] of g.drops) assert.equal(g.drops.get(tile(24-col(id),row(id))),item)
  g.action()
  const time=g.dropTime
  frames(g,150)
  assert.equal(g.dropTime,time)
  g.action()
  frames(g,661)
  assert.equal(g.drops.size,0)
})
