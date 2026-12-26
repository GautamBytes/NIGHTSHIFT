const colors=['#ff9d43','#51d6ff','#5cf4c4','#bb99ff','#ff82b3']
const bios=['Courier 07  ·  Looking for his little sister','Tug 14  ·  Chasing a faint echo','Survey 03  ·  One flare left','Medic 11  ·  Following the lights','Transport 05  ·  Waiting for a familiar call']
export function outfit(i,suit,full=false){
 const file=full?(i?'hero'+i:'pilot0'):'pilot'+(i||5)
 return './'+(suit?'suit'+suit+'-':'')+file+'.webp'
}
export function dress(fleet,suit=0){
 const image=i=>outfit(i,suit)
 const el=id=>document.getElementById(id)
 const canvas=el('mascot')
 let chosen=0,reduced=false,draw,view='landing',aim=0,last=0,frame=0
 const action=()=>{
   if(!frame&&draw&&view==='landing'&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 function tick(ms){
   frame=0
   if(view!=='landing'||document.hidden||!draw)return
   if(ms-last>40||reduced){
     last=ms
     draw(chosen,reduced?0:ms/1000,aim,false,false,suit)
     canvas.hidden=false;el('standin').hidden=true
   }
   if(!reduced)action()
 }
 function pick(index){
   chosen=index
   el('pilot-tag').textContent=fleet[index].name
   el('stage').style.setProperty('--accent',colors[index])
   el('bio').textContent=bios[index]
   for(const [n,btn] of [...el('lineup').children].entries())btn.setAttribute('aria-pressed',n===index)
   el('standin').src=outfit(index,suit,true);last=-100
   action()
 }
 for(const [i,p] of fleet.entries()){
   const btn=document.createElement('button')
   btn.setAttribute('aria-label','Meet '+p.name)
   btn.title=p.name
   btn.style.setProperty('--accent',colors[i])
   btn.innerHTML='<img src="'+image(i)+'" alt="">'
   btn.onclick=()=>pick(i)
   el('lineup').append(btn)
   const member=new Image()
   member.src=image(i);member.alt=p.name
   member.style.setProperty('--accent',colors[i])
   el('party').append(member)
 }
 pick(0)
 document.addEventListener('visibilitychange',action)
 el('stage').onpointermove=e=>{
   const rect=e.currentTarget.getBoundingClientRect()
   aim=reduced?0:(e.clientX-rect.left)/rect.width*2-1
 }
 el('stage').onpointerleave=()=>{aim=0}
 const fallback=()=>{draw=null;canvas.hidden=true;el('standin').hidden=false}
 canvas.addEventListener('webglcontextlost',fallback)
 if(canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})){
   import('./crew.js').then(({crew})=>{draw=crew(canvas);action()}).catch(fallback)
 }else fallback()
 return {
   equip(index){
    suit=index
    for(const [i,btn] of [...el('lineup').children].entries()){
      btn.querySelector('img').src=image(i)
      el('party').children[i].src=image(i)
    }
    delete el('portrait').dataset.pilot
    pick(chosen)
   },
   view(page){view=page;if(page==='landing')pick(chosen)},
   motion(value){reduced=value;document.body.classList.toggle('still',value);aim=0;action()},
   pilot(i){
    if(el('portrait').dataset.pilot===String(i))return
   el('portrait').dataset.pilot=String(i)
   el('portrait').style.setProperty('--accent',colors[i])
    el('portrait').innerHTML='<img src="'+image(i)+'" alt="">'
   },
   rescue(i){
    if(reduced)return
    for(let j=0;j<12;j++){
      const node=document.createElement('i')
      node.className='spark';node.textContent=j%3?'✦':'★'
      node.style.color=colors[(i+j)%5];el('portrait').append(node)
      const a=j*Math.PI/6,r=58+Math.random()*48
      const anim=node.animate([{transform:'scale(.3)',opacity:0},{opacity:1,offset:.2},{transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) rotate(90deg)',opacity:0}],{duration:780,delay:j*12})
      anim.onfinish=()=>node.remove()
    }
   }
 }
}
