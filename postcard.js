import {fleet,frequency} from './engine.js'
const tau=Math.PI*2
const cream='#fff5df',ice='#8debdc'
function star(c,x,y,r,color){
 c.beginPath()
 for(let i=0;i<8;i++){
  const arm=i%2?r*.22:r,angle=tau*i/8
  c.lineTo(x+Math.cos(angle)*arm,y+Math.sin(angle)*arm)
 }
 c.fillStyle=color;c.fill()
}
function aura(c,x,y,r,color){
 const light=c.createRadialGradient(x,y,0,x,y,r)
 light.addColorStop(0,color);light.addColorStop(1,'transparent')
 c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2)
}
export const starHeight=position=>500-280*position
export function map(canvas,run,mode){
 const c=canvas.getContext('2d'),a=run.trail
 let seed=a.reduce((r,v)=>(Math.imul(31,r)+v)>>>0,391)
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const id=seed.toString(16).toUpperCase().padStart(8,'0')
 c.save()
 c.scale(canvas.width/1500,canvas.height/800)
 const g=c.createLinearGradient(0,0,0,800)
 for(const [v,k] of [[0,'#160f3e'],[.45,'#312164'],[.71,'#8a4585'],[.84,'#ff8467'],[1,'#332649']])g.addColorStop(v,k)
 c.fillStyle=g;c.fillRect(0,0,1500,800)
 c.globalCompositeOperation='screen'
 for(let j=0;j<160;j++){
  const x=rand()*1500,y=480-180*Math.sin(x/780)+rand()*220
  aura(c,x,y,50+rand()*320,j%2?'#5b6eff0a':'#3ef5eb0c')
 }
 for(let i=0;i<1700;i++){
  const x=1500*rand(),y=735*rand(),r=rand()**4
  c.fillStyle='rgba(219,242,255,'+(.22+.68*r)+')'
  c.beginPath();c.arc(x,y,.45+1.45*r,0,tau);c.fill()
  if(r>.968)star(c,x,y,4+3*rand(),'#b2e4ff90')
 }
 c.globalCompositeOperation='source-over'
 const sun=885+rand()*400
 const rim=x=>620+(x-695)**2/7600
 const sunY=rim(sun)-13
 aura(c,sun,sunY,337,'#ff9b52')
 aura(c,sun,sunY,190,'#ffdc84')
 c.fillStyle='#fffcd9';c.beginPath();c.arc(sun,sunY,35,0,tau);c.fill()
 c.strokeStyle='#cdefef35';c.lineWidth=1
 for(let x=148;x<1480;x+=301){
  c.beginPath();c.moveTo(x,170);c.lineTo(x,590);c.stroke()
 }
 for(let i=0;i<4;i++){
  c.beginPath();c.moveTo(70,195+i*121);c.lineTo(1430,195+i*121);c.stroke()
 }
 // Each segment follows the shape of the actual control path. No sensor samples are exported.
 const points=run.rescues.map(({point,at,locked},i)=>({
   x:148+i*301,y:starHeight(locked),at,point,locked
 }))
 c.beginPath()
 const first=points[0]
 for(let i=0;i<=first.point;i++){
   const t=i/Math.max(1,first.point)
   c.lineTo(32+116*t,first.y+(1-t)*(40-a[i])*1.2)
 }
 c.lineTo(first.x,first.y)
 for(let i=1;i<points.length;i++){
  const L=points[i-1],R=points[i]
  for(let j=1;j<=96;j++){
   const t=j/96
   const offset=Math.round(L.point+(R.point-L.point)*t)
   const sample=((a[offset-1]??40)+(a[offset]??40)*2+(a[offset+1]??40))/4
   c.lineTo(L.x+t*(R.x-L.x),L.y+t*(R.y-L.y)+Math.sin(t*Math.PI)*(40-sample)*1.6)
  }
 }
 c.shadowColor='#4af8df';c.shadowBlur=18;c.strokeStyle=ice;c.lineWidth=4;c.stroke();c.shadowBlur=0
 c.textAlign='center'
 for(const [idx,{x,y,at,locked}] of points.entries()){
  const dir=locked>.5?-1:1
  aura(c,x,y,56,'#ffc56a')
  c.fillStyle='#160c39';c.beginPath();c.arc(x,y,26,0,tau);c.fill()
  c.strokeStyle='#ffb36f';c.lineWidth=2;c.stroke()
  star(c,x,y,23,cream)
  c.fillStyle=cream;c.font='39px Orbit';c.fillText(fleet[idx].name,x,y+dir*66+10)
  c.font='23px monospace';c.fillStyle=ice;c.fillText(frequency(locked)+' MHz',x,y+dir*102+7)
 }
 c.beginPath()
 for(let x=0;x<=1500;x+=3)c.lineTo(x,rim(x))
 c.lineTo(1500,800);c.lineTo(0,800);c.closePath()
 c.shadowBlur=20;c.shadowColor='#7fefff';c.strokeStyle='#b3fffd';c.lineWidth=5;c.stroke()
 c.shadowBlur=0;c.fillStyle='#150e34';c.fill()
 c.textAlign='left';c.fillStyle=cream;c.font='62px Orbit';c.fillText('NIGHTSHIFT',64,106,385)
 c.font='26px monospace';c.fillStyle=ice;c.fillText('THE LAST FREQUENCY',480,103)
 c.textAlign='right';c.fillStyle=cream;c.fillText('RELAY  /  '+id,1436,103)
 c.fillStyle=ice;c.font='26px monospace';c.fillText(Math.round(run.time)+' SEC   /   '+mode.toUpperCase(),1435,745,700)
 c.textAlign='left';c.fillStyle=cream;c.font='36px Space';c.fillText('Your signal drew this sky.',64,746)
 c.restore()
}
