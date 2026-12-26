export const cols = 45, rows = 33
export const xOf = (id: number) => id % cols
export const yOf = (id: number) => Math.floor(id / cols)
export const steps = [-1, 1, -cols, cols]
export const distance = (a: number, b: number) => Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b))
export const near = (a: number, b: number) => Math.max(Math.abs(xOf(a) - xOf(b)), Math.abs(yOf(a) - yOf(b))) <= 1
export const within = (a: number, b: number, radius: number) =>
  (xOf(a)-xOf(b))**2 + (yOf(a)-yOf(b))**2 <= radius**2

// Trace between tile centers. The same ray is used for sight, targeting and arrows.
export function ray(from: number, to: number, open: (id: number) => boolean) {
  const dx = xOf(to)-xOf(from), dy = yOf(to)-yOf(from)
  const n = Math.max(Math.abs(dx),Math.abs(dy))
  const path: number[] = []
  let prev = from
  for (let i=1;i<=n;i++) {
    const x = Math.round(xOf(from)+dx*i/n), y = Math.round(yOf(from)+dy*i/n)
    const at = x+y*cols
    if (x!==xOf(prev) && y!==yOf(prev) && !open(x+yOf(prev)*cols) && !open(xOf(prev)+y*cols)) break
    path.push(at)
    if (!open(at)) break
    prev = at
  }
  return path
}
export function sight(at: number, open: (id: number) => boolean) {
  const visible = new Set([at])
  for (let y=Math.max(0,yOf(at)-7);y<=Math.min(rows-1,yOf(at)+7);y++) {
    for (let x=Math.max(0,xOf(at)-7);x<=Math.min(cols-1,xOf(at)+7);x++) {
      const id = x+y*cols
      if (within(at,id,7) && ray(at,id,open).at(-1)===id) visible.add(id)
    }
  }
  return visible
}

export type Terrain = 'water' | 'ice' | 'grass' | 'web' | 'trap' | 'barrel' | 'fence'
export type Field = 'fire' | 'poison' | 'smoke' | 'wall' | 'decoy' | 'bunny' | 'flower' | 'starfall'

// Rotate small battlefields inside the chamber. Keep a route around the outside
// so that even a class with no movement skills can bypass the hazards.
const courts = {
  grove:   ['gg..#','g...g','b...g','..#..','..ggg'],
  stream:  ['.~..g','~~.bg','...#.','.#.~~','...~.'],
  pillars: ['#...#','.b.g.','.....','.g.b.','#...#'],
  quarry:  ['..#..','b.#.b','.....','..#..','^.#.^'],
  lake:    ['.~~~.','~~~~~','.....','~~~~~','.~~~.'],
  glacier: ['~ii.#','~i..#','~i...','..i~~','b.i~~'],
  thicket: ['ggb.#','g.#..','g...g','..#.g','#.bgg'],
  snares:  ['w..w#','.g..w','b...g','..#..','^..w.'],
  ruins:   ['#...^','#.b..','....#','.^..#','..b..'],
  rift:    ['..#.~','^.#.~','.....','~.#.^','~.#..'],
}
const regions: (keyof typeof courts)[][] = [
  ['grove','stream','snares'], ['pillars','quarry','ruins'], ['lake','glacier','stream'],
  ['thicket','grove','snares'], ['rift','ruins','pillars'],
]
const symbols: Record<string,Terrain> = {g:'grass','~':'water',i:'ice',b:'barrel','^':'trap',w:'web'}

export function layout(random: (n: number) => number, floor: number) {
  const tiles = new Set<number>(), terrain = new Map<number,Terrain>()
  const region = Math.floor((floor-1)/3)
  // Each band has its own spacing. Leave two rows between bands for bent
  // passages and hidden vaults. Compact floors have larger chambers.
  const rooms: {center:number; cells:number[]; w:number; h:number}[]=[]
  const bands=Array.from({length:3},(_,row)=>{
    const count=3+random(2)
    return Array.from({length:count},(_,col)=>{
      const w=3+random(count===3 ? 3 : 2), h=3+random(2)
      const jitter=(n:number)=>random(2*n+1)-n
      const x=count===3 ? 7+15*col+jitter(6-w) : 5+11*col+jitter(4-w)
      const y=5+11*row+jitter(4-h)
      const center=x+y*cols, cells:number[]=[]
      for (let v=-h;v<=h;v++) for (let u=-w;u<=w;u++) {
        const id=center+v*cols+u
        tiles.add(id)
        cells.push(id)
      }
      return rooms.push({center,cells,w,h})-1
    })
  })
  const start=[bands[0][0],bands[0].at(-1)!,bands[2][0],bands[2].at(-1)!][random(4)]
  const distances=rooms.map(r=>distance(rooms[start].center,r.center))
  const longest=Math.max(...distances)
  const distant=rooms.map((_,i)=>i).filter(i=>distances[i]>=longest*.78)
  const far=distant[random(distant.length)]
  const order = rooms.map((_,i)=>i).filter(i=>i!==start && i!==far)
  const edges: [number,number,number][] = []
  const doors: {at:number; destination:number; direction:number; path:number[]}[]=[]
  for (const [row,band] of bands.entries()) {
    for (let i=1;i<band.length;i++) edges.push([band[i-1],band[i],0])
    if (!row) continue
    const above=[...bands[row-1]], below=[...band]
    if (above.length!==below.length) (above.length>below.length ? above : below).splice(1+random(2),1)
    for (let i=0;i<above.length;i++) edges.push([above[i],below[i],row*11-1])
  }
  const labels = rooms.map((_,i)=>i)
  let loops = 1 + random(5)
  while (edges.length) {
    const [a,b,bend] = edges.splice(random(edges.length),1)[0]
    const left = labels[a], right = labels[b]
    if (left===right) {
      if (!loops) continue
      loops--
    }
    labels.forEach((v,i)=>{ if (v===right) labels[i]=left })
    const first=rooms[a], last=rooms[b], direction=bend ? cols : 1
    const path:number[]=[]
    if (bend) {
      const x=xOf(first.center)+random(5)-2, end=xOf(last.center)+random(5)-2
      for (let y=yOf(first.center)+first.h;y<bend;y++) path.push(x+y*cols)
      for (let v=x;v!==end;v+=Math.sign(end-x)) path.push(v+bend*cols)
      for (let y=bend;y<=yOf(last.center)-last.h;y++) path.push(end+y*cols)
    } else {
      const top=yOf(first.center), bottom=yOf(last.center)
      const y=Math.max(top,bottom)-2+random(5-Math.abs(top-bottom))
      for (let x=xOf(first.center)+first.w;x<=xOf(last.center)-last.w;x++) path.push(x+y*cols)
    }
    for (const id of path) tiles.add(id)
    doors.push({at:path[0],destination:last.center,direction,path:path.slice(1)},
      {at:path.at(-1)!,destination:first.center,direction:-direction,path:path.slice(0,-1).reverse()})
  }
  const entrances=new Set(doors.map(d=>d.at))
  for (const i of [...order,far,start]) {
    const room = rooms[i]
    const theme=regions[random(5) ? region : random(regions.length)]
    const court=courts[theme[random(theme.length)]]
    const along=steps[random(4)], across=Math.abs(along)===1 ? cols : 1
    const corners=random(16)
    room.cells=room.cells.filter(id=>{
      if (entrances.has(id)) return false
      const x=xOf(id)-xOf(room.center), y=yOf(id)-yOf(room.center)
      const corner=Number(x>0)+2*Number(y>0)
      if (Math.abs(x)>=3 && Math.abs(y)>=3 && (corners & (1<<corner))) {
        // Keep the inner corner of the path around the battlefield.
        if (Math.abs(x)+Math.abs(y)>6) { tiles.delete(id); return false }
      }
      if (i===start || Math.max(Math.abs(x),Math.abs(y))>2) return true
      const symbol=court[2+(across===1 ? x : y)][2+(along===1 || along===-1 ? x : y)*Math.sign(along)]
      if (symbol==='.') return true
      if (symbol==='#') tiles.delete(id)
      else terrain.set(id,symbols[symbol])
      return false
    })
  }
  // Find a 2×2 pocket along a passage. Its cracked wall must touch a
  // traversable tile, even if there are bends on both sides of the pocket.
  const pockets:number[]=[]
  for (const y of [10,21]) for (let x=1;x<cols-2;x++) {
    const id=x+y*cols
    if ([id,id+1,id+cols,id+cols+1].some(v=>tiles.has(v))) continue
    if (tiles.has(id-1) || tiles.has(id-cols) || tiles.has(id+cols-1)) pockets.push(id)
  }
  const corner=pockets[random(pockets.length)]
  const crack=tiles.has(corner-1) || tiles.has(corner-cols) ? corner : corner+cols
  const secret=[corner+1,corner+cols+1,crack===corner ? corner+cols : corner]
  return {tiles,terrain,rooms,start,far,order,secret,crack,doors}
}
