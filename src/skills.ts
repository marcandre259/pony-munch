type Target = 'enemy' | 'self' | 'tile' | 'empty' | 'ally'
function skill<T extends string>(family: T, name: string, cost: number, range: number, target: Target, info: string) {
  return { family, name, cost, range, target, info }
}
export const spells = {
  bolt: skill('Arcane','Bolt',2,5,'enemy','Deal 4 damage. Conducts through water.'),
  frost: skill('Arcane','Frost',4,4,'tile','Freeze a group for one round, deal 2 damage and freeze water.'),
  blink: skill('Trickster','Blink',2,4,'empty','Teleport onto a clear tile or loot.'),
  kick: skill('Guardian','Double Kick',2,1,'enemy','Strike twice for hoof damage and push the foe two tiles.'),
  charge: skill('Guardian','Charge',2,5,'enemy','Rush in a line, hit for hoof damage + 2 and push. Break barricades and cracked walls.'),
  taunt: skill('Guardian','Taunt',1,0,'self','Draw visible foes to you and block 2 damage per hit.'),
  shield: skill('Guardian','Shield Wall',3,0,'self','All ponies block 5 damage per hit this round.'),
  counter: skill('Guardian','Counterattack',2,0,'self','Strike back for 5 damage when hit this round.'),
  chain: skill('Arcane','Chain Lightning',3,5,'enemy','Deal 4 damage and jump to two more foes within 3 tiles.'),
  fireball: skill('Arcane','Fireball',3,5,'tile','Blast a 3×3 area for 4. Ignite grass, webs and barrels.'),
  wall: skill('Arcane','Ice Wall',2,5,'empty','Raise cover across three tiles for two rounds.'),
  meteor: skill('Arcane','Meteor',6,6,'tile','Deal 8 damage within two tiles. Ignite the impact area.'),
  manaShield: skill('Arcane','Mana Shield',1,0,'self','Spend 1 MP per 3 incoming damage to absorb hits this round.'),
  bloom: skill('Nature','Healing Bloom',3,4,'ally','Restore 7 HP to a pony in sight.'),
  roots: skill('Nature','Entangling Roots',2,5,'tile','Pin nearby foes for two rounds. They can attack, but bunny bites deal +2 damage.'),
  poison: skill('Nature','Poison Cloud',3,5,'tile','Leave a damaging cloud for three rounds.'),
  bunny: skill('Nature','Summon Bunny',3,5,'empty','Scout and bite for three rounds. Prefers pinned foes, then low HP.'),
  regrow: skill('Nature','Regrowth',3,4,'ally','Heal a pony by 2 each round for three rounds.'),
  decoy: skill('Trickster','Decoy',2,5,'empty','A glittering double distracts enemies for up to two rounds.'),
  stab: skill('Trickster','Backstab',2,1,'enemy','Deal 5 damage, or 9 from behind or in stealth, before sneak bonuses.'),
  smoke: skill('Trickster','Smoke Bomb',2,4,'tile','Block vision in a 3×3 area for two rounds.'),
  swap: skill('Trickster','Shadow Swap',2,5,'enemy','Swap places with a foe and interrupt its attack.'),
  stealth: skill('Trickster','Stealth',2,0,'self','Hide for 3 rounds. Ignore reactions. Your next strike or damaging skill is a sneak attack.'),
  knives: skill('Trickster','Fan of Knives',3,4,'tile','Hit a 3×3 area for 4 physical damage.'),
  ambush: skill('Trickster','Ambush',3,5,'enemy','Leap behind a foe and strike for 6 damage. Needs open ground behind it.'),
  mirage: skill('Trickster','Mirror Dance',4,0,'self','Leave decoys all around you and hide for two rounds.'),
  snare: skill('Trickster','Tripwire',1,5,'empty','Place spikes. Foes take 5 damage. Ponies take 3.'),
  cleave: skill('Guardian','Cleave',3,0,'self','Strike all adjacent foes for hoof damage + 3.'),
  rally: skill('Guardian','Rally',3,0,'self','Heal all standing ponies for 5 and clear webs around you.'),
  hammer: skill('Guardian','Sun Hammer',2,5,'enemy','Deal hoof damage + 1 at range. Interrupt an aimed attack.'),
  quake: skill('Guardian','Earthquake',5,0,'self','Hit within two tiles for hoof damage + 4 and stun for a round.'),
  fortify: skill('Guardian','Fortify',2,0,'self','Gain 3 guard this round and 2 courage.'),
  prism: skill('Arcane','Prism',2,5,'enemy','Mark a foe for 4 extra damage on the next hit.'),
  nova: skill('Arcane','Time Nova',4,0,'self','Freeze foes within two tiles and deal 3 damage.'),
  cometfall: skill('Arcane','Starfall',3,6,'tile','Mark a 3×3 area. After the next enemy turn it erupts for 8 damage.'),
  thornbolt: skill('Nature','Thorn Bolt',2,5,'enemy','Deal 4 damage, plus 5 to rooted foes.'),
  seedling: skill('Nature','Seedling',1,4,'empty','Grow a flower that heals nearby ponies for 2 each round.'),
  briars: skill('Nature','Briar Burst',3,5,'tile','Deal 4 in a 3×3 area. Flowers there burst for another 4.'),
  swarm: skill('Nature','Warren',4,5,'empty','Call up to three scouting bunnies for three rounds.'),
  wild: skill('Nature','Wild Growth',2,0,'self','Extend your flowers and bunnies by 2 rounds and restore 3 HP.'),
  sunLance: skill('Guardian','Sun Lance',3,5,'enemy','Deal hoof damage + 2. Both ponies block 2 per hit this round.'),
  roar: skill('Guardian','War Roar',3,0,'self','Hit all foes within two tiles for hoof damage + 2. Push them back.'),
  thunderhead: skill('Arcane','Thunderhead',4,6,'tile','Deal 5 storm damage in a 3×3 area. Mark the center foe for +4 on the next hit.'),
  timeLock: skill('Arcane','Time Lock',3,5,'enemy','Deal 4 ice damage and freeze the target. Clear incoming arrows and ready your Dodge.'),
  vineCage: skill('Nature','Vine Cage',3,5,'tile','Pin a 3×3 area for two rounds. Hit the center foe for 5, plus your pinned bonus.'),
  hunt: skill('Nature','Wild Hunt',2,5,'enemy','Deal 4 damage, plus 2 per bunny you have, up to +6. Mark the prey.'),
  duskDart: skill('Trickster','Dusk Dart',3,5,'enemy','Deal 6 damage, plus 5 against foes at half HP or less. Hide on a kill.'),
  feint: skill('Trickster','Phantom Step',3,4,'empty','Blink away, leaving a decoy. Hit foes around your landing for 6.'),
}
export type Spell = keyof typeof spells
export const upgrades = {
  thrift: ['Efficiency','Costs 1 less MP (minimum 1).'],
  reach: ['Long reach','Add 2 tiles of range.'],
  ward: ['Ward','Block 2 damage per hit on the casting turn.'],
  free: ['Free cast','Costs no MP.'],
  inferno: ['Inferno','Expand the blast to a 5×5 square.'],
  scorch: ['Scorch','Leave burning ground for two rounds.'],
  twin: ['Twin Flame','Strike the center twice for 3 damage each.'],
  shockwave: ['Shockwave','The kicked foe deals 3 damage to nearby enemies on landing.'],
  challenge: ['Challenge','Mark the closest visible foe for 4 extra damage on the next hit.'],
  repulse: ['Repulse','Push the target back one tile and interrupt its attack.'],
  hail: ['Hailstorm','Deal 4 extra damage to enemies aiming an attack.'],
  bloomshot: ['Wild Seeds','Plant a healing flower on a kill.'],
  bramble: ['Briar Den','Pin foes beside the summoned bunny for 2 rounds.'],
  ruse: ['Body Double','Leave a decoy where you vanish.'],
  caltrops: ['Caltrops','Leave spikes on the tile you blink from if clear.'],
  rebound: ['Rebound','Interrupt an aimed attack to recover the hammer’s MP cost.'],
  fault: ['Fault Line','Pin stunned foes through their next turn after the stun.'],
  circuit: ['Closed Circuit','Hit at least two foes and lightning returns to the first for 4 damage.'],
  spectrum: ['Spectrum','Also mark all foes beside the target.'],
  thorns: ['Barbed Roots','Deal 2 damage to each foe you pin.'],
  flourish: ['Flourish','Each of your flowers hits nearby foes for 4 damage.'],
  bullseye: ['Bullseye','Mark the center foe after the hit. The next hit deals +4.'],
  diversion: ['Diversion','Leave a decoy at your starting tile when you leap.'],
  beacon: ['Beacon','Mark the target for 4 more damage on the next hit.'],
  refugeLight: ['Shelter','Block 4 instead of 2. Clear fire and poison under the party.'],
  fervor: ['Fervor','Gain 2 courage per foe hit for your next strike.'],
  redMist: ['Red Mist','Deal 6 more damage while at half HP or less.'],
  downpour: ['Downpour','Thunderhead covers a 5×5 area.'],
  thunderclap: ['Thunderclap','Switch elements to interrupt aimed attacks in the storm.'],
  hourFrost: ['Cold Front','Also freeze and chill foes next to the target.'],
  rewind: ['Rewind','Restore 4 MP if the target was aiming.'],
  wildRose: ['Wild Rose','Plant a healing flower under you if the ground is clear.'],
  thornRing: ['Thorn Ring','Deal 5 damage to the other foes caught in the vines.'],
  trail: ['Scent Trail','Pin the prey for two rounds to boost bunny bites.'],
  rallyPack: ['Second Wind','Extend all your bunnies by two rounds.'],
  silencer: ['Silence','Interrupt the target’s aimed attack.'],
  fan: ['Splinter','Splash 6 damage onto foes around the target.'],
  veilStep: ['Fade','Hide until your next attack or the end of the next round.'],
  trapdoor: ['Trapdoor','Burst your starting decoy immediately, then leave a fresh one.'],
}
export type Upgrade = keyof typeof upgrades
export type Lesson = { spell: Spell; upgrade?: Upgrade }
export const refinements = {
  sunLance:['beacon','refugeLight'], roar:['fervor','redMist'],
  thunderhead:['downpour','thunderclap'], timeLock:['hourFrost','rewind'],
  vineCage:['wildRose','thornRing'], hunt:['trail','rallyPack'],
  duskDart:['silencer','fan'], feint:['veilStep','trapdoor'],
} as const satisfies Partial<Record<Spell,readonly [Upgrade,Upgrade]>>
export type PathSkill = keyof typeof refinements
export function isPathSkill(s:Spell):s is PathSkill { return Object.hasOwn(refinements,s) }
const signature: Partial<Record<Spell,Upgrade>>={
  kick:'shockwave',taunt:'challenge',bolt:'repulse',frost:'hail',
  thornbolt:'bloomshot',bunny:'bramble',stealth:'ruse',blink:'caltrops',
  hammer:'rebound',quake:'fault',chain:'circuit',prism:'spectrum',
  roots:'thorns',wild:'flourish',knives:'bullseye',ambush:'diversion',
}
export function branches(s: Spell): Upgrade[] {
  if (isPathSkill(s)) return [...refinements[s]]
  if (s==='fireball') return ['inferno','scorch','twin']
  const spec = spells[s]
  const options: Upgrade[] = [spec.cost===1 ? 'free' : 'thrift']
  if (spec.range>1) options.push('reach')
  if (!['taunt','shield'].includes(s)) options.push('ward')
  const special=signature[s]
  if (special) options.push(special)
  return options
}
