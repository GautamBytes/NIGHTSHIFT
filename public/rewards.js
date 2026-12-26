export function daily(now=new Date()){
 const key=now.toISOString().slice(0,10)
 return {key,seed:Math.floor(now.getTime()/86400000)>>>0}
}
export const badges=[
 ['Pinpoint','Land within 0.5 MHz of Piper’s beacon.'],
 ['Echo hunter','Find Atlas on the first try in Storm or Daily.'],
 ['Mirror master','Hit both of Lumi’s centers within 0.5 MHz.'],
 ['Code keeper','Complete Sol’s code without a miss in Storm or Daily.'],
 ['Homecoming','Land within 0.5 MHz of Nova’s midpoint.']
]
export const suits=[
 ['Relay','Original crew colors'],
 ['Lagoon','Earn two pilot badges'],
 ['Sunburst','Complete a Daily rescue'],
 ['Eclipse','Collect all five badges']
]
const key='nightshift.locker.v1'
export function locker(storage){
 let data={},volatile=false
 try{data=JSON.parse(storage.getItem(key)||'{}')||{}}catch{volatile=true}
 const earned=new Set(badges.map((_,i)=>i).filter(i=>Array.isArray(data.badges)&&data.badges.includes(i)))
 let day=data.day?.key&&Number.isInteger(data.day.score)?data.day:null
 const unlocked=i=>[true,earned.size>=2,!!day,earned.size===5][i]===true
 let suit=Number.isInteger(data.suit)&&unlocked(data.suit)?data.suit:0
 function save(){
  try{storage.setItem(key,JSON.stringify({suit,badges:[...earned],day}))}catch{volatile=true}
 }
 return {
  get badges(){return [...earned]},get suit(){return suit},get volatile(){return volatile},
  unlocked,
  equip(i){if(!Number.isInteger(i)||!unlocked(i))return false;suit=i;save();return true},
  best(d){return d&&day?.key===d.key?day.score:0},
  finish(run,d){
   if(!run.done)return null
   const newly=[],locked=suits.map((_,i)=>!unlocked(i))
   const [p,a,l,s,n]=run.rescues
   const passed=[p.precise,run.storm&&!a.misses,l.precise,run.storm&&!s.misses,n.lastPrecise]
   if(!run.simulated)passed.forEach((ok,i)=>{if(ok&&!earned.has(i)){earned.add(i);newly.push(i)}})
   if(d&&run.storm&&!run.simulated&&(!day||d.key>=day.key))day={key:d.key,score:Math.max(this.best(d),run.points)}
   save()
   return {earned:newly,suits:suits.filter((_,i)=>locked[i]&&unlocked(i)).map(s=>s[0])}
  }
 }
}
