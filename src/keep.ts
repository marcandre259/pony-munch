import { rect, sparkle, surface, type Pen } from './art'
import { cols, rows, xOf, yOf, steps, type Dungeon, type Spell, type Effect, type Command } from './dungeon'
import { adventurer, beasts, door, icons, lock, treasures } from './relics'

const cell = 48, width = cols * cell, height = rows * cell
const viewCols = 19, viewRows = 15
const X = (id: number) => xOf(id) * cell
const Y = (id: number) => yOf(id) * cell
const gates = [door(false), door(true)]
const themes = [
  ['#544b89','#504780','#7267a3','#9081c9','#544b94','#39316d','#82fdca'],
  ['#785073','#71496b','#996384','#cc89a2','#90567c','#5b355d','#ffde75'],
  ['#3d628c','#395e86','#577eae','#74c8ec','#427eaf','#2a507e','#83ffff'],
  ['#426371','#405d69','#558596','#80bc9d','#4d8783','#2d515f','#eea6ff'],
  ['#674680','#614179','#8f629f','#c982d0','#854797','#4a2968','#ff89af'],
]
function random(seed: number) {
  return (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 0x100000000 * max)
  }
}
function glow(g: Pen, x: number, y: number, r: number, color: string) {
  const light = g.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0,7) + '00')
  g.fillStyle = light
  g.fillRect(x - r, y - r, 2*r, 2*r)
}
function oval(g: Pen, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  g.fill()
}

export function nightSky(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  const rnd = random(7845)
  const w = canvas.width = Math.round(470 * innerWidth / innerHeight), h = canvas.height = 470
  const sky = g.createLinearGradient(0, 0, 0, h)
  ;['#21174d','#49318a','#9355b9','#f78fb3','#f9b590'].forEach((c, i) => sky.addColorStop(i / 4, c))
  g.fillStyle = sky
  g.fillRect(0,0,w,h)
  for (let i = 0; i < w * .45; i++) sparkle(g, rnd(w), rnd(290), i % 8 ? 1 : 3, i % 3 ? '#fcf4fa' : '#ffd891')
  const mx = Math.round(w * .91)
  glow(g,mx,76,80,'#ffc9df70')
  oval(g,mx,76,29,29,'#ffffd6')
  oval(g,mx + 9,68,26,26,'#513487')
  sparkle(g,mx + 9,74,6,'#fffadb')
  for (let i = 0; i < w / 15; i++) {
    const x = rnd(w), y = 110 + rnd(206)
    for (let j = 0; j < 4; j++) rect(g,x + rnd(50),y + j*4,8 + rnd(48),3,'#ffd2f026')
  }
  for (let x = 0; x < w; x++) {
    const y = 305 + Math.sin(x/65)*23 + Math.cos(x/28)*13
    rect(g,x,y,1,190,'#8252ac')
  }
  for (const [x, y, r] of [[w*.05,230,12],[w*.083,190,16],[w*.116,226,10],[w*.95,271,14],[w*.92,295,10]]) {
    rect(g,x-r,y,r*2,130,'#45307b')
    rect(g,x-r,y,4,130,'#654298')
    rect(g,x-r-3,y,r*2+6,5,'#352567')
    for (let j=0;j<r+4;j++) {
      rect(g,x-j,y-(r+4-j)*2,2*j+1,2,'#39226a')
      rect(g,x-j,y-(r+4-j)*2,Math.ceil(j*.6),2,'#9c4c9f')
    }
    rect(g,x,y-2*r-26,1,20,'#382057')
    rect(g,x+1,y-2*r-26,14,8,'#ef649a')
    sparkle(g,Math.round(x),y-2*r-27,3,'#ffe492')
    for (let v=0;v<3;v++) for(const dx of [-7,3]) {
      rect(g,x+dx,y+15+v*22,4,7,'#ffbd80')
      rect(g,x+dx+1,y+13+v*22,2,6,'#ffefad')
    }
  }
  for (let layer=0; layer<3; layer++) {
    for (let x = -20; x < w+40; x += 10 + rnd(14)) {
      const base = 375 + layer*56, size = 30 + rnd(74)
      for (let j=0;j<size;j++) {
        const r = Math.floor(j*.19 + (j%17)*.28)
        rect(g,x-r,base-size+j,r*2+1,2,['#503182','#342564','#211947'][layer])
      }
      rect(g,x-14,base,30,100,['#503182','#342564','#211947'][layer])
    }
  }
  for (let i=0;i<w/8;i++) {
    const x = rnd(w), y = 340+rnd(130)
    glow(g,x,y,9,'#ffde8d66')
    sparkle(g,x,y,1,'#ffed9b')
  }
}

// Draw the stonework once per floor. Moving lights and sprites go on top.
function masonry(d: Dungeon,previous?: HTMLCanvasElement) {
  const g = previous?.getContext('2d') ?? surface(width, height), rnd = random(d.seed + d.floor)
  const [tile, alt, trim, top, face, shade, accent] = themes[Math.floor((d.floor-1)/3)]
  rect(g,0,0,width,height,'#181335')
  const lamps: number[] = []
  for (let id = 0; id < cols*rows; id++) {
    const x = X(id), y = Y(id)
    if (d.tiles.has(id)) {
      rect(g,x,y,48,48,'#302553')
      rect(g,x+1,y+1,46,46,(xOf(id)+yOf(id))%2 ? tile : alt)
      rect(g,x+2,y+1,44,2,trim)
      rect(g,x+1,y+2,2,41,'#ffffff12')
      if (rnd(3) === 0) {
        rect(g,x+10,y+1,2,6,'#211b4938')
        rect(g,x+12,y+7,5,2,'#211b4938')
        rect(g,x+16,y+8,2,4,'#211b4938')
      }
      for (let i=0;i<4;i++) rect(g,x+6+rnd(16)*2,y+8+rnd(16)*2,2+rnd(3)*2,2, i%2 ? '#1913312c' : '#ffffff14')
      if (!d.tiles.has(id-cols)) {
        rect(g,x,y,48,9,'#100d3845')
        rect(g,x,y,48,4,'#100d3833')
      }
      if (!d.tiles.has(id-1)) rect(g,x,y,6,48,'#130f382d')
      continue
    }
    const wall = [1,-1,cols,-cols,cols+1,cols-1,-cols+1,-cols-1].some(s => d.tiles.has(id+s))
    if (!wall) {
      for (let j=0;j<4;j++) sparkle(g,x+rnd(45),y+rnd(45),1,'#4e396f')
      continue
    }
    const front = d.tiles.has(id+cols)
    const h = front ? 22 : 44
    rect(g,x,y,48,48,'#221946')
    if (front) {
      for (let j=0;j<2;j++) for (let i=0;i<2;i++) {
        const l = x + i*24, t = y+24+j*11
        rect(g,l+1,t,22,9,j ? shade : face)
        rect(g,l+1,t,22,2,j ? face : '#ffffff25')
      }
    }
    rect(g,x+1,y+1,46,h,shade)
    rect(g,x+2,y+1,44,h-5,face)
    rect(g,x+2,y+1,44,3,top)
    rect(g,x+2,y+3,3,h-9,'#ffffff23')
    rect(g,x+6,y+4,8,2,'#ffffff42')
    if (!front) {
      rect(g,x+1,y+20,46,4,shade)
      rect(g,x+1,y+23,46,2,'#ffffff22')
      rect(g,x+22,y+24,3,16,shade)
    }
    if (front && (xOf(id)+yOf(id)*3+d.floor)%5 === 0) lamps.push(id)
    else if (rnd(4) === 0) {
      const u = x+8+rnd(14)*2
      for (let i=0;i<3;i++) {
        const len = 5+rnd(10)
        for (let j=0;j<len;j++) {
          const l = u + (i-1)*6 + j*(i-1)
          rect(g,l,y+19-j,6,2,'#302359')
          rect(g,l+1,y+18-j,4,2,accent)
          rect(g,l+1,y+18-j,2,2,'#ffffff99')
        }
      }
    } else if (rnd(3) === 0) {
      for (let i=0;i<2;i++) {
        const l=x+7+rnd(28), len=3+rnd(5)
        for (let j=0;j<len;j++) {
          rect(g,l,y+3+j*5,2,6,'#20615c')
          rect(g,l+(j%2 ? -4 : 1),y+3+j*5,6,5,'#216567')
          rect(g,l+(j%2 ? -4 : 1),y+3+j*5,5,3,j%2 ? '#55c894' : '#3baf86')
        }
      }
    }
  }
  for (const id of lamps) {
    const x = X(id)+24, y = Y(id)+24
    rect(g,x-6,y+1,12,17,'#2a173f')
    rect(g,x-3,y+2,6,13,'#c07149')
    rect(g,x-9,y,18,6,'#492447')
    rect(g,x-7,y,14,3,'#ffc455')
    glow(g,x,y,74,'#ffa0356b')
  }
  return { image: g.canvas, lamps }
}

function frame(g: Pen, id: number, color: string, inset = 2) {
  g.lineWidth = 3
  g.strokeStyle = color
  g.strokeRect(X(id)+inset+.5,Y(id)+inset+.5,47-2*inset,47-2*inset)
}
function label(g: Pen, id: number, text: string, color: string, dy: number) {
  g.font = '13px "Press Start 2P", monospace'
  g.textAlign = 'center'
  g.lineWidth = 5
  g.strokeStyle = '#23163f'
  g.fillStyle = color
  const x = Math.max(text.length*7, Math.min(width-text.length*7,X(id)+24))
  g.strokeText(text,x,Y(id)+dy)
  g.fillText(text,x,Y(id)+dy)
}

export function mapView(d: Dungeon,canvas: HTMLCanvasElement) {
  const scale=8
  if (canvas.width!==cols*scale) canvas.width=cols*scale
  if (canvas.height!==rows*scale) canvas.height=rows*scale
  const g=canvas.getContext('2d')!
  rect(g,0,0,canvas.width,canvas.height,'#17112f')
  for (const id of d.explored) {
    const x=xOf(id)*scale, y=yOf(id)*scale
    const item=d.loot.get(id)
    const color=id===d.exit ? '#60ffd6' : item==='key' ? '#ffd543' : item ? '#f7aeff' :
      !d.tiles.has(id) ? '#372951' : d.visible.has(id) ? '#c8c0f3' : '#75659a'
    rect(g,x,y,scale,scale,color)
    const sign=d.signs.get(id)
    if (sign && !item) rect(g,x+2,y+2,4,4,sign.risk ? '#fc7b58':'#53ffe5')
    if (d.visible.has(id) && d.monster(id)) rect(g,x+1,y+1,6,6,'#f53a66')
  }
  for (const p of d.heroes) {
    rect(g,xOf(p.at)*scale-3,yOf(p.at)*scale-3,14,14,'#211339')
    rect(g,xOf(p.at)*scale-1,yOf(p.at)*scale-1,10,10,p===d.hero ? '#fff':'#64dfff')
  }
}
function ground(g: Pen,d: Dungeon,id: number,t: number) {
  const x=X(id),y=Y(id), tile=d.terrain.get(id), f=d.visible.has(id) && d.fields.get(id)
  if (tile==='water' || tile==='ice') {
    rect(g,x+1,y+1,46,46,tile==='ice' ? '#97ddfb' : '#226ba8')
    for (let i=0;i<3;i++) {
      const dx=tile==='ice' ? i*5 : Math.round(Math.sin(t/500+i+id)*6)
      rect(g,x+10+dx,y+10+i*10,15,3,'#c2fbff')
    }
  } else if (tile==='grass') {
    for (let i=0;i<6;i++) {
      const u=x+6+(i*7)%37, v=y+20+(i*17)%23
      rect(g,u,v-9,4,12,'#2d796e')
      rect(g,u+3,v-10,4,7,'#81edab')
      rect(g,u-3,v-5,5,5,'#4aca99')
      if (i%3===0) rect(g,u+2,v-13,5,5,'#ffb5ef')
    }
  } else if (tile==='fence') {
    for (const dy of [14,29]) rect(g,x+1,y+dy,46,6,'#693e48')
    for (const dx of [5,19,33]) {
      rect(g,x+dx,y+6,10,37,'#493054')
      rect(g,x+dx+2,y+8,6,32,'#c6804e')
      rect(g,x+dx+2,y+8,6,4,'#ffcf85')
    }
  } else if (tile==='barrel') {
    rect(g,x+9,y+6,30,36,'#2d1739')
    rect(g,x+12,y+9,24,30,'#c54a46')
    for (const v of [12,31]) rect(g,x+9,y+v,30,4,'#f7ad52')
    sparkle(g,x+24,y+23,6,'#fff6ae')
  } else if (tile==='trap') {
    for (let i=0;i<3;i++) for (let j=0;j<4;j++) rect(g,x+11+i*12-j,y+18+4*j,3+j*2,4,j<2 ? '#fff4f4':'#ef6179')
  } else if (tile==='web') {
    g.save()
    g.translate(x+24,y+24)
    for (let i=0;i<8;i++) { g.rotate(Math.PI/4); rect(g,0,0,22,2,'#ecf1ffad'); rect(g,12,-6,2,12,'#ecf1ffad') }
    g.restore()
  }
  if (f) {
    if (f.kind==='flower') g.drawImage(icons.briars,x+8,y+9,32,30)
    else if (f.kind==='starfall') g.drawImage(icons.star,x+6,y+6,36,36)
    else if (f.kind==='bunny' || f.kind==='decoy') g.drawImage(icons[f.kind],x+5,y+5,38,38)
    else if (f.kind==='wall') { rect(g,x,y,48,48,'#599def'); g.drawImage(icons.gem,x+6,y+4,36,40) }
    else {
      const color=f.kind==='fire' ? '#ff7047' : f.kind==='poison' ? '#88ed53' : '#bca4ed'
      rect(g,x,y,48,48,color+'72')
      for (let i=0;i<6;i++) oval(g,x+6+i*7,y+32-(t/50+i*17)%24,5,7,color+'a6')
    }
  }
}

export class Keep {
  private g: Pen
  private floor?: ReturnType<typeof masonry>
  private current?: Dungeon
  private level = 0
  private left = 0
  private top = 0
  private crack = -1
  private bursts: (Effect & { start: number })[] = []
  private walk = new Map<{ at: number }, { at: number; start: number; path?: number[] }>()
  private reach = new Set<number>()
  private facing = new Map<object, boolean>()
  aim?: Spell
  cursor = -1
  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = viewCols*cell
    canvas.height = viewRows*cell
    this.g = canvas.getContext('2d')!
    this.g.imageSmoothingEnabled = false
  }
  locate(e: MouseEvent) {
    const bounds = this.canvas.getBoundingClientRect()
    return Math.floor(this.left+(e.clientX-bounds.left)*viewCols/bounds.width) +
      cols*Math.floor(this.top+(e.clientY-bounds.top)*viewRows/bounds.height)
  }
  before(d: Dungeon,input: Command) {
    this.walk.clear()
    for (const actor of [...d.heroes, ...d.monsters]) if (d.visible.has(actor.at)) {
      const path=actor===d.hero && input[0]==='move' ? [actor.at,...d.route(input[1])] : undefined
      this.walk.set(actor, { at: actor.at, start: performance.now(), path })
    }
  }
  after(d: Dungeon) {
    for (const [actor,prev] of this.walk) {
      if (prev.path) prev.path=prev.path.slice(0,prev.path.indexOf(actor.at)+1)
    }
    this.reach.clear()
    if (d.fighting && d.moves) {
      const moves=new Map([[d.hero.at,0]])
      for (const [id,n] of moves) {
        if (n===d.moves || n && (d.loot.has(id) || ['web','trap'].includes(d.terrain.get(id) ?? ''))) continue
        for (const step of steps) {
          const at=id+step
          if (!moves.has(at) && d.visible.has(at) && d.free(at)) {
            this.reach.add(at)
            moves.set(at,n+1)
          }
        }
      }
    }
    const delays=new Map<number,number>()
    for (const fx of d.effects) {
      if (fx.from!==undefined && !delays.has(fx.from)) delays.set(fx.from,Math.min(210,delays.size*70))
      this.bursts.push({...fx, start: performance.now()+(delays.get(fx.from ?? -1) ?? 0)})
    }
    d.effects = []
  }
  private position(actor: { at: number }, t: number) {
    const prev = this.walk.get(actor)
    let x = X(actor.at), y = Y(actor.at)
    if (prev && prev.at !== actor.at) {
      const path=prev.path?.length ? prev.path : [prev.at,actor.at]
      const count=path.length-1
      const progress=Math.min(count,Math.max(0,t-prev.start)/Math.min(90,310/count))
      const i=Math.min(count-1,Math.floor(progress)), f=progress-i
      const from=path[i], to=path[i+1]
      if (X(from)!==X(to)) this.facing.set(actor,X(from)>X(to))
      x=X(from)+(X(to)-X(from))*f
      y=Y(from)+(Y(to)-Y(from))*f-Math.sin(f*Math.PI)*6
    }
    return [Math.round(x)+24, Math.round(y)+24]
  }
  draw(d: Dungeon, t: number) {
    const g = this.g
    if (!this.floor || this.current !== d || this.level !== d.floor || this.crack!==d.crack) {
      this.crack=d.crack
      this.level = d.floor
      this.current = d
      this.floor = masonry(d,this.floor?.image)
      this.walk.clear()
      this.bursts = []
      this.facing.clear()
      this.after(d)
    }
    if (this.aim) this.walk.delete(d.hero)
    const [px,py]=this.position(d.hero,t)
    this.left=Math.max(0,Math.min(cols-viewCols,(px-24)/cell-9))
    this.top=Math.max(0,Math.min(rows-viewRows,(py-24)/cell-7))
    g.save()
    g.translate(-this.left*cell,-this.top*cell)
    g.drawImage(this.floor.image,0,0)
    for (const id of this.floor.lamps) {
      if (!d.visible.has(id)) continue
      const x = X(id)+24, y = Y(id)+24
      const flicker = Math.round(Math.sin(t/90+id)*2)
      glow(g,x,y,47+flicker*3,'#ff95147c')
      rect(g,x-6,y-10,12,10,'#ff682f')
      rect(g,x-4,y-16+flicker,8,14,'#ffbf24')
      rect(g,x-2+flicker,y-21+flicker,4,10,'#ffce47')
      rect(g,x-3,y-8,6,8,'#fff5b1')
    }
    const showSigns=!this.aim && !d.fighting
    for (let y=Math.floor(this.top);y<this.top+viewRows;y++) for (let x=Math.floor(this.left);x<this.left+viewCols;x++) {
      const id=y*cols+x
      if (!d.explored.has(id)) {
        rect(g,X(id),Y(id),48,48,'#16112f')
        if (id%3) sparkle(g,X(id)+6+id*37%36,Y(id)+6+id*17%36,id%7 ? 1:2,id%4 ? '#382a58':'#58467b')
        continue
      }
      ground(g,d,id,t)
      const sign=d.signs.get(id)
      if (sign && showSigns && !d.loot.has(id) && !d.terrain.has(id)) {
        const color=sign.risk?'#ffad7a':'#84fdd6'
        g.save()
        g.translate(X(id)+24,Y(id)+24)
        g.rotate(sign.direction===1 ? 0 : sign.direction===-1 ? Math.PI : sign.direction===cols ? Math.PI/2 : -Math.PI/2)
        for (let i=0;i<4;i++) for (const side of [-1,1]) {
          rect(g,4+3*i,side*(9-3*i)-3,7,7,'#392353')
          rect(g,5+3*i,side*(9-3*i)-2,4,4,color)
        }
        g.restore()
      }
      if (!this.aim && this.reach.has(id)) {
        rect(g,X(id)+1,Y(id)+1,46,46,'#83edff1f')
        for (const s of steps) if (!this.reach.has(id+s) && id+s!==d.hero.at) {
          rect(g,X(id)+(s===1 ? 45 : 1),Y(id)+(s===cols ? 45 : 1),Math.abs(s)===1 ? 2 : 46,Math.abs(s)===1 ? 46 : 2,'#83edff97')
        }
      }
      if (id===d.crack) {
        for (let j=0;j<5;j++) rect(g,X(id)+18+(j%2)*4,Y(id)+5+j*7,5,8,'#332244')
        sparkle(g,X(id)+23,Y(id)+20,Math.round(5+2*Math.sin(t/220)),'#ffe578')
      }
    }
    if (!d.final && d.explored.has(d.exit)) {
      const x = X(d.exit), y = Y(d.exit)
      if (d.hasKey) glow(g,x+24,y+24,63,'#42ffdf88')
      g.drawImage(gates[Number(d.hasKey)],x,y-4,48,52)
      if (!d.hasKey) g.drawImage(lock,x+14,y+16,20,20)
      else sparkle(g,x+24,y+25,Math.round(7+3*Math.sin(t/190)),'#fff')
    }
    for (const [id, loot] of d.loot) {
      if (!d.explored.has(id)) continue
      const x=X(id)+24, y=Y(id)+24, art=treasures[loot]
      const floating = !['spring','chest'].includes(loot)
      const bob = floating ? Math.round(Math.sin(t/300+id)*2) : 0
      const key = loot === 'key'
      if (key || ['spring','vault','trial','curse'].includes(loot)) glow(g,x,y,45,key || loot==='vault' ? '#ffc32899' : loot==='spring' ? '#64ebff7c':'#ff528abf')
      oval(g,x,y+14,16,5,'#170d3866')
      const s = key ? 2.5 : 2
      g.drawImage(art,x-Math.round(art.width*s*.5),y-Math.round(art.height*s*.5)+bob,Math.round(art.width*s),Math.round(art.height*s))
      if (key || !floating) sparkle(g,x+14,y-14,Math.round(3+Math.sin(t/180+id)*2),'#fff6b5')
    }
    for (const id of d.explored) if (!d.visible.has(id)) rect(g,X(id),Y(id),48,48,'#16112fb0')
    const warnings=[...d.monsters.map(m=>m.warning),...d.arrows.map(a=>a.route.slice(0,3))]
    for (const line of warnings) for (const id of line) if (d.visible.has(id)) {
      rect(g,X(id),Y(id),48,48,'#f32a518c')
      frame(g,id,'#ff8086')
      label(g,id,'!','#fff2d1',38)
    }
    for (const id of d.eclipseTiles) if (d.visible.has(id)) {
      rect(g,X(id),Y(id),48,48,'#bb36ef89')
      frame(g,id,'#ffabff',3)
      g.drawImage(icons.moon,X(id)+3,Y(id)+3,16,16)
    }
    for (const id of d.rifts) if (d.visible.has(id)) {
      const x=X(id)+24,y=Y(id)+24
      frame(g,id,'#ffb44e',3)
      glow(g,x,y,30,'#ff6d3277')
      oval(g,x,y+10,20,9,'#ffba53')
      oval(g,x,y+10,17,6,'#432047')
      g.drawImage(beasts.wolf,x-14,y-16+Math.round(Math.sin(t/175)*3),28,26)
      sparkle(g,x+15,y-12,5,'#fffcb2')
    }
    for (const a of d.arrows) if (d.visible.has(a.at)) {
      const next=a.route[0]
      g.save()
      g.translate(X(a.at)+24,Y(a.at)+24)
      g.rotate(Math.atan2(Y(next)-Y(a.at),X(next)-X(a.at)))
      rect(g,-17,-3,30,6,'#ffae43')
      for (let i=0;i<5;i++) rect(g,8+i*3,-10+i*2,3,20-i*4,'#fff3db')
      g.restore()
    }
    if (this.aim) {
      for (const id of d.targets(this.aim)) {
        rect(g,X(id),Y(id),48,48,'#66f9ff54')
        frame(g,id,'#88fbff')
      }
      if (this.cursor >= 0 && d.visible.has(this.cursor)) {
        for (const id of d.area(this.aim,this.cursor)) if (d.visible.has(id)) rect(g,X(id),Y(id),48,48,'#7fe8ff76')
      }
    } else if (this.cursor >= 0) {
      for (const id of d.route(this.cursor)) oval(g,X(id)+24,Y(id)+24,5,5,'#ffeeb3')
    }
    for (const m of d.monsters) {
      if (!d.visible.has(m.at)) continue
      const [x,y]=this.position(m,t), art=beasts[m.kind]
      const fly = m.kind === 'bat' || m.kind === 'wisp'
      const bob = Math.round(Math.sin(t/(fly ? 160 : 335)+m.at)*(fly ? 3 : 1))
      oval(g,x,y+13,16,5,'#1c143c96')
      const w = m.boss ? 54 : art.width*2, h = m.boss ? 48 : art.height*2
      if (m.boss || m.elite) glow(g,x,y,42,'#ffd357ad')
      g.drawImage(art,x-w/2,y-h/2+bob-3,w,h)
      const bar = m.kind === 'dragon' ? 48 : 32
      rect(g,x-bar/2-2,y+15,bar+4,7,'#1b1333')
      rect(g,x-bar/2,y+17,Math.ceil(m.hp/m.max*bar),3,m.frozen ? '#76faff' : '#ff6983')
      if (m.kind==='beetle') {
        const dx=X(m.at+m.face)-X(m.at), dy=Y(m.at+m.face)-Y(m.at)
        rect(g,x+dx*.45-(dy?15:2),y+dy*.45-(dx?15:2),dy?30:4,dx?30:4,'#ffe65a')
      }
      if (m.warning.length || m.frozen || m.chilled || m.root) label(g,m.at,m.frozen || m.chilled ? '*' : m.root ? '×' : m.charge ? '2' : '!',m.frozen || m.root || m.chilled ? '#75f5ff' : '#ff8696',-1)
      if (m.elite) g.drawImage(icons.crown,x-11,y-31,22,15)
      if (d.isEclipseCaster(m)) g.drawImage(icons.moon,x+9,y-28,20,20)
      if (m.marked) frame(g,m.at,'#ddb8ff')
      if (d.coop && m.markedBy && m.markedBy !== d.hero) sparkle(g,x+16,y-13,6,'#ffdf64')
      if (d.loot.has(m.at)) g.drawImage(treasures[d.loot.get(m.at)!],x-24,y-21,16,16)
    }
    for (const p of d.heroes) {
      const [x,y]=this.position(p,t), active = d.hero===p && p.hp>0
      const accent = p.blue ? '#7af8ff' : '#ff99c5'
      if (active) {
        rect(g,X(p.at),Y(p.at),48,48,'#ffdd4838')
        frame(g,p.at,'#ffe16b',1)
        glow(g,x,y,47,'#ffda653b')
      }
      oval(g,x,y+17,21,6,'#2216419e')
      g.save()
      g.translate(x,y)
      if (this.facing.get(p)) g.scale(-1,1)
      if (!p.hp) { g.globalAlpha = .55; g.rotate(-.55) }
      if (p.stealth) g.globalAlpha=.62
      if (this.bursts.some(f=>f.at===p.at && /Clear|Level|Legendary/.test(f.text))) g.translate(0,-Math.abs(Math.sin(t/88))*6)
      g.drawImage(adventurer(p.blue,p.role,!p.hp || (t+p.at*17)%4200<130,p.weapon,p.hp>0 && p.hp*4<=p.max),-26,-26,52,48)
      g.restore()
      if (p.stealth) g.drawImage(icons.moon,x-23,y-25,18,18)
      if (active) {
        const top = y - 38 + Math.round(Math.sin(t/175)*2)
        for (let i=0;i<4;i++) rect(g,x-8+i*2,top+i*2,16-i*4,3,'#ffe66d')
      } else if (!p.hp) label(g,p.at,p.rescued ? 'Zz' : '+','#fff4cb',12)
      else rect(g,x-14,y+20,28,3,accent)
      if (p.guard) frame(g,p.at,'#84fffc')
    }
    if (d.explored.has(this.cursor)) frame(g,this.cursor,'#fffbd5',2)
    this.bursts = this.bursts.filter(fx => t-fx.start<675 && d.visible.has(fx.at))
    const stack = new Map<number, number>()
    for (const {at,text,color,from,start} of this.bursts) {
      if (start>t) continue
      const f = (t-start)/675, x=X(at)+24, y=Y(at)+24
      if (f<.33) {
        glow(g,x,y,32,color+'aa')
        if (from !== undefined && d.visible.has(from)) {
          g.strokeStyle = color
          g.lineWidth = 4
          g.beginPath()
          g.moveTo(X(from)+24,Y(from)+24)
          g.lineTo(x,y)
          g.stroke()
        }
      }
      for (let n=0;n<5;n++) {
        const a=n*Math.PI*.4+f
        sparkle(g,x+Math.sin(a)*(10+f*27),y+Math.cos(a)*(10+f*27),Math.ceil((1-f)*4),color)
      }
      if (text) {
        const offset = stack.get(at) ?? 0
        stack.set(at, offset+17)
        g.globalAlpha = Math.min(1,(1-f)*4)
        label(g,at,text,color,Math.max(-Y(at)+16,Math.round(15-f*36+offset)))
        g.globalAlpha = 1
      }
    }
    g.restore()
  }
}
