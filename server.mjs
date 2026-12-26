import http from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
export function serve(port=4571,loadSensor=async()=>(await import('./sensor.mjs')).createSensor()){
const origin='http://127.0.0.1:'+port
let sensor,busy=false,session='',lastSeen=0
const info=()=>({configured:!!process.env.PRESAGE_API_KEY,...(sensor?.status()||{state:'idle',value:0.5,message:'Camera off'})})
async function stop(){
 session=''
 if(sensor)await sensor.stop()
}
setInterval(()=>{if(session&&Date.now()-lastSeen>6000)stop().catch(()=>{})},1000).unref()
const server=http.createServer(async(req,res)=>{
 const send=(s,data,type='application/json')=>{
 res.writeHead(s,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","Referrer-Policy":"no-referrer"})
 res.end(type==='application/json'?JSON.stringify(data):data)
 }
 const fail=(message,status=400)=>send(status,{error:message})
 try{
 if(req.headers.host!==origin.slice(7))return fail('Local only',403)
 let path=req.url.split('?')[0]
 if(req.method==='GET'){
 if(path==='/health')return send(200,{configured:!!process.env.PRESAGE_API_KEY,active:!!session})
 if(path==='/signal'){
 if(!session||req.headers['x-session']!==session)return fail('Session ended. Reconnect to continue.',403)
 lastSeen=Date.now();return send(200,info())
 }
 if(/^\/voices\/[0-4]\.wav$/.test(path))return send(200,await readFile(new URL('./public'+path,import.meta.url)),'audio/wav')
 if(path==='/')path='/index.html'
 if(!/^\/[\w.-]+$/.test(path)||path.includes('..'))return fail('Missing',404)
 const type={css:'text/css',js:'text/javascript',woff2:'font/woff2',html:'text/html',svg:'image/svg+xml',webp:'image/webp'}[path.split('.').at(-1)]
 if(!type)return fail('Missing',404)
 return send(200,await readFile(new URL('./public'+path,import.meta.url)),type)
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return fail('Local requests only',403)
 let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)return fail('Too large')}
 const data=JSON.parse(body)
 if(path==='/stop'){
 if(session&&session!==data.session)return fail('Another session is active',409)
 await stop();return send(200,{ok:true})
 }
 if(busy||session)return fail('Stop the current session first.',409)
 if(path==='/key'){
 const key=String(data.key||'').trim()
 if(!/^[A-Za-z0-9._~+\/=-]{12,1024}$/.test(key))return fail('Paste the developer API key only.')
 await writeFile(new URL('.env',import.meta.url),'PRESAGE_API_KEY='+key+'\n',{mode:0o600})
 process.env.PRESAGE_API_KEY=key
 return send(200,{ok:true})
 }
 if(path==='/start'&&data.consent===true&&data.free===true){
 if(!process.env.PRESAGE_API_KEY)return fail('Set a free developer key first.')
 busy=true
 try{
 sensor=await loadSensor()
 const initial=await sensor.start(data.gesture===true,data.head===true,data.movementOnly===true,data.storm===true);if(initial.state==="error")return fail(initial.message)
 session=crypto.randomUUID();lastSeen=Date.now()
 return send(200,{session})
 }catch{await stop();return fail('Camera unavailable. Check SDK setup, key, free credits and macOS camera permission.')}
 finally{busy=false}
 }
 fail('Consent required')
 }catch{fail('Request failed or file missing.',400)}
})
server.listen(port,'127.0.0.1',()=>console.log(origin))
for(const sig of ['SIGTERM','SIGINT'])process.on(sig,async()=>{await stop();process.exit()})

return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)serve(Number(process.env.PORT||4571))
