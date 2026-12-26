import { pixels, rect, sparkle, star, surface, type Pen } from './art'
import { courses, features } from './mazes'

// Keep the decoration inside walls. In particular, no collectible colors
// floating in the lanes, even around the two-player shortcuts.
export const ornaments = [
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
  [
    '........a..........',
    '........aa.........',
    '.......aooa........',
    '....a..aoyoa.......',
    '...aoaaoyyya..a....',
    '...aoooywwyoaaoa...',
    '..aoyoywwwyyoooa...',
    '..aoyyywwwwyyyoa...',
    '..aoyyywwwwyyoya...',
    '...aoyyyyyyyyoa....',
    '.dddddddddddddddd..',
    '..dbbbbbbbbbbbbd...',
    '...ddddddbddddd....',
    '......dbbbbd.......',
    '....dddddddddd.....',
  ],
  [
    '.......ddddd.......',
    '....dd.dyyyd.dd....',
    '...dyyddoooddyyd...',
    '...dyoooyyyoooyd...',
    '....doyywwwyyod....',
    '.dddoywwwwwwwyoddd.',
    '.dyoywwwwdwwwwyoyd.',
    '.dyoywwwwdwwwwyoyd.',
    '.dyoywwwwdddwwyoyd.',
    '.dddoywwwwwwwyoddd.',
    '....doyywwwyyod....',
    '...dyoooyyyoooyd...',
    '...dyyddoooddyyd...',
    '....dd.dyyyd.dd....',
    '.......ddddd.......',
  ],
  [
    '.........d.........',
    '........dwd........',
    '........dwd........',
    '...d...dcwcd...d...',
    '....dddccwccddd....',
    '....dcwwwywwwcd....',
    '..ddccwyyyyywccdd..',
    'ddwwwwyywwwyywwwwdd',
    '..ddccwyyyyywccdd..',
    '....dcwwwywwwcd....',
    '....dddccwccddd....',
    '...d...dcwcd...d...',
    '........dwd........',
    '........dwd........',
    '.........d.........',
  ],
].map((rows,i)=>pixels(rows,{
  d:i===2?'#263e75':'#3a2768',w:'#fffdf4',p:'#ff8ab1',a:'#983c82',y:'#ffe66b',o:'#e99143',
  l:i===2?'#8afae3':'#b7f878',g:i===2?'#2ab7b0':'#4bc689',c:'#9ff6ff',b:'#549ceb',
}))

const lanes = [
  ['#211943','#432358','#ff87bd'], ['#2e1b53','#533372','#ffe39a'],
  ['#102446','#233561','#7fffc4'], ['#381839','#5e244b','#ffa682'],
  ['#091d47','#124268','#75fff3'], ['#161d49','#263979','#a3e7ff'],
  ['#231447','#462364','#fbb7ff'], ['#281327','#602034','#ff9145'],
  ['#10283a','#184759','#ffe494'], ['#10133f','#48277e','#8cfbff'],
]
// Edge, highlight, top, face, shade, bottom and sparkle.
export const walls = [
  ['#52319e','#fff2fc','#edbcff','#b685f2','#9059d8','#6338af','#ffddff'],
  ['#903c9c','#fff0ee','#ffbadd','#fd87c8','#db5cba','#a242a3','#ffb3d8'],
  ['#3f58bb','#e5feff','#9feeff','#6ec9f8','#508ce6','#4656b6','#abf7f6'],
  ['#ad3167','#fff6da','#ffb9b6','#ff7888','#e64b78','#b7336c','#ffd5bf'],
  ['#265994','#e0fff0','#91fbe0','#45d9c2','#249fb6','#3071a9','#8dffe0'],
  ['#4a53ac','#f4ffff','#c8f6ff','#9ad8ff','#7192f6','#635cd5','#edfffd'],
  ['#a34870','#fffde7','#ffed9e','#ffbd59','#f08751','#bd5363','#fff5ad'],
  ['#872b56','#fff6a0','#ffb557','#ed6941','#bc3757','#852948','#ffe97b'],
  ['#79415a','#fff6ca','#ffe29a','#dfab66','#b47450','#834660','#fff1ae'],
  ['#6433ab','#fdfaff','#a4f4ff','#7ea8ff','#9473e8','#703fd3','#f8faff'],
]
export function wallColors(stage:number,depth:number) {
  if (stage===6) return walls[[1,6,4,2,0][Math.min(4,Math.round(depth/32))]]
  return walls[stage]
}

export function preview(stage:number,duo:boolean) {
  const g=surface(125,85)
  const rows=duo?courses[stage].multiplayer:courses[stage].classic
  const terrain=features(stage)
  laneLight(g,stage)
  rows.forEach((line,y)=>[...line].forEach((tile,x)=>{
    const u=x*5,v=y*5
    if (tile==='#' && !terrain.has(y*25+x)) {
      const [,light,,face,shade]=wallColors(stage,Math.min(x,24-x,y,16-y)*16)
      rect(g,u,v,5,5,shade)
      rect(g,u,v,5,4,face)
      if (rows[y-1]?.[x]!=='#') rect(g,u,v,5,1,light)
    } else if ((x===1||x===23) && (y===1||y===15)) g.drawImage(star,u-1,v-1,7,7)
    else if (terrain.has(y*25+x)) rect(g,u+1,v+1,3,3,lanes[stage][2])
    else rect(g,u+2,v+2,1,1,'#ffefb8')
  }))
  g.drawImage(ornaments[stage],53,35)
  return g.canvas
}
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
export function flourish(g:Pen,stage:number,elapsed:number,won:boolean,full:boolean) {
  const emblem=ornaments[stage]
  if (!won) {
    if (elapsed>1450) return
    const progress=elapsed/1450
    for (const side of [0,1]) {
      const x=Math.round(side?800*progress:800*(1-progress)), y=side?528:16
      g.drawImage(petals[stage],x-36,y-36,72,72)
      for (let i=1;i<=7;i++) sparkle(g,x+(side?-1:1)*i*14,y+5*Math.sin(i+progress*20),8-i,'#fff9cb')
      g.drawImage(emblem,x-19,y-15,38,30)
    }
    return
  }
  for (let i=0;i<(full?100:46);i++) {
    const x=(i*439)%800+Math.sin(i+elapsed/450)*22
    const y=(i*257+elapsed*(.08+i%6*.017))%650-73
    const sprite=full?ornaments[i%ornaments.length]:emblem
    if (i%4===0) g.drawImage(sprite,Math.round(x)-19,Math.round(y)-15,38,30)
    else sparkle(g,x,y,Math.round(6+3*Math.sin(i+elapsed/140)),i%2?'#fffdec':lanes[stage][2])
  }
}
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
