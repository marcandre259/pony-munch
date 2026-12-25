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
    } else if (kind==='gate') {
      const open=game.gatesOpen
      rect(g,x-16,y-16,32,32,open?'#291951':'#634f87')
      const colors=['#ff87ae','#ffe268','#79ffce','#69ccff','#ca91ff']
      for (let i=0;i<5;i++) {
        const tone=colors[(i+frame)%5]
        for (const side of [-1,1]) {
          const offset = side*(open?14:5)
          if (col(id)===5 || col(id)===19) rect(g,x+offset-2,y-15+i*6,4,6,tone)
          else rect(g,x-15+i*6,y+offset-2,6,4,tone)
        }
      }
      if (game.elapsed%6>5) sparkle(g,x,y,frame%2?8:4,'#fff')
    } else if (kind==='portal') {
      for (let i=0;i<12;i++) {
        const angle=i*Math.PI/6+time/500
        rect(g,x+Math.cos(angle)*12-2,y+Math.sin(angle)*10-2,4,4,i%3?'#70bfff':'#ebfdff')
      }
    } else {
      const belt=kind==='belt', dir=game.flow(id)!
      const [dx,dy]=moves[dir]
      rect(g,x-16,y-16,32,32,belt?'#89304b88':'#2d81b688')
      const drift = (frame%4)*2-3
      for (const n of [-9,9]) arrow(g,x+dx*(n+drift),y+dy*(n+drift),dir,
        belt?'#ff94ae':'#6de5ff',2)
    }
  }
}
