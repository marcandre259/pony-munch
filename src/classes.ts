import type { PathSkill, Spell } from './skills.ts'

export const paths = {
  Paladin: 'Guard heals the party for 2 in battle. Your guard blocks 2 more.',
  Berserker: 'Gain +2 hoof damage, or +5 at half health or less.',
  Elementalist: 'Double the damage bonus for changing elements. Lightning splashes to another foe.',
  Chronomancer: 'Every third spell freezes the closest visible foe for a round.',
  Druid: 'Flowers heal twice as much. Rooted enemies take +3 from your attacks.',
  Beastmaster: 'Each summon calls two extra bunnies. Bunnies that land a kill multiply.',
  Assassin: 'Sneak attacks deal 5 more damage. A sneak kill grants 4 guard.',
  Illusionist: 'Casting Blink leaves a decoy. Decoys explode for 6 when hit or expired.',
}
export type Path = keyof typeof paths
export const pathSkills = {
  Paladin:'sunLance', Berserker:'roar', Elementalist:'thunderhead', Chronomancer:'timeLock',
  Druid:'vineCage', Beastmaster:'hunt', Assassin:'duskDart', Illusionist:'feint',
} as const satisfies Record<Path,PathSkill>
export function pathSkill(p:{path?:Path}) { return p.path && pathSkills[p.path] }
export function recharge(level:number) { return level>=14 ? 3 : level>=11 ? 4 : 5 }

// Two starters, then pairs of related skills. A preceding node opens its children.
type Track = [Spell, Spell, Spell, Spell, Spell]
type Profile = {
  hp: number; mp: number; passive: string; paths: [Path, Path]; tree: [Track, Track]
  stats: [number, number, number]
}
export const classes = {
  Guardian: {
    hp: 24, mp: 6, stats: [2,0,0], paths: ['Paladin','Berserker'],
    passive: 'Courage · Each hit taken or blocked adds 1 damage to your next hoof attack (max 4).',
    tree: [['kick','cleave','hammer','quake','charge'],['taunt','fortify','counter','shield','rally']],
  },
  Arcane: {
    hp: 18, mp: 9, stats: [0,2,0], paths: ['Elementalist','Chronomancer'],
    passive: 'Resonance · Switch between ice, lightning and fire for +2 damage. On hit, block 2 this round.',
    tree: [['bolt','chain','fireball','prism','meteor'],['frost','wall','manaShield','nova','cometfall']],
  },
  Nature: {
    hp: 20, mp: 8, stats: [0,1,0], paths: ['Druid','Beastmaster'],
    passive: 'Wildflower · Your first hit each battle plants a flower. Stay near it to recover HP and 1 MP per round.',
    tree: [['thornbolt','roots','briars','poison','seedling'],['bunny','bloom','swarm','regrow','wild']],
  },
  Trickster: {
    hp: 18, mp: 7, stats: [1,0,2], paths: ['Assassin','Illusionist'],
    passive: 'Sneak · From stealth, deal +6 (+1 per 3 Dexterity) and block 2. Otherwise +3 from behind. Faster Dodge.',
    tree: [['stealth','stab','knives','ambush','snare'],['blink','decoy','smoke','mirage','swap']],
  },
} satisfies Record<string, Profile>
export type Role = keyof typeof classes
export const roles = Object.keys(classes) as Role[]
// Both paths share this final choice. Even a pony that learned only
// passive talents can trigger it with the starting skills.
export const perks = {
  Guardian:[
    ['valor','Valor','Each point of Courage adds 2 damage instead of 1.','hammer'],
    ['bulwark','Bulwark','Spend any Courage to block 3 per hit this round.','shield'],
  ],
  Arcane:[
    ['overtone','Overtone','Resonance deals 3 extra damage.','chain'],
    ['refraction','Refraction','Resonance blocks 5 per hit instead of 2.','prism'],
  ],
  Nature:[
    ['tendrils','Tendrils','Your first direct hit each battle also pins its target for two rounds.','roots'],
    ['bark','Barkskin','Your first direct hit each battle also blocks 4 per hit this round.','briars'],
  ],
  Trickster:[
    ['hiddenBlade','Hidden Blade','Sneak attacks deal 4 extra damage.','stab'],
    ['footwork','Footwork','Sneak attacks ready your next Dodge.','blink'],
  ],
} as const satisfies Record<Role,readonly [PerkOption,PerkOption]>
type PerkOption = readonly [string,string,string,Spell]
export type Perk = typeof perks[Role][number][0]
export const attributes = ['Strength','Intelligence','Dexterity'] as const
export const growth = {
  Guardian: {hp:4,mp:1,stat:0},
  Arcane: {hp:2,mp:3,stat:1},
  Nature: {hp:3,mp:2,stat:1},
  Trickster: {hp:3,mp:1,stat:2},
} as const
export function growthInfo(role:Role) {
  const {hp,mp,stat}=growth[role]
  return `+${hp} HP · +${mp} MP · +1 ${attributes[stat]}`
}
export function tree(role: Role) {
  return classes[role].tree.flatMap(track=>track.map((spell,i)=>({
    spell, level: [1,2,2,5,7][i], parent: track[[0,0,0,1,2][i]],
  })))
}

// The two columns advance independently. Picking a passive spends the same
// level-up choice as a new spell or an upgrade, without taking an active slot.
const mastery = {
  Guardian: [
    ['momentum','Momentum','Dodging adds 2 courage.','charge'],
    ['brace','Brace','Guard adds 2 courage.','shield'],
    ['drive','Drive','Double Kick pushes 2 tiles farther.','kick'],
    ['reprisal','Reprisal','Return 3 damage while guarding.','counter'],
    ['impact','Impact','Slamming a foe into a wall deals 5 damage.','quake'],
    ['rallying','Rallying Cry','Taunt gives every pony 3 guard.','taunt'],
    ['resolve','Resolve','Courage can stack to 7.','fortify'],
    ['sanctuary','Sanctuary','Guard covers allies up to 4 tiles away.','rally'],
    ['tremor','Tremor','Hoof strikes also hit nearby foes for 5.','hammer'],
    ['aegis','Aegis','Guard grants a counterattack.','shield'],
  ],
  Arcane: [
    ['static','Static','Bolt jumps to one more foe.','bolt'],
    ['rime','Rime','Frost costs 1 less MP.','frost'],
    ['conduit','Conduit','Lightning jumps up to 5 tiles.','chain'],
    ['shards','Shards','Shattering ice deals 3 more damage.','wall'],
    ['plasma','Plasma','Lightning ignites grass and webs on hit.','fireball'],
    ['permafrost','Permafrost','Frost covers a 5×5 square.','nova'],
    ['surge','Surge','Switch elements on a hit to recover 1 MP.','prism'],
    ['glacier','Glacier','Ice Wall lasts 2 more rounds.','wall'],
    ['stormfront','Stormfront','Chain Lightning jumps to 4 more foes.','chain'],
    ['avalanche','Avalanche','Shattering ice blasts nearby foes for 6.','cometfall'],
  ],
  Nature: [
    ['forage','Forage','Flowers last one more round.','seedling'],
    ['burrow','Burrow','Bunnies stay one more round.','bunny'],
    ['tangle','Tangle','Thorn Bolt pins its target for one round.','roots'],
    ['pounce','Long Leap','Bunnies can bite from 5 tiles away.','swarm'],
    ['nectar','Nectar','Flowers restore 1 more HP.','bloom'],
    ['fangs','Fangs','Bunnies deal 2 more damage to pinned foes.','thornbolt'],
    ['canopy','Canopy','Flowers reach allies up to 2 tiles away.','wild'],
    ['twins','Twins','Summon Bunny calls a second bunny.','bunny'],
    ['orchard','Orchard','Expired flowers blast nearby foes for 7.','briars'],
    ['stampede','Stampede','Each summon calls 2 extra bunnies.','swarm'],
  ],
  Trickster: [
    ['stride','Long Stride','Dodge recharges one round faster.','ambush'],
    ['phase','Phase','Blink costs 1 less MP.','blink'],
    ['slip','Slip Away','Dodging restores 1 MP.','stealth'],
    ['lure','Lure','Dodging leaves a decoy.','decoy'],
    ['precision','Precision','Rear attacks gain 3 damage.','stab'],
    ['afterimage','Afterimage','Blink leaves a decoy.','mirage'],
    ['pilfer','Pilfer','Sneak kills restore 2 MP.','knives'],
    ['powderKeg','Flash Powder','Decoys burst for 4 damage.','smoke'],
    ['vanish','Vanish','Your first kill in each battle hides you.','stealth'],
    ['nightfall','Star Step','Blink blasts nearby foes for 6.','blink'],
  ],
} as const satisfies Record<Role, readonly (readonly [string,string,string,Spell])[]>
export type Talent = typeof mastery[Role][number][0]
// These passives require at least one of the listed skills.
// Other passives can also trigger through ordinary attacks, gear or allies.
export const talentSkills: Partial<Record<Talent,Spell[]>> = {
  drive:['kick'], impact:['kick','charge'], rallying:['taunt'],
  static:['bolt'], rime:['frost'], conduit:['bolt','chain'], plasma:['bolt','chain'],
  permafrost:['frost'], glacier:['wall'], stormfront:['chain'],
  tangle:['thornbolt'], burrow:['bunny','swarm'], pounce:['bunny','swarm'],
  fangs:['bunny','swarm'], twins:['bunny'], stampede:['bunny','swarm'],
  phase:['blink'], afterimage:['blink'], nightfall:['blink'],
}
export function inactiveTalents(learned:Talent[],skills:Spell[]) {
  return learned.filter(id=>talentSkills[id]?.every(s=>!skills.includes(s)))
}
export function talents(role: Role) {
  const track=mastery[role]
  return track.map(([id,name,info,icon],i)=>({
    id,name,info,icon,level:2+2*Math.floor(i/2),parent:track[i-2]?.[0],excludes:i>=8 ? track[i===8?9:8][0] : undefined,
  }))
}
export function availableTalents(p:{role:Role; level:number; talents:Talent[]}) {
  return talents(p.role).filter(n=>n.level<=p.level && !p.talents.includes(n.id) &&
    (!n.parent || p.talents.includes(n.parent)) && (!n.excludes || !p.talents.includes(n.excludes)))
}
export const mutations = {
  glass: ['Glass Cannon','Deal 75% more direct damage. Lose 40% of maximum HP.'],
  echo: ['Echo Magic','Every third damaging spell hits twice.'],
  tiny: ['Tiny Pony','Dodge blocks 3 extra damage. Lose 1 hoof damage.'],
  blood: ['Mana Addiction','Pay 2 HP per missing MP. Never consumes your last HP.'],
  lucky: ['Lucky Horseshoe','Every fourth damaging action grants 4 guard and restores 2 MP.'],
  unstable: ['Unstable Magic','Damaging spells cycle through freeze, fire and +4 damage.'],
  friends: ['Friendship Power','+1 direct damage per standing partner and friendly bunny, up to +6.'],
  tempest: ['Stormheart','Critical hits arc to a nearby enemy for 5 damage and restore 1 MP.'],
  shellshock: ['Living Fortress','Take a hit to build armor. At 3 stacks release a shockwave for 8.'],
  petals: ['Flower Power','Expired bunnies burst for 5 and turn into healing flowers.'],
  shadow: ['Nightfall','Your first direct kill each battle hides you until you attack or the next round ends.'],
  spring: ['Second Spring','The first lethal hit on each floor leaves you with 1 HP.'],
}
export type Mutation = keyof typeof mutations
