import { apple, berry, cloud, heart, ink, peel, pony, rect, sparkle, star, surface, type Pen } from './art'
import { col, Game, height, moves, personalities, position, row, width, type Actor, type Direction } from './game'
import { arrow, drawTrap, prizes, terrain } from './arcade-art'
import { glints, halo, inlay, laneLight, medallion } from './maze-scenery'

const w = width * 16, h = height * 16
const ponies = [false, true].map(blue => Array.from({ length: 12 }, (_, n) =>
  pony(blue, n % 6 === 5 ? 0 : n % 6, n % 6 === 5, n >= 6,n%6===1)))
const clouds = Array.from({ length: 10 }, (_, n) => cloud(n % 5, n%5===4,n>=5))
const food = { berry, apple, star }
const rainbow = ['#ff6aa5','#ffda6c','#78ffcd','#6dc9ff','#cb8dff']
const team = ['#ff82b5', '#65eaff']
const directions = Object.keys(moves) as Direction[]
const gleam=halo('#ffc644'), blush=halo('#ff4a78')
const auras=[halo('#ff6fab'),halo('#63edff')]
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function caption(g: Pen, x: number, y: number, text: string, color = '#fff3a1') {
  g.save()
  g.font = '15px "Press Start 2P"'
  g.textAlign = 'center'
  const pad = 8*text.length+2
  x = Math.round(Math.min(w*2-pad,Math.max(pad,x)))
  y = Math.round(Math.max(24,y))
  g.lineWidth = 5
  g.strokeStyle = '#271442'
  g.strokeText(text,x,y)
  g.fillStyle = color
  g.fillText(text,x,y)
  g.restore()
}
// Edge, highlight, top, face, shade, bottom and sparkle.
const walls = [
  ['#52319e','#fff2fc','#edbcff','#b685f2','#9059d8','#6338af','#ffddff'],
  ['#903c9c','#fff0ee','#ffbadd','#fd87c8','#db5cba','#a242a3','#ffb3d8'],
  ['#3f58bb','#e5feff','#9feeff','#6ec9f8','#508ce6','#4656b6','#abf7f6'],
  ['#ad3167','#fff6da','#ffb9b6','#ff7888','#e64b78','#b7336c','#ffd5bf'],
  ['#265994','#e0fff0','#91fbe0','#45d9c2','#249fb6','#3071a9','#8dffe0'],
  ['#4a53ac','#f4ffff','#c8f6ff','#9ad8ff','#7192f6','#635cd5','#edfffd'],
  ['#a34870','#fffde7','#ffed9e','#ffbd59','#f08751','#bd5363','#fff5ad'],
]
const rings = [walls[1], walls[6], walls[4], walls[2], walls[0]]

function maze(game: Game) {
  const g = surface(w, h)
  const solid = new Uint8Array(w * h)
  const wall = (x: number, y: number) => game.map[y]?.[x] === '#'
  // Expand joined edges before rounding the corners of each wall.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x >> 4, v = y >> 4
      if (!wall(u, v)) continue
      const sx = x % 16 < 8 ? -1 : 1, sy = y % 16 < 8 ? -1 : 1
      const dx = Math.min(x % 16, 15 - x % 16), dy = Math.min(y % 16, 15 - y % 16)
      const a = wall(u + sx, v), b = wall(u, v + sy)
      if (!a && dx < 3 || !b && dy < 3) continue
      if (!a && !b && dx + dy < 8) continue
      if (a && b && !wall(u + sx, v + sy) && dx + dy < 2) continue
      solid[y * w + x] = 1
    }
  }
  const stage = game.mapIndex
  function palette(x: number, y: number) {
    if (stage !== 6) return walls[stage]
    const depth = Math.min(x, w - 1 - x, y, h - 1 - y)
    return rings[Math.min(rings.length-1,Math.round(depth / 32))]
  }
  laneLight(g,stage)
  const points:number[]=[]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!solid[i]) {
        if (solid[i-w] || solid[i-w*2] || solid[i-1] || solid[i+1]) rect(g,x,y,1,1,'#130e32ac')
        else if (solid[i-w*4] || solid[i-2] || solid[i+2]) rect(g,x,y,1,1,'#110b2d4d')
        continue
      }
      const [edge, light, top, face, shade, bottom] = palette(x, y)
      let color = !solid[i + w] ? edge : !solid[i - w] ? light :
        !solid[i + w * 2] ? bottom : !solid[i - 1] ? top : !solid[i + 1] ? shade :
        !solid[i - 2 * w] ? top : !solid[i + w * 3] ? shade : face
      if (color === face) {
        if (stage===0 && (x+y)%33<5) color='#c093fa'
        if (stage===1 && (y+Math.floor(x/6)%2)%9<2) color='#ff9dd1'
        if (stage===2 && (x+Math.floor(y/7)*2)%14<2) color='#62bbeb'
        if (stage === 3 && (x + y) % 16 < 5) color = top
        if (stage === 4 && x % 10 === 4 && y % 8 === 4) color = top
        if (stage === 5 && (x + y) % 23 < 3) color = top
      }
      rect(g, x, y, 1, 1, color)
      if (color===face && !solid[i-3*w]) rect(g,x,y,1,1,'#ffffff38')
      if (color===face && !solid[i+4*w]) rect(g,x,y,1,1,'#3d14642b')
      if (color === light && solid[i + 2] === 0) rect(g, x, y, 1, 1, top)
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (solid[i] && !solid[i - w] && !solid[i - 1] && solid[i + 4]) {
        const light = palette(x, y)[1]
        rect(g, x + 1, y + 1, 3, 1, light)
        rect(g, x + 5, y + 1, 1, 1, light)
      }
    }
  }
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      if (!wall(u,v)) continue
      const k=Math.min(u,width-1-u)+7*v
      const tx=u*16+8,ty=v*16+7
      if (k%3===0 && (!wall(u-1,v) && !wall(u+1,v) || !wall(u,v-1) && !wall(u,v+1))) {
        const [,light,,,shade]=palette(tx,ty)
        inlay(g,tx,ty,stage,light,shade)
        points.push(tx*2,ty*2)
      }
      if (![v, v + 1].every(y => wall(u, y) && wall(u + 1, y))) continue
      if (wall(u - 1, v) && wall(u - 1, v + 1)) continue
      if (wall(u,v-1) && wall(u+1,v-1)) continue
      let end = u + 1
      while (wall(end + 1, v) && wall(end + 1, v + 1)) end++
      let bottom=v+1
      while (bottom+1<height && game.map[bottom+1].slice(u,end+1)==='#'.repeat(end-u+1)) bottom++
      const x = (end + u + 1) * 8, y = (v+bottom+1)*8-1
      if (x < 20 || x > w - 20) continue
      const [, light,,, shade] = palette(x, y)
      medallion(g,stage,x,y,end-u+1,shade,light)
      points.push(x*2,y*2)
    }
  }
  return {art:g.canvas,points}
}

export class Board {
  skin = 0
  backdrop?: ReturnType<typeof maze>
  map?: string[]
  facing = [1, 1]
  trails: {x: number, y: number}[][] = [[], []]
  lastTrail = 0
  private snacks = new Map<number,{time:number; big:boolean}>()
  private remaining = new Map<number,string>()

  render(g: Pen, game: Game, clock: number) {
    const reduced=motion.matches
    const time=reduced?600:clock
    if (!this.backdrop || this.map !== game.map) {
      this.map = game.map
      this.backdrop = maze(game)
      this.remaining.clear()
      this.snacks.clear()
      this.trails=[[],[]]
    }
    g.imageSmoothingEnabled = false
    g.drawImage(this.backdrop.art, 0, 0, w * 2, h * 2)
    if (!reduced) glints(g,game.mapIndex,this.backdrop.points,time)
    terrain(g,game,time)
    if (reduced || game.phase==='ready') this.snacks.clear()
    if (this.remaining.size!==game.food.size) {
      if (!reduced && game.phase!=='ready') {
        for (const [id,item] of this.remaining) {
          if (!game.food.has(id)) this.snacks.set(id,{time,big:item!=='dot'})
        }
      }
      this.remaining=new Map(game.food)
    }
    for (const [id,bite] of this.snacks) {
      const f=(time-bite.time)/(bite.big?500:285)
      if (f>=1) { this.snacks.delete(id); continue }
      const x=col(id)*32+16,y=row(id)*32+16
      const count=bite.big?10:5
      for (let n=0;n<count;n++) {
        const a=n*Math.PI*2/count+id, r=7+(bite.big?33:17)*Math.sqrt(f)
        const size=Math.ceil((bite.big?6:3)*(1-f))
        sparkle(g,x+Math.cos(a)*r,y+Math.sin(a)*r-f*10,size,bite.big?rainbow[n%5]:n%2?'#ffda68':'#fff5c4')
      }
    }
    for (const [id, item] of game.food) {
      const x = col(id) * 32 + 16, y = row(id) * 32 + 16
      if (game.food.size <= 10) {
        sparkle(g, x, y, 10 + Math.round(3 * Math.sin(time / 120)), '#ff87bc')
      }
      if (game.drops.has(id)) continue
      if (item === 'dot') {
        rect(g,x-3,y-3,6,7,'#ee945f')
        rect(g,x-4,y-2,8,4,'#ffcf7c')
        rect(g,x-2,y-4,4,7,'#ffe7a2')
        rect(g,x-2,y-3,3,3,'#fffbe4')
      } else if (item === 'star') {
        const bounce = Math.round(2 * Math.sin(time / 280))
        g.drawImage(gleam,x-32-bounce,y-32-bounce,64+bounce*2,64+bounce*2)
        g.drawImage(star, x - 17, y - 16 + bounce, 34, 32)
        sparkle(g, x + 15, y + 8, 3 + bounce, '#fff8aa')
        sparkle(g, x - 13, y - 11, 3 - bounce, '#fff8aa')
      } else {
        if (game.fruitRush) sparkle(g, x + 11, y - 8, Math.round(6 + Math.sin(time / 85) * 3), '#fffaae')
        g.drawImage(blush,x-23,y-23,46,46)
        g.drawImage(food[item], x - 14, y - 13, 28, 26)
        if (!reduced && (time+id*53)%3200<350) sparkle(g,x-5,y-4,4,'white')
        if (game.fruitHeals && game.lives < game.rules.hearts) g.drawImage(heart, x + 4, y - 18, 14, 12)
      }
    }
    for (const [id,item] of game.drops) {
      const x=col(id)*32+16, y=row(id)*32+16+Math.round(Math.sin(time/144)*2)
      const pulse=game.dropTime<2 && Math.floor(time/140)%2
      sparkle(g,x,y,23,pulse?'#ff7394':'#ffdf70')
      g.drawImage(prizes[item],x-15,y-15,30,30)
      sparkle(g,x+13,y-11,pulse?2:5,'white')
    }
    const draw = (a: Actor, fn: (x: number, y: number) => void) => {
      const pos = position(a)
      const x = Math.round(pos.x * 32) + 16, y = Math.round(pos.y * 32) + 16
      fn(x, y)
      if (x < 30 || x > 2 * w - 30) fn(x + (x < 30 ? 2 * w : -2 * w), y)
    }
    for (const { id, owner, kind, life } of game.traps) {
      const x = col(id) * 32, y = row(id) * 32
      rect(g, x + 6, y + 27, 20, 3, team[game.players.indexOf(owner)])
      if (life<1 && Math.floor(time/150)%2) g.globalAlpha=.55
      if (kind==='Fence') drawTrap(g,x+16,y+16,game.open(id,'left') && game.open(id,'right'))
      else if (kind==='Banana') g.drawImage(peel, x + 2, y + 3, 28, 24)
      else {
        g.drawImage(apple,x+2,y+2,28,26)
        for (const o of [10,19]) rect(g,x+o,y+13,3,5,ink)
      }
      g.globalAlpha=1
    }
    game.players.forEach((p, index) => {
      const trail = this.trails[index]
      if (reduced || game.phase==='ready') trail.length=0
      else if ((p.power || p.dash) && time - this.lastTrail > 25) {
        trail.unshift(position(p))
        trail.length = Math.min(15, trail.length)
      } else if (!p.power && !p.dash) trail.length = 0
      trail.forEach(({ x, y }, i) => {
        g.globalAlpha = 0.87 - i * 0.055
        const size=10-Math.floor(i/2)
        rect(g,x*32+16-size,y*32+16-size,size*2,size*2,rainbow[i%5])
        if (i%3===1) sparkle(g,x*32+16,y*32+16,size/2|0,'white')
      })
    })
    if (time - this.lastTrail > 25) this.lastTrail = time
    g.globalAlpha = 1
    game.clouds.forEach((c, i) => {
      if (c.rest > .85) return
      const scared = game.players.every(p => p.power > 1.8 || p.power && (reduced || Math.floor(time / 150) % 2))
      const offset = Math.round(Math.sin(time / 230 + i * 3) * 2)
      draw(c, (x, y) => {
        if (c.rest) {
          // Show a small silhouette before a caught cloud can hit again.
          g.globalAlpha=.45
          g.drawImage(clouds[personalities.indexOf(c.kind)],x-14,y-12,28,26)
          g.globalAlpha=1
          sparkle(g,x+10,y-8,3+Math.round(Math.sin(time/75)*2),'white')
          return
        }
        if (c.warp) g.globalAlpha = reduced || Math.floor(time/120)%2 ? .55 : .18
        rect(g,x-13,y+15,26,4,'#170e3299')
        const flap=reduced || game.freeze ? 0 : Math.round(Math.sin(time/155+i)*2)
        const blink=!reduced && !game.freeze && (time+i*816)%3650<115
        const sprite=clouds[(scared ? 4 : personalities.indexOf(c.kind))+(blink?5:0)]
        g.drawImage(sprite,x-23-flap,y-21+offset+flap,46+2*flap,42-flap)
        g.globalAlpha=1
        if (c.warp) caption(g,x,y-18,'!','#75efff')
        else if (game.freeze) g.drawImage(prizes.Snowflake,x-14,y-15,28,28)
        else if (game.slow) g.drawImage(prizes.Watch,x+8,y,16,16)
      })
    })
    const duo = game.mode !== 'classic'
    game.players.forEach((p, i) => {
      if (p.dir === 'left' || p.dir === 'right') this.facing[i] = p.dir === 'left' ? -1 : 1
      const gallop = !reduced && p.walking && game.phase !== 'hurt'
      const stride=time/(p.dash?45:75)
      const frame = gallop ? 1 + Math.floor(stride) % 4 : time % 3800 < 150 ? 5 : 0
      const bob = reduced?0:Math.round(gallop?-2*Math.cos(stride*Math.PI/2):Math.sin(time/320)*1.6)
      draw(p, (x, y) => {
        g.drawImage(p.power?gleam:auras[duo?i:this.skin],x-37,y-37,74,74)
        rect(g,x-16,y+19,32,5,'#160d32aa')
        g.save()
        g.translate(x, y + bob)
        if (p.magnet) {
          g.strokeStyle = '#ffeb76'
          g.lineWidth = 3
          g.beginPath()
          g.arc(0, 0, p.magnet * 240, 0, Math.PI * 2)
          g.stroke()
        }
        if (p.grace && (reduced || Math.floor(time / 90) % 2) || game.hidden(p)) g.globalAlpha = .55
        g.save()
        g.scale(this.facing[i], 1)
        if (!reduced && (game.phase === 'hurt' || p.spin || p.rest)) g.rotate((p.spin || p.rest || game.timer) * Math.PI * 2)
        g.drawImage(ponies[duo ? i : this.skin][frame + (p.power ? 6 : 0)], -29, -27, 58, 53)
        g.restore()
        if (game.phase === 'ready' || p.power) {
          sparkle(g, -23, -15, 4 + bob, '#ffec8f')
          sparkle(g, 24, 13, 4 - bob, '#fff')
        }
        if (p.bubble || p.shield || p.captured) {
          g.lineWidth = 4
          for (let j = 0; j < 10; j++) {
            g.strokeStyle = p.captured ? '#ff779a' : p.bubble ? '#a6f8ff' : rainbow[j % 5]
            g.beginPath()
            g.arc(0, 0, 29, j * Math.PI / 5, (j + 1) * Math.PI / 5 + .02)
            g.stroke()
          }
          if (p.bubble || p.captured) {
            g.fillStyle = '#89dfff66'
            g.beginPath()
            g.arc(0, 0, 29, 0, Math.PI * 2)
            g.fill()
            sparkle(g, -17, -18, 6, '#fff')
          }
        }
        if (p.shoe) g.drawImage(prizes.Horseshoe,9,6,20,20)
        if (p.butterfly) g.drawImage(prizes.Butterfly,-28,-22+bob*2,18,16)
        if (p.double) caption(g,-16,26,'2x')
        if (game.easy && p.waiting>.25 && game.phase==='playing') {
          for (const dir of directions) if (game.open(p.id,dir,p)) {
            const [dx,dy] = moves[dir]
            const r = 32+Math.round(3*Math.sin(time/160))
            arrow(g,dx*r,dy*r,dir,ink,4)
            arrow(g,dx*r,dy*r,dir,'#86ffce',3)
          }
        } else if (p.wish && p.wish!==p.dir && !p.captured && !p.rest) {
          const [dx,dy] = moves[p.wish]
          const ox=dx*28, oy=dy*29
          arrow(g,ox,oy,p.wish,ink,4)
          arrow(g,ox,oy,p.wish,duo ? team[i] : '#fff16e',3)
        }
        if (duo) {
          const offset = i ? 6 : -6
          for (let j = 0; j < 4; j++) {
            rect(g, offset - 9 + j * 2, -38 + j * 2, 18 - j * 4, 4, ink)
            rect(g, offset - 7 + j * 2, -38 + j * 2, 14 - j * 4, 2, team[i])
          }
          if (p.mischief || p.whistle) {
            g.font = '16px "Press Start 2P"'
            g.fillStyle = '#ffec65'
            g.fillText(p.mischief ? '?' : '!', -8, -41)
          }
        }
        g.restore()
        if (p.captured) caption(g,x,y+34,`${Math.ceil(p.captured)}s`,'#ffced4')
      })
      if (p.power) {
        const x = duo ? (i ? 600 : 32) : w - 84
        rect(g, x, 9, 168, 10, ink)
        const warning = p.power <= 1.8 && (reduced || Math.floor(time/150)%2)
        rect(g, x + 2, 11, Math.ceil(164 * p.power / game.rules.power), 6, warning ? '#ff4966' : duo ? team[i] : '#ffe962')
      }
    })
    if (game.blast && !reduced) {
      g.save()
      g.lineWidth=6
      g.globalAlpha=Math.min(.8,game.blast*2)
      for (const p of game.players) draw(p,(x,y)=>{
        rainbow.forEach((color,i)=>{
          g.beginPath()
          g.strokeStyle=color
          g.arc(x,y,(.8-game.blast)*900+i*6,0,Math.PI*2)
          g.stroke()
        })
      })
      g.restore()
    }
    for (const e of game.popups) {
      g.globalAlpha=Math.min(1,e.life*4)
      caption(g,e.x*32+16,e.y*32-10-(reduced?0:(.9-e.life)*34),e.text)
    }
    g.globalAlpha=1
  }
}
