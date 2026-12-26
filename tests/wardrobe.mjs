import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({reducedMotion:'reduce',viewport:{width:390,height:844}})
 const issues=[]
 p.on('pageerror',e=>issues.push(e.message))
 p.on('response',r=>{if(r.status()>=400)issues.push(r.url())})
 await p.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl2'?null:get.call(this,t,...args)}
   localStorage.setItem('nightshift.locker.v1',JSON.stringify({suit:3,badges:[0,1,2,3,4],day:{key:'2025-01-02',score:1250}}))
 })
 await p.goto('http://127.0.0.1:'+(process.env.PORT||4571))
 for(const suit of [0,1,2,3]){
  await p.click('#locker')
  await p.click('[data-suit="'+suit+'"]')
  for(let i=0;i<5;i++){
   await p.locator('#lineup button').nth(i).click()
   await p.locator('#standin').evaluate(img=>img.decode())
   const url=await p.getAttribute('#standin','src')
   assert.equal(url,'./'+(suit?'suit'+suit+'-':'')+(i?'hero'+i:'pilot0')+'.webp')
  }
 }
 assert.deepEqual(issues,[])
 console.log('PASS all four suits for all five pilots without WebGL')
}finally{await b.close()}
