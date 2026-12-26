export const lines = [
  "Piper here. I'm safe. Please, find my sister Nova.",
  "Atlas to relay. Her beacon's gone. I've got a faint echo.",
  "Lumi here. That's her! Sending up my last flare.",
  "Sol to relay. I see the flare. Nova, follow my lights.",
  "Piper? It's me. Leave the porch light on. I'm coming home."
]

export class Radio {
 enabled=true
 mono=false
 next=0
 station=null
 start(){
  if(!this.ctx&&window.AudioContext)this.ctx=new AudioContext()
  this.ctx?.resume().catch(()=>{})
  if(this.enabled&&!this.voices&&window.Audio){
   this.voices=lines.map((_,i)=>new Audio('./voices/'+i+'.wav'))
  }
 }
 silence(){
  window.speechSynthesis?.cancel()
  this.clip?.pause()
  this.clip=null
 }
 stop(){
  this.silence()
  this.queue=''
  this.station=null
  this.next=0
 }
 speak(line){
  const index=lines.indexOf(line)
  if(index>=0)return this.rescue(index)
  this.silence()
  this.say(line)
 }
 say(line){
  this.queue=line
  if(!this.enabled||!window.speechSynthesis)return
  const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
  if(!voice)return
  const utterance=new SpeechSynthesisUtterance(line)
  utterance.voice=voice
  utterance.rate=1.08
  speechSynthesis.speak(utterance)
 }
 rescue(i){
  const line=lines[i]
  this.silence()
  this.queue=line
  if(!this.enabled)return line
  const clip=this.voices?.[i]
  if(!clip){this.say(line);return line}
  this.staticBurst(.3)
  this.clip=clip
  clip.currentTime=0
  clip.play().catch(()=>{if(this.clip===clip)this.say(line)})
  return line
 }
 staticBurst(distance){
  const c=this.ctx
  if(!this.enabled||!c)return
  if(!this.noise){
   this.noise=c.createBuffer(1,Math.round(c.sampleRate*.16),c.sampleRate)
   const samples=this.noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1
  }
  const src=c.createBufferSource(),band=c.createBiquadFilter(),gain=c.createGain(),t=c.currentTime
  src.buffer=this.noise
  band.type='bandpass'
  band.frequency.value=1650
  band.Q.value=.85
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(.012+.03*Math.min(distance,1),t+.014)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.15)
  src.connect(band).connect(gain).connect(c.destination)
  src.start(t)
 }
 ping(hz,pan=0,seconds=.12,level=.06){
  const c=this.ctx
  if(!this.enabled||!c)return
  const osc=c.createOscillator(),gain=c.createGain(),pos=c.createStereoPanner(),t=c.currentTime
  pos.pan.value=this.mono?0:pan
  osc.frequency.value=hz
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(level,t+.014)
  gain.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  osc.connect(gain).connect(pos).connect(c.destination)
  osc.start(t);osc.stop(t+seconds+.02)
 }
 cue(delta,inside,now){
  if(!this.enabled)return
  const side=inside?0:Math.sign(delta)
  if(side===this.station&&now<this.next)return
  this.station=side
  if(!inside)this.staticBurst(Math.abs(delta))
  this.ping(inside?790:side>0?520:285,side*.82,inside?.18:.115)
  this.next=now+(inside?.25:.29+Math.abs(delta)*.59)
 }
}
