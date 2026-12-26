import test from 'node:test'
import assert from 'node:assert/strict'
import * as sdk from '@smartspectra/node-sdk'
import {Metrics,decodeMetrics} from '@smartspectra/node-sdk/messages'
import {createSensor} from '../sensor.mjs'

function fixture() {
  let clock = 0
  const sessions=[]
  class Stub {
    constructor(config) { this.config=config; this.events={}; this.stops=0; this.destroyed=0; sessions.push(this) }
    on(name,cb) { this.events[name]=cb }
    useCamera(selection) { assert.equal(selection.kind,'default') }
    start() {}
    async stopAsync() { this.stops++ }
    async destroy() { this.destroyed++ }
  }
  const sensor=createSensor({
    apiKey:'never-print-this',
    now:()=>clock,
    load:async()=>({...sdk,SmartSpectraSDK:Stub,decodeMetrics})
  })
  function feed(n=80,stable=true,flat=false) {
    for(let i=0;i<n;i++){
      clock+=100
      const item={timestamp:clock*1000,stable,value:flat?0:Math.sin(clock/700)}
      sessions.at(-1).events.metrics(Metrics.encode({breathing:{upperTrace:[item]}}).finish())
    }
  }
  return {sessions,sensor,feed,advance:ms=>{clock+=ms}}
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,200))

test('SDK imports and a fresh native wrapper can be destroyed without capture',async()=>{
  const instance=new sdk.SmartSpectraSDK({enableTelemetry:false})
  assert.match(sdk.SmartSpectraSDK.version,/^3\./)
  await instance.destroy()
})
test('no key leaves capture closed without loading the SDK',async()=>{
  let loaded=false
  const s=createSensor({apiKey:'',load:async()=>{loaded=true}})
  assert.equal((await s.start()).state,'error')
  assert.equal(loaded,false)
  assert.equal((await s.stop()).state,'idle')
})
test('real protobuf decoding, calibration, range, validation recovery and stale clock',async()=>{
  const {sensor,sessions,feed,advance}=fixture()
  await sensor.start()
  assert.equal(sessions[0].config.enableTelemetry,false)
  assert.deepEqual(sessions[0].config.requestedMetrics,[sdk.MetricType.CHEST_BREATHING,sdk.MetricType.BREATHING_RATE])
  feed(80,false)
  assert.notEqual(sensor.status().state,'ready')
  feed(80,true,true)
  assert.notEqual(sensor.status().state,'ready')
  feed()
  const xs=Array.from({length:50},()=>{feed(1);return sensor.status().value})
  assert(Math.min(...xs)<.15 && Math.max(...xs)>.85)
  assert(xs.every(x=>x>=0&&x<=1))
  sessions[0].events.validationStatus(sdk.ValidationCode.kTooDark)
  assert.equal(sensor.status().state,'lost')
  sessions[0].events.validationStatus(sdk.ValidationCode.kOk)
  feed()
  assert.equal(sensor.status().state,'ready')
  advance(1300)
  await tick()
  assert.equal(sensor.status().state,'lost')
  feed(1)
  assert.equal(sensor.status().state,'calibrating')
  await sensor.stop()
})
test('repeated starts and stops, old handlers, secret masking and cap',async()=>{
  const {sensor,sessions,advance}=fixture()
  await Promise.all([sensor.start(),sensor.start()])
  assert.equal(sessions.length,1)
  await Promise.all([sensor.stop(),sensor.stop()])
  assert.equal(sessions[0].destroyed,1)
  await sensor.start()
  sessions[0].events.error(4,'old')
  assert.equal(sensor.status().state,'calibrating')
  sessions[1].events.error(4,'never-print-this')
  assert.equal(sensor.status().state,'error')
  assert(!JSON.stringify(sensor.status()).includes('never-print-this'))
  await sensor.start()
  assert.equal(sessions[1].destroyed,1)
  advance(300001)
  await tick()
  assert.equal(sensor.status().state,'error')
  assert.equal(sessions[2].destroyed,1)
})
test('stop before asynchronous SDK load completes cannot reopen the camera',async()=>{
  let resolve
  const loading=new Promise(r=>{resolve=r})
  const sensor=createSensor({apiKey:'demo',load:()=>loading})
  const pending=sensor.start()
  await sensor.stop()
  resolve(sdk)
  assert.equal((await pending).state,'idle')
})
test('optional visual speech needs quiet and one stable onset, never repeated on a held gesture',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start(true)
 assert(sessions[0].config.requestedMetrics.includes(sdk.MetricType.TALKING))
 feed()
 let n=0
 const gesture=(detected,stable=true)=>{
  const timestamp=++n*100000
  sessions[0].events.metrics(Metrics.encode({face:{talking:[{timestamp:8000000+timestamp,detected,stable}]},breathing:{upperTrace:[{timestamp:8000000+timestamp,stable:true,value:Math.cos(n)}]}}).finish())
 }
 for(let i=0;i<6;i++)gesture(true)
 assert.equal(sensor.status().pulse,0)
 for(let i=0;i<7;i++)gesture(false)
 for(let i=0;i<12;i++)gesture(true)
 assert.equal(sensor.status().pulse,1)
 gesture(false,false)
 for(let i=0;i<4;i++)gesture(true)
 assert.equal(sensor.status().pulse,1)
 await sensor.stop()
})
test('speech uses the contemporaneous dial and discards late packets',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start(true);feed()
 const push=(n,detected,value,lag=0)=>sessions[0].events.metrics(Metrics.encode({
  face:{talking:[{detected,stable:true,timestamp:n*100000-lag}]},
  breathing:{upperTrace:[{timestamp:n*100000,stable:true,value}]}
 }).finish())
 for(let i=81;i<88;i++)push(i,false,-1)
 assert.equal(sensor.status().armed,true)
 push(88,true,-1);const onset=sensor.status().value
 push(89,true,1);push(90,true,1)
 assert.equal(sensor.status().pulse,1)
 assert.equal(sensor.status().onsetValue,onset)
 assert(sensor.status().value>onset+.45)
 for(let i=91;i<121;i++)push(i,i>116,-1,1000000)
 assert.equal(sensor.status().pulse,1)
 await sensor.stop()
})

test('one second of batched speech triggers at the tuning position when speech began',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start(true);feed()
 const times=Array.from({length:10},(_,i)=>(81+i)*100000)
 sessions[0].events.metrics(Metrics.encode({
   face:{talking:times.map((timestamp,i)=>({timestamp,stable:true,detected:i>=6}))},
   breathing:{upperTrace:times.map((timestamp,i)=>({timestamp,stable:true,value:i<7?-1:1}))}
 }).finish())
 assert.equal(sensor.status().pulse,1)
 assert.ok(sensor.status().onsetValue<.3)
 await sensor.stop()
})

test('brief chest occlusion mutes control until fresh stable input, multiple faces discard calibration',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start();feed()
 const validate=sessions[0].events.validationStatus
 validate(sdk.ValidationCode.kChestNotVisible)
 assert.equal(sensor.status().state,'lost')
 validate(0)
 assert.notEqual(sensor.status().state,'ready')
 feed(3)
 assert.equal(sensor.status().state,'ready')
 validate(sdk.ValidationCode.kMultipleFacesFound)
 validate(0);feed(3)
 assert.equal(sensor.status().state,'calibrating')
 await sensor.stop()
})

test('a long speech burst in a late batch cannot retrigger at the end of that batch',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start(true);feed()
 const times=Array.from({length:20},(_,i)=>(81+i)*100000)
 sessions[0].events.metrics(Metrics.encode({
   face:{talking:times.map((timestamp,i)=>({timestamp,stable:true,detected:i>=6}))},
   breathing:{upperTrace:times.map(timestamp=>({timestamp,stable:true,value:1}))}
 }).finish())
 assert.equal(sensor.status().pulse,0)
 await sensor.stop()
})

test('head steering requires stable landmarks, centers per player and resets on identity loss',async()=>{
 const {sensor,sessions,advance}=fixture()
 await sensor.start(false,true)
 const {events,config}=sessions[0]
 assert.deepEqual(config.requestedMetrics,[sdk.MetricType.FACE_LANDMARKS])
 let frame=0
 function move(x,n,stable=true){
  for(let i=0;i<n;i++){
   advance(50)
   const value=Array.from({length:20},(_,j)=>({x:x+j,y:4}))
   events.metrics(Metrics.encode({face:{landmarks:[{timestamp:++frame*50000,value,stable}]}}).finish())
  }
 }
 move(80,30,false)
 assert.notEqual(sensor.status().state,'ready')
 move(80,30)
 assert.equal(sensor.status().value,.5)
 assert.equal(sensor.status().state,'ready')
 move(82,10);assert(sensor.status().value<.32)
 move(78,10);assert(sensor.status().value>.68)
 events.validationStatus(2);assert.equal(sensor.status().state,'lost')
 events.validationStatus(0);move(90,2)
 assert.notEqual(sensor.status().state,'ready')
 move(90,30);assert.equal(sensor.status().value,.5)
 advance(600);await tick();assert.equal(sensor.status().state,'lost')
 await sensor.stop()
})

test('off-center calibration can recover the full steering range',async()=>{
 const {sensor,sessions,advance}=fixture()
 await sensor.start(false,true)
 let frame=0
 function sample(x){
   advance(50)
   const value=Array.from({length:25},(_,j)=>({x:x+j,y:12}))
   sessions[0].events.metrics(Metrics.encode({face:{landmarks:[{timestamp:++frame*50000,value,stable:true}]}}).finish())
   return sensor.status().value
 }
 for(let i=0;i<22;i++)sample(44)
 const positions=Array.from({length:120},(_,i)=>sample(40+4*Math.cos(i*.15))).slice(50)
 assert(Math.min(...positions)<.2&&Math.max(...positions)>.8)
 await sensor.stop()
})

test('head steering can use fresh stable landmarks during a posture warning, never during absence or ambiguity',async()=>{
 const {sensor,sessions,advance}=fixture()
 await sensor.start(false,true)
 const {events}=sessions[0]
 let n=0
 function push(stable=true,x=0){
  advance(40)
  events.metrics(Metrics.encode({face:{landmarks:[{timestamp:++n*40000,stable,value:Array.from({length:20},(_,i)=>({x:i+x,y:2}))}]}}).finish())
 }
 for(let i=0;i<35;i++){events.validationStatus(sdk.ValidationCode.kFaceNotForward);push()}
 assert.equal(sensor.status().state,'ready')
 assert.equal(sensor.status().angleWarning,true)
 for(let i=0;i<10;i++)push(true,1)
 assert.ok(sensor.status().value<.3)
 advance(500);await tick()
 assert.equal(sensor.status().state,'lost')
 push(false);assert.notEqual(sensor.status().state,'ready')
 for(const c of [1,2,12]){
  events.validationStatus(c)
  for(let i=0;i<40;i++)push()
  assert.equal(sensor.status().state,'lost')
  events.validationStatus(17);push()
  assert.notEqual(sensor.status().state,'ready')
 }
 await sensor.stop()
})

test('posture warning accepts only stable chest input in strict breath mode',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start()
 feed()
 assert.equal(sensor.status().state,'ready')
 sessions[0].events.validationStatus(sdk.ValidationCode.kFaceNotForward)
 feed()
 assert.equal(sensor.status().angleWarning,true)
 assert.equal(sensor.status().state,'ready')
 feed(2,false)
 assert.notEqual(sensor.status().state,'ready')
 await sensor.stop()
})

test('motion option uses changing chest trace without claiming stable rate and rejects flat or missing input',async()=>{
 const {sensor,sessions,feed,advance}=fixture()
 await sensor.start(false,false,true)
 feed(80,false,true)
 assert.notEqual(sensor.status().state,'ready')
 feed(100,false)
 assert.equal(sensor.status().state,'ready')
 assert.equal(sensor.status().movementOnly,true)
 sessions[0].events.validationStatus(7)
 assert.equal(sensor.status().state,'lost')
 sessions[0].events.validationStatus(0)
 feed(1,false)
 assert.notEqual(sensor.status().state,'ready')
 feed(40,false)
 assert.equal(sensor.status().state,'ready')
 advance(1300);await tick()
 assert.equal(sensor.status().state,'lost')
 await sensor.stop()
})

test('short visible speech at 30fps needs three stable frames and a quiet rearm',async()=>{
 const {sensor,sessions,feed}=fixture()
 await sensor.start(true);feed()
 let t=8000000
 function push(n,detected){
  for(let i=0;i<n;i++){
   t+=33333
   sessions[0].events.metrics(Metrics.encode({face:{talking:[{timestamp:t,detected,stable:true}]},breathing:{upperTrace:[{timestamp:t,stable:true,value:Math.sin(t/700000)}]}}).finish())
  }
 }
 push(17,false);push(2,true)
 assert.equal(sensor.status().pulse,0)
 push(17,false);push(3,true)
 assert.equal(sensor.status().pulse,1)
 push(14,true);push(2,false);push(10,true)
 assert.equal(sensor.status().pulse,1)
 await sensor.stop()
})

test('Storm steering can settle on a midpoint 0.8 MHz above center',async()=>{
 const {sensor,sessions,advance}=fixture()
 await sensor.start(false,true,false,true)
 for(let i=1;i<=58;i++){
   advance(50)
   const value=Array.from({length:25},(_,j)=>({x:j+40-(i>30?22*.04/7:0),y:4}))
   sessions[0].events.metrics(Metrics.encode({face:{landmarks:[{timestamp:i*50000,stable:true,value}]}}).finish())
 }
 assert.ok(Math.abs(sensor.status().value-.54)<.002)
 await sensor.stop()
})

test('speech readiness expires independently while fresh movement continues',async()=>{
 const {sensor,sessions,feed,advance}=fixture()
 await sensor.start(true)
 feed()
 function talk(n,detected=false){
  sessions[0].events.metrics(Metrics.encode({face:{talking:[{timestamp:n*100000,stable:true,detected}]}}).finish())
 }
 for(let i=81;i<=88;i++){feed(1);talk(i)}
 assert.equal(sensor.status().armed,true)
 feed(7)
 assert.equal(sensor.status().state,'ready')
 assert.equal(sensor.status().armed,false)
 assert.equal(sensor.status().speechFresh,false)
 for(let i=96;i<=98;i++){feed(1);talk(i,true)}
 assert.equal(sensor.status().pulse,0)
 for(let i=99;i<=105;i++){feed(1);talk(i)}
 assert(sensor.status().armed)
 advance(600);await tick()
 assert.equal(sensor.status().armed,false)
 await sensor.stop()
})
