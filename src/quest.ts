import './quest.css'
import { Dungeon, bestiary, cols, floors, gear, gifts, items, spells, type Command, type Item, type Spell } from './dungeon'
import { Keep } from './keep'
import { copyIcon, icons, beasts, unicorns, treasures } from './relics'
import { flag } from './art'
import type { Sound } from './game'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const buttons = (selector: string) => document.querySelectorAll<HTMLButtonElement>(selector)
const spellKeys: Spell[] = ['bolt', 'frost', 'blink']
const saveKey = 'pony-keep-v1'
export type QuestSound = Sound | Spell | 'step' | 'shield'
const directions: Record<string, number> = { w: -cols, a: -1, s: cols, d: 1, ArrowUp: -cols, ArrowLeft: -1, ArrowDown: cols, ArrowRight: 1 }
const things: Record<string, string> = {
  key: 'Star key · Opens the gate for the whole party.',
  chest: 'Treasure chest · Pick one of two pieces of gear.',
  spring: 'Moon spring · +6 HP and +3 MP to each standing pony.',
}
const icon = (key: keyof typeof icons) => copyIcon(icons[key])
function element(tag: string, text = '', cls = '') {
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
  private choices: HTMLButtonElement[] = []
  private canClose = false
  private sound: (s: QuestSound) => void
  constructor(sound: (s: QuestSound) => void) {
    this.sound = sound
    $('#floor-icon').append(copyIcon(flag))
    $('#guide').onclick = () => this.help()
    $('#new-run').onclick = () => this.newRun(this.d.coop)
    $('#journal').onclick = () => this.history()
    buttons('[data-party]').forEach(b => b.onclick = () => {
      const coop = b.dataset.party === 'coop'
      if (coop !== this.d.coop) this.newRun(coop, true)
    })
    buttons('[data-act]').forEach(b => {
      const action = b.dataset.act!
      b.onclick = () => {
        b.blur()
        if (action === 'bag') this.inventory()
        else if (action === 'guard') this.perform(['guard'], 'shield')
        else this.aim(action as Spell)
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
      if (this.canClose) this.close()
    }
    this.popup.onclick = e => {
      if (e.target !== this.popup || !this.canClose) return
      const bounds = this.popup.getBoundingClientRect()
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) this.close()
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
    const m = d.monster(id), loot = d.loot.get(id), pony = d.pony(id)
    const combo = d.monsters.some(m => m.markedBy && m.markedBy !== d.hero)
    let text = combo ? 'Team up! Hit a foe marked with a gold spark for +2 damage.' :
      d.fighting ? `Move one tile. Bump a foe for ${d.attack} damage, or aim a spell.` :
      'Click to walk up to 3 tiles, or use WASD / arrows. Bump foes to attack.'
    if (id >= 0 && d.tiles.has(id)) {
      if (m) {
        const spec = bestiary[m.kind]
        text = `${spec.name} · ${m.hp}/${m.max} HP · ${m.damage} DMG · ${spec.info}`
      } else if (pony) text = pony.hp ? `${pony.name} · ${pony === d.hero ? 'Ready to act.' : 'Walk into your partner to swap places.'}` :
        pony.rescued ? 'Resting until the next floor.' : 'Step into your friend to revive them with 7 HP.'
      else if (loot) text = things[loot] || `${items[loot as Item].name} · ${items[loot as Item].info}`
      else if (id === d.exit) text = d.hasKey ? 'Gate open! Enter to choose a blessing for the party.' : 'Locked gate · Find the gold star key.'
      else if (d.monsters.some(m => m.warning.includes(id))) text = 'Danger! A monster will strike this tile after the party acts.'
    }
    if (v.aim) {
      const damage = (v.aim === 'bolt' ? 4 : 2) + d.magic + (m?.markedBy && m.markedBy !== d.hero ? 2 : 0)
      const preview = m && d.targets(v.aim).includes(id) ? `${bestiary[m.kind].name}: ${m.hp} → ${Math.max(0,m.hp-damage)} HP` : 'Pick a lit tile'
      text = `${spells[v.aim].name} · ${preview} · Click or Enter to cast. Esc cancels.`
    }
    $('#inspection').textContent = this.note || this.pointed || text
  }
  private hud() {
    const d = this.d, h = d.hero
    $('#depth').textContent = `${d.eclipse ? 'Eclipse' : 'Starfall Keep'}  •  ${d.floor}/${floors.length}`
    $('#place').textContent = floors[d.floor-1]
    buttons('[data-party]').forEach(b => b.setAttribute('aria-pressed',String((b.dataset.party === 'coop') === d.coop)))
    $('#turn').replaceChildren(element('span',`Turn ${d.round}`), element('span',`${h.name}’s move`))
    const party = $('#heroes')
    party.classList.toggle('pair',d.coop)
    party.replaceChildren()
    for (const p of d.heroes) {
      const card = element('div','',`hero ${p.blue ? 'blue' : 'pink'} ${h === p ? 'active' : ''}`)
      const face = copyIcon(unicorns[Number(p.blue)][Number(!p.hp)])
      const stats = element('div')
      stats.append(element('div', p.name + (!p.hp ? ' · Down' : p.guard ? ' · Guard' : ''), 'name'))
      for (const [type, value, max] of [['HP',p.hp,p.max], ['MP',p.mp,p.capacity]] as const) {
        const line = element('div','','meter')
        const bar = element('div','','bar')
        const fill = element('div','',type)
        fill.style.width = `${value/max*100}%`
        bar.append(fill)
        line.append(icon(type === 'HP' ? 'heart' : 'mp'),bar,element('span',`${value}/${max}`))
        line.setAttribute('aria-label',`${value} of ${max} ${type}`)
        stats.append(line)
      }
      const slots = element('div','','slots')
      for (const slot of ['weapon','charm'] as const) {
        const id = p[slot]
        const item = element('div', '', id ? 'worn' : 'vacant')
        item.append(icon(id || (slot === 'weapon' ? 'rose' : 'gem')),element('span',id ? gear[id].name : `No ${slot}`))
        item.title = id ? gear[id].info : 'Open a treasure chest to find equipment.'
        slots.append(item)
      }
      card.append(face,stats,slots)
      party.append(card)
    }
    const descriptions = {
      bolt: `Bolt · ${4+d.magic} damage within 5 steps.`,
      frost: `Frost · ${2+d.magic} damage in a 3×3 area. Freeze for one turn. Range 4.`,
      blink: 'Blink · Teleport to a free tile within 4 steps. You can land on loot.',
      guard: `Guard · Block ${d.block} per hit. Restore ${d.blessings.has('focus') ? 2 : 1} MP.${d.coop ? ' Covers an adjacent friend.' : ' (Space)'}`,
      bag: 'Bag · Use an item, change equipment or inspect blessings. (B)',
    }
    buttons('[data-act]').forEach((b,i) => {
      const key = b.dataset.act as keyof typeof descriptions
      const spell = spellKeys[i]
      b.title = descriptions[key]
      b.setAttribute('aria-pressed',String(key === this.view.aim))
      b.classList.toggle('dry',!!spell && h.mp<d.cost(spell))
      const title = element('span',spell ? spells[spell].name : key === 'bag' ? 'Saddlebags' : 'Guard')
      const subtitle = spell ? `${d.cost(spell)} MP` : key === 'bag' ? `Items & gear` : `+${1+Number(d.blessings.has('focus'))} MP`
      title.append(element('small',subtitle))
      b.replaceChildren(icon(key),title,element('kbd', ['1','2','3','4','B'][i]))
    })
    const danger = d.monsters.some(m => m.warning.length)
    const goal = $('#q-goal')
    goal.classList.toggle('danger', danger)
    goal.replaceChildren(d.final ? copyIcon(beasts.dragon) : icon(d.hasKey ? 'star' : 'key'),
      element('span',danger ? 'Dodge the red tiles!' : d.final ? 'Defeat the Dream Eater' : d.hasKey ? 'Enter the glowing gate' : 'Find the star key'))
    $('#journal').replaceChildren(element('span',d.log[0]),element('span','Log ›'))
    this.describe()
  }
  private cancel() {
    this.view.aim = undefined
    this.view.cursor = -1
    this.note = this.pointed = ''
    this.hud()
  }
  private perform(action: Command, sound: QuestSound) {
    this.view.before(this.d)
    const hp = this.d.heroes.map(p => p.hp)
    if (!this.d.command(action)) { this.message('That action is unavailable. Your turn is still open.'); return }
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
    if (this.d.hero.mp < this.d.cost(s)) { this.message('Need more MP. Guard or hit a foe with your hooves.'); return }
    const first = this.d.targets(s)[0]
    if (first === undefined) { this.message(`No target within ${spells[s].range} steps. Try moving closer.`); return }
    this.view.aim = s
    this.view.cursor = first
    this.hud()
  }
  private select(id: number) {
    const d = this.d, aim = this.view.aim
    if (aim) {
      if (!d.targets(aim).includes(id)) { this.message('Choose a lit tile, or tap the spell again to cancel.'); return }
      this.perform(['cast',aim,id],aim)
    } else {
      const target = d.route(id).at(-1)
      if (target === undefined) {
        this.message(id === d.hero.at ? 'Use Guard to wait a turn and restore MP.' : 'Path blocked. Try a free tile or Blink.')
        return
      }
      if (target === d.exit && !d.hasKey) { this.message('Find the star key first.'); return }
      this.perform(['move',id],d.monster(target) ? 'pop' : d.loot.has(target) ? 'berry' : 'step')
    }
  }
  key(key: string) {
    if (this.popup.open) {
      if (key === 'Escape' && this.canClose) this.close()
      else if (key === 'b' && this.canClose) this.close()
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
    else if (/^[123]$/.test(key)) this.aim(spellKeys[Number(key)-1])
    else if (key === '4' || key === 'Space') this.perform(['guard'],'shield')
    else if (key === 'Enter' && v.aim) this.select(v.cursor)
    else if (directions[key]) {
      if (v.aim) {
        const targets = d.targets(v.aim), delta = directions[key]
        if (v.aim === 'blink' && targets.includes(v.cursor+delta)) v.cursor += delta
        else v.cursor = targets[(targets.indexOf(v.cursor)+targets.length+Math.sign(delta))%targets.length]
        this.message('')
      } else this.select(d.hero.at + directions[key])
    } else return false
    return true
  }
  private open(title: string, canClose = true) {
    this.choices = []
    this.canClose = canClose
    this.content.replaceChildren()
    $('#popup-title').textContent = title
    if (canClose) {
      const close = document.createElement('button')
      close.className = 'dismiss'
      close.textContent = '×'
      close.ariaLabel = 'Close'
      close.onclick = () => this.close()
      this.content.append(close)
    }
    if (!this.popup.open) this.popup.showModal()
    this.popup.scrollTop = 0
  }
  private close() {
    if (this.popup.open) this.popup.close()
    this.view.canvas.focus({preventScroll:true})
  }
  private row(art: HTMLCanvasElement, name: string, info: string, action?: () => void) {
    const row = element(action ? 'button' : 'div','','choice')
    const label = element('span',name)
    label.append(element('small',info))
    row.append(copyIcon(art),label)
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
    const start = (blue = false, seed?: number) => {
      this.d = new Dungeon(coop, seed, blue, eclipse)
      this.started = false
      this.checkpoint()
      this.close()
      this.cancel()
      this.sound('start')
    }
    if (swap && !this.started) { start(false, this.d.seed); return }
    this.open(coop ? 'Co-op run' : 'Solo run')
    if (this.started) this.text('Starting a new run ends your current adventure.')
    const difficulty = element('label','','challenge')
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = eclipse
    checkbox.onchange = () => { eclipse = checkbox.checked }
    difficulty.append(checkbox,element('span','Eclipse · More foes, stronger hits, less healing and no starting bomb.'))
    this.content.append(difficulty)
    if (coop) this.row(unicorns[1][0],'Blossom & Skye','New dungeon · Two players on this device.',() => start())
    else {
      this.row(unicorns[0][0],'Blossom','Start a new dungeon with Blossom.',() => start())
      this.row(unicorns[1][0],'Skye','Start a new dungeon with Skye.',() => start(true))
    }
    if (!swap) this.row(icons.star,'Replay this seed',`Start over in dungeon ${this.d.seed}.`,() => start(this.d.hero.blue,this.d.seed))
  }
  private reward() {
    const d = this.d
    const scene = element('div','','scene ' + d.phase)
    const star = icon(d.phase === 'chest' ? 'chest' : d.phase === 'lost' ? 'heart' : 'star')
    scene.append(copyIcon(unicorns[Number(d.hero.blue)][Number(d.phase === 'lost')]),star)
    if (d.coop) scene.append(copyIcon(unicorns[Number(!d.hero.blue)][Number(d.phase === 'lost')]))
    if (d.phase === 'chest') {
      this.open('Treasure!',false)
      this.content.append(scene)
      this.text(`Choose for ${d.hero.name}. Replaced gear goes into the saddlebags.`)
      d.offers.forEach((id,i) => {
        const spec = gear[id], old = d.hero[spec.slot]
        this.row(icons[id],spec.name,`${spec.info} ${old ? `Replaces ${gear[old].name}.` : `Empty ${spec.slot} slot.`}`,
          () => this.perform(['choose',i],'apple'))
      })
      this.row(icons.mana,'Keep current gear','Take a bottle of Moon juice instead.',() => this.perform(['choose',2],'berry'))
    } else if (d.phase === 'blessing') {
      this.open('Floor cleared!',false)
      this.content.append(scene)
      this.text(`Next: ${floors[d.floor]}. Everyone recovers ${d.campHeal} HP and all MP. Choose a blessing for the rest of the run.`)
      d.choices.forEach((id,i) => this.row(icons[id],gifts[id].name,gifts[id].info,() => this.perform(['choose',i],'star')))
    } else {
      this.open(d.phase === 'won' ? 'Stars restored!' : 'Run over',false)
      this.content.append(scene)
      this.text(d.phase === 'won' ? 'The Dream Eater is gone. Starlight returns to the valley!' : d.coop ? 'Your ponies need a rest.' : `${d.hero.name} needs a rest.`)
      this.text(`Floor ${d.floor} · ${d.kills} defeated · ${d.round} turns · Seed ${d.seed}`)
      const again = (seed?: number) => {
        this.d = new Dungeon(d.coop,seed,d.hero.blue,d.eclipse)
        this.started = false
        this.close()
        this.cancel()
        this.sound('start')
      }
      this.row(icons.star,'New adventure','Explore a new dungeon.',() => again())
      this.row(icons.key,'Try again','Replay the same seed.',() => again(d.seed))
    }
  }
  private inventory() {
    this.cancel()
    const d=this.d, p=d.hero
    this.open('Saddlebags')
    this.text(`${p.name} · ${d.attack} hoof damage · ${4+d.magic} Bolt damage. Using an item or changing gear takes one action.`)
    for (const item of Object.keys(items) as Item[]) {
      const spec=items[item]
      const usable = d.bag[item] && (item === 'tonic' ? p.hp < p.max : item === 'mana' ? p.mp < p.capacity : d.targets('bolt').length)
      this.row(icons[item],`${spec.name} ×${d.bag[item]}`,spec.info,usable ? () => this.perform(['use',item],'berry') : undefined)
    }
    this.sub('Equipped')
    for (const slot of ['weapon','charm'] as const) {
      const id = p[slot]
      if (id) this.row(icons[id],gear[id].name,gear[id].info)
      else this.text(`Empty ${slot} slot · Look for a chest.`)
    }
    if (d.spare.length) this.sub('Spare gear')
    d.spare.forEach((id,i) => this.row(icons[id],gear[id].name,gear[id].info,() => this.perform(['equip',i],'apple')))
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
    this.text('Find the star key, then enter the gate. Defeat the Dream Eater on floor five. If the party falls, the run ends.')
    this.sub('One action per pony')
    this.text('Click or tap a tile to walk up to 3 steps, or use arrows / WASD for one step. Near foes, move one tile. Walk into a monster to strike and gain 1 MP. Hover or hold a tile to inspect it.')
    this.text('Monsters act after the party. Leave red tiles before the next monster turn. A close dodge restores 1 MP. Guard to wait, block damage and recover MP.')
    this.text('Click a spell, then a lit tile. Keyboard: 1–3, arrows to cycle targets, Enter to cast. Esc cancels. Space guards. B opens your bag. L opens the log.')
    this.row(icons.bolt,'Bolt','Strike one foe within 5 steps.')
    this.row(icons.frost,'Frost','Hit a 3×3 area within 4 steps. Frozen foes lose their next action and stop aiming.')
    this.row(icons.blink,'Blink','Teleport up to 4 steps. Land on loot to collect it.')
    this.sub('Local co-op')
    this.text('Share the controls. Blossom acts first, then Skye. Alternate hits on the same foe for +2 damage. Guard also protects an adjacent friend. Walk into a friend to swap places or revive them once per floor. Either pony can take both through the gate.')
    this.sub('Bestiary')
    for (const k of Object.keys(bestiary) as (keyof typeof bestiary)[]) this.row(beasts[k],bestiary[k].name,bestiary[k].info)
    this.sub('Supplies')
    for (const k of ['key','chest','spring'] as const) this.row(treasures[k],...things[k].split(' · ') as [string,string])
    this.text('Potions and bombs go into your shared saddlebags. Changing gear or using an item costs one turn.')
    this.text('Use the restart button to choose a solo pony, enable Eclipse difficulty or replay the same seed. This tab saves your run after each action if browser storage is available.')
  }
}
