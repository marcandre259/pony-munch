import type { Spell } from './skills.ts'

export const paths = {
  Paladin: 'Guard heals the party for 2 in battle. Your guard blocks 2 more.',
  Berserker: 'Gain +2 hoof damage, or +5 at half health or less.',
  Elementalist: 'Double the damage bonus for changing elements. Lightning splashes to another foe.',
  Chronomancer: 'Every third main spell grants an immediate extra turn, once per round.',
  Druid: 'Flowers heal twice as much. Rooted enemies take +3 from your attacks.',
  Beastmaster: 'Each summon calls two extra bunnies. Bunnies that land a kill multiply.',
  Assassin: 'Sneak attacks deal 5 more damage. A sneak kill grants another turn, once per round.',
  Illusionist: 'Casting Blink leaves a decoy. Decoys explode for 6 when hit or expired.',
}
export type Path = keyof typeof paths

// Two starters, then pairs of related skills. A preceding node opens its children.
type Track = [Spell, Spell, Spell, Spell, Spell]
type Profile = {
  hp: number; mp: number; passive: string; paths: [Path, Path]; tree: [Track, Track]
  stats: [number, number, number, number]
}
export const classes = {
  Guardian: {
    hp: 24, mp: 6, stats: [2,0,0,2], paths: ['Paladin','Berserker'],
    passive: 'Courage · Each hit taken or blocked adds 1 damage to your next hoof attack (max 4).',
    tree: [['kick','cleave','hammer','quake','charge'],['taunt','fortify','counter','shield','rally']],
  },
  Arcane: {
    hp: 18, mp: 9, stats: [0,2,0,0], paths: ['Elementalist','Chronomancer'],
    passive: 'Resonance · Switch between ice, lightning and fire for +2 damage.',
    tree: [['bolt','chain','fireball','prism','meteor'],['frost','wall','manaShield','nova','cometfall']],
  },
  Nature: {
    hp: 20, mp: 8, stats: [0,1,0,1], paths: ['Druid','Beastmaster'],
    passive: 'Wildflower · Your first hit each battle plants a flower. Stay near it to recover HP and 1 MP per round.',
    tree: [['thornbolt','roots','briars','poison','seedling'],['bunny','bloom','swarm','regrow','wild']],
  },
  Trickster: {
    hp: 18, mp: 7, stats: [1,0,2,0], paths: ['Assassin','Illusionist'],
    passive: 'Sneak · +6 damage from stealth, +3 from behind. Move one extra tile.',
    tree: [['stealth','stab','knives','ambush','snare'],['blink','decoy','smoke','mirage','swap']],
  },
} satisfies Record<string, Profile>
export type Role = keyof typeof classes
export const roles = Object.keys(classes) as Role[]
export const attributes = ['Strength','Intelligence','Dexterity','Vitality'] as const
export const training = ['+1 hoof damage per 2 points','+1 magic per 3 points, +1 MP per 2',
  '+1 movement per 3 points, +3% critical chance per point','+3 maximum and current HP']
export function tree(role: Role) {
  return classes[role].tree.flatMap(track=>track.map((spell,i)=>({
    spell, level: [1,2,2,4,4][i], parent: track[[0,0,0,1,2][i]],
  })))
}
export const mutations = {
  glass: ['Glass Cannon','Deal 75% more direct damage. Lose 40% of maximum HP.'],
  echo: ['Echo Magic','Every third damaging spell hits twice.'],
  tiny: ['Tiny Pony','Move two extra tiles. Lose 1 hoof damage.'],
  blood: ['Mana Addiction','Pay 2 HP per missing MP. Never consumes your last HP.'],
  lucky: ['Lucky Horseshoe','15% chance for a free extra turn after a main attack. Once per round.'],
  unstable: ['Unstable Magic','Each damaging spell randomly freezes, ignites or deals +4 damage.'],
  friends: ['Friendship Power','+1 direct damage per standing partner and friendly bunny, up to +6.'],
  tempest: ['Stormheart','Critical hits arc to a nearby enemy for 5 damage and restore 1 MP.'],
  shellshock: ['Living Fortress','Take a hit to build armor. At 3 stacks release a shockwave for 8.'],
  petals: ['Flower Power','Expired bunnies burst for 5 and turn into healing flowers.'],
  shadow: ['Nightfall','Your first direct kill each battle hides you until you attack or the next round ends.'],
  spring: ['Second Spring','The first lethal hit on each floor leaves you with 1 HP.'],
}
export type Mutation = keyof typeof mutations
