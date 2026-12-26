import { heart, pixels, pony, star, surface } from './art'
import type { Gear, Gift, Item, Kind, Loot, Spell } from './dungeon'
import { dressedPony, type Outfit } from './wardrobe'
import type { Role } from './classes'
import { finds } from './treasure'

const paint = (map: string, extra = {}) => pixels(map.trim().split('\n').map(line => line.trim()), {
  x: '#211539', v: '#542e82', a: '#9654d9', l: '#d09aff', e: '#f4dbff',
  w: '#fffefa', c: '#fff5a1', y: '#ffda49', o: '#f59332', b: '#a7483d',
  p: '#ff8ece', r: '#fc497e', d: '#ae2a62', h: '#ffc9e5', u: '#5351c9',
  t: '#37bde8', i: '#92f6ff', n: '#3663ae', g: '#6bf2b6', f: '#2eba9e',
  s: '#207a87', ...extra,
})
export const beasts: Record<Kind, HTMLCanvasElement> = {
  knight: paint(`
    ...xx...xxxx....xx..
    ..xyox.xwttix..xcyx.
    .xcyoxytiwwtix.xyox.
    .xyoxtinuuuntix.ox..
    ..xoxtnnnnnnntxxox..
    ...xxnnxxxxxxnxxx...
    ....xuxrrxxrrxux....
    ..xxxtxocxxcoxxtxx..
    .xiixtnxxxxxxntxiix.
    xintxxtnnccnntxxtnix
    xntuxrxxtyyntxxrxuux
    .xxxprnxoyyoxnrpxxx.
    ..xrpdxnxyyxnxdprx..
    .xrddxxuxccxuxxddrx.
    .xdxx.tnxxxxnt.xxdx.
    .xx..xtnx..xntx..xx.
    ....xiinx..xniix....
    ....xxxxx..xxxxx....`),
  sentry: paint(`
    .........xx.........
    ..xx....xyyx....xx..
    .xcyx..xyccyx..xycx.
    .xyoyxxooyyooxxyoyx.
    ..xyxvvaaaaaavvxyx..
    x..xxvaallllaavxx..x
    xwx.xaexxxxxxeax.xwx
    xiwxxlxwcrrcwxlxxwix
    .xtwxlxwyxxywxlxwtx.
    .xntxaxwcrrcwxaxtnx.
    ..xnxxaxxxxxxaxxnx..
    ...x.xvaaallaavx.x..
    .....xxvvyyvvxx.....
    ....xoyxxccxxyox....
    ...xyyx.xoox.xyyx...
    ...xxx...xx...xxx...
    .........yy.........
    .........cc.........`),
  archer: paint(`
    ......xxxxxx........
    ....xxggggffxx...xx.
    ...xggffffsssx..xyx.
    ..xgfxxxxxxxxx..xoyx
    ..xfxwweeeewex..xcyx
    ..xsxwxxeexxex..x.cy
    ..xsxwxxeexxex..x.cy
    ...xxehhxxhhx...x.cy
    .....xwxwxwx....x.cy
    ...xxfxxxxxfxx..x.cy
    ..xggfyccyfggxxwxxoy
    ..xfsfxyyxffxewwxoyx
    ...xxgfffffsxxxxxyx.
    ....xsssssssx...xx..
    .....xex.xxex.......
    ....xwwx.xwwx.......
    ....xxxx.xxxx.......`),
  spider: paint(`
    ......xxxxxxxx......
    ....xxalelllaaxx....
    ...xlllaaaaaaaavx...
    .x.xalapaaaaapavx.x.
    xaxxxaapaaaaapaaxax.
    xax.xxxaaaaaaxxx.xax
    .xxxllallllllaaxxx..
    xxaxlxxllllxxlaxaxx.
    xaxxlwxllllwxlaxxxax
    .xxxlxxllllxxlax.xx.
    xxaxappaxxxappaaxaxx
    xax.xvaaaaaaavx..xax
    xx..xxxxxxxxxx....xx`),
  beetle: paint(`
    ......xx..xx......
    .....xyx..xyx.....
    ....xyoxxxxyox....
    ...xcyyyyyyyyox...
    ..xyyyxxxxxyyyox..
    .xyooxiiitxxoooxx.
    .xoxiitnnttttxoxx.
    .xxiixxtttxxitxxx.
    .xttiwxtttwxittnx.
    .xntixxtttxxitnnx.
    .xnntppxxxpptnnnx.
    ..xxnnntttnnnnxx..
    .xxyxxxxxxxxxyoxx.
    .xoccyyyyyyyccyox.
    ..xyooooooooooyx..
    ...xxxxxxxxxxxx...`),
  necromancer: paint(`
    .......xxx......xx..
    ......xvlxx....xggx.
    .....xvllax...xgwggx
    ....xvalalax...xfgx.
    ...xvvllaavvx...xyx.
    ..xvvxxxxxxvvx..xox.
    ..xxxggxxggxxx..xox.
    ..xaxgwxxgwxax..xox.
    ...xaxxxxxxax...xox.
    ....xxgccgxx...xxox.
    ...xvvxyyxvvxxxwwxx.
    ..xvalxyyxlaavxxxox.
    ..xvaaxvvxaavx..xox.
    .xvvaxgxxgxavvx.xox.
    xvaaxgx..xgxaavxxox.
    xxxxxxxxxxxxxxxxxxx.`),
  wolf: paint(`
    .xx............xx..
    .xixx........xxix..
    .xipixxxxxxxxipix..
    .xiipinnnnnnipiix..
    ..xinttiiittnnix...
    .xnnntiiiwiitnnnx..
    .xntxxtiiiitxxtnx..
    xxntwxttiiittxwnxx.
    xitixxwiwwiwxxiitx.
    .xtippwwxxwwppitx..
    ..xniwwwxxwwwinx...
    ...xnnwwwwwwnnx....
    ....xyyycyyyox.....
    ...xtnnxyxnnttx....
    ...xwixxxxxiwxx....
    ...xxxx...xxxx.....`),
  queen: paint(`
    .....x..xx..x.......
    ....xyxxyyxxyx......
    ....xyyyyyyyox......
    ...xxrrrrrrrrxx.....
    ..xpppwwppwwpprx....
    .xphppwwppwwppprx...
    xhwwwppppppppwwwrx..
    xhwwwprrrrrrpwwwrx..
    xppprrddddddrrpprx..
    .xxxdddxxxxdddxxx...
    ....xgxxggxxgx......
    ....xgwxggwxgx......
    ...xxgxxggxxgxx.....
    ..xfgppgxxgppgfx....
    .xgffgyyyyyygffgx...
    .xfxxffgyygffxxfx...
    .xx..xxxxxxxx..xx...`),
  golem: paint(`
    .........xx.........
    .....x..xwix..x.....
    ....xixxiittxxix....
    ....xtiinnnniitx....
    ...xnnnxxxxxxnnnx...
    ...xnxxiixxiixxnx...
    .xxxnxxxxxxxxxxnxxx.
    xiitxnnnnuunnnnxtiix
    xittnxuuuiiuuuxnttix
    xtnnnxuuiwwiuuxnnntx
    xnnnuxuuittiuuxunnnx
    xuuuxxuuunnuuuxxuuux
    .xxx..xxxxxxxx..xxx.
    ....xntnuxxuntnx....
    ...xntnnuxxunnntx...
    ...xxxxxx..xxxxxx...`),
  mirror: paint(`
    ........xx........
    .......xwix.......
    ......xiiitx......
    .....xtilllax.....
    ....xtialllaax....
    ...xvvaaaaavvvx...
    ..xyyycccyyyyoyx..
    .xlllllllllllaaax.
    ..xxvxxxxxxxxvxx..
    ....xwxeeeeexwx...
    ....xxxeeeeexxx...
    ....xeepxxpeex....
    ...xavxeeeeexvax..
    ..xalaxxccxxalax..
    .xallavxyyxvallax.
    xllllavx..xvalllax
    xxxxxxx....xxxxxxx`),
  jelly: paint(`
    .........xxx......
    .....xx.xggfx.....
    ....xfgxfgfx......
    .....xxfxxx.......
    ......xxxxxx......
    ....xxiiggggxx....
    ...xiwwggggggfx...
    ..xiwwggggggggfx..
    ..xiwgggggggggfx..
    .xigggxxggggxxgfx.
    .xggggwxggggwxgfx.
    .xggggxxggggxxgfx.
    xggggppggxxggppgfx
    xfgfggggggggggfgsx
    .xfsffffggggfffssx
    ..xxssssffffssxxx.
    ....xxxxxxxxxx....`),
  bat: paint(`
    .....xx......xx.....
    .....xpx....xpx.....
    ..xx.xppxxxxppx.xx..
    .xalxxpllllllpxxlax.
    xallxallweelllaxllax
    xllaxallllllllaxallx
    xlavaaxxxllxxxaaavlx
    xavvaaxwxllxwxaaavax
    xvxvvaaxxllxxaavvxvx
    xx.xxapplxxlppaxx.xx
    x...xxaalwwlaaxx...x
    ......xvaaaavx......
    .......xxxxxx.......
    .......xp..px.......`),
  cap: paint(`
    .......xxxxxx.......
    .....xxhhppprxx.....
    ....xhwppprwwwrx....
    ...xwwpprrrwwwrrx...
    ..xhwprrrrhhrrrdx...
    ..xpprrwwwhhrrrrdx..
    .xprrrwwwwrrrrwwrdx.
    .xrrhrrwwrrrrwwhrdx.
    .xdhhhrrrdddddddddxx
    .xxdddddxxxxxxddxxx.
    ...xxxwccccccwxx....
    .....xwxxccxxcx.....
    ....xwwxxccxxccx....
    ....xchhcoochhcx....
    ....xcccccccccoox...
    .....xoooxxoooxx....
    ......xxx..xxx......`),
  ram: paint(`
    ...xxxx......xxxx...
    ..xyccyxxxxxxaccyx..
    .xycooyyprrpyyoocyx.
    xycobxyorrrroyxbocyx
    xyooxyobrrrrboyxooyx
    xoobobohrppphoboboox
    .xobboxhwwwwhxobbox.
    ..xxxrhxxxxxxhrxxx..
    ....xrhxwrrwxhrx....
    ...xrphxxhhxxhprx...
    ...xrpphbbbbhpprx...
    ...xrrhppxxpphrrx...
    ....xdrrpppprrdx....
    ....xxddrrrrddxx....
    .....xbxxxxxxbx.....
    .....xxx....xxx.....`),
  wisp: paint(`
    ..........x.........
    .........xix........
    .......xxiix........
    ..xxx.xiwitx.xxx....
    .xwwxxiiwwixxwwx....
    .xwiixittttixiix....
    ..xixitwiiitxix.....
    .xwxitiwiiitixwx....
    .xixitxxiitxixix....
    ..xxttxxiixxtxx.....
    ....xtippipptx......
    .....xntiiinx.......
    ......xnttnx........
    .......xinx.........
    ........xx..........`),
  dragon: paint(`
    ....xx............xx....
    ....xyx..........xyx....
    ....xcyx..x..x..xycx....
    .xx.xooyxxlxxlxxyoox.xx.
    .xaxxvoallllllaovxxax...
    xlllxaaaeeellllaaaxlllx.
    xlaapxlaaalllllaalxpaalx
    xlaarxllxxalllxxllxraalx
    xlarpxlaxwxllxwxalxpralx
    xarprxaaoxyppyxoaaaxrprax
    xarpvxaappllllppaaxvprax
    xvxxvvaalaxxxxlaavvxxvx
    xx..xxvalaowwoalavxx..xx
    ......xvvaayyaaavx......
    ..xx.xxvaaxccxaavxx.....
    ..xaxaavaxyyyyxavaax....
    ...xlavvaoxccxoavvax....
    ....xxvavxooooxvavx.....
    .....xyyyxxxxxxyyyx.....
    .....xxxxx....xxxxx.....`),
}

// Animate at the source pixel size. Keep the center of each face fixed
// while the outer columns flap, scuttle or raise a fist.
const poses=new Map<Kind,HTMLCanvasElement[]>()
export function monsterPose(kind:Kind,t:number,aiming:boolean) {
  const base=beasts[kind]
  if (!t) return base
  const wings=kind==='bat'||kind==='dragon'||kind==='wisp'||kind==='sentry'
  const legs=kind==='spider'
  const fists=kind==='golem'
  if (!wings && !legs && !fists) return base
  let frames=poses.get(kind)
  if (!frames) {
    const {width:w,height:h}=base
    frames=[0,1,2,1,0,-1,-2,-1].map(phase=>{
      const g=surface(w,h+6)
      for(let x=0;x<w;x++) {
        const edge=Math.min(x,w-1-x)
        const lift=legs ? (x<w/2?1:-1)*phase : phase
        const offset=Math.round(lift*Math.max(0,4-edge)/4)
        const start=kind==='dragon'?3:kind==='sentry'?5:0
        const end=kind==='dragon'?13:h
        if (start) g.drawImage(base,x,0,1,start,x,3,1,start)
        g.drawImage(base,x,start,1,end-start,x,start+3+offset,1,end-start)
        if (end<h) g.drawImage(base,x,end,1,h-end,x,end+3,1,h-end)
      }
      return g.canvas
    })
    poses.set(kind,frames)
  }
  const speed=legs?78:kind==='bat'?50:fists?175:105
  return frames[fists && aiming ? 6 : Math.floor(t/speed)%frames.length]
}

const key = paint(`
  .......x.......
  ......xcx......
  .....xwcyx.....
  ..xxxwccyyxxx..
  .xwccyyyyyyyox.
  ..xcyyyxyyyox..
  ...xcyyyyyox...
  ...xcyyyyoox...
  ...xyooxooox...
  ...xxxcyyxxx...
  ......xyox.....
  ......xyox.....
  ......xyoxxx...
  ......xyyyox...
  ......xyoxxx...
  ......xyyyox...
  .......xxxx....`)
const chest = paint(`
  ...xxxxxxxxxxxx...
  ..xyccyyyyyyyyox..
  .xyyocoooooooyyyx.
  .xyobrrrrrrrrboyx.
  .xyobrrbrrbrrboyx.
  .xyobbbbbbbbbboyx.
  .xxxxxxxxxxxxxxxx.
  .xcccyyxxxxyyyyyx.
  .xyooooxccxooooyx.
  .xyobbbxyyxbbboyx.
  .xyobbbxxxxbbboyx.
  .xyobbbbbbbbbboyx.
  .xyyyyyyyyyyyyyyx.
  ..xxxxxxxxxxxxxx..`)
const bottle = (liquid: string, shade: string) => paint(`
  .....xxxxxx.....
  .....xyyyox.....
  ....xxxxxxxx....
  ....xwwhhwwx....
  .....xweehx.....
  .....xwhhhx.....
  ....xwhhhhex....
  ...xwhwwwpphx...
  ..xwwppprrrphx..
  ..xwwprrcrrrpx..
  ..xwrrrcccrrpx..
  ..xhrrrrcrrrpx..
  ..xhrrrrrrrppx..
  ...xhpppppphx...
  ....xxxxxxxx....`, { r: liquid, p: shade })
const bomb = paint(`
  ...........c..
  .........cyyyc
  ......xxx..c..
  .....xbx......
  ....xxxxx.....
  ...xoyyyox....
  ..xxxxxxxxx...
  .xlwwlaaaavx..
  xlweaayaaaavx.
  xleaayyaaaavx.
  xlaaycccyyavx.
  xaavacyyavvvx.
  .xavavavavvx..
  ..xvvvvvvvx...
  ...xxxxxxx....`)
const spring = paint(`
  .........i.........
  ........iwi........
  ....t..iwwi..t.....
  .....i.xiix.i......
  .......xttx........
  ...xxxxxiixxxxxx...
  ..xliiwwwwwwiiilx..
  ...xuutiwwituuux...
  ...xxxitwwtixxx....
  .....xtiwwitx......
  ..xxxitwwwwtixxx...
  .xliitwwwwwwtiilx..
  xeltitttttttttilex.
  xlelliiiiiiiiillex.
  .xaaalllllllaaaax..
  ..xxvvvvvvvvvvxx...
  ....xxxxxxxxxx.....`)
const shop = paint(`
  ...xxxxxxxxxxxx...
  ..xrwwrrwwrrwwrx..
  .xrpwwppwwppwwprx.
  xrrwwwrrwwrrwwwrrx
  xddxeexddxddxeeddx
  .xxbxxxxxxxxxxbxx.
  ..xbx........xbx..
  ..xbx.y...gg.xbx..
  ..xbxycyxggggxbx..
  .xccccccccccccccx.
  .xoooooooooooooox.
  ..xbbbbbyybbbbbx..
  ..xbobbbyybbbobx..
  ..xxxxxxxxxxxxxx..`)
const bunny = paint(`
  ..xxx...xxx..
  .xwhx...xhwx.
  .xwpx...xpwx.
  .xwhx...xhwx.
  ..xwxxxxxwx..
  .xwwwwwwwwwx.
  xwwxxwwwxxwwx
  xwwxxwwwxxwwx
  xwhhwwrwwhhwx
  .xewwwwwwwex.
  ..xxxeeexxx..
  .xwwxxxxxwwx.
  ..xx.....xx..`)
const berries=paint(`
  ......xxx..xxx..
  ...xxxggxxgggx..
  ...xggggxgggxx..
  ....xxxggxxx....
  ...xxxxbxxxxxx..
  ..xwyyxxwcccyx..
  .xwcyyoyxcyyyox.
  .xyyyroooyyyrox.
  ..xroxxxxxroox..
  ...xxwcccyxxx...
  ....xcyyyox.....
  ....xyyrrox.....
  .....xxxxx......`)
export const campfire=paint(`
  .......y..........
  ........o....c....
  .......roo........
  ...o...royo....y..
  ......rooyo.......
  .....rooyyyo..o...
  ....royycyyo.ro...
  ...royyccyyoroo...
  ...roycccwyyoyo...
  ..royycwwwccyyo...
  ..rooycwwwwcyo....
  ...rooycccyyo.....
  .xxxrooyyyyoxxxxx.
  xbbbooxxxxbbboobx.
  xxxoobbbboobbbxx..
  .xobbbbxxxbbboox..
  .xxxxxx...xxxxx...`)
const vault=surface(chest.width,chest.height)
vault.drawImage(chest,0,0)
vault.drawImage(star,4,0,9,9)
export const door = (open: boolean) => paint(`
  .......xxxxxx.......
  .....xxllccelxx.....
  ....xllaxyyxallx....
  ...xelaxxyyxxalex...
  ..xelaxbbbbbbxalex..
  ..xlaxbbppppbbxalx..
  .xllxbppppppppbxllx.
  .xaaxppbppppbppxaax.
  .xllxppbppppbppxllx.
  .xaaxppbppppbppxaax.
  .xeexppbppppbppxeex.
  .xllxppbppppbppxllx.
  .xaaxppbppppbppxaax.
  .xllxppbppppbppxllx.
  .xaaxppbppppbppxaax.
  .xllxppbppppbppxllx.
  xxxxxxxxxxxxxxxxxxxx
  xellllllllllllllllax
  xaaaaaaaaaaaaaaaaavx
  xxxxxxxxxxxxxxxxxxxx`, { b: open ? '#2bbccc' : '#482346', p: open ? '#98fff5' : '#884765' })
export const lock = paint(`
  ..xxxx..
  .xwccyx.
  .xyxxyx.
  xxxxxxxx
  xwcyyyyx
  xyyxxyyx
  xoyxxyox
  .xxxxxx.`)
const bolt = paint(`
  .......xxxxxxx
  ......xwccyyx.
  .....xwcyyox..
  ....xwcyyox...
  ...xwcyyox....
  ..xwcyyyxxxx..
  .xwccyyyyyyox.
  .xxxxxyyyoxx..
  .....xcyox....
  ....xcyox.....
  ...xcyox......
  ..xyox........
  .xox..........
  .xx...........`)
const frost = paint(`
  ......x.x......
  ....x.xix.x....
  ..x..xitix..x..
  .xix..xix..xix.
  ..xtixxixxitx..
  ...xitiiitix...
  .xxxiiwwwiixxx.
  xittiiwwwiittix
  .xxxiiwwwiixxx.
  ...xitiiitix...
  ..xtixxixxitx..
  .xix..xix..xix.
  ..x..xitix..x..
  ....x.xix.x....
  ......x.x......`)
const blink = paint(`
  ...........x....
  ..........xex...
  ......xxxxwwxxx.
  ....xxiitewweexx
  ...xwwitlxelex..
  ..xwitavx.xex...
  ..xiavx....x....
  .xilvx..........
  .xavx....x......
  .xlx....xix.....
  .xvx..xxiwixx...
  .xx....xwiix....
  .x......xix.....
  .........x......`)
const shield = paint(`
  ......xx......
  ....xxccxx....
  .xxxcyyyyyxxx.
  xwcyyuuuyyyyyx
  xcyuiiiittnoyx
  xyuitwwittnoyx
  xyuiwwitttnoyx
  xyuiwitttunoyx
  .xyuitttunoyx.
  .xyutttuunoyx.
  ..xyuuuunoyx..
  ...xyuunoyx...
  ....xyyoyx....
  .....xyyx.....
  ......xx......`)
const bag = paint(`
  .....xxxxxx.....
  ....xboyyobx....
  ...xxxxxxxxxx...
  ..xyccooooooyx..
  ..xyooooooooyx..
  .xxobbbbbbbboxx.
  xoxxbooyyoobxxox
  xobxxxyccyxxxbox
  xoboboxccxobobox
  xobboxxyyxxobbox
  xobxooxxxxooxbox
  xxxobbbbbbbboxxx
  ..xoooooooooox..
  ...xxxxxxxxxx...`)
const blade = paint(`
  ...........xxxx
  ..........xwwwx
  .........xwwihx
  ........xwwihpx
  .......xwwihpx.
  ......xwwihpx..
  .....xwwihpx...
  ..xxxwwihpx....
  ..xyyxihpx.....
  ...xyyxpx......
  ...xoxyyx......
  ..xox.xyyx.....
  .xox...xxx.....
  xyx............
  xx.............`)
const crystal = paint(`
  .....xx.....
  ....xwix....
  ...xwwitx...
  ..xwiwitix..
  .xwiiwittix.
  xwiiiwitttix
  xiiittittnux
  .xitutitnux.
  .xitutituux.
  ..xtutitux..
  ...xutiux...
  ....xutx....
  .....xx.....`)
const wand = paint(`
  .........x.....
  ........xcx....
  .....xxxwcyxxx.
  ......xwcyyyx..
  .......xcyox...
  .....xxcyyyox..
  ....xixoxxxox..
  ...xtnx........
  ..xitx....w....
  .xitx....wcw...
  xitx......w....
  xyx............
  .x.............`)
const bell = paint(`
  ......xxx......
  .....xyoyx.....
  ....xxxxxxx....
  ...xyccyyyox...
  ..xcwcyyyyoxx..
  ..xwcyyyyyyox..
  ..xcyyyyyyyox..
  ..xyyyyyyyoox..
  .xcyyyyyyyooxx.
  xoooooooooooobx
  xccccyyyyyyyyox
  .xxxxxxxxxxxxx.
  .....xooox.....
  ......xxx......`)
const fang = paint(`
  ...xxxxxxxx..
  ..xwhhppprrx.
  .xwhhhhprrdx.
  .xhpppprrrdx.
  ..xrrprrrrdx.
  ...xrrrrrdx..
  ...xwccccox..
  ...xooooox...
  ..xwweeex....
  ..xweleex....
  .xweeexx.....
  xweexx.......
  xxxx.........`)
const feather = paint(`
  ........xxxxxx
  ......xxiwwwix
  .....xiwwwiitx
  ....xiwwiitttx
  ...xiwiwittxx.
  ..xiwiiittx...
  ..xiwiittntx..
  ..xwiitnnxx...
  .xiiitnxx.....
  .xiitnx.......
  .xtnxx........
  xyxx..........
  xx............`)
const briar = paint(`
  ......xx......
  ...x.xppx.x...
  .xxgxphhpxgxx.
  .xfgxphhpxgfx.
  ..xxppppppxx..
  .xphpycoyphpx.
  .xpppoyyopppx.
  ..xrrpppprrx..
  .xfgxprrpxgfx.
  xggfxprrpxfggx
  .xx..xxxx..xx.`)
const moon = paint(`
  ......xxxxx...
  ....xliwix....
  ..xxliwx......
  .xaliwx...y...
  .xaliwx..ycy..
  xvaliix...y...
  xvaliix.......
  xvaliixx....xx
  .xvaliixxxxwix
  .xxvaliiiiwix.
  ...xvvaallix..
  .....xxxxxx...`)
const boots = paint(`
  ..xxxxxxxxx..
  ..xyccyyoox..
  ..xxxxxxxxx..
  ...xwaanux...
  ...xiaanux...
  ...xiaanuxxx.
  ...xianuaawix
  ...xyyyyyyyox
  ...xxxxxxxxxx`)
const crown=paint(`
  ......xx......
  .x...xccx...x.
  xyx..xyyx..xyx
  xycxxyooyxxcyx
  .xyyyyiiyyoyx.
  .xocyiwiiycox.
  .xxooyiyyoxx..
  ..xyyyyyyyox..
  ..xxxxxxxxxx..`)
// Preserve the silhouette of related spells while distinguishing their
// targets and effects at action-bar size.
function layers(...parts:[HTMLCanvasElement,number,number,number][]) {
  const g=surface(24,24)
  g.imageSmoothingEnabled=false
  for (const [art,x,y,size] of parts) g.drawImage(art,x,y,size,size)
  return g.canvas
}
const flame=paint(`
  ..........xx..
  ......x..xox..
  .....xox.xyx..
  ..x..xyxxyox.x
  .xoxxyyyoox.xo
  .xyoyycyooxxox
  xoyyyccyyyyoox
  xoyyccwccyyox.
  xoyycwwwcyyox.
  xboyccwccyobx.
  .xbooyyyyobx..
  ..xxbbooobx...
  ....xxxxxx....`)
const sprout=paint(`
  ........xxxxxx
  .......xggfffx
  .xxx..xgwwgfx.
  xgggxxgwggfsx.
  xgwggxggffsx..
  .xfgfgffxxx...
  ..xxsfxx......
  ....xgx.......
  ...xxfgxx.....
  .xxooxsooxx...
  xooobbbbbbxx..
  .xxxxxxxxxx...`)
const roots=paint(`
  ....x..xx.....
  .x.xgxxfgx..x.
  xgx.xgffx..xgx
  .xgxxfffx.xgx.
  ..xfsggsxxfx..
  ...xxfgfsxx...
  ..xxfsfgfxx...
  .xfsxxfxxgfx..
  xgxx.xsx.xfsx.
  xfx.xfgx..xfx.
  .xx.xsx..xgx..
  ....xx...xx...`)
const hammer=paint(`
  .....xxxx.....
  ....xwccyx....
  ...xcyyoyyx...
  ..xcyoocyyyx..
  ..xyboywcyyyx.
  ...xxxcyoyooyx
  .....xoyyoycyx
  ....xobxxycyx.
  ...xobx..xyx..
  ..xobx....x...
  .xobx.........
  xyyx..........
  .xx...........`)
const spikes=paint(`
  ......xx......
  ..x...xwx..x..
  .xwx..xix.xwx.
  .xix.xiix.xix.
  .xix.xitx.xix.
  xwitxxitxxwitx
  xitnxitnnxitnx
  xxxxxxxxxxxxxx
  xrrddddrrddddx
  .xxxxxxxxxxxx.`)
const swap=paint(`
  ........x.....
  ........xix...
  .xxxxxxxxiix..
  xiiiiiiiiiiix.
  .xxxxxxxitnx..
  ........xnx...
  ....x...xx....
  ...xpx........
  ..xppxxxxxxxx.
  .xpppppppppppx
  ..xrpxxxxxxxx.
  ...xdx........
  ....x.........`)
const fan=(art:HTMLCanvasElement)=>layers([art,0,0,14],[art,10,1,14],[art,5,10,14])
const twin=(art:HTMLCanvasElement)=>layers([art,0,6,17],[art,8,0,16])
const tagged=(base:HTMLCanvasElement,mark:HTMLCanvasElement)=>layers([base,0,0,21],[mark,11,11,13])
const scroll=paint(`
  ..xxxxxxxxxx..
  .xywccccccccx.
  .xocxxxxxxxxox
  ..xyccccccxxyx
  ..xycboobcx.x.
  ..xyccccccx...
  ..xycbboccx...
  ..xyccccccx...
  ..xycbobbcx...
  ..xyccccccx...
  .xxxxxxxxxxx..
  xywwcccccccox.
  xoyyyyyyyyyox.
  .xxxxxxxxxxx..`)
const biscuit=paint(`
  ....xxxxx....
  ..xxyyyyyxx..
  .xyccyybbyox.
  .xcbbcyyyyox.
  xycbbyyyyyyox
  xyyyyyybbyyox
  xyybyyybbyyox
  xybyyycyyybox
  .xyybbcyyyox.
  .xoybyyyybox.
  ..xooooooox..
  ...xxxxxxx...`)
const ring=paint(`
  ....xxxxx....
  ...xiwttnx...
  ..xyitnnoyx..
  .xycxnnxcyox.
  xycxxxxxxxyox
  xcx.......xyx
  xyx.......xyx
  xyx.......xox
  xox.......xox
  .xyxx...xxox.
  ..xyyxxxbox..
  ...xooooox...
  ....xxxxx....`)
const cuirass=paint(`
  ..xxx.....xxx..
  .xwwtx...xitix.
  xwitttxxxitttnx
  xitnttiiittntnx
  xtnxiittttixnnx
  .xxxttxyxttxxx.
  ...xntycynix...
  ...xntxyxtnx...
  ...xtntttntx...
  ...xnttnttnx...
  ...xyyooyyyx...
  ..xttnxoxnttx..
  ..xnnxxxxxnnx..
  ...xx.....xx...`)
const bow=paint(`
  .xx............
  .xyxxxx........
  ..xoyyyxxx..xxx
  ...xxooyyyxxiwx
  ....x.xxooxitxx
  .....x..xitxx..
  ......xxitxox..
  ......xitxxyx..
  .....xitx.xyx..
  ....xitx.xxyx..
  ...xitx...xox..
  ..xitx.....xx..
  .xftx.......xx.
  .xgx.........xx
  .xx............`)
const extras={
  tea: bottle('#7ef890','#18845d'), honey:bottle('#ffe552','#df701e'), biscuit,
  cordial:bottle('#c6fdff','#44bcdb'), smokeJar:bottle('#c58ed5','#58417e'),
  prismDust:tagged(bottle('#ffa1d2','#963ac9'),star), frostJar:tagged(bottle('#96f4ff','#4c68ec'),frost),
  seedBag:tagged(bag,sprout), gale:tagged(scroll,feather), javelin:tagged(blade,feather), shuriken:fan(star),
  oil:tagged(bottle('#f96430','#88264a'),flame), shellJar:tagged(bottle('#88e3df','#407487'),shield),
  flash:tagged(bomb,star), mapScroll:tagged(scroll,key), whistle:tagged(bunny,bell), echoStone:tagged(crystal,moon),
}
export const treasures: Record<Loot, HTMLCanvasElement> = { key, chest, spring, shop, shrine: star,
  tonic: bottle('#ff477b','#ba336d'), mana: bottle('#46c9ff','#4869e0'), bomb, ...extras,
  cache:berries, curse:bottle('#f087ff','#87228c'), trial:beasts.wolf, vault:vault.canvas }

// Combine a slot silhouette with a small emblem for the effect. Keep the
// silhouette and highlights readable in the tiny equipment strip.
const marks={
  falcon:feather,duelist:fang,pick:hammer,sickle:moon,lance:star,ember:flame,tether:roots,breaker:bell,
  fork:bolt,dusk:heart,crusher:spikes,hailblade:frost,cometBow:star,starfire:flame,
  bark:roots,reeds:sprout,silk:feather,scale:blade,brass:hammer,linen:star,sable:moon,sentryMail:bow,
  pact:beasts.wolf,river:crystal,mantle:flame,royal:crown,coral:briar,willow:wand,eclipseMail:fang,phoenix:heart,glacierMail:frost,
  gravel:shield,drift:frost,moss:sprout,dancer:crystal,bronze:blade,sky:feather,spur:fang,hush:blink,
  froststep:wand,thornstep:spikes,sparkstep:bolt,steel:hammer,leap:bunny,quarry:key,tide:roots,phantom:moon,quakeStep:star,
  lens:feather,featherCap:bow,velvetCap:crystal,lantern:flame,reedHat:frost,copper:hammer,ranger:sprout,pearl:bell,
  ivy:briar,mask:fang,miner:key,focusCap:wand,battleCrown:blade,sunhat:heart,mirrorHelm:shield,oracle:star,eclipseCrown:moon,
  rubyRing:heart,blueRing:crystal,ironRing:shield,opalRing:star,knot:roots,ash:flame,hourglass:boots,compassRose:key,
  clover:sprout,flaskRing:treasures.mana,tusk:fang,amethyst:wand,bellflower:briar,singularity:moon,soul:bolt,
} satisfies Record<keyof typeof finds,HTMLCanvasElement>
const gearArt={} as Record<keyof typeof finds,HTMLCanvasElement>
for (const id of Object.keys(finds) as (keyof typeof finds)[]) {
  const {slot}=finds[id]
  const base=slot==='head'?crown:slot==='armor'?cuirass:slot==='shoes'?boots:slot==='charm'?ring:
    id==='falcon' || id==='cometBow'?bow:id==='crusher' || id==='breaker'?hammer:id==='starfire'?wand:blade
  gearArt[id]=tagged(base,marks[id])
}
export const icons: Record<Gear | Gift | Item | Spell | 'guard' | 'bag' | 'key' | 'chest' | 'star' | 'mp', HTMLCanvasElement> = {
  ...gearArt,...extras,
  bolt, frost, blink, guard: shield, bag, key, chest, star, mp: crystal, heart, hoof: tagged(boots,ring),
  spark: star, harvest: tagged(sprout,heart), focus: tagged(shield,crystal), comet: blink, tonic: treasures.tonic, mana: treasures.mana,
  bomb, rose: blade, wand, bell, fang, gem: crystal, thorn: briar, feather, shell: shield,
  kick: twin(boots), charge: tagged(boots,bolt), taunt: bell, shield, counter: tagged(shield,blade),
  chain: twin(bolt), fireball: flame, wall: layers([crystal,0,8,14],[crystal,10,8,14],[crystal,4,1,16]),
  meteor: tagged(flame,star), manaShield: tagged(shield,crystal), bloom: briar, roots,
  poison: bottle('#9cf53d','#2e9a56'), bunny, regrow: tagged(heart,sprout),
  decoy: pony(false,0,false,true), stab: fang, smoke: tagged(bomb,moon), swap,
  quiver: tagged(feather,boots), well: tagged(crystal,sprout), grace: tagged(blink,shield), luck: tagged(star,key), feast: tagged(biscuit,heart),
  moon:tagged(moon,feather), boots, crown, velvet:tagged(cuirass,ring), mail:cuirass, plate:tagged(cuirass,shield),
  slippers:tagged(boots,briar), laurel:tagged(crown,roots), helm:tagged(crown,boots),
  chime:tagged(bell,bunny), thunder:tagged(wand,bolt), eclipse:tagged(fang,moon),
  stealth:moon, knives:fan(fang), ambush:tagged(blink,fang), mirage:twin(moon), snare:spikes,
  cleave:blade, rally:heart, hammer, quake:tagged(hammer,spikes), fortify:tagged(shield,crown),
  prism:crystal, nova:tagged(frost,star), cometfall:fan(star), thornbolt:tagged(fang,sprout),
  seedling:sprout, briars:fan(briar), swarm:twin(bunny), wild:tagged(sprout,star),
  sunLance:paint(`
    ............xxxx
    .......y...xwcyx
    ..y...y...xwcyox
    ...y.....xwcyox.
    .....xx.xwcyox..
    ....xyoxwcyox..y
    yy..xcyycyox..y.
    .....xcyyox.....
    .....xiwyyxx....
    ....xinoxcyyx.yy
    ...xino.xxyox...
    ..xino....xx....
    .xyox..y.....y..
    xcyx....y.....y.
    xyx.............
    .x..............`),
  roar:paint(`
    ...........xx...
    ..x......x.xyxx.
    .xox...xxox.xcyx
    .xyox.xcyox..xox
    .xcyoxcyyox..xox
    xxxccyyyoox..xox
    xocyyyyobxx...xx
    xoyyyobxx.xox...
    xxbboxx...xcyx..
    .xvyox....xcyx..
    ..xvyox...xyox..
    ...xvyox.xyo.x..
    ....xvyox.x.xox.
    .....xvox..xcyx.
    ......xx..xyox..
    ..........xxx...`),
  thunderhead:paint(`
    .....xxxxx......
    ....xwwiittx....
    ...xwiittttnx...
    .xxwiitttttnxxx.
    xwiittttuuutttnx
    xitttuuxxxuuttux
    xntuuxxcyxuuuuvx
    .xxxxwcyoxxxxxx.
    ....xcoyx.......
    ..ixyyyyxxxx.i..
    .t.xoocccyx.t...
    ....xxxcyx......
    .i...xyox...i...
    t...xyox...t....
    ...xyxx.........
    ...xx...........`),
  timeLock:paint(`
    ..xxxxxxxxxxxx..
    .xwccccyyyyyox..
    ..xxxxxxxxxxxx..
    ..xwiiiiiiitx...
    ..xwiittttinx...
    ...xiittttnx....
    ....xwiitnx.....
    .....xwtnx......
    .....xitnx......
    ....xweitnx.....
    ...xweetitnx....
    ..xweeiittunx...
    ..xiiittttuux...
    ..xxxxxxxxxxxx..
    .xwccccyyyyyox..
    ..xxxxxxxxxxxx..`),
  vineCage:paint(`
    ......xx........
    ...x.xgfix..xx..
    ..xgxgfsx..xgfx.
    .xgfxfsx..xgffx.
    .xfsxx..xxgfsx..
    .xsx..xxgfsxx...
    .xfxxgffxx..xx..
    .xggffxx..xxgfx.
    xgfxsx.xxgfffsx.
    xfsx.xxgffxxsx..
    .xfsxggsxx.xfx..
    ..xffxx.xxgfx...
    .xggfsxxgfsx....
    xgfsxggffxx.....
    xxx..xxxx.......`),
  hunt:paint(`
    .....xx..xx.....
    ....xwwxxwwx....
    ....xwpxxhwx....
    ....xwpxxhwx....
    ..xxxwwwwwwxxx..
    .xg.xwwwwwwx.gx.
    xg.xwwxwwxwwx.gx
    xf.xwhwppwhwx.fx
    xs..xwwhhwwx..sx
    .xf..xxxxxx..fx.
    .xgf...xx...fgx.
    ..xgffxyyxffgx..
    ...xxxyccyxxx...
    ......xyyx......
    .......xx.......`),
  duskDart:paint(`
    ...........xxxxx
    ....l....xxwllax
    ....e..xxwwllaax
    ..lewelxelllaavx
    ....e...xlpaaavx
    ....l..xepxavvx.
    ......xepx.xvx..
    ..xx.xepx..xx...
    .xprxepx........
    .xpxepx..l..l...
    xrxeaxx...lel...
    xxpaxprx.lewel..
    xrxxxxxx..lel...
    xx........l.l...`),
  feint:paint(`
    ......xxx.......
    ....xxeex...xxx.
    ...xwelx...xwex.
    ..xwelx...xwelx.
    .xwllx...xwelax.
    .xllax..xwlalax.
    .xlavx..xlalavx.
    .xavx...xalavx..
    ..xx....xavvx...
    .xx......xxx....
    xelx....xx......
    xlvx...xwlx.....
    .xx....xlax.....
    ........xx......`),
  compass:tagged(scroll,star), flask:tagged(treasures.tonic,sprout), swift:tagged(boots,crown), winter:twin(frost),
  treasure:tagged(chest,crown), picnic:tagged(heart,sprout), powder:tagged(bomb,flame), sentry:tagged(bow,bolt),
  veil:tagged(moon,boots), cometBoots:tagged(boots,flame), study:tagged(scroll,wand), finisher:tagged(blade,crown),
  firstBlood:tagged(heart,blade), giant:tagged(hammer,crown), corner:tagged(heart,fang),
  quickEye:tagged(star,blade),overflow:tagged(treasures.tonic,shield),magnet:tagged(chest,crystal),
  glade:twin(sprout),renewal:tagged(star,heart),fortune:tagged(bag,star),moondrop:tagged(chest,moon),
  refuge:tagged(shield,heart),flint:tagged(flame,blade),aftershock:tagged(spikes,hammer),
  radiance:tagged(star,crystal),brambleGift:tagged(spikes,briar),mirrorGift:tagged(shield,moon),moonwell:tagged(moon,crystal),
}
const outfits=new Map<string,HTMLCanvasElement>()
export function adventurer(blue:boolean,role:Role,blink=false,outfit:Outfit={},scared=false,step=0) {
  const {weapon,head,armor,charm,shoes}=outfit
  const pose=step ? step+1 : Number(blink)
  const key=[blue,role,pose,weapon,scared,head,armor,charm,shoes].join()
  if (outfits.has(key)) return outfits.get(key)!
  const art=dressedPony(blue,role,blink && !step,step,scared,outfit)
  if (outfits.size>=96) outfits.delete(outfits.keys().next().value!)
  outfits.set(key,art)
  return art
}
export function copyIcon(icon: HTMLCanvasElement) {
  const g = surface(icon.width, icon.height)
  g.drawImage(icon, 0, 0)
  return g.canvas
}

// Each panel rebuild reuses its own drawings. Creating many thousands of
// separate 2D contexts during a long run can evict the main game canvas.
export class IconPool {
  private drawings: { source: HTMLCanvasElement; canvas: HTMLCanvasElement }[]=[]
  private index=0
  reset() { this.index=0 }
  copy(source: HTMLCanvasElement) {
    const index=this.index++
    const old=this.drawings[index]
    if (!old) {
      const canvas=copyIcon(source)
      this.drawings.push({source,canvas})
      return canvas
    }
    if (old.source!==source) {
      const canvas=old.canvas
      canvas.width=source.width
      canvas.height=source.height
      canvas.getContext('2d')!.drawImage(source,0,0)
      old.source=source
    }
    return old.canvas
  }
}
