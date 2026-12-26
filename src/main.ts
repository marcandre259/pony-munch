import Phaser from 'phaser'
import '@fontsource/press-start-2p/latin-400.css'
import './style.css'
import { cup, flag, heart, ink, pixels, pony, star, surface } from './art'
import { landscape, logo } from './sky'
import { Board } from './board'
import { Quest, type QuestSound } from './quest'
import { copyIcon } from './relics'
import { Game, levels, presets, type Difficulty, type Direction, type Mode, type Player } from './game'
import { arcadeGuide, arcadeNote, chooseMaze, mazePicker, showArcadeGuide, tips } from './arcade-ui'
import { ornaments } from './maze-scenery'
import { routeTips } from './mazes'

const $ = (s: string) => document.querySelector<HTMLElement>(s)!
const canvas = (s: string) => document.querySelector<HTMLCanvasElement>(s)!
const game = new Game('classic','Cozy')
const board = new Board()
const glyph = (lines: string[]) => pixels(lines, { x: ink })
const controls = {
  pause: glyph(['...........','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','.xxx...xxx.','...........']),
  play: glyph(['...........','..xx.......','..xxxx.....','..xxxxxx...','..xxxxxxxx.','..xxxxxxxxx','..xxxxxxxx.','..xxxxxx...','..xxxx.....','..xx.......','...........']),
  sound: glyph(['.....x.....','....xx..x..','...xxx...x.','xxxxxx.x..x','xxxxxx..x.x','xxxxxx..x.x','xxxxxx..x.x','xxxxxx.x..x','...xxx...x.','....xx..x..','.....x.....']),
  mute: glyph(['.....x.....','....xx.....','...xxx.....','xxxxxx.x..x','xxxxxx..xx.','xxxxxx..xx.','xxxxxx.x..x','xxxxxx.....','...xxx.....','....xx.....','.....x.....']),
}
logo(canvas('#title').getContext('2d')!)
document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href = heart.toDataURL()
const portraits = [pony(), pony(true)]
$('#flag').append(flag)
const mazeSelect = document.querySelector<HTMLButtonElement>('#maze-select')!
mazeSelect.onclick = () => chooseMaze(game,hud)
const roundButtons=document.querySelectorAll<HTMLButtonElement>('[data-rounds]')
roundButtons.forEach(b=>b.onclick=()=>{
  game.selectChampionship(b.dataset.rounds==='10')
  b.blur()
  hud()
})
for (let i = 0; i < 5; i++) {
  const g = surface(heart.width, heart.height)
  g.drawImage(heart, 0, 0)
  $('#lives').append(g.canvas)
}
const best: Record<string,number> = {}
const bestKey = () => game.mode==='friends' ? 'pony-friends-best' :
  game.difficulty==='Classic' ? 'pony-best' : 'pony-best-'+game.difficulty
let muted = false
try {
  const saved = localStorage.getItem('pony-difficulty')
  if (saved && Object.hasOwn(presets,saved)) game.selectDifficulty(saved as Difficulty)
  for (const key of ['pony-best','pony-best-Cozy','pony-best-Expert','pony-friends-best']) {
    best[key] = Number(localStorage.getItem(key)) || 0
  }
  muted = localStorage.getItem('pony-muted') === 'true'
} catch { /* Private storage may be unavailable. */ }
function store(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Play without persistence. */ }
}
const notes: Record<QuestSound, number[]> = {
  dot: [880], berry: [987, 1318], apple: [1046, 1568], star: [523, 659, 784, 1046, 1318],
  pop: [988, 1480, 1976], hurt: [392, 330, 262, 196], lost: [392, 330, 262, 196, 131],
  win: [523, 659, 784, 1046, 784, 1046, 1318, 1568], start: [523, 784],
  trick: [1175, 784, 1568], warning:[880,660,440], rescue:[784,988,1175,1568], blast:[659,988,1318,1568,1976,2349],
  step: [165, 220], bolt: [1568, 1175, 587, 294], frost: [2093, 1760, 2349, 2637],
  blink: [523, 1046, 1568, 2093], shield: [392, 523, 784],
}
let audio: AudioContext | undefined
function unlock() {
  if (muted || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
function sound(name: QuestSound) {
  if (!audio || muted) return
  const a = audio
  notes[name].forEach((freq, i) => {
    const t = a.currentTime + i * (name === 'step' ? .055 : .089)
    const osc = a.createOscillator(), gain = a.createGain()
    osc.type = name === 'dot' ? 'sine' : 'triangle'
    const pitch = name==='pop' && !delving ? 1+.16*Math.max(0,game.chain-1) :
      name === 'dot' && game.score % 20 === 0 ? 1.25 : 1
    osc.frequency.value = freq*pitch
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(name === 'dot' || name === 'frost' ? .032 : .098, t + .007)
    gain.gain.exponentialRampToValueAtTime(.0001, t + (name === 'dot' || name === 'step' ? .085 : .26))
    osc.connect(gain).connect(a.destination)
    osc.start(t)
    osc.stop(t + .27)
  })
}

game.sound = sound
const quest = new Quest(name => { unlock(); sound(name) },()=> {
  history.replaceState(null,'',location.pathname+location.search)
  selectMode(game.mode)
})
let delving = false
let sky = landscape(canvas('#sky'), 0)
let skyRegion = -1
function resize() {
  skyRegion=delving?quest.region:-1
  sky=landscape(canvas('#sky'),delving?skyRegion:game.mapIndex)
}
window.addEventListener('resize', resize)
const text = (n: number) => String(n).padStart(6, '0')
const names = ['Blossom', 'Skye']
const difficultyButtons = document.querySelectorAll<HTMLButtonElement>('[data-difficulty]')
difficultyButtons.forEach(b=>b.onclick=()=>{
  game.selectDifficulty(b.dataset.difficulty as Difficulty)
  store('pony-difficulty',game.difficulty)
  b.blur()
  hud()
})
$('#arcade-help').onclick=()=>{
  $('#arcade-help').blur()
  showArcadeGuide(game)
}
const modeButtons = document.querySelectorAll<HTMLButtonElement>('nav button')
const itemButtons = document.querySelectorAll<HTMLButtonElement>('.player button')
const compact = matchMedia('(pointer: coarse), (max-width: 650px)')
function showMode(mode: Mode) {
  const rivals = mode === 'rivals', solo = mode === 'classic'
  modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)))
  document.querySelectorAll<HTMLButtonElement>('.pick').forEach(b => b.disabled = !solo)
  $('.keys').hidden = $('.touch').hidden = !solo
  $('#duo').hidden = solo
  $('#hearts').hidden = rivals
  $('#timer').hidden = !rivals
  $('#star').replaceChildren(rivals ? portraits[0] : star)
  $('#best-icon').replaceChildren(rivals ? portraits[1] : cup)
  $('#star').classList.toggle('portrait', rivals)
  $('#best-icon').classList.toggle('portrait', rivals)
  $('#score-label').textContent = rivals ? names[0] : solo ? 'Score' : 'Team'
  $('#best-label').textContent = rivals ? names[1] : game.difficulty==='Practice' ? 'Treats' : 'Best'
  $('#score-label').classList.toggle('pink', rivals)
  $('#best-label').classList.toggle('blue', rivals)
  itemButtons.forEach(b => b.hidden = !rivals)
  $('#board').setAttribute('aria-label', solo ? 'Move with arrow keys or WASD. Collect treats and dodge clouds.' :
    'Blossom uses WASD. Skye uses arrow keys. Both players must move to start.' +
    (rivals ? ' Use Shift and Enter for tricks.' : ' Share hearts, points and stars.'))
}
function status(p: Player) {
  if (p.rest) return 'Cloud hit!'
  if (p.bubble) return `Trapped ${Math.ceil(p.bubble)}s`
  if (p.spin) return 'Slipping!'
  if (p.mischief) return `Reversed ${Math.ceil(p.mischief)}s`
  if (p.whistle) return `Targeted ${Math.ceil(p.whistle)}s`
  if (p.shield) return `Shield ${Math.ceil(p.shield)}s`
  if (p.power) return `Unicorn ${Math.ceil(p.power)}s`
  return ''
}
function hint() {
  const [a, b] = game.players
  if (game.phase === 'ready') {
    if (compact.matches) return a.wish ? 'Skye: swipe on the right half' : b.wish ? 'Blossom: swipe on the left half' : 'Both swipe to start: left half / right half'
    return a.wish ? 'Blossom ready! Skye: press an arrow' : b.wish ? 'Skye ready! Blossom: press WASD' : 'Both move to start: WASD + arrows'
  }
  const effects = game.players.map((p, i) => {
    const effect = status(p)
    return effect && `${names[i]}: ${effect}`
  }).filter(Boolean)
  if (game.fruitRush && game.phase === 'playing') return 'Fruit rush! Grab fruit to refill your trick.'
  if (game.mode==='friends' && game.players.some(p=>p.captured)) return 'Reach your friend before time runs out!'
  if (game.mode === 'friends' && game.power) return 'Grab another star for a rainbow blast!'
  if (effects.length) return effects.join('   /   ')
  return game.mode === 'friends' ? 'Fruit heals! Match fruit for +150 points.' :
    `Most points wins! Fruit or ${game.cost} treats refill your trick.`
}
let oldState = '', oldMap = 0, oldMode = ''
function hud() {
  const { score, phase, lives, level, players, mode, mapIndex, order } = game
  const rivals = mode === 'rivals'
  const select = mode==='classic' && game.canSelect
  const note = select ? '' : arcadeNote(game)
  const practice = game.difficulty==='Practice'
  const message = mode === 'classic' ? '' : hint()
  const seconds = Math.ceil(game.seconds)
  const current = [score, phase, lives, level, mapIndex, order.length, muted, mode, seconds, message, compact.matches, note, game.food.size,game.difficulty,
    ...players.map(p => `${p.score}:${p.item}:${p.charge}`)].join(':')
  if (current === oldState) return
  oldState = current
  if (mode !== oldMode) showMode(mode)
  if (mapIndex !== oldMap || mode !== oldMode) {
    oldMode = mode
    oldMap = mapIndex
    resize()
  }
  const key=bestKey()
  if (!rivals && !practice && score > (best[key]??0)) {
    best[key] = score
    store(key, String(score))
  }
  $('#difficulty').hidden=!select
  $('#rounds').hidden=!game.canSetRounds
  for (const b of roundButtons) b.setAttribute('aria-pressed',String(Number(b.dataset.rounds)===order.length))
  $('#pace').hidden=select || game.canSetRounds
  $('#arcade-note').hidden=select
  $('#pace').textContent=practice ? 'Practice' : mode==='classic' ? `${game.difficulty} · ${game.food.size} left` : `${game.food.size} left`
  $('#arcade-note').textContent=note
  $('#arcade-note').classList.toggle('urgent',game.rush || players.some(p=>!!p.captured || p.power>0 && p.power<=1.8))
  for (const b of difficultyButtons) b.setAttribute('aria-pressed',String(b.dataset.difficulty===game.difficulty))
  if (mode==='classic') $('#best-label').textContent=practice?'Treats':'Best'
  $('#score').textContent = text(rivals ? players[0].score : score)
  $('#best').textContent = practice ? String(game.food.size) : text(rivals ? players[1].score : best[key]??0)
  $('#hint').textContent = message
  if (rivals) {
    $('#seconds').textContent = `0:${String(seconds).padStart(2, '0')}`
    if (seconds === 60) $('#seconds').textContent = '1:00'
    $('#seconds').classList.toggle('urgent', game.rush)
    itemButtons.forEach((b, i) => {
      const p = players[i]
      b.querySelector('span')!.textContent = p.item ?? `${p.charge}/${game.cost}`
      b.title = p.item ? tips[p.item] : `Collect fruit or ${game.cost} treats to recharge.`
      b.disabled = !p.item || phase !== 'playing' || !!(p.rest || p.spin || p.bubble)
    })
  }
  $('#level').textContent = `${rivals ? 'Round' : 'Level'} ${level + 1}/${order.length}`
  $('#maze-name').title=routeTips[mapIndex]
  mazeSelect.title='Choose starting maze · '+routeTips[mapIndex]
  $('#maze-name').textContent = levels[mapIndex]
  mazeSelect.disabled = !game.canSelect
  mazeSelect.hidden = mazeSelect.disabled
  $('#lives').setAttribute('aria-label', practice?'Unlimited lives':String(lives))
  $('#lives').classList.toggle('many',game.rules.hearts===5)
  $('#lives').classList.toggle('unlimited',practice)
  document.querySelectorAll<HTMLCanvasElement>('#lives canvas').forEach((c, i) => {
    c.hidden=practice || i>=game.rules.hearts
    c.classList.toggle('empty', i >= lives)
  })
  const paused = phase === 'paused'
  $('#sound').replaceChildren(muted ? controls.mute : controls.sound)
  $('#sound').title = muted ? 'Enable sound (M)' : 'Mute sound (M)'
  $('#sound').setAttribute('aria-label', $('#sound').title)
  $('#q-sound').replaceChildren(copyIcon(muted ? controls.mute : controls.sound))
  $('#q-sound').title = $('#sound').title
  $('#q-sound').setAttribute('aria-label', $('#sound').title)
  $('#pause').replaceChildren(paused ? controls.play : controls.pause)
  $('#pause').title = paused ? 'Resume (Space)' : 'Pause (Space)'
  $('#pause').setAttribute('aria-label', $('#pause').title)
  const next = levels[order[level + 1]]
  const fruitTip = 'Down to one heart? Grab fruit to restore a heart.'
  const panels: Partial<Record<typeof phase, string[]>> = {
    paused: [game.difficulty, routeTips[mapIndex] + (game.difficulty==='Classic' ? ` ${fruitTip}` : ''), 'Resume'],
    lost: ['Game over', `Score: ${text(score)}`, 'Play again'],
    cleared: [game.fullHeal?'Full hearts!':'Level clear!', `Up next: ${next}. ${routeTips[order[level+1]]}`, 'Next level'],
    won: ['You win!', `Final maze cleared! Score: ${text(score)}`, 'Play again'],
  }
  if (rivals) {
    const [a, b] = players.map(p => p.score)
    const result = a === b ? 'A tie!' : `${names[a > b ? 0 : 1]} wins!`
    const scores = `Blossom: ${a} · Skye: ${b}`
    panels.paused = ['Rivals', `Most points across ${order.length} rounds wins. Use Shift or Enter for tricks. Recharge with fruit or ${game.cost} treats.`, 'Resume']
    panels.cleared = [`Round ${level + 1} over!`, `${scores} · Next: ${next}`, 'Next round']
    panels.won = [result, scores, 'Rematch']
  } else if (mode === 'friends') {
    panels.paused = ['Best Friends', 'Touch your trapped friend or grab a star within 6 seconds. Fruit heals. Chain two stars for a rainbow blast!', 'Resume']
  }
  const panel = panels[phase]
  $('#overlay').hidden = !panel
  if (panel) {
    const award=$('#award')
    award.hidden=phase!=='won' && phase!=='cleared'
    if (!award.hidden) {
      award.classList.toggle('full',game.fullClear)
      award.replaceChildren(...(game.fullClear?ornaments:[ornaments[mapIndex]]).map((art,i)=>{
        const icon=copyIcon(art)
        icon.style.animationDelay=`${i*75}ms`
        return icon
      }))
      if (game.fullClear) {
        if (rivals) panel[1]=`Championship · ${panel[1]}`
        else panel[1]=`All ${levels.length} mazes cleared! Score: ${text(score)}`
      }
    }
    $('#overlay h2').textContent = panel[0]
    $('.panel p').textContent = panel[1]
    $('#action').textContent = panel[2]
    $('#reset').hidden = !paused
  }
}
function selectMode(mode: Mode | 'dungeon') {
  if (mode === 'dungeon') {
    delving = true
    document.body.classList.add('delving')
    $('#quest').hidden = false
    quest.enter(!!board.skin)
    if (game.phase === 'playing') game.action()
    hud()
    modeButtons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode === mode)))
  } else {
    delving = false
    document.body.classList.remove('delving')
    $('#quest').hidden = true
    if (game.mode !== mode) game.restart(mode)
    showMode(mode)
    hud()
  }
  resize()
}
modeButtons.forEach(b => {
  b.onclick = () => {
    b.blur()
    const mode = b.dataset.mode as Mode | 'dungeon'
    history.replaceState(null,'',location.pathname + location.search + (mode === 'dungeon' ? '#dungeon' : ''))
    selectMode(mode)
  }
})
if (location.hash === '#dungeon') selectMode('dungeon')
window.addEventListener('hashchange', () => selectMode(location.hash === '#dungeon' ? 'dungeon' : game.mode))
itemButtons.forEach((b, i) => {
  b.onclick = () => input(i ? 'Enter' : 'Shift')
})

const keys: Record<string, Direction> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'up',
  a: 'left', d: 'right', s: 'down', w: 'up',
}
function input(key: string) {
  if (key === 'm') {
    muted = !muted
    store('pony-muted', String(muted))
  }
  unlock()
  if (keys[key]) game.steer(keys[key], game.mode !== 'classic' && key.startsWith('Arrow') ? 1 : 0)
  if (game.mode !== 'classic' && (key === 'Shift' || key === 'Enter') && ['ready','playing'].includes(game.phase)) {
    game.use(key === 'Shift' ? 0 : 1)
  } else if (key === 'Enter' && game.phase === 'ready') game.steer('right')
  else if (key === 'Space' || key === 'Enter' || key === 'p') game.action()
  if (key === 'Escape' && ['playing', 'paused'].includes(game.phase)) game.action()
  if (key === 'r') game.restart()
  hud()
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || mazePicker.open || (e.target instanceof Element && e.target.closest('#maze-picker'))) return
  const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key
  if (arcadeGuide.open) return
  if (delving) {
    if (e.target instanceof HTMLButtonElement && (key === 'Enter' || key === 'Space')) return
    if (e.repeat) {
      quest.repeat(key)
      if (keys[key] || key === 'Space' || key === 'Enter') e.preventDefault()
      return
    }
    if (key === 'm') input('m')
    else if (!quest.key(key)) return
    e.preventDefault()
    return
  }
  if (key==='?' || key==='h') {
    if (!e.repeat) showArcadeGuide(game)
    return
  }
  if (!keys[key] && !['r','p','m','Escape','Enter','Space','Shift'].includes(key)) return
  if (e.target instanceof HTMLButtonElement && (key === 'Enter' || key==='Space' && (e.target===mazeSelect || e.target.hasAttribute('data-rounds'))) && !(game.mode !== 'classic' && game.phase === 'playing')) return
  e.preventDefault()
  if (!e.repeat) input(key)
})
window.addEventListener('blur', () => {
  if (game.phase === 'playing') { game.action(); hud() }
})
$('#sound').onclick = () => input('m')
$('#q-sound').onclick = () => { $('#q-sound').blur(); input('m') }
$('#action').onclick = () => input('Enter')
$('#reset').onclick = () => input('r')
$('#pause').onclick = () => {
  if (['ready', 'playing', 'paused'].includes(game.phase)) input('Space')
}
document.querySelectorAll<HTMLButtonElement>('.pick').forEach((button, i) => {
  button.onclick = () => {
    board.skin = i
    unlock()
    game.sound(i ? 'berry' : 'apple')
  }
})
for (const original of document.querySelectorAll<HTMLButtonElement>('.touch button')) {
  const key = original.dataset.key!
  const small = original.cloneNode() as HTMLButtonElement
  $('#arrows').append(small)
  for (const b of [original, small]) {
    const g = surface(9, 9)
    g.translate(4.5,4.5)
    g.rotate(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(key) * Math.PI / 2)
    g.drawImage(glyph(['....x....','...xxx...','..xxxxx..','.xxxxxxx.','xxxxxxxxx','...xxx...','...xxx...','...xxx...','...xxx...']), -4.5, -4.5)
    b.append(g.canvas)
  }
}
// A restored RPG run can already have a level-up dialog on screen.
document.querySelectorAll<HTMLButtonElement>('footer [data-key]').forEach(b => {
  b.onclick = () => input(b.dataset.key!)
})
const swipes = new Map<number, { x: number, y: number, right: boolean, last?: string }>()
$('#board').onpointerdown = e => {
  $('#board').setPointerCapture(e.pointerId)
  swipes.set(e.pointerId, { x: e.clientX, y: e.clientY, right: e.clientX > innerWidth / 2 })
  unlock()
}
$('#board').onpointermove = e => {
  const start = swipes.get(e.pointerId)
  if (!start) return
  const dx = e.clientX - start.x, dy = e.clientY - start.y
  const threshold = Math.max(9,Math.min(15,$('#board').clientWidth/36))
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return
  const key = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'a' : 'd' : dy < 0 ? 'w' : 's'
  if (key!==start.last) input(start.right ? { a: 'ArrowLeft', d: 'ArrowRight', w: 'ArrowUp', s: 'ArrowDown' }[key] : key)
  start.last=key
  start.x = e.clientX
  start.y = e.clientY
}
$('#board').onlostpointercapture = e => { swipes.delete(e.pointerId) }

class Arcade extends Phaser.Scene {
  texture!: Phaser.Textures.CanvasTexture
  clock = 0
  create() {
    this.texture = this.textures.createCanvas('maze', 800, 544)!
    this.add.image(0, 0, 'maze').setOrigin(0)
    hud()
  }
  update(_time: number, delta: number) {
    if (delving) {
      if (skyRegion!==quest.region) resize()
      sky(_time,false)
      quest.render()
      return
    }
    // Freeze in place, including the respawn timer. Leave the user's pause
    // state untouched even if the guide is closed and reopened in one frame.
    if (arcadeGuide.open || mazePicker.open) return
    const dt = Math.min(0.1, delta / 1000)
    const steps = Math.ceil(dt * 60)
    for (let i = 0; i < steps; i++) game.tick(dt / steps)
    if (game.phase !== 'paused') this.clock += dt * 1000
    hud()
    sky(this.clock, game.phase === 'cleared' || game.phase === 'won')
    board.render(this.texture.context, game, this.clock)
  }
}
new Phaser.Game({
  type: Phaser.CANVAS, parent: 'board', width: 800, height: 544, pixelArt: true,
  scene: Arcade, banner: false, audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
})
