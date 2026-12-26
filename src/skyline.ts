import { pixels, rect, sparkle, type Pen } from './art'

const dragon=pixels([
  '...........ddddd................',
  '........dddrrrrdd...............',
  '.......drroooorrdd........d..d..',
  '......drooddddoord.......drddrd.',
  '.....drodd..ddoord.....ddrrrrdd.',
  '....drd..ddd..dord....drrydrrrdd',
  '...dd...drrrdddrdd...drrrddrrood',
  '........ddoorrrrdddddrroddrrrddd',
  '....dd....ddoorrrrrrrrodd..dd...',
  '..ddrrddddddrrrrrrrrrood........',
  '.drrddddrrrrrroooooyyyd.........',
  '.drd....ddddrddyyyyydd..........',
  'dd.........dd..ddddd............',
  '...........dd....dd.............',
  '.........ddd....ddd.............',
],{d:'#371b42',r:'#922e57',o:'#ec6943',y:'#ffe585'})

// Paint the distant scenery once per resize. The clock hands, gears and
// embers use the same low-resolution coordinates in the animation pass.
function disk(g:Pen,x:number,y:number,r:number,color:string) {
  for (let j=-r;j<=r;j++) {
    const dx=Math.round(Math.sqrt(r*r-j*j))
    rect(g,x-dx,y+j,2*dx+1,1,color)
  }
}

function spire(g:Pen,x:number,y:number,r:number,h:number,night:boolean) {
  const edge=night?'#543b97':'#413051', shade=night?'#9188e5':'#815066'
  const face=night?'#ffcff4':'#d88752', trim=night?'#fff4cb':'#ffce72'
  rect(g,x-r-1,y,2*r+2,h,edge)
  rect(g,x-r,y,2*r-1,h,shade)
  rect(g,x-r,y,r+2,h,face)
  rect(g,x-r+1,y,2,h,trim)
  for (let j=6;j<h-8;j+=13) for (let k=4;k<2*r-2;k+=6) {
    rect(g,x-r+k,y+j,4,8,edge)
    rect(g,x-r+k+1,y+j-1,2,7,edge)
    rect(g,x-r+k+1,y+j+1,2,5,trim)
  }
  for (let j=0;j<r+3;j++) {
    const top=y-2*(r+3-j)
    rect(g,x-j,top,2*j+1,2,edge)
    rect(g,x-j,top,j+1,2,night?'#577fee':'#348b92')
    if (j>2) rect(g,x-j+1,top,2,2,night?'#9dffff':'#62d6b0')
  }
  rect(g,x-r-3,y-1,2*r+6,4,edge)
  rect(g,x-r-3,y-1,2*r+6,2,trim)
  rect(g,x,y-2*r-14,1,10,trim)
  sparkle(g,x,y-2*r-14,4,'#fff49f')
}

export function skyline(g:Pen,level:number,gap:number,rnd:()=>number) {
  const {width:w,height:h}=g.canvas
  if (level===7) {
    for (let layer=0;layer<3;layer++) {
      for (let x=0;x<w;x++) {
        const y=h*(.4+layer*.1)+Math.abs(((x+layer*66)%118)-59)*.76+3*Math.sin(x*.41)
        rect(g,x,y,1,h,['#c15168','#923e60','#642f58'][layer])
      }
    }
    for (const centre of [gap*.52,w-gap*.52]) {
      const summit=Math.floor(h*.32)
      for (let j=0;j<h*.52;j++) {
        const r=Math.floor(11+j*.71+Math.sin(j*.25)*2)
        rect(g,centre-r,summit+j,2*r+1,1,'#452343')
        rect(g,centre-r,summit+j,r+Math.floor(j*.22),1,'#813452')
        for (const slope of [-.54,-.26,.36]) {
          const x=centre+j*slope+4*Math.sin(j/7+slope*7)
          rect(g,x-3,summit+j,6,1,'#da3146')
          rect(g,x-1,summit+j,3,1,'#ff8934')
          if (j<34) rect(g,x,summit+j,1,1,'#ffef83')
        }
      }
      for (let i=0;i<8;i++) {
        disk(g,centre+Math.sin(i)*9,summit-7-i*5,6+i,'#b35665')
        disk(g,centre+Math.sin(i)*9+2,summit-8-i*5,5+i,'#8d4262')
      }
      rect(g,centre-12,summit-2,25,4,'#ff643b')
      rect(g,centre-10,summit-2,21,2,'#ffe98e')
      for (const dir of [-1,1]) {
        const x=centre+dir*gap*.35,y=h*.53
        rect(g,x-9,y,18,h,'#431e40')
        for (const offset of [-11,3,26,51]) rect(g,x-12,y+offset,24,5,'#9b475b')
        for (let j=0;j<3;j++) rect(g,x-6+5*j,y+11,3,11,'#ffaf4a')
        rect(g,x-10,y-6,20,5,'#ff6e3c')
      }
    }
    for (let x=0;x<w;x++) {
      const y=h*.74+Math.sin(x*.06)*3
      rect(g,x,y,1,h,'#ff9134')
      rect(g,x,y+1,1,3,'#ffe27a')
      rect(g,x,y+7,1,h,'#dc3a47')
    }
    for (let i=0;i<w;i++) rect(g,rnd()*w,h*(.77+rnd()*.24),2+Math.floor(12*rnd()),2,i%4?'#ff6738':'#ffcd59')
    rect(g,0,h*.94,w,h,'#481e3c')
    for (let x=0;x<w+16;x+=12) {
      const r=14+Math.floor(rnd()*9)
      disk(g,x,h*.94,r,'#481e3c')
      rect(g,x-3,h*.94-r,7,2,'#ad4150')
    }
    for (const x of [gap*.5,w-gap*.5]) {
      rect(g,x-gap*.39,h*.88,gap*.78,6,'#ba534c')
      rect(g,x-gap*.37,h*.89,gap*.74,19,'#632342')
      rect(g,x-gap*.38,h*.88,gap*.76,2,'#ffbf5b')
    }
    return
  }
  const night=level===9
  if (night) {
    disk(g,gap*.19,h*.15,16,'#f5c3ff')
    disk(g,gap*.19-5,h*.15-4,15,'#382374')
    for (let x=0;x<w;x++) {
      const y=h*.26+18*Math.sin(x/28)+9*Math.cos(x/13)
      for (let j=0;j<8;j++) rect(g,x,y-j*5,1,6,`rgba(86,255,238,${.28-j*.035})`)
    }
    for (let i=0;i<100;i++) sparkle(g,rnd()*w,rnd()*h*.82,i%6?1:3,'#fffae4')
  } else {
    for (let x=0;x<w;x+=17) {
      const top=h*(.38+rnd()*.3)
      rect(g,x,top,16,h,'#855574')
      for (let j=0;j<8;j++) rect(g,x+2+j,top-2*j,15-2*j,2,'#694460')
    }
  }
  for (const x of [Math.round(gap*.5),Math.round(w-gap*.5)]) {
    const y=Math.floor(h*.35)
    if (night) {
      for (const dir of [-1,1]) {
        const offset=x+dir*gap*.34
        const top=y+dir*19
        for (let j=0;j<18;j++) rect(g,offset-13+j*.6,top+j,Math.ceil(26-j*1.2),1,'#7753ac')
        rect(g,offset-14,top-2,28,4,'#91eaea')
        spire(g,offset,top-16,5,14,true)
      }
      for (const dx of [-24,24,-12,12]) spire(g,x+dx,y+Math.abs(dx),7,48-Math.abs(dx),true)
      spire(g,x,y-5,10,53,true)
      for (let j=0;j<46;j++) {
        const r=Math.floor(38-j*.8+Math.sin(j*.42)*3)
        rect(g,x-r,y+48+j,r*2,1,'#4e3b8d')
        rect(g,x-r,y+48+j,r,1,'#765bc2')
      }
      rect(g,x-40,y+46,80,5,'#96fded')
      for (const dx of [-24,18]) for (let j=0;j<48;j++) rect(g,x+dx,y+49+j,4,1,`rgba(142,246,255,${1-j/48})`)
    } else {
      for (const dx of [-29,29]) spire(g,x+dx,y+43,10,h,false)
      spire(g,x,y-6,19,h,false)
      for (const [r,c] of [[23,'#4d294a'],[21,'#ffcd74'],[19,'#a55c4a'],[17,'#ffeab5']] as const) disk(g,x,y+19,r,c)
      for (let j=0;j<12;j++) rect(g,x+14*Math.sin(j*Math.PI/6)-1,y+18-14*Math.cos(j*Math.PI/6),3,3,'#83405b')
    }
  }
  for (let x=0;x<w+25;x+=23) {
    const y=h*(.76+rnd()*.06)
    disk(g,x,y,24,night?'#9470d6':'#764360')
    disk(g,x,y+5,22,night?'#f5d7ff':'#e49a60')
    rect(g,x-22,y+10,44,h,night?'#c2a2f5':'#723c56')
  }
  for (let j=0;j<w/3;j++) {
    const x=rnd()*w,y=h*(.86+rnd()*.14)
    rect(g,x,y,2+Math.floor(rnd()*6),1,night?'#a789ec':'#9b5b63')
    if (!(j%4)) sparkle(g,x,y,2,night?'#ffe5ff':'#ffc975')
  }
}

export function skylineMotion(g:Pen,level:number,gap:number,time:number) {
  const {width:w,height:h}=g.canvas
  for (const side of [0,1]) {
    const x=Math.round(side?w-gap*.5:gap*.5),y=Math.floor(h*.35)+19
    if (level===7) {
      const t=(time/15000+side*.55)%1
      g.save()
      if (side) { g.translate(w,0); g.scale(-1,1) }
      g.drawImage(dragon,Math.round((gap+90)*t-68),Math.round(h*.125+Math.sin(t*9)*7),64,30)
      g.restore()
    } else if (level===8) {
      for (const [speed,length] of [[9000,12],[108000,8]]) for (let j=0;j<length;j++) {
        const a=time/speed+speed*.001
        rect(g,x+j*Math.sin(a)-1,y-j*Math.cos(a)-1,3,3,'#583047')
      }
      disk(g,x,y,2,'#ec7651')
    }
    if (level===8 || level===3) {
      const fair=level===3
      const cy=fair?Math.round(h*.4):y+66, radius=fair?34:24
      const n=fair?8:12
      const turn=time/(fair?7600:4200)*(side?1:-1)
      if (fair) for (const sign of [-1,1]) for (let j=0;j<63;j++) rect(g,x+sign*j*.4-2,cy+j,5,1,'#af4577')
      for (let j=0;j<160;j++) {
        const a=j*Math.PI/80
        rect(g,x+radius*Math.cos(a)-2,cy+radius*Math.sin(a)-2,4,4,fair?'#c94d79':'#a85938')
        rect(g,x+radius*Math.cos(a)-1,cy+radius*Math.sin(a)-1,2,2,'#ffdf87')
      }
      for (let j=0;j<n;j++) {
        const a=turn+j*2*Math.PI/n,dx=Math.cos(a),dy=Math.sin(a)
        const u=x+dx*radius,v=cy+dy*radius
        if (fair || !(j%2)) for (let k=0;k<radius;k++) rect(g,x+dx*k-1,cy+dy*k-1,2,2,fair?'#fff4cc':'#ffca64')
        if (fair) {
          rect(g,u-6,v-2,13,10,'#963469')
          rect(g,u-5,v-1,11,8,['#ff6690','#57dcce','#ffae47','#b794ff'][j%4])
          rect(g,u-4,v,9,4,'#fff6d6')
        } else {
          rect(g,u-4,v-4,9,9,'#a6593f')
          rect(g,u-3,v-3,7,6,'#ffcd6a')
        }
      }
      disk(g,x,cy,7,'#a53f5a')
      disk(g,x,cy,5,'#ffd367')
      sparkle(g,x,cy,4,'#fffbee')
    } else if (level===9) {
      const phase=(time/4300+side*.51)%1
      for (let j=0;j<29;j++) {
        const u=(phase*1.8-.28)*gap-j
        const v=h*.12+u*.48
        if (j===0) sparkle(g,side?w-u:u,v,5,'#fff9d5')
        else rect(g,side?w-u:u,v,2,2,`rgba(176,246,255,${1-j/29})`)
      }
    }
  }
}
