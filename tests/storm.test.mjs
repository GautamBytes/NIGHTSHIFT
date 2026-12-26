import test from 'node:test'
import assert from 'node:assert/strict'
import {mission} from '../public/engine.js'
function clear(m){for(let i=0;i<50;i++)m.step(.5,.1)}
function send(m,x=m.target){const outcome=m.send(x);clear(m);return outcome}
function fork(seed,boost){
 const m=mission(seed,null,true)
 send(m);send(m)
 assert.equal(m.choice,true)
 send(m,boost?Math.max(...m.candidates):Math.min(...m.candidates))
 assert.equal(m.path,boost?'boost':'shield')
 assert.equal(m.target>.5,!boost)
 send(m)
 return m
}
test('a shield absorbs one mistake without losing the first code note',()=>{
 const m=fork(8,false)
 send(m);const points=m.points
 assert.equal(send(m,0),'shield')
 assert.equal(m.band,1);assert.equal(m.points,points)
 assert.equal(send(m,0),'miss')
 assert.equal(m.band,0);assert.equal(m.locks,4)
 assert(m.points<points)
})
test('boost pays for precision, and repeated failed codes cannot farm points',()=>{
 const m=fork(18,true),safe=fork(18,false)
 const base=m.points-m.atRisk
 for(let i=0;i<4;i++){send(m);send(m,0);assert.equal(m.points,base)}
 const clean=fork(18,true)
 for(const r of [m,safe,clean])while(!r.done)send(r)
 assert.equal(m.locks,9)
 assert(clean.points>safe.points)
 assert(clean.points>m.points)
})
test('Storm codes vary, repeat exactly and stay distinct for wide locks',()=>{
 const variants=new Set()
 for(let seed=0;seed<100;seed++){
  const m=fork(seed,true),same=fork(seed,true)
  variants.add(m.instruction+String(m.route[3]))
  assert.deepEqual(m.route,same.route)
  for(let i=0;i<5;i++){
   const {candidates}=m
   for(const x of candidates)for(const y of candidates)if(x!==y)assert(Math.abs(x-y)>2*m.width(true))
   send(m)
  }
  assert(m.done);assert.equal(m.locks,9)
 }
 assert(variants.size>=6)
})

test('boost is a wager from Lumi onward, not a permanent scoring advantage',()=>{
 const safe=fork(42,false), clean=fork(42,true)
 while(!safe.done)send(safe)
 while(!clean.done)send(clean)
 assert.equal(clean.points,2000)
 assert.equal(safe.points,1650)
 for(let miss=3;miss<9;miss++){
  const m=mission(42,null,true)
  while(m.locks<miss)send(m,m.choice?m.route[2][1]:m.target)
  assert.equal(m.atRisk,50*(miss-2))
  assert.equal(m.send(0,{valid:false}),'blocked')
  assert.equal(m.boost,true)
  send(m,0)
  assert.equal(m.atRisk,0)
  while(!m.done)send(m)
  assert(m.points<safe.points)
 }
})
test('mistakes before the fork do not disqualify Boost',()=>{
 const m=mission(15,null,true)
 send(m,0);send(m);send(m);send(m,m.route[2][1])
 assert.equal(m.boost,true)
 assert.equal(m.atRisk,50)
})
