import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const origin='http://127.0.0.1:'+(process.env.PORT||4571)
const b=await chromium.launch({channel:'chrome'})
mkdirSync('evidence',{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,100))})
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
 await p.goto(origin)
 await p.evaluate(()=>document.fonts.ready)
 p.setDefaultTimeout(10000)
 const shot=async n=>{await p.waitForTimeout(400);await p.screenshot({path:'evidence/'+n+'.png',fullPage:true});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n)}
 const hit=id=>p.locator('#'+id).click()
 await shot('desktop')
 await hit('launch');assert(await p.locator('#start').isDisabled());await hit('close')
 await hit('testAudio');await p.check('#mono')
 for(const i of [0,1,2]){
  await p.locator('[data-note="'+i+'"]').click()
  assert.match(await p.locator('#heard').innerText(),/mono/)
 }
 await hit('close');await hit('practice')
 await shot('radio')
 await p.keyboard.press('d');assert(await p.locator('body.black').count());await p.keyboard.press('d');await hit('sound');await p.keyboard.press('d');assert.equal(await p.locator('body.black').count(),0)
 await p.keyboard.press('p');await p.keyboard.press('p')
 await p.keyboard.press('ArrowLeft')
 await p.waitForFunction(()=>document.querySelector('#freq').textContent==='109.8')
 const range=p.locator('#receiver')
 for(let n=0;n<9;n++){
 await p.waitForFunction(()=>document.querySelector('#direction').textContent!=='Routing…')
 const freq=parseFloat(await p.locator('#charge').innerText())
 const target=Math.round((freq-100)*50)
 await range.fill(String(target))
 await p.waitForFunction(()=>document.querySelector('#direction').textContent==='In range')
 if(n===3)await shot('mirror')
 if(n===8)await shot('nova')
 await hit('send');await p.waitForTimeout(150)
 console.log('tuning',target)
 }
 await p.locator('#finish').waitFor()
 assert.equal(await p.locator('[data-mark]').count(),9)
 await p.click('[data-mark="8"]')
 assert.match(await p.locator('#entry').innerText(),/Nova/)
 await shot('sunrise')
 const dl=p.waitForEvent('download');await hit('export');await (await dl).saveAs('evidence/card.png')
 await hit('replay')
 await p.waitForFunction(()=>document.querySelector('#pilot').textContent==='Piper')
 await hit('exit')
 for(const width of [390,320,768]){
 await p.setViewportSize({width,height:844});await shot('home'+width)
 await hit('guide');await hit('switch');await shot('radio'+width);await hit('exit')
 }
 assert.deepEqual(errors,[])
 console.log('PASS',errors)
}finally{await b.close()}
