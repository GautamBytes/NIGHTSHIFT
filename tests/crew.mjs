import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('evidence',{recursive:true})
const origin=process.env.SITE||'http://127.0.0.1:'+(process.env.PORT||4571)
const b=await chromium.launch({channel:'chrome'})
try{
 for(const fallback of [false,true]){
  const p=await b.newPage({viewport:{width:1390,height:840}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(fallback)await p.addInitScript(()=>{
   const orig=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl2'?null:orig.call(this,type,...args)}
  })
  await p.goto(origin);await p.evaluate(()=>document.fonts.ready)
  if(!fallback)await p.waitForFunction(()=>document.querySelector('#standin').hidden)
  for(const [i,name] of ['Piper','Atlas','Lumi','Sol','Nova'].entries()){
   await p.click('[aria-label="Meet '+name+'"]')
   assert.equal(await p.innerText('#pilot-tag'),name)
   await p.waitForTimeout(400)
   if(fallback)assert(await p.locator('#standin').evaluate(img=>img.naturalWidth>0&&!img.hidden))
   if(!fallback)await p.screenshot({path:'evidence/crew'+i+'.png'})
  }
  await p.click('#motion')
  assert.equal(await p.getAttribute('#motion','aria-pressed'),'false')
  await p.click('#practice')
  await p.waitForFunction(()=>document.querySelector('#portrait img')?.complete)
  assert.equal(await p.locator('#fleet img').count(),5)
  await p.click('#exit')
  for(const width of [320,390,768,1024,1440]){
   await p.setViewportSize({width,height:800})
   await p.waitForTimeout(200)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('h1').getBoundingClientRect().right<=innerWidth))
  }
  assert.deepEqual(errors,[])
  console.log('PASS five pilots, motion off, radio, responsive widths',fallback?'image fallback':'WebGL')
  await p.close()
 }
}finally{await b.close()}
