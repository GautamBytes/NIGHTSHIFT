import test from 'node:test'
import assert from 'node:assert/strict'
import {mission} from '../public/engine.js'
test('ten passive cycles never rescue a ship',()=>{
 for(const wide of [true,false])for(const cycle of [3,4,5,6,8]){
 const m=mission()
 for(let i=0;i<18000;i++)m.step(.5+.39*Math.sin(i/60*2*Math.PI/cycle),1/60,{wide})
 assert.equal(m.ship,0);assert.equal(m.locks,0)
 }
})
test('nine required transmissions across randomized routes, cooldown and no double score',()=>{
 for(let seed=1;seed<60;seed++){
 const m=mission(seed)
 assert.equal(m.route[2][0]+m.route[2][1],1)
 while(!m.done){
 for(let i=0;i<50;i++)m.step(m.target,.1)
 const ev=m.send(m.target);assert(['relay','saved','home'].includes(ev))
 assert.equal(m.send(m.target),'blocked')
 }
 assert.equal(m.locks,9);assert.equal(m.rescues.length,5)
 }
})
test('decoy, reset on bad echo, tracking loss clears grace',()=>{
 const m=mission();m.ship=1;assert.equal(m.send(.29),'miss')
 m.ship=3;assert.equal(m.send(m.target),'relay')
 for(let i=0;i<10;i++)m.step(m.target,.1)
 m.step(m.target,.1,{valid:false});assert.equal(m.send(m.target,{valid:false}),'blocked')
 assert.equal(m.send(.5,{assisted:true}),'miss');assert.equal(m.band,0)
})
test('assisted input only accepts a recent crossing',()=>{
 const m=mission();m.step(m.target,.1);assert.equal(m.send(.85,{assisted:true}),'saved')
 const n=mission();n.step(n.target,.1);for(let i=0;i<7;i++)n.step(.8,.1)
 assert.equal(n.send(.85,{assisted:true}),'miss')
})
test('two early transmissions shape the final beacon and replay reproduces the route',()=>{
 const m=mission(45)
 const low=m.target+.023
 m.send(low)
 for(let i=0;i<50;i++)m.step(.5,.1)
 const high=m.target-.039
 m.send(high)
 assert.deepEqual(m.route[4],[low,high,(low+high)/2])
 const replay=mission(45,m.route[4])
 replay.send(replay.target)
 for(let i=0;i<50;i++)replay.step(.5,.1)
 replay.send(replay.target)
 assert.deepEqual(replay.route,m.route)
})
test('bad second note cancels provisional link and cannot inflate score',()=>{
 const m=mission();m.ship=3;m.locks=4
 m.send(m.target)
 for(let i=0;i<10;i++)m.step(.5,.1)
 m.send(.5)
 assert.equal(m.locks,4);assert.equal(m.band,0)
})
test('no held signal can claim two adjacent final links',()=>{
 for(const x of [.1,.3,.44])for(const y of [.55,.71,.9]){
  const m=mission(1,[x,y,(x+y)/2]);m.ship=4
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   m.band=i;assert.equal(m.inside(m.route[4][j],true),i===j)
  }
 }
})
test('tracking loss lets the outgoing radio finish without accepting signals',()=>{
 const m=mission()
 m.send(m.target)
 for(let i=0;i<50;i++)m.step(.5,.1,{valid:false})
 assert.equal(m.cooldown,0)
 assert.equal(m.trail.length,0)
 assert.equal(m.send(m.target,{valid:false}),'blocked')
 assert.equal(m.send(m.target),'saved')
})
test('steering crosses narrow carriers without overshoot and stops on a stationary reading',async()=>{
 const {steer}=await import('../public/engine.js')
 let x=.1,hits=0
 for(let i=0;i<50;i++){
  x=steer(x,.9,1/30)
  if(Math.abs(x-.5)<.05)hits++
  assert.ok(x<=.9)
 }
 assert.ok(hits>=2)
 assert.equal(x,.9)
 assert.equal(steer(.1,.9,0),.1)
})

test('star height encodes the accepted frequency, including a timing assist',async()=>{
 const {starHeight}=await import('../public/postcard.js')
 const m=mission(7)
 const position=m.target+.02
 m.step(position,.05)
 assert.equal(m.send(.8,{assisted:true}),'saved')
 assert.equal(m.rescues[0].locked,position)
 assert.ok(starHeight(.8)<starHeight(.2))
 assert.equal(starHeight(.5),(starHeight(.2)+starHeight(.8))/2)
})
