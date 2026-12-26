import {frequency,fleet} from './engine.js'

export function showLog(root,events,play){
 let selected=0
 const hits=events.filter(e=>!['miss','reset','shield'].includes(e.result))
 const label=e=>fleet[e.ship].name+' · '+frequency(e.carrier)+' MHz'
 root.innerHTML=`<section class="logbook"><small>FLIGHT RECORDER · ON THIS DEVICE</small>
 <h3>How you brought them home</h3>
 <p>${events.filter(e=>['shield','miss'].includes(e.result)).length} missed · ${hits.filter(e=>e.input==='Speech gesture').length} speech triggers · ${hits.filter(e=>e.assist).length} timing assists</p>
 <div class="markers" aria-label="Successful transmissions">${hits.map((e,i)=>`<button data-mark="${i}" aria-label="Link ${i+1}, ${label(e)}">${i+1}</button>`).join('')}</div>
 <div id="entry" aria-live="polite"></div><button id="listen">Hear pilot</button></section>`
 const buttons=[...root.querySelectorAll('[data-mark]')]
 function select(i){
  selected=i
  const e=hits[i]
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const before=events.filter(a=>a.ship===e.ship&&a.at<=e.at&&a.result==='miss').length
  root.querySelector('#entry').textContent=label(e)+' at '+e.at.toFixed(1)+' s. '+e.input+' sent at '+frequency(e.value)+' MHz'+(e.assist?' with timing assistance':'')+'. '+before+' previous misses on this ship.'
  root.querySelector('#listen').textContent='Hear '+fleet[e.ship].name+' again'
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 root.querySelector('#listen').onclick=()=>play(hits[selected].ship)
 select(0)
}
