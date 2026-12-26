import type { Dungeon, Hero, Monster } from './dungeon.ts'
import { distance, steps } from './vault.ts'

type Slot='weapon'|'armor'|'shoes'|'head'|'charm'
type Tier='Common'|'Rare'|'Legendary'
const piece=(slot:Slot)=>(name:string,info:string,tier:Tier='Common')=>({name,slot,info,tier})
const weapon=piece('weapon'), armor=piece('armor'), shoes=piece('shoes'), head=piece('head'), charm=piece('charm')

// The slot is the only equipment requirement. Effects refer to actions
// available to every class, so either pony can take a find.
export const finds={
  falcon:weapon('Falcon bow','+2 damage from 4 or more tiles away.'),
  duelist:weapon('Duelist’s rapier','+2 damage against an isolated foe.'),
  pick:weapon('Miner’s pick','+3 damage against foes next to walls.'),
  sickle:weapon('Crescent sickle','+2 damage to wounded foes.','Rare'),
  lance:weapon('Dawn lance','+3 damage to foes at full HP.','Rare'),
  ember:weapon('Ember saber','Hoof strikes set the target’s tile on fire.','Rare'),
  tether:weapon('Silk flail','Hoof strikes pin the target for 2 rounds.'),
  breaker:weapon('Bell breaker','Hoof strikes interrupt aimed attacks.','Rare'),
  fork:weapon('Storm fork','Hoof strikes arc to a second nearby foe for 3.','Rare'),
  dusk:weapon('Dusk scythe','+4 damage while below half HP.','Rare'),
  crusher:weapon('Mountain maul','Hoof strikes knock foes back one tile.'),
  hailblade:weapon('Hail blade','Critical hits freeze their target.','Legendary'),
  cometBow:weapon('Comet bow','Overwatch strikes twice and hits at range 7.','Legendary'),
  starfire:weapon('Starfire rod','Every third spell blasts nearby foes for 6.','Legendary'),

  bark:armor('Bark vest','Block 2 next to a wall.'),
  reeds:armor('Reed cloak','Block 2 near water or on ice.'),
  silk:armor('Spider silk','Block 2 against ranged hits.'),
  scale:armor('Scale vest','Block 1 against adjacent foes.'),
  brass:armor('Brass coat','Block 3 against hits of 8 or more.','Rare'),
  linen:armor('Dawn linen','Block 3 at full HP.'),
  sable:armor('Sable cloak','Block 2 while out of MP.'),
  sentryMail:armor('Sentry mail','Block 3 while watching for movement.'),
  pact:armor('Pack coat','Block 2 when two foes are within 2 tiles.','Rare'),
  river:armor('River mail','Block 1 while above half MP.'),
  mantle:armor('Ash mantle','Block 3 against traps, fields and blasts without a caster.','Rare'),
  royal:armor('Royal guard','Block 2 against elites and guardians.','Rare'),
  coral:armor('Coral shell','Guard reflects 4 damage.','Rare'),
  willow:armor('Willow coat','Taking 5 or more damage restores 2 MP.'),
  eclipseMail:armor('Night plate','Each takedown grants 3 guard this round.','Rare'),
  phoenix:armor('Phoenix mantle','Survive one lethal hit per floor with 5 HP.','Legendary'),
  glacierMail:armor('Glacier mail','Freeze adjacent attackers when they draw blood.','Legendary'),

  gravel:shoes('Stone treads','Block 2 on battle steps beside a wall.'),
  drift:shoes('Snow skates','Battle steps on ice restore 2 MP.'),
  moss:shoes('Moss slippers','Step on grass to grow a healing flower there.'),
  dancer:shoes('Dance shoes','Dodging restores 2 MP.'),
  bronze:shoes('Brass boots','+1 hoof damage while dodge recharges.'),
  sky:shoes('Sky skates','Ignore webs and recover 1 MP when crossing one.'),
  spur:shoes('Ruby spurs','Dodging hits the closest foe within 3 tiles for 4.','Rare'),
  hush:shoes('Quiet paws','Leave melee without taking free hits.','Rare'),
  froststep:shoes('Winter boots','Dodging freezes adjacent water into bridges.'),
  thornstep:shoes('Briar shoes','Dodging leaves spikes on clear ground.','Rare'),
  sparkstep:shoes('Spark shoes','Dodging marks the nearest visible foe.','Rare'),
  steel:shoes('Steel sabots','Block 1 on every battle step.'),
  leap:shoes('Hare slippers','A critical hit recharges dodge.','Rare'),
  quarry:shoes('Quarry boots','Crush spikes safely for 2 coins.'),
  tide:shoes('Tide walkers','Battle steps clear nearby fire and poison.','Rare'),
  phantom:shoes('Phantom boots','Dodge to hide until your next action.','Legendary'),
  quakeStep:shoes('Titan treads','Dodging pushes adjacent foes back 2 tiles.','Legendary'),

  lens:head('Scout visor','+1 range on ranged skills.','Rare'),
  featherCap:head('Robin cap','Overwatch deals 3 more damage.'),
  velvetCap:head('Velvet hood','+1 damage when missing at most 3 MP.'),
  lantern:head('Lantern hat','+2 damage against foes aiming an attack.'),
  reedHat:head('Angler’s hat','+3 damage against foes on ice or near water.'),
  copper:head('Copper helm','+2 damage against armored foes and beetles.'),
  ranger:head('Ranger hood','+2 damage while standing on grass.'),
  pearl:head('Pearl tiara','Restore 2 extra MP at springs and after battles.'),
  ivy:head('Ivy circlet','Your flowers last 2 extra rounds.'),
  mask:head('Lynx mask','+3 damage when striking from behind.','Rare'),
  miner:head('Miner’s lamp','Find 5 coins in each gear chest.'),
  focusCap:head('Astral hood','Skills with a base cost of 4+ cost 1 less MP.','Rare'),
  battleCrown:head('War crown','+2 direct damage against elites and guardians.','Rare'),
  sunhat:head('Summer hat','Tonics heal 3 extra HP before difficulty scaling.'),
  mirrorHelm:head('Mirror helm','Return 3 damage to ranged attackers.','Rare'),
  oracle:head('Oracle crown','Critical hits arrive one hit sooner.','Legendary'),
  eclipseCrown:head('Midnight circlet','Critical hits strike all other nearby foes for 5.','Legendary'),

  rubyRing:charm('Ruby ring','Critical hits heal 2 HP.','Rare'),
  blueRing:charm('Sapphire ring','Critical hits restore 3 MP.'),
  ironRing:charm('Iron ring','Critical hits grant 3 guard.'),
  opalRing:charm('Opal ring','+3 damage to marked foes.'),
  knot:charm('Hunter’s knot','+2 damage to pinned foes.'),
  ash:charm('Coal pendant','+3 damage to foes in fire or poison.'),
  hourglass:charm('Hourglass','A takedown recharges dodge.','Rare'),
  compassRose:charm('Compass rose','Taking a key heals 5 HP and restores 3 MP.'),
  clover:charm('Golden clover','Earn 2 extra coins per elite or guardian.'),
  flaskRing:charm('Brewer’s ring','Moon juice also heals 4 HP.'),
  tusk:charm('Ivory tusk','+3 damage against foes below half HP.','Rare'),
  amethyst:charm('Amethyst ring','Fighting with 3 MP or less adds 2 damage.','Rare'),
  bellflower:charm('Bellflower','On a direct kill, plant a healing flower on the foe’s tile.','Rare'),
  singularity:charm('Gravity well','Critical hits pin all foes within 2 tiles of the target.','Legendary'),
  soul:charm('Soul prism','Each takedown restores 2 MP to both ponies.','Legendary'),
}

const wall=(d:Dungeon,at:number)=>steps.some(s=>!d.tiles.has(at+s))
const wet=(d:Dungeon,at:number)=>d.terrain.get(at)==='ice' || steps.some(s=>d.terrain.get(at+s)==='water')
export function strikeBonus(d:Dungeon,p:Hero,m:Monster) {
  let n=0
  switch (p.weapon) {
    case 'falcon': if (distance(p.at,m.at)>=4) n+=2; break
    case 'duelist': if (!d.monsters.some(o=>o!==m && distance(o.at,m.at)<=2)) n+=2; break
    case 'pick': if (wall(d,m.at)) n+=3; break
    case 'sickle': if (m.hp<m.max) n+=2; break
    case 'lance': if (m.hp===m.max) n+=3; break
    case 'dusk': if (p.hp*2<p.max) n+=4; break
  }
  switch (p.head) {
    case 'velvetCap': if (p.mp>=p.capacity-3) n++; break
    case 'lantern': if (m.warning.length) n+=2; break
    case 'reedHat': if (wet(d,m.at)) n+=3; break
    case 'copper': if (m.elite==='Armored' || m.kind==='beetle') n+=2; break
    case 'ranger': if (d.terrain.get(p.at)==='grass') n+=2; break
    case 'mask': if (p.at===m.at-m.face) n+=3; break
    case 'battleCrown': if (m.elite || m.boss) n+=2; break
  }
  switch (p.charm) {
    case 'opalRing': if (m.marked) n+=3; break
    case 'knot': if (m.root) n+=2; break
    case 'ash': if (['fire','poison'].includes(d.fields.get(m.at)?.kind??'')) n+=3; break
    case 'tusk': if (m.hp*2<m.max) n+=3; break
    case 'amethyst': if (p.mp<=3) n+=2; break
  }
  return n
}
export function armorBlock(d:Dungeon,p:Hero,amount:number,m?:Monster) {
  switch (p.armor) {
    case 'bark': return wall(d,p.at)?2:0
    case 'reeds': return wet(d,p.at)?2:0
    case 'silk': return m && distance(p.at,m.at)>1?2:0
    case 'scale': return m && distance(p.at,m.at)===1?1:0
    case 'brass': return amount>=8?3:0
    case 'linen': return p.hp===p.max?3:0
    case 'sable': return p.mp===0?2:0
    case 'sentryMail': return p.watch?3:0
    case 'pact': return d.monsters.filter(o=>distance(p.at,o.at)<=2).length>=2?2:0
    case 'river': return p.mp*2>p.capacity?1:0
    case 'mantle': return m?0:3
    case 'royal': return m?.boss || m?.elite?2:0
    default: return 0
  }
}
export function stepBlock(d:Dungeon,p:Hero) {
  return p.shoes==='gravel' && wall(d,p.at) ? 2 : Number(p.shoes==='steel')
}

const consumable=(name:string,price:number,info:string)=>({name,price,info})
export const supplies={
  tonic:consumable('Berry tonic',5,'Restore 9 HP.'),
  mana:consumable('Moon juice',4,'Refill MP.'),
  bomb:consumable('Sun bomb',8,'Hit visible foes and barrels within 5 tiles for 6.'),
  tea:consumable('Dew tea',5,'Restore 4 HP and 4 MP.'),
  honey:consumable('Wild honey',6,'Regain 2 HP for 5 rounds.'),
  biscuit:consumable('Star biscuit',7,'Both ponies recover 5 HP.'),
  cordial:consumable('Frost cordial',6,'Both ponies recover 5 MP.'),
  smokeJar:consumable('Smoke jar',6,'Hide for 2 rounds. Leave a decoy.'),
  prismDust:consumable('Prism dust',5,'Mark all visible foes. Next hit deals +4.'),
  frostJar:consumable('Snow globe',9,'Freeze foes within 3 tiles for one round. Cancel their attacks.'),
  seedBag:consumable('Briar seeds',6,'Pin visible foes for 3 rounds.'),
  gale:consumable('Gale scroll',7,'Push nearby foes 3 tiles. Interrupt their attacks.'),
  javelin:consumable('Sun javelin',7,'Hit the closest foe for 10. Interrupt its attack.'),
  shuriken:consumable('Star blades',6,'Hit each visible foe for 4.'),
  oil:consumable('Dragon oil',7,'Set fire under visible foes for 3 rounds.'),
  shellJar:consumable('Shell salve',5,'Block 6 and counterattack for 5 this round.'),
  flash:consumable('Flash powder',5,'Clear visible arrows, fire, poison, webs and spikes.'),
  mapScroll:consumable('Star chart',4,'Light the path to the key or guardian and reveal the gate.'),
  whistle:consumable('Hare whistle',7,'Call two bunnies to bite nearby foes.'),
  echoStone:consumable('Echo stone',7,'Ready your next critical hit. Restore 2 MP.'),
}

export const blessings={
  firstBlood:{name:'First strike',info:'Deal +2 damage to foes at full HP.'},
  giant:{name:'Giant slayer',info:'Deal +2 damage to guardians.'},
  corner:{name:'Cornered',info:'Deal +2 damage while below half HP.'},
  quickEye:{name:'Keen eye',info:'Critical hits deal 3 extra damage.'},
  overflow:{name:'Overflow',info:'Gain 2 guard whenever you drink a tonic or Moon juice.'},
  magnet:{name:'Lodestone',info:'Replaced gear also earns 3 coins.'},
  glade:{name:'Moon garden',info:'Healing flowers last an extra round.'},
  renewal:{name:'Fresh start',info:'Every level restores 3 extra HP.'},
  fortune:{name:'Lucky dip',info:'Take a different free supply at each camp.'},
  moondrop:{name:'Moondrop',info:'Opening a gear chest restores 2 MP to both ponies.'},
  refuge:{name:'Refuge',info:'Block 2 damage below one quarter HP.'},
  flint:{name:'Flint',info:'Hoof strikes against burning foes deal 4 more damage.'},
  aftershock:{name:'Aftershock',info:'Knockback collisions with walls deal 4 damage.'},
  radiance:{name:'Radiance',info:'A critical hit marks the foe for +4 on the next hit.'},
  brambleGift:{name:'Thicket',info:'Spikes deal 4 extra damage to foes.'},
  mirrorGift:{name:'Backlash',info:'Return 2 damage to attackers while guarding.'},
  moonwell:{name:'Moonwell',info:'Regain 1 MP each time you take damage.'},
}
