// Compare the same seeds, parties and strategies after each balance change.
// Run with `node scripts/balance.mjs 5` (180 adventures) or add --replay to
// verify restoration of each completed or interrupted run.
import assert from 'node:assert/strict'
import { Dungeon } from '../src/dungeon.ts'
import { roles } from '../src/classes.ts'
import { play } from './playtest.mjs'

const args=process.argv.slice(2)
const count=Number(args.find(a=>!a.startsWith('--'))??5)
const start=Number(args.find(a=>a.startsWith('--start='))?.split('=')[1]??0)
const parties=[...roles.map(role=>[role]),['Guardian','Arcane'],['Nature','Trickster']]
const modes=[[false,false],[false,true],[true,true]]
const pct=(n,total)=>`${Math.round(n*100/(total||1))}%`
const mean=(n,total)=>(n/(total||1)).toFixed(1)
for (const eclipse of [false,true]) {
  const label=eclipse?'Eclipse':'Standard'
  const stats=Array.from({length:15},()=>({reached:0,cleared:0,deaths:0,damage:0,healing:0,tonics:0,heals:0,fights:0,unhurt:0,turns:0,bossDamage:0,bossActions:0}))
  let wins=0,stalls=0,total=0
  const byParty=[]
  for (const party of parties) {
    let won=0,passed=0,damage=0,healing=0,heals=0,tonics=0,fights=0,unhurt=0
    for (const [signature,explore] of modes) for (let seed=start;seed<start+count;seed++) {
      const {d,floors,early}=play(party,seed,eclipse,signature,explore)
      damage+=early.damage
      healing+=early.healing
      heals+=early.heals
      tonics+=early.tonics
      fights+=early.engagements
      unhurt+=early.unhurt
      total++
      if (d.floor>6) passed++
      if (d.phase==='won') { wins++; won++ }
      else if (d.phase==='lost') stats[d.floor-1].deaths++
      else {
        stalls++
        console.log('Stall',label,party.join('+'),{seed,signature,explore,floor:d.floor,at:d.hero.at},JSON.parse(d.save()).commands.slice(-4))
      }
      if (args.includes('--replay')) {
        d.effects=[]
        assert.deepEqual(Dungeon.restore(d.save()),d)
      }
      floors.forEach((floor,i)=>{
        const stat=stats[i]
        stat.reached++
        if (d.floor>i+1 || d.phase==='won') stat.cleared++
        for (const key of Object.keys(floor)) stat[key]+=floor[key]
      })
    }
    const name=party.map(r=>r[0]).join(''), n=count*modes.length
    byParty.push(`${name}: ${passed}/${won}`)
    if (args.includes('--detail')) console.log(`${label} ${name} 1–6: ${passed}/${n} clear, ${mean(damage,n)} damage, ${mean(healing,n)} healed, ${mean(heals,n)} healing actions (${mean(tonics,n)} tonics), ${pct(unhurt,fights)} unhurt; 7–15: ${won}/${passed} clear`)
  }
  console.log(`${label}: ${wins}/${total} wins (${pct(wins,total)}), ${stalls} stalled. Cleared 6/won of ${count*modes.length}: ${byParty.join(', ')}`)
  for (const [from,to] of [[1,6],[7,15]]) {
    const block=stats.slice(from-1,to)
    const sum=key=>block.reduce((n,s)=>n+s[key],0)
    const n=block[0].reached
    console.log(`  ${from}–${to}: ${block.at(-1).cleared}/${n} cleared, ${mean(sum('damage'),n)} damage, ${mean(sum('healing'),n)} healed, ${mean(sum('heals'),n)} healing actions (${mean(sum('tonics'),n)} tonics), ${pct(sum('unhurt'),sum('fights'))} unhurt`)
  }
  console.log(`  Deaths by floor: ${stats.map(s=>s.deaths).join(' ')}`)
  console.log(`  Damage per party reaching floor: ${stats.map(s=>mean(s.damage,s.reached)).join(' ')}`)
  console.log(`  Actions/damage with guardian visible: ${stats.filter((_,i)=>i%3===2).map(s=>`${mean(s.bossActions,s.reached)}/${mean(s.bossDamage,s.reached)}`).join(' ')}`)
  if (stalls) process.exitCode=1
}
