export function framing(dialog){
 const button=document.getElementById('frame-check')
 const panel=document.getElementById('frame-panel')
 const preview=panel.querySelector('video')
 const hint=panel.querySelector('p')
 let ticket=0, timer
 function stop(){
   ticket++
   clearTimeout(timer)
   preview.srcObject?.getTracks().forEach(track=>track.stop())
   preview.srcObject=null
   panel.hidden=true
   button.textContent='Check framing locally'
 }
 function visibility(){if(document.hidden)stop()}
 document.addEventListener('visibilitychange',visibility)
 dialog.addEventListener('close',()=>{
   stop()
   document.removeEventListener('visibilitychange',visibility)
 },{once:true})
 button.onclick=async()=>{
   if(!panel.hidden)return stop()
   const id=++ticket
   panel.hidden=false
   button.textContent='Close preview'
   hint.textContent='Allow this browser to preview your camera. No audio or recording.'
   timer=setTimeout(stop,45000)
   try{
     const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},aspectRatio:{ideal:4/3}},audio:false})
     if(id!==ticket||!dialog.open||document.hidden){
       stream.getTracks().forEach(track=>track.stop())
       return
     }
     preview.onloadedmetadata=()=>{if(ticket===id)panel.scrollIntoView({block:'center'})}
     preview.srcObject=stream
     hint.textContent=document.getElementById('head').checked?'Center your face. Keep looking ahead as you shift slightly left and right.':'Center your face in the oval. Keep both shoulders and your upper chest visible below it. Preview closes automatically.'
     panel.scrollIntoView({block:'nearest'})
   }catch{
     if(ticket===id)hint.textContent='Browser preview unavailable. You can still use the desktop SDK or manual tuning.'
   }
 }
 return stop
}
