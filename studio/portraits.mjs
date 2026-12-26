import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:690,height:690}})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://127.0.0.1:4671/style.css')
await p.evaluate(async()=>{
 document.body.innerHTML='<canvas style="width:680px;height:680px"></canvas>'
 document.body.style='margin:0;background:#382170'
 window.c=document.querySelector('canvas')
 window.draw=(await import('./crew.js')).crew(c)
})
for(let suit=0;suit<=3;suit++)for(let i=0;i<5;i++)for(const close of [false,true]){
 const data=await p.evaluate(([i,suit,close])=>{
   draw(i,0,0,false,close,suit)
   return c.toDataURL('image/webp',close?.94:.90).split(',')[1]
 },[i,suit,close])
 const prefix=suit?'suit'+suit+'-':''
 const name=close?'pilot'+(i||5):i?'hero'+i:'pilot0'
 writeFileSync('public/'+prefix+name+'.webp',Buffer.from(data,'base64'))
}
}finally{await b.close()}
