import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
 window.pings=[]
 const start=OscillatorNode.prototype.start
 OscillatorNode.prototype.start=function(...args){window.pings.push(this.frequency.value);return start.apply(this,args)}
 })
 await p.goto('http://127.0.0.1:'+(process.env.PORT||4571))
 await p.click('#quick');await p.keyboard.press('d')
 let rescued=0,links=0,waiting=false
 const deadline=Date.now()+120000
 while(Date.now()<deadline&&rescued<5){
  const notes=await p.evaluate(()=>window.pings.splice(0))
  for(const n of notes){
   if([920,960].includes(n))rescued++
   if([920,960,890,145].includes(n))waiting=false
   if(n===790&&!waiting){
    waiting=true;await p.keyboard.press('Space');links++
    if(links===1)assert(await p.locator('body.black').count())
   }
  }
  await p.waitForTimeout(65)
 }
 console.log('Tone-only transmissions:',links,'ships:',rescued)
 assert.equal(rescued,5)
 await p.locator('#finish').waitFor()
 assert.equal(await p.locator('body.black').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS dark audio-only single-switch route.')
}finally{await b.close()}
