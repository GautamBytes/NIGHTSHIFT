const field=document.querySelector('#secret'),msg=document.querySelector('#msg')
if((await (await fetch('/health')).json()).configured)msg.textContent='A key is already saved. Only submit to replace it.'
document.querySelector('#save').onclick=async()=>{
 const key=field.value;field.value=''
 const r=await fetch('/key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})})
 const data=await r.json()
 msg.textContent=data.ok?'Key saved. Camera remains off. Return to the game when ready.':data.error
}
