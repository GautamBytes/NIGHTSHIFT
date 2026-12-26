export const fleet=[
 {name:'Piper',call:'Courier 07',task:'Acquire',bands:[.32]},
 {name:'Atlas',call:'Tug 14',task:'Avoid the decoy',bands:[.71]},
 {name:'Lumi',call:'Survey 03',task:'Mirror link',bands:[.23,.77]},
 {name:'Sol',call:'Medic 11',task:'Echo code',bands:[.79,.37]},
 {name:'Nova',call:'Transport 05',task:'Rendezvous',bands:[.24,.74,.48]}
]
export const frequency=x=>(100+20*x).toFixed(1)
export const clamp=x=>Math.max(0,Math.min(1,x))
const skies={
 clear:{id:'clear',name:'Clear',hint:'Normal signals'},
 echo:{id:'echo',name:'Ion echo',hint:'Ignore the extra center ping'},
 pulse:{id:'pulse',name:'Solar pulse',hint:'Bands breathe in and out'},
 frost:{id:'frost',name:'Ice fog',hint:'Bands are 20% narrower'}
}
export function mission(seed=1,replay=null,storm=false){
 if(storm)seed=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const low=()=>.19+Math.round(random()*13)/100
 const mirror=low(),echo=random()>.5
 const route=[[low()],[1-low()],[mirror,1-mirror],echo?[.72,.29]:[.29,.72],replay?[...replay]:[.22,.79,.5]]
 const relay=[.2,.5,.8]
 const code=Math.floor(random()*6)
 const reverse=random()>.5
 if(storm){
   if(random()>.5){route[0][0]=1-route[0][0];route[1][0]=1-route[1][0]}
   route[3]=[relay[Math.floor(code/2)],relay.filter(x=>x!==relay[Math.floor(code/2)])[code%2]]
 }
 const forecast=random()>.5?[skies.clear,skies.echo,skies.frost,skies.pulse,skies.clear]:[skies.clear,skies.frost,skies.echo,skies.pulse,skies.frost]
 let misses=0,precise=true
 const awards=[]
 const m={storm,forecast,path:'',boost:false,shield:false,streak:0,perfect:0,reverse,ship:0,band:0,time:0,trail:[],rescues:[],cooldown:0,done:false,errors:0,lastCrossing:null,locks:0,grace:0,route,
 get weather(){return storm?forecast[m.ship]||skies.clear:skies.clear},
 get choice(){return storm&&m.ship===2&&m.band===0},
 get points(){return awards.reduce((sum,a)=>sum+a.points,0)+m.atRisk},
 get atRisk(){return m.boost?awards.slice(2).filter(a=>a.perfect).length*50:0},
 get lastAward(){return awards.at(-1)},
 get target(){
   const index=storm&&reverse&&m.ship===4&&m.band<2?1-m.band:m.band
   return route[this.ship]?.[index]??.5
 },
 get candidates(){
   if(m.ship===1)return m.weather===skies.echo?[1-m.target,.5,m.target]:[1-m.target,m.target]
   if(m.ship===2)return m.weather===skies.echo?[...route[2],.5]:route[2]
   if(m.ship===3)return storm?relay:route[3]
   if(m.ship===4)return route[4]
   return [m.target]
 },
 get pattern(){return route[this.ship]?.map(v=>v<.4?'low':v>.6?'high':'center')??[]},
 get instruction(){
 const seq=m.pattern
 if(storm){
   if(m.ship===1)return 'Atlas is on the opposite side from Piper. Avoid the echo.'
   if(m.choice)return 'Low shields one miss. High doubles precision bonuses until a miss costs all the extra points.'
   if(m.ship===2)return 'Now reflect your first signal across 110 MHz.'
   if(m.ship===3)return m.band?'Finish Sol’s code from memory. Repeat cue for a hint.':'Remember Sol’s code. '+seq.join(' then ')+'.'
   if(m.ship===4&&m.band<2)return 'Echo '+((m.band===0)!==reverse?'Piper':'Atlas')+'’s saved signal.'
 }
 return [
 'Find the beacon. Transmit when the tone centers.',
 'Ignore the low decoy. Choose the higher carrier.',
 m.band?'Reflect the first frequency across 110 MHz.':'Capture the low signal, then its mirror.',
 m.band?'Now send the second note.':'Repeat the code in order: '+seq.join(', then ')+'.',
 ['Nova is echoing Piper. Send the first rescue frequency.', 'Now send Atlas’s frequency.', 'Meet halfway between the two signals.'][m.band]
 ][m.ship]
 },
 width(wide=false){
  const weather=m.weather
  const scale=weather===skies.frost?.8:weather===skies.pulse?.84+.16*Math.cos(m.time*1.6):1
  const max=wide?.143:.085
  if(weather===skies.echo)return Math.min(max,(Math.abs(m.target-.5)-.01)/2)
  if(m.ship<2)return scale*Math.min(max,Math.abs(.5-m.target)-.11)
  if(storm&&m.ship===2)return scale*Math.min(max,Math.abs(.5-m.target)-.01)
  return scale*(m.ship===4?Math.min(max,Math.abs(route[4][1]-route[4][0])*.235):max)
 },
 inside(value,wide=false){return Math.abs(value-m.target)<=m.width(wide)},
 step(value,dt,{valid=true,wide=false}={}){
  if(m.done||!Number.isFinite(dt)||dt<=0||dt>.25){m.grace=0;return}
  if(!valid||!Number.isFinite(value)){
    m.grace=0
    m.cooldown=Math.max(0,m.cooldown-dt)
    return
  }
  m.time+=dt
  if(m.cooldown>0){m.cooldown=Math.max(0,m.cooldown-dt);return m.cooldown===0?'resume':null}
  if(m.trail.length<=m.time*8&&m.trail.length<2400)m.trail.push(Math.round(clamp(value)*80))
  if(m.inside(value,wide))m.lastCrossing=value
  m.grace=m.inside(value,wide)?(wide?.55:.24):Math.max(0,m.grace-dt)
 },
 send(value,{valid=true,wide=false,assisted=false}={}){
  if(m.done||!valid||!Number.isFinite(value)||m.cooldown>0)return 'blocked'
  if(m.choice&&Math.abs(value-route[2][1])<=m.width(wide))route[2].reverse()
  if(!m.inside(value,wide)&&!(assisted&&m.grace>0)){
   m.errors++;misses++
   if(m.shield){m.shield=false;return 'shield'}
   m.boost=false
   m.streak=0
   if(m.ship===3&&m.band){
    if(storm&&awards.pop().perfect)m.perfect--
    precise=true
    m.locks-=m.band;m.band=0
   }
   return 'miss'
  }
  const locked=m.inside(value,wide)?value:m.lastCrossing
  const lastPrecise=Math.abs(locked-m.target)<=.02501
  precise=precise&&lastPrecise
  if(storm){
   if(m.choice){m.path=m.target<.5?'shield':'boost';m.shield=m.path==='shield';m.boost=!m.shield}
   const perfect=lastPrecise
   if(perfect)m.perfect++
   m.streak++
   const points=100+Math.min(m.streak-1,5)*10+(perfect?50:0)
   awards.push({points,perfect,target:m.target})
  }
  if(!replay&&m.ship<2){
   route[4][m.ship]=locked
   route[4][2]=(route[4][0]+route[4][1])/2
  }
  m.grace=0;m.lastCrossing=null;m.locks++;m.band++
  if(m.band<route[m.ship].length){m.cooldown=.85;return 'relay'}
  m.rescues.push({locked,misses,precise,lastPrecise,at:m.time,point:Math.max(0,m.trail.length-1)})
  misses=0;precise=true
  m.band=0;m.ship++;m.cooldown=4.6
  if(m.ship===fleet.length){m.done=true;return 'home'}
  return 'saved'
 }}
 return m
}

export function steer(current,reading,dt){
 const limit=Math.min(.04,Math.max(0,dt)*1.25)
 return current+Math.max(-limit,Math.min(limit,reading-current))
}
