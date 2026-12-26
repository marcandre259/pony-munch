import { pixels, rect, sparkle, surface, type Pen } from './art'

// Keep the decoration inside walls. In particular, no collectible colors
// floating in the lanes, even around the two-player shortcuts.
const ornaments = [
  [
    '.........dd........',
    '....dd..dlgd...dd..',
    '..ddlggdlggd.ddlgd.',
    '.dlglggggggggggggd.',
    '.dggggggdddgggggd..',
    '..ddggddwwwddggggd.',
    '.dlggdwwwwwwwdgggd.',
    '.dgggdwppwppwdggd..',
    '..dgdwpwyyywpwdggd.',
    '..dgdwwwyoywwwdggd.',
    '.dlggdwpyyypwdggd..',
    '.dgggdwwpppwwdgd...',
    '..ddggddwwwddggd...',
    '....ddggdddggdd....',
    '......dd...dd......',
  ],
  [
    '.........o.........',
    '.......ooyo........',
    '.......oyyo........',
    '........oo.........',
    '..ww....ppp....ww..',
    '.wccw..pwppp..wccw.',
    '.cbcw..ppppp..wcbc.',
    '..ww..aaaaaaa..ww..',
    '.wcww..wwww...wwcw.',
    '.wwwcw.waaw..wcwww.',
    '..cccwwwaawwwcccc..',
    '.wwwwwwwaawwwwwwww.',
    'wccccwwwwwwwwccccww',
    '.bbbcccccccccccbbb.',
    '....bbbbbbbbbbb....',
  ],
  [
    '.........d.........',
    '........dld........',
    '.......dlggd.......',
    '......dlggggd......',
    '.....dlglggggd.....',
    '....dddlggggddd....',
    '......dllgggd......',
    '.....dlggggggd.....',
    '....dllgggggggd....',
    '...dddlggggggddd...',
    '....dllgggggggd....',
    '...dlgggllgggggd...',
    '..dllllgggggggggd..',
    '..dddddddoooddddd..',
    '........doood......',
  ],
  [
    '...................',
    '.......aaaaa.......',
    '.aa...awwwwpa...aa.',
    '.apa.awpwwpppa.apa.',
    '.awpawppwppwwpapwa.',
    '.awpawppppwpppapwa.',
    '..apapppwwppppapa..',
    '..awapppwwppppawa..',
    '.awpappppwpppwapwa.',
    '.appapwwppwppwapppa',
    '.apa.appppwppa.apa.',
    '.aa...apppppa...aa.',
    '.......aaaaa.......',
  ],
  [
    '.......aa..........',
    '......appa.........',
    '...aa.apwa...aa....',
    '..appaappa..appa...',
    '..apwaappa..apwa.aa',
    '..appaappaa.appaapa',
    '..apppappppaapppppa',
    '...aapppappappppaa.',
    'aa...aappaapppa....',
    'alaaaaappaappa..aa.',
    '.algggappappa.aala.',
    '..allgappappaaggla.',
    '...aagggllgggggla..',
    '.....aaaaaaaaaaa...',
  ],
  [
    '.........d.........',
    '........dwd........',
    '.......dwccd.......',
    '......dwwccbd..d...',
    '..d...dwcccbd.dcd..',
    '.dwd..dwcccbd.dwcd.',
    '.dwcdddwccbbddwccd.',
    '.dwcbddwccbbdwccbd.',
    '..dwbcdwccbdwccbd..',
    '..dwcbdccbbdccbbd..',
    '...dcbbdcbbdcbbd...',
    '...dcbbdbbbdbbbd...',
    '....dbbbbbbbbbd....',
    '.....ddddddddd.....',
  ],
  [
    '.........a.........',
    '........aya........',
    '.......aywya.......',
    'aa......aya......aa',
    'aya......a......aya',
    'awya....aya....aywa',
    '.ayya..aywya..ayya.',
    '.ayyyaywwyyyayyyoa.',
    '..ayyywppppwyyyya..',
    '..ayyyppwwppyyyoa..',
    '..aoyyyppppyyyooa..',
    '...aaaaaaaaaaaaa...',
    '...awyyywyywyyya...',
    '...aoooooooooooa...',
    '....aaaaaaaaaaa....',
  ],
].map((rows,i)=>pixels(rows,{
  d:i===2?'#263e75':'#3a2768',w:'#fffdf4',p:'#ff8ab1',a:'#983c82',y:'#ffe66b',o:'#e99143',
  l:i===2?'#8afae3':'#b7f878',g:i===2?'#2ab7b0':'#4bc689',c:'#9ff6ff',b:'#549ceb',
}))

const lanes = [
  ['#211943','#432358','#ff87bd'], ['#2e1b53','#533372','#ffe39a'],
  ['#102446','#233561','#7fffc4'], ['#381839','#5e244b','#ffa682'],
  ['#091d47','#124268','#75fff3'], ['#161d49','#263979','#a3e7ff'],
  ['#231447','#462364','#fbb7ff'],
]
export function laneLight(g:Pen,stage:number) {
  const {width:w,height:h}=g.canvas
  const [deep,lit,tint]=lanes[stage]
  const sky=g.createRadialGradient(w/2,h/2,6,w/2,h/2,w*.57)
  sky.addColorStop(0,lit)
  sky.addColorStop(1,deep)
  g.fillStyle=sky
  g.fillRect(0,0,w,h)
  for (let i=1;i<=550;i++) {
    const x=i*7919%w,y=i*2711%h
    rect(g,x,y,1,1,tint+'24')
    if (i%17===0) rect(g,x-1,y+1,3,1,tint+'10')
  }
}

export function medallion(g:Pen,stage:number,x:number,y:number,span:number,shade:string,accent:string) {
  const art=ornaments[stage]
  const start=x-Math.floor(art.width/2), top=y-Math.floor(art.height/2)
  rect(g,start+3,y+5,art.width-6,3,shade)
  if (span>=3) for (const dir of [-1,1]) {
    const u=x+dir*14
    sparkle(g,u,y+1,3,shade)
    sparkle(g,u,y,2,accent)
    if (span>=4) rect(g,u+dir*5,y,2,1,accent)
  }
  g.drawImage(art,start,top)
}

// Tiny repeating inlays on long walls, painted only when a maze changes.
export function inlay(g:Pen,x:number,y:number,stage:number,highlight:string,shade:string) {
  const n=(x*11+y*17)%31
  if (stage===0) {
    rect(g,x-3,y,5,2,shade)
    rect(g,x-4,y-2,3,2,'#5ad590')
    rect(g,x-3,y-2,1,1,'#baff9a')
    rect(g,x+1,y-1,3,2,'#83e58d')
    rect(g,x+2,y-2,2,1,'#caff93')
    rect(g,x-1,y-3,3,4,n%2?'#ff9cbf':'#ffdd9d')
    rect(g,x-2,y-2,5,2,'#fff7ee')
    rect(g,x,y-2,1,2,'#ffb338')
  } else if (stage===1) {
    rect(g,x-4,y,9,2,shade)
    rect(g,x-1,y-3,4,4,highlight)
    rect(g,x-4,y-1,9,2,highlight)
    rect(g,x-3,y+1,6,1,'#ffdaea')
  } else if (stage===2) {
    rect(g,x-3,y,7,2,shade)
    for(const dx of [-3,0,3]) {
      rect(g,x+dx-1,y-(dx?2:4),2,dx?3:5,'#3689bc')
      rect(g,x+dx-1,y-(dx?2:4),2,2,'#89ffdd')
    }
  } else if (stage===3) {
    rect(g,x-4,y,3,1,'#ffe57d')
    rect(g,x+2,y-2,1,3,'#ffedd8')
  } else if (stage===4) {
    rect(g,x-2,y-2,5,4,shade)
    rect(g,x-1,y-3,3,5,highlight)
    rect(g,x-2,y-2,5,3,'#9dfff4')
    rect(g,x-1,y-2,2,1,'#ffffff')
  } else {
    for (let i=-2;i<=2;i++) {
      const r=2-Math.abs(i)
      rect(g,x-r,y+i,r*2+1,2,shade)
      rect(g,x-r,y+i-1,r*2+1,1,stage===5?highlight:'#ffdb68')
    }
    rect(g,x-1,y-2,2,1,'#fff')
  }
}

export function halo(color:string) {
  const g=surface(48,48)
  const light=g.createRadialGradient(24,24,1,24,24,24)
  light.addColorStop(0,color+'c0')
  light.addColorStop(.48,color+'4a')
  light.addColorStop(1,color+'00')
  g.fillStyle=light
  g.fillRect(0,0,48,48)
  return g.canvas
}

const petals=lanes.map(([, ,tint])=>halo(tint))
export function glints(g:Pen,stage:number,points:number[],time:number) {
  for (let i=0;i<points.length;i+=2) {
    const phase=(time+i*879)%5300
    if (phase>1450) continue
    const x=points[i], y=points[i+1]
    const t=phase/1450, light=Math.sin(t*Math.PI)
    g.globalAlpha=light*.64
    g.drawImage(petals[stage],x-24,y-24)
    g.globalAlpha=light
    sparkle(g,x+Math.round(12*t)-6,y+6-t*13,Math.ceil(light*5),'#fffdeb')
  }
  g.globalAlpha=1
}
