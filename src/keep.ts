import { rect, sparkle, surface, type Pen } from './art'
import { cols, rows, xOf, yOf, type Dungeon, type Spell, type Effect } from './dungeon'
import { beasts, door, lock, treasures, unicorns } from './relics'

const cell = 48, width = cols * cell, height = rows * cell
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
function masonry(d: Dungeon) {
  const g = surface(width, height), rnd = random(d.seed + d.floor)
  const [tile, alt, trim, top, face, shade, accent] = themes[d.floor-1]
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

export class Keep {
  private g: Pen
  private floor?: ReturnType<typeof masonry>
  private current?: Dungeon
  private level = 0
  private bursts: (Effect & { start: number })[] = []
  private walk = new Map<{ at: number }, { at: number; start: number }>()
  private facing = new Map<object, boolean>()
  aim?: Spell
  cursor = -1
  constructor(readonly canvas: HTMLCanvasElement) {
    canvas.width = width
    canvas.height = height
    this.g = canvas.getContext('2d')!
    this.g.imageSmoothingEnabled = false
  }
  locate(e: MouseEvent) {
    const bounds = this.canvas.getBoundingClientRect()
    return Math.floor((e.clientX-bounds.left)*cols/bounds.width) + cols*Math.floor((e.clientY-bounds.top)*rows/bounds.height)
  }
  before(d: Dungeon) {
    this.walk.clear()
    for (const actor of [...d.heroes, ...d.monsters]) this.walk.set(actor, { at: actor.at, start: performance.now() })
  }
  after(d: Dungeon) {
    for (const fx of d.effects) this.bursts.push({...fx, start: performance.now()})
    d.effects = []
  }
  private position(actor: { at: number }, t: number) {
    const prev = this.walk.get(actor)
    let x = X(actor.at), y = Y(actor.at)
    if (prev && prev.at !== actor.at) {
      if (X(prev.at) !== x) this.facing.set(actor, X(prev.at) > x)
      const f = Math.max(0, 1 - (t-prev.start)/155)
      x += (X(prev.at)-x)*f
      y += (Y(prev.at)-y)*f - Math.sin(f*Math.PI)*6
    }
    return [Math.round(x)+24, Math.round(y)+24]
  }
  draw(d: Dungeon, t: number) {
    const g = this.g
    if (!this.floor || this.current !== d || this.level !== d.floor) {
      this.level = d.floor
      this.current = d
      this.floor = masonry(d)
      this.walk.clear()
      this.bursts = []
      this.facing.clear()
    }
    g.drawImage(this.floor.image,0,0)
    for (const id of this.floor.lamps) {
      const x = X(id)+24, y = Y(id)+24
      const flicker = Math.round(Math.sin(t/90+id)*2)
      glow(g,x,y,47+flicker*3,'#ff95147c')
      rect(g,x-6,y-10,12,10,'#ff682f')
      rect(g,x-4,y-16+flicker,8,14,'#ffbf24')
      rect(g,x-2+flicker,y-21+flicker,4,10,'#ffce47')
      rect(g,x-3,y-8,6,8,'#fff5b1')
    }
    if (!d.final) {
      const x = X(d.exit), y = Y(d.exit)
      if (d.hasKey) glow(g,x+24,y+24,63,'#42ffdf88')
      g.drawImage(gates[Number(d.hasKey)],x,y-4,48,52)
      if (!d.hasKey) g.drawImage(lock,x+14,y+16,20,20)
      else sparkle(g,x+24,y+25,Math.round(7+3*Math.sin(t/190)),'#fff')
    }
    for (const [id, loot] of d.loot) {
      const x=X(id)+24, y=Y(id)+24, art=treasures[loot]
      const floating = !['spring','chest'].includes(loot)
      const bob = floating ? Math.round(Math.sin(t/300+id)*2) : 0
      const key = loot === 'key'
      if (key || loot === 'spring') glow(g,x,y,45,key ? '#ffc32899' : '#64ebff7c')
      oval(g,x,y+14,16,5,'#170d3866')
      const s = key ? 2.5 : 2
      g.drawImage(art,x-Math.round(art.width*s*.5),y-Math.round(art.height*s*.5)+bob,Math.round(art.width*s),Math.round(art.height*s))
      if (key || !floating) sparkle(g,x+14,y-14,Math.round(3+Math.sin(t/180+id)*2),'#fff6b5')
    }
    for (const m of d.monsters) for (const id of m.warning) {
      rect(g,X(id),Y(id),48,48,'#f32a518c')
      frame(g,id,'#ff8086')
      label(g,id,'!','#fff2d1',38)
    }
    if (this.aim) {
      for (const id of d.targets(this.aim)) {
        rect(g,X(id),Y(id),48,48,'#66f9ff54')
        frame(g,id,'#88fbff')
      }
      if (this.cursor >= 0 && this.aim === 'frost') {
        for (const id of d.splash(this.cursor)) rect(g,X(id),Y(id),48,48,'#7fe8ff42')
      }
    } else if (this.cursor >= 0) {
      for (const id of d.route(this.cursor)) oval(g,X(id)+24,Y(id)+24,5,5,'#ffeeb3')
    }
    for (const m of d.monsters) {
      const [x,y]=this.position(m,t), art=beasts[m.kind]
      const fly = m.kind === 'bat' || m.kind === 'wisp'
      const bob = Math.round(Math.sin(t/(fly ? 160 : 335)+m.at)*(fly ? 3 : 1))
      oval(g,x,y+13,16,5,'#1c143c96')
      const w = m.kind === 'dragon' ? 58 : art.width*2, h = m.kind === 'dragon' ? 50 : art.height*2
      g.drawImage(art,x-w/2,y-h/2+bob-3,w,h)
      const bar = m.kind === 'dragon' ? 48 : 32
      rect(g,x-bar/2-2,y+15,bar+4,7,'#1b1333')
      rect(g,x-bar/2,y+17,Math.ceil(m.hp/m.max*bar),3,m.frozen ? '#76faff' : '#ff6983')
      if (m.warning.length || m.frozen) label(g,m.at,m.frozen ? '*' : '!',m.frozen ? '#75f5ff' : '#ff8696',-1)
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
      g.drawImage(unicorns[Number(p.blue)][Number(!p.hp || (t+p.at*17)%4200<130)],-26,-26,52,48)
      g.restore()
      if (active) {
        const top = y - 38 + Math.round(Math.sin(t/175)*2)
        for (let i=0;i<4;i++) rect(g,x-8+i*2,top+i*2,16-i*4,3,'#ffe66d')
      } else if (!p.hp) label(g,p.at,p.rescued ? 'Zz' : '+','#fff4cb',12)
      else rect(g,x-14,y+20,28,3,accent)
      if (p.guard) frame(g,p.at,'#84fffc')
    }
    if (d.tiles.has(this.cursor)) frame(g,this.cursor,'#fffbd5',2)
    this.bursts = this.bursts.filter(fx => t-fx.start<675)
    const stack = new Map<number, number>()
    for (const {at,text,color,from,start} of this.bursts) {
      const f = (t-start)/675, x=X(at)+24, y=Y(at)+24
      if (f<.33) {
        glow(g,x,y,32,color+'aa')
        if (from !== undefined) {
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
  }
}
