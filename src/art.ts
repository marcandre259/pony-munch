export type Pen = CanvasRenderingContext2D
export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const g = canvas.getContext('2d')!
  g.imageSmoothingEnabled = false
  return g
}
export function rect(g: Pen, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color
  g.fillRect(Math.round(x), Math.round(y), w, h)
}
export function pixels(rows: string[], palette: Record<string, string>) {
  const g = surface(Math.max(...rows.map(r => r.length)), rows.length)
  rows.forEach((line, y) => [...line].forEach((p, x) => {
    if (palette[p]) rect(g, x, y, 1, 1, palette[p])
  }))
  return g.canvas
}
export const ink = '#38204f'
export const peel = pixels([
  '......xx......',
  '......xbx.....',
  '......xyx.....',
  '.....xwyx.....',
  '....xwwyyx....',
  '...xwyyoyyx...',
  '.xxwyoyooyyxx.',
  'xwyyoxwyxoyyyx',
  'xoooxxyyoxooox',
  '.xxx.xyox.xxx.',
  '.....xox......',
  '......x.......',
], {x: ink, w: '#fffdd2', y: '#ffe136', o: '#ff9c31', b: '#bc6c37'})
const colors = {
  x: ink, w: '#fffcf5', p: '#ff699e', r: '#f53868', s: '#c52c62',
  h: '#ffb7ba', y: '#ffe652', o: '#ffa433', b: '#db632f', c: '#fffaaa',
  g: '#8ee847', f: '#32b45b', t: '#8b4c48', a: '#a275ef', l: '#ead9ff',
}
export const heart = pixels([
  '..xxxx..xxxx..',
  '.xppppxxppppx.',
  'xphhhpppppprrx',
  'xphwwpppppprrx',
  'xpwwppppppprrx',
  'xppppppppprrsx',
  '.xppppppprrsx.',
  '..xppppprrsx..',
  '...xppprrsx...',
  '....xprrsx....',
  '.....xrsx.....',
  '......xx......',
], colors)
export const star = pixels([
  '.......x.......',
  '......xcx......',
  '......xcyx.....',
  '.....xwcyx.....',
  '.xxxxwccyyxxxx.',
  'xwcccyyyyyyyyox',
  '.xcyyyyyyyyyox.',
  '..xcyyyyyyyox..',
  '...xyyyyyyox...',
  '...xyyyyyyox...',
  '..xcyyoooyyox..',
  '..xcyox.xoyox..',
  '..xoox...xoox..',
  '..xxx.....xxx..',
], colors)
export const apple = pixels([
  '.......xx.xxx..',
  '.......xtxgggx.',
  '.......xtxgfx..',
  '...xxxxxtxxx...',
  '..xphhhrrpppx..',
  '.xphwwpppprrrx.',
  '.xphwppppprrrx.',
  '.xppppppprrrrx.',
  '.xpppprrrrrrsx.',
  '..xrrrrrrrrsx..',
  '..xrrrrrrrssx..',
  '...xrrsssssx...',
  '....xxx.xxx....',
], colors)
export const berry = pixels([
  '......xx.....',
  '...xx.xgx.xx.',
  '..xggxggxxgx.',
  '...xfggggfx..',
  '..xppgffgprx.',
  '.xphwpppprrrx',
  '.xpwppcprcrrx',
  '.xppcrrrrrrsx',
  '..xrrrcpcrsx.',
  '..xrcrrrrrsx.',
  '...xrrrcssx..',
  '....xrrssx...',
  '.....xxxx....',
], colors)
export const cup = pixels([
  '..xxxxxxxxxxx..',
  '..xwccyyyyyox..',
  'xxxwcyyyyyyoxxx',
  'xyxwcyyyyyyoxox',
  'xyxwcyyyyyyoxox',
  'xoxwcyyyyyyoxox',
  '.xoxcyyyyyoxox.',
  '..xxxyyyyooxx..',
  '.....xyyox.....',
  '......xyx......',
  '......xyx......',
  '....xxxyxxx....',
  '...xwcyyyyoox..',
  '...xxxxxxxxxx..',
], colors)
export const flag = pixels([
  '.xx.....xxxx..',
  'xylxxxxxppprx.',
  '.xxpppppppprx.',
  '.xwhhppprrrrx.',
  '.xwhhppprrrrx.',
  '.xwppprrrsssx.',
  '.xwrrrssxxxx..',
  '.xwxxxxxx.....',
  '.xwx..........',
  '.xwx..........',
  '.xwx..........',
  '.xwx..........',
  '.xxx..........',
], colors)
export function sparkle(g: Pen, x: number, y: number, size: number, color: string) {
  for (let i = -size; i <= size; i++) {
    const w = Math.floor(size * (1 - Math.abs(i) / size) ** 3)
    rect(g, x - w, y + i, 1 + 2 * w, 1, color)
  }
}

export function cloud(index: number, frightened: boolean) {
  const [light, base, shade] = frightened ? ['#fffaff', '#b9d4ff', '#8189ee'] : [
    ['#ffe4de','#ff7684','#db426b'], ['#f5d7ff','#c6a0ff','#9767e4'],
    ['#cafaff','#64dcf5','#5b98ed'], ['#fff7cd','#ffcf54','#f1855f'],
  ][index]
  const g = surface(23, 21)
  g.drawImage(pixels([
    '.........xxxxx.........',
    '.......xxwwwwlxx.......',
    '......xwwllllllbx......',
    '....xxwllbbbbbbbsxx....',
    '...xwwllbbbbbbbbbbbx...',
    '..xwlbbbbbbbbbbbbbbbx..',
    '..xlbbbbbbbbbbbbbbbsx..',
    '.xwlbbbbbbbbbbbbbbbsxx.',
    'xwlbbbbbbbbbbbbbbbbbbsx',
    'xlbbbbbbbbbbbbbbbbbbbsx',
    'xbbbbppbbbbbbbbbppbbbsx',
    'xbsbbbbbbbbbbbbbbbbbsbx',
    '.xbssbbbbbbbbbbbbbsssx.',
    '..xsssssbsssssbbssssx..',
    '...xxxxxsssssxxxxxxx...',
    '........xxxxx..........',
    '..........yo...........',
    '.........yyo...........',
    '.........yyyo..........',
    '..........yo...........',
    '.........o.............',
  ], { ...colors, l: light, b: base, s: shade, p: '#ff7499' }), 0, 0)
  for (const x of [7, 14]) {
    if (!frightened && index === 2) {
      rect(g,x-1,8,4,1,ink)
      rect(g,x,9,2,1,ink)
    } else if (!frightened && index === 3) {
      rect(g,x-1,7,4,3,ink)
      rect(g,x,6,2,5,ink)
      rect(g,x,7,1,1,'white')
    } else {
      rect(g,x,7,2,3,ink)
      if (!frightened) rect(g, x === 7 ? 6 : 15, 6, 2, 1, ink)
    }
  }
  rect(g,10,10,3,frightened || index===2 ? 2 : 1,ink)
  if (!frightened && index===0) for (const x of [9,13]) rect(g,x,11,1,1,ink)
  if (!frightened && index===1) rect(g,13,9,1,1,ink)
  if (!frightened && index===3) rect(g,10,11,3,1,'#f03768')
  return g.canvas
}

// Silhouette, shadows and highlights share a small pixel grid.
export function pony(blue = false, step = 0, blink = false, horn = false, twitch = false) {
  const g = surface(108, 99)
  const outline = '#452647'
  const coat = blue ? '#e3c4ff' : '#fffaf1'
  const shadow = blue ? '#b28ae7' : '#edc5de'
  const half = blue ? '#d4a9f4' : '#ffe3e3'
  const hair = blue ? '#61e3f3' : '#ff82b4'
  const shade = blue ? '#6095ee' : '#e54a91'
  const dark = blue ? '#6756bc' : '#ad397f'
  const shine = blue ? '#cbfff7' : '#ffd0d8'
  const stripe = blue ? '#8dfff0' : '#ffadbf'
  function path(d: string, color: string, line = outline, weight = 2) {
    const p = new Path2D(d)
    if (color) { g.fillStyle = color; g.fill(p) }
    if (line) { g.lineWidth = weight; g.strokeStyle = line; g.stroke(p) }
  }
  const fill = (d: string, color: string) => path(d, color, '')
  const line = (d: string, color = outline, width = 1.7) => path(d, '', color, width)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  // High curling tail
  path('M39 62 C28 38 10 45 9 59 Q8 66 4 67 Q9 69 13 66 Q11 81 3 78 C4 91 28 95 31 75 Q32 66 39 70Z', hair)
  fill('M36 64 Q23 48 19 70 Q15 84 5 80 C10 92 29 89 30 73Z', shade)
  fill('M11 85 Q23 87 25 74 Q27 70 32 66 Q27 82 22 85Z', dark)
  fill('M11 62 Q15 39 32 57 Q18 50 16 63Z', stripe)
  fill('M14 55 Q18 49 24 51 L19 54 L19 56 L16 56 L15 60 L12 60Z', shine)
  line('M13 66 Q16 57 22 57 M8 83 Q17 85 20 76', dark, 1.2)
  // Far legs
  const lift = step === 1 ? -4 : 0
  g.save()
  g.translate(0, lift)
  path('M44 72 L46 91 Q50 95 56 92 L58 73 M62 72 L66 92 Q72 95 78 91 L74 74', shadow)
  g.restore()
  path('M67 43 Q57 58 44 56 C30 53 25 63 30 76 L29 91 Q32 96 42 93 L46 81 Q51 83 56 81 L56 92 Q61 96 69 93 L72 82 Q82 77 79 60Z', coat)
  fill('M30 69 Q34 79 43 75 Q52 80 64 75 Q72 72 71 65 L78 67 Q79 77 70 81 L68 92 L64 92 L64 79 L57 81 L44 79 L40 92 L37 93 L39 78Z', half)
  fill('M45 79 Q53 81 58 78 L57 80 L45 81Z M68 81 Q77 75 75 68 L79 69 Q79 78 71 81 L68 92 L66 92Z', shadow)
  line('M56 81 L57 77 M44 78 L46 81 M30 76 L32 78', outline, 1.4)
  if (step === 2) {
    path('M63 76 Q64 69 78 73 L85 78 Q85 84 79 87 L69 82', coat)
    line('M79 74 L74 83', shadow, 2)
  }
  // Mane behind the neck
  path('M51 17 C29 18 26 39 29 48 Q30 55 24 57 Q29 61 34 58 C33 70 46 74 51 68 Q51 73 47 74 C63 77 70 59 62 37Z', hair)
  fill('M46 25 Q29 39 37 51 Q36 43 42 40 Q35 65 52 62 L59 50 L50 30Z', stripe)
  fill('M55 33 C43 49 45 68 36 61 Q41 72 51 66 L55 61 L54 70 Q61 66 63 59Z', shade)
  line('M34 58 Q36 54 34 48 M51 68 Q54 65 54 63', dark, 1.5)
  fill('M31 40 L33 31 L37 30 L34 38Z M36 40 L38 34 L40 34 L39 40Z', shine)
  // Ears and face
  path(twitch ? 'M73 23 Q80 11 95 14 Q94 23 87 29Z' : 'M73 23 Q79 7 91 9 Q94 21 87 29Z', coat)
  fill(twitch ? 'M82 20 L92 16 L87 23Z' : 'M82 19 L89 12 L87 23Z', '#ff98ad')
  path('M52 33 Q42 23 47 7 Q56 5 65 18 C84 13 95 25 94 44 Q105 45 102 55 Q100 66 83 66 C61 71 46 58 50 41Z', coat)
  fill('M52 39 Q52 65 91 63 Q65 72 52 54Z', half)
  fill('M52 47 Q54 61 75 66 Q52 63 51 48Z', shadow)
  fill('M52 26 Q49 20 50 12 Q59 15 59 24Z', '#ff91ac')
  line('M52 25 Q49 18 50 13 Q56 14 60 21', '#cb6194', 1.5)
  fill('M85 60 C81 54 86 46 94 45 Q104 46 101 55 Q100 63 90 63Z', blue ? '#ffcae1' : '#ffd6d1')
  line('M96 49 l1 1 M83 56 Q86 61 91 57', outline, 1.6)
  // Glossy eye with two catchlights
  if (blink) line('M65 46 Q72 39 80 46', outline, 3)
  else {
    path('M66 44 C64 31 79 30 80 42 C82 55 66 56 66 44Z', '#291d40', outline, 2.5)
    fill('M67 45 Q73 49 79 44 C78 53 67 54 67 45', blue ? '#7941bd' : '#2d9cca')
    fill('M70 49 L75 48 L77 49 L74 51 L71 51Z', blue ? '#e5a3ff' : '#7cf5ff')
    line('M69 37 Q64 37 63 33 M67 40 Q63 41 61 37', outline, 2.5)
    rect(g, 69, 36, 4, 5, '#fff')
    rect(g, 68, 37, 6, 3, '#fff')
    rect(g, 75, 43, 3, 3, '#fff')
  }
  fill('M58 52 Q58 47 66 50 Q71 55 62 55 Q58 55 58 52', '#ff94ad')
  rect(g, 60, 51, 3, 2, '#ffd6d9')
  if (horn) {
    path('M74 21 L81 1 L86 24Z', '#ffe977')
    line('M78 12 L82 10 M76 17 L84 14', '#ea913b')
  }
  // Swooping fringe
  path('M58 19 C64 8 86 9 93 21 Q96 26 101 23 C101 36 87 37 80 28 Q76 34 65 34 L69 29 Q65 30 61 30 C60 43 47 48 42 45 Q47 42 45 36 Q40 25 52 22', hair)
  fill('M48 41 Q57 39 59 26 Q70 28 74 22 Q77 28 71 32 Q81 28 79 23 Q89 36 98 29 Q95 36 80 27 Q74 33 67 33 L71 27 L60 29 Q59 43 45 45Z', shade)
  fill('M57 23 Q68 5 89 18 Q76 14 66 23Z M47 36 Q44 28 50 27Z', stripe)
  fill('M64 19 L65 16 L72 14 L70 18Z M73 17 L74 14 L78 14 L77 17Z M82 16 Q91 17 92 24Z', shine)
  // Clip and rump motif
  if (blue) g.drawImage(star, 43, 19, 15, 14)
  else {
    g.drawImage(pixels([
      '......xxx......',
      '.....xwwwx.....',
      '..xx.xwwwx.xx..',
      '.xwwxxwwwxxwwx.',
      'xwwwwwwwwwwwwwx',
      'xwwwwwyyywwwwwx',
      '.xhwwyyyyowwhx.',
      '..xhwycyyowhx..',
      '..xwwwyoowwwx..',
      '.xwwwwwwwwwwwx.',
      '.xwwwwwhwwwwwx.',
      '.xhwwhx.xhwwhx.',
      '..xhhx...xhhx..',
      '...xx.....xx...',
    ], { ...colors, x: '#a8346e' }), 44, 18)
  }
  g.drawImage(blue ? star : heart, 32, 64, 9, 8)
  return g.canvas
}
