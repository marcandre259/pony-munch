import { ink, pixels, rect, sparkle, type Pen } from './art'
import { col, moves, row, type Bonus, type Direction, type Game } from './game'

const palette = {
  x: ink, w: '#fffcf5', l: '#fffdac', y: '#ffda44', o: '#ff892b', r: '#ee4869',
  p: '#ff91d8', a: '#b765ee', c: '#78faff', b: '#5498ff', g: '#8ff365', f: '#31b47c',
}
export const prizes: Record<Bonus,HTMLCanvasElement> = {
  Carrot: pixels([
    '.........xx....','........xggx.x.','........xgfxxgx','.......xxffxggx','.....xxppxfggx.',
    '....xppyyoxxx..','....xwyllox....','...xcyyyox.....','...xcbbox......','..xggbbbx......',
    '..xyygxx.......','.xoyyx.........','.xrox..........','xrrx...........','xxx............',
  ],palette),
  Horseshoe: pixels([
    '..xxxx...xxxx..','.xwlyx...xylwx.','xwlyyx...xyylwx','xlyox.....xoylx','xyxyx.....xyxyx',
    'xlyyx.....xyylx','xlyyx.....xyylx','xyxyx.....xyxyx','xoyyxx...xxyyox','.xoyyyxxxyyyox.',
    '.xoyxylllyxyox.','..xoyyyyyyyox..','...xxoooooxx...','.....xxxxx.....',
  ],palette),
  Snowflake: pixels([
    '.......c.......','.....c.w.c.....','......cwc......','...c...w...c...','..cwc..w..cwc..',
    '....cwcwcwc....','.c...cwwwc...c.','cwwwwwwwwwwwwwc','.c...cwwwc...c.','....cwcwcwc....',
    '..cwc..w..cwc..','...c...w...c...','......cwc......','.....c.w.c.....','.......c.......',
  ],palette),
  'Golden apple': pixels([
    '......xx..xxx..','......xoxxgggx.','......xoxggfx..','...xxxxoxxxx...',
    '..xlllyyyyylxx.','.xlwwyyyyyyllyx','xllwyyylyyyylyx','xlyyyywwwyyyyox','xyyyyyylyyyyyox',
    'xyyyyyyyyyyyox.','.xoyyyyyyyyox..','..xoyyyyyyox...','...xooyyoox....','....xxxxxx.....',
  ],palette),
  Butterfly: pixels([
    '.xxx.x...x.xxx.','xwppx.x.x.xppwx','xwlpax.x.xapllx','xpppppxxxpppppx','xapppaxyxapppax',
    '.xaacaxyxacaax.','..xxaaxyxaaxx..','..xcbbxyxbbcx..','.xcwcbxyxbcwcx.','.xccbbxxxbbccx.',
    '..xbbx...xbbx..','...xx.....xx...',
  ],palette),
  Watch: pixels([
    '.....xxxxx.....','.....xlyox.....','....xxxxxxx....','..xxlyyyyyoxx..','.xlywwwwwwwyox.',
    '.xywwwwxwwwwyx.','xlywwwwxwwwwyox','xywwwwwxwwwwwox','xywwwwwwxxwwwox','xoywwwwwwwwwyox',
    '.xoywwwwwwwyox.','.xooywwwwwyoox.','..xxoyyyyyoox..','....xxxxxxx....',
  ],palette),
}
const shrub = pixels([
  '.....xxxx......','..xxxggggxxx...','.xggfwgggfggxx.','xggggggfgwggggx','xgffgfggggfggfx',
  'xfggggfggggfffx','.xffggfffgfffx.','..xxxxxxxxxxx..',
],palette)
const fence = pixels([
  '..x...x...x..','.xwx.xwx.xwx.','.xpx.xpx.xpx.','xwwwwwwwwwwwx','xrrrrrrrrrrrx',
  '.xpx.xpx.xpx.','.xwx.xwx.xwx.','xwwwwwwwwwwwx','xrrrrrrrrrrrx','.xpx.xpx.xpx.',
],palette)
export function drawTrap(g: Pen,x: number,y: number,vertical: boolean) {
  g.save()
  g.translate(x,y)
  if (vertical) g.rotate(Math.PI/2)
  g.drawImage(fence,-16,-12,32,25)
  g.restore()
}

export function arrow(g: Pen,x: number,y: number,dir: Direction,color: string,s: number) {
  const [dx,dy] = moves[dir]
  for (let j=0;j<4;j++) {
    const f = (2-j)*s
    for (const side of [-1,1]) {
      rect(g,x+dx*f+dy*j*s*side-s,y+dy*f+dx*j*s*side-s,s*2,s*2,color)
    }
  }
}

function crossing(g:Pen,game:Game,id:number,x:number,y:number,frame:number) {
  const kind=game.terrain.get(id)
  const {open,remaining,duration}=game.shortcut(id)!
  const vertical=col(id)===5 || col(id)===19
  const warning=open && remaining<=1.5
  const colors=['#ff87ae','#ffe268','#79ffce','#69ccff','#ca91ff']
  rect(g,x-16,y-16,32,32,open?'#291951':'#51374e')
  if (kind==='vent') {
    for (let j=-12;j<=12;j+=6) {
      rect(g,x+j-2,y-14,4,28,warning?'#ff782f':open?'#704254':'#ff3523')
      rect(g,x+j-1,y-14,2,28,open?'#a77566':'#ffcf4b')
      if (!open) {
        const lift=(frame*3+j+12)%18
        rect(g,x+j-3,y-lift+1,7,9,'#ffa576')
        rect(g,x+j-2,y-lift,5,6,'#fff3d9')
      }
    }
  } else if (kind==='gate') {
    for (let i=0;i<5;i++) for (const side of [-1,1]) {
      const tone=colors[(i+frame)%5],offset=side*(open?14:5)
      if (vertical===open) rect(g,x+offset-2,y-15+i*6,4,6,tone)
      else rect(g,x-15+i*6,y+offset-2,6,4,tone)
    }
  } else if (open) {
    for (const side of [-1,1]) {
      if (vertical) rect(g,x+side*13-2,y-16,4,32,'#e59a55')
      else rect(g,x-16,y+side*13-2,32,4,'#e59a55')
      arrow(g,x+(vertical?0:side*7),y+(vertical?side*7:0),vertical?(side>0?'down':'up'):(side>0?'right':'left'),'#81ffdf',2)
    }
  } else {
    for (let i=0;i<8;i++) {
      const a=(i+frame%4/4)*Math.PI/4
      rect(g,x+Math.cos(a)*11-3,y+Math.sin(a)*11-3,6,6,'#ffcb71')
    }
    rect(g,x-10,y-10,20,20,'#d48851')
    rect(g,x-8,y-8,16,16,'#ffe398')
  }
  if (!open || warning) {
    rect(g,x-9,y-9,18,18,'#401b39')
    if (open) {
      rect(g,x-2,y-7,4,8,'#ffdc58')
      rect(g,x-2,y+3,4,4,'#ffdc58')
    } else rect(g,x-7,y-2,14,4,'#fff5dd')
  }
  rect(g,x-13,y+10,26,5,'#301833')
  rect(g,x-12,y+11,Math.ceil(24*remaining/duration),3,warning?'#ffbd42':open?'#85ffce':'#ff7485')
}

export function terrain(g: Pen, game: Game, time: number) {
  const frame = Math.floor(time/180)
  for (const [id,kind] of game.terrain) {
    const x=col(id)*32+16, y=row(id)*32+16
    if (kind==='bush') {
      g.drawImage(shrub,x-17,y-7,34,19)
      rect(g,x-9,y-5,4,4,'#ff9eb9')
      rect(g,x+7,y+2,4,4,'#ff9eb9')
    } else if (kind==='ice') {
      rect(g,x-16,y-16,32,32,'#4c97e082')
      for (let j=0;j<4;j++) {
        rect(g,x-11+j*2,y-4-j*2,4,2,'#abeafa')
        rect(g,x+4+j*2,y+11-j*2,4,2,'#64c2eb')
      }
    } else if (kind==='gate' || kind==='vent' || kind==='gear') {
      crossing(g,game,id,x,y,frame)
    } else if (kind==='portal' || kind==='warp') {
      const warp=kind==='warp'
      if (warp) {
        rect(g,x-16,y-16,32,32,'#401973')
        arrow(g,x,y,row(id)<8?'down':'up','#fff1ff',2)
      }
      for (let i=0;i<12;i++) {
        const angle=i*Math.PI/6+time/500
        rect(g,x+Math.cos(angle)*12-2,y+Math.sin(angle)*11-2,4,4,i%3?(warp?'#f683ff':'#70bfff'):'#ebfdff')
      }
    } else {
      const belt=kind==='belt', dir=game.flow(id)!
      const [dx,dy]=moves[dir]
      rect(g,x-16,y-16,32,32,belt?'#89304b88':'#2d81b688')
      const drift = (frame%4)*2-3
      for (const n of [-9,9]) arrow(g,x+dx*(n+drift),y+dy*(n+drift),dir,
        belt?'#ff94ae':'#6de5ff',2)
      if (!belt) rect(g,x-15,y+13,Math.ceil(30*(1-game.elapsed%6/6)),2,game.elapsed%6>4.5?'#ffcd52':'#7ffffb')
    }
  }
}
