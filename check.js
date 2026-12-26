const cues=[['Lower',285,-.82],['On target',790,0],['Higher',520,.82]]
export function soundCheck(root,radio,changed){
 root.innerHTML=`<div class="check">
 <small>Sound check · no camera</small>
 <p>Try the three cues at a comfortable volume. In mono, pitch still tells you which way to move.</p>
 <div class="pads">${cues.map(([title],i)=>`<button data-note="${i}">${['←','●','→'][i]} ${title}</button>`).join('')}</div>
 <label><input type="checkbox" id="mono" ${radio.mono?'checked':''}> Use one speaker (mono)</label>
 <p id="heard" role="status">Select a cue to hear it.</p>
 </div>`
 root.querySelector('#mono').onchange=e=>{radio.mono=e.target.checked}
 for(const el of root.querySelectorAll('[data-note]')){
  el.onclick=()=>{
   const [name,hz,pan]=cues[Number(el.dataset.note)]
   radio.enabled=true;radio.start();changed()
   radio.ping(hz,pan,.42)
   root.querySelector('#heard').textContent=name+' · '+hz+' Hz · '+(radio.mono?'mono':pan<0?'left':pan>0?'right':'both ears')
  }
 }
}
