import {serve} from '../server.mjs'
import {createSensor} from '../sensor.mjs'
import {chromium} from 'playwright'
import * as lib from '@smartspectra/node-sdk'
import {decodeMetrics,Metrics} from '@smartspectra/node-sdk/messages'
import assert from 'node:assert/strict'
import {once} from 'node:events'
let voiceFrames=0,stops=0,starts=0
class Synthetic {
 constructor(opts){assert.equal(opts.enableTelemetry,false);this.handlers={};this.head=opts.requestedMetrics.includes(lib.MetricType.FACE_LANDMARKS)}
 on(k,h){this.handlers[k]=h}
 useCamera(){}
 start(){
  starts++
  let n=0
  this.timer=setInterval(()=>{
   n++
   if(n===101)this.handlers.validationStatus(lib.ValidationCode.kTooDark)
   if(n===126)this.handlers.validationStatus(lib.ValidationCode.kOk)
   const bytes=Metrics.encode(this.head?{face:{landmarks:[{timestamp:n*100000,stable:true,value:Array.from({length:25},(_,j)=>({x:40+j+(n<16?0:4*Math.sin(n*.18)),y:12}))}]}}:{face:{talking:[{timestamp:n*100000,stable:true,detected:voiceFrames-->0}]},breathing:{upperTrace:[{timestamp:n*100000,stable:true,value:Math.sin(n*.155)}]}}).finish()
   this.handlers.metrics(bytes)
  },75)
 }
 async stopAsync(){clearInterval(this.timer);stops++}
 destroy(){}
}
process.env.PRESAGE_API_KEY='synthetic-only'
const origin='http://127.0.0.1:4577'
const app=serve(4577,async()=>createSensor({load:async()=>({...lib,SmartSpectraSDK:Synthetic,decodeMetrics})}))
const b=await chromium.launch({channel:'chrome'})
try{
 const post=(body,source=origin)=>fetch(origin+'/start',{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(body)})
 assert.equal((await post({consent:true})).status,400)
 assert.equal((await post({consent:true,free:true},'https://example.invalid')).status,403)
 assert.equal((await fetch(origin+'/.env')).ok,false)
 assert.equal((await fetch(origin+'/signal')).status,403)
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(origin);await p.click('#launch');assert.equal(starts,0)
 await p.check('dialog[open] #gesture');await p.check('dialog[open] #consent');await p.click('#start')
 const wait=async label=>{await p.waitForFunction(x=>document.querySelector('#diagnostic').textContent.includes(x),label,{timeout:20000});console.log('Synthetic',label)}
 await wait('calibrating');await wait('ready');await wait('lost')
 const prev=await p.locator('#charge').innerText();await p.waitForTimeout(700);assert.equal(await p.locator('#charge').innerText(),prev)
 await wait('ready')
 const until=Date.now()+105000
 while(Date.now()<until&&!await p.locator('#finish').isVisible()){
  const ready=await p.evaluate(()=>document.querySelector('#feedback').textContent.includes('Say “bring them home”')&&document.querySelector('#arming').textContent==='Speech ready')
  if(ready){voiceFrames=4;await p.waitForTimeout(520)}
  else await p.waitForTimeout(30)
 }
 await p.locator('#finish').waitFor({timeout:2000})
 assert.match(await p.locator('#debrief').innerText(),/9 speech triggers/)
 console.log('PASS: all nine transmissions via synthetic talking and breathing, zero button presses in flight')
 await p.waitForFunction(async()=>!(await (await fetch('/health')).json()).active)
 assert.equal(stops,1)
 await p.click('#again');await p.click('#launch');await p.check('dialog[open] #consent');await p.click('#start')
 await wait('calibrating');await p.click('#pause')
 await p.waitForFunction(async()=>!(await (await fetch('/health')).json()).active)
 assert.equal(stops,2)
 await p.click('#exit');await p.click('#launch')
 await p.check('#head');await p.check('#consent');await p.click('#start')
 await wait('head steer');await wait('ready')
 const end=Date.now()+85000
 while(Date.now()<end&&!await p.isVisible('#finish')){
   await p.evaluate(()=>document.querySelector('#send.ready:not(:disabled)')?.click())
   await p.waitForTimeout(40)
 }
 assert.equal(await p.isVisible('#finish'),true,'head steer did not finish')
 assert.match(await p.innerText('#summary'),/^SmartSpectra Head steer · 9 links/)
 assert.equal(await p.locator('[data-mark]').count(),9)
 assert.equal(stops,3)
 console.log('PASS synthetic head steer, all five ships, nine links and automatic shutdown')
 assert.deepEqual(errors,[])
 console.log('PASS synthetic packet-to-browser path, pause, consent, stale/lost handling, all five rescues, stop.')
}finally{await b.close();app.close();app.closeAllConnections()}
