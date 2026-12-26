import './quest.css'
import { Dungeon, bestiary, cols, floors, gear, gifts, items, prices, spells, xpNeeded, slots, rarity, distance, supplyLimit, gearPrice, retrainPrice, runVersion, type Command, type Item, type Spell, type Hero } from './dungeon'
import { branches, isPathSkill, upgrades } from './skills'
import { canPounce, guardianHints, guardianMoves, killXP } from './monsters'
import { availableTalents, classes, roles, paths, pathSkills, pathSkill, perks, recharge, talents, talentSkills, inactiveTalents, tree, mutations, attributes, growthInfo, type Role } from './classes'
import { Keep, mapView, placeAtlas } from './keep'
import { adventurer, campfire, copyIcon, IconPool, icons, beasts, treasures } from './relics'
import { flag } from './art'
import type { Sound } from './game'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const buttons = (selector: string) => document.querySelectorAll<HTMLButtonElement>(selector)
const saveKey = `pony-keep-v${runVersion}`
export type QuestSound = Sound | 'bolt' | 'frost' | 'blink' | 'step' | 'shield'
const directions: Record<string, number> = { w: -cols, a: -1, s: cols, d: 1, ArrowUp: -cols, ArrowLeft: -1, ArrowDown: cols, ArrowRight: 1 }
const things: Record<string, string> = {
  key: 'Star key · Opens the gate for the whole party.',
  chest: 'Treasure chest · Choose gear or a supply.',
  shop: 'Moon market · Trade coins for supplies once.',
  shrine: 'Star shrine · +4 XP and gold arrows to your goal.',
  cache: 'Sunberries · +4 XP and a tonic.',
  trial: 'Trial of stars · Optional ambush. Defeat the pack for a legendary chest.',
  curse: 'Cursed shrine · Trade 5 HP for a legendary chest.',
  vault: 'Champion’s vault · Guaranteed legendary choice.',
  fence: 'Barricade · Break with a hoof strike or Charge, burn with fire or Blink across.',
  flower: 'Wildflower · Heals nearby ponies every round.',
  starfall: 'Starfall · Incoming magical blast.',
  trap: 'Spikes · 3 damage to ponies, 5 to monsters. Try Double Kick!',
  barrel: 'Powder barrel · Hit it to blast adjacent tiles. Keep your distance!',
  grass: 'Grass · Fire spreads to connected grass, webs and barrels.',
  water: 'Water · Freeze it to cross, or use Bolt to shock nearby foes.',
  ice: 'Ice · Safe to cross.',
  web: 'Web · Delays your next dodge. Fire clears it.',
  fire: 'Flames · 2 damage to ponies, 3 to foes each round.',
  poison: 'Poison · 2 damage to ponies, 3 to foes each round.',
  wall: 'Ice wall · Blocks movement, sight and arrows.',
  smoke: 'Smoke · Blocks sight.',
  bunny: 'Bunny · Bites nearby foes.',
  decoy: 'Decoy · Distracts nearby foes.',
}
function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = cls
  return e
}

export class Quest {
  private d = new Dungeon()
  private view = new Keep($<HTMLCanvasElement>('#keep'))
  private popup = $<HTMLDialogElement>('#popup')
  private content = $('#popup-body')
  private note = ''
  private pointed = ''
  private started = false
  private entered = false
  private lastStep = 0
  private xpGain = 0
  private hudIcons = new IconPool()
  private dialogIcons = new IconPool()
  private choices: HTMLButtonElement[] = []
  private canClose = false
  private sound: (s: QuestSound) => void
  constructor(sound: (s: QuestSound) => void,private returnToArcade: ()=>void) {
    this.sound = sound
    $('#floor-icon').append(copyIcon(flag))
    $('#guide').onclick = () => this.help()
    $('#new-run').onclick = () => this.newRun(this.d.coop)
    $('#journal').onclick = () => this.history()
    $('#atlas').onclick = () => this.map()
    $('#q-goal').onclick = () => this.d.fighting ? this.intentions() : this.map()
    $('#end-turn').onclick = () => this.perform(['end'],'step')
    $('#cancel-aim').onclick=()=>this.cancel()
    $('#cast-aim').onclick=()=>this.select(this.view.cursor)
    $('#cycle-aim').onclick=()=>{
      const v=this.view
      if (!v.aim) return
      v.cursor=v.options[(v.options.indexOf(v.cursor)+1)%v.options.length]
      this.message('')
      v.canvas.focus({preventScroll:true})
    }
    buttons('[data-party]').forEach(b => b.onclick = () => {
      const coop = b.dataset.party === 'coop'
      this.newRun(coop, true)
    })
    buttons('[data-act]').forEach(b => {
      const action = b.dataset.act!
      b.onclick = () => {
        b.blur()
        if (action === 'bag') this.inventory()
        else if (action === 'skills') this.skills()
        else if (action === 'path') this.pathAction()
        else if (action === 'guard' || action==='watch') this.perform([action], 'shield')
        else this.aim(this.d.hero.skills[Number(action)-1])
      }
      b.onpointerenter = e => {
        if (e.pointerType === 'mouse' && !this.view.aim) {
          this.note = ''
          this.pointed = b.title
          this.describe()
        }
      }
      b.onpointerleave = () => { this.pointed = ''; this.describe() }
    })
    this.popup.oncancel = e => {
      e.preventDefault()
      if (this.canClose) this.dismiss()
    }
    this.popup.onclick = e => {
      if (e.target !== this.popup || !this.canClose) return
      const bounds = this.popup.getBoundingClientRect()
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) this.dismiss()
    }
    const canvas = this.view.canvas
    let touch: { x: number; y: number; start: number } | undefined
    let inspected = false
    canvas.onpointerdown = e => {
      inspected = false
      if (e.pointerType === 'mouse') return
      touch = { x: e.clientX, y: e.clientY, start: performance.now() }
      this.view.cursor = this.view.locate(e)
      this.message('')
    }
    canvas.onpointerup = e => {
      if (!touch) return
      inspected = performance.now()-touch.start > 390 || Math.hypot(touch.x-e.clientX, touch.y-e.clientY)>10
      touch = undefined
    }
    canvas.onpointercancel = () => { touch = undefined }
    canvas.onpointermove = e => {
      if (e.pointerType !== 'mouse' && !touch) return
      const id = this.view.locate(e)
      if (this.view.aim && !this.view.targets.includes(id)) return
      if (this.view.cursor !== id) {
        this.note = ''
        this.view.cursor = id
        this.describe()
      }
    }
    canvas.onpointerleave = e => {
      if (e.pointerType !== 'mouse') return
      if (!this.view.aim) this.view.cursor = -1
      this.describe()
    }
    canvas.oncontextmenu = e => { e.preventDefault(); if (!touch) this.cancel() }
    canvas.onclick = e => {
      const id=this.view.locate(e)
      if (!inspected) this.travel(id)
    }
    this.hud()
  }
  enter(blue: boolean) {
    if (!this.entered) {
      this.entered = true
      if (blue) this.d = new Dungeon(false, this.d.seed, true)
      try {
        const save = sessionStorage.getItem(saveKey)
        if (save) {
          this.d = Dungeon.restore(save)
          this.started = true
          if (this.d.phase !== 'play') this.reward()
        }
      } catch { /* Incompatible or unavailable storage: start a fresh dungeon. */ }
      if (!this.started) this.newRun(false)
    }
    this.hud()
    this.view.draw(this.d, performance.now())
  }
  private checkpoint() {
    try {
      if (this.started && !['lost','won'].includes(this.d.phase)) sessionStorage.setItem(saveKey,this.d.save())
      else sessionStorage.removeItem(saveKey)
    } catch { /* Play without storage in restricted browser contexts. */ }
  }
  render() { this.view.draw(this.d, performance.now()) }
  get region() { return Math.floor((this.d.floor-1)/3) }
  private message(text: string) {
    this.note = text
    this.pointed = ''
    this.describe()
  }
  private describe() {
    const d = this.d, v = this.view, id = v.cursor
    v.inspect(d)
    const m = d.visible.has(id) ? d.monster(id) : undefined, loot = d.loot.get(id), pony = d.pony(id),sign=d.signs.get(id)
    const combo = d.monsters.some(m => d.visible.has(m.at) && m.markedBy && m.markedBy !== d.hero)
    const threat=d.monsters.filter(m=>d.visible.has(m.at) && m.warning.includes(d.hero.at))
      .sort((a,b)=>Number(!!a.charge)-Number(!!b.charge))[0]
    let text = d.fighting ? threat ? this.warning(threat) :
      d.monsters.some(m=>d.threatens(m)) ? 'Dodge recharging. Leaving melee risks a hit.' :
      d.hero.stealth ? 'Hidden! Strike for bonus sneak damage. Marked tiles can still hit you.' :
      combo ? 'Hit a foe marked with a gold spark for +2 damage.' :
      `One step or action. Hover to preview a move. T shows enemy attacks.` :
      d.hero.stealth ? 'Hidden! Approach a monster and strike for bonus sneak damage.' :
      'Click a path or hold WASD to explore. You can cast while exploring.'
    if (id>=0 && !d.explored.has(id)) text='Unexplored · Move closer to reveal this area.'
    else if (id===d.crack && id>=0) text='Cracked wall · Walk into it to uncover a secret.'
    else if (id >= 0 && d.tiles.has(id)) {
      if (m) {
        const spec = bestiary[m.kind]
        const hit=distance(id,d.hero.at)===1 ? ` · Strike ~${d.preview(m)}` : ''
        const info=d.protector(m) ? 'Half damage · Freeze or defeat the wisp.' :
          m.braced ? 'Braced · Cannot interrupt. Dodge the marked tiles.' : m.boss ? guardianHints[m.kind] :
          m.recovering && (m.kind==='knight' || m.kind==='sentry') ? 'Recovering · No attack this round.' :
          m.vault!==undefined ? 'Champion · Drops a legendary chest. Dodge the X.' :
          canPounce(d,m)?'Can pounce and hit from 2 tiles away.':spec.info
        text = `${m.boss ? 'Boss · ' : m.elite ? m.elite+' ' : ''}${spec.name} · ${m.hp}/${m.max} HP · ${m.damage} DMG${hit} · ${info}`
      } else if (pony) text = pony.hp ? `${pony.name} · ${pony === d.hero ? 'Ready to act.' : 'Walk into your partner to swap places.'}` :
        pony.rescued ? 'Resting until the next floor.' : 'Step into your friend to revive them with 7 HP.'
      else if (loot) text = loot==='spring' ? this.springInfo() :
        things[loot] || `${items[loot as Item].name} · ${this.itemInfo(loot as Item)}`
      else if (id === d.exit) text = d.hasKey ? 'Gate open! Enter to choose a blessing for the party.' : `Locked gate · ${d.objective}.`
      else if (d.visible.has(id) && d.arrows.some(a=>a.route.slice(0,3).includes(id))) text='Incoming arrow! Move off this line.'
      else if (d.visible.has(id) && d.monsters.some(m => m.warning.includes(id))) {
        const sources=d.monsters.filter(m=>m.warning.includes(id))
        const source=sources.find(m=>!m.charge)??sources[0]
        text=d.visible.has(source.at) ? this.warning(source) : source.charge ? 'Impact in 2 rounds.' : 'Impact next round.'
      }
      else if (d.visible.has(id) && d.fields.has(id)) text=things[d.fields.get(id)!.kind]
      else if (d.terrain.has(id)) text=things[d.terrain.get(id)!]
      else if (sign && !d.fighting) text=`Click to enter ${sign.name} · ${d.guideSigns.has(id)?`Toward the ${d.guideName}. `:''}${sign.risk?'Monster nest ahead.':'Quieter route.'}`
      else if (!d.fighting && v.route.length>1) {
        const end=v.route.at(-1)!
        const stop=end!==id && (d.loot.has(end) || d.stopsTravel(end))
        text=`${v.route.length} steps · ${stop?'Stops at the highlighted tile.':'Travel stops for loot or danger.'}`
      }
    }
    if (v.aim) {
      $<HTMLButtonElement>('#cast-aim').disabled=!v.projection
      $<HTMLButtonElement>('#cycle-aim').disabled=v.options.every(at=>at===id)
      const hits=v.projection ? [...v.projection.hits] : []
      const health=v.projection?.losses.flatMap((loss,i)=>{
        const gain=v.projection!.gains[i]
        return loss || gain ? [`${d.heroes[i].name} ${loss ? `−${loss}` : `+${gain}`} HP`] : []
      })
      const effects=new Map<string,number>()
      for (const status of v.projection?.statuses.values() ?? []) effects.set(status,(effects.get(status)??0)+1)
      const changes=[...effects].map(([status,count])=>`${status} ×${count}`)
      if (health) changes.push(...health)
      const after=v.projection?.after
      if (after) {
        const hp=after.flatMap(({hp},i)=>d.heroes[i].hp ? [`${d.coop?d.heroes[i].name+' ':''}${hp?hp+' HP':'Down!'}`] : [])
        const partner=d.heroes.find(p=>p!==d.hero && p.hp && !d.hasActed(p))
        changes.push(`${partner?`If ${partner.name} passes`:'After foes'}: ${hp.join(' / ')}`)
      }
      // A chest or shrine can pause resolution for a choice. Clear any
      // stripes from the previous target until the outcome is known.
      for (const [i,card] of Array.from($('#heroes').children).entries()) {
        this.risk(card.querySelector<HTMLElement>('.HP')!,d.heroes[i].hp,after?.[i].hp,true)
        this.risk(card.querySelector<HTMLElement>('.MP')!,d.heroes[i].mp,after?.[i].mp,true)
      }
      const preview = hits.length>1 ? `${hits.length} foes · ~${hits.reduce((sum,[,hit])=>sum+hit,0)} damage` :
        hits.length ? `${bestiary[hits[0][0].kind].name}: ~${hits[0][1]} damage` : !v.projection ? 'Pick a lit tile' :
          v.aim==='bloom' && !v.projection.gains.some(Boolean) ? 'Already at full HP' : ''
      text = [spells[v.aim].name,preview,...changes,!changes.length && 'Click or Enter to cast. Esc cancels.'].filter(Boolean).join(' · ')
    } else if (d.eclipseTiles.has(id) || id<0 && d.eclipseTiles.has(d.hero.at)) {
      text=`Eclipse · ${d.eclipseDamage} damage after the monsters act. Leave violet tiles or defeat the moon-marked caster.`
    } else if (d.rifts.has(id) || id<0 && d.rifts.size && !threat) {
      text='Step on an orange rift to stop a wolf and restore 2 MP to both ponies.'
    } else if (v.destination) {
      const {after,at,mp}=v.destination
      const risk=after<d.hero.hp ? `−${d.hero.hp-after} HP` : at===id ? 'Move here' : 'Step toward target'
      const tile=d.terrain.get(at)
      const hint=tile==='web' && d.hero.shoes!=='slippers' && d.hero.shoes!=='sky' ? 'Web · ' : tile==='trap' ? 'Spikes · ' : ''
      const aimed=d.monsters.filter(m=>m.warning.includes(at) && d.visible.has(m.at)).map(m=>
        `${bestiary[m.kind].name}${m.charge?' in 2 rounds':''}`)
      const mana=mp!==d.hero.mp && after ? `, ${mp} MP` : ''
      text=`${hint}${risk} · After enemies: ${after ? `${after} HP${mana}` : 'Down!'}${aimed.length ? ` · Marked by ${aimed.join(' + ')}` : ''}`
    }
    $('#inspection').textContent = this.note || this.pointed || text
  }
  private warning(m:Dungeon['monsters'][number]) {
    const name=bestiary[m.kind].name
    if (m.charge) return `${m.firestorm?'Firestorm':name} · ${m.braced?'Braced. ':''}2 rounds. Start moving off the amber tiles.`
    if (m.braced) return `${name} · Braced. Leave the red tiles or guard.`
    if (m.blast) return `${name} · Step off the red X or interrupt.`
    if (m.kind==='knight') return m.root || !this.d.line(m.at,m.warning[0]) ?
      `${name} · Leap blocked.` : `${name} · Step away from the landing or pin the knight.`
    if (m.kind==='sentry') return `${name} · Leave the red line to avoid damage and losing 1 MP.`
    if (m.kind==='archer') return `${name} · Step out of the arrow’s path or interrupt.`
    if (m.kind==='necromancer') return `${name} · Block the marked tile to stop a revival.`
    return `${name} · Move off red tiles or interrupt. T shows incoming hits.`
  }
  private risk(fill:HTMLElement,value:number,remaining:number|undefined,aiming=false) {
    const line=fill.closest<HTMLElement>('.meter')!
    const type=fill.className
    line.classList.toggle('at-risk',remaining!==undefined && remaining<value)
    fill.replaceChildren()
    if (remaining===undefined) {
      line.title=`${value} ${type}`
      line.setAttribute('aria-label',line.title)
      return
    }
    if (remaining<value) {
      const risk=element('div','','incoming')
      risk.style.width=`${100*(value-remaining)/value}%`
      fill.append(risk)
    }
    line.title=`${aiming?'After casting and enemy actions':'If everyone passes'}: ${value} → ${remaining} ${type}`
    line.setAttribute('aria-label',line.title)
  }
  private hud() {
    const d = this.d, h = d.hero
    this.hudIcons.reset()
    const icon = (key: keyof typeof icons) => this.hudIcons.copy(icons[key])
    $('#depth').textContent = `${d.eclipse ? 'Eclipse' : 'Starfall Keep'}  •  ${d.floor}/${floors.length}`
    $('#place').textContent = floors[d.floor-1]
    const guardian=d.monsters.find(m=>m.boss && d.visible.has(m.at))
    const meter=$('#guardian')
    meter.hidden=!guardian
    if (guardian) {
      const move=guardian.braced ? `Braced · ${guardian.warning.length ? guardian.charge ? '2' : 'Dodge!' : 'Ready'}` : guardian.frozen ? 'Frozen' : guardian.warning.length ?
        `${guardian.shockwave?'Shield quake':guardian.firestorm?'Firestorm':guardianMoves[guardian.kind]} · ${guardian.charge ? 2 : 1}` : guardian.furious ? 'Fury' : 'Guardian'
      const line=element('div','','guardian-line')
      const hp=element('span')
      hp.style.width=`${100*guardian.hp/guardian.max}%`
      line.append(hp)
      meter.classList.toggle('furious',!!guardian.furious)
      const label=element('div','','guardian-label')
      label.append(element('span',bestiary[guardian.kind].name),element('span',move),element('span',`${guardian.hp}/${guardian.max}`))
      meter.replaceChildren(this.hudIcons.copy(beasts[guardian.kind]),label,line)
    }
    buttons('[data-party]').forEach(b => b.setAttribute('aria-pressed',String((b.dataset.party === 'coop') === d.coop)))
    mapView(d,$<HTMLCanvasElement>('#mini'))
    const atlas=$('#atlas')
    atlas.hidden=!!this.view.aim
    placeAtlas(d,atlas)
    const room=[...d.rooms].find(([at])=>distance(at,h.at)<=5)?.[1]
    $('#turn').replaceChildren(element('span',d.fighting ? `Round ${d.round}` : room ?? 'Explore'),element('span',d.fighting ? `${h.name}’s turn` : `${d.coins} coins`))
    $('#budget').replaceChildren(...(d.fighting ? [
      element('span','1 action'),
      element('span',h.dodge ? `Dodge in ${h.dodge}` : 'Dodge ✓',h.dodge ? 'spent' : ''),
      element('span',d.critIn()===1 ? 'Crit ready!' : `Crit in ${d.critIn()}`),
    ] : [element('span',h.stealth ? `Hidden · ${h.stealth}` : '1 step = 1 turn'),element('span',`Leader · ${h.name}`)]))
    $('#end-turn').textContent=(d.fighting ? 'Pass' : d.heroes.every(p=>p.hp) && d.coop ? 'Switch pony' : 'Wait')+'  [E]'
    $('.q-next:not(.aiming)').hidden=!!this.view.aim
    $('.q-next.aiming').hidden=!this.view.aim
    const party = $('#heroes')
    const result=d.fighting && d.phase==='play' ? d.forecast() : undefined
    const forecast=result?.health ?? d.heroes.map(p=>p.hp)
    const previous=[...party.querySelectorAll<HTMLElement>('.XP')].map(el=>el.style.width)
    party.classList.toggle('pair',d.coop)
    party.replaceChildren()
    for (const [index,p] of d.heroes.entries()) {
      const card = element('div','',`hero ${p.blue ? 'blue' : 'pink'} ${h === p ? 'active' : ''}`)
      const face = this.hudIcons.copy(adventurer(p.blue,p.role,!p.hp,p,p.hp>0 && p.hp*4<=p.max))
      const stats = element('div')
      const status=!p.hp?'Down':p.stealth?`Hidden ${p.stealth}`:p.guard?`Guard ${p.guard}`:p.courage?`Courage ${p.courage}`:p.watch?'Watching':p.role==='Arcane' ? p.element : ''
      stats.append(element('div', `${p.name} · Lv ${p.level}`, 'name'),
        element('div',`${p.path ?? p.role}${status ? ' · '+status : ''}`,'role'))
      for (const [type, value, max] of [['HP',p.hp,p.max], ['MP',p.mp,p.capacity],['XP',p.xp,xpNeeded(p)]] as const) {
        const line = element('div','','meter')
        const bar = element('div','','bar')
        const fill = element('div','',type)
        fill.style.width = `${Math.min(100,value/max*100)}%`
        const from=previous[index]
        if (type==='XP' && from && from!==fill.style.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          fill.animate([{width:from},{width:fill.style.width}],{duration:350})
        }
        bar.append(fill)
        line.append(type==='XP' ? element('b','XP') : icon(type === 'HP' ? 'heart' : 'mp'),bar,element('span',`${value}/${max}`))
        if (type==='XP' && value>=max) {
          line.classList.add('ready')
          line.lastElementChild!.textContent='Lv up!'
          line.title=`${value}/${max} XP · Choose a skill after battle.`
        }
        line.setAttribute('aria-label',`${value} of ${max} ${type}`)
        const remaining=type==='HP'?forecast[index]:type==='MP'?result?.mana[index]:undefined
        if (remaining!==undefined && remaining<value) this.risk(fill,value,remaining)
        stats.append(line)
      }
      const worn = element('div','','slots')
      for (const slot of slots) {
        const id = p[slot]
        const item = element('div', '', id ? 'worn' : 'vacant')
        item.append(icon(id ?? ({weapon:'rose',charm:'gem',shoes:'boots',armor:'shield',head:'helm'} as const)[slot]))
        item.title = id ? `${gear[id].name} · ${gear[id].info}` : `Empty ${slot}`
        worn.append(item)
      }
      card.append(face,stats,worn)
      if (!d.coop) {
        const build=element('div','','build')
        build.append(element('strong',`Hooves ${d.attack}  ·  Magic +${d.magic}  ·  Guard ${d.block}`))
        build.append(element('p',p.path ? paths[p.path] : classes[p.role].passive))
        card.append(build)
      }
      party.append(card)
    }
    const descriptions = {
      guard: `Guard · Block ${d.block} per hit. Recover MP in battle. ${h.talents.includes('sanctuary')?'Covers a friend within 4 tiles.':'Covers an adjacent friend.'}`,
      watch: `Overwatch · Hit the first enemy that moves within ${h.weapon==='cometBow'?7:5} tiles for ${h.weapon==='cometBow'?'2 × ':''}${d.watchDamage()} damage${d.blessings.has('sentry')?' and pin it':''}.`,
      bag: 'Bag · Use an item, change equipment or inspect blessings. (B)',
      skills: 'Skills · View your tree, attributes and mutations. (K)',
    }
    $('#hotbar').style.setProperty('--count',String(Math.min(h.skills.length,5)))
    $('#hotbar').classList.toggle('compact',h.skills.length>4)
    $('#actions').classList.toggle('combat',d.fighting)
    buttons('[data-act]').forEach((b,i) => {
      const key = b.dataset.act as keyof typeof descriptions
      const special=b.dataset.act==='path'
      const spell = special ? pathSkill(h) : i<10 ? h.skills[i] : undefined
      b.hidden=special ? !spell || !d.fighting : i<10 ? !spell : (key==='watch' || key==='guard') && !d.fighting
      if (b.hidden) return
      b.setAttribute('aria-pressed',String(!!spell && spell===this.view.aim))
      b.disabled=!!spell && !d.affordable(spell)
      const combo=spell && !b.disabled && d.fighting ? d.comboHint(spell) : undefined
      const bonus=special && d.pathWait()?`Ready in ${d.pathWait()} · `:combo ? `${combo} · ` : ''
      b.title = spell ? `${spells[spell].name} · ${bonus}${this.skillInfo(h,spell)}` : descriptions[key]
      b.setAttribute('aria-label',b.title)
      b.classList.toggle('combo',!!combo)
      b.classList.toggle('dry',b.disabled)
      const title = element('span')
      title.append(element('b',spell ? spells[spell].name : key==='watch' ? 'Overwatch' : key[0].toUpperCase()+key.slice(1)))
      const subtitle = spell ? d.bloodCost(spell) && h.mutations.includes('blood') ? `${d.bloodCost(spell)} HP` : `${d.cost(spell)} MP` :
        key==='bag' ? 'Items & gear' : key==='skills' ? `${h.skills.length+h.talents.length} learned` : key==='guard' ? `Block ${d.block}` : 'React'
      title.append(element('small',special && d.pathWait() ? `Ready in ${d.pathWait()}` : subtitle))
      if (combo) title.append(element('strong',combo))
      b.replaceChildren(icon(spell ?? (key==='watch'?'bolt':key==='skills' ? 'wand' : key)),title,element('kbd',special?'Q':i<10 ? String((i+1)%10) : ['␣','F','K','B'][i-10]))
    })
    const danger=d.heroes.some((p,i)=>p.hp>forecast[i])
    const loss=h.hp-forecast[d.active]
    const dangerText=loss>0 ? forecast[d.active] ? `Incoming: −${loss} HP` : 'Lethal hit!' : 'Friend in danger!'
    const goal = $('#q-goal')
    goal.classList.toggle('danger',danger)
    const next=d.heroes.find(p=>p!==h && p.hp && !d.hasActed(p))
    const foes=d.monsters.filter(m=>d.visible.has(m.at))
    const order=next ? `${next.name} → ` : ''
    const intent=foes.map(m=>`${bestiary[m.kind].name}: ${m.warning.length ? m.charge?'charging':'attacking' : m.frozen?'frozen':m.recovering?'recovering':'ready'}`).join(' · ')
    goal.title=d.fighting ? `Turn order and forecast (T) · ${intent}` : 'Open the explored map'
    goal.replaceChildren(d.boss && !d.hasKey ? this.hudIcons.copy(beasts[d.boss]) : icon(d.hasKey ? 'star' : 'key'),
      element('span',danger ? dangerText : d.rifts.size ? 'Seal orange rifts!' : d.fighting ? `Next: ${order}${foes.length} ${foes.length===1?'foe':'foes'}` : d.objective))
    const latest=d.log[0] ?? ''
    $('#journal').replaceChildren(element('span',this.xpGain && !latest.includes('XP') ? `+${this.xpGain} XP · ${latest}` : latest),element('span','Log ›'))
    this.describe()
  }
  private cancel() {
    this.view.aim = undefined
    this.view.cursor = -1
    this.note = this.pointed = ''
    this.hud()
  }
  private perform(action: Command, sound: QuestSound) {
    this.view.before(this.d,action)
    const hp = this.d.heroes.map(p => p.hp)
    if (!this.d.command(action)) { this.message('That action is unavailable. Your turn is still open.'); return }
    this.xpGain=this.d.effects.reduce((sum,f)=>sum+(f.text.endsWith(' XP')?parseInt(f.text):0),0)
    this.started = true
    this.checkpoint()
    this.view.after(this.d)
    this.close()
    this.cancel()
    const phase = this.d.phase
    this.sound(phase === 'won' ? 'win' : phase === 'lost' ? 'lost' :
      this.d.heroes.some((p,i) => p.hp < hp[i]) ? 'hurt' : phase !== 'play' ? 'star' : sound)
    if (phase !== 'play') this.reward()
  }
  private pathAction() {
    const skill=pathSkill(this.d.hero)
    if (!skill) this.message('Choose a path at level 5 to unlock Q.')
    else if (!this.d.fighting) this.message('Use your path skill in battle.')
    else if (this.d.pathWait()) this.message(`${spells[skill].name} · Ready in ${this.d.pathWait()}`)
    else this.aim(skill)
  }
  private aim(s: Spell) {
    if (this.view.aim === s) { this.cancel(); return }
    this.cancel()
    if (!this.d.affordable(s)) { this.message('Need more MP. Guard or hit a foe with your hooves.'); return }
    if (spells[s].target==='self') { this.perform(['cast',s,this.d.hero.at],'shield'); return }
    this.view.targets=this.d.targets(s)
    this.view.options=this.d.aimOptions(s,this.view.targets)
    const first = this.view.options[0]
    if (first === undefined) { this.message(`No target within ${this.d.range(s)} steps. Try moving closer.`); return }
    this.view.aim = s
    this.view.cursor = first
    this.hud()
  }
  private travel(id:number) {
    const d=this.d
    if (!this.view.aim && !d.fighting && d.explored.has(id) && d.signs.has(id)) this.perform(['passage',id],'step')
    else this.select(id)
  }
  private select(id: number) {
    const d = this.d, aim = this.view.aim
    if (aim) {
      if (!this.view.targets.includes(id)) { this.message('Choose a lit tile, or press Esc to cancel.'); return }
      this.perform(['cast',aim,id],aim==='bolt' || aim==='blink' || aim==='frost' ? aim : 'trick')
    } else {
      const target = d.route(id).at(-1)
      if (target === undefined) {
        this.message(id === d.hero.at ? d.fighting ? 'One step or action. Press E to pass.' : d.objective : 'Choose a clear path in the explored area.')
        return
      }
      if (target === d.exit && !d.hasKey) { this.message(d.objective); return }
      this.perform(['move',id],d.monster(target) ? 'pop' : d.loot.has(target) ? 'berry' : 'step')
    }
  }
  repeat(key: string) {
    const now=performance.now()
    if (this.popup.open || this.view.aim || this.d.fighting || !directions[key] || now-this.lastStep<78) return
    const id=this.d.hero.at+directions[key]
    if (this.d.walkable(id) && !this.d.monster(id) && !this.d.loot.has(id) && id!==this.d.exit && !this.d.terrain.has(id)) {
      this.lastStep=now
      this.select(id)
    }
  }
  key(key: string) {
    if (this.popup.open) {
      const tree=this.content.querySelector('.skill-tree:not([hidden]), .talent-tree:not([hidden])')
      if (tree && /^[0-9]$/.test(key)) {
        const node=tree.querySelector<HTMLButtonElement>(`button[data-key="${key}"]`)
        node?.click()
        this.content.querySelector<HTMLButtonElement>('.skill-detail button')?.focus({preventScroll:true})
      }
      else if (tree && key==='t') this.content.querySelector<HTMLButtonElement>('.lesson-heading button[aria-pressed=false]')?.click()
      else if (key==='Escape' && this.d.phase==='upgrade') this.perform(['reconsider'],'step')
      else if ((key === 'Escape' || key === 'b') && this.canClose) this.dismiss()
      else if (/^[1-9]$/.test(key)) this.choices[Number(key)-1]?.click()
      else return false
      return true
    }
    const v=this.view, d=this.d
    if (key === 'Escape') this.cancel()
    else if (key === 'b') this.inventory()
    else if (key === '?' || key === 'h') this.help()
    else if (key === 'r') this.newRun(d.coop)
    else if (key === 'l') this.history()
    else if (key==='e') this.perform(['end'],'step')
    else if (key==='k') this.skills()
    else if (key==='q') this.pathAction()
    else if (key==='t' && d.fighting) this.intentions()
    else if (key==='v') this.map()
    else if (/^[0-9]$/.test(key)) {
      const s=d.hero.skills[(Number(key)+9)%10]
      if (s) this.aim(s)
    }
    else if (key === 'Space') this.perform(['guard'],'shield')
    else if (key === 'f' && d.fighting) this.perform(['watch'],'shield')
    else if (key === 'Enter' && v.aim) this.select(v.cursor)
    else if (directions[key]) {
      if (v.aim) {
        const targets = v.targets, delta = directions[key]
        if (['empty','tile'].includes(spells[v.aim].target) && targets.includes(v.cursor+delta)) v.cursor += delta
        else v.cursor = targets[(targets.indexOf(v.cursor)+targets.length+Math.sign(delta))%targets.length]
        this.message('')
      } else this.select(d.hero.at + directions[key])
    } else return false
    return true
  }
  private open(title: string, canClose = true) {
    this.dialogIcons.reset()
    this.choices = []
    this.canClose = canClose
    this.content.replaceChildren()
    $('#popup-title').textContent = title
    if (canClose) {
      const close = document.createElement('button')
      close.className = 'dismiss'
      close.textContent = '×'
      close.ariaLabel = 'Close'
      close.onclick = () => this.dismiss()
      this.content.append(close)
    }
    if (!this.popup.open) this.popup.showModal()
    this.popup.scrollTop = 0
  }
  private close() {
    if (this.popup.open) this.popup.close()
    this.view.canvas.focus({preventScroll:true})
  }
  private dismiss() {
    this.close()
    if (!this.started) {
      this.entered=false
      this.returnToArcade()
    }
  }
  private row(art: HTMLCanvasElement, name: string, info: string, action?: () => void, parent=this.content) {
    const row = element(action ? 'button' : 'div','','choice')
    const label = element('span',name)
    label.append(element('small',info))
    row.append(this.dialogIcons.copy(art),label)
    if (action) {
      row.onclick = action
      this.choices.push(row as HTMLButtonElement)
      if (this.choices.length <= 9) row.append(element('kbd',String(this.choices.length)))
    }
    parent.append(row)
    return row
  }
  private text(text: string) { this.content.append(element('p',text)) }
  private sub(text: string) { this.content.append(element('h3',text)) }
  private newRun(coop: boolean, swap = false) {
    let eclipse = this.d.eclipse
    let blue=!coop && this.d.hero.blue
    const party: Role[]=[]
    const start = (seed?: number) => {
      this.d = new Dungeon(coop, seed, blue, eclipse,party)
      this.xpGain=0
      this.started = true
      this.checkpoint()
      this.close()
      this.cancel()
      this.sound('start')
    }
    const replay=document.createElement('input')
    replay.type='checkbox'
    const difficulty = element('label','','challenge')
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = eclipse
    checkbox.onchange = () => { eclipse = checkbox.checked }
    difficulty.append(checkbox,element('span','Eclipse · Stronger packs, 60% healing rounded up, short rests and no starting bomb.'))
    const same=element('label','','challenge')
    same.append(replay,element('span',`Replay seed ${this.d.seed}`))
    const draw=()=>{
      const second=party.length===1
      const ended=this.d.phase==='won' || this.d.phase==='lost'
      this.open(second ? 'Skye’s class' : 'Choose a class',!ended)
      const tabs=element('div','','party-tabs')
      for (const [i,title] of ['Blossom','Skye','Local co-op'].entries()) {
        const b=element('button',title)
        b.setAttribute('aria-pressed',String(coop ? i===2 : i===Number(blue)))
        b.onclick=()=>{ party.length=0; coop=i===2; blue=i===1; draw() }
        tabs.append(b)
      }
      this.content.append(tabs)
      if (this.started && this.d.phase!=='won' && this.d.phase!=='lost') this.text('Starting a new run ends your current adventure.')
      if (coop) this.text(second ? `Blossom · ${party[0]}. Now choose for Skye.` : 'Choose for Blossom first, then Skye. Share one keyboard.')
      const choices=element('div','','classes')
      for (const role of roles) {
        const spec=classes[role]
        const choice=this.row(adventurer(blue || second,role),`${role} · ${spec.hp} HP / ${spec.mp} MP`,
          `${spec.tree.map(t=>spells[t[0]].name).join(' + ')}. ${spec.passive}`,()=>{
            party.push(role)
            if (coop && !second) draw()
            else start(replay.checked || !this.started && !swap ? this.d.seed : undefined)
          },choices)
        choice.classList.add('class-choice',role)
      }
      this.content.append(choices)
      this.content.append(difficulty)
      if (this.started) this.content.append(same)
      if (ended) this.row(icons.star,'Back to results','Review the finished adventure.',()=>this.reward())
      this.text('15 floors · One step or action per turn. Death ends the run.')
    }
    draw()
  }
  private itemInfo(item: Item) {
    if (item==='bomb' && this.d.blessings.has('powder')) return 'Hit visible foes and barrels within 5 tiles for 10. Interrupt aimed attacks.'
    const d=this.d
    if (item==='tonic') return `Restore ${d.healing(d.hero.head==='sunhat'?12:9)} HP.`
    if (item==='mana' && d.hero.charm==='flaskRing') return `Refill MP and restore ${d.healing(4)} HP.`
    if (item==='javelin' && d.fighting) {
      const target=d.monsters.filter(m=>d.sees(d.hero.at,m.at)).sort((a,b)=>distance(a.at,d.hero.at)-distance(b.at,d.hero.at))[0]
      if (target) return `${bestiary[target.kind].name} · 10 damage and interrupt.`
    }
    return items[item].info.replace(/(\d+) HP/g,(_,n)=>`${d.healing(Number(n))} HP`)
  }
  private springInfo() {
    return `Moon spring · +${this.d.healing(6)} HP and +3 MP for each standing pony.`
  }
  private skillInfo(p: Hero,s: Spell) {
    const d=this.d,spec=spells[s],up=p.upgrades[s]
    const expanded=up==='downpour' || up==='inferno'
    const extra=up && !expanded && !['thrift','free','reach','refugeLight'].includes(up) ? ' '+upgrades[up][1] : ''
    const info=s==='bloom' ? `Restore ${d.healing(7)} HP to a pony in sight.` :
      s==='rally' ? `Heal all standing ponies for ${d.healing(5)} and clear webs around you.` :
      s==='wild' ? `Extend your flowers and bunnies by 2 rounds and restore ${d.healing(3)} HP.` :
      up==='refugeLight' ? 'Deal hoof damage + 2. Both ponies block 4 per hit. Clear fire and poison under them.' :
      expanded ? spec.info.replace('3×3','5×5') :
      s==='seedling' ? `Grow a flower that heals nearby ponies for ${d.healing((p.path==='Druid'?4:2)+Number(p.talents.includes('nectar')))} each round.` : spec.info
    const wait=isPathSkill(s) ? ` · Every ${recharge(p.level)} rounds` : ''
    return `${d.cost(s,p)} MP${spec.range ? ` · Range ${d.range(s,p)}` : ''}${wait}. ${info}${extra}`
  }
  private forge(p: Hero,skill?: Spell) {
    const d=this.d,index=d.heroes.indexOf(p)
    this.open(`${p.name} · Forge`,false)
    this.row(icons.star,'Back to camp',`${d.coins} coins left.`,()=>this.reward())
    if (skill) {
      this.text(`${spells[skill].name} · Current upgrade: ${upgrades[p.upgrades[skill]!][0]}. Replace for ${retrainPrice} coins.`)
      for (const up of branches(skill)) if (up!==p.upgrades[skill]) {
        this.row(icons[skill],upgrades[up][0],upgrades[up][1],()=>{
          this.perform(['retrain',index,skill,up],'star')
          this.forge(p)
        })
      }
      return
    }
    if (d.purchased) this.text('The party bought gear at this camp. New stock next floor.')
    else {
      this.sub('Buy one item for the party')
      for (const id of d.stock(p)) {
        const spec=gear[id],old=p[spec.slot]
        this.row(icons[id],`${spec.name} · ${gearPrice(id)} coins`,`${rarity(id)} ${spec.slot}. ${spec.info} ${old ? `Replaces ${gear[old].name}: ${gear[old].info}` : 'Empty slot.'}`,
          d.coins>=gearPrice(id) ? ()=>{
            this.perform(['buy',index,id],'apple')
            this.forge(p)
          } : undefined)
      }
    }
    this.sub(`Change an upgrade · ${retrainPrice} coins`)
    const q=pathSkill(p)
    const skills=(q ? [...p.skills,q] : p.skills).filter(s=>p.upgrades[s] && branches(s).length>1)
    if (!skills.length) this.text('Upgrade a skill with multiple options to change it here.')
    for (const s of skills) this.row(icons[s],spells[s].name,`Current: ${upgrades[p.upgrades[s]!][0]}`,
      d.coins>=retrainPrice ? ()=>this.forge(p,s) : undefined)
  }
  private reward() {
    const d = this.d
    const pupil=d.heroes[d.pupil]
    if (d.phase==='event') {
      const curse=d.event==='curse'
      this.open(curse?'Cursed shrine':'Trial of stars',false)
      this.row(icons.chest,curse?'Sacrifice 5 HP':'Face the pack',curse ? `Choose legendary gear. ${d.hero.name} has ${d.hero.hp} HP.` :
        'Defeat the archer and wolves for a legendary chest here.',!curse || d.hero.hp>5 ? ()=>this.perform(['choose',0],'star') : undefined)
      this.row(icons.feather,'Leave','Continue without taking the risk.',()=>this.perform(['choose',1],'step'))
      return
    }
    if (d.phase==='path' || d.phase==='mutation' || d.phase==='perk') {
      this.open(`${pupil.name} · Level ${pupil.level}`,false)
      if (d.phase==='perk') {
        this.text(`Choose a ${pupil.role} perk. Your Q skill now recharges in 4 rounds.`)
        perks[pupil.role].forEach(([,name,info,icon],i)=>this.row(icons[icon],name,info,()=>this.perform(['choose',i],'star')))
      } else if (d.phase==='path') {
        this.text('Choose a path. Cast with Q in battle. Upgrade at level 8.')
        classes[pupil.role].paths.forEach((path,i)=>{
          const s=pathSkills[path]
          this.row(icons[s],`${path} · ${spells[s].name}`,`${paths[path]} Q: ${this.skillInfo(pupil,s)}`,()=>this.perform(['choose',i],'star'))
        })
      } else {
        this.text('Choose a mutation. It lasts this run and uses no skill slot.')
        d.mutationChoices.forEach((id,i)=>this.row(icons.star,mutations[id][0],mutations[id][1],()=>this.perform(['choose',i],'star')))
      }
      return
    }
    if (d.phase==='learn' || d.phase==='upgrade' || d.phase==='mastery') {
      const p=d.heroes[d.pupil]
      this.open(d.phase==='learn' ? `${p.name} · Level ${p.level}!` : `Upgrade ${spells[d.lessons[0].spell].name}`,false)
      if (d.phase==='learn') {
        this.text(growthInfo(p.role))
        this.skillTree(p,true)
        if (!d.lessons.length && !availableTalents(p).length) this.row(icons.star,'Continue','All skills learned.',()=>this.perform(['choose',0],'star'))
      } else {
        if (d.phase==='mastery') this.text(`${p.name} · Q · ${this.skillInfo(p,d.lessons[0].spell)}`)
        d.lessons.forEach(({spell,upgrade},i)=>{
          if (upgrade) this.row(icons[spell],upgrades[upgrade][0],upgrades[upgrade][1],()=>this.perform(['choose',i],'star'))
        })
        if (d.phase==='upgrade') this.row(icons.star,'Back to skills','Choose a different skill or upgrade.',()=>this.perform(['reconsider'],'step'))
      }
      return
    }
    if (d.phase==='shop') {
      this.open('Moon market',false)
      this.text(`${d.coins} coins · One visit only.`)
      for (const [i,item] of d.market.entries()) {
        this.row(icons[item],`${items[item].name} · ${prices[item]} coins`,`${d.bag[item]}/${supplyLimit} packed. ${this.itemInfo(item)}`,
          d.coins>=prices[item] && d.bag[item]<supplyLimit ? ()=>this.perform(['choose',i],'apple') : undefined)
      }
      this.row(icons.bag,'Leave','Return to the dungeon.',()=>this.perform(['choose',d.market.length],'step'))
      return
    }
    const portrait=(p: Hero)=>adventurer(p.blue,p.role,d.phase==='lost' || d.phase==='blessing',p)
    const showScene=()=>{
      const scene = element('div','','scene ' + d.phase)
      const star = d.phase==='blessing' ? campfire : icons[d.phase === 'chest' ? 'chest' : d.phase === 'lost' ? 'heart' : 'star']
      scene.append(this.dialogIcons.copy(portrait(d.hero)),this.dialogIcons.copy(star))
      if (d.coop) scene.append(this.dialogIcons.copy(portrait(d.heroes[1-d.active])))
      this.content.append(scene)
    }
    if (d.phase === 'chest') {
      this.open('Treasure!',false)
      showScene()
      this.text(d.coop ? 'Pick gear for either pony.' : 'Replaced gear goes into your bag.')
      d.offers.forEach((id,i) => {
        const spec = gear[id], old = d.hero[spec.slot]
        const info=`${rarity(id)} · ${spec.slot}. ${spec.info}`
        if (!d.coop) {
          this.row(icons[id],spec.name,`${info} ${old ? `Replaces ${gear[old].name}: ${gear[old].info}` : 'Empty slot.'}`,
            () => this.perform(['choose',i],'apple'))
          return
        }
        this.row(icons[id],spec.name,info)
        const recipients=element('div','','recipients')
        for (const p of [d.hero,d.heroes[1-d.active]]) {
          const equipped=p[spec.slot]
          const b=element('button',p.name,p.blue?'skye':'blossom')
          b.disabled=equipped===id || p!==d.hero && !d.canGive(i)
          b.append(element('small',equipped===id ? 'Already equipped' : b.disabled ? 'Other class' :
            equipped ? `Replaces ${gear[equipped].name}` : 'Empty slot'))
          if (equipped) b.title=gear[equipped].info
          b.onclick=()=>this.perform(p===d.hero ? ['choose',i] : ['give',i],'apple')
          this.choices.push(b)
          if (!b.disabled) b.append(element('kbd',String(this.choices.length)))
          recipients.append(b)
        }
        this.content.append(recipients)
      })
      const alt=d.chestSupply
      this.row(icons[alt],`Keep gear · Take ${items[alt].name}`,d.bag[alt]>=supplyLimit ? 'Full stack. Take two coins.' : this.itemInfo(alt),() => this.perform(['choose',2],'berry'))
    } else if (d.phase === 'blessing') {
      this.open(`Camp · Floor ${d.floor} clear!`,false)
      showScene()
      this.text(`Next: ${floors[d.floor]}. Everyone recovers ${d.campHeal} HP and all MP.`)
      for (const p of d.heroes) this.row(portrait(p),`${p.name} · Forge · ${d.coins} coins`,'Buy gear or change an upgrade.',()=>this.forge(p))
      this.sub('Choose a blessing to depart')
      d.choices.forEach((id,i) => this.row(icons[id],gifts[id].name,gifts[id].info,() => this.perform(['choose',i],'star')))
    } else {
      this.open(d.phase === 'won' ? 'Stars restored!' : 'Run over',false)
      showScene()
      this.text(d.phase === 'won' ? 'The Dream Eater is gone. Starlight returns to the valley!' : d.coop ? 'Your ponies need a rest.' : `${d.hero.name} needs a rest.`)
      this.text(`Floor ${d.floor} · ${d.kills} defeated · ${d.round} rounds · Seed ${d.seed}`)
      this.text(d.heroes.map(h=>`${h.name} · ${h.path ?? h.role} Lv ${h.level}`).join('  /  '))
      const again = (seed?: number) => {
        this.d = new Dungeon(d.coop,seed,d.hero.blue,d.eclipse,d.heroes.map(p=>p.role))
        this.xpGain=0
        this.started = true
        this.checkpoint()
        this.close()
        this.cancel()
        this.sound('start')
      }
      this.row(icons.star,'New adventure','Choose a class and explore a new dungeon.',() => this.newRun(d.coop))
      this.row(icons.key,'Try again','Replay the same seed.',() => again(d.seed))
      this.row(icons.heart,'Return to arcade','Go back to the mazes.',()=>{
        this.started=false
        this.d=new Dungeon()
        this.xpGain=0
        this.dismiss()
      })
    }
  }
  private intentions() {
    const d=this.d
    this.cancel()
    this.open('Turn order')
    this.text(`${d.objective}. Forecast if all remaining ponies pass now:`)
    const {predictions,health,mana}=d.forecast()
    const result=element('div','','forecast')
    d.heroes.forEach((p,i)=>{
      const mp=mana[i]!==p.mp ? ` · ${p.mp} → ${mana[i]} MP` : ''
      if (p.hp) result.append(element('div',`${p.name} · ${p.hp} → ${health[i] ? health[i]+' HP' : 'Down!'}${mp}`,health[i]<p.hp || mana[i]<p.mp?'danger':''))
    })
    this.content.append(result)
    const order=[d.hero,...d.heroes.filter(h=>h!==d.hero && !d.hasActed(h) && h.hp)]
    for (const p of order) this.row(adventurer(p.blue,p.role,false,p),p.name,p===d.hero ? 'Acting now. One step or action.' : 'Acts before the monsters.')
    this.sub('Enemy phase')
    for (const m of d.monsters) if (d.visible.has(m.at)) {
      const spec=bestiary[m.kind]
      const intent=(d.isEclipseCaster(m)?'Eclipse caster. ':'')+(predictions.get(m) ?? spec.info)
      this.row(beasts[m.kind],`${m.elite ?? (m.boss?'Guardian':'')} ${spec.name}`,`${m.hp} HP · ${m.damage} damage · ${killXP(m)} XP · ${intent}`)
    }
    this.text('Arrows then travel three tiles. Fire, poison, summons and healing resolve last.')
    if (d.eclipseTiles.size) this.text(`Eclipse hits violet tiles for ${d.eclipseDamage} after arrows. Defeat the caster to cancel it.`)
    if (d.rifts.size) this.text('A wolf emerges from each open orange rift after the monsters act. Step on a rift to seal it and restore 2 MP to each pony.')
  }
  private map() {
    this.cancel()
    this.open('Explored map')
    const map=element('canvas','','full-map')
    const d=this.d
    const locate=mapView(d,map,true)
    const hint=element('p',d.guideSigns.size ? `Follow gold arrows to the ${d.guideName}.` : 'Click an explored path or treasure.')
    map.onclick=e=>{
      const id=locate(e)
      const dest=d.travelTarget(id)
      if (!d.route(dest).length) {
        hint.textContent=!d.explored.has(id) ? 'Unexplored.' : id===d.hero.at ? 'You are here.' :
          id===d.exit ? 'Explore a path to the gate first.' : 'Choose a clear path.'
        return
      }
      this.close()
      this.travel(id)
    }
    this.content.append(map,hint)
    const destinations=element('div','','destinations')
    const add=(at:number,art:HTMLCanvasElement,label:string,guided=false,sign?:number)=>{
      const route=d.route(at)
      if (!route.length) return
      const b=element('button',label,guided?'guided':'')
      b.classList.toggle('risky',sign!==undefined && !!d.signs.get(sign)?.risk)
      b.onpointerenter=b.onfocus=()=>mapView(d,map,true,route)
      b.onpointerleave=b.onblur=()=>mapView(d,map,true)
      b.prepend(this.dialogIcons.copy(art))
      b.onclick=()=>{
        this.close()
        if (sign!==undefined) this.travel(sign)
        else this.select(at)
      }
      this.choices.push(b)
      destinations.append(b)
    }
    if (d.hasKey) add(d.exit,icons.star,'Star gate')
    if (d.guardianSight!==undefined && d.boss) add(d.guardianSight,beasts[d.boss],bestiary[d.boss].name)
    for (const route of d.passages().slice(0,4)) {
      const art=route.guardian ? beasts[route.guardian] : route.prize ? treasures[route.prize] : icons.compass
      add(route.at,art,`→ ${route.label}`,route.guided,route.sign)
    }
    if (d.explored.has(d.crack)) add(d.crack,icons.spark,'Cracked wall')
    for (const [at,item] of d.loot) if (d.explored.has(at)) {
      const label=things[item]?.split(' · ')[0] ?? (item==='spring'?'Moon spring':items[item as Item].name)
      add(at,treasures[item],label)
    }
    this.content.append(destinations)
    this.text('White: you · Blue: friend · Red: foe · Orange: nest')
  }
  private skills() {
    this.cancel()
    const d=this.d,p=d.hero
    this.open(`${p.name} · ${p.role}`)
    this.text(`Level ${p.level} · ${p.xp}/${xpNeeded(p)} XP · ${p.mp} MP. ${classes[p.role].passive}`)
    this.pathInfo(p)
    this.text(attributes.map((name,i)=>`${name} ${p.stats[i]}`).join(' · '))
    this.text(`Each level: ${growthInfo(p.role)}`)
    if (p.mutations.length) {
      const list=element('details','','mutations')
      list.append(element('summary',`Mutations · ${p.mutations.length}`))
      for (const id of p.mutations) list.append(element('p',mutations[id].join(' · ')))
      this.content.append(list)
    }
    const profile=element('div','','profile')
    profile.append(...this.content.querySelectorAll(':scope > :not(.dismiss)'))
    this.content.append(profile)
    this.skillTree(p,false)
  }
  private pathInfo(p:Hero) {
    const s=pathSkill(p)
    if (!p.path || !s) {
      this.text(`Level 5: ${classes[p.role].paths.join(' or ')}. Unlock a battle skill on Q.`)
      return
    }
    this.text(`${p.path} · ${paths[p.path]}`)
    const up=p.upgrades[s]
    this.row(icons[s],`Q · ${spells[s].name}${up ? ` · ${upgrades[up][0]}` : ' · Upgrade at Lv 8'}`,this.skillInfo(p,s))
    const perk=perks[p.role].find(([id])=>id===p.perk)
    if (perk) this.row(icons[perk[3]],perk[1],perk[2])
  }
  private skillTree(p: Hero,learning: boolean) {
    const d=this.d
    const panel=element('div','','skill-tree'),detail=element('div','','skill-detail')
    const illustration=new IconPool()
    const illustrate=(art:HTMLCanvasElement)=>{
      if (!learning) return
      illustration.reset()
      detail.prepend(illustration.copy(art))
    }
    const nodes=tree(p.role)
    const lesson=(s: Spell)=>learning ? d.lessons.findIndex(l=>l.spell===s) : -1
    const inspect=(s: Spell)=>{
      const {level,parent}=nodes.find(n=>n.spell===s)!
      const equipped=p.skills.indexOf(s),up=p.upgrades[s]
      const status=equipped>=0 ? `Key ${(equipped+1)%10}` :
        !p.skills.includes(parent) ? `Needs ${spells[parent].name}` : p.level<level ? `Lv ${level}` : 'Ready'
      const upgradesLabel=element('small',up ? `Upgrade: ${upgrades[up][0]}` : `Upgrades: ${branches(s).map(k=>upgrades[k][0]).join(' / ')}`)
      upgradesLabel.title=(up?[up]:branches(s)).map(k=>upgrades[k].join(' · ')).join('\n')
      detail.replaceChildren(element('strong',`${spells[s].name} · ${status}`),element('p',this.skillInfo(p,s)),upgradesLabel)
      illustrate(icons[s])
      const i=lesson(s)
      if (i>=0) {
        const choose=element('button',`${p.skills.includes(s)?'Upgrade':'Learn'} ${spells[s].name}`)
        choose.onclick=()=>this.perform(['choose',i],'star')
        detail.append(choose)
      }
      for (const b of panel.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.spell===s))
    }
    for (const track of classes[p.role].tree) {
      const group=element('div','','track')
      for (const s of track) {
        const index=p.skills.indexOf(s)
        const b=element('button','',index>=0?'equipped':'locked')
        b.dataset.spell=s
        const available=lesson(s)>=0
        b.classList.toggle('available',available)
        const label=available ? index>=0?'Upgrade':'Learn' : index>=0 ? `Key ${(index+1)%10}` : `Lv ${nodes.find(n=>n.spell===s)!.level}`
        b.append(this.dialogIcons.copy(icons[s]),element('span',spells[s].name),element('small',label))
        b.onclick=()=>{
          inspect(s)
          detail.scrollIntoView({block:'nearest'})
        }
        group.append(b)
      }
      panel.append(group)
    }
    const tabs=element('div','','lesson-heading'), talentPanel=element('div','','talent-tree')
    const talentNodes=talents(p.role), options=learning ? availableTalents(p) : []
    const inactive=inactiveTalents(talentNodes.map(n=>n.id),p.skills)
    const skills=element('button','Skills'),passives=element('button',learning ? `Talents · ${options.length}` : 'Talents')
    tabs.append(skills,passives)
    const showTalent=(node:typeof talentNodes[number])=>{
      const parent=talentNodes.find(n=>n.id===node.parent)
      const status=p.talents.includes(node.id) ? 'Learned' :
        node.excludes && p.talents.includes(node.excludes) ? 'Other path chosen' :
        parent && !p.talents.includes(parent.id) ? `Needs ${parent.name}` : p.level<node.level ? `Lv ${node.level}` : 'Ready'
      detail.replaceChildren(element('strong',`${node.name} · ${status}`),element('p',node.info),
        element('small',node.excludes ? 'Passive · Choose only one final talent.' : 'Passive · Uses no slot.'))
      illustrate(icons[node.icon])
      if (inactive.includes(node.id)) {
        const needed=talentSkills[node.id]!.map(s=>spells[s].name).join(' or ')
        detail.append(element('div',`Needs ${needed}.`,'inactive-talent'))
      }
      if (options.some(n=>n.id===node.id)) {
        const choose=element('button',`Learn ${node.name}`)
        choose.onclick=()=>this.perform(['talent',node.id],'star')
        detail.append(choose)
      }
      for (const b of talentPanel.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.talent===node.id))
    }
    for (const node of talentNodes) {
      const known=p.talents.includes(node.id), available=options.some(n=>n.id===node.id)
      const b=element('button','',known ? 'equipped' : available ? 'available' : 'locked')
      b.dataset.talent=node.id
      const excluded=node.excludes && p.talents.includes(node.excludes)
      b.append(this.dialogIcons.copy(icons[node.icon]),element('span',node.name),
        element('small',known ? inactive.includes(node.id)?'Paused':'✓' : excluded ? 'Closed' : available ? 'Learn' : `Lv ${node.level}`))
      b.onclick=()=>{ showTalent(node); detail.scrollIntoView({block:'nearest'}) }
      talentPanel.append(b)
    }
    const select=(isTalent:boolean)=>{
      skills.setAttribute('aria-pressed',String(!isTalent))
      passives.setAttribute('aria-pressed',String(isTalent))
      if (isTalent) showTalent(options[0] ?? talentNodes[0])
      else inspect(learning && d.lessons.length ? d.lessons[0].spell : p.skills[0])
      panel.hidden=isTalent
      talentPanel.hidden=!isTalent
    }
    skills.onclick=()=>select(false)
    passives.onclick=()=>select(true)
    select(learning && !d.lessons.length && options.length>0)
    // Known skills always keep the same number as on the toolbar.
    const ordered=[0,5,1,2,6,7,3,4,8,9].map(i=>nodes[i].spell)
    const shortcuts=[...p.skills,...ordered.filter(s=>!p.skills.includes(s))]
    for (const group of [panel,talentPanel]) group.querySelectorAll('button').forEach((b,i)=>{
      const index=b.dataset.spell ? shortcuts.indexOf(b.dataset.spell as Spell) : i
      b.dataset.key=String((index+1)%10)
      b.append(element('kbd',b.dataset.key))
    })
    tabs.append(element('span','T · Switch','tree-hint'))
    const book=element('div','',learning?'lessons':'abilities')
    book.append(tabs,panel,talentPanel,detail)
    this.content.append(book)
  }
  private inventory(tab='Items') {
    this.cancel()
    const d=this.d, p=d.hero
    this.open('Saddlebags')
    const tabs=element('div','','lesson-heading help-tabs')
    for (const name of ['Items','Gear','Blessings']) {
      const b=element('button',name)
      b.setAttribute('aria-pressed',String(tab===name))
      b.onclick=()=>this.inventory(name)
      tabs.append(b)
    }
    this.content.append(tabs)
    if (tab==='Blessings') {
      if (!d.blessings.size) this.text('Choose a shared blessing at the end of each floor.')
      for (const id of d.blessings) this.row(icons[id],gifts[id].name,gifts[id].info)
      return
    }
    this.text(`${p.name} · ${d.coins} coins · ${tab==='Items' ? 'Use an item' : 'Change gear'} for one turn.`)
    if (tab==='Items') {
      const carried=(Object.keys(items) as Item[]).filter(item=>d.bag[item])
      if (!carried.length) this.text('No supplies. Find more in rooms, chests and markets.')
      for (const item of carried) {
        const usable=d.canUse(item)
        this.row(icons[item],`${items[item].name} ×${d.bag[item]}`,this.itemInfo(item),usable ? () => this.perform(['use',item],'berry') : undefined)
      }
      return
    }
    this.sub('Equipped')
    const empty=[]
    for (const slot of slots) {
      const id = p[slot]
      if (id) this.row(icons[id],gear[id].name,`${rarity(id)} · ${slot}. ${gear[id].info}`)
      else empty.push(slot)
    }
    if (empty.length) this.text(`Empty: ${empty.join(', ')}.`)
    if (d.spare.length) this.sub('Spare gear')
    d.spare.forEach((id,i) => {
      const spec=gear[id], old=p[spec.slot], wearable=d.canWear(p,id)
      const change=!wearable ? old===id ? 'Already equipped.' : 'Other class.' :
        old ? `Replaces ${gear[old].name}: ${gear[old].info}` : 'Empty slot.'
      this.row(icons[id],spec.name,`${rarity(id)} · ${spec.slot}. ${spec.info} ${change}`,
        wearable ? () => this.perform(['equip',i],'apple') : undefined)
    })
  }
  private history() {
    this.open('Adventure log')
    this.text(`Seed ${this.d.seed} · ${this.d.kills} monsters defeated`)
    for (const line of this.d.log) this.text(line)
  }
  private help(tab='Play') {
    const d=this.d,p=d.hero
    this.open('Starfall Keep')
    const tabs=element('div','','lesson-heading help-tabs')
    for (const name of ['Play','Skills','Foes','Loot']) {
      const b=element('button',name)
      b.setAttribute('aria-pressed',String(tab===name))
      b.onclick=()=>this.help(name)
      tabs.append(b)
    }
    this.content.append(tabs)
    if (tab==='Play') {
      this.row(d.boss && !d.hasKey ? beasts[d.boss] : icons.key,d.objective,
        'Click to move or use WASD / arrows. Open the map (V) to revisit a room. Follow gold arrows.')
      this.row(icons.rose,'One turn','Step, strike, cast or use an item. Walk into a foe to hit and recover MP. Each step advances the world.')
      this.row(icons.star,`Critical hit in ${d.critIn()}`,'Direct hits count down to a 50% stronger hit. Sneak attacks trigger critical effects and keep the count.')
      this.row(icons.guard,'Dodge or guard','Leave red tiles. Amber 2 gives an extra round. Stripes show HP and MP at risk. Press T for details.')
      this.row(icons.feather,'Dodge',`When ready, your next battle step blocks ${p.mutations.includes('tiny')?5:2} and avoids free hits. Recharges in ${d.dodgeDelay()} rounds.`)
      if (d.coop) this.row(adventurer(!p.blue,d.heroes[1-d.active].role),'Together',
        'Each pony acts once before enemies. E switches leaders outside battle. Bump your friend to swap or revive once per floor. Hit the same foe for +2.')
      this.text('Space: guard · F: overwatch · E: pass · B: bag · L: log · R: new run')
      this.text('Hover over a tile to inspect it. Beat floor 15 to win. If the party falls, the run ends.')
      return
    }
    if (tab==='Skills') {
      this.row(adventurer(p.blue,p.role),p.path ?? p.role,classes[p.role].passive)
      this.pathInfo(p)
      p.skills.forEach((s,i)=>this.row(icons[s],`${(i+1)%10} · ${spells[s].name}`,this.skillInfo(p,s)))
      this.text('Click a lit tile or use arrows and Enter. Keys: 1–9, 0, Q. Esc or right-click cancels. Self skills fire at once.')
      this.text('While aiming, stripes include the spell cost and enemy attacks.'+(d.coop?' The forecast assumes your partner passes.':''))
      this.text('Gold means a combo is ready. Numbered skills also work while exploring. Q is for combat. Each cast advances time.')
      this.sub('Level up')
      this.text('K opens your tree. Learn a skill, upgrade or talent. Every 3 levels choose a mutation. Upgrade Q at level 8. Choose a class perk at 11. Q recharges faster at 11 and 14.')
      this.text(`Automatic growth: ${growthInfo(p.role)}. In the tree, press T to switch tabs. Pick a number and press Enter to confirm.`)
      return
    }
    if (tab==='Foes') {
      const visible=new Set(d.monsters.filter(m=>d.visible.has(m.at)).map(m=>m.kind))
      if (d.eclipse) this.text('Dodge the violet X or defeat the moon-marked caster. Elites brace after an interrupt.')
      if (d.coop) this.text(`From floor ${d.eclipse?4:6}, step on orange rifts to stop wolves and restore 2 MP.`)
      this.text('Guardians gain power at half HP. After an interrupt they brace: dodge the next attack. A crown marks an elite. A chest marks a champion.')
      this.text('Hover over a foe to see its marked tiles. Blasts clear flowers and bunnies. Keep them outside the blast.')
      if (d.boss) this.row(beasts[d.boss],guardianMoves[d.boss]!,guardianHints[d.boss]!)
      for (const k of new Set([...visible,...Object.keys(bestiary) as (keyof typeof bestiary)[]])) {
        this.row(beasts[k],bestiary[k].name,bestiary[k].info)
      }
      return
    }
    this.text('Click an arrow to travel. Orange means monsters. Mint marks a quieter path. Look for sparkling cracked walls.')
    this.row(icons.bag,'Saddlebags · B','Carry four of each item. Replaced gear goes in the shared bag. The camp forge sells gear and changes upgrades.')
    for (const k of ['key','chest','spring','shop','shrine','trial','cache','curse','vault'] as const) {
      const [title,info]=(k==='spring' ? this.springInfo() : things[k]).split(' · ')
      this.row(treasures[k],title,info)
    }
    this.sub('Terrain')
    this.text('Bolt conducts through water. Fire spreads across grass and webs. Barrels explode and can set off other barrels. Kick enemies into spikes. Walls and pillars stop arrows.')
  }
}
