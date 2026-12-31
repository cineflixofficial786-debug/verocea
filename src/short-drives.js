import {LENGTH,clamp,timeStr} from './route.js'

const storeKey='strada-passo-sera-short-1'
export const startupNames=['Auto','Learn','Beat best','Off']
export const shortDrives=[
  {
    id:'lake',
    name:'Lake sprint',
    tagline:'Cross the first bridge',
    distanceLabel:'1,032 m',
    thumb:'./plates/2.webp',
    startD:0,
    endD:1032,
    unit:'time',
    targets:[90,60,40],
    rivals:['1:30','1:00','0:40'],
    rivalNames:['Pippo','Lina','Enzo'],
    rules:'Cross the bridge. The clock starts on the gas. Bronze 90s · Silver 60s · Gold 40s. First solo sprint is practice. Auto repairs are on. Your next sprint counts.'
  },
  {
    id:'alpine',
    name:'Alpine turns',
    tagline:'Avoid cars and guardrails',
    distanceLabel:'976 m',
    thumb:'./plates/5.webp',
    startD:17000,
    endD:17976,
    unit:'time',
    targets:[100,70,45],
    rivals:['1:40','1:10','0:45'],
    rivalNames:['Pippo','Lina','Enzo'],
    rules:'Finish the 976 m alpine stretch with zero car or guardrail contact.'
  },
  {
    id:'lighthouse',
    name:'Lighthouse stop',
    tagline:'Stop by the lighthouse',
    distanceLabel:'750 m to marker',
    thumb:'./plates/9.webp',
    startD:LENGTH-750,
    endD:LENGTH,
    unit:'distance',
    targets:[15,8,3],
    rivals:['15.0 m','8.0 m','3.0 m'],
    rivalNames:['Pippo','Lina','Enzo'],
    rules:'Come to a full stop within 15 m of the Punta Stella lighthouse marker and stay still for 0.25 s. Closer wins.'
  }
]

export function shortDriveById(id){
  return shortDrives.find(d=>d.id===id)||shortDrives[0]
}

export function medalFor(drive,value){
  if(!(value>=0)||!Number.isFinite(value))return ''
  const [bronze,silver,gold]=drive.targets
  if(value<=gold)return 'Gold'
  if(value<=silver)return 'Silver'
  if(value<=bronze)return 'Bronze'
  return ''
}

export function formatShortScore(drive,value){
  if(!(value>=0)||!Number.isFinite(value))return '—'
  if(drive.unit==='distance')return value.toFixed(1)+' m'
  return timeStr(value)
}

export class ShortDriveBook {
  constructor(offline=false){
    this.offline=offline
    this.data={
      bests:{},
      medals:{},
      boards:{lake:[],alpine:[],lighthouse:[]},
      practiced:{lake:false},
      playerLabel:'Driver #'+String(100+Math.floor(Math.random()*900))
    }
    if(!offline){
      try{
        const raw=JSON.parse(localStorage.getItem(storeKey))
        if(raw&&typeof raw==='object'){
          if(raw.bests)this.data.bests=raw.bests
          if(raw.medals)this.data.medals=raw.medals
          if(raw.boards)for(const k of ['lake','alpine','lighthouse'])if(Array.isArray(raw.boards[k]))this.data.boards[k]=raw.boards[k]
          if(raw.practiced)this.data.practiced={...this.data.practiced,...raw.practiced}
          if(typeof raw.playerLabel==='string'&&raw.playerLabel)this.data.playerLabel=raw.playerLabel
        }
      }catch{}
    }
  }
  save(){
    if(this.offline)return
    try{localStorage.setItem(storeKey,JSON.stringify(this.data))}catch{}
  }
  best(id){
    const v=this.data.bests[id]
    return Number.isFinite(v)&&v>=0?v:null
  }
  medal(id){
    return this.data.medals[id]||''
  }
  listSummary(drive){
    const b=this.best(drive.id),m=this.medal(drive.id)
    if(b!=null)return (m?m+' · ':'')+formatShortScore(drive,b)
    return drive.tagline
  }
  isPractice(id,startupPref){
    if(id!=='lake')return false
    if(startupPref===1)return true
    if(startupPref===2)return false
    return !this.data.practiced.lake
  }
  markPracticed(id){
    if(id==='lake'){this.data.practiced.lake=true;this.save()}
  }
  record(id,value,autoPost=false){
    const drive=shortDriveById(id)
    const prev=this.best(id)
    const isPB=prev==null||value<prev
    if(isPB){
      this.data.bests[id]=value
      const m=medalFor(drive,value)
      if(m)this.data.medals[id]=m
    }
    if(autoPost)this.postToBoard(id,value)
    this.save()
    return {isPB,medal:medalFor(drive,value)}
  }
  postToBoard(id,value){
    const board=this.data.boards[id]||(this.data.boards[id]=[])
    const label=this.data.playerLabel
    const existing=board.find(e=>e.mine)
    if(existing){
      if(value<existing.score)existing.score=value
    }else{
      board.push({label,score:value,mine:true})
    }
    board.sort((a,b)=>a.score-b.score)
    this.save()
  }
  removeMyScore(id){
    const board=this.data.boards[id]
    if(!board)return
    this.data.boards[id]=board.filter(e=>!e.mine)
    this.save()
  }
  board(id){
    return this.data.boards[id]||[]
  }
}

export function createShortRun(id,practice=false){
  const drive=shortDriveById(id)
  return {
    id:drive.id,
    drive,
    practice,
    contacted:false,
    stillTime:0,
    stopDistance:null,
    result:null,
    medal:'',
    isPB:false,
    savedToBoard:false
  }
}

export function createGelatoRun(startD){
  const clampedStart=clamp(startD,0,Math.max(0,LENGTH-1100))
  return {
    startD:clampedStart,
    targetD:clampedStart+1060,
    remaining:1060,
    time:0
  }
}
