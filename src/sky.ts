import { heart, ink, pixels, pony, rect, sparkle, surface, type Pen } from './art'
import { nightSky } from './keep'
import { skyline, skylineMotion } from './skyline'

const letters: Record<string, string[]> = {
  P: ['11111110','11111111','11100111','11100111','11111111','11111110','11100000','11100000','11100000'],
  O: ['01111110','11111111','11100111','11100111','11100111','11100111','11100111','11111111','01111110'],
  N: ['111000111','111100111','111100111','111110111','111111111','111011111','111001111','111001111','111000111'],
  Y: ['11100111','11100111','11100111','11100111','01111110','00111100','00111100','00111100','00111100'],
  M: ['1110000111','1111001111','1111111111','1111111111','1111111111','1110110111','1110000111','1110000111','1110000111'],
  U: ['11100111','11100111','11100111','11100111','11100111','11100111','11100111','11111111','01111110'],
  C: ['01111110','11111111','11100111','11100000','11100000','11100000','11100111','11111111','01111110'],
  H: ['11100111','11100111','11100111','11111111','11111111','11111111','11100111','11100111','11100111'],
  '!': ['1111','1111','1111','1111','1111','0000','0000','1111','1111'],
}
export function logo(g: Pen) {
  const star = pixels([
    '.....x.....',
    '....xwx....',
    '....xyx....',
    '.xxxwyyxxx.',
    'xwyyyyyyyox',
    '.xyyyyyyox.',
    '..xyyyyox..',
    '..xyyyyox..',
    '.xyyoxyyox.',
    '.xoxx.xxox.',
    '.xx.....xx.',
  ], {x:ink, w:'#fffdd8', y:'#ffe951', o:'#ff9937'})
  const candy = ['#ffe7f1','#ffbadb','#ff99ca','#ff99ca','#ff7fbb','#ff7fbb','#ff64a8','#ff64a8','#fa4f96']
  const gold = ['#fffed8','#ffef93','#ffe86b','#ffe86b','#ffdc4c','#ffdc4c','#ffc539','#ffc539','#ffa636']
  for (const flip of [false, true]) {
    g.save()
    if (flip) { g.translate(g.canvas.width, 0); g.scale(-1, 1) }
    g.imageSmoothingEnabled = false
    g.drawImage(star, 4, 1)
    sparkle(g, 2, 12, 2, '#fffbc9')
    sparkle(g, 12, 16, 1, '#fff')
    g.restore()
  }
  for (const layer of [0, 1, 2, 3]) {
    let x = 18
    for (const c of 'PONY MUNCH!') {
      if (c === ' ') { x += 4; continue }
      const pink = x < 55
      const glyph = letters[c]
      glyph.forEach((line, y) => [...line].forEach((bit, j) => {
        if (bit === '0') return
        const l = x + j, t = y + 3
        if (layer === 0) {
          rect(g, l - 1, t, 3, 6, '#fff8ff')
          rect(g, l - 2, t + 1, 5, 4, '#fff8ff')
        } else if (layer === 1) {
          rect(g, l - 1, t - 1, 3, 5, ink)
          rect(g, l - 2, t, 5, 3, ink)
        } else if (layer === 2) rect(g, l, t + 1, 1, y === 8 ? 2 : 1, pink ? '#bd3778' : '#dd5939')
        else {
          const shine = (y === 1 && j === 1) || (y === 2 && j === 0)
          rect(g, l, t, 1, 1, shine ? '#fffcfd' : (pink ? candy : gold)[y])
        }
      }))
      x += glyph[0].length + 2
    }
  }
}

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const ponies = [false, true].map(blue => [
  pony(blue), pony(blue, 0, true), pony(blue, 0, false, false, true),
])
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const fish = pixels([
  '....oooo...o', '..oowoowo.oo', '.owowooowooo', '.oxowooowooo',
  '..oowoowo.oo', '....oooo...o',
], {o:'#ff975e', w:'#fff8db', x:ink})
const balloon=pixels([
  '......aaaaa......',
  '....aapppppaa....',
  '...apppwwwpppa...',
  '..apwwwwwwppppa..',
  '.apwwypwwppypppa.',
  '.apwyypppppyyppa.',
  'apppyypppppyypppa',
  'apppyywwpwwyypppa',
  'apppyywwwwwyypraa',
  'apppyywwwwwyyprra',
  '.apppywwwwwyprra.',
  '.apppyypwwyyrraa.',
  '..arppyypyyrraa..',
  '...arppyyyrraa...',
  '....arpppprra....',
  '.....arrarra.....',
  '......aaaaa......',
  '......a...a......',
  '......a...a......',
  '.....aaaaaaa.....',
  '.....ayyyyya.....',
  '.....aooooaa.....',
  '......aaaaa......',
],{a:'#914574',p:'#ff809e',w:'#fff7db',y:'#ffcf66',r:'#dc5487',o:'#dd824f'})

// Decorative motion stays outside the cabinet. All positions are calculated
// in the low-resolution landscape, independently of the gameplay clock.
function weather(g:Pen,level:number,time:number,gap:number) {
  const {width:w,height:h}=g.canvas
  if (gap<36) return
  if (level===3 || level>=7) skylineMotion(g,level,gap,time)
  if (level===8 || level===9) return
  for (const side of [0,1]) {
    const x=Math.round(side?w-gap*.5:gap*.5)
    if (level===4) {
      g.save()
      if (side) { g.translate(w,0); g.scale(-1,1) }
      for (let j=0;j<5;j++) {
        const u=(gap+60)-(time/85+side*83+j*19)%(gap+85)
        const v=h*(.23+side*.04+j%3*.065)+Math.sin(j+time/550)*3
        g.drawImage(fish,Math.round(u),Math.round(v),18,9)
      }
      g.restore()
    } else if (level===5) {
      for (let j=0;j<5;j++) {
        const dx=(j-2)*10
        const t=(time/3500+j*.21)%1
        if (t<.5) sparkle(g,x+dx-2,h*.54-20+Math.abs(dx)+t*14,Math.ceil(Math.sin(t*Math.PI*2)*4),'white')
      }
    } else if (level===6) {
      for (const dir of [-1,1]) for (let j=0;j<20;j++) {
        const t=(time/1400+j/20)%1
        rect(g,x+dir*t*31,h*.56-138*t*(1-t),2,3,j%3?'#84ebff':'#fff')
      }
      rect(g,x-34,h*.56,68,5,'#f8cefc')
      rect(g,x-31,h*.56,62,2,'#86dbff')
    } else if (level===0) {
      for (let j=0;j<6;j++) {
        const u=Math.round(x+(j-2.5)*gap/6), v=h*.945+Math.cos(j)*5
        const sway=Math.round(Math.sin(time/500+j)*2)
        rect(g,u,v,2,9,'#4b9d62')
        rect(g,u+sway-4,v-2,9,4,'#ff87a3')
        rect(g,u+sway-2,v-4,4,8,'#fff2f6')
        rect(g,u+sway-1,v-1,3,3,'#ffb73e')
      }
    }
  }
  if (level===0 || level===1 || level===3 || level===6) {
    for (const side of [0,1]) {
      const size=side || gap<84?1:2
      const x=gap*(.46+.21*Math.sin(time/12900+side*3))
      const y=h*(.23+.095*Math.sin(time/5700+side*2.4))
      g.drawImage(balloon,Math.round((side?w-x:x)-8*size),Math.round(y-11*size),17*size,23*size)
    }
  }
  for (let i=1;i<=38;i++) {
    const t=time/1000+i*73
    const x=Math.round((i*97)%Math.floor(gap-18)+9+Math.sin(t*.55)*7)
    const u=i%2?w-x:x
    const y=Math.floor((t*(i%5+4))%h)
    if (level===7) {
      sparkle(g,u,h-y,1+i%3,i%2?'#ffb451':'#ffeb9c')
    } else if (level===4) {
      const v=h-y
      rect(g,u-2,v-2,5,5,'#aefaff69')
      rect(g,u-1,v-2,2,1,'#ffffff')
    } else if (level===5) {
      sparkle(g,u,y,1+i%3,'#fffaffcc')
    } else if (level===2 || level===6) {
      const pulse=Math.max(0,Math.sin(t*1.7))
      if (level===2 && pulse>.5) {
        rect(g,u-3,y-3,7,7,'#b7ff8822')
        rect(g,u-1,y-1,3,3,'#beff85')
      }
      if (pulse>.18) sparkle(g,u,y,Math.ceil(3*pulse),'#fffbb1')
    } else if (y>h*.32) {
      const flap=Math.round((Math.cos(t*8)+1)*1.5)
      const tone=i%3?'#ff7fa2':'#ffe176'
      rect(g,u-1,y,3,1,'#bc5980')
      rect(g,u-2,y-flap,2,flap,tone)
      rect(g,u+1,y-flap,2,flap,tone)
      rect(g,u-1,y-1,1,1,'#fffedb')
    }
  }
}

export function landscape(canvas: HTMLCanvasElement, level: number) {
  if (document.body.classList.contains('delving')) {
    const render=nightSky(canvas,level)
    return (time:number)=>render(reduced.matches?1500:time)
  }
  const screen = canvas.getContext('2d')!
  const { innerWidth: w, innerHeight: h } = window
  const scale = Math.max(1.5, Math.min(w / 540, h / 330))
  const W = canvas.width = Math.ceil(w / scale), H = canvas.height = Math.ceil(h / scale)
  screen.imageSmoothingEnabled = false
  const g = surface(W, H)
  const rnd = random(543)
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2))
      rect(g, x - r, y + i, r * 2 + 1, 1, color)
    }
  }
  const gradient = g.createLinearGradient(0, 0, 0, H * .72)
  const skies = [
    ['#719af7','#a9ceff','#ffd4ec','#ffebca'],
    ['#bc8af2','#ffc0dd','#ffe7ae','#fff5d5'],
    ['#524598','#946ace','#ffa2c5','#ffcaab'],
    ['#ff838f','#ffc597','#ffe4af','#fff3db'],
    ['#89f6ef','#42c9e3','#5385d7','#6956ad'],
    ['#323275','#4164ba','#86c9ff','#ffe9fa'],
    ['#8965e7','#d199ff','#ffc6ed','#ffe0b3'],
    ['#411d51','#a24368','#ff8e4d','#ffda88'],
    ['#1e3657','#45959b','#ffc27f','#ef8871'],
    ['#161447','#442b88','#9557d7','#faabed'],
  ]
  skies[level].forEach((c, i) => gradient.addColorStop(i / 3, c))
  g.fillStyle = gradient
  g.fillRect(0, 0, W, H)
  for (let i = 0; i < 100; i++) {
    sparkle(g, Math.floor(rnd() * W), Math.floor(rnd() * H * 0.6), i < 20 ? 2 : 1, i % 2 ? '#fff3a9' : '#fff9ff')
  }
  function puff(x: number, y: number, s: number) {
    const pieces = [[0, 0, 36, 4], [-19,-4,13,7], [-8,-9,12,11], [4,-11,13,15], [17,-5,10,9], [28,-2,7,5]]
    for (const [i, c] of ['#e4cefa','#ffedf5','#fffdf8'].entries()) {
      for (const [dx, dy, rx, ry] of pieces) {
        oval(x + dx * s, y + (dy + (2 - i) * 2) * s,
          Math.round(rx * s), Math.round(ry * s), c)
      }
    }
    rect(g, x - 29 * s, y + s, 30 * s, 3, '#fff0f8')
    rect(g, x + 35 * s, y + 4 * s, 6 * s, 2, '#ffedf9')
  }
  if (level === 4) {
    // Light shafts and little schools of fish.
    for (let x = 0; x < W * 1.5; x += 42 + Math.floor(rnd() * 80)) {
      for (let y = 0; y < H * .65; y++) rect(g, x - y * .45, y, 5 + Math.floor(y / 9), 1, '#ffffff19')
    }
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H * .65)
      const r = 2 + i % 4
      oval(x,y,r,r,'#cffdffab')
      oval(x,y,r-1,r-1,'#55ccec')
      rect(g,x-1,y-r+1,2,1,'#fff')
    }
  } else if (level === 5) {
    for (let x = 0; x < W; x++) {
      const y = H * (.17 + .05 * Math.sin(x / 44) + .05 * Math.sin(x / 79))
      const size = 18 + Math.floor(16 * rnd())
      for (let j = 0; j < size; j++) {
        g.fillStyle = `rgba(117,255,220,${.58 * (1 - j / size)})`
        g.fillRect(x,Math.round(y) - j,1,1)
      }
    }
  } else if (level === 6) {
    const colors = ['#ff76a7','#ffb570','#fff285','#88f0ca','#83ceff','#b499fc']
    for (let x = 0; x < W; x++) {
      const y = H * (.04 + .48 * (1 - Math.sqrt(1 - (2 * x / W - 1) ** 2)))
      colors.forEach((c,i) => rect(g,x,y+i*5,1,6,c))
    }
  }
  if (level < 4 || level===6) for (const left of [true, false]) {
    const at = (x: number) => left ? x : W - x
    puff(at(8), H * (left ? .276 : .235), 2)
    if (W > 390) puff(at(W * .18), H * (left ? .142 : .33), 1)
    puff(at(W * .067), H * (left ? .46 : .41), 1)
  }
  if (level !== 4 && level<7) for (let i = 0; i <= W + 60; i += 53) puff(i, H * .67 + rnd() * 18, 2)

  // Distant ridges and pine trees
  if (level === 5) {
    for (let x = 0; x < W + 65; x += 65) {
      const top = Math.floor(H * (.3 + rnd() * .16))
      for (let i = 0; i < H * .7 - top; i++) {
        const r = Math.floor(i * .68)
        const snow = i < 27 + 6 * Math.sin(i / 3)
        rect(g,x-r,top+i,r*2+1,1,snow ? '#b7deff' : '#6664b6')
        rect(g,x-r,top+i,r+Math.floor(i*.22),1,snow ? '#f4ffff' : '#999bea')
        if (i < 32) rect(g,x-r,top+i,Math.ceil(r/3),1,'#fff')
      }
    }
  } else if (level < 4 || level===6) for (let i = -20; i < W + 100; i += 65) {
    const y = H * (.52 + rnd() * .12)
    const radius = 35 + Math.floor(rnd() * 30)
    oval(i, y + 64, radius, 64, '#b39aed')
    oval(i - 5, y + 69, radius - 4, 68, '#d2b5fa')
    oval(i - 10, y + 11, 3, 6, '#e5cbff')
  }
  if (level !== 4 && level<7) for (let x = 0; x < W; x++) {
    const y = Math.round(H * .68 + Math.sin(x / 43) * 10 + Math.cos(x / 13) * 3)
    if (rnd() < .22) {
      const ht = Math.floor(5 + rnd() * 13)
      for (let u = 0; u < ht; u++) {
        const r = Math.floor(u * .37)
        rect(g, x - r, y - ht + u, r * 2 + 1, 1, '#9389db')
      }
    }
    rect(g, x, y, 1, H - y, '#9389db')
    const green = Math.round(H * .699 - Math.sin(x / 51) * 8)
    rect(g, x, green, 1, H - green, level === 5 ? '#a5caff' : level === 6 ? '#d8b6ff' : '#8bd4be')
  }
  if (level === 1 || level === 6) {
    function tower(x: number, y: number, size: number) {
      const r = size
      rect(g, x - r, y, 2 * r, 54, '#b282d4')
      rect(g, x - r + 2, y, r + 4, 54, '#ffdae2')
      rect(g, x - r, y, 2 * r, 4, '#cf92c8')
      for (let i = 0; i < 2; i++) {
        rect(g, x - 3, y + 9 + i * 13, 5, 7, '#77569f')
        rect(g, x - 2, y + 8 + i * 13, 3, 2, '#77569f')
        rect(g, x - 2, y + 10 + i * 13, 2, 5, '#fff597')
      }
      for (let i = 0; i <= r + 4; i++) {
        rect(g, x - i, y - 2 * (r + 4 - i), 2 * i + 1, 2, level === 6 ? '#6155bd' : '#9c4ba6')
        rect(g, x - i, y - 2 * (r + 4 - i), i + 1, 2, level === 6 ? '#6caaff' : '#e763aa')
      }
      const tip = y - 2 * (r + 4)
      rect(g, x, tip - 11, 1, 11, '#975177')
      rect(g, x + 1, tip - 11, 11, 6, '#ff5679')
      rect(g, x + 1, tip - 11, 11, 1, '#fff89a')
      sparkle(g, x, tip, 3, '#fffb92')
    }
    for (const x of [Math.round(W * .095), Math.round(W * .905)]) {
      const y = Math.round(H * (level === 6 ? .51 : .46))
      if (level === 6) tower(x, y - 27, 18)
      tower(x - 23, y + 12, 8)
      tower(x + 22, y + 8, 9)
      tower(x, y - 4, 13)
      puff(x, y + 52, level === 6 ? 1 : 2)
    }
  } else if (level === 2) {
    for (let x = 0; x < W; x += 27) {
      const base = Math.round(H * .735)
      const top = Math.round(H * (.39 + rnd() * .18))
      rect(g, x - 3, top + 20, 7, base - top, '#614488')
      for (let y = top; y < base - 18; y += 13) {
        const size = Math.min(24, 11 + (y - top) / 4)
        for (let i = 0; i < size; i++) {
          rect(g, x - i, y + i, 2 * i + 1, 1, '#54569a')
          rect(g, x - i, y + i, i + 1, 1, '#7561b7')
        }
        sparkle(g, x + Math.round(rnd() * 12 - 6), y + 8, 2, '#fff2a6')
      }
    }
  } else if (level === 3) {
    for (let x = 0; x < W; x++) {
      const y = H * .09 + 12 * Math.sin(Math.PI * (x % 120) / 120)
      rect(g,x,y,1,1,'#bd557f')
      const flag = Math.floor(x / 14) % 4, dx = Math.abs(x % 14 - 7)
      if (dx < 6) rect(g,x,y+1,1,12-dx*2,['#ff5e8c','#fff7d6','#4fcacd','#ffdc53'][flag])
    }
    for (let x = 4; x < W + 42; x += 41) {
      const y = Math.floor(H * (.37 + rnd() * .18))
      const r = 13 + Math.floor(rnd() * 7)
      const color = rnd() < .5 ? '#ff5382' : '#26beb3'
      rect(g,x-2,y,5,H-y,'#b55e8f')
      rect(g,x-1,y,3,H-y,'#fff2de')
      oval(x,y,r+2,r+2,'#c45384')
      oval(x,y,r+1,r+1,'#fff4e8')
      for (let i = 0; i < 520; i++) {
        const a = i / 44, d = i * (r - 2) / 520
        rect(g,x+d*Math.cos(a)-1,y+d*Math.sin(a)-1,3,3,color)
      }
      sparkle(g,x-r+3,y-6,4,'#fff')
    }
  } else if (level === 4) {
    for (let x = 0; x < W; x += 14) {
      const y = Math.floor(H * (.43 + rnd() * .28))
      const c = ['#35469a','#25b2ae','#fa7896','#feac82'][Math.floor(rnd()*4)]
      const trunk = (dx: number, top: number, bottom: number, radius: number) => {
        rect(g,dx-radius,top,radius*2+1,bottom-top,c)
        oval(dx,top,radius,radius,c)
        rect(g,dx-radius,top,1,bottom-top,'#ffffff4d')
        rect(g,dx+radius,top,1,bottom-top,'#42236a3d')
        rect(g,dx-1,top-radius,2,1,'#fffada99')
      }
      trunk(x,y,H,3)
      for (const side of [-1,1]) {
        const branch = y + (side === 1 ? 18 : 30) + Math.floor(rnd()*10)
        rect(g,x+Math.min(side*9,0),branch,10,5,c)
        trunk(x+side*9,branch-12,branch+4,2)
        rect(g,x+side*9-1,branch-6,7,3,c)
        trunk(x+side*9+5,branch-9,branch-3,1)
      }
    }
  }
  const lawn = Math.round(H * .812)
  function flower(x: number, y: number, big: boolean) {
    const c = ['#fffef1','#ff8da9','#ffe06b','#ffb7cd'][Math.floor(rnd() * 4)]
    const d = big ? 2 : 1
    rect(g, x, y, d, 5 * d, '#40a574')
    rect(g, x - d * 2, y + d * 2, d * 2, d, '#53b858')
    rect(g, x + d, y + d * 3, d * 2, d, '#53b858')
    rect(g, x - d * 2, y, 5 * d, 2 * d, '#e26786')
    rect(g, x - d, y - d * 2, 3 * d, 5 * d, c)
    rect(g, x - d * 2, y - d, 5 * d, 2 * d, c)
    rect(g, x, y, d, d, '#ff9e33')
  }
  if (level < 4) {
    for (let x = 0; x < W + 20; x += 13) {
      const y = lawn - Math.round(10 + rnd() * 21)
      const r = Math.floor(12 + rnd() * 12)
      oval(x, y + 20, r + 1, 30, '#379696')
      oval(x, y + 16, r, 25, '#63c88e')
      oval(x, y + 2, r - 3, 10, '#90de88')
      oval(x - 3, y - 4, 3, 2, '#c2f389')
      oval(x + 5, y, 2, 1, '#c2f389')
    }
    // Fence
    rect(g, 0, lawn - 10, W, 7, '#aa6480')
    rect(g, 0, lawn - 9, W, 4, '#ffcd99')
    rect(g, 0, lawn - 9, W, 1, '#fff4ca')
    for (let x = 6; x < W; x += 24) {
      rect(g, x - 1, lawn - 15, 9, 17, '#ae6985')
      rect(g, x + 1, lawn - 17, 5, 2, '#ae6985')
      rect(g, x, lawn - 14, 7, 16, '#efa484')
      rect(g, x, lawn - 14, 5, 14, '#ffe4ae')
      rect(g, x + 1, lawn - 16, 5, 2, '#fffbd2')
      rect(g, x + 2, lawn - 10, 2, 2, '#b07782')
    }
    rect(g, 0, lawn, W, H - lawn, '#9ce475')
    rect(g, 0, lawn, W, 3, '#dcf58b')
    for (let i = 0; i < W * .95; i++) {
      const x = rnd() * W, y = lawn + rnd() * (H - lawn)
      const c = rnd() > .4 ? '#78d16d' : '#d6f58b'
      rect(g, x, y, Math.floor(rnd() * 6) + 1, 1, c)
      if (i % 2) rect(g, x + 2, y - 1, 1, 2, c)
    }
    for (let i = 0; i < W / 18; i++) flower(rnd() * W, lawn + rnd() * (H - lawn), false)
  } else if (level<7) {
    const [shade, base, light] = level === 4 ? ['#e98788','#ffbe92','#ffebaa'] :
      level === 5 ? ['#8ea0ef','#c3e5ff','#f8ffff'] : ['#c794ec','#ffe0f3','#fffaff']
    rect(g,0,lawn,W,H-lawn,base)
    for (let x = 0; x <= W + 15; x += 18) {
      const y = lawn - Math.round(rnd() * 14)
      oval(x,y,22,17,shade)
      oval(x,y+4,21,18,light)
      oval(x,y+12,22,16,base)
    }
    for (let i = 0; i < W / 4; i++) {
      const x = Math.floor(rnd() * W), y = lawn + Math.floor(rnd() * (H-lawn))
      if (i % 5) rect(g,x,y,4,1,i % 2 ? shade : light)
      else sparkle(g,x,y,2,light)
    }
  }
  const board = document.querySelector('.cabinet')!.getBoundingClientRect()
  const footer = [...document.querySelectorAll<HTMLElement>('footer > div')].find(el => el.offsetWidth)!.getBoundingClientRect()
  const gap = board.left / scale
  if (level===5 && gap>36) for (const x of [gap*.5,W-gap*.5]) {
    const y=H*.54
    oval(x,y+16,37,45,'#b6caff')
    oval(x,y+18,35,44,'#5362ad')
    oval(x,y+20,30,42,'#232757')
    for (let j=-2;j<=2;j++) {
      const u=x+j*10,v=y-20+Math.abs(j)*10
      for (let k=0;k<50-Math.abs(j)*10;k++) {
        const r=Math.min(6,Math.floor(k/2))
        rect(g,u-r,v+k,2*r+1,1,j%2?'#7c83f9':'#42c2f6')
        rect(g,u-r,v+k,r+1,1,j%2?'#c9b6ff':'#9cfcff')
        if (k<14) rect(g,u-r,v+k,2,1,'#fffbff')
        if (k>10 && k<22) rect(g,u+5-(k-11),v+k,2,1,'#e4fffa')
      }
    }
    oval(x,y+31,28,6,'#95dcff')
    oval(x,y+34,32,6,'#e3ffff')
  }
  if (level>=7) skyline(g,level,gap,rnd)
  const small = w / h <= 1.1
  const foot = small ? H - 10 : H * .895
  const space = foot - footer.bottom / scale
  const underKeys = space > W * .12
  const below = underKeys ? Math.min(W * .345, space * .84) : Math.min(footer.left / scale * .94, (foot - board.bottom / scale) * .92)
  const pw = small ? below : Math.min(gap * .915, H * .32)
  const mid = Math.round(small ? underKeys ? W * .225 : footer.left / scale * .5 : gap * .51)
  const buttons = document.querySelectorAll<HTMLElement>('.pick')
  buttons.forEach((button, i) => {
    button.style.width = `${100 * pw / W}%`
    button.style.height = `${100 * pw / H}%`
    button.style.top = `${100 * (foot - pw) / H}%`
    button.style.left = `${100 * ((i ? W - mid : mid) - pw / 2) / W}%`
  })
  for (const x of [mid, W - mid]) {
    oval(x, foot - pw * .025, Math.floor(pw * .4), Math.max(2, Math.floor(pw * .05)), level < 4 ? '#61c475' : '#68419544')
    sparkle(g, Math.round(x - pw * .36), Math.round(foot - pw * .73), 3, '#fffde3')
    sparkle(g, Math.round(x + pw * .37), Math.round(foot - pw * .88), 4, '#fff5a5')
  }
  if (level < 4) for (let x = 0; x < W + 9; x += 9) {
    const y = H - Math.floor(rnd() * 8)
    oval(x, y + 4, 10, 9, '#62c46d')
    oval(x, y, 7, 4, '#83d95f')
    if (rnd() > .25) flower(x, y - 5, true)
  }
  let lastFrame=-1, lastHover=-1
  const draw = (time: number, celebrate = false) => {
    if (reduced.matches) time=800
    const frame=Math.floor(time/40)
    const hover=buttons[0].matches(':hover, :focus-visible')?0:buttons[1].matches(':hover, :focus-visible')?1:-1
    if (frame===lastFrame && lastHover===hover) return
    lastFrame=frame
    lastHover=hover
    screen.drawImage(g.canvas, 0, 0)
    weather(screen,level,time,gap)
    if (pw < 30) return
    for (const side of [0, 1]) {
      screen.save()
      if (side) { screen.translate(W, 0); screen.scale(-1, 1) }
      const frame = time + side * 2340
      const active = hover===side
      if (!reduced.matches && (celebrate || active)) screen.translate(0, -Math.round(Math.abs(Math.sin(frame / 160)) * 6))
      const rise = Math.round(Math.sin(frame / 470) * 2)
      const hx = Math.round(mid - pw * .19), hy = Math.round(foot - pw * .96) + rise
      screen.drawImage(heart, hx - 7, hy, 14, 12)
      screen.drawImage(heart, hx - 17, hy - 7, 9, 8)
      const size = Math.round(pw * .92) + Math.round(Math.sin(frame / 390))
      const blink = active || frame % 4600 < 160
      const twitch = frame % 3400 < 400 && frame % 200 < 110
      screen.drawImage(ponies[side][blink ? 1 : twitch ? 2 : 0],
        Math.round(mid - pw / 2), Math.round(foot - size), Math.round(pw), size)
      screen.restore()
    }
  }
  draw(600)
  return draw
}
