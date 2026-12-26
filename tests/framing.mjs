import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 let launches=0
 p.on('request',r=>{if(r.url().endsWith('/start'))launches++})
 await p.goto('http://127.0.0.1:'+(process.env.PORT||4571))
 await p.click('#launch')
 await p.click('#guided-preset')
 assert.equal(await p.isChecked('#movement'),true)
 assert.equal(await p.isChecked('#gesture'),true)
 assert.equal(await p.isChecked('#consent'),false)
 assert.equal(await p.isDisabled('#start'),true)
 await p.click('#frame-check')
 await p.waitForFunction(()=>document.querySelector('video').videoWidth>0)
 assert.deepEqual(await p.evaluate(()=>{
  window.tracks=document.querySelector('video').srcObject.getTracks()
  return tracks.map(t=>t.kind)
 }),['video'])
 assert.equal(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth),true)
 await p.screenshot({path:'evidence/preview-synthetic.png'})
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>tracks.every(t=>t.readyState==='ended'))
 assert.equal(launches,0)
 console.log('PASS preview video only, mobile layout, escape releases device, zero SDK starts')
}finally{await b.close()}
