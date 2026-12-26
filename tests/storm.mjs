import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mission} from '../public/engine.js'
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width:1300,height:950}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.setDefaultTimeout(9000)
await p.goto('http://127.0.0.1:'+(process.env.PORT||4571))
await p.click('#sound')
await p.click('#storm');await p.click('#storm-manual')
const shot=async n=>{await p.waitForTimeout(1250);await p.screenshot({path:'evidence/'+n+'.png',fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
const seed=parseInt((await p.innerText('#route')).split(' ')[1],36)
const wait=()=>p.waitForFunction(()=>!document.getElementById('send').disabled)
for(const boost of [false,true]){
 const r=mission(seed,null,true)
 assert.equal(parseInt((await p.innerText('#route')).split(' ')[1],36),seed)
 const shotAt=async x=>{
  await wait()
  await p.fill('#receiver',String(Math.round(1000*x)))
  await p.waitForTimeout(110)
  await p.click('#send');r.send(x)
  for(let i=0;i<50;i++)r.step(.5,.1)
  assert.equal(await p.innerText('#points'),r.points+' pts')
 }
 await shotAt(r.target);await shotAt(r.target)
 await wait()
 if(!boost){
  await shot('choice');await p.setViewportSize({width:360,height:820});await shot('narrow')
  await p.setViewportSize({width:1300,height:950})
 }
 await shotAt(boost?r.route[2][1]:r.target)
 assert.match(await p.innerText('#path'),boost?/Boost/i:/Shield/i)
 await shotAt(r.target);await wait()
 await shotAt(r.target);await wait();if(boost)await p.keyboard.press('r');else await p.waitForFunction(()=>document.querySelector('#voice').textContent.startsWith('Second note:'),null,{timeout:13000})
 assert.match(await p.innerText('#voice'),/Second note/)
 await shotAt(0)
 assert.equal(r.band,boost?0:1)
 if(boost)assert.match(await p.innerText('#path'),/Boost lost/i)
 assert.equal(await p.locator('#chain .linked').count(),boost?4:5)
 while(!r.done)await shotAt(r.target)
 await p.waitForSelector('#finish')
 assert.equal(await p.locator('[data-mark]').count(),9)
 assert((await p.innerText('#result')).includes(r.points+' pts'))
 assert.equal(r.points,boost?1510:1650)
 if(boost)assert.match(await p.innerText('#result'),/-140 vs last run/)
 console.log(await p.innerText('#result'))
 await shot(boost?'boost':'shield')
 if(!boost)await p.click('#replay')
}
await p.reload();await p.click('#storm')
assert.match(await p.innerText('#record'),/[1-9]\d{3}/)
await p.click('#storm-switch')
assert.match(await p.innerText('#source'),/SINGLE SWITCH/)
await p.click('#exit')
await p.click('#storm');await p.click('#storm-live')
await p.waitForSelector('#consent')
assert.equal(await p.isChecked('#consent'),false)
await p.click('#manual');assert(await p.isVisible('#score'))
assert.deepEqual(errors,[])
console.log('PASS Storm branches, misses, persistence, mobile, replay and consent')
}finally{await browser.close()}
