import {serve} from '../server.mjs'
import {createSensor} from '../sensor.mjs'
import {mission} from '../public/engine.js'
import {chromium} from 'playwright'
import * as sdk from '@smartspectra/node-sdk'
import {decodeMetrics,Metrics} from '@smartspectra/node-sdk/messages'
import assert from 'node:assert/strict'

process.env.PRESAGE_API_KEY='synthetic-only'
const origin='http://127.0.0.1:4643'
let position=.5, speaking=false, stops=0
class Fixture {
  handlers={}
  on(name,handler){this.handlers[name]=handler}
  useCamera(){}
  start(){
    let timestamp=0
    this.clock=setInterval(()=>{
      timestamp+=50000
      const value=Array.from({length:25},(_,i)=>({x:i+40+(.5-position)*22/7,y:10}))
      const face={landmarks:[{timestamp,value,stable:true}],talking:[{timestamp,stable:true,detected:speaking}]}
      this.handlers.metrics(Metrics.encode({face}).finish())
    },50)
  }
  async stopAsync(){clearInterval(this.clock);stops++}
  destroy(){}
}
const server=serve(4643,async()=>createSensor({load:async()=>({...sdk,SmartSpectraSDK:Fixture,decodeMetrics})}))
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(10000)
 for(const boost of [false,true]){
  position=.5
  await p.goto(origin)
  await p.click('#storm')
  await p.click('#storm-live')
  await p.check('#head');await p.check('#gesture');await p.check('#consent')
  await p.click('#start')
  await p.waitForSelector('#score')
  const m=mission(parseInt((await p.innerText('#route')).split(' ')[1],36),null,true)
  for(let i=1;i<=9;i++){
   await p.waitForFunction(()=>document.querySelector('#arming').textContent==='Speech ready')
   console.log('Transmitting',i)
   position=m.choice&&boost?m.route[2][1]:m.target
   await p.waitForFunction(x=>Math.abs(Number(document.querySelector('#receiver').value)-1000*x)<3,position)
   await p.waitForTimeout(220)
   speaking=true
   await p.waitForFunction(n=>document.querySelectorAll('#chain .linked').length===n,i)
   speaking=false
   m.send(position)
   for(let j=0;j<50;j++)m.step(.5,.1)
  }
  await p.waitForSelector('#finish')
  assert.match(await p.innerText('#debrief'),/9 speech triggers/)
  assert.match(await p.innerText('#result'),boost?/2000 pts/:/1650 pts/)
  console.log('PASS simulated landmarks and speech',await p.innerText('#result'))
  assert.equal((await (await fetch(origin+'/health')).json()).active,false)
  await p.click('#again')
 }
 assert.equal(stops,2)
 assert.deepEqual(errors,[])
}finally{await b.close();server.close();server.closeAllConnections()}
