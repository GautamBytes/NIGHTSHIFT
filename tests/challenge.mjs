import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:1280,height:850}})
 await p.goto('http://127.0.0.1:'+(process.env.PORT||4571))
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.click('#sound');await p.click('#practice')
 const solve=async()=>{
  await p.waitForFunction(()=>document.querySelector('#direction').textContent!=='Routing…')
  const t=parseFloat(await p.locator('#charge').innerText())
  await p.fill('#receiver',String(Math.round((t-100)*50)))
  await p.waitForFunction(()=>document.querySelector('#direction').textContent==='In range')
  await p.click('#send')
 }
 await solve()
 await p.waitForFunction(()=>document.querySelector('#pilot').textContent==='Atlas')
 await p.click('#level')
 await p.fill('#receiver','260')
 await p.waitForFunction(()=>document.querySelector('#direction').textContent==='Carrier found')
 await p.click('#send')
 assert.match(await p.locator('#feedback').innerText(),/Missed/)
 assert.equal(await p.locator('#saved').innerText(),'1 / 5 HOME')
 await p.fill('#receiver','750');await p.click('#send')
 await p.waitForFunction(()=>document.querySelector('#saved').textContent.startsWith('2 /'))
 await p.keyboard.press('s')
 await p.waitForFunction(()=>document.querySelector('#source').textContent.includes('SINGLE SWITCH'))
 assert.match(await p.locator('#saved').innerText(),/2 \/ 5/)
 await p.click('#exit')
 await p.click('#launch')
 assert.equal(await p.locator('#gesture').isChecked(),false)
 assert(await p.locator('#start').isDisabled())
 assert.deepEqual(errors,[])
 console.log('PASS challenge decoy rejected, correct signal rescued, camera opt-in off')
}finally{await b.close()}
