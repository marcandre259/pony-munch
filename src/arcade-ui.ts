import { cloud } from './art'
import { prizes } from './arcade-art'
import { bonusTips, bonuses, levels, personalities, presets, tricks, type Difficulty, type Game, type Player, type Trick } from './game'
import { routeTips } from './mazes'
import { preview } from './maze-scenery'

export const tips: Record<Trick, string> = {
  Bubble: 'Trap your rival for 2 seconds.',
  Magnet: 'Collect nearby dots and fruit.',
  Banana: 'Drop a peel to spin your rival.',
  Mischief: 'Reverse rival controls for 4 seconds.',
  Shield: 'Block sabotage for 6 seconds.',
  Whistle: 'Send clouds after your rival for 5 seconds.',
  Swap: 'Trade places. Both ponies get a moment of safety.',
  Fence: 'Block this tile for your rival for 4 seconds.',
  'Fake fruit': 'Drop a fake apple. It costs your rival up to 80 points.',
}
const descriptions: Record<Difficulty,string> = {
  Cozy: '5 hearts. Slower clouds. Fruit heals. Stars last 10 seconds.',
  Classic: '3 hearts. Stars last 7 seconds. At one heart, fruit heals.',
  Expert: '3 hearts. Four fast clouds. Stars last 5 seconds. Fruit gives points only.',
  Practice: 'Unlimited hearts at Cozy speed. Practice scores stay out of the records.',
}
const behavior = [
  'Chases the nearest pony.', 'Tries to cut you off at the next turn.',
  'Wanders until you get close.', 'Guards fruit and stars.',
]
const portraits = personalities.map((_,i)=>cloud(i,false))
const $ = (s: string) => document.querySelector<HTMLElement>(s)!
export const arcadeGuide = document.querySelector<HTMLDialogElement>('#arcade-guide')!
export const mazePicker = document.querySelector<HTMLDialogElement>('#maze-picker')!
export function chooseMaze(g:Game,refresh:()=>void) {
  const grid=$('#maze-grid')
  grid.replaceChildren()
  const cards=levels.map((name,i)=>{
    const card=document.createElement('button')
    card.setAttribute('aria-current',String(i===g.mapIndex))
    const num=document.createElement('em'), title=document.createElement('b'), tip=document.createElement('span')
    num.textContent=String(i+1).padStart(2,'0')
    title.textContent=name
    tip.textContent=routeTips[i]
    card.append(preview(i,g.mode==='friends'),num,title,tip)
    card.onclick=()=>{
      g.selectLevel(i)
      mazePicker.close()
      $('#maze-select').blur()
      refresh()
    }
    grid.append(card)
    return card
  })
  $('#maze-picker .guide-top button').onclick=()=>mazePicker.close()
  mazePicker.onkeydown=e=>{
    const i=cards.findIndex(c=>c===document.activeElement)
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const step:Record<string,number>={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}
    if (/^[0-9]$/.test(e.key)) cards[(Number(e.key)+9)%10].click()
    else if (i>=0 && step[e.key]) cards[i+step[e.key]]?.focus()
    else return
    e.preventDefault()
  }
  mazePicker.showModal()
  cards[g.mapIndex].focus()
}
const name = (game: Game,p: Player) => p===game.pony?'Blossom':'Skye'

export function arcadeNote(g: Game) {
  if (g.phase==='lost') return 'Try another maze or start again.'
  if (g.phase==='won' || g.phase==='cleared') return g.mode==='rivals' ? 'Round complete!' : 'All treats collected!'
  const trapped = g.players.find(p=>p.captured)
  if (trapped) return `Save ${name(g,trapped)}! Touch them or get a star · ${Math.ceil(trapped.captured)}s`
  if (g.mode==='classic' && g.phase==='ready' && g.pony.grace) return 'Move to continue. You have a short shield!'
  if (g.easy && g.pony.waiting>.25) return 'Pick a green arrow to keep moving.'
  if (g.phase==='ready' && !g.canSelect) return routeTips[g.mapIndex]
  if (g.mode==='friends' && g.canSelect) return 'Touch a trapped friend or grab a star to save a heart.'
  if (g.mode==='rivals' && g.rush) return 'Final rush! Fruit 100 pts · Tricks every 5 treats'
  if (g.message) return g.message
  const effects:string[] = []
  if (g.freeze) effects.push(`Frozen ${Math.ceil(g.freeze)}s`)
  else if (g.slow) effects.push(`Slow ${Math.ceil(g.slow)}s`)
  for (const p of g.mode==='friends' ? [g.pony] : g.players) {
    const effect = p.power ? `Unicorn ${Math.ceil(p.power)}s` : p.dash ? `Dash ${Math.ceil(p.dash)}s` :
      p.double ? `2× ${Math.ceil(p.double)}s` : p.butterfly ? `Butterfly ${Math.ceil(p.butterfly)}s` :
      p.shoe ? 'Protected' : ''
    if (effect) effects.push((g.mode==='rivals'?name(g,p)+' ':'')+effect)
  }
  if (effects.length) return effects.join(' · ')
  if (g.mode==='classic' && g.lives===1 && g.fruitHeals) return 'One heart left! Eat fruit to heal.'
  const match = g.players.find(p=>p.match)
  if (match) return `${match===g.pony?'Skye':'Blossom'}: match the ${match.fruit} for +150 · ${Math.ceil(match.match)}s`
  if (g.mapIndex===4) return `Currents reverse in ${Math.ceil(6-g.elapsed%6)}s`
  if (g.mapIndex===7) return `Steam shifts in ${Math.ceil(4-g.elapsed%4)}s · Use dark vents`
  if (g.mapIndex===8) return `Gears turn in ${Math.ceil(5-g.elapsed%5)}s · Follow mint arrows`
  if (g.mapIndex===6 || g.mapIndex===9) return `Gates change in ${Math.ceil(3-g.elapsed%3)}s · Yellow means closing`
  if (g.retreat) return 'Clouds are heading home. Still dangerous!'
  return routeTips[g.mapIndex]
}

export function showArcadeGuide(g: Game) {
  const solo = g.mode==='classic', rivals = g.mode==='rivals'
  $('#arcade-guide .guide-top button').onclick = ()=>arcadeGuide.close()
  $('#arcade-title').textContent = solo ? `Classic · ${g.difficulty}` : rivals ? '2P Rivals' : '2P Best Friends'
  const body = $('#arcade-info')
  body.replaceChildren()
  const line = (text: string, image?: HTMLCanvasElement) => {
    const row = document.createElement('div')
    if (image) row.append(image)
    row.append(text)
    body.append(row)
  }
  const title = (text: string) => {
    const heading = document.createElement('h3')
    heading.textContent = text
    body.append(heading)
  }
  line(solo ? 'Use the arrows, WASD or swipe. Eat every treat. Pick a starting maze by tapping its name.' :
    'Blossom: WASD or swipe on the left. Skye: arrows or swipe on the right. Both ponies must move to start.')
  line('Choose a direction early. A small arrow shows your next turn. Ponies follow bends automatically. Reverse at any time. Press H for this guide or Space to pause.')
  title(levels[g.mapIndex])
  line(routeTips[g.mapIndex])
  if (g.mapIndex>=6) line('Green timer: open. Yellow !: closing soon. Red timer: blocked until it runs out. You can finish crossing safely.')
  if (g.mapIndex===9) line('Enter a violet ring to jump to the matching ring above or below. You get a short shield on arrival.')
  if (!rivals) {
    line('Click the maze name before starting. Choose with arrows and Enter, or press 1–9 or 0 for level 10.')
    line('Clear Candy Carnival and Rainbow Palace to refill all hearts. Start at level 1 to earn all ten maze badges in one run.')
  }
  if (solo) {
    title('Solo difficulty')
    for (const d of Object.keys(presets) as Difficulty[]) line(`${d} · ${descriptions[d]}`)
    line('Clear a maze to recover a heart (two on Cozy). Press R or pause and restart to change difficulty.')
  } else if (rivals) {
    title(`Highest total after ${g.order.length} rounds wins`)
    line('Choose 3 random mazes or Championship for all 10 in random order. Restart to change match length.')
    line('Each round lasts up to 60 seconds. Cloud hits cost 50 points. Dots refill halfway. Fruit returns at 30 and 10 seconds. In the last 15 seconds fruit scores double and tricks charge twice as fast.')
    line('Use Shift (Blossom), Enter (Skye) or tap your trick. Eat fruit or 10 treats to refill. Traps have a stripe in their owner’s color.')
    for (const t of tricks) line(`${t} · ${tips[t]}`)
  } else {
    title('Share three hearts and clear every maze')
    line('Save your friend within 6 seconds by touching them or grabbing a star. If time runs out or both get caught, lose one heart. Fruit restores a heart.')
    line('Both eat the same kind of fruit within 6 seconds for 150 extra points. Stars power both ponies. Get another star while powered to clear the clouds in a rainbow blast.')
  }
  title('Storm clouds')
  line('Stars turn you into a unicorn. Catch clouds for 200, 400, 600, then 800 points. When the bar flashes, get clear! Clouds occasionally retreat but still hurt.')
  personalities.forEach((kind,i)=>line(`${kind} · ${behavior[i]}`,portraits[i]))
  title('Magic treats')
  line('These appear briefly. Pick one up to activate it.'+(g.mode==='friends'?' Both ponies get the effect.':''))
  for (const item of bonuses) line(`${item} · ${bonusTips[item]}.`,prizes[item])
  arcadeGuide.showModal()
  arcadeGuide.scrollTop = 0
}
