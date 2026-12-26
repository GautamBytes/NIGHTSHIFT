import {locker,daily,badges,suits} from './rewards.js'
import {dress,outfit} from './cast.js'
import {framing} from './framing.js'
import {soundCheck} from './check.js'
import {showLog} from './logbook.js'
import {mission,fleet,clamp,frequency,steer} from './engine.js'
import {Radio} from './audio.js'
import {initSpace} from './space.js'
import {map} from './postcard.js'
const $=id=>document.getElementById(id),scene=initSpace($('space')),radio=new Radio()
let storage
try{storage=window.localStorage}catch{}
const rewards=locker(storage)
const cast=dress(fleet,rewards.suit)
let day=null
const modal=$('modal'),dial=$('receiver'),canvas=$('scope'),ctx=canvas.getContext('2d')
let log=[],losses=0,mode='',run,playing=false,tune=.5,wide=false,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let paused=false,session='',state='',age=0,scan=0,last=0,latest='',pollTimer,activity=0
const set=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
const event=(id,fn)=>$(id).onclick=fn
function show(page){document.body.dataset.view=page;cast.view(page);for(const id of ['landing','game','finish'])$(id).hidden=id!==page}
function voice(line){latest=line;set('voice',line);radio.speak(line)}
let guidance='',lastHintAt=-Infinity
let speechFresh=false,clueAt=Infinity,previousScore=null,lockMark=null,speechArmed=false,queuedUntil=0,movementOnly=false,destination=.5,head=false,gesture=false,seenPulse=0,expert=false,speed=1,mixed=false,flashUntil=0,seed=1,previous=''
function feedback(text){
 set('feedback',text);flashUntil=performance.now()+1450
}
function clue(){
 return run.storm&&run.ship===3&&run.band?'Second note: '+run.pattern[1]+'.':run.instruction
}
function intro(){
 const band=fleet[run.ship]
 if(run.storm&&run.ship===3&&run.band){
   clueAt=run.time+8
   voice('One note left. Wait for a hint, or press R.')
   return
 }
 if(mode==='SmartSpectra'&&gesture&&wide&&!expert){
   voice(band.name+'. Say bring them home once, then pause.')
   return
 }
 voice(band.name+'. '+(run.storm&&run.weather.id!=='clear'?run.weather.hint+'. ':'')+run.instruction+(expert&&(run.ship!==4||run.storm)&&run.ship>0?'':' Find '+frequency(run.target)+' megahertz.'))
}
function paint(){
 const w=canvas.width,h=canvas.height,band=run.width(wide)
 ctx.fillStyle='#110f32';ctx.fillRect(0,0,w,h)
 if(!expert||run.ship===0){
 ctx.fillStyle='#41f7dc42';ctx.fillRect((run.target-band)*w,0,2*band*w,h)
 }
 if(run.ship===1&&!expert){
 ctx.fillStyle='#f498722b';ctx.fillRect(.16*w,0,.18*w,h)
 ctx.fillStyle='#ffc490';ctx.fillText('DECOY',.25*w,h-10)
 }
 ctx.font='bold '+(innerWidth<660?36:25)+'px monospace';ctx.textAlign='center'
 for(let i=0;i<=100;i++){
  const x=i*w/100
  ctx.fillStyle=i%5?'#315062':'#88abbd'
  ctx.fillRect(x,0,2,i%5?11:25)
  if(i%(innerWidth<660?20:10)===0&&i>0&&i<100)ctx.fillText(100+i/5,x,54)
 }
 if(expert&&run.ship>0){
  ctx.fillStyle='#85eee52b'
  for(const tone of run.candidates){
    ctx.fillStyle=run.choice&&tone>.5?'#ff925645':'#85eee52b'
    ctx.fillRect((tone-band)*w,0,2*band*w,h)
    if(run.storm){
      ctx.fillStyle=run.choice&&tone>.5?'#ffad6885':'#85eee565'
      ctx.fillRect((tone-.025)*w,0,.05*w,h)
    }
  }
 }
 ctx.beginPath()
 const trail=run.trail.slice(-120)
 for(let i=0;i<trail.length;i++)ctx.lineTo((120-trail.length+i)*w/119,205-trail[i]*1.4)
 ctx.strokeStyle='#9184dc';ctx.lineWidth=4;ctx.stroke()
 for(const [x,col] of [[run.target,'#69ffe0'],[tune,'#ff944e']]){
 if(expert&&run.ship>0&&col==='#69ffe0')continue
 ctx.fillStyle=col;ctx.fillRect(x*w-3,0,6,h)
 ctx.beginPath();ctx.arc(x*w,123,11,0,7);ctx.fill()
 }
 if(lockMark&&performance.now()<lockMark.until){
   const x=lockMark.position*w
   ctx.strokeStyle='#fff6c8';ctx.lineWidth=5
   ctx.beginPath();ctx.arc(x,123,29,0,Math.PI*2);ctx.stroke()
   ctx.font='bold 24px monospace';ctx.fillStyle='#fff6c8';ctx.textAlign='center'
   ctx.fillText('LOCKED',Math.max(65,Math.min(w-65,x)),190)
 }
}
function soundState(){
 set('sound',radio.enabled?'Audio on':'Audio off');$('sound').setAttribute('aria-pressed',radio.enabled)
 set('motion',reduced?'Motion off':'Motion on');$('motion').setAttribute('aria-pressed',!reduced)
 cast.motion(reduced)
 scene({reduced})
}
soundState()
event('motion',()=>{reduced=!reduced;soundState()})
event('sound',()=>{radio.enabled=!radio.enabled;soundState();radio.start();if(!radio.enabled)radio.stop();else if(playing)radio.speak(latest)})
function dialog(title,html){
 set('title',title);$('content').innerHTML=html;modal.showModal()
}
event('close',()=>modal.close())
event('testAudio',()=>{
 dialog('Learn the signals','<div id="sound-check"></div><button class="primary" id="from-check">Start single-switch flight</button>')
 soundCheck($('sound-check'),radio,soundState)
 event('from-check',()=>begin('Single switch'))
})
event('guide',()=>{
 if(playing&&!paused)pause()
 dialog('Flight guide',`<p>Find five pilots across nine frequencies. Move the orange needle into the mint band and press Space or Transmit. There is no time limit in practice. You never need to hold your breath.</p><p>Low tones on your left mean tune down. High tones on the right mean tune up. A brighter centered ping means you’re in range. Each pilot’s message is captioned. Enable an English system voice for spoken cues.</p><p>Arrow keys or drag to tune. In single-switch mode, Space sends one transmission at the centered tone. The sweep continues automatically. In challenge mode both correct and incorrect carriers ping. Listen to the code and use the frequency to choose. A wrong note resets Sol’s code. S switches to one-switch scanning without losing progress. R repeats a cue, P pauses, D dims the screen, Escape returns home. Pause and leaving this page stop live capture.</p><button id="switch">Play with one switch</button><button id="demo">Play with simulated breathing</button>`)
 event('switch',()=>begin('Single switch'));event('demo',()=>begin('Simulation'))
})
const post=async(path,body)=>{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true})
 const result=await r.json();if(!r.ok)throw Error(result.error);return result}
async function disconnect(){
 queuedUntil=0
 clearTimeout(pollTimer)
 const id=session;session='';activity++
 if(id)try{await post('/stop',{session:id})}catch{set('diagnostic','Disconnected. Check the camera indicator.')}
}
function home(){
 playing=false;disconnect();radio.stop();document.body.classList.remove('black')
 log=[];$('debrief').replaceChildren();$('chart').getContext('2d').clearRect(0,0,1500,800);run=null;show('landing');scene({playing:false,won:false,progress:0,tune:.5})
}
event('home',home);event('exit',home);event('again',home)
async function live(resuming=false,storm=false,challenge=null){
 $('content').replaceChildren();const info=await (await fetch('/health')).json()
 dialog('Before the camera starts',`<p>SmartSpectra reads chest movement and breathing rate in Breath mode, or facial landmarks in Head steer. No microphone. Optional speaking detection uses visible mouth movement. Keep only consenting people in frame. Sit comfortably with your face and shoulders lit. Breathe normally.</p>
 <p>The game saves no video or raw trace. The tuner path stays in memory and shapes your optional postcard. Presage authenticates and measures usage online. Optional telemetry is off. <a href="https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy" target="_blank" rel="noreferrer">SDK privacy ↗</a></p>
 <p>Five-minute limit. Pause or end to stop capture. No medical assessment.</p>
 <a target="_blank" href="/setup.html">${info.configured?'Update key':'Set up free API key ↗'}</a>
 <label><input id="head" type="checkbox" ${resuming&&head?'checked':''}> Head steer · face only</label>
 <label><input id="movement" type="checkbox" ${resuming&&movementOnly?'checked':''}> Chest motion · use the movement trace even if breathing rate is uncertain. Other movement may affect tuning.</label>
 <p id="strategy"></p>
 <button id="guided-preset" type="button">Use hands-free setup</button>
 <div><button id="frame-check">Check framing locally</button> · Optional, no credits</div>
 <div id="frame-panel" hidden><div class="mirror"><video muted autoplay playsinline></video></div><p role="status"></p></div>
 <label><input id="gesture" type="checkbox"> Enable hands-free transmit. In Guided with Wide lock, say “bring them home” once to catch the next crossing within six seconds. Pause between calls. Any visible speech can trigger this. No words are recognized.</label><label><input id="consent" type="checkbox"> I consent to camera use and have confirmed free credits with no paid billing.</label>
 <button id="start" disabled class="primary">Start camera</button><button id="manual">Use manual tuning instead</button><p role="status" id="error"></p>`)
 const strategy=()=>set('strategy',$('head').checked?'Look straight ahead to center. Slide about 1 cm left or right. Keep looking at the screen.':'Breath · keep your upper chest visible. If tracking stalls, pause and resume with Head steer.')
 const selectInput=()=>{
   $('movement').disabled=$('head').checked
   if($('head').checked)$('movement').checked=false
   strategy()
   if($('movement').checked)set('strategy','Keep your upper chest in view and breathe normally. This measures movement only.')
 }
 $('head').onchange=selectInput
 $('movement').onchange=selectInput
 selectInput()
 event('guided-preset',()=>{
   $('head').checked=false
   $('movement').checked=true
   $('gesture').checked=true
   selectInput()
   set('strategy','Chest motion + visible speech selected. Breathe normally. Say “bring them home” once for each mint prompt.')
 })
 const stopPreview=framing(modal)
 const checkKey=async()=>{
  const ready=await fetch('/health').then(r=>r.json()).catch(()=>null)
  if(!modal.open||!$('consent')||$('consent').disabled)return
  $('start').disabled=!$('consent').checked||!ready?.configured||ready.active
  set('error',!ready?'Cannot reach local server.':!ready.configured?'No key saved yet. Use the setup link or play manually.':ready.active?'Another session is already using the camera.':'')
 }
 $('consent').onchange=checkKey
 window.addEventListener('focus',checkKey)
 modal.addEventListener('close',()=>window.removeEventListener('focus',checkKey),{once:true})
 await checkKey()
 event('manual',()=>begin('Manual',resuming,false,storm,challenge))
 event('start',async()=>{
 stopPreview()
 const generation=activity
 $('start').disabled=true;$('consent').disabled=true
 try{
 const previousHead=head,previousMotion=movementOnly
 movementOnly=$('movement').checked
 head=$('head').checked
 gesture=$('gesture').checked;seenPulse=0
 const result=await post('/start',{consent:true,free:true,gesture,head,movementOnly,storm:resuming?run.storm:storm})
 if(document.hidden||!modal.open||generation!==activity){await post('/stop',{session:result.session});return}
 if(resuming&&(previousHead!==head||previousMotion!==movementOnly))mixed=true
 session=result.session;begin('SmartSpectra',resuming,false,storm,challenge);poll(session)
 }catch(e){if($('error')){set('error',e.message);$('start').disabled=false;$('consent').disabled=false}}
 })
}
event('launch',()=>{radio.start();live()})
event('practice',()=>begin('Manual'))
function startStorm(isDaily=false){
 const challenge=isDaily?daily():null
 const forecast=challenge?mission(challenge.seed,null,true):null
 dialog(challenge?'Daily rescue':'Storm run',`<small>${challenge?challenge.key+' · UTC':'9 links · 2 routes'} · no timer</small>
 ${challenge?'<p>Everyone starts with the same route and weather. Finish to unlock Sunburst. A new flight begins at midnight UTC.</p>':''}
 <div class="forecast">${forecast?forecast.forecast.map((w,i)=>'<span>'+fleet[i].name+' · '+w.name+'</span>').join(''):'Weather changes between pilots. Watch for extra pings and shifting band widths.'}</div>
 <p>Tune to a band and transmit. The bright center strip earns 50 bonus points within 0.5 MHz of the signal. Chain clean hits for up to 50 extra points each.</p>
 <p>After Piper, every band pings. Follow the pilot’s clue. Lumi offers one shield or double precision. Miss after picking Boost and you lose its extra points. Remember Sol’s two notes. Wait eight seconds for a hint or press R.</p>
 <button class="primary" id="storm-manual">Fly with the dial</button>
 <button id="storm-switch">Use one switch</button>
 ${hosted?'':'<button id="storm-live">Set up camera</button>'}
 <p id="record"></p><small>Replay repeats the puzzle. New storm shuffles it.</small>`)
 set('record',challenge?'Daily best on this device · '+rewards.best(challenge):'Personal best on this device · '+best())
 event('storm-manual',()=>begin('Manual',false,false,true,challenge))
 event('storm-switch',()=>begin('Single switch',false,false,true,challenge))
 if(!hosted)event('storm-live',()=>{modal.close();live(false,true,challenge)})
}
event('storm',()=>startStorm())
event('remix',()=>startStorm())
function updateLocker(){
 set('locker','Crew locker · '+rewards.badges.length+'/5')
}
function openLocker(){
 dialog('Crew locker',`<small>Suit up · all five pilots</small>
 <div class="suits">${suits.map(([name,rule],i)=>`<button data-suit="${i}" aria-pressed="${i===rewards.suit}" ${rewards.unlocked(i)?'':'disabled'}><img src="${outfit(0,i,true)}" alt=""><b>${name}</b><span>${rewards.unlocked(i)?i===rewards.suit?'Equipped':'Equip':rule}</span></button>`).join('')}</div>
 <small>Mastery · ${rewards.badges.length} of 5</small>
 <p class="local">Finish the flight to keep your badges. Simulation is practice only.</p>
 ${badges.map(([name,rule],i)=>`<div class="badge ${rewards.badges.includes(i)?'owned':''}"><img src="${outfit(i,rewards.suit)}" alt=""><div><b>${fleet[i].name} · ${name}</b><br>${rule}</div><strong aria-label="${rewards.badges.includes(i)?'Earned':'Locked'}">${rewards.badges.includes(i)?'★':'☆'}</strong></div>`).join('')}
 <p class="local">${rewards.volatile?'Progress lasts for this tab only.':'Scores, suit choice and badges stay on this browser.'}</p>`)
 for(const btn of modal.querySelectorAll('[data-suit]'))btn.onclick=()=>{
  if(rewards.equip(Number(btn.dataset.suit))){cast.equip(rewards.suit);modal.close()}
 }
}
event('daily',()=>startStorm(true))
event('locker',openLocker)
updateLocker()
function best(points=0){
 try{
   const key='nightshift.storm.best.v2'
   const high=Number(localStorage.getItem(key))||0
   if(points>high)localStorage.setItem(key,String(points))
   return Math.max(high,points)
 }catch{return points}
}
function scoreboard(){
 const note=run.streak>=6?'MAX CHAIN':run.streak+' clean'
 set('points',run.points+' pts')
 set('streak',note)
 set('path',run.shield?'Shield ready':run.path==='shield'?'Shield spent':run.boost?'Boost · '+run.atRisk+' at risk':run.path==='boost'?'Boost lost':'Storm run')
 for(const [i,dot] of [...$('chain').children].entries())dot.className=i<run.locks?'linked':i===run.locks?'next':''
}
function award(line){
 set('award',line)
 if(reduced){
   $('award').style.opacity='1'
   clearTimeout(award.timer)
   award.timer=setTimeout(()=>{$('award').style.opacity='0'},1100)
   return
 }
 $('award').style.opacity=''
 $('award').animate([{transform:'translate(-50%,8px)',opacity:0},{transform:'translate(-50%,-4px)',opacity:1,offset:.15},{transform:'translate(-50%,-8px)',opacity:1,offset:.78},{transform:'translate(-50%,-16px)',opacity:0}],{duration:1100})

}
async function poll(id){
 if(session!==id)return
 try{
 const requested=performance.now()
 const r=await fetch('/signal',{headers:{'X-Session':id},signal:AbortSignal.timeout(1400)})
 const s=await r.json()
 if(session!==id)return
 if(!r.ok||s.state==='error'||s.state==='idle')throw Error(s.message||s.error||'Session ended')
 if(state==='ready'&&s.state!=='ready')losses++
 $('readiness').value=s.progress||0
 speechFresh=s.speechFresh===true
 speechArmed=s.armed===true
 if(s.state!=='ready'){queuedUntil=0;run.grace=0;run.lastCrossing=null}
 if(s.state==='ready'){
   if(state!=='ready'&&!run.cooldown)intro()
   guidance=''
 }else if(guidance!==s.message){
   guidance=s.message
   if(performance.now()-lastHintAt>3500){voice(guidance);lastHintAt=performance.now()}
   else set('voice',guidance)
 }
 const wasFresh=fresh()
 state=s.state;age=requested-(s.ageMs||0)
 if(state==='ready'){
   destination=clamp(s.value)
   if(!head||gesture||!wasFresh)tune=destination
   if(gesture&&s.pulse>seenPulse){
    seenPulse=s.pulse
    if(Number.isFinite(s.onsetValue)&&performance.now()-requested<450&&fresh()&&!run.cooldown&&queuedUntil<=performance.now()){
      if(wide&&!expert&&!run.inside(s.onsetValue,wide)&&run.grace<=0){
        if(queuedUntil<=performance.now())queuedUntil=performance.now()+6000
      }else transmit(s.onsetValue,'Speech gesture')
    }
    if(session!==id)return
   }
 }
 set('diagnostic','SmartSpectra · '+(head?'head steer':movementOnly?'chest motion':'chest trace')+' · '+s.state+' · '+(state==='ready'?s.ageMs+' ms since sample'+(s.angleWarning?(head?' · Angle warning, landmarks stable':movementOnly?' · Check your angle, motion only':' · Angle warning, chest signal stable'):''):Math.round(s.progress*100)+'% · '+s.message))
 pollTimer=setTimeout(()=>poll(id),75)
 }catch(e){if(session===id){pause();voice(e.message+' Camera stopped. Resume or use manual tuning.');set('diagnostic','Capture stopped')}}
}
function begin(kind,resume=false,same=false,storm=false,challenge=null){
 lockMark=null;modal.close();radio.start();$('controls').hidden=false;previous=''
 if(kind!=='SmartSpectra')disconnect()
 if(!resume||!run){
  previousScore=same&&storm?run.points:null
  clueAt=Infinity;log=[];losses=0;mixed=false;expert=storm;speed=1
  if(!same){day=challenge;seed=day?.seed??crypto.getRandomValues(new Uint32Array(1))[0]}
  run=mission(seed,same&&!storm?run.route[4]:null,storm)
  run.simulated=kind==='Simulation';tune=.5
 }else if(mode!==kind){mixed=true;run.grace=0}
 $('weather').hidden=!run.storm
 document.body.classList.remove('black');set('dark','Dark screen');mode=kind;playing=true;paused=false;scan=0;wide=kind==='SmartSpectra';state=wide?'starting':'ready'
 guidance='';lastHintAt=-Infinity
 $('signal-panel').hidden=kind!=='SmartSpectra';$('readiness').value=0;set('arming','Waiting')
 $('takeover').hidden=kind==='Single switch'
 $('score').hidden=!run.storm;$('fork').hidden=true
 $('level').hidden=run.storm
 set('award','')
 if(run.storm){
  set('route',day?'Daily '+day.key:'Flight '+seed.toString(36).toUpperCase())
  $('chain').innerHTML='<i></i>'.repeat(9)
  scoreboard()
 }
 flashUntil=0;set('level',expert?'Challenge':'Guided')
 $('speed').hidden=kind!=='Single switch';set('speed','Sweep 1×');set('takeover','Single switch')
 set('source',kind.toUpperCase()+(wide?(head?' / HEAD STEER':movementOnly?' / CHEST MOTION':' / BREATH'):' / CAMERA OFF'))
 set('help',kind==='Single switch'?'Press Space on the centered ping. The sweep continues automatically.':wide&&head?'Face forward. Slide about 1 cm left or right. Press Space on the centered ping.':wide?'Breathe normally. Transmit on the centered ping. Pause stops capture.':kind==='Simulation'?'Space sends on the centered ping. Synthetic input only.':'Drag the dial or use ← → to tune. R repeats a cue. D dims the screen.')
 if(wide&&gesture&&!expert)set('help','Speak once on the mint prompt. A queued call waits up to 6 seconds. Repeat only if the prompt returns.')
 set('diagnostic',wide?'Waiting for the first live sample.':'No camera data in use.')
 set('pause','Pause');set('assist',wide?'Wide lock on':'Wide lock off')
 $('send').disabled=false
 $('manualNow').hidden=kind==='Manual'
 dial.disabled=kind!=='Manual';renderFleet();show('game')
 scene({playing:true,won:false,progress:run.ship/5})
 if(wide)voice(head?'Camera warming up. Look straight ahead.':'Camera warming up. Breathe normally.');else intro()
}
function pause(){
 if(!playing)return
 if(paused&&mode==='SmartSpectra'){live(true);return}
 paused=!paused
 if(paused){$('feedback').classList.remove('speak-now');set('feedback','Paused');set('arming','Camera off');$('send').disabled=true;disconnect();radio.stop();document.body.classList.remove('black');set('dark','Dark screen');set('pause','Resume');set('direction','Paused');set('diagnostic','Paused · camera stopped')}
 else{set('pause','Pause');set('diagnostic','No camera data in use.');intro()}
}
event('takeover',()=>begin('Single switch',true))
event('manualNow',()=>begin('Manual',true))
event('pause',pause);event('repeat',()=>voice(run.storm&&!run.cooldown?clue():latest))
event('quick',()=>begin('Single switch'))
event('replay',()=>begin(mode==='SmartSpectra'?'Manual':mode,false,true,run.storm))
event('speed',()=>{speed=speed===1?.6:speed===.6?1.3:1;set('speed','Sweep '+speed+'×')})
event('level',()=>{expert=!expert;set('level',expert?'Challenge':'Guided');if(!paused)intro()})
event('send',()=>transmit())
event('assist',()=>{wide=!wide;set('assist',wide?'Wide lock on':'Wide lock off')})
function dark(){
 if(!playing||paused)return
 if(!radio.enabled&&!document.body.classList.contains('black')){feedback('Switch audio on before dark mode.');return}
 const on=document.body.classList.toggle('black');set('dark',on?'Restore':'Dark screen')
 if(on)radio.speak('Dark mode. Press D to restore. '+latest)
}
event('dark',dark)
document.addEventListener('click',e=>{if(document.body.classList.contains('black')){e.preventDefault();e.stopPropagation();dark()}},true)
dial.oninput=()=>{if(!paused)tune=Number(dial.value)/1000}
document.addEventListener('keydown',e=>{
 if(modal.open||!playing)return
 if(e.key==='Escape')home()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
 if(mode==='Manual'&&!paused){e.preventDefault();tune=clamp(tune+(e.key==='ArrowLeft'?-1:1)*.01)}
 }
 if(e.repeat)return
 if(e.code==='Space'&&!paused){e.preventDefault();transmit()}
 if(e.code==='KeyP')pause()
 if(e.code==='KeyS'&&!paused&&mode!=='Single switch'){const wasDark=document.body.classList.contains('black');begin('Single switch',true);if(wasDark)dark()}
 if(e.code==='KeyR')voice(run.storm&&!run.cooldown?clue():latest)
 if(e.code==='KeyD')dark()
})
window.addEventListener('pagehide',disconnect)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session&&!paused)pause()})
event('export',()=>{const a=document.createElement('a');a.href=$('chart').toDataURL('image/png');a.download='Nightshift-constellation.png';a.click()})
function fresh(){return state==='ready'&&(mode!=='SmartSpectra'||performance.now()-age<(head?450:1250))}
function transmit(value=tune,input=mode,queued=false){
 if(!playing||paused||!fresh()||run.cooldown||modal.open)return
 queuedUntil=0
 const choosing=run.choice
 const entry={at:run.time,ship:run.ship,carrier:run.target,value,input,assist:queued||!run.inside(value,wide)}
 const locked=run.inside(value,wide)?value:run.lastCrossing
 const boosted=run.boost,pointsBefore=run.points
 const result=run.send(value,{valid:fresh(),wide,assisted:mode!=='Manual'&&!expert})
 if(result==='blocked')return
 if(run.storm){
  clueAt=Infinity
  scoreboard()
  if(result==='shield'){feedback('Shield caught the miss. Keep going.');radio.ping(380);award('SHIELD USED')}
  else if(result!=='miss'){
   const a=run.lastAward
   if(choosing){entry.carrier=a.target;entry.assist=false}
   award((choosing?run.path.toUpperCase():a.perfect?'PERFECT':'LINK')+'  +'+(run.points-pointsBefore))
  }
 }
 log.push({...entry,result})
 if(result==='shield')return
 if(result==='miss'){
  feedback(run.ship===3?'Echo reset · start again':'Missed the carrier · try again')
  if(boosted){
   award('BOOST LOST')
   feedback('Boost lost · −'+(pointsBefore-run.points)+' pts'+(run.ship===3?' · code reset':''))
  }
  radio.ping(145,0,.23)
  if(!wide&&run.errors%2===0){feedback('Try Wide lock for a larger target.');flashUntil=performance.now()+3600}
  if(run.ship===3){
   const provisional=log.findLast(e=>e.ship===3&&e.result==='relay')
   if(provisional)provisional.result='reset'
   intro()
  }
  return
 }
 $('fork').hidden=true
 lockMark={position:choosing?value:locked,until:performance.now()+400}
 set('direction','Routing…');$('send').disabled=true
 if(result==='relay'){
  feedback('Relay linked');radio.ping(890,0,.38);set('voice','Signal linked. Find the next carrier.')
 }else if(result==='saved'||result==='home'){
  const i=run.ship-1
  cast.rescue(i)
  latest=radio.rescue(i)
  if(i<2)feedback('Saved beacon · '+frequency(run.route[4][i])+' MHz')
  set('voice',fleet[i].name+' · “'+latest+'”')
  radio.ping(result==='home'?920:960,0,.6)
  if(i>=2)feedback('Rescue confirmed')
  scene({progress:run.ship/5,won:result==='home'})
  if(result==='home'){
   $('echo').hidden=true;const final=run
   const oldDaily=day?rewards.best(day):0
   const prizes=rewards.finish(run,day)
   updateLocker()
   playing=false;disconnect();document.body.classList.remove('black');set('dark','Dark screen')
   $('feedback').classList.remove('speak-now');set('feedback','All ships home');set('arming','Camera off')
   set('saved','5 / 5 HOME');set('pilot','Nova');set('callsign','Transport 05 · HOME ✓')
   set('diagnostic','Shift complete · capture stopped')
   set('direction','Signal received');set('charge','9 / 9 links')
   $('controls').hidden=true;$('send').disabled=true
   renderFleet()
   setTimeout(()=>{
    if(run!==final||playing)return
    const label=mixed?'Mixed controls':mode==='SmartSpectra'?mode+(head?' Head steer':movementOnly?' Chest motion':' Breath'):mode
    set('summary',label+' · 9 links · '+run.errors+' missed calls · '+Math.round(run.time)+' seconds. Your route is written in the stars.')
    map($('chart'),run,label)
    $('chart').setAttribute('aria-label',run.rescues.map((r,i)=>fleet[i].name+' at '+frequency(r.locked)+' megahertz').join('. '))
    if(!reduced)$('chart').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}],{duration:1100,easing:'ease-out'})
    set('echo-result','Nova came home on '+frequency(run.route[4][2])+' MHz, halfway between Piper ('+frequency(run.route[4][0])+') and Atlas ('+frequency(run.route[4][1])+').')
    showLog($('debrief'),log,i=>{radio.start();if(radio.enabled)radio.rescue(i);else set('summary','Enable audio to hear the crew.')})
    if(losses)$('summary').textContent+=' Tracking paused '+losses+ (losses===1?' time.':' times.')
    $('result').hidden=!run.storm
    if(run.storm){
     const previousBest=day?oldDaily:best()
     const high=day?Math.max(oldDaily,run.points):best(run.points)
     const delta=previousScore===null?'':(' · '+(run.points>=previousScore?'+':'')+(run.points-previousScore)+' vs last run')
     set('result',(run.points>previousBest?'New best! ':'')+run.points+' pts · '+run.perfect+'/9 precise links · '+(run.boost?'Boost kept':run.path==='boost'?'Boost lost':run.shield?'Shield intact':'Shield used')+(day?' · Daily best ':' · Best ')+high+delta)
    }
    const wins=[...prizes.earned.map(i=>badges[i][0]),...prizes.suits.map(name=>name+' suit')]
    $('earned').hidden=!wins.length
    if(wins.length){
     $('earned').innerHTML='<small>Unlocked this flight</small><p>'+wins.join(' · ')+'</p><button id="claim">Open crew locker</button>'
     event('claim',openLocker)
    }
    show('finish')
    radio.speak('Piper left the porch light on. Nova made it home. Your constellation is ready.')
   },4800)
  }
 }
}
function renderFleet(){
 cast.pilot(Math.min(4,run.ship-(run.cooldown>0&&run.band===0?1:0)))
 $('fleet').innerHTML=fleet.map((s,i)=>'<span class="'+(i<run.ship?'safe':i===run.ship?'now':'')+'"><img alt="" src="'+outfit(i,rewards.suit)+'">'+(i<run.ship?'✓':'0'+(i+1))+' <b>'+s.name+'</b></span>').join('')
}
function tick(ms){
 requestAnimationFrame(tick)
 const dt=Math.min(.1,(ms-last)/1000);last=ms
 if(!playing||paused)return
 if(mode==='Simulation')tune=.5+.39*Math.sin(run.time*1.7)
 if(mode==='Single switch'){scan+=dt*speed;tune=.5+.44*Math.sin(scan*.85)}
 const valid=fresh()
 if(valid&&head&&!gesture&&mode==='SmartSpectra')tune=steer(tune,destination,dt)
 const ev=run.step(tune,dt,{valid,wide})
 if(valid&&run.storm&&run.ship===3&&run.band===1&&run.time>=clueAt){
  clueAt=Infinity
  voice(clue())
 }
 if(!valid||expert||!wide||run.cooldown||ms>=queuedUntil)queuedUntil=0
 if(queuedUntil&&run.inside(tune,wide)){
   transmit(tune,'Speech gesture',true)
   return
 }
 const delta=run.target-tune,inside=run.inside(tune,wide)
 const puzzle=expert&&run.ship>0
 const dialTarget=puzzle?run.candidates.reduce((a,b)=>Math.abs(tune-a)<Math.abs(tune-b)?a:b):run.target
 const audible=puzzle?Math.abs(tune-dialTarget)<=run.width(wide):inside
 if(ev==='resume'&&valid)intro()
 $('send').disabled=!valid||run.cooldown>0
 if(puzzle&&valid&&audible&&!run.cooldown&&radio.station!==0)radio.speak(dialTarget<.4?'Low':dialTarget>.6?'High':'Center')
 if(valid&&!run.cooldown)radio.cue(dialTarget-tune,audible,ms/1000)
 const pilot=fleet[run.ship-(run.cooldown>0&&run.band===0?1:0)]
 if(run.storm){
   const weather=run.weather
   set('weather',run.cooldown?'Relay linked · stand by':weather.name+' · '+weather.hint)
   if($('weather').dataset.sky!==weather.id)$('weather').dataset.sky=weather.id
 }
 const shown=mode+run.ship+pilot.name
 if(previous!==shown){renderFleet();previous=shown}
 set('pilot',pilot.name);set('saved',run.ship+' / 5 HOME')
 set('callsign',pilot.call+(run.cooldown>0&&run.band===0?' · HOME ✓':' · '+pilot.task))
 $('fork').hidden=!run.choice||!!run.cooldown
 $('echo').hidden=run.ship!==4||run.cooldown>0
 if(!$('echo').hidden){
   for(const [j,el] of [...$('echo').children].entries()){
    const index=run.storm&&run.reverse&&j<2?1-j:j
   el.className=run.storm?(run.band>index?'met':''):run.band===j?'lit':run.band>j?'met':''
    el.textContent=['PIPER','ATLAS','MIDPOINT'][j]+'  '+(expert&&j===2&&run.band<3?'?':frequency(run.route[4][j]))
   }
 }
 set('brief',!valid&&guidance?guidance:run.cooldown?'Routing transmission…':run.instruction)
 set('freq',frequency(tune));dial.setAttribute('aria-valuetext',frequency(tune)+' megahertz');dial.value=String(Math.round(tune*1000))
 set('direction',!valid?(state==='calibrating'?'Calibrating':'Waiting for signal'):run.cooldown?'Routing…':audible?(puzzle?'Carrier found':'In range'):dialTarget<tune?(head&&mode==='SmartSpectra'?'← Shift left':'← Tune lower'):(head&&mode==='SmartSpectra'?'Shift right →':'Tune higher →'))
 set('charge',(expert?'':frequency(run.target)+' MHz · ')+(run.band+1)+' / '+pilot.bands.length)
 const canSpeak=mode==='SmartSpectra'&&gesture&&valid&&speechArmed&&!run.cooldown&&!queuedUntil
 $('feedback').classList.toggle('speak-now',canSpeak&&wide&&!expert)
 if(mode==='SmartSpectra')set('arming',!gesture?'Button transmit':!valid?(state==='calibrating'?'Calibrating':'Waiting for signal'):run.cooldown?'Stand by':queuedUntil?'Call queued':!speechFresh?'Face the camera':canSpeak?'Speech ready':'Pause speaking to arm')
 if(run.choice&&valid&&!run.cooldown)set('feedback',audible?(dialTarget===.5?'Decoy · tune away':dialTarget<.5?'Transmit for Shield':'Transmit for Boost'):'Tune low or high')
 else if(queuedUntil)set('feedback','Call received · waiting for crossing · '+Math.ceil((queuedUntil-ms)/1000)+'s')
 else if(mode==='SmartSpectra'&&valid&&gesture&&!run.cooldown&&wide&&!expert)set('feedback',$('arming').textContent==='Speech ready'?'Say “bring them home” · '+(run.locks+1)+'/9':speechFresh?'Pause speaking to arm':'Waiting for a clear view of your mouth')
 else if(ms>=flashUntil)set('feedback',!valid?(state==='calibrating'?'Calibrating · '+Math.round($('readiness').value*100)+'%':'Signal paused'):run.cooldown?'Stand by':audible?(puzzle?'Check the code before sending':mode==='SmartSpectra'&&gesture?($('arming').textContent==='Speech ready'?'Say “relay” now':'Pause speaking to arm'):'Send now'):mode==='SmartSpectra'&&gesture?'Say “relay” on the centered ping':'Press Space on the centered ping')
 $('send').classList.toggle('ready',valid&&audible&&!run.cooldown)
 paint();scene({tune,progress:run.ship/5})
}
requestAnimationFrame(tick)

const hosted=location.pathname.startsWith('/NIGHTSHIFT/')||location.hostname!=='127.0.0.1'&&location.hostname!=='localhost'
function walkthrough(){
 dialog('Bring Piper home',`
 <small>01 / Try the radio · camera off</small>
 <p>Try the three sounds below. Press Space or tap Transmit on the bright center ping to rescue Piper. He’ll tell you who’s missing.</p>
 <div id="tour-cues"></div>
 <button id="tour-play" class="primary">Rescue Piper with one switch</button>
 <small>02 / See the live test</small>
 <p>SmartSpectra runs on the local computer. The camera reads chest movement to tune and visible speech to call. No microphone. The browser edition never asks for a key. For a harder flight, choose Storm Run on the home screen.</p>
 <p><a href="https://gautambytes.github.io/NIGHTSHIFT/film.html">Watch 90 seconds ↗</a> · <a href="https://github.com/GautamBytes/NIGHTSHIFT#live-setup">Run the SDK ↗</a></p>`)
 soundCheck($('tour-cues'),radio,soundState)
 event('tour-play',()=>begin('Single switch'))
}
event('tour',walkthrough)
if(hosted){
 set('launch','Play now ▶')
 event('launch',()=>begin('Single switch'))
 set('quick','Watch the 90-second demo →')
 event('quick',()=>location.assign('./film.html'))
 set('source-note','Browser edition · camera off')
 $('landing').querySelector('p').innerHTML='Five pilots lost in a solar storm.<br>Catch the bright ping and bring them home.'
}
if(location.hash==='#tour')walkthrough()
if(location.hash==='#storm')startStorm()
if(location.hash==='#daily')startStorm(true)
