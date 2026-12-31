import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {parseHTML} from 'linkedom'
import {LightRig} from '../src/light.js'
import {Glance} from '../src/glance.js'
import {Renderer} from '../src/renderer.js'
import {WorkTimer} from '../src/driving-resolution.js'
import {LENGTH,STAGE} from '../src/route.js'
import {TextureLoader,Texture} from 'three'

const {window,document}=parseHTML(await readFile(new URL('../index.html',import.meta.url),'utf8'))
const saved=new Map()
Object.assign(globalThis,{
  window,document,devicePixelRatio:1,location:{search:''},
  Path2D:class{moveTo(){}lineTo(){}closePath(){}},matchMedia:()=>({matches:false}),
  localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k),removeItem:k=>saved.delete(k)},
  addEventListener:()=>{},requestAnimationFrame:()=>{}
})
window.HTMLElement.prototype.scrollIntoView=()=>{}
window.HTMLCanvasElement.prototype.getContext=()=>({
  setTransform:()=>{},save:()=>{},restore:()=>{},clip:()=>{},beginPath:()=>{},closePath:()=>{},
  arc:()=>{},moveTo:()=>{},lineTo:()=>{},clearRect:()=>{},fillRect:()=>{},rotate:()=>{},
  translate:()=>{},scale:()=>{},fill:()=>{},stroke:()=>{},setLineDash:()=>{},fillText:()=>{},
  createLinearGradient:()=>({addColorStop:()=>{}})
})
TextureLoader.prototype.loadAsync=async()=>new Texture()
globalThis.fetch=async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url)))
const {Strada}=await import('../src/main.js')

function fakeApp(){
  saved.clear()
  const a=new Strada()
  a.ready=true
  a.game={
    canvas:{clientWidth:1920,clientHeight:1200},rig:new LightRig({}),look:new Glance(),data:{},cockpit:{repair:()=>{}},
    resize:()=>{},crashes:{reset:()=>{},impact:()=>{}},trails:{reset:()=>{}},leaves:{reset:()=>{}},
    nature:{density:1},draw:()=>{},refine:()=>{},setFidelity:Renderer.prototype.setFidelity,u:new LightRig({}).u,
    sunCache:{},landscape:{configure:()=>{}},cubeTarget:{setSize:()=>{}},
    async changeCar(){},car:{setPaint:()=>{},setDesign:()=>{}}
  }
  a.workTimer=new WorkTimer({getExtension:()=>null})
  a.applyPrefs()
  a.hud.root.hidden=false
  a.menu.close()
  return a
}

test('Pause menu order, absent Private/Saved drive, and Sector times gate match original edition',async()=>{
  const a=fakeApp(),m=a.menu,s=a.state
  a.action('pause')
  const rows=[...document.querySelectorAll('#overlay .row')].map(el=>el.dataset.action)
  assert.deepEqual(rows,[
    'resume','gelatoLaunch','shortDrives','toggleAutoPost','garage','route','race','trial','photo','settings','controls','restart'
  ])
  assert(!rows.includes('lobby'))
  assert(!rows.includes('bookmark'))
  assert(!rows.includes('splits'))

  // Cross first 4 km sector boundary in Free Drive
  m.close()
  s.d=STAGE-.01;s.vel=30;s.runTime=108.916;s.tick({throttle:1})
  a.action('pause')
  const after=[...document.querySelectorAll('#overlay .row')].map(el=>el.dataset.action)
  assert(after.includes('splits'))
  await m.act('splits')
  assert.equal(m.page,'splits')
  const text=document.querySelector('.dataRows').textContent
  assert(text.includes('01 Lago di Sera')&&text.includes('02 Bosco Verde—'))
  const reloaded=new Strada()
  assert(reloaded.sectors.hasFree())
})

test('Short drives enforce practice, zero-contact, stop-hold, medals, and PB persistence',async()=>{
  const a=fakeApp(),m=a.menu,s=a.state
  // 1. Lake sprint first run is practice
  a.startShortDrive('lake')
  assert(s.shorting&&s.shortRun.practice&&s.trafficEnabled)
  s.d=1031.9;s.vel=25;s.runTime=28.458;s.tick({throttle:1})
  assert.equal(m.page,'shortFinish')
  assert.equal(a.shortBook.best('lake'),null)

  // 2. Second Lake sprint run is timed and records Gold PB
  await m.act('shortRetry')
  assert(!s.shortRun.practice)
  s.d=1031.9;s.vel=25;s.runTime=28.458;s.tick({throttle:1})
  assert.equal(m.page,'shortFinish')
  assert.equal(s.shortRun.medal,'Gold')
  assert(Math.abs(a.shortBook.best('lake')-(28.458+1/120))<1e-6)

  // 3. Alpine turns zero-contact rule
  a.startShortDrive('alpine')
  s.started=true;s.impact(4,1,false)
  assert(s.shortRun.contacted)
  s.d=17975.9;s.vel=25;s.runTime=35;s.tick({throttle:1})
  assert.equal(m.page,'shortFinish')
  assert.equal(s.shortRun.medal,'')
  assert.equal(a.shortBook.best('alpine'),null)

  // 4. Lighthouse stop 0.25s hold within 3m -> Gold
  a.startShortDrive('lighthouse')
  s.started=true;s.d=LENGTH-2.1;s.vel=0
  for(let i=0;i<35;i++)s.tick({throttle:0,brake:1})
  assert.equal(m.page,'shortFinish')
  assert.equal(s.shortRun.medal,'Gold')
  assert(a.shortBook.best('lighthouse')<=3)

  // 5. Auto-post toggle & PB persist across reload
  await m.act('shortDrives')
  assert.equal(a.prefs.autoPost,false)
  await m.act('toggleAutoPost')
  assert.equal(a.prefs.autoPost,true)
  const reopened=new Strada()
  assert.equal(reopened.prefs.autoPost,true)
  assert(Math.abs(reopened.shortBook.best('lake')-(28.458+1/120))<1e-6)
})

test('Gelato Delivery auto-throttles, counts down 1.06 km, and has Keep driving / Abandon delivery',async()=>{
  const a=fakeApp(),m=a.menu,s=a.state
  a.startGelato()
  assert(s.delivering&&s.gelato.remaining===1060)
  for(let i=0;i<120;i++)s.tick({throttle:0,brake:0,turn:0,hand:0})
  assert(s.vel>5&&s.gelato.remaining<1060)
  a.action('pause')
  const rows=[...document.querySelectorAll('#overlay .row')].map(el=>el.dataset.action)
  assert.deepEqual(rows,['resume','gelatoStartNow','abandonGelato'])
  await m.act('resume')
  s.d=s.gelato.targetD-.01;s.vel=20;s.tick({throttle:0,brake:0})
  assert.equal(m.page,'gelatoFinish')
})
