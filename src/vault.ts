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

// Each chamber has a clear perimeter. Interior cover cannot block a doorway.
export function layout(random: (n: number) => number, floor: number) {
  const tiles = new Set<number>(), terrain = new Map<number,Terrain>()
  const rooms = Array.from({length:12},(_,i) => {
    const x = 5+11*(i%4), y = 5+11*Math.floor(i/4)
    const w = 3+random(2), h = 3+random(2)
    const center = x+y*cols, cells: number[] = []
    for (let v=-h;v<=h;v++) for (let u=-w;u<=w;u++) {
      const id = center+v*cols+u
      tiles.add(id)
      cells.push(id)
    }
    return { center, cells, w, h }
  })
  const start = [0,3,8,11][random(4)], far = 11-start
  const order = rooms.map((_,i)=>i).filter(i=>i!==start && i!==far)
  const edges: [number,number][] = []
  const doors: {at:number; destination:number}[]=[]
  for (let i=0;i<12;i++) {
    if (i%4!==3) edges.push([i,i+1])
    if (i<8) edges.push([i,i+4])
  }
  const labels = rooms.map((_,i)=>i)
  let loops = 2 + random(3)
  while (edges.length) {
    const [a,b] = edges.splice(random(edges.length),1)[0]
    const left = labels[a], right = labels[b]
    if (left===right) {
      if (!loops) continue
      loops--
    }
    labels.forEach((v,i)=>{ if (v===right) labels[i]=left })
    const step = b===a+1 ? 1 : cols, across = step===1 ? cols : 1
    const offset = random(4)-2, wide = random(3)===0
    // Place one sign at each end of a passage, just inside the room.
    for (const [i,j,dir] of [[a,b,1],[b,a,-1]]) {
      const room=rooms[i]
      const half=step===1 ? room.w : room.h
      doors.push({at:room.center+dir*step*half+offset*across,destination:rooms[j].center})
    }
    for (let j=0;j<=11;j++) {
      const at = rooms[a].center+j*step+offset*across
      tiles.add(at)
      if (wide) tiles.add(at+across)
    }
  }
  for (const i of [...order,far]) {
    const room = rooms[i]
    const place = (offset: number, kind?: Terrain) => {
      const id = room.center+offset
      if (kind) terrain.set(id,kind)
      else tiles.delete(id)
      room.cells.splice(room.cells.indexOf(id),1)
    }
    const side = random(2) ? 1 : -1
    place(side*2+cols)
    if (random(2)) place(-side*2-cols)
    const patch = (i+floor)%3===0 ? 'water' : 'grass'
    for (let j=-1;j<=1;j++) place(j+side*2*cols,patch)
    place(-side*2,random(3) ? 'barrel' : 'trap')
    if (random(2)) place(side*2-cols,'trap')
  }
  // A hidden alcove in the gap between four rooms, accessible via a cracked wall.
  const corner = (1+random(3))*11-1+(10+random(2)*11)*cols
  const secret = [corner,corner+1,corner+cols,corner+cols+1]
  secret.push(corner-cols,corner-2*cols)
  let crack = secret.at(-1)!
  while (!tiles.has(crack-1)) crack--
  if (crack===secret.at(-1)) secret.pop()
  return {tiles,terrain,rooms,start,far,order,secret,crack,doors}
}
