import { rect, sparkle, type Pen } from './art'
import { isPathSkill, spells, type Spell } from './skills'
import type { Kind } from './monsters'

const tints = {
  Guardian:'#ffdb74', Arcane:'#82edff', Nature:'#79ffab', Trickster:'#e09dff',
}

// Draw each impact inside its marked square. An entire pattern lands
// together, with the center left open for the actor and damage number.
export function impactFlash(g:Pen,kind:Kind,x:number,y:number,f:number) {
  const radius=Math.round(7+14*(1-(1-f)**3))
  g.save()
  g.globalAlpha=Math.min(1,2*(1-f))
  if (kind==='sentry') {
    const w=Math.ceil(7*(1-f))
    rect(g,x-w,y-23,2*w,46,'#fc4889')
    rect(g,x-23,y-w,46,2*w,'#fc4889')
    rect(g,x-2,y-23,4,46,'#fff6fd')
    rect(g,x-23,y-2,46,4,'#fff6fd')
  } else if (kind==='spider') {
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4
      for (let j=1;j<=4;j++) {
        const r=radius*j/4
        rect(g,x-1+r*Math.cos(a),y-1+r*Math.sin(a),3,3,'#ffedff')
      }
      sparkle(g,x+radius*Math.cos(a),y+radius*Math.sin(a),3,'#e9b7ff')
    }
  } else if (kind==='dragon') {
    for (let i=-2;i<=2;i++) {
      const h=Math.round((12+Math.abs(Math.sin(i*2+f*5))*21)*(1-f*.55))
      const u=x+8*i,v=y+19-Math.round(f*19)
      rect(g,u-4,v-h,8,h,'#f43960')
      rect(g,u-3,v-h*.75,6,h*.75,'#ff9537')
      rect(g,u-2,v-h*.39,4,h*.39,'#ffec86')
    }
  } else {
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4
      const u=x+radius*Math.cos(a),v=y+radius*Math.sin(a)
      if (kind==='golem') {
        const h=Math.round(4+12*Math.sin(f*Math.PI))
        rect(g,u-4,v-h/2,8,h,'#5286f6')
        rect(g,u-4,v-h/2,4,h,'#7ff9ff')
        rect(g,u-2,v-h/2-3,4,5,'#fff')
      } else if (kind==='queen' || kind==='cap') {
        rect(g,u-4,v-4,8,8,'#9463cc')
        rect(g,u-3,v-3,6,5,'#abf96f')
        rect(g,u-2,v-3,3,2,'#fffada')
      } else {
        rect(g,u-4,v-4,8,8,kind==='knight'?'#8264f5':'#ff845c')
        rect(g,u-2,v-2,4,4,'#fff9c8')
      }
    }
  }
  g.restore()
}

// These effects follow the accepted action. They never delay the next one.
export function spellFlash(g:Pen,spell:Spell,x:number,y:number,fromX:number,fromY:number,f:number) {
  const role=spells[spell].family
  const special=isPathSkill(spell)
  const color=tints[role]
  const expand=1-(1-f)**3
  const radius=12+expand*(special?54:30)
  const fire=spell==='fireball'||spell==='meteor'
  const ice=spell==='timeLock'||spell==='frost'||spell==='nova'||spell==='wall'
  const lightning=spell==='thunderhead'||spell==='chain'||spell==='bolt'
  g.save()
  g.globalAlpha=Math.min(1,2.2*(1-f))
  if (lightning) {
    const sky=spell==='thunderhead'
    const ox=sky?x+12:fromX,oy=sky?y-110:fromY
    const length=Math.max(1,Math.hypot(x-ox,y-oy))
    const steps=Math.ceil(length/15)
    const phase=Math.floor(f*6)
    g.beginPath()
    g.moveTo(ox,oy)
    for(let i=1;i<=steps;i++) {
      const jitter=i===steps?0:((i*31+phase*7)%17)-8
      g.lineTo(Math.round(ox+(x-ox)*i/steps+jitter*(y-oy)/length),
        Math.round(oy+(y-oy)*i/steps-jitter*(x-ox)/length))
    }
    g.lineJoin='bevel'
    g.lineWidth=8
    g.strokeStyle='#9863ed'
    g.stroke()
    g.lineWidth=4
    g.strokeStyle='#ddffff'
    g.stroke()
    sparkle(g,x,y,Math.ceil(13*(1-f)),'#fff196')
  }
  if (special) {
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12+f*.45
      const u=x+Math.cos(a)*radius,v=y+Math.sin(a)*radius*.78
      if (i%4===0) sparkle(g,u,v,6,color)
      else rect(g,u-2,v-2,4,4,'#fff4ee')
    }
  }
  if (ice || role==='Guardian') {
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4+(ice?0:f)
      const u=x+Math.cos(a)*radius*.74,v=y+Math.sin(a)*radius*.72
      if (ice) {
        for(let j=-3;j<=3;j++) {
          const w=4-Math.abs(j)
          rect(g,u-w,v+j*3,w*2,3,j>0?'#58aeff':'#aef9ff')
          rect(g,u-w,v+j*3,w,3,'#fff')
        }
      } else {
        const r=radius*.75
        for(let j=0;j<6;j++) {
          const t=a-j*.077
          rect(g,x+r*Math.cos(t)-3,y+r*Math.sin(t)*.8-3,6,6,j<2?'#ffffde':j<4?color:'#ff9851')
        }
      }
    }
  } else if (fire) {
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5
      const u=x+Math.cos(a)*radius*.68,v=y+Math.sin(a)*radius*.68-f*24
      const h=Math.round(6+4*Math.sin(i+f*9))
      rect(g,u-5,v-h,10,10+h,'#f43d53')
      rect(g,u-3,v-3-h,6,10+h,'#ff9c3b')
      rect(g,u-2,v+2,4,6,'#fff39a')
    }
  } else if (role==='Nature') {
    for(let i=0;i<7;i++) {
      const a=i*Math.PI*2/7+f
      const u=x+Math.cos(a)*radius*.72,v=y+Math.sin(a)*radius*.63-f*19
      const sign=i%2?1:-1
      for(let j=0;j<4;j++) {
        rect(g,u+sign*j*2-3,v-j*2,7,5,'#279b79')
        rect(g,u+sign*j*2-2,v-j*2,5,3,color)
      }
      rect(g,u+sign*8,v-8,3,3,'#f1ffa2')
    }
  } else if (role==='Trickster') {
    for(const side of [-1,1]) for(let i=-7;i<=7;i++) {
      const d=5-Math.floor(Math.abs(i)/2)
      rect(g,x+i*4-d,y+side*i*4-f*7-d,2*d,2*d,color)
      rect(g,x+i*4-1,y+side*i*4-f*7-1,3,3,'#fff5ff')
    }
    if (special && spell==='feint') sparkle(g,fromX,fromY,Math.ceil((1-f)*16),color)
  } else if (!lightning) sparkle(g,x,y,Math.ceil((1-f)*16),color)
  g.restore()
}
