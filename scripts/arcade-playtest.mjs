// Reproducible keyboard players. No changes to actor positions, food or clocks.
import { pathToFileURL } from 'node:url'
import { Game, levels, moves, neighbour, width, height } from '../src/game.ts'

const styles = {
  beginner: { delay: 18, miss: .18, danger: 2, foresight: 0 },
  intermediate: { delay: 10, miss: .07, danger: 4, foresight: 1 },
  experienced: { delay: 5, miss: .01, danger: 6, foresight: 2 },
}
function rng(seed) {
  let n = seed
  return () => ((n = (Math.imul(n,1664525)+1013904223) >>> 0) / 2**32)
}
const dirs = Object.keys(moves)
const graphs = new Map()
function graph(g) {
  const states = [...g.terrain.keys()].filter(id=>g.shortcut(id)?.open)
  const key = `${g.mapIndex}/${g.mode==='classic'}/${states}`
  if (graphs.has(key)) return graphs.get(key)
  const edges = Array.from({length:width*height},(_,id)=>dirs.filter(d=>g.open(id,d)).map(d=>[d,g.warpExit(neighbour(id,d))]))
  const distances = edges.map((_,start)=>{
    const result = new Uint16Array(edges.length).fill(999)
    result[start] = 0
    const queue = [start]
    for (const at of queue) for (const [,next] of edges[at]) {
      if (result[next] !== 999) continue
      result[next] = result[at]+1
      queue.push(next)
    }
    return result
  })
  const value = {edges,distances}
  graphs.set(key,value)
  return value
}

function decide(g,p,style,random) {
  const {edges,distances} = graph(g)
  const at = p.fraction ? g.warpExit(neighbour(p.id,p.dir)) : p.id
  const partner = g.players.find(q=>q!==p)
  const rescue = partner?.captured && g.mode==='friends'
  const danger = g.clouds.filter(c=>!c.rest && !c.warp && distances[at][c.id]<=style.danger)
  const options = edges[at].filter(([d])=>g.open(at,d,p))
  if (!options.length) return
  if (random()<style.miss) return random()<.5 ? undefined : options[Math.floor(random()*options.length)][0]
  let best = -Infinity, dir
  for (const [d,id] of options) {
    const dist = distances[id]
    let score = (d===p.dir ? .25 : 0) + random()*.18
    if (id===p.id && p.fraction) score -= 1.35
    let nearest = 999
    for (const [tile,food] of g.food) {
      if (tile===at && g.food.size>1) continue
      const bonus = food==='star' && !p.power ? 2 : food!=='dot' && g.fruitHeals && g.lives<g.rules.hearts ? 1.5 : 0
      nearest = Math.min(nearest,dist[tile]-bonus)
    }
    score -= nearest
    if (rescue) score -= dist[partner.id]*2
    for (const tile of g.drops.keys()) if (dist[tile]<3) score += (3-dist[tile])*.8
    if (partner && !rescue && dist[partner.id]<3) score -= (3-dist[partner.id])*.6
    if (!p.dash && !p.grace && !g.freeze && !p.shoe) for (const c of danger) {
      const ahead = neighbour(c.id,c.dir)
      const gap = Math.min(dist[c.id],style.foresight ? dist[ahead]+.5 : 999)
      if (p.power>1 && gap<3) score += (3-gap)*.7
      else if (p.power<.6) score -= Math.max(0,style.danger-gap) * (gap<2 ? 2.8 : .95)
    }
    if (style.foresight && g.traps.some(t=>t.id===id && t.owner!==p)) score -= 4
    if (score>best) { best=score; dir=d }
  }
  if (p.mischief && style.foresight===2) return {left:'right',right:'left',up:'down',down:'up'}[dir]
  return dir
}

export function play(mode,difficulty,index,skill,seed,other=skill,campaign=false) {
  const g = new Game(mode,difficulty,rng(seed*99881+21))
  if (mode==='rivals' && campaign==='championship') g.selectChampionship(true)
  if (mode!=='rivals') g.selectLevel(index)
  const bots = g.players.map((_,i)=>({
    style:styles[i?other:skill], random:rng(seed*719+(i?23:1)), next:0, use:20,
  }))
  const map = g.mapIndex
  const order = seed%2 && bots.length===2 ? [1,0] : bots.map((_,i)=>i)
  let hits=0, saves=0, caught=0, drops=0, firstHit, last=0, idle=0, frame=0, heartsLost=0
  const tricks = new Set()
  g.sound = name=>{
    if (name==='hurt' || name==='lost') { hits++; firstHit??=frame/60 }
    if (name==='rescue' && g.message.startsWith('Rescued')) saves++
    if (name==='pop') caught++
    if (name==='dot'||name==='star'||name==='berry'||name==='apple') last=frame
  }
  const food = g.food.size
  let start = 0
  for (; frame-start<60*240 && !['won','lost'].includes(g.phase); frame++) {
    if (g.phase==='cleared') {
      if (!campaign) break
      g.action()
      start=last=frame
    }
    for (const i of order) {
      const p=g.players[i]
      const b = bots[i]
      if (frame>=b.next && !p.captured && !p.rest && !p.spin && !p.bubble) {
        const d = decide(g,p,b.style,b.random)
        if (d && (d!==p.dir || !p.walking || p.wish)) g.steer(d,i)
        b.next = frame + Math.round(b.style.delay*(.7+.6*b.random()))
      }
      if (mode==='rivals' && frame>=b.use && p.item && g.phase==='playing') {
        tricks.add(p.item)
        g.use(i)
        b.use = frame + 60 + b.random()*130
      }
    }
    const count = g.drops.size, hearts=g.lives
    g.tick(1/60)
    if (g.lives<hearts) heartsLost++
    if (g.dropTime && g.drops.size<count) drops+=count-g.drops.size
    if (g.phase==='playing') idle=Math.max(idle,frame-last)
    if (g.phase==='ready' && g.players.every(p=>!p.wish)) for (const b of bots) b.next=frame+1
  }
  return {map,lastLevel:g.level+1,won:['cleared','won'].includes(g.phase),stalled:frame-start>=60*240,
    time:frame/60,progress:1-g.food.size/food,hits,caught,saves,drops,firstHit,idle:idle/60,
    scores:g.players.map(p=>p.score),tricks:[...tricks],heartsLost}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2]??5)
  const cases = [
    ['classic','Cozy','beginner'],['classic','Practice','beginner'],['classic','Classic','beginner'],['classic','Classic','intermediate'],
    ['classic','Classic','experienced'],['classic','Expert','experienced'],['friends','Classic','beginner'],
    ['friends','Classic','intermediate'],['rivals','Classic','intermediate'],
  ]
  for (const [mode,difficulty,skill] of cases) {
    const campaign = process.argv.includes('--championship') ? 'championship' : process.argv.includes('--campaign')
    const results = (campaign ? [0] : levels).flatMap((_,i)=>Array.from({length:n},(_,s)=>play(mode,difficulty,i,skill,s+i*n,skill,campaign)))
    const mean = fn=>(results.reduce((sum,r)=>sum+fn(r),0)/results.length).toFixed(1)
    const wins = levels.map((_,i)=>results.filter(r=>r.map===i&&r.won).length)
    console.log(mode,difficulty,skill,`${results.filter(r=>r.won).length}/${results.length}`,
      mode==='rivals'?`P1 ${mean(r=>100*Number(r.scores[0]>r.scores[1]))}%`:campaign?`avg level ${mean(r=>r.lastLevel)}`:`[${wins}]`,
      'stalls',results.filter(r=>r.stalled).length,'avg seconds',mean(r=>r.time),
      'hearts lost',mean(r=>r.heartsLost),'clouds caught',mean(r=>r.caught),'drops',mean(r=>r.drops))
  }
}
