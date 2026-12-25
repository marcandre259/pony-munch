type Target = 'enemy' | 'self' | 'tile' | 'empty' | 'ally'
function skill(family: string, name: string, cost: number, range: number, target: Target, info: string, quick = false) {
  return { family, name, cost, range, target, info, quick }
}
export const spells = {
  bolt: skill('Arcane','Bolt',2,5,'enemy','Deal 4 damage. Conducts through water.'),
  frost: skill('Arcane','Frost',4,4,'tile','Freeze a group for one round, deal 2 damage and freeze water.'),
  blink: skill('Trickster','Blink',2,4,'empty','Teleport onto a clear tile or loot.'),
  kick: skill('Guardian','Double Kick',2,1,'enemy','Strike twice for hoof damage and push the foe two tiles.'),
  charge: skill('Guardian','Charge',2,5,'enemy','Rush in a line, hit for 5 and push. Break barricades and cracked walls.'),
  taunt: skill('Guardian','Taunt',1,0,'self','Draw visible foes to you and block 2 damage per hit.',true),
  shield: skill('Guardian','Shield Wall',3,0,'self','All ponies block 5 damage per hit this round.'),
  counter: skill('Guardian','Counterattack',2,0,'self','Strike back for 5 damage when hit this round.',true),
  chain: skill('Arcane','Chain Lightning',3,5,'enemy','Deal 4 damage and jump to two more foes within 3 tiles.'),
  fireball: skill('Arcane','Fireball',3,5,'tile','Blast a 3×3 area for 4. Ignite grass, webs and barrels.'),
  wall: skill('Arcane','Ice Wall',2,5,'empty','Raise cover across three tiles for two rounds.'),
  meteor: skill('Arcane','Meteor',6,6,'tile','Deal 8 damage within two tiles. Ignite the impact area.'),
  manaShield: skill('Arcane','Mana Shield',1,0,'self','Spend 1 MP per 3 incoming damage to absorb hits this round.',true),
  bloom: skill('Nature','Healing Bloom',3,4,'ally','Restore 7 HP to a pony in sight.'),
  roots: skill('Nature','Entangling Roots',2,5,'tile','Pin nearby foes for two rounds. They can attack, but bunny bites deal +2 damage.'),
  poison: skill('Nature','Poison Cloud',3,5,'tile','Leave a damaging cloud for three rounds.'),
  bunny: skill('Nature','Summon Bunny',3,5,'empty','Scout through a bunny’s eyes. It bites nearby foes for three rounds.'),
  regrow: skill('Nature','Regrowth',3,4,'ally','Heal a pony by 2 each round for three rounds.',true),
  decoy: skill('Trickster','Decoy',2,5,'empty','A glittering double distracts enemies for up to two rounds.',true),
  stab: skill('Trickster','Backstab',2,1,'enemy','Deal 5 damage, or 9 from behind or in stealth, before sneak bonuses.'),
  smoke: skill('Trickster','Smoke Bomb',2,4,'tile','Block vision in a 3×3 area for two rounds.',true),
  swap: skill('Trickster','Shadow Swap',2,5,'enemy','Swap places with a foe and interrupt its attack.',true),
  stealth: skill('Trickster','Stealth',2,0,'self','Hide for 3 rounds. Ignore reactions. Your next strike or damaging skill is a sneak attack.',true),
  knives: skill('Trickster','Fan of Knives',3,4,'tile','Hit a 3×3 area for 4 physical damage.'),
  ambush: skill('Trickster','Ambush',3,5,'enemy','Leap behind a foe and strike for 6 damage. Needs open ground behind it.'),
  mirage: skill('Trickster','Mirror Dance',4,0,'self','Leave decoys all around you and hide for two rounds.'),
  snare: skill('Trickster','Tripwire',1,5,'empty','Place spikes. Foes take 5 damage. Ponies take 3.',true),
  cleave: skill('Guardian','Cleave',3,0,'self','Strike all adjacent foes for hoof damage + 3.'),
  rally: skill('Guardian','Rally',3,0,'self','Heal all standing ponies for 5 and clear webs around you.'),
  hammer: skill('Guardian','Sun Hammer',2,5,'enemy','Deal hoof damage + 1 at range. Interrupt an aimed attack.'),
  quake: skill('Guardian','Earthquake',5,0,'self','Hit within two tiles for hoof damage + 4 and stun for a round.'),
  fortify: skill('Guardian','Fortify',2,0,'self','Gain 3 guard this round and 2 courage.',true),
  prism: skill('Arcane','Prism',2,5,'enemy','Mark a foe for 4 extra damage on the next hit.',true),
  nova: skill('Arcane','Time Nova',4,0,'self','Freeze foes within two tiles and deal 3 damage.'),
  cometfall: skill('Arcane','Starfall',3,6,'tile','Mark a 3×3 area. After the next enemy turn it erupts for 8 damage.'),
  thornbolt: skill('Nature','Thorn Bolt',2,5,'enemy','Deal 4 damage, plus 5 to rooted foes.'),
  seedling: skill('Nature','Seedling',1,4,'empty','Grow a flower that heals nearby ponies for 2 each round.',true),
  briars: skill('Nature','Briar Burst',3,5,'tile','Deal 4 in a 3×3 area. Flowers there burst for another 4.'),
  swarm: skill('Nature','Warren',4,5,'empty','Call up to three scouting bunnies for three rounds.'),
  wild: skill('Nature','Wild Growth',2,0,'self','Extend your flowers and bunnies by 2 rounds and restore 3 HP.'),
}
export type Spell = keyof typeof spells
export const upgrades = {
  thrift: ['Efficiency','Costs 1 less MP (minimum 1).'],
  reach: ['Long reach','Add 2 tiles of range.'],
  swift: ['Quick cast','Uses a bonus action instead of a main action.'],
  free: ['Free cast','Costs no MP.'],
  inferno: ['Inferno','Expand the blast to a 5×5 square.'],
  scorch: ['Scorch','Leave burning ground for two rounds.'],
  twin: ['Twin Flame','Strike the center twice for 3 damage each.'],
}
export type Upgrade = keyof typeof upgrades
export type Lesson = { spell: Spell; upgrade?: Upgrade }
export function branches(s: Spell): Upgrade[] {
  if (s==='fireball') return ['inferno','scorch','twin']
  const spec = spells[s]
  const options: Upgrade[] = [spec.cost===1 ? 'free' : 'thrift']
  if (spec.range>1) options.push('reach')
  if (!spec.quick) options.push('swift')
  return options
}
