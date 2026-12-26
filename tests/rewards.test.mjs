import assert from 'node:assert/strict'
import test from 'node:test'
import {mission} from '../public/engine.js'
import {daily,locker} from '../public/rewards.js'
function store(){
 const m=new Map()
 return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
}
function flight(day,miss=-1){
 const r=mission(day.seed,null,true)
 while(!r.done){
   if(r.locks===miss){r.send(0);miss=-1}
   r.send(r.target)
   for(let i=0;i<50;i++)r.step(.5,.1)
 }
 return r
}
test('daily seed is shared across time zones, rolls at UTC midnight',()=>{
 const d=daily(new Date('2026-12-27T05:29:59+05:30'))
 assert.deepEqual(d,daily(new Date('2026-12-26T23:59:59Z')))
 const n=daily(new Date('2026-12-27T00:00:00Z'))
 assert.notEqual(d.seed,n.seed)
 assert.deepEqual(flight(d).route,flight(d).route)
})
test('mastery requires pilot-specific actions and a completed run; daily best never drops',()=>{
 const db=store(),l=locker(db),day=daily()
 assert.equal(l.equip(3),false)
 assert.equal(l.finish(mission(3),day),null)
 assert.equal(l.badges.length,0)
 const first=l.finish(flight(day,5),day)
 assert.deepEqual(first.earned,[0,1,2,4])
 assert.equal(l.equip(3),false)
 assert.equal(l.equip(2),true)
 const again=l.finish(flight(day),day)
 assert.deepEqual(again.earned,[3])
 assert.equal(l.equip(3),true)
 l.finish(flight(day,0),day)
 const next=locker(db)
 assert.equal(next.best(day),1650)
 assert.equal(next.best({key:'different'}),0)
 assert.equal(next.suit,3)
 assert.equal(next.badges.length,5)
 assert.deepEqual(next.finish(flight(day),day).earned,[])
})
test('bad storage or disabled storage leaves an in-memory locker',()=>{
 const l=locker({getItem:()=>'{',setItem(){throw Error()}})
 l.finish(flight(daily()),null)
 assert.equal(l.equip(1),true)
 assert.equal(l.suit,1)
 assert.equal(l.best(daily()),0)
})
test('only Storm applies deterministic weather; time freezes on loss and bands never overlap',()=>{
 const r=mission(1,null,true)
 assert.equal(mission(1).weather.id,'clear')
 r.ship=3
 const before=r.width()
 for(let i=0;i<12;i++)r.step(.2,.1,{valid:false})
 assert.equal(r.width(),before)
 for(let i=0;i<12;i++)r.step(.2,.1)
 assert.notEqual(r.width(),before)
 for(let seed=0;seed<250;seed++){
  const a=mission(seed,null,true),b=mission(seed,null,true)
  for(let ship=1;ship<5;ship++){
   a.ship=b.ship=ship
   assert.equal(a.weather.id,b.weather.id)
   for(const x of a.candidates)for(const y of a.candidates)
    if(x!==y)assert(Math.abs(x-y)>a.width(true)*2)
  }
 }
})

test('simulated flights cannot earn badges or a suit',()=>{
 const l=locker(store()),day=daily(),m=flight(day)
 m.simulated=true
 l.finish(m,day)
 assert.equal(l.badges.length,0)
 assert.equal(l.unlocked(2),false)
 assert.equal(l.best(day),0)
})
test('an imprecise first Lumi link prevents Mirror master even when the second is perfect',()=>{
 const l=locker(store()),m=mission(4)
 send(m);send(m);send(m,.04);send(m);send(m);send(m);send(m);send(m);send(m)
 function send(r,delta=0){r.send(r.target+delta);for(let j=0;j<50;j++)r.step(.5,.1)}
 assert(m.done)
 assert.deepEqual(l.finish(m,null).earned,[0,4])
})
