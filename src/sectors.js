import {STAGE,sections,timeStr} from './route.js'

const key='strada-passo-sera-sectors-1'
const freeKey='strada-passo-sera-free-sectors-1'
const full=sections.length
const clean=x=>Number.isFinite(x)&&x>0&&x<1e6
const speed=(v,imperial)=>Math.round(v*(imperial?.621371:1))+(imperial?' mph':' km/h')
const diff=t=>Math.abs(t)<.005?'±0.00':(t<0?'−':'+')+Math.abs(t).toFixed(2)
const tone=t=>t<-.005?'gain':t>.005?'loss':''
function reference(line,i){
  return line.split((i+1)*STAGE)-line.split(i*STAGE)
}

// Records are shared across the garage, like the personal best ghost.
// Only a valid, complete time trial changes the saved six-sector ideal.
export class SectorBook {
  constructor(offline=false){
    this.offline=offline
    this.best=[]
    this.free=Array(full).fill(null)
    this.result=null
    if(!offline){
      try{
        const data=JSON.parse(localStorage.getItem(key))
        if(Array.isArray(data)&&data.length===full&&data.every(clean))this.best=data
      }catch{ /* Timing still works when storage is disabled. */ }
      try{
        const raw=JSON.parse(localStorage.getItem(freeKey))
        if(Array.isArray(raw)&&raw.length===full){
          this.free=raw.map(r=>r&&clean(r.time)&&clean(r.peak)?{time:r.time,peak:r.peak}:null)
        }
      }catch{}
    }
  }
  hasFree(){return this.free.some(Boolean)}
  recordFree(i,elapsed,peak){
    if(i<0||i>=full||!clean(elapsed)||!clean(peak))return
    const prev=this.free[i]
    if(!prev)this.free[i]={time:elapsed,peak}
    else this.free[i]={time:Math.min(prev.time,elapsed),peak:Math.max(prev.peak,peak)}
    if(!this.offline)try{localStorage.setItem(freeKey,JSON.stringify(this.free))}catch{}
  }
  freeRows(imperial){
    return sections.map((sec,i)=>{
      const rec=this.free[i]
      return {
        num:String(i+1).padStart(2,'0'),
        name:sec.name,
        value:rec?timeStr(rec.time)+' · '+speed(rec.peak,imperial):'—'
      }
    })
  }
  outcome(s,trial,pref){
    const comparison=s.racing?trial.target(pref):null
    const name=comparison===trial.best&&comparison?'Best run':comparison?'Pace':'Top speed'
    const rows=s.sectorTimes.map((elapsed,j)=>{
      const i=s.sector-s.sectorTimes.length+j
      const peak=s.sectorPeaks[j]
      const delta=comparison?elapsed-reference(comparison,i):null
      const gain=Boolean(s.racing&&s.valid&&this.best[i]&&elapsed<this.best[i]-.0005)
      return {i,elapsed,peak,delta,gain}
    })
    return {name,rows,comparison:!!comparison}
  }
  finish(s,trial,pref){
    // Snapshot the old ghost before Trial.finish replaces it with a new one.
    this.result=this.outcome(s,trial,pref)
    if(!s.racing||!s.finished||!s.valid||s.sectorTimes.length!==full||!s.sectorTimes.every(clean))return
    this.best=s.sectorTimes.map((v,i)=>Math.min(v,this.best[i]||Infinity))
    if(!this.offline)try{localStorage.setItem(key,JSON.stringify(this.best))}catch{}
  }
  get ideal(){return this.best.length===full?this.best.reduce((a,b)=>a+b,0):0}
  notice(s,trial,pref){
    const last=this.outcome(s,trial,pref).rows.at(-1)
    if(!last)return ''
    return 'Sector '+s.sector+'   ·   '+timeStr(last.elapsed)+(last.delta!=null?'   '+diff(last.delta)+' s':'')
  }
  table(s,trial,p){
    const result=s.finished&&this.result?this.result:this.outcome(s,trial,p.rival)
    const {rows,name,comparison}=result
    const total=rows.reduce((t,v)=>t+v.elapsed,0)
    const peak=rows.reduce((t,v)=>Math.max(t,v.peak),0)
    const delta=rows.reduce((t,v)=>t+v.delta,0)
    const any=rows.some(r=>r.gain)
    const form=(label,elapsed,top,gap,record=false)=>
      '<tr><th scope="row">'+label+'</th><td class="'+(record?'record':'')+'">'+timeStr(elapsed)+'</td>'+
      '<td class="'+(comparison?tone(gap):'')+'">'+(comparison?diff(gap):speed(top,p.imperial))+'</td></tr>'
    const best=s.racing&&this.ideal?'<p class="ideal">Best sectors combined <b>'+timeStr(this.ideal)+'</b></p>':''
    return '<table class="lapChart"><thead><tr><th>Sector</th><th>Time</th><th>'+(comparison?'vs ':'')+name+'</th></tr></thead>'+
      '<tbody>'+rows.map(v=>form(sections[v.i].name,v.elapsed,v.peak,v.delta,v.gain)).join('')+'</tbody>'+
      '<tfoot>'+form('Total',total,peak,delta)+'</tfoot></table>'+
      (any?'<p class="recordNote">Gold marks a faster personal sector.</p>':'')+best
  }
}
