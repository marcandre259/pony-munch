import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, moves, neighbour, tile, position, levels, width, height } from '../src/game.ts'

function frames(g, n) {
  for (let i = 0; i < n; i++) g.tick(1 / 60)
}

for (const mode of ['classic', 'rivals', 'friends']) test(`${mode}: all treats and clouds are reachable, no dead ends`, t => {
  const layouts = new Set()
  let index = 0
  // Exercise every possible opening draw, including the last map in the pool.
  t.mock.method(Math, 'random', () => (index + .5) / levels.length)
  for (; index < levels.length; index++) {
    const g = new Game(mode)
    if (mode !== 'rivals') g.selectLevel(index)
    assert.equal(g.mapIndex, index)
    layouts.add(g.map.join(''))
    assert.equal(g.map.length, height)
    assert.ok(g.map.every(line => line.length === width))
    const reachable = new Set([g.pony.id])
    for (const id of reachable) {
      const exits = Object.keys(moves).filter(dir => g.open(id, dir))
      assert.ok(exits.length >= 2, `dead end: ${id} in ${levels[index]}`)
      for (const dir of exits) reachable.add(neighbour(id, dir))
    }
    assert.ok([...g.food.keys()].every(id => reachable.has(id)))
    assert.ok(g.clouds.every(c => reachable.has(c.home)))
    assert.ok(g.players.every(p => reachable.has(p.home)))
    const gates = [...g.terrain.keys()].filter(id => g.shortcut(id)?.open || g.warpExit(id)!==id).length
    assert.equal(reachable.size, g.map.join('').split('.').length - 1 + gates)
    assert.equal([...g.food.values()].filter(i => i === 'apple' || i === 'berry').length, 8)
    if (mode !== 'classic') {
        assert.ok(g.clouds.length <= (mode==='friends'?4:3))
      assert.equal(g.map[8], '.'.repeat(width))
      assert.ok(g.map.every(line => line === [...line].reverse().join('')))
      for (const [id, item] of g.food) {
        const mirror = id + width - 1 - 2 * (id % width)
        assert.equal(g.food.get(mirror), item === 'apple' ? 'berry' : item === 'berry' ? 'apple' : item)
      }
    }
    assert.equal([...g.food.values()].filter(i => i === 'star').length, 4)
  }
  assert.equal(layouts.size, 10)
})

test('Rivals draws three distinct mazes, keeps them through pause and redraws on rematch', t => {
  let draw = .99
  t.mock.method(Math, 'random', () => draw)
  const g = new Game('rivals')
  assert.deepEqual(g.order, [9,8,7])
  draw = 0
  for (const index of [9,8,7]) {
    g.selectLevel(0)
    g.action()
    g.action()
    assert.equal(g.mapIndex, index)
    const friends = new Game('friends')
    friends.selectLevel(index)
    assert.deepEqual(g.map, friends.map)
    assert.deepEqual(g.food, friends.food)
    g.steer('left')
    g.steer('right', 1)
    g.seconds = .01
    frames(g, 1)
    assert.equal(g.phase, index === 7 ? 'won' : 'cleared')
    g.action()
  }
  assert.deepEqual(g.order, [0,1,2])
})

for (const mode of ['classic','friends']) test(`${mode}: choose a starting maze, then advance in order`, () => {
  const g = new Game(mode)
  g.selectLevel(3)
  g.selectLevel(-1)
  g.selectLevel(levels.length)
  for (let i = 3; i < levels.length; i++) {
    assert.equal(g.level, i)
    g.steer('right')
    if (mode === 'friends') g.steer('right', 1)
    g.selectLevel(0)
    assert.equal(g.level, i)
    g.food = new Map([[neighbour(g.pony.id, 'right'), 'berry']])
    frames(g, 11)
    assert.equal(g.phase, i === levels.length-1 ? 'won' : 'cleared')
    assert.equal(g.fullClear,false)
    g.action()
    assert.equal(g.canSelect, i === levels.length-1)
  }
  assert.equal(g.level, 0)
})

test('Candy Carnival and Crystal Peaks have extra escape tunnels in both directions', () => {
  for (const mode of ['classic','friends']) for (const [index, rows] of [[3,[4,8,12]], [5,[5,8]]]) {
    const g = new Game(mode)
    g.selectLevel(index)
    assert.deepEqual(g.map.flatMap((r,y) => r[0] === '.' ? [y] : []), rows)
    for (const y of rows) {
      assert.ok(g.open(tile(0,y), 'left'))
      assert.ok(g.open(tile(width-1,y), 'right'))
    }
  }
})

test('Classic fruit rescues a pony only on its last heart on every maze', () => {
  for (const index of levels.keys()) for (const lives of [1,2]) {
    const g = new Game()
    g.selectLevel(index)
    g.lives = lives
    g.pony.id = tile(2,8)
    g.steer('right')
    frames(g,11)
    assert.equal(g.score, 50)
    assert.equal(g.lives, 2)
  }
})

test('the pony waits for input, buffers a turn and can reverse between tiles', () => {
  const g = new Game()
  const start = position(g.pony)
  frames(g, 60)
  assert.deepEqual(position(g.pony), start)
  g.steer('right')
  frames(g, 4)
  g.steer('down')
  frames(g, 36)
  assert.equal(g.pony.dir, 'down')
  assert.equal(position(g.pony).x, 15)
  const before = position(g.pony)
  g.steer('up')
  assert.deepEqual(position(g.pony), before)
  frames(g, 3)
  assert.ok(position(g.pony).y < before.y)
  g.action()
  const paused = position(g.pony)
  frames(g, 120)
  assert.deepEqual(position(g.pony), paused)
  g.action()
  assert.equal(g.phase, 'playing')
})

test('side paths wrap both ways and award each treat once', () => {
  const g = new Game()
  g.pony.id = tile(0, 8)
  g.steer('left')
  frames(g, 11)
  assert.equal(g.pony.id, tile(width - 1, 8))
  g.steer('right')
  frames(g, 12)
  assert.equal(g.pony.id, tile(0, 8))
  assert.equal(g.score, 20)
  g.steer('left')
  frames(g, 12)
  assert.equal(g.score, 20)
})

test('power stars let the pony catch a cloud and expire after seven seconds', () => {
  const g = new Game()
  g.pony.id = tile(2, 1)
  g.steer('left')
  frames(g, 11)
  assert.equal(g.power, 7)
  assert.equal(g.score, 100)
  g.clouds[0].id = g.pony.id
  frames(g, 1)
  assert.equal(g.score, 300)
  assert.ok(g.clouds[0].rest > 0)
  assert.equal(g.lives, 3)
  g.clouds = []
  // Auto-cornering can take the pony to another star during this check.
  for (const [id,item] of g.food) if (item === 'star') g.food.delete(id)
  frames(g, 420)
  assert.equal(g.power, 0)
})

test('a hit costs one life; respawn preserves progress and game over allows replay', () => {
  const g = new Game()
  g.pony.score = 90
  const left = g.food.size
  for (let i = 2; i >= 0; i--) {
    g.steer('right')
    g.clouds[0].id = g.pony.id
    if (i < 2) {
      assert.equal(g.pony.grace,2)
      frames(g,1)
      assert.equal(g.lives,i+1)
      g.pony.grace=0
    }
    frames(g, 1)
    assert.equal(g.lives, i)
    assert.equal(g.phase, i ? 'hurt' : 'lost')
    frames(g, 61)
    assert.equal(g.phase, i ? 'ready' : 'lost')
    assert.equal(g.score, 90)
    assert.equal(g.food.size, left)
  }
  g.action()
  assert.equal(g.lives, 3)
  assert.equal(g.score, 0)
  assert.equal(g.phase, 'ready')
})

test('the last treat completes each level and winning allows a new run', () => {
  const g = new Game()
  for (const [index] of levels.entries()) {
    assert.equal(g.level, index)
    g.food = new Map([[neighbour(g.pony.id, 'right'), 'berry']])
    g.steer('right')
    frames(g, 11)
    assert.equal(g.phase, index === levels.length - 1 ? 'won' : 'cleared')
    assert.equal(g.fullClear,index===levels.length-1)
    assert.equal(g.score, (index + 1) * 50)
    g.action()
    assert.equal(g.phase, 'ready')
  }
  assert.equal(g.score, 0)
  assert.equal(g.level, 0)
})

function duo(mode = 'rivals') {
  const g = new Game(mode)
  g.clouds = []
  g.steer('left', 0)
  g.steer('right', 1)
  return g
}

test('both players must steer, then move independently and auto-turn at bends', () => {
  const g = new Game('rivals')
  g.steer('left', 0)
  g.action()
  g.action()
  frames(g, 60)
  assert.equal(g.phase, 'ready')
  assert.equal(g.seconds, 60)
  g.steer('right', 1)
  frames(g, 23)
  const [a, b] = g.players
  assert.equal(a.score, 10)
  assert.equal(b.score, 10)
  g.steer('right', 0)
  frames(g, 13)
  assert.equal(a.id, tile(9, 8))
  assert.equal(b.id, tile(17, 8))
  Object.assign(a, { id: tile(2, 1), fraction: 0, dir: 'left' })
  frames(g, 11)
  assert.equal(a.dir, 'down')
  assert.equal(a.power, 7)
  assert.equal(b.power, 0)
})

test('simultaneous arrivals share the last treat and end the round once', () => {
  const g = duo()
  g.food = new Map([[tile(12, 8), 'dot']])
  g.steer('right', 0)
  g.steer('left', 1)
  frames(g, 22)
  assert.deepEqual(g.players.map(p => p.score), [5, 5])
  assert.equal(g.phase, 'cleared')
  g.action()
  assert.deepEqual(g.players.map(p => p.score), [5, 5])
  assert.equal(g.phase, 'ready')
})

test('bubble holds only the rival; pause freezes time and fruit refills a spent item', () => {
  const g = duo()
  const [a, b] = g.players
  g.use(0)
  g.use(1)
  frames(g, 60)
  assert.equal(b.id, b.home)
  assert.equal(b.item, 'Bubble')
  assert.ok(a.score > 0)
  assert.equal(a.item, undefined)
  const left = g.seconds, held = b.bubble
  g.action()
  frames(g, 120)
  assert.equal(g.seconds, left)
  assert.equal(b.bubble, held)
  g.action()
  frames(g, 80)
  assert.equal(a.item, 'Magnet')
  assert.notEqual(b.id, b.home)
  const score = a.score
  g.use(0)
  assert.ok(a.score > score)
  assert.equal([...g.food.values()].filter(x => x === 'star').length, 4)
})

test('a banana catches only the other pony, and 10 dots give the next item', () => {
  const g = duo()
  const [a, b] = g.players
  a.item = 'Banana'
  g.use(0)
  g.steer('left', 1)
  for (let i = 0; i < width; i++) g.food.set(tile(i, 8), 'dot')
  frames(g, 44)
  assert.equal(a.spin, 0)
  assert.ok(b.spin > 0)
  assert.equal(g.traps.length, 0)
  frames(g, 66)
  assert.equal(a.item, 'Magnet')
  frames(g, 11)
  assert.equal(b.spin, 0)
})

test('mischief reverses steering; shield clears and blocks attacks until it expires', () => {
  const g = duo()
  const [a, b] = g.players
  a.item = 'Mischief'
  g.use(0)
  g.steer('right', 1)
  assert.equal(b.wish, 'left')
  b.item = 'Shield'
  g.use(1)
  assert.equal(b.mischief, 0)
  a.item = 'Whistle'
  g.use(0)
  assert.equal(b.whistle, 0)
  frames(g, 361)
  a.item = 'Whistle'
  g.use(0)
  assert.equal(b.whistle, 5)
  frames(g, 301)
  assert.equal(b.whistle, 0)
})

test('rival hits cost points, preserve the other player and allow safe respawn', () => {
  const g = new Game('rivals')
  const [a, b] = g.players
  a.score = 70
  g.clouds[0].id = a.id
  g.steer('left')
  g.steer('right', 1)
  frames(g, 1)
  assert.equal(a.score, 20)
  assert.equal(a.rest, 1)
  assert.equal(g.lives, 3)
  frames(g, 61)
  assert.ok(a.grace > 0)
  assert.ok(b.score > 0)
  assert.equal(g.phase, 'playing')
})

test('fruit returns twice, rounds time out, and rematch resets both scores and tricks', () => {
  const g = duo()
  for (let n = 0; n < 3; n++) {
    g.clouds = []
    for (const threshold of [30, 10]) {
      g.food.delete(tile(3, 8))
      g.seconds = threshold + .01
      frames(g, 1)
      assert.ok(g.food.has(tile(3, 8)))
    }
    g.players[1].score = 123
    g.seconds = .01
    frames(g, 1)
    assert.equal(g.phase, n === 2 ? 'won' : 'cleared')
    g.action()
    assert.equal(g.seconds, 60)
    if (n < 2) {
      assert.equal(g.players[1].score, 123)
      g.steer('left')
      g.steer('right', 1)
    }
  }
  assert.equal(g.score, 0)
  assert.equal(g.level, 0)
  assert.ok(g.players.every(p => p.item === 'Bubble'))
  g.restart('classic')
  assert.equal(g.players.length, 1)
  assert.equal(g.pony.item, undefined)
})

test('friends share damage protection, fruit healing, score and star power', () => {
  const g = new Game('friends')
  const [a, b] = g.players
  g.clouds[0].id = a.id
  g.clouds[1].id = b.id
  g.steer('left')
  g.steer('right', 1)
  frames(g, 1)
  assert.equal(g.lives, 2)
  assert.ok(b.grace > 0)
  assert.ok(!a.item && !b.item)
  g.clouds = []
  frames(g, 76)
  assert.equal(g.lives, 3)
  assert.equal(g.score, 100)
  Object.assign(b, { id: tile(2, 1), dir: 'left', fraction: 0 })
  frames(g, 11)
  assert.equal(a.power, 7)
  assert.equal(b.power, 7)
  assert.ok(!g.food.has(tile(1, 2)))
  assert.ok(g.food.has(tile(1, 3)))
  assert.ok(g.food.has(tile(23, 1)))
  assert.equal(g.seconds, 60)
})
