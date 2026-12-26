// Each row runs from the left edge through the centre tile.
// A '+' is a shortcut that opens only in two-player games.
const mazes = [
  {
    name: 'Strawberry Fields',
    rows: [
      '#############',
      '#.....+.....+',
      '#.#.#.#.###.#',
      '#.#.#.#.###.#',
      '#............',
      '###.#.+##.###',
      '###.#...#...#',
      '###.#+#.###.#',
      '....+........',
      '###.#.###.#+#',
      '###.#...#.#+#',
      '#.....#......',
      '#.###.#+#.###',
      '#.........#..',
      '#.#.###.###.#',
      '#...........+',
      '#############',
    ],
    fruit: [[5, 4], [9, 11], [3, 8], [7, 15]],
    solo: [[3, 4], [17, 4], [5, 11], [21, 11]],
    duo: [[3, 4], [21, 4]],
  },
  {
    name: 'Cloud Castle',
    rows: [
      '#############',
      '#...........+',
      '#.#+#.#####.#',
      '#.#..........',
      '#.#.###.#.###',
      '#.......+...#',
      '###.#+#.###.#',
      '###.#...###.#',
      '....+........',
      '###.###.#.#+#',
      '###.........#',
      '#...###.###.#',
      '#.#+#........',
      '#.....#.##+##',
      '#.###.#.##+##',
      '#............',
      '#############',
    ],
    fruit: [[5, 5], [7, 10], [3, 8], [7, 15]],
    solo: [[3, 5], [17, 3], [5, 12], [21, 10]],
    duo: [[3, 5], [21, 5]],
  },
  {
    name: 'Moonlit Woods',
    rows: [
      '#############',
      '#...+........',
      '#.#.#.###.###',
      '#.#.......+..',
      '#.###.#.##+.#',
      '#...#........',
      '###.#+#.###.#',
      '###...#.###.#',
      '....+........',
      '###.###.#.#+#',
      '#.......#...#',
      '#.###.###+#.#',
      '#.....+......',
      '#.###.#.+.#+#',
      '#.###...#...+',
      '#.....#####..',
      '#############',
    ],
    fruit: [[5, 5], [9, 12], [3, 8], [7, 14]],
    solo: [[3, 3], [17, 5], [5, 12], [21, 12]],
    duo: [[3, 5], [21, 5], [12, 12]],
  },
  {
    name: 'Candy Carnival',
    rows: [
      '#############',
      '#......##....',
      '#.#+##.##.##.',
      '#.#..........',
      '....##.##.##+',
      '#.+.##.##....',
      '#.........###',
      '#+#.##.##.###',
      '....++.......',
      '#+#.##.##.###',
      '#.........###',
      '#.#.##.##....',
      '....##.##.##.',
      '#.#.......##.',
      '#.#+##.##.##.',
      '#......##....',
      '#############',
    ],
    fruit: [[6, 3], [1, 12], [3, 8], [9, 13]],
    solo: [[3, 3], [15, 1], [6, 13], [21, 10]],
    duo: [[3, 3], [21, 3], [12, 15]],
  },
  {
    name: 'Coral Lagoon',
    rows: [
      '#############',
      '#.....##.....',
      '#.###.##.##.#',
      '#........+..#',
      '###.##.###.##',
      '#...##.....##',
      '#.#...##.#...',
      '#.#+#.##.###+',
      '....+.++.....',
      '#+#.#....##.#',
      '#.....##.#..#',
      '#.#+#.##.#.##',
      '#.....+....##',
      '#.#.###.##...',
      '#.#.....++.##',
      '#...######...',
      '#############',
    ],
    fruit: [[3, 5], [10, 3], [3, 8], [7, 14]],
    solo: [[5, 3], [16, 1], [3, 12], [17, 14]],
    duo: [[5, 3], [19, 3], [12, 15]],
  },
  {
    name: 'Crystal Peaks',
    rows: [
      '#############',
      '#............',
      '#.##.###.#+#.',
      '#....#...#+#.',
      '#.##.#.###...',
      '.....+.###.#+',
      '#.##.#.....#+',
      '#.##.#+##+.#+',
      '.....+.......',
      '#.##.#.#+#.##',
      '#.##...#+#.##',
      '#.####.#...##',
      '#......#.#...',
      '#.#.##.+.###.',
      '#.#.##.#.###.',
      '#............',
      '#############',
    ],
    fruit: [[4, 5], [8, 3], [3, 8], [6, 15]],
    solo: [[4, 1], [18, 3], [3, 12], [16, 15]],
    duo: [[4, 1], [20, 1], [12, 15]],
  },
  {
    name: 'Rainbow Palace',
    rows: [
      '#############',
      '#............',
      '#.#+##.#####.',
      '#.#..........',
      '#.+.###+#.###',
      '#.#.#........',
      '#.#.+.##.###.',
      '#.#.#.##.###.',
      '......++.....',
      '#.#.#.##.###.',
      '#.#.+.##.###.',
      '#.#.#........',
      '#.+.###+#.###',
      '#.#..........',
      '#.#+##.#####.',
      '#............',
      '#############',
    ],
    fruit: [[6, 1], [8, 5], [3, 8], [9, 13]],
    solo: [[3, 3], [15, 3], [5, 11], [18, 13]],
    duo: [[3, 3], [21, 3], [12, 15]],
  },
  {
    name: 'Dragon’s Forge',
    rows: [
      '#############',
      '#......#.....',
      '#.##.#.#.###.',
      '#....+.....#.',
      '#+#.##.###.#.',
      '....#....#...',
      '#.#.#.##.##.#',
      '#.#...##.##.#',
      '....++++.....',
      '#.#.####.##.#',
      '#.#....#....#',
      '#...##.##.#.#',
      '###.#.....#..',
      '#...#.##.##+.',
      '#.#.#.##.#...',
      '#.....++...##',
      '#############',
    ],
    fruit: [[4, 1], [10, 5], [3, 8], [8, 12]],
    solo: [[3, 3], [16, 5], [5, 12], [21, 13]],
    duo: [[3, 3], [21, 3], [12, 14]],
  },
  {
    name: 'Clockwork Kingdom',
    rows: [
      '#############',
      '#...###......',
      '#.#.....##.#.',
      '#.#.###....#.',
      '....#.#.##.#.',
      '#.#.###.#....',
      '#.#.....#.##+',
      '#.#.###.#.##+',
      '....+++......',
      '#.#+###.#.##+',
      '#.#.....#.##+',
      '#.#.###.#....',
      '....#.#.##.#.',
      '#.#.###....#.',
      '#.#.....##.#.',
      '#...###......',
      '#############',
    ],
    fruit: [[3, 2], [10, 3], [3, 8], [9, 15]],
    solo: [[3, 4], [15, 5], [7, 13], [21, 12]],
    duo: [[3, 4], [21, 4], [12, 15]],
  },
  {
    name: 'Starlight Summit',
    rows: [
      '#############',
      '#............',
      '#.###.###.##+',
      '#...#...#....',
      '###.###.#.##.',
      '......#...##.',
      '#.#.#.###.##.',
      '#.#.#.###.##.',
      '....+........',
      '#.###.###.##.',
      '#.###.###.##.',
      '#.....#...##.',
      '#+#.###.#.##.',
      '#...#...#....',
      '#.###.###.##+',
      '#............',
      '#############',
    ],
    fruit: [[5, 3], [9, 5], [3, 8], [7, 13]],
    solo: [[3, 5], [15, 3], [9, 11], [21, 13]],
    duo: [[3, 5], [21, 5], [12, 15]],
  },
]

export const courses = mazes.map(({ rows, ...details }) => {
  const full = rows.map(row => row + [...row].reverse().slice(1).join(''))
  return {
    ...details,
    classic: full.map(row => row.replaceAll('+', '#')),
    multiplayer: full.map(row => row.replaceAll('+', '.')),
  }
})
export const levels = courses.map(maze => maze.name)
export const routeTips = [
  'Grab a star to chase clouds. Escape through the side tunnels.',
  'Clouds teleport between blue rings. Watch for a flashing exit.',
  'Hide in leafy bushes to let clouds pass safely.',
  'Follow candy arrows for a speed boost.',
  'Ride the currents. Their direction changes every 6 seconds.',
  'Build speed on ice. Turn or reverse to slow down.',
  'Rainbow gates change in pairs. Watch the timer before crossing.',
  'Steam blocks shortcuts. Cross when the vents are dark.',
  'Gears switch between vertical and horizontal routes every 5s.',
  'Violet rings link top and bottom. Watch for rainbow gates.',
]

// Features use mirrored pairs of coordinates, including on the multiplayer layouts.
export type Feature = 'portal' | 'bush' | 'belt' | 'current' | 'ice' | 'gate' | 'vent' | 'gear' | 'warp'
export function features(index: number) {
  const tiles = new Map<number, Feature>()
  function pair(type: Feature, x: number, y: number) {
    tiles.set(y * 25 + x, type)
    tiles.set(y * 25 + 24 - x, type)
  }
  switch (index) {
    case 1:
      for (const y of [3, 13]) pair('portal', 3, y)
      for (const y of [1, 15]) pair('portal', 9, y)
      break
    case 2:
      for (const y of [1, 5, 12, 15]) pair('bush', y === 1 ? 8 : y === 15 ? 4 : 1, y)
      pair('bush',6,3)
      pair('bush',4,10)
      break
    case 3:
      for (const y of [1, 6, 10, 15]) for (let x = 2; x <= (y===6 || y===10 ? 8 : 5); x++) pair('belt', x, y)
      break
    case 4:
      for (let y = 10; y <= 14; y++) pair('current', 1, y)
      for (let y = 3; y <= 6; y++) pair('current', 3, y)
      for (let y = 6; y <= 11; y++) if (y!==8) pair('current', 8, y)
      break
    case 5:
      for (const y of [1, 15]) for (let x = 2; x <= 12; x++) pair('ice', x, y)
      for (let y = 3; y <= 13; y++) if (y !== 8 && y !== 5) pair('ice', 1, y)
      break
    case 6:
      for (const y of [4, 12]) pair('gate', 5, y)
      for (const y of [7, 9]) pair('gate', 4, y)
      break
    case 7:
      for (const [x,y] of [[4,5],[9,5],[7,10],[4,12]]) pair('vent',x,y)
      break
    case 8:
      for (const y of [4,12]) {
        pair('gear',4,y)
        pair('gear',6,y)
        pair('gear',5,y-1)
        pair('gear',5,y+1)
      }
      break
    case 9:
      for (const y of [3,13]) {
        pair('warp',4,y)
        pair('gate',8,y)
      }
      for (const y of [1,15]) for (let x=3;x<=9;x++) pair('belt',x,y)
      break
  }
  return tiles
}
const campaign = courses.map((_, i) => i)

export function lineup(rivals: boolean, random = Math.random, championship = false) {
  if (!rivals) return campaign
  const remaining = [...campaign]
  return Array.from({ length: championship ? campaign.length : 3 }, () =>
    remaining.splice(Math.floor(random() * remaining.length), 1)[0])
}
