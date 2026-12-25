import './quest.css'
import { Dungeon, bestiary, cols, rows, floors, gear, gifts, items, prices, spells, xpNeeded, slots, rarity, distance, supplyLimit, gearPrice, retrainPrice, type Command, type Item, type Spell, type Hero } from './dungeon'
import { branches, upgrades } from './skills'
import { canPounce } from './monsters'
import { classes, roles, paths, tree, mutations, attributes, training, type Role } from './classes'
import { Keep, mapView } from './keep'
import { adventurer, campfire, copyIcon, IconPool, icons, beasts, treasures } from './relics'
import { flag } from './art'
import type { Sound } from './game'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const buttons = (selector: string) => document.querySelectorAll<HTMLButtonElement>(selector)
const saveKey = 'pony-keep-v3'
export type QuestSound = Sound | 'bolt' | 'frost' | 'blink' | 'step' | 'shield'
const directions: Record<string, number> = { w: -cols, a: -1, s: cols, d: 1, ArrowUp: -cols, ArrowLeft: -1, ArrowDown: cols, ArrowRight: 1 }
const things: Record<string, string> = {
  key: 'Star key · Opens the gate for the whole party.',
  chest: 'Treasure chest · Pick one of two pieces of gear.',
  shop: 'Merchant · Trade coins for supplies. Leaves after one visit.',
  shrine: 'Star shrine · +4 XP for each pony.',
  rescue: 'Lost foal · Rescue for 4 XP and a tonic.',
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
  web: 'Web · Stops your movement. Fire clears it.',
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
        else if (action==='dash' || action==='disengage') this.perform([action],'step')
        else if (action === 'guard' || action==='watch') this.perform([action], 'shield')
        else this.aim(this.d.hero.skills[Number(action)-1])
      }
      b.onpointerenter = e => {
        if (e.pointerType === 'mouse') {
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
      if (this.view.cursor !== id) {
        this.note = ''
        if (!this.view.aim || this.d.targets(this.view.aim).includes(id)) this.view.cursor = id
        this.describe()
      }
    }
    canvas.onpointerleave = e => {
      if (e.pointerType !== 'mouse') return
      if (!this.view.aim) this.view.cursor = -1
      this.describe()
    }
    canvas.oncontextmenu = e => { e.preventDefault(); if (!touch) this.cancel() }
    canvas.onclick = e => { if (!inspected) this.select(this.view.locate(e)) }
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
  private message(text: string) {
    this.note = text
    this.pointed = ''
    this.describe()
  }
  private describe() {
    const d = this.d, v = this.view, id = v.cursor
    const m = d.visible.has(id) ? d.monster(id) : undefined, loot = d.loot.get(id), pony = d.pony(id),sign=d.signs.get(id)
    const combo = d.monsters.some(m => d.visible.has(m.at) && m.markedBy && m.markedBy !== d.hero)
    let text = d.fighting ? d.monsters.some(m=>d.threatens(m)) ? 'Leaving melee risks a hit. Disengage first to move safely.' :
      d.hero.stealth ? 'Hidden! Strike for bonus sneak damage. Marked tiles can still hit you.' :
      combo ? 'Hit a foe marked with a gold spark for +2 damage.' :
      `Move and use a bonus first. Your main action ends the turn.` :
      d.hero.stealth ? 'Hidden! Approach a monster and strike for bonus sneak damage.' :
      'Tap a path or hold WASD to explore. You can cast while exploring.'
    if (id>=0 && !d.explored.has(id)) text='Unexplored · Move closer to reveal this area.'
    else if (id===d.crack && id>=0) text='Cracked wall · Walk into it to uncover a secret.'
    else if (id >= 0 && d.tiles.has(id)) {
      if (m) {
        const spec = bestiary[m.kind]
        const hit=distance(id,d.hero.at)===1 ? ` · Strike ~${d.preview(m)}` : ''
        const info=canPounce(d,m)?'Can pounce and hit from 2 tiles away.':spec.info
        text = `${m.boss ? 'Boss · ' : m.elite ? m.elite+' ' : ''}${spec.name} · ${m.hp}/${m.max} HP · ${m.damage} DMG${hit} · ${info}`
      } else if (pony) text = pony.hp ? `${pony.name} · ${pony === d.hero ? 'Ready to act.' : 'Walk into your partner to swap places.'}` :
        pony.rescued ? 'Resting until the next floor.' : 'Step into your friend to revive them with 7 HP.'
      else if (loot) text = loot==='spring' ? this.springInfo() :
        things[loot] || `${items[loot as Item].name} · ${this.itemInfo(loot as Item)}`
      else if (id === d.exit) text = d.hasKey ? 'Gate open! Enter to choose a blessing for the party.' : `Locked gate · ${d.objective}.`
      else if (d.visible.has(id) && d.arrows.some(a=>a.route.slice(0,3).includes(id))) text='Incoming arrow! Move off this line.'
      else if (d.visible.has(id) && d.monsters.some(m => m.warning.includes(id))) text = 'Danger! Move out of the marked area.'
      else if (d.visible.has(id) && d.fields.has(id)) text=things[d.fields.get(id)!.kind]
      else if (d.terrain.has(id)) text=things[d.terrain.get(id)!]
      else if (sign) text=`Passage to ${sign.name} · ${sign.risk?'Monster nest ahead.':'Quieter route.'}`
    }
    if (v.aim) {
      const damage=m && d.preview(m,v.aim)
      const preview = m && damage!==undefined && d.targets(v.aim).includes(id) ? `${bestiary[m.kind].name}: ~${damage} damage` : 'Pick a lit tile'
      text = `${spells[v.aim].name} · ${preview} · Click or Enter to cast. Esc cancels.`
    } else if (d.eclipseTiles.has(id) || id<0 && d.eclipseTiles.has(d.hero.at)) {
      text=`Eclipse · ${d.eclipseDamage} damage after the monsters act. Leave violet tiles or defeat the moon-marked caster.`
    } else if (d.rifts.has(id) || id<0 && d.rifts.size) {
      text='Step on an orange rift to stop a wolf and restore 2 MP to both ponies.'
    }
    $('#inspection').textContent = this.note || this.pointed || text
  }
  private hud() {
    const d = this.d, h = d.hero
    this.hudIcons.reset()
    const icon = (key: keyof typeof icons) => this.hudIcons.copy(icons[key])
    $('#depth').textContent = `${d.eclipse ? 'Eclipse' : 'Starfall Keep'}  •  ${d.floor}/${floors.length}`
    $('#place').textContent = floors[d.floor-1]
    buttons('[data-party]').forEach(b => b.setAttribute('aria-pressed',String((b.dataset.party === 'coop') === d.coop)))
    mapView(d,$<HTMLCanvasElement>('#mini'))
    $('#atlas').classList.toggle('below',Math.floor(h.at/cols)<7)
    $('#atlas').classList.toggle('left',h.at%cols>=cols-9)
    const room=[...d.rooms].find(([at])=>distance(at,h.at)<=5)?.[1]
    $('#turn').replaceChildren(element('span',d.fighting ? `Round ${d.round}` : room ?? 'Explore'),element('span',d.fighting ? `${h.name}’s turn` : `${d.coins} coins`))
    $('#budget').replaceChildren(...(d.fighting ? [
      element('span',`Move ${d.moves}`,d.moves ? '' : 'spent'),
      element('span',d.bonus ? 'Bonus ✓' : 'Bonus –',d.bonus ? '' : 'spent'),
      element('span','Main → End'),
    ] : [element('span',h.stealth ? `Hidden · ${h.stealth}` : 'Free walk'),element('span',`Leader · ${h.name}`)]))
    $('#end-turn').textContent=(d.fighting ? 'Pass' : d.heroes.every(p=>p.hp) && d.coop ? 'Switch pony' : 'Wait')+'  [E]'
    const party = $('#heroes')
    const previous=[...party.querySelectorAll<HTMLElement>('.XP')].map(el=>el.style.width)
    party.classList.toggle('pair',d.coop)
    party.replaceChildren()
    for (const p of d.heroes) {
      const card = element('div','',`hero ${p.blue ? 'blue' : 'pink'} ${h === p ? 'active' : ''}`)
      const face = this.hudIcons.copy(adventurer(p.blue,p.role,!p.hp,p.weapon,p.hp>0 && p.hp*4<=p.max))
      const stats = element('div')
      const status=!p.hp?'Down':p.stealth?`Hidden ${p.stealth}`:p.guard?`Guard ${p.guard}`:p.courage?`Courage ${p.courage}`:p.watch?'Watching':p.role==='Arcane' ? p.element : ''
      stats.append(element('div', `${p.name} · Lv ${p.level}`, 'name'),
        element('div',`${p.path ?? p.role}${status ? ' · '+status : ''}`,'role'))
      for (const [type, value, max] of [['HP',p.hp,p.max], ['MP',p.mp,p.capacity],['XP',p.xp,xpNeeded(p)]] as const) {
        const line = element('div','','meter')
        const bar = element('div','','bar')
        const fill = element('div','',type)
        fill.style.width = `${Math.min(100,value/max*100)}%`
        const from=previous[d.heroes.indexOf(p)]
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
      guard: `Guard · Block ${d.block} per hit. Recover MP in battle. Covers an adjacent friend.`,
      watch: `Overwatch · Hit the first enemy that moves within 5 tiles for ${(d.blessings.has('sentry')?10:5)+Math.floor(h.stats[2]/2)} damage${d.blessings.has('sentry')?' and pin it':''}.`,
      bag: 'Bag · Use an item, change equipment or inspect blessings. (B)',
      skills: 'Skills · View your tree, attributes and mutations. (K)',
      dash: 'Dash · Spend a bonus action to move 3 extra tiles.'+(d.blessings.has('cometBoots')?' Hit adjacent foes for 5.':''),
      disengage: 'Disengage · Avoid opportunity attacks this turn.'+(d.blessings.has('veil')?' Leave a decoy on clear ground.':''),
    }
    buttons('[data-act]').forEach((b,i) => {
      const key = b.dataset.act as keyof typeof descriptions
      const spell = i<4 ? h.skills[i] : undefined
      const quick=key==='dash' || key==='disengage'
      b.hidden=(quick || key==='watch' || key==='guard') && !d.fighting
      b.title = spell ? this.skillInfo(h,spell) : i<4 ? 'Learn another skill at level-up.' : descriptions[key]
      b.setAttribute('aria-pressed',String(!!spell && spell===this.view.aim))
      b.disabled=spell ? !d.affordable(spell) || !(d.isBonus(spell) ? d.bonus : d.main) : i<4 || (quick ? !d.bonus : (key==='guard' || key==='watch') && !d.main)
      b.classList.toggle('dry',b.disabled)
      const title = element('span',spell ? spells[spell].name : i<4 ? 'Empty' : key==='watch' ? 'Overwatch' : key[0].toUpperCase()+key.slice(1))
      const subtitle = spell ? `${d.bloodCost(spell) && h.mutations.includes('blood') ? `${h.mp} MP +${d.bloodCost(spell)} HP` : `${d.cost(spell)} MP`} · ${d.isBonus(spell) ? 'Bonus' : 'Main'}` :
        i<4 ? 'Skill slot' : key==='bag' ? 'Items & gear' : key==='skills' ? h.points ? `+${h.points} points` : `${h.known.length} learned` : quick ? 'Bonus' : 'Main'
      title.append(element('small',subtitle))
      b.replaceChildren(icon(spell ?? (i<4?'star':key==='watch'?'bolt':key==='skills' ? 'wand' : key==='dash' ? 'feather' : key==='disengage' ? 'grace' : key)),title,element('kbd', ['1','2','3','4','␣','F','K','B','Q','X'][i]))
    })
    const danger = d.monsters.some(m => m.warning.some(id=>d.visible.has(id))) || d.arrows.some(a=>a.route.some(id=>d.visible.has(id)))
    const goal = $('#q-goal')
    goal.classList.toggle('danger', danger || !!d.eclipseTiles.size)
    const next=d.heroes.find(p=>p!==h && p.hp && !d.hasActed(p))
    const foes=d.monsters.filter(m=>d.visible.has(m.at))
    const order=next ? `${next.name} → ` : ''
    const intent=foes.map(m=>`${bestiary[m.kind].name}: ${m.warning.length ? m.charge?'charging':'attacking' : m.frozen?'frozen':m.recovering?'recovering':'ready'}`).join(' · ')
    goal.title=d.fighting ? `Turn order and forecast (T) · ${intent}` : 'Open the explored map'
    goal.replaceChildren(d.boss && !d.hasKey ? this.hudIcons.copy(beasts[d.boss]) : icon(d.hasKey ? 'star' : 'key'),
      element('span',d.eclipseTiles.size ? 'Dodge violet tiles!' : danger ? 'Dodge red tiles!' : d.rifts.size ? 'Seal orange rifts!' : d.fighting ? `Next: ${order}${foes.length} ${foes.length===1?'foe':'foes'}` : d.objective))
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
  private aim(s: Spell) {
    if (this.view.aim === s) { this.cancel(); return }
    this.cancel()
    if (!(this.d.isBonus(s) ? this.d.bonus : this.d.main)) { this.message('Bonus spent. Move or take a main action.'); return }
    if (!this.d.affordable(s)) { this.message('Need more MP. Guard or hit a foe with your hooves.'); return }
    if (spells[s].target==='self') { this.perform(['cast',s,this.d.hero.at],'shield'); return }
    const first = this.d.targets(s)[0]
    if (first === undefined) { this.message(`No target within ${this.d.range(s)} steps. Try moving closer.`); return }
    this.view.aim = s
    this.view.cursor = first
    this.hud()
  }
  private select(id: number) {
    const d = this.d, aim = this.view.aim
    if (aim) {
      if (!d.targets(aim).includes(id)) { this.message('Choose a lit tile, or tap the spell again to cancel.'); return }
      this.perform(['cast',aim,id],aim==='bolt' || aim==='blink' || aim==='frost' ? aim : 'trick')
    } else {
      const target = d.route(id).at(-1)
      if (target === undefined) {
        this.message(id === d.hero.at ? d.fighting ? 'A main action ends your turn. Press E to pass.' : d.objective : !d.moves ? 'Movement spent. Dash or take a main action.' : 'Choose a clear path in the explored area.')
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
      if ((key === 'Escape' || key === 'b') && this.canClose) this.dismiss()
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
    else if (key==='t' && d.fighting) this.intentions()
    else if (key==='v') this.map()
    else if (key==='q' || key==='x') this.perform([key==='q' ? 'dash':'disengage'],'step')
    else if (/^[1234]$/.test(key)) {
      const s=d.hero.skills[Number(key)-1]
      if (s) this.aim(s)
    }
    else if (key === 'Space') this.perform(['guard'],'shield')
    else if (key === 'f' && d.fighting) this.perform(['watch'],'shield')
    else if (key === 'Enter' && v.aim) this.select(v.cursor)
    else if (directions[key]) {
      if (v.aim) {
        const targets = d.targets(v.aim), delta = directions[key]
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
  private row(art: HTMLCanvasElement, name: string, info: string, action?: () => void) {
    const row = element(action ? 'button' : 'div','','choice')
    const label = element('span',name)
    label.append(element('small',info))
    row.append(this.dialogIcons.copy(art),label)
    if (action) {
      row.onclick = action
      this.choices.push(row as HTMLButtonElement)
      if (this.choices.length <= 9) row.append(element('kbd',String(this.choices.length)))
    }
    this.content.append(row)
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
      if (coop) this.text(second ? `Blossom · ${party[0]}. Now choose for Skye.` : 'Choose for Blossom first, then Skye. Share one device.')
      for (const role of roles) {
        const spec=classes[role]
        this.row(adventurer(blue || second,role),`${role} · ${spec.hp} HP / ${spec.mp} MP`,
          `${spec.tree.map(t=>spells[t[0]].name).join(' + ')}. ${spec.passive}`,()=>{
            party.push(role)
            if (coop && !second) draw()
            else start(replay.checked || !this.started && !swap ? this.d.seed : undefined)
          })
        this.content.lastElementChild!.classList.add('class-choice',role)
      }
      this.content.append(difficulty)
      if (this.started) this.content.append(same)
      if (ended) this.row(icons.star,'Back to results','Review the finished adventure.',()=>this.reward())
      this.text('15 floors · Move and use a bonus before your main action. Death ends the run.')
    }
    draw()
  }
  private itemInfo(item: Item) {
    if (item==='bomb' && this.d.blessings.has('powder')) return 'Hit visible foes and barrels within 5 tiles for 10. Interrupt aimed attacks.'
    return item==='tonic' ? `Restore ${this.d.healing(9)} HP to the active pony.` : items[item].info
  }
  private springInfo() {
    return `Moon spring · +${this.d.healing(6)} HP and +3 MP for each standing pony.`
  }
  private skillInfo(p: Hero,s: Spell) {
    const d=this.d,spec=spells[s],up=p.upgrades[s]
    const extra=up && ['inferno','scorch','twin'].includes(up) ? ' '+upgrades[up][1] : ''
    const info=s==='bloom' ? `Restore ${d.healing(7)} HP to a pony in sight.` :
      s==='rally' ? `Heal all standing ponies for ${d.healing(5)} and clear webs around you.` :
      s==='wild' ? `Extend your flowers and bunnies by 2 rounds and restore ${d.healing(3)} HP.` :
      s==='seedling' ? `Grow a flower that heals nearby ponies for ${d.healing(p.path==='Druid'?4:2)} each round.` : spec.info
    return `${d.isBonus(s,p) ? 'Bonus':'Main'} · ${d.cost(s,p)} MP${spec.range ? ` · Range ${d.range(s,p)}` : ''}. ${info}${extra}`
  }
  private train(p: Hero) {
    const d=this.d
    const panel=element('div','','attributes')
    this.text(`Attributes · ${p.points} point${p.points===1?'':'s'} available${p.points && !d.fighting ? ' · Tap to spend' : ''}`)
    attributes.forEach((name,i)=>{
      const b=element('button',`${name} ${p.stats[i]}`)
      b.append(element('small',training[i]))
      b.disabled=!p.points || d.phase==='play' && d.fighting
      b.onclick=()=>{
        this.perform(['train',d.heroes.indexOf(p),i],'star')
        if (d.phase==='play') this.skills()
        else if (d.phase==='blessing') this.loadout(p)
      }
      panel.append(b)
    })
    this.content.append(panel)
  }
  private forge(p: Hero,skill?: Spell) {
    const d=this.d,index=d.heroes.indexOf(p)
    this.open(`${p.name} · Forge`,false)
    this.row(icons.star,'Back to camp',`${d.coins} coins left.`,()=>this.loadout(p))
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
    const skills=p.known.filter(s=>p.upgrades[s] && branches(s).length>1)
    if (!skills.length) this.text('Upgrade a skill with multiple options to change it here.')
    for (const s of skills) this.row(icons[s],spells[s].name,`Current: ${upgrades[p.upgrades[s]!][0]}`,
      d.coins>=retrainPrice ? ()=>this.forge(p,s) : undefined)
  }
  private loadout(p: Hero,chosen?: Spell) {
    const d=this.d
    this.open(`${p.name} · Camp`,false)
    if (!chosen) {
      this.row(icons.star,'Back to camp','Finish preparations and choose a blessing.',()=>this.reward())
      this.sub('Reserve')
      if (p.skills.length===p.known.length) this.text('Your next replaced skill will appear here.')
      for (const s of p.known) if (!p.skills.includes(s)) this.row(icons[s],`Equip ${spells[s].name}`,this.skillInfo(p,s),()=>this.loadout(p,s))
      this.row(icons.hammer,`Forge · ${d.coins} coins`,'Buy gear or change a skill upgrade.',()=>this.forge(p))
      this.train(p)
      this.sub('Equipped')
      p.skills.forEach((s,i)=>this.row(icons[s],`${i+1} · ${spells[s].name}`,this.skillInfo(p,s)))
      return
    }
    this.row(icons[chosen],spells[chosen].name,this.skillInfo(p,chosen))
    this.text('Choose a slot. The previous skill keeps its upgrade in reserve.')
    p.skills.forEach((s,i)=>this.row(icons[s],`Replace ${spells[s].name}`,this.skillInfo(p,s),()=>{
      this.perform(['slot',d.heroes.indexOf(p),i,chosen],'star')
      this.loadout(p)
    }))
    this.row(icons.bag,'Cancel','Keep your current skills.',()=>this.loadout(p))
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
    if (d.phase==='replace') {
      const skill=d.lessons[0].spell
      this.open(`Learn ${spells[skill].name}`,false)
      this.row(icons[skill],spells[skill].name,this.skillInfo(pupil,skill))
      this.text('Four slots full. Swap now or save the new skill for camp. Upgrades stay with their skills.')
      pupil.skills.forEach((s,i)=>this.row(icons[s],`Replace ${spells[s].name}`,this.skillInfo(pupil,s),()=>this.perform(['choose',i],'star')))
      this.row(icons.bag,'Save for camp','Keep your four current skills.',()=>this.perform(['choose',4],'star'))
      this.row(icons.star,'Back to skills','Choose a different skill or upgrade.',()=>this.perform(['reconsider'],'step'))
      return
    }
    if (d.phase==='path' || d.phase==='mutation') {
      this.open(`${pupil.name} · Level ${pupil.level}`,false)
      if (d.phase==='path') {
        this.text('Choose a specialization for the rest of this run. Both skill branches remain open.')
        classes[pupil.role].paths.forEach((path,i)=>this.row(adventurer(pupil.blue,pupil.role),path,paths[path],()=>this.perform(['choose',i],'star')))
      } else {
        this.text('Choose a mutation. It lasts this run and uses no skill slot.')
        d.mutationChoices.forEach((id,i)=>this.row(icons.star,mutations[id][0],mutations[id][1],()=>this.perform(['choose',i],'star')))
      }
      return
    }
    if (d.phase==='learn' || d.phase==='upgrade') {
      const p=d.heroes[d.pupil]
      this.open(d.phase==='learn' ? `${p.name} · Level ${p.level}!` : `Upgrade ${spells[d.lessons[0].spell].name}`,false)
      if (d.phase==='learn') {
        this.text(`${p.role} · XP ${p.xp}/${xpNeeded(p)} · Recovered up to 2 MP.`)
        this.train(p)
        const switcher=element('div','','lesson-heading')
        const inspect=element('button','Skill tree ›')
        inspect.onclick=()=>{
          this.open(`${p.name} · ${p.role}`,false)
          this.row(icons.star,'Back to level up','Choose from the list or spend attribute points.',()=>this.reward())
          this.text('Select a skill to learn or upgrade it. Each level gives one choice.')
          this.skillTree(p,true)
        }
        switcher.append(element('h3','Choose one'),inspect)
        this.content.append(switcher)
      } else this.text('Choose one improvement for this adventure.')
      d.lessons.forEach(({spell,upgrade},i)=>{
        const spec=spells[spell]
        const known=p.known.includes(spell)
        this.row(icons[spell],upgrade ? upgrades[upgrade][0] : known ? `Upgrade ${spec.name}` : spec.name,
          upgrade ? upgrades[upgrade][1] : known ? branches(spell).map(b=>upgrades[b][0]).join(' · ') : this.skillInfo(p,spell),
          ()=>this.perform(['choose',i],'star'))
      })
      if (d.phase==='learn') this.row(icons.heart,'Extra training','Take one more attribute point instead of a skill.',()=>this.perform(['choose',d.lessons.length],'star'))
      else this.row(icons.star,'Back to skills','Choose a different skill or upgrade.',()=>this.perform(['reconsider'],'step'))
      return
    }
    if (d.phase==='shop') {
      this.open('Moon market',false)
      this.text(`${d.coins} coins · The merchant leaves after this visit.`)
      for (const [i,item] of (Object.keys(prices) as Item[]).entries()) {
        this.row(icons[item],`${items[item].name} · ${prices[item]} coins`,`${d.bag[item]}/${supplyLimit} packed. ${this.itemInfo(item)}`,
          d.coins>=prices[item] && d.bag[item]<supplyLimit ? ()=>this.perform(['choose',i],'apple') : undefined)
      }
      this.row(icons.bag,'Leave','Return to the dungeon.',()=>this.perform(['choose',3],'step'))
      return
    }
    const portrait=(p: Hero)=>adventurer(p.blue,p.role,d.phase==='lost' || d.phase==='blessing',p.weapon)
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
      this.text(`Choose for ${d.hero.name}. Replaced gear goes into the saddlebags.`)
      d.offers.forEach((id,i) => {
        const spec = gear[id], old = d.hero[spec.slot]
        this.row(icons[id],spec.name,`${rarity(id)} · ${spec.slot}. ${spec.info} ${old ? `Replaces ${gear[old].name}: ${gear[old].info}` : 'Empty slot.'}`,
          () => this.perform(['choose',i],'apple'))
      })
      this.row(icons.mana,'Keep current gear',d.bag.mana>=supplyLimit ? 'Full stack. Take two coins.' : 'Take a bottle of Moon juice instead.',() => this.perform(['choose',2],'berry'))
    } else if (d.phase === 'blessing') {
      this.open(`Camp · Floor ${d.floor} clear!`,false)
      showScene()
      this.text(`Next: ${floors[d.floor]}. Everyone recovers ${d.campHeal} HP and all MP.`)
      for (const p of d.heroes) this.row(portrait(p),`${p.name} · ${p.path ?? p.role}`,`Skills · ${p.known.length-p.skills.length} in reserve · ${p.points} points · Forge (${d.coins} coins)`,()=>this.loadout(p))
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
    const {predictions,health}=d.forecast()
    const result=element('div','','forecast')
    d.heroes.forEach((p,i)=>{
      if (p.hp) result.append(element('div',`${p.name} · ${p.hp} → ${health[i] ? health[i]+' HP' : 'Down!'}`,health[i]<p.hp?'danger':''))
    })
    this.content.append(result)
    const order=[d.hero,...d.heroes.filter(h=>h!==d.hero && !d.hasActed(h) && h.hp)]
    for (const p of order) this.row(adventurer(p.blue,p.role,false,p.weapon),p.name,p===d.hero ? 'Acting now. Main action ends your turn.' : 'Acts before the monsters.')
    this.sub('Enemy phase')
    for (const m of d.monsters) if (d.visible.has(m.at)) {
      const spec=bestiary[m.kind]
      const intent=(d.isEclipseCaster(m)?'Eclipse caster. ':'')+(predictions.get(m) ?? spec.info)
      this.row(beasts[m.kind],`${m.elite ?? (m.boss?'Guardian':'')} ${spec.name}`,`${m.hp} HP · ${m.damage} damage · ${intent}`)
    }
    this.text('Arrows then travel three tiles. Fire, poison, summons and healing resolve last.')
    if (d.eclipseTiles.size) this.text(`Eclipse hits violet tiles for ${d.eclipseDamage} after arrows. Defeat the caster to cancel it.`)
    if (d.rifts.size) this.text('A wolf emerges from each open orange rift after the monsters act. Step on a rift to seal it and restore 2 MP to each pony.')
  }
  private map() {
    this.cancel()
    this.open('Explored map')
    const map=element('canvas','','full-map')
    mapView(this.d,map)
    map.onclick=e=>{
      const b=map.getBoundingClientRect()
      const id=Math.floor((e.clientX-b.left)*cols/b.width)+cols*Math.floor((e.clientY-b.top)*rows/b.height)
      if (!this.d.route(id).length) return
      this.close()
      this.select(id)
    }
    this.content.append(map)
    this.text('White: you · Blue: friend · Pink: supplies · Gold: key · Mint: gate · Red: monster. Orange arrows point toward monster nests. Mint arrows mark quieter paths.')
    for (const [at,name] of this.d.rooms) if (this.d.explored.has(at)) {
      this.row(icons.compass,name,`Travel toward ${at%cols+1}, ${Math.floor(at/cols)+1}`,()=>{
        this.close()
        this.select(at)
      })
    }
    this.text('Tap an explored tile to travel. You stop for treasure and danger. In combat you can only move as far as your remaining steps allow.')
  }
  private skills() {
    this.cancel()
    const d=this.d,p=d.hero
    this.open(`${p.name} · ${p.role}`)
    this.text(`Level ${p.level} · ${p.xp}/${xpNeeded(p)} XP · ${p.mp} MP. ${classes[p.role].passive}`)
    if (p.path) this.text(`${p.path} · ${paths[p.path]}`)
    else this.text(`Level 5: ${classes[p.role].paths.join(' or ')}.`)
    this.train(p)
    if (p.mutations.length) this.sub('Mutations')
    for (const id of p.mutations) this.text(mutations[id].join(' · '))
    this.sub('Skill tree')
    this.text('Select a skill to inspect it. Learn its parent first. Change your four active skills at camp.')
    this.skillTree(p,false)
  }
  private skillTree(p: Hero,learning: boolean) {
    const d=this.d
    const panel=element('div','','skill-tree'),detail=element('div','','skill-detail')
    const nodes=tree(p.role)
    const lesson=(s: Spell)=>learning ? d.lessons.findIndex(l=>l.spell===s) : -1
    const inspect=(s: Spell)=>{
      const {level,parent}=nodes.find(n=>n.spell===s)!
      const equipped=p.skills.indexOf(s),up=p.upgrades[s]
      const status=equipped>=0 ? `Slot ${equipped+1}` : p.known.includes(s) ? 'Reserve' : `Lv ${level} · Requires ${spells[parent].name}`
      detail.replaceChildren(element('strong',`${spells[s].name} · ${status}`),element('p',this.skillInfo(p,s)),
        element('small',up ? `Upgrade: ${upgrades[up][0]}` : `Upgrades: ${branches(s).map(k=>upgrades[k][0]).join(' / ')}`))
      const i=lesson(s)
      if (i>=0) {
        const choose=element('button',`${p.known.includes(s)?'Upgrade':'Learn'} ${spells[s].name}`)
        choose.onclick=()=>this.perform(['choose',i],'star')
        detail.append(choose)
      }
      for (const b of panel.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.spell===s))
    }
    for (const track of classes[p.role].tree) {
      const group=element('div','','track')
      for (const s of track) {
        const index=p.skills.indexOf(s)
        const b=element('button','',index>=0?'equipped':p.known.includes(s)?'reserve':'locked')
        b.dataset.spell=s
        const available=lesson(s)>=0
        b.classList.toggle('available',available)
        const label=available ? p.known.includes(s)?'Upgrade':'Learn' : index>=0 ? `Slot ${index+1}` : p.known.includes(s) ? 'Reserve' : `Lv ${nodes.find(n=>n.spell===s)!.level}`
        b.append(this.dialogIcons.copy(icons[s]),element('span',spells[s].name),element('small',label))
        b.onclick=()=>{
          inspect(s)
          detail.scrollIntoView({block:'nearest'})
        }
        group.append(b)
      }
      panel.append(group)
    }
    inspect(learning && d.lessons.length ? d.lessons[0].spell : p.skills[0])
    this.content.append(panel,detail)
  }
  private inventory() {
    this.cancel()
    const d=this.d, p=d.hero
    this.open('Saddlebags')
    this.text(`${p.name} · ${d.coins} coins · ${d.attack} hoof damage · +${d.magic} magic. Potions and gear use a bonus action. Bombs end your turn.`)
    for (const item of Object.keys(items) as Item[]) {
      const spec=items[item]
      const usable = d.bag[item] && (item === 'bomb' ? d.main && d.bombTargets().length :
        d.bonus && (item==='tonic' ? p.hp<p.max : p.mp<p.capacity))
      this.row(icons[item],`${spec.name} ×${d.bag[item]}`,this.itemInfo(item),usable ? () => this.perform(['use',item],'berry') : undefined)
    }
    this.sub('Equipped')
    for (const slot of slots) {
      const id = p[slot]
      if (id) this.row(icons[id],gear[id].name,`${rarity(id)} · ${slot}. ${gear[id].info}`)
      else this.text(`Empty ${slot} slot · Look for a chest.`)
    }
    if (d.spare.length) this.sub('Spare gear')
    d.spare.forEach((id,i) => this.row(icons[id],gear[id].name,gear[id].info,d.bonus ? () => this.perform(['equip',i],'apple') : undefined))
    if (d.blessings.size) this.sub('Blessings')
    for (const id of d.blessings) this.row(icons[id],gifts[id].name,gifts[id].info)
  }
  private history() {
    this.open('Adventure log')
    this.text(`Seed ${this.d.seed} · ${this.d.kills} monsters defeated`)
    for (const line of this.d.log) this.text(line)
  }
  private help() {
    this.open('Starfall Keep')
    this.text('Find the star key, or defeat the guardian every third floor. Beat the Dream Eater on floor 15. If the party falls, the entire build is lost.')
    this.sub('Explore')
    this.text('Click to travel or use arrows / WASD to step. Sight reaches 7 tiles. Dim areas are remembered. Tap the small map (V) to travel through explored rooms. Hover or hold a tile to inspect it. Look for sparkling cracked walls.')
    this.text('Inspect passage arrows to see the next room. Orange points to a monster nest. Mint points to a quieter route. Patrols can wander between them.')
    this.sub('Combat')
    this.text('Move and take a bonus action first. A main action immediately passes control to your partner or the monsters. E skips your turn. Dodge red tiles. Tap Next or press T to preview damage and turn order. Clear a fight for 2 MP.')
    this.text('Main: bump a monster to strike and recover MP, cast, guard (Space), revive or throw a bomb. Bonus: drink a potion, change gear, dash (Q) for 3 steps or disengage (X) to avoid a free hit when leaving melee.')
    this.text('Click a skill, then a lit tile. Keyboard: 1–4, arrows to select, Enter to cast. Esc cancels. F watches for a moving foe. Space guards. K opens your tree. B opens your bag. L opens the log.')
    this.text('Cast while exploring to prepare an ambush. Spells advance time. Stealth hides you until it expires or you strike. Sneak attacks deal +6 damage. Traps and aimed attacks still hit.')
    if (this.d.eclipse) this.text('From floor 4, elites and guardians can mark a violet cross. Leave it or defeat the moon-marked caster. Other monsters on the cross take damage too.')
    if (this.d.eclipse && this.d.coop) this.text('From floor 4 in Eclipse co-op, step on orange rifts to prevent wolves from spawning and restore 2 MP to both ponies. Wolves, bats and furious guardians can jump and hit from 2 tiles away. Roots stop the jump.')
    this.row(icons.bolt,'Bolt','Strike one foe within 5 steps.')
    this.row(icons.frost,'Frost','Freeze a 3×3 area, interrupt attacks and turn water into a bridge.')
    this.row(icons.blink,'Blink','Teleport up to 4 steps. Land on loot to collect it.')
    this.sub('Local co-op')
    this.text('Share sight and controls. Switch the leader with E when exploring. Alternate hits on the same foe for +2 damage. Guard also protects an adjacent friend. Walk into a friend to swap places or revive them once per floor. Either pony can take both through the gate.')
    this.sub('Level up')
    this.text('Both ponies earn XP together and learn skills independently after combat. Spend attribute points with K. Choose a specialization at level 5 and a mutation every 3 levels. Swap reserve skills at camp.')
    this.text('At camp choose a pony, then Forge. The party can buy one item per floor. Spend 10 coins to change an existing skill upgrade.')
    this.sub('Bestiary')
    for (const k of Object.keys(bestiary) as (keyof typeof bestiary)[]) this.row(beasts[k],bestiary[k].name,bestiary[k].info)
    this.sub('Supplies')
    for (const k of ['key','chest','spring','shop','shrine','trial','rescue','curse','vault'] as const) {
      const [title,info]=(k==='spring' ? this.springInfo() : things[k]).split(' · ')
      this.row(treasures[k],title,info)
    }
    this.sub('Terrain')
    this.text('Bolt conducts through water. Fire spreads across grass and webs. Barrels explode and can set off other barrels. Kick enemies into spikes. Walls and pillars stop arrows.')
    this.text('Use the restart button to choose a solo pony, enable Eclipse difficulty or replay the same seed. This tab saves your run after each action if browser storage is available.')
  }
}
