import { pixels, rect, sparkle, surface, type Pen } from './art'

// Each region has a woven crest, a different mineral in the stonework,
// and its own light source. These drawings never touch the dungeon RNG.
export const palettes=[
  {cloth:'#52509d',edge:'#a398ff',light:'#78ffcf',deep:'#2b2461',lamp:'#ffa24c',mist:'#452b79'},
  {cloth:'#9c3f59',edge:'#ff9d64',light:'#ffe68a',deep:'#572750',lamp:'#ffd144',mist:'#774163'},
  {cloth:'#27588d',edge:'#54bfff',light:'#b7ffff',deep:'#1c325c',lamp:'#55ecff',mist:'#245680'},
  {cloth:'#256761',edge:'#88cf83',light:'#ffb8ee',deep:'#163453',lamp:'#88ff94',mist:'#285a68'},
  {cloth:'#752c83',edge:'#ea72ba',light:'#ffe49e',deep:'#3c1b5f',lamp:'#ff75da',mist:'#673076'},
]
const crests=[
  ['....x....','....x....','...xxx...','..xxxxx..','xxxxxxxxx','..xxxxx..','...xxx...','....x....','....x....'],
  ['..xxxxx..','.xx...xx.','xx..x..xx','x..xxx..x','x.xxxxx.x','x..xxx..x','xx..x..xx','.xx...xx.','..xxxxx..'],
  ['....x....','.x..x..x.','..x.x.x..','...xxx...','xxxxxxxxx','...xxx...','..x.x.x..','.x..x..x.','....x....'],
  ['..xx.xx..','.xxxxxxx.','.xx...xx.','xx..x..xx','xx.xxx.xx','xx..x..xx','.xx...xx.','.xxxxxxx.','..xx.xx..'],
  ['...xxxx..','..xxx....','.xxx.....','.xx....x.','.xx...xxx','.xxx...x.','..xxx....','...xxxxx.','....xxx..'],
].map((rows,i)=>pixels(rows,{x:palettes[i].light}))

// Distant scenery is painted once. Keep the most detailed features
// near the outer edges where the desktop playfield leaves the sky visible.
export function horizon(g:Pen,region:number) {
  const w=g.canvas.width,c=palettes[region]
  if (region===2 || region===3) {
    for (let x=0;x<w;x+=2) {
      const y=64+Math.sin(x*.021)*29+Math.sin(x*.043)*10
      const h=Math.round(29+13*Math.sin(x*.076))
      for(let j=0;j<h;j++) {
        g.globalAlpha=.27*(j/h)**2
        rect(g,x,y+j,2,1,region===2?'#77fff4':'#b7ff93')
      }
    }
    g.globalAlpha=1
  }
  if (region===2) {
    for(let i=0;i<w/68+1;i++) {
      const x=i*68,top=153+(i*57)%96
      for(let j=0;j<160;j+=2) {
        const r=Math.floor(j*.75)
        rect(g,x-r,top+j,r*2+1,2,'#4972ae')
        rect(g,x-r,top+j,r,2,'#7ab5de')
        if(j<28 || j<46 && j%12<7) rect(g,x-r,top+j,Math.ceil(r*1.25),2,'#d3faff')
      }
    }
  }
  for(const side of [0,1]) {
    const x=side?w-47:41,y=side?173:99
    if(region===0) {
      for(let j=0;j<27;j++) {
        const r=26-j
        rect(g,x-r,y+j,r*2,1,c.deep)
        rect(g,x-r,y+j,Math.ceil(r*.6),1,c.cloth)
      }
      for(const u of [-16,-8,11,19]) {
        rect(g,x+u,y,2,22+Math.abs(u),c.edge+'bf')
        sparkle(g,x+u,y+22+Math.abs(u),2,c.light)
      }
      rect(g,x-26,y-3,52,4,c.light)
      for (const u of [-15,-3,9]) {
        const h=10+Math.abs(u)
        rect(g,x+u,y-3-h,8,h,c.deep)
        rect(g,x+u,y-3-h,3,h,c.cloth)
        rect(g,x+u-1,y-5-h,10,3,c.edge)
      }
      sparkle(g,x+2,y-27,5,c.lamp)
    } else if(region===1) {
      for(let i=0;i<9;i++) {
        const u=x+(i%3)*16-16+(Math.floor(i/3)%2)*8,v=y+Math.floor(i/3)*13
        for(let j=-8;j<=8;j++) {
          const r=Math.min(7,15-2*Math.abs(j))
          rect(g,u-r,v+j,r*2,1,i%3===1?'#ffbb535e':'#ffe68a44')
          rect(g,u-r,v+j,1,1,'#ffe68a93')
        }
      }
    } else if(region===3) {
      for(const [u,v,r] of [[-35,91,25],[15,60,37],[-16,127,24]]) {
        rect(g,x+u-5,y+v,11,205,c.mist)
        rect(g,x+u-3,y+v,3,205,c.cloth)
        for(let j=0;j<r;j++) {
          const a=Math.round(Math.sqrt(r*r-j*j))
          rect(g,x+u-a,y+v-j,a*2,2,'#4c4683')
          rect(g,x+u-a,y+v-j,4,2,'#cb8adf')
        }
        rect(g,x+u-r,y+v,r*2,4,c.light)
        for(const dx of [-9,8,17]) {
          rect(g,x+u+dx,y+v-r+Math.abs(dx),5,5,'#ffdaed')
          rect(g,x+u+dx,y+v+4,1,Math.abs(dx),c.lamp)
        }
      }
    } else if(region===4) {
      for(const [dx,dy,r] of [[0,0,12],[19,13,5],[-21,-15,7]]) {
        for(let j=-r*2;j<=r*2;j++) {
          const a=r-Math.floor(Math.abs(j)/2)
          rect(g,x+dx-a,y+dy+j,a*2,1,c.deep)
          rect(g,x+dx-a,y+dy+j,a,1,j<0?c.edge:c.cloth)
          rect(g,x+dx-a,y+dy+j,1,1,'#ffc59d')
        }
        sparkle(g,x+dx,y+dy-r*2,3,c.light)
      }
    }
  }
}

export function nightAir(g:Pen,region:number,t:number) {
  const c=palettes[region],w=g.canvas.width
  for(let i=0;i<42;i++) {
    const speed=48+i%7*13
    const u=Math.round((i*71)%Math.ceil(w*.21)+9*Math.sin(t/1300+i))
    const x=i%2?u:w-u
    const y=(i*53+t/speed)%510
    if (region===1 && i%6===0) {
      rect(g,x-4,460-y,10,13,c.deep)
      rect(g,x-5,461-y,12,9,'#ff9649')
      rect(g,x-2,461-y,6,9,'#fff8af')
      rect(g,x,473-y,2,3,c.lamp)
    } else if (region===2) {
      sparkle(g,x,y-20,i%5===0?3:1,'#ffffffe6')
    } else {
      const v=490-y,size=Math.round(2+Math.sin(i+t/340))
      sparkle(g,x,v,size,i%4?c.light:c.lamp)
      if (i%7===0) g.drawImage(crests[region],x-4,v-4)
    }
  }
  const phase=(t%11000)/1050
  if (phase<1) {
    for(let j=0;j<17;j++) {
      const x=Math.round(w*.21-phase*145+j*3),y=Math.round(phase*80-j*2)
      rect(g,x,y,4,2,`rgba(255,246,187,${1-j/17})`)
      if (!j) sparkle(g,x,y,5,'#fff')
    }
  }
}

const garden = [
  [
    '.......bb...f......','....bbblg..fgf.....','...blgfggffgggff...',
    '..blggffgfgffffff..','...ffgfpppffggflgf.','.blggfpwwwpfggggff.',
    'blgffpwyyywpfggff..','ffgffpwoyowpfglggf.','.ffggfpwwwpfgggff..',
    '...ffgfpppfggffgf..','..bllggfffggfffgf..','..ffggff..ff...gf..',
    '....gf.........f...','....f..............',
  ],[
    '....yy.....yy......','...yccy...yccy.....','..ycbboy.yobbcy....',
    '..ybbboyyyobbby....','..yobbycccyoboy....','...oyycooocyyo.....',
    '...yyycooocyoyyy...','..ycocybbbyoycccy..','.ycbobyooyoyobbboy.',
    '.yobbbyyy..yobooby.','.yoooy..y..yoooooy.','..yyy...y...yyyyy..',
    '...y...yc...y......','...c...yo..........','.......o...........',
  ],[
    '.......ii..........','..ii..iwwt...i.....','.iwit.iwitt.iwt....',
    '.iwittiwittiwitt...','..iwitiwitiiitt.i..','..iwtiiiitiitt.iwt.',
    '.tiwttiiittiitiitt.','itittittntitttttn..','ntitintnnttttnnn...',
    '.nnwwwwwiiwiwwt....','...tiwiitttttt.....','....tit..tt..t.....',
    '....it...it........','....t..............',
  ],[
    '........pppp.......','......ppwwprr......','.....pwwppprrr.....',
    '....ppppprrrwwr....','....pwprrwwrrrr....','...prrrrrrrrrrrr...',
    '...fffgccccggfff...','..llgf.wwcyf...pp..','.llggf.wccyf..pwwr.',
    'fggff.fwccyy.prrrrr','..fggggccyygggfcf..','..ffflggffgffgggf..',
    '....ffgf..fggff....','......f....gf......','...........f.......',
  ],[
    '........y..........','.......ywy.........','...y...yyy...y.....',
    '...ay...y...ya.....','...alayyyayala.....','...alapppppala.....',
    '.aaalapwwwpalaaa...','..allapwywpalla....','...alaapppaala.....',
    '....ayyapayyaa.....','....la.aya.al......','....pa..y..ap......',
    '....a...y...a......','........c..........',
  ],
].map(rows=>pixels(rows,{
  b:'#8f4146',l:'#9efb9c',g:'#3fb993',f:'#194864',p:'#ff8bbc',r:'#bb387f',w:'#fff5ee',
  y:'#ffd256',o:'#fa8129',c:'#fff2aa',i:'#80ebff',t:'#489bdd',n:'#2855a1',a:'#723a9e',
}))

// Shallow niches alternate with buttresses. Each region grows something
// different in the gaps: roses, comb, frost, toadstools, or star crystals.
export function niche(g:Pen,x:number,y:number,region:number,variant:number) {
  const c=palettes[region]
  if (variant%3===0) {
    rect(g,x+8,y+6,32,36,'#140f3277')
    rect(g,x+12,y+3,24,37,c.deep)
    rect(g,x+15,y+6,18,31,c.cloth)
    rect(g,x+15,y+6,4,31,c.edge)
    rect(g,x+29,y+6,3,31,'#27123f6e')
    for(const v of [2,35]) {
      rect(g,x+7,y+v,34,9,c.deep)
      rect(g,x+9,y+v,30,6,c.cloth)
      rect(g,x+9,y+v,30,2,c.edge)
    }
    g.drawImage(crests[region],x+15,y+12,18,18)
    return
  }
  const sprite=garden[region],dy=variant%2?3:10
  rect(g,x+6,y+dy+6,36,18,'#180c397d')
  rect(g,x+11,y+dy+19,26,8,'#180c3966')
  g.drawImage(sprite,x+5,y+dy,sprite.width*2,sprite.height*2)
  if (variant%2) {
    g.globalAlpha=.75
    g.drawImage(sprite,x+1,y+23,sprite.width,sprite.height)
    g.globalAlpha=1
  }
}

export function floorSeal(g:Pen,x:number,y:number,region:number,large:boolean) {
  const c=palettes[region]
  g.save()
  g.translate(x,y)
  g.globalAlpha=large ? .43 : .21
  const radius=large?100:52
  for(let i=0;i<8;i++) {
    g.rotate(Math.PI/4)
    const r=Math.round(radius*.414)
    rect(g,-r,-radius,r*2,6,c.deep)
    rect(g,-r,-radius,r*2,2,c.edge)
    rect(g,-r,-radius+7,r*2,2,c.edge)
    rect(g,-r-5,-radius-4,11,12,c.deep)
    sparkle(g,-r,-radius+2,5,c.light)
    if (large) g.drawImage(crests[region],-10,-radius+15,20,20)
  }
  g.drawImage(crests[region],-18,-18,36,36)
  g.restore()
}

// The lip below the explored stonework is decorative. It must not depend
// on the contents of an unseen tile.
export function ledge(g:Pen,x:number,y:number,region:number,id:number) {
  const c=palettes[region]
  rect(g,x,y,48,8,'#0d0927')
  for (let i=0;i<4;i++) {
    const u=x+i*12, h=5+(id*47+i*13)%20
    rect(g,u,y,12,h+3,'#100c26')
    rect(g,u+1,y,10,h,c.deep)
    rect(g,u+1,y,3,h,c.cloth)
    rect(g,u+5,y+h,5,3,c.deep)
    if ((i+id)%3===0) rect(g,u+3,y+h+4,4,4,c.cloth)
  }
  rect(g,x,y,48,4,'#110c28a0')
  if (id%3===1) {
    const art=garden[region]
    g.globalAlpha=.73
    g.drawImage(art,x+8,y+2,30,22)
    g.globalAlpha=1
  }
}

export function carpet(g:Pen,x:number,y:number,region:number) {
  const c=palettes[region]
  g.save()
  g.translate(x,y)
  rect(g,-70,-67,140,140,'#18123388')
  rect(g,-69,-69,138,138,c.deep)
  rect(g,-66,-66,132,132,c.edge)
  rect(g,-64,-64,128,128,c.cloth)
  for (let i=-60;i<=60;i+=4) rect(g,-62,i,124,1,'#130a311a')
  for (let side=0;side<4;side++) {
    g.rotate(Math.PI/2)
    for (let i=-58;i<=58;i+=8) {
      rect(g,i,-72,4,5,c.edge)
      rect(g,i,-72,2,4,c.light)
      rect(g,i,-61,3,3,c.deep)
    }
    rect(g,-55,-56,110,2,c.deep)
    for (let i=0;i<8;i++) {
      rect(g,-56+4*i,-28-i*4,5,5,c.edge)
      rect(g,-52+4*i,-28-i*4,4,4,c.deep)
    }
    rect(g,-51,-51,10,10,c.deep)
    sparkle(g,-46,-46,5,c.light)
    g.drawImage(crests[region],-9,-52,18,18)
  }
  for (let i=-8;i<=8;i++) {
    const w=34-4*Math.abs(i)
    rect(g,-w,i*4-2,w*2,4,c.edge)
    if (w>6) rect(g,-w+6,i*4-2,w*2-12,4,c.deep)
  }
  g.drawImage(crests[region],-13,-13,27,27)
  // Crossing threads preserve the four movement boundaries under the rug.
  for(const v of [-24,24]) {
    rect(g,v,-69,2,138,'#180d3e40')
    rect(g,-69,v,138,2,'#180d3e40')
  }
  g.restore()
}

export function banner(g:Pen,x:number,y:number,region:number) {
  const c=palettes[region]
  rect(g,x+10,y+5,30,35,'#140b3e80')
  rect(g,x+8,y+4,32,5,'#39214a')
  rect(g,x+7,y+4,34,2,'#ffa353')
  rect(g,x+11,y+7,26,29,c.deep)
  rect(g,x+13,y+7,22,27,c.cloth)
  for(const u of [14,32]) rect(g,x+u,y+8,2,27,c.edge)
  for(let j=0;j<5;j++) rect(g,x+11+j*2,y+34+j*2,26-j*4,2,j===4?c.light:c.edge)
  g.drawImage(crests[region],x+15,y+12,18,18)
}

export function stainedGlass(g:Pen,x:number,y:number,region:number) {
  const c=palettes[region]
  for(let i=0;i<5;i++) {
    const w=15-i*3
    rect(g,x+24-w,y+14-i*3,2*w,30+i*3,'#22133f')
    if (i<4) rect(g,x+27-w,y+16-i*3,2*w-6,24+i*3,c.cloth)
  }
  for (const dx of [14,26]) {
    rect(g,x+dx,y+15,8,24,c.edge)
    rect(g,x+dx,y+15,3,24,c.light)
    rect(g,x+dx,y+17,8,4,'#ffffff66')
  }
  rect(g,x+12,y+24,24,3,c.deep)
  rect(g,x+7,y+40,34,5,c.deep)
  rect(g,x+7,y+40,34,2,c.edge)
}

export function nightMist(region:number) {
  const c=palettes[region]
  const size=768,g=surface(size,size)
  rect(g,0,0,size,size,'#100e29')
  for (let i=0;i<12;i++) {
    const x=(i*257+31)%size,y=(i*131+43)%size
    for (const dx of [0,-size,size]) for (const dy of [0,-size,size]) {
      const mist=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,196)
      mist.addColorStop(0,c.mist+'93')
      mist.addColorStop(1,c.mist+'00')
      g.fillStyle=mist
      g.fillRect(x+dx-196,y+dy-196,392,392)
    }
  }
  for (let i=1;i<=380;i++) {
    const x=5+(i*i*41+13*i)%757,y=5+(i*97+i*i*3)%755
    sparkle(g,x,y,i%17 ? 1:3,i%4 ? '#afa4ff39' : c.light+'75')
  }
  // Silhouettes of the lower ruins and their tiny, distant windows.
  for (const [x,y,s] of [[134,126,2],[604,308,3],[302,608,2],[423,209,1],[680,703,1]]) {
    g.save()
    g.translate(x,y)
    g.scale(s,s)
    for (const [u,h] of [[-14,17],[13,27],[0,36]]) {
      rect(g,u-5,-h,10,h,'#100d2a88')
      rect(g,u-5,-h,3,h,c.mist+'59')
      for (let i=0;i<7;i++) rect(g,u-i,-h-14+i*2,1+i*2,2,'#110d2bb3')
      rect(g,u-3,-h+3,2,3,c.light+'57')
    }
    for(let i=0;i<20;i++) {
      const h=6+(i*7)%9+Math.min(i,19-i)*2
      rect(g,i*2-20,0,2,h,'#110e2ba6')
      rect(g,i*2-20,0,2,2,c.edge+'3d')
    }
    g.restore()
  }
  return g.canvas
}

export function flame(g:Pen,x:number,y:number,t:number,color:string) {
  const sway=Math.round(2*Math.sin(t/112))
  for(let k=0;k<7;k++) {
    const w=k<2?7+k:9-k
    const dx=Math.round(sway*k/4+Math.sin(k+t/93))
    rect(g,x-w+dx,y-k*3,w*2,4,color)
    if(k<4) rect(g,x-3+dx,y-k*3,7-k,3,'#fff2ad')
  }
  const offset=(t/39)%16
  rect(g,x+sway*2,y-20-offset,2,3,'#fff3c1')
}

export function pond(g:Pen,x:number,y:number,t:number,ice:boolean,edges:boolean[]) {
  rect(g,x,y,48,48,ice?'#80c7f4':'#204582')
  rect(g,x+1,y+1,46,46,ice?'#a8e4fa':'#265b9c')
  if (ice) {
    for(let i=0;i<9;i++) {
      rect(g,x+5+i*3,y+30-i*3,6,3,'#ebffff')
      rect(g,x+16+i*3,y+38-i*3,4,3,'#d8f8ff')
    }
  } else {
    for(let i=0;i<4;i++) {
      const u=x+8+(i*11)%21+Math.round(Math.sin(t/480+i)*5)
      const v=y+9+i*9
      rect(g,u,v,12,2,'#53b8dc')
      rect(g,u+8,v-2,7,2,i%2?'#76e4ff':'#95ffff')
      rect(g,u-3,v+3,12,2,'#1a4e89')
    }
  }
  for(let i=0;i<4;i++) if (edges[i]) {
    g.save()
    g.translate(x+24,y+24)
    g.rotate(i*Math.PI/2)
    rect(g,-24,-24,48,4,'#171a4880')
    for(let j=0;j<6;j++) {
      const v=-20+Math.round(Math.sin(t/380+j)*1.4)
      rect(g,-24+j*8,v,8,3,ice?'#cffbff':'#43afd2')
    }
    g.restore()
  }
}
