import {sections,STAGE} from './route.js'
import {lineup} from './motor.js'
import {shortDrives,formatShortScore} from './short-drives.js'

const regions=[
  ['0–4','Lago di Sera','Lake and viaducts'],
  ['4–8','Bosco Verde','Waterfall and forest'],
  ['8–12','San Luca','Harbour and footbridge'],
  ['12–16','Val di Rocca','Tunnels and high bridge'],
  ['16–20','Passo delle Aquile','Cable cars and observatory'],
  ['20–24','Costa d’Oro','Punta Stella lighthouse']
]

const faqs=[
  ['Where can I play Strada Passo Sera online for free?','Select Play Now at the top of this page. You start at Lago di Sera in a Verona Corsa 6S. All three cars and the full 24 km road are free. You don’t need an account, a subscription or in-game purchases.'],
  ['Can I play on iPhone or Android?','Try Safari on iPhone or Chrome on Android. Your browser needs WebGL 2 and hardware acceleration. Hold the yellow pedal with one thumb and steer with the other. Rotate your phone for a wider view.'],
  ['Is there an app, APK or offline download?','This edition runs in your browser. You don’t need to install anything. It downloads game files after you press Play and needs an internet connection. We don’t offer an APK, an iOS app or an offline installer.'],
  ['Can I skip the timer and just drive?','Yes. During Lake sprint, open Pause and choose Free drive. To start without a challenge next time, choose Pause → Short drives and cycle Startup to Off. Choose Auto to bring back Lake sprint and chase your personal best.'],
  ['What are the bronze, silver and gold medal targets?','Cross the bridge in Lake sprint in 90, 60 or 40 seconds. Finish Alpine turns in 100, 70 or 45 seconds without hitting traffic or guardrails. In Lighthouse stop, come to a full stop within 15, 8 or 3 metres of the marker. Matching a target counts.'],
  ['How do I get a faster time on the full route?','Use Time Trial to practise without traffic. Compare your six sector times and repeat the stretch where you lost the most time in Free Drive. In a timed run, impacts and recoveries add time. Brake on the straight and accelerate when the bend opens up.'],
  ['How do I change cars or return to the lake?','Open the pause menu. Choose Change car to switch vehicles, or choose Route map → Lago di Sera to return to the first section in Free Drive.'],
  ['Is Strada Passo Sera an endless loop?','The road runs 24 km from Lago di Sera to the Punta Stella lighthouse. Each of the six regions is 4 km long. At the finish you get a result card. You can replay the route or change cars.'],
  ['Can I come back to a saved drive?','With local storage available, this browser keeps your settings, finishes and best times. If you have a saved Free Drive bookmark, Continue driving returns you to a parked car near your last location. Timed attempts don’t resume. Clearing site data removes local saves.'],
  ['Can I race a friend in Strada Passo Sera?','There’s no live multiplayer in this edition. The five drivers in Road Race are computer-controlled.'],
  ['Can I keep my score off the leaderboard?','Yes. Before you finish, turn off Auto-post anonymous scores under Play Now or Auto-post scores in the pause menu. On this local build, scores are stored only in your local browser storage. To withdraw a score, open its player leaderboard in the same browser and select Remove my score.'],
  ['Why is the first drive slow to load?','After Play, your browser loads the cars, road and scenery, then prepares the graphics. Give it time while the progress bar is moving. To repeat a drive without loading the site again, use Pause → Restart.'],
  ['What if I see a blank or black screen?','Open this page in Safari or Chrome outside any social app. Close other games and video tabs, then try a fresh tab with an up-to-date browser. If WebGL 2 cannot start, check graphics acceleration or try another device.'],
  ['Why is the car still at 0 when I tap the pedal?','Press and hold W (or ↑, or the yellow pedal on touch) until the speed rises. A quick tap may barely move the car.'],
  ['What if the game freezes or stutters while driving?','On default settings, the game automatically simplifies distant scenery, shadows and wet-road reflections if frame rates stay low. You can keep driving through the change. Traffic and handling stay the same.'],
  ['What other browser games are like Strada Passo Sera?','Try Slow Roads for endless scenery or Drift Boss for one-touch drifting on a phone. For a fixed mountain route, switchbacks and a timed bridge run, choose Lake sprint here.'],
  ['Who made Strada Passo Sera?','Leonxlnx and the Strada contributors made the original game. This local build adapts the MIT-licensed source (https://github.com/Leonxlnx/Strada).']
]

const goalsSummary=[
  ['Lake sprint','1,032 m','Cross the bridge in 90 seconds or less on a timed run. If traffic slows you down, wait for a clear straight to pass.'],
  ['Alpine turns','976 m','Finish in 100 seconds or less without touching a car or guardrail. Brake before you turn.'],
  ['Lighthouse stop','750 m to the marker','Brake to a stop within 15 metres of the marker. Stay still for a quarter of a second. A closer stop wins.']
]

export class Cover {
  constructor(app){
    this.app=app
    this.root=document.getElementById('cover')
    this.bar=document.getElementById('frameBar')
    this.touchTab=false
    if(!this.root||!this.bar)return
  }
  show(){
    if(!this.root)return
    if(!this._rendered){this.render();this.bind();this._rendered=true}
    this.sync()
    this.root.hidden=false
    if(this.bar)this.bar.hidden=true
    document.body.classList.add('has-cover')
    document.body.classList.remove('in-game')
  }
  hide(){
    if(!this.root)return
    this.root.hidden=true
    if(this.bar)this.bar.hidden=false
    document.body.classList.remove('has-cover')
    document.body.classList.add('in-game')
  }
  sync(){
    if(!this.root)return
    const p=this.app.prefs
    const saved=this.app.journey.saved
    const lakeBest=this.app.shortBook?.best('lake')
    const bestEl=this.root.querySelector('#coverBest')
    if(bestEl){
      bestEl.hidden=lakeBest==null
      if(lakeBest!=null)bestEl.textContent='LAKE SPRINT BEST '+formatShortScore(shortDrives[0],lakeBest)
    }
    const subEl=this.root.querySelector('#coverSaved')
    if(subEl){
      if(saved>0){
        const sec=sections[Math.min(sections.length-1,Math.floor(saved/STAGE))]
        const dist=p.imperial?(saved/1609.344).toFixed(2)+' mi':(saved/1000).toFixed(2)+' km'
        subEl.textContent='Saved drive · '+dist+' · '+sec.name
      }else{
        subEl.textContent='Cross the first bridge'
      }
    }
    const toggle=this.root.querySelector('#postSetting')
    if(toggle){
      toggle.setAttribute('aria-checked',String(!!p.autoPost))
      const b=toggle.querySelector('b')
      if(b)b.textContent=p.autoPost?'On':'Off'
    }
  }
  render(){
    const kbGuide=`<div class="hintsGrid">
      <div class="hintCard"><div class="keys"><kbd>W</kbd><kbd>↑</kbd></div><b>Accelerate</b><p>Hold W or ↑ to start Lake sprint. Release to coast.</p></div>
      <div class="hintCard"><div class="keys"><kbd>A</kbd><kbd>D</kbd></div><b>Steer</b><p>Use short taps for a gentle bend. The left and right arrows work too.</p></div>
      <div class="hintCard"><div class="keys"><kbd>S</kbd><kbd>↓</kbd></div><b>Brake &amp; reverse</b><p>Brake before the turn. Keep holding at a stop to back up.</p></div>
      <div class="hintCard"><div class="keys"><kbd>C</kbd><kbd>R</kbd><kbd>Esc</kbd></div><b>Camera &amp; recovery</b><p>Cycle views with C, recover with R and open the menu with Esc.</p></div>
    </div>`
    const touchGuide=`<div class="hintsGrid">
      <div class="hintCard"><span class="stepNum">01</span><b>Set off</b><p>Press and hold the yellow pedal. Slide your thumb down to ease off the gas as you approach the first bend.</p></div>
      <div class="hintCard"><span class="stepNum">02</span><b>Steer</b><p>Drag the wheel left or right with your other thumb. Small movements work best on the lake road.</p></div>
      <div class="hintCard"><span class="stepNum">03</span><b>Slow down</b><p>Slide onto the brake before a bend. Lift your thumb to coast. Holding the brake at a stop engages reverse.</p></div>
      <div class="hintCard"><span class="stepNum">04</span><b>Make it yours</b><p>Pause and open Settings → Touch to switch to arrows, change pedal sides or resize the controls.</p></div>
    </div>`
    this.root.innerHTML=`
      <header class="mast">
        <div class="wrap line">
          <a class="signature" href="#drive">
            <span class="badgeMark" aria-hidden="true">S</span>
            <span>Strada <small>Passo Sera</small></span>
          </a>
          <nav class="coverNav" aria-label="Main">
            <a href="#controls">How to play</a>
            <a href="#route">Route</a>
            <a href="#garage">Cars</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </header>

      <section id="drive" class="stage">
        <img class="stageBg" src="./plates/4.webp" alt="Verona sports car on the lake road in Strada Passo Sera">
        <div class="stageShade" aria-hidden="true"></div>
        <div class="wrap hero">
          <div class="location"><i class="tricolore" aria-hidden="true"></i><span>Italian Alps / Lago di Sera</span></div>
          <h1>Strada<br><span>Passo Sera</span></h1>
          <div class="heroObj">
            <span class="objLine">LAKE PRACTICE <i></i> 1.03 KM</span>
            <p id="coverSaved">Cross the first bridge</p>
            <p id="coverBest" class="coverBest" hidden></p>
          </div>
          <div class="launchRow">
            <button id="coverContinue" class="playBtn" type="button">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3.5v17L20 12z"/></svg>
              <span>Play now</span>
            </button>
            <span class="orKey">or press <kbd>W</kbd></span>
            <button id="coverNew" class="newBtn" type="button">New drive</button>
          </div>
          <button id="postSetting" class="postSwitch" type="button" role="switch" aria-checked="false">
            <span>Auto-post anonymous scores</span>
            <span class="pill"><i></i></span>
            <b>Off</b>
          </button>
          <div class="checkpoints" aria-hidden="true">
            <b>01</b><span>/ 06</span>
            <div class="cpBars"><i class="on"></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>
        </div>
      </section>

      <div class="ribbon">
        <div class="wrap line drivebar">
          <div class="mode"><span class="modeDot" aria-hidden="true"></span><strong>Short drives</strong><span>/ Free · No download · No sign-up</span></div>
          <nav class="ribbonNav">
            <a href="#short-drives">Short drives</a>
            <a href="#route">Route</a>
            <a href="#faq">FAQ</a>
          </nav>
        </div>
      </div>

      <main class="guide">
        <section id="controls" class="wrap guideSec">
          <div class="sectionHead">
            <h2>How to play</h2>
            <div class="modeSwitch">
              <button data-guide="kb" class="on" type="button">Keyboard</button>
              <button data-guide="touch" type="button">Touch</button>
            </div>
          </div>
          <div id="guideBody">${kbGuide}</div>
          <nav class="guideLinks">
            <a href="#short-drives">Short drives</a>
            <a href="#mobile">Phone tips</a>
            <a href="#faq">FAQ</a>
          </nav>
        </section>

        <section id="short-drives" class="wrap guideSec intro">
          <div class="eyebrow">The drive</div>
          <h2>What is Strada Passo Sera?</h2>
          <p>Strada Passo Sera is a free, single-player driving game set on a continuous Italian mountain road. You start beside the water in a <b>Verona Corsa 6S</b>. Take the first right past the guardrail and watch the trees close in. The next stretch opens onto a bridge with a clear view across the lake.</p>
          <h3>How to beat the three Short drives</h3>
          <p>Your first solo <b>Lake sprint</b> is practice. Hit the gas to start the clock. Repairs are automatic. After the bridge, drive another 500 metres or choose <b>Start timed run</b> to earn medals and set a personal best. Stay in Tour handling, brake before the first right turn and wait until you can see past the guardrail before passing a car.</p>
          <table class="goalsTable">
            <thead><tr><th>Drive</th><th>How to earn bronze</th></tr></thead>
            <tbody>
              ${goalsSummary.map(([n,d,desc])=>`<tr><td><b>${n}</b><small>${d}</small></td><td>${desc}</td></tr>`).join('')}
            </tbody>
          </table>
          <p>Tap the result to view your card, then choose <b>Save</b>. Keep driving for the full route or pick another challenge in <b>Pause → Short drives</b>. You can jump straight to the mountain pass or lighthouse.</p>
        </section>

        <section id="route" class="wrap guideSec">
          <div class="eyebrow">Lake to coast</div>
          <h2>The 24 km route</h2>
          <div class="splitRoute">
            <figure>
              <img src="./plates/9.webp" alt="Costa d’Oro coastal road in Strada Passo Sera">
              <figcaption><span>Costa d’Oro</span><b>23.55 km</b></figcaption>
            </figure>
            <table class="goalsTable">
              <thead><tr><th>KM</th><th>Region</th><th>Look for</th></tr></thead>
              <tbody>
                ${regions.map(([km,name,desc])=>`<tr><td>${km}</td><td><b>${name}</b></td><td>${desc}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section id="garage" class="wrap guideSec">
          <div class="eyebrow">The garage</div>
          <h2>Which car should I choose?</h2>
          <div class="carsGrid">
            <div class="carCol"><small>518 hp</small><b>Verona Corsa 6S</b><p>The starting car. Its twin-turbo flat six pulls smoothly out of tight corners.</p></div>
            <div class="carCol"><small>702 hp</small><b>Verona Falco R</b><p>A high-revving V10 and fast shifts. Leave room to brake before the tunnels.</p></div>
            <div class="carCol"><small>362 hp</small><b>Verona Strale 82</b><p>The lightest car, with a turbo V6 and a lively rear end. Ease onto the gas as you unwind the steering.</p></div>
          </div>
          <p class="carNote">Pause to change cars, switch modes or turn off automatic score posting. Explore the six regions at your own pace in Free Drive, chase a ghost in Time Trial or race five computer drivers in Road Race.</p>
        </section>

        <section id="mobile" class="wrap guideSec">
          <div class="eyebrow">On your phone</div>
          <h2>Playing on Android and iPhone</h2>
          <p>Use a recent version of Chrome on Android or Safari on iPhone. You need WebGL 2, hardware acceleration and a browser that can unpack the game files. Start on Auto and try landscape for a wider view. Use <b>Pause → Restart</b> to try again in the same game. <b>Exit game</b> returns to the cover.</p>
        </section>

        <section id="faq" class="wrap guideSec">
          <div class="eyebrow">Before you drive</div>
          <h2>Strada Passo Sera FAQ</h2>
          <div class="faqList">
            ${faqs.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
          </div>
          <nav class="guideLinks">
            <a href="#drive">Back to the game ↑</a>
          </nav>
        </section>
      </main>

      <footer class="coverFoot">
        <div class="wrap footInner">
          <div class="signature"><span class="badgeMark" aria-hidden="true">S</span><span>Strada Passo Sera</span></div>
          <p>Independent local edition of Strada, a game by Leonxlnx and Strada contributors (github.com/Leonxlnx/Strada). Game and original assets © 2026, used under the MIT license.</p>
        </div>
      </footer>
    `
    this._kbGuide=kbGuide
    this._touchGuide=touchGuide
  }
  bind(){
    const enter=(fresh=false)=>{
      this.hide()
      this.app.audio.sleep(false)
      this.app.audio.start()
      if(this.app.ready){
        if(fresh)this.app.restart(0,'drive')
        else if(this.app.journey.saved>0&&Math.abs(this.app.state.d-this.app.journey.saved)>55){
          this.app.restart(this.app.journey.saved,'drive')
        }
      }
      this.app.invalidate()
    }
    this.root.querySelector('#coverContinue')?.addEventListener('click',()=>enter(false))
    this.root.querySelector('#coverNew')?.addEventListener('click',()=>enter(true))
    addEventListener('keydown',e=>{
      if(!this.root.hidden&&(e.code==='KeyW'||e.code==='Enter')){
        e.preventDefault()
        enter(false)
      }
    })
    this.root.querySelector('#postSetting')?.addEventListener('click',()=>{
      this.app.prefs.autoPost=!this.app.prefs.autoPost
      this.app.save()
      this.sync()
    })
    this.root.querySelectorAll('[data-guide]').forEach(btn=>btn.addEventListener('click',()=>{
      const isTouch=btn.dataset.guide==='touch'
      this.root.querySelectorAll('[data-guide]').forEach(b=>b.classList.toggle('on',b===btn))
      const body=this.root.querySelector('#guideBody')
      if(body)body.innerHTML=isTouch?this._touchGuide:this._kbGuide
    }))
    this.bar.querySelector('#exitGame')?.addEventListener('click',()=>{
      this.app.journey.checkpoint(this.app.state,true)
      this.app.menu.close()
      this.app.audio.sleep(true)
      this.show()
    })
    this.bar.querySelector('#coverFullscreen')?.addEventListener('click',()=>this.app.fullscreen())
  }
}
