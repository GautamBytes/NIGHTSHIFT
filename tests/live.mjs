import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const url='http://127.0.0.1:'+(process.env.PORT||4571)
const health=async()=> (await fetch(url+'/health')).json()
assert.deepEqual(await health(),{configured:true,active:false},'Check local setup and close other camera sessions first.')
const speech=process.argv.includes('--speech')
const head=process.argv.includes('--head')
const motion=process.argv.includes('--movement')
assert.ok(!(head&&motion),'Choose one tuning source')
const browser=await chromium.launch({channel:'chrome',headless:false})
const page=await browser.newPage()
try{
 await page.goto(url)
 await page.click('#launch')
 if(head)await page.check('#head')
 if(motion)await page.check('#movement')
 if(speech)await page.check('#gesture')
 console.log(speech?'Confirm credits, start capture, then say relay only when prompted. No automated transmissions.':'Check framing, confirm your free balance, then start the camera yourself. The test presses Transmit for you.')
 await page.waitForFunction(()=>!document.querySelector('#game').hidden||document.querySelector('#error')?.textContent,{},{timeout:180000})
 assert.equal(await page.isVisible('#game'),true,'Could not start. Check the camera dialog.')
 const result=await page.evaluate(async speech=>{
   const text=id=>document.getElementById(id).textContent
   const visible=id=>!document.getElementById(id).hidden
   const start=performance.now()
   let ready=false,last='',clicks=0
   while(performance.now()-start<180000){
     if(text('saved')==='5 / 5 HOME'&&text('charge')==='9 / 9 links'){
       const deadline=performance.now()+9000
       while(!visible('finish')&&performance.now()<deadline)await new Promise(r=>setTimeout(r,50))
       return {ready,clicks,events:document.querySelector('#debrief p')?.innerText,ships:5,links:9,debrief:visible('finish'),markers:document.querySelectorAll('[data-mark]').length,summary:text('summary')}
     }
     if(visible('finish'))return {ready,clicks,links:document.querySelectorAll('[data-mark]').length,summary:text('summary')}
     const d=text('diagnostic')
     if(!d.startsWith('SmartSpectra')&&!d.startsWith('Waiting for')&&!d.startsWith('Shift complete'))break
     if(d.includes('· ready ·'))ready=true
     else last=text('brief')
     const button=document.querySelector('#send.ready:not(:disabled)')
     if(!speech&&button&&text('direction')==='In range'){button.click();clicks++}
     await new Promise(r=>setTimeout(r,50))
   }
   return {ready,clicks,links:0,last}
 },speech)
 console.log(result)
 assert.ok(result.ready&&result.ships===5&&result.links===9,'Incomplete live shift')
 assert.ok(result.debrief&&result.markers===9&&result.summary.startsWith('SmartSpectra'),'Rescued all five, but could not verify the live debrief')
 const expected=head?'Head steer':motion?'Chest motion':'Breath'
 assert.ok(result.summary.startsWith('SmartSpectra '+expected),'Input changed during verification')
 if(speech){
   assert.match(result.events,/\b9 speech triggers\b/)
   assert.equal(result.clicks,0)
 }
 console.log(speech?'PASS live tuning with visible speech':'PASS live tuning with automated transmissions')
}finally{
 if(await page.isVisible('#pause')&&await page.innerText('#pause')==='Pause')await page.click('#pause',{timeout:1500}).catch(()=>{})
 await browser.close()
 for(let i=0;i<10&&(await health()).active;i++)await new Promise(r=>setTimeout(r,1000))
 assert.equal((await health()).active,false,'Check camera shutdown')
 console.log('Local session inactive')
}
