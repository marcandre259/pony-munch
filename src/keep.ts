import { rect, sparkle, surface, type Pen } from './art'
import { cols, rows, xOf, yOf, distance, steps, type Dungeon, type Spell, type Effect, type Command } from './dungeon'
import { canPounce } from './monsters'
import { impactFlash, spellFlash } from './magic'
import { adventurer, beasts, door, icons, lock, monsterPose, treasures } from './relics'
import { banner, carpet, flame, floorSeal, horizon, ledge, niche, nightAir, nightMist, palettes, pond, stainedGlass } from './scenery'

const cell = 48, width = cols * cell, height = rows * cell
const viewCols = 19, viewRows = 15
const X = (id: number) => xOf(id) * cell
const Y = (id: number) => yOf(id) * cell
const gates = [door(false), door(true)]
const viewLeft=(x:number)=>Math.max(0,Math.min(cols-viewCols,x-Math.floor(viewCols/2)))
const viewTop=(y:number)=>Math.max(0,Math.min(rows-viewRows,y-Math.floor(viewRows/2)))

// Keep the minimap in place until it would cover an actor or something
// the player can interact with. It spans at most four by three tiles.
export function placeAtlas(d:Dungeon,atlas:HTMLElement) {
  const x=viewLeft(xOf(d.hero.at)), y=viewTop(yOf(d.hero.at))
  const score=(left:boolean,below:boolean)=>{
    let cost=Number(left!==atlas.classList.contains('left'))+Number(below!==atlas.classList.contains('below'))
    for (let i=0;i<4;i++) for (let j=0;j<3;j++) {
      const id=x+(left ? i : viewCols-1-i)+cols*(y+(below ? viewRows-1-j : j))
      if (!d.explored.has(id)) continue
      if (d.pony(id) || d.visible.has(id) && d.monster(id)) cost+=100
      else if (d.loot.has(id) || d.signs.has(id) || id===d.exit || id===d.crack || d.rifts.has(id)) cost+=10
    }
    return cost
  }
  const corners=[false,true].flatMap(left=>[false,true].map(below=>({left,below,cost:score(left,below)})))
  const best=corners.sort((a,b)=>a.cost-b.cost)[0]
  atlas.classList.toggle('left',best.left)
  atlas.classList.toggle('below',best.below)
}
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
const lights=new Map<string,HTMLCanvasElement>()
function glow(g: Pen, x: number, y: number, r: number, color: string) {
  let art=lights.get(color)
  if (!art) {
    const lamp=surface(128,128)
    const light=lamp.createRadialGradient(64,64,0,64,64,64)
    light.addColorStop(0,color)
    light.addColorStop(1,color.slice(0,7)+'00')
    lamp.fillStyle=light
    lamp.fillRect(0,0,128,128)
    art=lamp.canvas
    lights.set(color,art)
  }
  g.drawImage(art,x-r,y-r,2*r,2*r)
}
function oval(g: Pen, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
  g.fill()
}

export function nightSky(canvas: HTMLCanvasElement,region=0) {
  const rnd = random(7845)
  const w = canvas.width = Math.round(470 * innerWidth / innerHeight), h = canvas.height = 470
  const g=surface(w,h)
  const sky = g.createLinearGradient(0, 0, 0, h)
  const sunset=[
    ['#21174d','#49318a','#9355b9','#f78fb3','#f9b590'],
    ['#311742','#742764','#ea6c67','#ffbe76','#ffefa0'],
    ['#101b4e','#154b8a','#299ecc','#8cfcf9','#eacbff'],
    ['#131d4a','#293478','#26668a','#5adcbc','#f5f5a0'],
    ['#110c31','#421455','#922578','#fa5098','#ffbd76'],
  ][region]
  sunset.forEach((c, i) => sky.addColorStop(i / 4, c))
  g.fillStyle = sky
  g.fillRect(0,0,w,h)
  for (let i = 0; i < w * .45; i++) sparkle(g, rnd(w), rnd(290), i % 8 ? 1 : 3, i % 3 ? '#fcf4fa' : '#ffd891')
  const mx = Math.round(w * .91)
  const c=palettes[region]
  glow(g,mx,76,84,c.light+'70')
  oval(g,mx,76,29,29,region===4?'#ffca7a':'#ffffd6')
  oval(g,mx + 9-region*2,68+region*2,26,26,sunset[1])
  sparkle(g,mx + 9,74,6,'#fffadb')
  for (let i = 0; i < w / 15; i++) {
    const x = rnd(w), y = 110 + rnd(206)
    for (let j = 0; j < 4; j++) rect(g,x + rnd(50),y + j*4,8 + rnd(48),3,'#ffd2f026')
  }
  horizon(g,region)
  for (let x = 0; x < w; x++) {
    const y = 305 + Math.sin(x/65)*23 + Math.cos(x/28)*13
    rect(g,x,y,1,190,c.mist)
  }
  for (const [x, y, r] of [[w*.05,230,12],[w*.083,190,16],[w*.116,226,10],[w*.95,271,14],[w*.92,295,10]]) {
    rect(g,x-r,y,r*2,130,c.deep)
    rect(g,x-r,y,4,130,c.cloth)
    rect(g,x-r-3,y,r*2+6,5,'#352567')
    for (let j=0;j<r+4;j++) {
      rect(g,x-j,y-(r+4-j)*2,2*j+1,2,'#39226a')
      rect(g,x-j,y-(r+4-j)*2,Math.ceil(j*.6),2,c.edge)
    }
    rect(g,x,y-2*r-26,1,20,'#382057')
    rect(g,x+1,y-2*r-26,14,8,c.lamp)
    sparkle(g,Math.round(x),y-2*r-27,3,'#ffe492')
    for (let v=0;v<3;v++) for(const dx of [-7,3]) {
      rect(g,x+dx,y+15+v*22,4,7,c.lamp)
      rect(g,x+dx+1,y+13+v*22,2,6,'#ffefad')
    }
  }
  for (let layer=0; layer<3; layer++) {
    for (let x = -20; x < w+40; x += 10 + rnd(14)) {
      const base = 375 + layer*56, size = 30 + rnd(74)
      for (let j=0;j<size;j++) {
        const r = Math.floor(j*.19 + (j%17)*.28)
        rect(g,x-r,base-size+j,r*2+1,2,[c.cloth,c.deep,'#181338'][layer])
      }
      rect(g,x-14,base,30,100,[c.cloth,c.deep,'#181338'][layer])
    }
  }
  for (let i=0;i<w/8;i++) {
    const x = rnd(w), y = 340+rnd(130)
    glow(g,x,y,9,c.lamp+'66')
    sparkle(g,x,y,1,c.light)
  }
  const screen=canvas.getContext('2d')!
  let last=-1
  return (time:number) => {
    const frame=Math.floor(time/50)
    if (frame===last) return
    last=frame
    screen.drawImage(g.canvas,0,0)
    nightAir(screen,region,time)
  }
}

// Draw the stonework once per floor. Moving lights and sprites go on top.
function masonry(d: Dungeon,previous?: HTMLCanvasElement) {
  const g = previous?.getContext('2d') ?? surface(width, height), rnd = random(d.seed + d.floor)
  const region=Math.floor((d.floor-1)/3)
  const [tile, alt, trim, top, face, shade] = themes[region]
  const palette=palettes[region]
  rect(g,0,0,width,height,'#181335')
  const lamps: number[] = []
  const windows:number[]=[]
  for (let id = 0; id < cols*rows; id++) {
    const x = X(id), y = Y(id)
    if (d.tiles.has(id)) {
      rect(g,x,y,48,48,'#302553')
      rect(g,x+1,y+1,46,46,(xOf(id)+yOf(id))%2 ? tile : alt)
      rect(g,x+2,y+1,44,2,trim)
      rect(g,x+1,y+2,2,41,'#ffffff12')
      rect(g,x+2,y+44,44,3,'#160e3c36')
      rect(g,x+44,y+4,3,40,'#160e3c24')
      if ((xOf(id)*13+yOf(id)*7+d.floor)%11===0) {
        for(const dx of [5,37]) for(const dy of [5,37]) {
          rect(g,x+dx,y+dy,6,6,'#28123855')
          rect(g,x+dx+1,y+dy+1,4,3,trim)
        }
        sparkle(g,x+24,y+23,6,palette.light+'3a')
      }
      if (rnd(3) === 0) {
        rect(g,x+10,y+1,2,6,'#211b4938')
        rect(g,x+12,y+7,5,2,'#211b4938')
        rect(g,x+16,y+8,2,4,'#211b4938')
      }
      for (let i=0;i<4;i++) rect(g,x+6+rnd(16)*2,y+8+rnd(16)*2,2+rnd(3)*2,2, i%2 ? '#1913312c' : '#ffffff14')
      if (!d.tiles.has(id-cols)) {
        rect(g,x,y,48,15,'#100d3826')
        rect(g,x,y,48,9,'#100d3845')
        rect(g,x,y,48,4,'#100d3855')
        rect(g,x+4,y+10,40,2,palette.edge+'5a')
      }
      if (!d.tiles.has(id-1)) rect(g,x,y,6,48,'#130f382d')
      if (!d.tiles.has(id+1)) rect(g,x+41,y,7,48,'#130f381f')
      if (!d.tiles.has(id+cols)) rect(g,x,y+43,48,5,'#130f382d')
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
    const ornament=(xOf(id)+yOf(id)*3+d.floor)%10
    if (id===d.crack) continue
    if (front && ornament%5===0) lamps.push(id)
    else if (front && ornament===2) banner(g,x,y,region)
    else if (front && (ornament===7 || ornament===8)) {
      stainedGlass(g,x,y,region)
      windows.push(id)
    }
    else if (ornament%2===0 || ornament===3) niche(g,x,y,region,ornament)
  }
  for (const [id,name] of d.rooms) {
    if (name==='Landing') carpet(g,X(id)+24,Y(id)+24,region)
    else {
      g.save()
      g.beginPath()
      for (let dx=-2;dx<=2;dx++) for(let dy=-2;dy<=2;dy++) {
        const at=id+dx+cols*dy
        if(d.tiles.has(at)) g.rect(X(at),Y(at),48,48)
      }
      g.clip()
      floorSeal(g,X(id)+24,Y(id)+24,region,name==='Guardian’s court')
      g.restore()
    }
    glow(g,X(id)+24,Y(id)+24,180,palette.edge+'20')
  }
  for (const id of windows) {
    const x=X(id)+24,y=Y(id)+35
    glow(g,x,y,70,palette.light+'60')
    for (let i=0;i<24;i++) {
      const w=10+Math.floor(i/3)
      rect(g,x-w-i,y+4*i,w*2,4,palette.light+Math.round(36-i*1.5).toString(16).padStart(2,'0'))
    }
  }
  for (const id of lamps) {
    const x = X(id)+24, y = Y(id)+24
    rect(g,x-6,y+1,12,17,'#2a173f')
    rect(g,x-3,y+2,6,13,'#c07149')
    rect(g,x-9,y,18,6,'#492447')
    rect(g,x-7,y,14,3,'#ffc455')
    glow(g,x,y,104,palette.lamp+'66')
  }
  const fog=g.createPattern(nightMist(region),'repeat')!
  return { image: g.canvas, lamps, palette, fog, region }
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
  const transform=g.getTransform(), left=-transform.e, margin=text.length*6.5+5
  const x = Math.max(left+margin,Math.min(left+g.canvas.width-margin,X(id)+24))
  const y=Math.max(16-transform.f,Math.min(g.canvas.height-5-transform.f,Y(id)+dy))
  g.strokeText(text,x,y)
  g.fillText(text,x,y)
}

export function mapView(d: Dungeon,canvas: HTMLCanvasElement,large=false,route:number[]=[]) {
  const scale=large ? 16 : 8
  if (canvas.width!==cols*scale) canvas.width=cols*scale
  if (canvas.height!==rows*scale) canvas.height=rows*scale
  const g=canvas.getContext('2d')!
  rect(g,0,0,canvas.width,canvas.height,'#17112f')
  // Fit explored ground on the full map. Keep the small map at floor scale
  // so players can use it to judge how far they have travelled.
  let zoom=1,left=0,top=0
  g.save()
  if (large) {
    const seen=[...d.explored],xs=seen.map(xOf),ys=seen.map(yOf)
    const x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys)
    zoom=Math.max(1,Math.min(2.5,cols/(x1-x0+3),rows/(y1-y0+3)))
    left=Math.max(0,Math.min(cols-cols/zoom,(x0+x1+1-cols/zoom)/2))
    top=Math.max(0,Math.min(rows-rows/zoom,(y0+y1+1-rows/zoom)/2))
    g.imageSmoothingEnabled=false
    g.scale(zoom,zoom)
    g.translate(-left*scale,-top*scale)
  }
  for (const id of d.explored) {
    const x=xOf(id)*scale, y=yOf(id)*scale
    const item=d.loot.get(id)
    const terrain=d.terrain.get(id)
    const color=id===d.exit ? '#60ffd6' : item==='key' ? '#ffd543' : item ? '#f7aeff' :
      terrain==='water' ? '#2874ac' : terrain==='barrel' ? '#9e5559' :
      terrain==='trap' ? '#ff826e' :
      !d.tiles.has(id) ? '#372951' : d.visible.has(id) ? '#c8c0f3' : '#75659a'
    rect(g,x,y,scale,scale,color)
    const sign=d.signs.get(id)
    if (id===d.crack) sparkle(g,x+scale/2,y+scale/2,scale/2,'#ffe86d')
    if (sign && !item) {
      const gold=d.guideSigns.has(id)
      if (large || gold) {
        g.save()
        g.translate(x+scale/2,y+scale/2)
        g.rotate(Math.atan2(Y(id+sign.direction)-Y(id),X(id+sign.direction)-X(id)))
        g.scale(scale/16,scale/16)
        rect(g,-8,-8,16,16,'#38234f')
        const tint=gold?'#ffe666':sign.risk?'#ff9b7c':'#7afada'
        rect(g,-6,-2,11,4,tint)
        for (let j=0;j<5;j++) rect(g,j,-6+j,3,12-j*2,tint)
        g.restore()
      } else rect(g,x+2,y+2,4,4,sign.risk ? '#fc7b58':'#53ffe5')
    }
    if (d.visible.has(id) && d.monster(id)) rect(g,x+1,y+1,scale-2,scale-2,'#f53a66')
  }
  for (const at of route) {
    const x=(xOf(at)+.5)*scale,y=(yOf(at)+.5)*scale
    rect(g,x-4,y-4,8,8,'#432b5c')
    rect(g,x-3,y-3,6,6,'#ffed74')
  }
  if (large) for (const id of d.explored) {
    const item=d.loot.get(id)
    const art=id===d.exit ? gates[Number(d.hasKey)] : item && treasures[item]
    if (art && !(d.visible.has(id) && d.monster(id))) {
      g.drawImage(art,xOf(id)*scale-6,yOf(id)*scale-6,28,28)
    }
  }
  if (d.guardianSight!==undefined && d.boss) {
    const x=xOf(d.guardianSight)*scale, y=yOf(d.guardianSight)*scale
    if (large) g.drawImage(beasts[d.boss],x-8,y-8,32,32)
    else rect(g,x-1,y-1,scale+2,scale+2,'#ff557e')
  }
  for (const p of d.heroes) {
    rect(g,xOf(p.at)*scale-3,yOf(p.at)*scale-3,scale+6,scale+6,'#211339')
    rect(g,xOf(p.at)*scale-1,yOf(p.at)*scale-1,scale+2,scale+2,p===d.hero ? '#fff':'#64dfff')
  }
  g.restore()
  return (e:MouseEvent)=>{
    const box=canvas.getBoundingClientRect()
    return Math.floor(left+(e.clientX-box.left)*cols/(box.width*zoom))+
      cols*Math.floor(top+(e.clientY-box.top)*rows/(box.height*zoom))
  }
}
function ground(g: Pen,d: Dungeon,id: number,t: number) {
  const x=X(id),y=Y(id), tile=d.terrain.get(id), f=d.visible.has(id) && d.fields.get(id)
  if (tile==='water' || tile==='ice') {
    pond(g,x,y,t+id*123,tile==='ice',[-cols,1,cols,-1].map(s=>d.terrain.get(id+s)!==tile))
  } else if (tile==='grass') {
    rect(g,x+1,y+1,46,46,'#193f595e')
    for (let i=0;i<10;i++) {
      const u=x+6+(i*11+id*7)%35, v=y+16+(i*17+id*5)%26
      const sway=Math.round(2*Math.sin(t/450+i+id))
      rect(g,u-4,v,11,3,'#192d52')
      rect(g,u,v-9,4,11,'#218568')
      rect(g,u+3+sway,v-10,3,7,'#81edab')
      rect(g,u-3+sway,v-5,5,5,'#4aca99')
      if (i%4===0) {
        rect(g,u+sway,v-13,7,5,i===4?'#ffdb80':'#ff9dd9')
        rect(g,u+2+sway,v-15,3,8,'#fff6ce')
      }
    }
  } else if (tile==='fence') {
    for (const dy of [14,29]) rect(g,x+1,y+dy,46,6,'#693e48')
    for (const dx of [5,19,33]) {
      rect(g,x+dx,y+6,10,37,'#493054')
      rect(g,x+dx+2,y+8,6,32,'#c6804e')
      rect(g,x+dx+2,y+8,6,4,'#ffcf85')
    }
  } else if (tile==='barrel') {
    oval(g,x+24,y+40,18,5,'#20103a83')
    rect(g,x+9,y+8,30,34,'#2d1739')
    rect(g,x+12,y+9,24,30,'#ac303c')
    for (const u of [13,20,27]) rect(g,x+u,y+10,5,27,'#e15145')
    oval(g,x+24,y+9,15,6,'#2d1739')
    oval(g,x+24,y+9,12,4,'#f18e57')
    oval(g,x+24,y+9,9,2,'#7e273b')
    for (const v of [14,31]) {
      rect(g,x+8,y+v,32,5,'#522237')
      rect(g,x+10,y+v,28,3,'#f7ad52')
      rect(g,x+13,y+v,7,3,'#ffe491')
    }
    sparkle(g,x+24,y+23,6,'#fff6ae')
  } else if (tile==='trap') {
    rect(g,x+4,y+14,40,25,'#331731')
    rect(g,x+5,y+35,38,3,'#f15859')
    g.drawImage(icons.snare,x+5,y+5,38,32)
  } else if (tile==='web') {
    g.save()
    g.translate(x+24,y+24)
    for (let i=0;i<8;i++) { g.rotate(Math.PI/4); rect(g,0,0,22,2,'#ecf1ffad'); rect(g,12,-6,2,12,'#ecf1ffad') }
    g.restore()
  }
  if (f) {
    if (f.kind==='flower') {
      glow(g,x+24,y+26,38,'#65ffc577')
      g.drawImage(icons.bloom,x+8,y+9+Math.round(2*Math.sin(t/290)),32,30)
    }
    else if (f.kind==='starfall') g.drawImage(icons.star,x+6,y+6,36,36)
    else if (f.kind==='bunny' || f.kind==='decoy') g.drawImage(icons[f.kind],x+5,y+5-Math.round(4*Math.max(0,Math.sin(t/155+id))),38,38)
    else if (f.kind==='wall') { rect(g,x,y,48,48,'#599def'); g.drawImage(icons.gem,x+6,y+4,36,40) }
    else if (f.kind==='fire') {
      glow(g,x+24,y+25,42,'#ff532bbb')
      rect(g,x+3,y+33,41,7,'#a43239')
      for(let i=0;i<3;i++) flame(g,x+10+i*14,y+33-Math.round(Math.sin(t/105+i)*5),t+id*11+i*143,i===1?'#ffb938':'#ff622b')
    }
    else {
      const color=f.kind==='poison' ? '#88ed53' : '#bca4ed'
      rect(g,x,y,48,48,color+'72')
      for (let i=0;i<6;i++) oval(g,x+6+i*7,y+32-(t/50+i*17)%24,5,7,color+'a6')
    }
    if (f.turns<=9 && !d.pony(id) && !d.monster(id)) {
      rect(g,x+3,y+39,12,7,'#231542')
      for(let j=0;j<Math.min(f.turns,3);j++) rect(g,x+4+4*j,y+40,2,4,'#ffe2a5')
    }
  }
}

export class Keep {
  private g: Pen
  private reduced=matchMedia('(prefers-reduced-motion: reduce)')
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
  private lastPaint=-Infinity
  private movingUntil=0
  private wasReduced=false
  private dirty=true
  aim?: Spell
  targets:number[]=[]
  options:number[]=[]
  route:number[]=[]
  cursor = -1
  destination?: ReturnType<Dungeon['previewMove']>
  projection?: ReturnType<Dungeon['aimPreview']>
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
  inspect(d:Dungeon) {
    // Pathfinding and combat projections depend on the selected tile and
    // current turn. Do not repeat them on every animation frame.
    this.dirty=true
    this.route=!this.aim && this.cursor>=0 ? d.route(d.travelTarget(this.cursor)) : []
    this.destination=!this.aim && this.cursor>=0 ? d.previewMove(this.cursor) : undefined
    this.projection=this.aim && this.targets.includes(this.cursor) ? d.aimPreview(this.aim,this.cursor,true) : undefined
  }
  before(d: Dungeon,input: Command) {
    this.walk.clear()
    for (const actor of [...d.heroes, ...d.monsters]) if (d.visible.has(actor.at)) {
      let path:number[]|undefined
      if (actor===d.hero && input[0]==='move') path=[actor.at,...d.route(input[1])]
      if (actor===d.hero && input[0]==='passage') {
        const target=d.travelTarget(input[1]), passage=d.signs.get(input[1])!.path
        path=[actor.at,...d.route(target),...passage.slice(passage.indexOf(target)+1)]
      }
      this.walk.set(actor, { at: actor.at, start: performance.now(), path })
    }
  }
  after(d: Dungeon) {
    this.dirty=true
    this.movingUntil=performance.now()+410
    for (const [actor,prev] of this.walk) {
      if (prev.path) prev.path=prev.path.slice(0,prev.path.indexOf(actor.at)+1)
    }
    this.reach.clear()
    if (d.fighting) for (const step of steps) {
      const at=d.hero.at+step
      if (d.visible.has(at) && (d.free(at) || d.pony(at))) this.reach.add(at)
    }
    const delays=new Map<number,number>()
    const now=performance.now()
    for (const fx of d.effects) {
      if (!fx.text && this.reduced.matches) continue
      if (fx.from!==undefined && !delays.has(fx.from)) delays.set(fx.from,Math.min(210,delays.size*70))
      this.bursts.push({...fx, start:now+(this.reduced.matches ? 0 : delays.get(fx.from ?? -1) ?? 0)})
      if (fx.from!==undefined && X(fx.at)!==X(fx.from)) {
        const actor=d.pony(fx.from)
        if (actor) this.facing.set(actor,X(fx.at)<X(fx.from))
      }
    }
    d.effects = []
  }
  private position(actor: { at: number }, t: number) {
    const prev = this.walk.get(actor)
    let x = X(actor.at), y = Y(actor.at),pose=0
    if (prev && prev.at !== actor.at) {
      const path=prev.path?.length ? prev.path : [prev.at,actor.at]
      const count=path.length-1
      const progress=this.reduced.matches ? count : Math.min(count,Math.max(0,t-prev.start)/Math.min(125,410/count))
      const i=Math.min(count-1,Math.floor(progress)), f=progress-i
      const from=path[i], to=path[i+1]
      if (progress<count) pose=1+Math.floor(progress*4)%4
      if (X(from)!==X(to)) this.facing.set(actor,X(from)>X(to))
      const ease=count===1 ? f*f*(3-2*f) : f
      x=X(from)+(X(to)-X(from))*ease
      y=Y(from)+(Y(to)-Y(from))*ease-Math.sin(f*Math.PI)*6
    }
    return [Math.round(x)+24, Math.round(y)+24, pose]
  }
  // Only the sprite recoils. Keep the camera, hit boxes and aim grid fixed.
  private recoil(at:number,t:number) {
    if (this.reduced.matches) return [0,0]
    for (const fx of this.bursts) {
      const age=t-fx.start
      if (age<0 || age>=185 || fx.from===undefined || !/-\d/.test(fx.text)) continue
      const outgoing=fx.from===at
      if (!outgoing && fx.at!==at) continue
      const progress=outgoing ? age/120 : (age-65)/120
      if (progress<0 || progress>1) continue
      const power=Math.sin(progress*Math.PI)*(outgoing?6:4)
      return [Math.round(Math.sign(X(fx.at)-X(fx.from))*power),Math.round(Math.sign(Y(fx.at)-Y(fx.from))*power)]
    }
    return [0,0]
  }
  draw(d: Dungeon, t: number) {
    const g = this.g
    const reduced=this.reduced.matches
    const ambient=reduced?0:t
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
    // Keep full-rate movement and effects. Static reduced-motion screens
    // need no redraw; idle flames and sparkles use at most 24 frames/s.
    if (!this.dirty && this.wasReduced===reduced && !this.bursts.length &&
        (reduced || t>=this.movingUntil && t-this.lastPaint<1000/24)) return
    this.dirty=false
    this.wasReduced=reduced
    this.lastPaint=t
    if (this.aim) this.walk.delete(d.hero)
    const [px,py]=this.position(d.hero,t)
    this.left=viewLeft((px-24)/cell)
    this.top=viewTop((py-24)/cell)
    g.save()
    g.translate(-this.left*cell,-this.top*cell)
    g.drawImage(this.floor.image,0,0)
    const {palette,fog}=this.floor
    for (const id of this.floor.lamps) {
      if (!d.visible.has(id)) continue
      const x = X(id)+24, y = Y(id)+24
      const flicker = Math.round(Math.sin(ambient/90+id)*2)
      glow(g,x,y,59+flicker*3,palette.lamp+'77')
      flame(g,x,y-4,ambient+id,palette.lamp)
    }
    const showSigns=!this.aim && !d.fighting
    for (let y=Math.floor(this.top);y<this.top+viewRows;y++) for (let x=Math.floor(this.left);x<this.left+viewCols;x++) {
      const id=y*cols+x
      if (!d.explored.has(id)) {
        g.fillStyle=fog
        g.fillRect(X(id),Y(id),48,48)
        if (d.explored.has(id-cols)) ledge(g,X(id),Y(id),this.floor.region,id)
        if (id%13===0) sparkle(g,X(id)+18,Y(id)+26,Math.round(2+Math.sin(ambient/860+id)),palette.edge+'6b')
        continue
      }
      ground(g,d,id,ambient)
      if (d.visible.has(id) && d.tiles.has(id) && id%3===1) {
        const h=(ambient/105+id*17)%42
        const x=X(id)+23+Math.round(12*Math.sin(id+ambient/1330))
        rect(g,x,Y(id)+43-h,2,2,palette.light+'aa')
      }
      const sign=d.signs.get(id)
      if (sign && showSigns && !d.loot.has(id) && !d.terrain.has(id)) {
        const guided=d.guideSigns.has(id)
        const color=guided?'#ffe450':sign.risk?'#ffad7a':'#84fdd6'
        rect(g,X(id)+2,Y(id)+2,44,44,'#21183de0')
        for(const u of [3,41]) for(const v of [3,41]) rect(g,X(id)+u,Y(id)+v,4,4,color)
        g.save()
        g.translate(X(id)+24,Y(id)+24)
        g.rotate(sign.direction===1 ? 0 : sign.direction===-1 ? Math.PI : sign.direction===cols ? Math.PI/2 : -Math.PI/2)
        for (let i=0;i<4;i++) for (const side of [-1,1]) {
          rect(g,4+3*i,side*(9-3*i)-3,7,7,'#392353')
          rect(g,5+3*i,side*(9-3*i)-2,4,4,color)
        }
        g.restore()
        const prize=d.prizeAt(id)
        const symbol=sign.guardian && !d.hasKey ? beasts[sign.guardian] :
          sign.destination===d.exit ? gates[Number(d.hasKey)] : prize && treasures[prize]
        if (symbol) {
          const dx=Math.abs(sign.direction)===1 ? -11*sign.direction : 0
          const dy=Math.abs(sign.direction)===cols ? -11*Math.sign(sign.direction) : 0
          g.drawImage(symbol,X(id)+11+dx,Y(id)+11+dy,26,26)
        }
        if (guided) {
          frame(g,id,'#ffde62',2)
          sparkle(g,X(id)+7,Y(id)+7,Math.round(5+Math.sin(ambient/185)*2),'#fff3ae')
        }
      }
      if (!this.aim && this.reach.has(id)) {
        rect(g,X(id)+1,Y(id)+1,46,46,'#83edff1f')
        for (const s of steps) if (!this.reach.has(id+s) && id+s!==d.hero.at) {
          rect(g,X(id)+(s===1 ? 45 : 1),Y(id)+(s===cols ? 45 : 1),Math.abs(s)===1 ? 2 : 46,Math.abs(s)===1 ? 46 : 2,'#83edff97')
        }
      }
      if (id===d.crack) {
        for (let j=0;j<5;j++) rect(g,X(id)+18+(j%2)*4,Y(id)+5+j*7,5,8,'#332244')
        sparkle(g,X(id)+23,Y(id)+20,Math.round(5+2*Math.sin(ambient/220)),'#ffe578')
      }
    }
    if (!d.final && d.explored.has(d.exit)) {
      const x = X(d.exit), y = Y(d.exit)
      if (d.hasKey) glow(g,x+24,y+24,63,'#42ffdf88')
      g.drawImage(gates[Number(d.hasKey)],x,y-4,48,52)
      if (!d.hasKey) g.drawImage(lock,x+14,y+16,20,20)
      else sparkle(g,x+24,y+25,Math.round(7+3*Math.sin(ambient/190)),'#fff')
    }
    for (const [id, loot] of d.loot) {
      if (!d.explored.has(id)) continue
      const x=X(id)+24, y=Y(id)+24, art=treasures[loot]
      const floating = !['spring','chest'].includes(loot)
      const bob = floating ? Math.round(Math.sin(ambient/300+id)*2) : 0
      const key = loot === 'key'
      if (key || ['spring','vault','trial','curse'].includes(loot)) glow(g,x,y,45,key || loot==='vault' ? '#ffc32899' : loot==='spring' ? '#64ebff7c':'#ff528abf')
      oval(g,x,y+14,16,5,'#170d3866')
      const s = key ? 2.5 : Math.min(2,38/Math.max(art.width,art.height))
      g.drawImage(art,x-Math.round(art.width*s*.5),y-Math.round(art.height*s*.5)+bob,Math.round(art.width*s),Math.round(art.height*s))
      if (key || !floating) sparkle(g,x+14,y-14,Math.round(3+Math.sin(ambient/180+id)*2),'#fff6b5')
    }
    for (const id of d.explored) if (!d.visible.has(id) &&
        X(id)+cell>this.left*cell && X(id)<(this.left+viewCols)*cell &&
        Y(id)+cell>this.top*cell && Y(id)<(this.top+viewRows)*cell) rect(g,X(id),Y(id),48,48,'#16112f9c')
    for (const p of d.heroes) if (p.hp) glow(g,X(p.at)+24,Y(p.at)+24,155,p.blue?'#75ebff31':'#ffc08732')
    const warnings=new Map<number,number>()
    for (const m of d.monsters) for (const id of m.warning) {
      warnings.set(id,Math.min(warnings.get(id)??2,m.charge?2:1))
    }
    for (const a of d.arrows) for (const id of a.route.slice(0,3)) warnings.set(id,1)
    for (const [id,turns] of warnings) if (d.visible.has(id)) {
      const amber=turns===2, edge=amber?'#ffe29c':'#ff9c93'
      const x=X(id),y=Y(id)
      rect(g,x,y,48,48,amber?'#fa982979':'#f32a519e')
      frame(g,id,edge,3+Math.round(Math.sin(ambient/175)))
      for(const i of [6,36]) for(const j of [6,36]) rect(g,x+i,y+j,6,6,edge)
      if (!d.pony(id) && !d.monster(id)) {
        rect(g,x+13,y+11,22,26,amber?'#773a28':'#671534')
        label(g,id,amber?'2':'!','#fff2d1',31)
      }
    }
    // Trace a warning back to its source on hover. Never draw the line
    // through fog or use an unseen caster as an endpoint.
    if (!this.aim && d.visible.has(this.cursor)) for (const m of d.monsters) {
      if (!m.warning.length || !d.visible.has(m.at) || m.at!==this.cursor && !m.warning.includes(this.cursor)) continue
      for (const id of m.warning) if (d.visible.has(id)) frame(g,id,'#fff4b8',6)
      frame(g,m.at,'#ffec83',1)
      const to=m.at!==this.cursor ? this.cursor : m.warning.find(id=>d.pony(id))??m.warning[0]
      if (!d.visible.has(to)) continue
      const dx=X(to)-X(m.at),dy=Y(to)-Y(m.at),len=Math.hypot(dx,dy)
      for (let pos=23+ambient/70%11;pos<len-17;pos+=11) {
        const x=X(m.at)+24+dx*pos/len,y=Y(m.at)+24+dy*pos/len
        if (!d.visible.has(Math.floor(x/cell)+Math.floor(y/cell)*cols)) continue
        rect(g,x-3,y-3,6,6,'#692647')
        rect(g,x-2,y-2,4,4,'#fff8ab')
      }
    }
    for (const id of d.eclipseTiles) if (d.visible.has(id)) {
      rect(g,X(id),Y(id),48,48,'#bb36ef89')
      frame(g,id,'#ffabff',3)
      g.drawImage(icons.stealth,X(id)+3,Y(id)+3,16,16)
    }
    for (const id of d.rifts) if (d.visible.has(id)) {
      const x=X(id)+24,y=Y(id)+24
      frame(g,id,'#ffb44e',3)
      glow(g,x,y,30,'#ff6d3277')
      oval(g,x,y+10,20,9,'#ffba53')
      oval(g,x,y+10,17,6,'#432047')
      g.drawImage(beasts.wolf,x-14,y-16+Math.round(Math.sin(ambient/175)*3),28,26)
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
    const hits=this.projection?.hits
    if (this.aim) {
      const targets=this.targets
      for (const id of targets) {
        if (warnings.has(id)) frame(g,id,'#88fbff',1)
        else {
          rect(g,X(id),Y(id),48,48,'#66f9ff36')
          frame(g,id,'#88fbffbd')
        }
      }
      if (targets.includes(this.cursor)) {
        for (const id of d.area(this.aim,this.cursor)) if (d.visible.has(id)) rect(g,X(id),Y(id),48,48,'#7fe8ff76')
        for (const id of this.projection?.landings ?? []) {
          frame(g,id,'#ffda55',5)
          sparkle(g,X(id)+24,Y(id)+24,8,'#ffec89')
        }
      }
    } else if (this.cursor >= 0) {
      const dest=this.destination
      const color=!dest ? '#ffeeb3' : dest.after<d.hero.hp || dest.hp<d.hero.hp ? '#ff7386':'#74ffd3'
      for (const id of this.route) {
        const x=X(id)+24,y=Y(id)+24
        oval(g,x,y,6,6,'#291445')
        oval(g,x,y,4,4,color)
      }
      if (dest) {
        frame(g,dest.at,color,4)
        if (dest.after<d.hero.hp) label(g,dest.at,`−${d.hero.hp-dest.after}`,'#ffb1b6',12)
      }
    }
    // Keep the attack below the figures, warnings above each pony and
    // damage numbers in front, even when several enemies strike at once.
    if (!reduced) for (const {impact,at,start} of this.bursts) {
      if (!impact || !d.visible.has(at)) continue
      const age=t-start
      if (age>=0 && age<320) impactFlash(g,impact,X(at)+24,Y(at)+24,age/320)
    }
    for (const m of d.monsters) {
      if (!d.visible.has(m.at)) continue
      const shield=d.protector(m)
      if (!shield) continue
      if (d.visible.has(shield.at)) {
        const [x,y]=this.position(m,t),[sx,sy]=this.position(shield,t)
        g.save()
        g.strokeStyle='#6ffff4'
        g.lineWidth=3
        g.setLineDash([5,5])
        g.lineDashOffset=ambient/65
        g.beginPath()
        g.moveTo(sx,sy)
        g.lineTo(x,y)
        g.stroke()
        g.restore()
      }
      frame(g,m.at,'#6ffff4',4)
    }
    for (const m of d.monsters) {
      if (!d.visible.has(m.at)) continue
      const [x,y,step]=this.position(m,t), base=beasts[m.kind]
      const time=ambient && !m.frozen ? ambient+m.at*47 : 0
      const art=monsterPose(m.kind,time,!!m.warning.length)
      const fly = m.kind === 'bat' || m.kind === 'wisp' || m.kind==='sentry'
      const bob=Math.round(Math.sin(time/(fly ? 160 : 335))*(fly ? 3 : 1))
      oval(g,x,y+13,m.boss?24:18,6,'#1c143ca8')
      const w=m.boss ? 60 : 44
      const scale=Math.min(w/base.width,(m.boss?52:38)/base.height)
      const h=Math.round(art.height*scale/2)*2
      if (m.boss || m.elite) glow(g,x,y,m.boss?60:42,m.furious?'#ff4626bb':'#ffd357ad')
      if (m.boss) {
        for(let k=0;k<6;k++) {
          const a=k*Math.PI/3+ambient/800
          sparkle(g,x+Math.cos(a)*29,y+Math.sin(a)*24,3,m.furious?'#ff7656':'#ffe16b')
        }
      }
      const [dx,dy]=this.recoil(m.at,t)
      const squash=step && !fly && !m.frozen ? 2 : 0
      const lift=m.boss?8:4
      g.drawImage(art,x-w/2+dx-squash,y-h/2+bob-lift+dy+2*squash,w+squash*2,h-2*squash)
      if (m.kind==='sentry' && m.warning.length) {
        glow(g,x,y+bob-4,22,'#ff5068dc')
        sparkle(g,x,y+bob-4,6+Math.round(Math.sin(time/125)*2),'#fff5cd')
      }
      if (m.frozen) {
        rect(g,x-20,y-17,40,31,'#6eeaff52')
        for(const side of [-1,1]) sparkle(g,x+side*15,y-10,6,'#edffff')
      }
      const bar = m.boss ? 46 : 36
      rect(g,x-bar/2-2,y+15,bar+4,7,'#1b1333')
      rect(g,x-bar/2,y+17,Math.ceil(m.hp/m.max*bar),3,m.frozen ? '#76faff' : '#ff6983')
      const damage=hits?.get(m)
      if (damage) {
        const remaining=Math.max(0,Math.ceil((m.hp-damage)/m.max*bar))
        rect(g,x-bar/2+remaining,y+17,Math.ceil(m.hp/m.max*bar)-remaining,3,'#fff8b4')
        frame(g,m.at,damage>=m.hp ? '#ffda55' : '#fbf9ff')
        label(g,m.at,`−${damage}`,damage>=m.hp ? '#ffda55' : '#fff',11)
      }
      if (m.kind==='beetle') {
        const dx=X(m.at+m.face)-X(m.at), dy=Y(m.at+m.face)-Y(m.at)
        rect(g,x+dx*.45-(dy?15:2),y+dy*.45-(dx?15:2),dy?30:4,dx?30:4,'#ffe65a')
      }
      const status=this.projection?.statuses.get(m)
      if (status) {
        const icon=status==='Freeze' ? icons.frost : status==='Pin' ? icons.roots : status==='Mark' ? icons.prism : icons.hammer
        g.drawImage(icon,x-23,y-23,21,21)
      } else if (!damage) {
        if (m.frozen || m.chilled || m.root) g.drawImage(m.root&&!m.frozen?icons.roots:icons.frost,x+7,y-29,20,20)
        if (m.warning.length) label(g,m.at,m.charge?'2':'!',m.charge?'#ffe68a':'#ff928a',m.boss?-11:-2)
      }
      if (m.elite) g.drawImage(icons.crown,x-11,y-(m.warning.length?39:31),22,15)
      if (m.braced) g.drawImage(icons.guard,x-26,y-31,21,21)
      if (d.threatens(m)) {
        g.drawImage(icons.rose,x-22,y-25,19,19)
      } else if (!m.warning.length && !m.frozen && !m.root && canPounce(d,m) &&
          d.heroes.some(p=>p.hp && !p.stealth && distance(p.at,m.at)===2 && d.sees(m.at,p.at) &&
            steps.some(s=>d.free(m.at+s) && distance(m.at+s,p.at)===1))) {
        const offset=Math.round(Math.sin(ambient/150)*2)
        for (const side of [-1,1]) for(let k=0;k<4;k++) {
          rect(g,x+side*(9-3*k)-2,y-31+3*k+offset,5,5,'#361037')
          rect(g,x+side*(9-3*k)-1,y-30+3*k+offset,3,3,'#ff7a86')
        }
      }
      if (m.vault!==undefined) g.drawImage(treasures.vault,x-26,y-21,18,18)
      if (d.isEclipseCaster(m)) g.drawImage(icons.stealth,x+9,y-28,20,20)
      if (m.marked) frame(g,m.at,'#ddb8ff')
      if (d.coop && m.markedBy && m.markedBy !== d.hero) sparkle(g,x+16,y-13,6,'#ffdf64')
      if (d.loot.has(m.at)) g.drawImage(treasures[d.loot.get(m.at)!],x-24,y-21,16,16)
    }
    // Tile outlines go under the hats. Keep the warning badges above them.
    const cursorOnPony=d.pony(this.cursor)
    for (const p of d.heroes) {
      const [x,y,step]=this.position(p,t), active = d.hero===p && p.hp>0
      const accent = p.blue ? '#7af8ff' : '#ff99c5'
      if (active) {
        rect(g,X(p.at),Y(p.at),48,48,'#ffdd4838')
        frame(g,p.at,'#ffe16b',1)
        glow(g,x,y,47,'#ffda653b')
      }
      const turns=warnings.get(p.at)
      const warningColor=turns===2?'#ffd47a':'#ff5473'
      if (p.guard) frame(g,p.at,'#84fffc')
      if (turns && p.hp) frame(g,p.at,warningColor,4)
      if (cursorOnPony===p) frame(g,p.at,'#fffbd5',2)
      oval(g,x,y+17,21,6,'#2216419e')
      g.save()
      const [dx,dy]=this.recoil(p.at,t)
      g.translate(x+dx,y+dy)
      if (this.facing.get(p)) g.scale(-1,1)
      if (!p.hp) { g.globalAlpha = .55; g.rotate(-.55) }
      if (p.stealth) g.globalAlpha=.62
      if (this.bursts.some(f=>f.at===p.at && /Clear|Level|Legendary/.test(f.text))) g.translate(0,-Math.abs(Math.sin(ambient/88))*6)
      const blink=!p.hp || !this.reduced.matches && (t+p.at*17)%4200<130
      // Downsample the high-resolution portrait before the board is pixel-scaled.
      g.imageSmoothingEnabled=true
      const pony=adventurer(p.blue,p.role,blink,p,p.hp>0 && p.hp*4<=p.max,step)
      const height=60*pony.height/pony.width
      g.drawImage(pony,-30,23-height,60,height)
      g.restore()
      if (p.stealth) g.drawImage(icons.stealth,x-23,y-25,18,18)
      if (active) {
        const top = y + 12 - height + Math.round(Math.sin(ambient/175)*2)
        for (let i=0;i<5;i++) rect(g,x-10+i*2,top+i*2,20-i*4,4,'#301637')
        for (let i=0;i<4;i++) rect(g,x-8+i*2,top+i*2+1,16-i*4,3,i?'#ffcd4b':'#fff7b2')
      } else if (!p.hp) label(g,p.at,p.rescued ? 'Zz' : '+','#fff4cb',12)
      else rect(g,x-14,y+20,28,3,accent)
      if (this.projection) {
        const i=d.heroes.indexOf(p)
        const {losses,gains}=this.projection
        if (losses[i]) label(g,p.at,`−${losses[i]}`,'#ff9baf',12)
        if (gains[i]) label(g,p.at,`+${gains[i]}`,'#78ffcb',12)
      }
      if (turns && p.hp) {
        oval(g,x+17,y-17,10,10,'#361438')
        oval(g,x+17,y-17,8,8,warningColor)
        g.fillStyle='#301839'
        g.font='11px "Press Start 2P", monospace'
        g.textAlign='center'
        g.fillText(turns===2?'2':'!',x+17,y-12)
      }
    }
    if (!cursorOnPony && d.explored.has(this.cursor)) frame(g,this.cursor,'#fffbd5',2)
    this.bursts = this.bursts.filter(fx => t-fx.start<(fx.impact?320:675) && d.visible.has(fx.at))
    const stack = new Map<number, number>()
    for (const {at,text,color,from,start,spell,impact} of this.bursts) {
      if (impact || start>t) continue
      const f = (t-start)/675, x=X(at)+24, y=Y(at)+24
      if (spell && !this.reduced.matches && f<.64) {
        const origin=from!==undefined && d.visible.has(from)?from:at
        spellFlash(g,spell,x,y,X(origin)+24,Y(origin)+24,f/.64)
      } else if (!this.reduced.matches && f<.33) {
        glow(g,x,y,32,color+'aa')
        if (from !== undefined && from!==at && d.visible.has(from)) {
          const u=X(from)+24, v=Y(from)+24
          if (distance(at,from)===1) {
            for(let k=-4;k<=4;k++) {
              const a=x+k*4, b=y-k*4+Math.round(k*k/3)
              rect(g,a-2,b-2,7,7,color)
              rect(g,a,b,4,4,'#fffae2')
            }
          } else {
            for (let i=6;i>=0;i--) {
              const pos=f*4.5-i*.052
              if (pos<0 || pos>1) continue
              const size=10-i
              const a=u+(x-u)*pos, b=v+(y-v)*pos
              rect(g,a-size/2,b-size/2,size,size,color)
              if (!i) sparkle(g,a,b,7,'#fffbd0')
            }
          }
        }
      }
      const crit=/Crit|Sneak|Duo/.test(text)
      if (!this.reduced.matches) for (let n=0;n<(crit?10:5);n++) {
        const a=n*Math.PI*.4+f
        const r=n<5?10+f*27:20+f*44
        sparkle(g,x+Math.sin(a)*r,y+Math.cos(a)*r,Math.ceil((1-f)*(crit?6:4)),color)
      }
      if (text) {
        const offset = stack.get(at) ?? 0
        stack.set(at, offset+17)
        g.globalAlpha = Math.min(1,(1-f)*4)
        const rise=this.reduced.matches ? 0 : 15-f*36
        label(g,at,text,color,Math.round(Math.max(16+this.top*cell-Y(at),rise)+offset))
        g.globalAlpha = 1
      }
    }
    g.restore()
  }
}
