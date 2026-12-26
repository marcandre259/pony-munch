import { drawPony, surface } from './art'
import type { Role } from './classes'
import type { Hero } from './dungeon'

export type Outfit=Pick<Hero,'weapon'|'head'|'armor'|'charm'|'shoes'>

const cloth={
  Guardian: ['#ef4966','#ac2650','#ff9191'],
  Arcane: ['#7444cf','#412980','#bd94ff'],
  Nature: ['#28b583','#116867','#9bed87'],
  Trickster: ['#465499','#28295e','#8698ef'],
}

// Use the pony's 108 × 99 drawing grid, with room for the hat and tail.
// Render at double resolution for the class cards on high-DPI screens.
export function dressedPony(blue:boolean,role:Role,blink:boolean,step:number,scared:boolean,
  {armor,head,charm,shoes,weapon}:Outfit) {
  const arcane=role==='Arcane'
  const headroom=arcane ? 14 : 0
  const g=surface(240,220+2*headroom)
  g.scale(2,2)
  g.translate(7,11+headroom)
  g.lineJoin=g.lineCap='round'
  const ink='#422345', gold='#ffcc48', light='#fff4b4'
  const [main,dark,bright]=cloth[role]
  const gem=head==='helm'||head==='copper'?'#fa654c':'#7feeff'
  function shape(d:string,color:string,edge=ink,width=2) {
    const path=new Path2D(d)
    g.fillStyle=color
    g.fill(path)
    if (edge) {
      g.strokeStyle=edge
      g.lineWidth=width
      g.stroke(path)
    }
  }
  const fill=(d:string,color:string)=>shape(d,color,'')
  function dot(x:number,y:number,r:number,color:string) {
    g.beginPath()
    g.arc(x,y,r,0,Math.PI*2)
    g.fillStyle=color
    g.fill()
  }
  function star(x:number,y:number,r:number) {
    g.save()
    g.translate(x,y)
    g.scale(r/8,r/8)
    shape('M0 -8 L2.6 -3 8 -2 4 2 5 8 0 5 -5 8 -4 2 -8 -2 -2.6 -3Z',gold,'#582550',1.5)
    fill('M0 -7 L1 -1 6 -2 0 1 -4 6 -3 1 -6 -2 -2 -2Z',light)
    g.restore()
  }
  function jewel(x:number,y:number,r:number,color:string) {
    g.save()
    g.translate(x,y)
    g.scale(r/6,r/6)
    shape('M0 -7 L6 0 0 7 -6 0Z',gold,ink,1.5)
    fill('M0 -5 L4 0 0 5 -4 0Z',color)
    fill('M0 -5 L0 1 -4 0Z','#fff')
    g.restore()
  }
  function flower(x:number,y:number,r:number,color:string) {
    g.save()
    g.translate(x,y)
    g.scale(r/8,r/8)
    shape('M-3 -4 C-3 -10 4 -10 4 -4 C10 -5 10 2 5 3 C8 9 1 10 0 6 C-4 11 -9 6 -6 2 C-12 0 -8 -7 -3 -4Z',color,'#86395c',1.5)
    dot(0,0,3.5,'#ec793b')
    dot(0,-1,2.6,'#ffea75')
    g.restore()
  }
  function wizardHat() {
    // The rolled edge follows the forehead. The tip folds away from the horn.
    fill('M36 23 Q54 16 86 10 L95 17 Q78 11 46 26Z','#60216e55')
    shape('M27 17 C39 9 73 -2 96 5 Q101 6 104 3 C105 15 87 13 71 16 Q50 19 36 24 C30 26 25 23 27 17Z',dark)
    shape('M39 16 Q47 5 48 -9 Q38 -10 26 -2 C29 -14 41 -23 54 -22 C68 -21 72 -5 86 6 Q69 18 39 16Z',main)
    fill('M28 -5 Q39 -15 56 -12 Q49 -9 47 4 L41 12 Q47 2 48 -9 Q38 -10 28 -5Z',dark)
    fill('M33 -11 C42 -23 56 -24 64 -14 Q56 -19 48 -16 Q41 -16 33 -11Z M52 -8 Q55 -10 59 -10 Q54 -6 52 2 L48 4Z',bright)
    fill('M61 -18 Q70 -5 72 4 L84 6 Q69 -11 61 -18Z',dark)
    fill('M62 -13 Q63 -9 66 -9 Q63 -8 62 -4 Q61 -8 58 -9 Q61 -9 62 -13Z',light)
    dot(55,-4,1.2,'#fff6fd')
    shape('M44 6 Q61 -3 79 -1 L86 7 Q65 7 39 16Z',gold,ink,1.6)
    fill('M45 7 Q56 1 75 0 Q54 4 44 10Z',light)
    shape('M26 16 Q31 18 44 12 C68 2 94 7 104 3 Q102 11 90 11 C66 12 52 16 35 22 Q26 24 26 16Z',main)
    fill('M28 18 Q32 20 44 13 Q65 5 92 6 C55 10 42 21 32 20Z',bright)
    // The near ear and the horn emerge through the brim, ahead of the band.
    shape('M44 22 Q37 17 38 4 Q48 4 55 16 Q52 21 44 22Z',blue?'#e3c4ff':'#fffaf1')
    fill('M44 19 Q41 15 41 9 Q47 10 51 17Z','#ff91ac')
    shape('M81 10 Q86 -3 93 -11 Q94 -2 91 9 Q87 12 81 10Z','#ffe977')
    fill('M83 8 L92 -8 87 8Z','#fffbe4')
    fill('M85 4 L92 1 91 4 84 6Z M88 -2 L92 -4 92 -2 87 0Z','#ea913b')
    star(66,5,10)
    if (head) jewel(66,5,4,gem)
  }
  function boot() {
    const trim=shoes==='moon'||shoes==='phantom'?'#e29bff':shoes==='spur'||shoes==='bronze'?'#ff9156':'#97f9ff'
    shape('M29 83 Q35 85 44 83 L43 89 Q47 90 45 94 Q37 97 28 94Z','#51467f')
    fill('M30 84 Q37 86 43 84 L42 87 Q36 89 30 87Z M36 91 Q43 88 44 93 L36 94Z',trim)
  }
  function carriedWeapon() {
    // Tuck the handle behind the mantle. Inventory icons stay in the HUD.
    if (weapon==='falcon' || weapon==='cometBow') {
      shape('M5 49 L31 23 Q32 50 5 49Z',gold)
      shape('M10 46 L28 28 Q26 45 10 46Z',dark,ink,1)
      shape('M7 27 L21 31 17 35 40 57 36 61 13 39 9 43Z','#91eafa')
      fill('M9 29 L18 32 14 34 11 39Z','#fff')
    } else if (weapon==='crusher' || weapon==='breaker' || weapon==='pick') {
      shape('M14 34 L18 30 43 56 39 60Z','#b76057')
      shape('M4 37 L23 18 32 27 13 46Z','#7789bb')
      fill('M6 37 L23 20 26 23 9 40Z','#d6f9ff')
      jewel(18,32,6,'#ee5c6d')
    } else if (weapon==='wand' || weapon==='thunder' || weapon==='starfire' || weapon==='bell') {
      shape('M13 32 L17 28 42 55 38 58Z','#45bfdf')
      fill('M17 32 L18 31 37 52Z','#fff')
      if (weapon==='bell') {
        shape('M7 36 Q10 32 10 27 A6 6 0 0 1 22 27 Q22 32 26 36Z',gold)
        dot(16,37,2,ink)
      } else star(12,29,10)
    } else {
      shape('M27 47 L31 43 43 55 39 59Z','#af6359')
      if (weapon==='fang' || weapon==='eclipse' || weapon==='sickle' || weapon==='dusk') {
        shape('M7 21 Q14 35 34 42 L28 50 Q7 40 7 21Z',weapon==='fang'?'#ff7893':'#bc9fff')
        fill('M10 30 Q17 40 30 44 L28 47 Q15 40 10 30Z','#fff')
      } else {
        shape('M7 20 L18 25 34 44 28 50 11 32Z',weapon==='ember'?'#ff736a':'#9aeaff')
        fill('M10 24 L31 46 28 48 12 31Z','#fff')
      }
      shape('M21 52 L35 38 39 42 25 56Z',gold)
      jewel(30,47,5,'#ff5184')
    }
  }
  function mantle() {
    if (weapon) {
      g.save()
      if (arcane) g.translate(-3,4)
      carriedWeapon()
      g.restore()
    }
    g.save()
    g.translate(56,55)
    g.rotate([0,.16,.1,.04,.12][step])
    g.translate(-56,-55)
    if (role==='Trickster') {
      shape('M55 51 C39 52 32 41 13 42 L21 49 10 53 Q26 52 43 63Z',dark)
      fill('M44 53 Q31 45 17 44 Q24 50 44 56Z',bright)
    }
    // Tailored hem, turned-up lining and a different clasp for each class.
    shape('M54 48 C42 57 31 50 19 70 Q36 79 51 76 L61 68 Q75 76 79 62 L73 54Z',dark)
    shape('M53 48 Q33 50 21 68 Q43 78 58 65 Q76 73 79 60Z',main)
    fill('M24 67 Q35 55 48 53 L30 68Z M36 69 L50 55 42 69Z',bright)
    fill('M23 67 Q39 73 54 65 Q44 74 23 69Z',role==='Trickster'?'#85ecfc':gold)
    g.restore()
    if (armor) {
      shape('M28 60 Q40 54 50 57 L58 68 45 78 29 73Z','#6573ab')
      shape('M28 58 Q40 51 51 54 L53 62 Q39 59 28 66Z','#b6e5ff')
      fill('M30 59 Q41 53 50 55 L48 57 Q39 56 30 62Z','#fff')
      fill('M31 69 L46 73 50 71 46 76 31 72Z',gold)
    }
    if (role==='Guardian') {
      shape('M40 56 Q47 57 51 53 Q55 57 62 56 Q63 69 51 75 Q39 70 40 56Z',gold)
      shape('M44 59 Q48 59 51 57 Q55 59 58 59 Q58 67 51 71 Q44 67 44 59Z','#3e88e8','#914443',1.3)
      fill('M45 60 L51 58 51 69 Q45 66 45 60Z','#a2f5ff')
    } else if (role==='Arcane') star(50,63,10)
    else if (role==='Nature') {
      shape('M45 61 Q34 53 32 66 Q41 68 45 61Z',bright,ink,1.5)
      flower(50,62,9,'#fff4dd')
    } else {
      shape('M45 53 Q59 59 79 56 L78 65 Q67 72 49 66 L41 61Z',main)
      fill('M45 57 Q62 64 75 60 Q64 67 46 61Z',bright)
      jewel(49,61,8,'#22dbe0')
    }
    if (charm) {
      shape('M60 64 L70 69 79 64 Q72 78 60 64Z',gold,ink,1.4)
      jewel(70,73,5,charm==='gem'?'#36d8fc':'#f85498')
    }
  }
  drawPony(g,blue,step,blink,{horn:!arcane,mantle,boot:shoes && boot})
  if (role==='Guardian') {
    shape('M40 1 L51 5 57 -6 66 6 74 0 72 15 Q57 14 45 23Z',gold)
    fill('M43 4 L52 8 57 -4 58 9 65 9 72 4 70 11 Q57 10 45 18Z',light)
    fill('M45 19 Q60 10 72 12 L71 15 Q58 15 46 22Z','#ec842e')
    jewel(58,11,7,head?'#f2448c':'#29bcf0')
    for (const [x,y] of [[40,1],[57,-6],[74,0]]) {
      dot(x,y,2.7,ink)
      dot(x,y,1.7,light)
    }
  } else if (arcane) {
    wizardHat()
  } else if (role==='Nature') {
    shape('M34 35 Q35 24 43 24 Q39 13 51 16 Q59 7 67 10 Q70 4 78 4 Q76 13 69 16 Q51 20 34 35Z',dark,ink,1.7)
    fill('M36 32 L44 25 36 26Z M67 13 L76 6 69 8Z',bright)
    flower(65,12,6,'#fffbe2')
    flower(44,26,6,'#fffbe2')
    flower(53,17,9,'#ff94bc')
  } else {
    shape('M31 39 Q28 20 42 12 L40 -2 Q54 -2 62 10 Q47 12 31 39Z',dark)
    fill('M43 1 Q52 2 58 9 L45 13Z',bright)
    shape('M32 35 Q41 12 64 6 L71 10 Q51 14 40 35Z',main)
    fill('M36 30 Q48 10 65 9 Q50 13 36 30Z',bright)
    shape('M51 12 C39 14 42 30 54 27 Q58 26 59 22 Q47 24 51 12Z',gold,ink,1.6)
  }
  if (head && !arcane) jewel(38,33,5,gem)
  if (scared) {
    shape('M91 27 Q81 40 91 41 Q101 41 91 27Z','#8ef8ff')
    dot(89,36,1.5,'#fff')
  }
  return g.canvas
}
