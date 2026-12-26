import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const pi=Math.PI
export function crew(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.75,2.75,2.75,-2.75,.1,30)
 camera.position.set(0,.22,12);camera.lookAt(0,0,0)
 scene.add(new T.HemisphereLight(0xfffaff,0x9476ee,1.65))
 function light(x,y,z,col,i){const l=new T.DirectionalLight(col,i);l.position.set(x,y,z);scene.add(l)}
 light(-3,6,5,0xffedda,2.25);light(4,3,-2,0x67edff,4.5);light(-3,-1,-3,0xff7aae,3);light(2,0,4,0xffecff,.42)
 const sphere=new T.SphereGeometry(1,40,28)
 const mats=new Map()
 function paint(color,shine=30){
  const key=color+'-'+shine
  if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color,shininess:shine,specular:shine>45?0x8c86aa:0x282235}))
  return mats.get(key)
 }
 const pink=0xff718d,ink=0x211733,navy=0x252153,cream=0xfff6dc,white=0xf9faff,mint=0x32e7d6,gold=0xffb719
 const colors=[0xff7026,0x30c1eb,0x49daad,0xa485ff,0xff5e9d]
 const fur=[0xff9729,0x7554bf,0x89ffe3,0xffe3a4,0xffba64]
 function put(g,m,x,y,z){g.add(m);m.position.set(x,y,z);return m}
 function group(g,x,y,z){return put(g,new T.Group(),x,y,z)}
 function ball(g,c,x,y,z,w,h=w,d=w,s=30){const b=put(g,new T.Mesh(sphere,paint(c,s)),x,y,z);b.scale.set(w,h,d);return b}
 function box(g,c,x,y,z,w,h,d,r=.09){return put(g,new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),paint(c,55)),x,y,z)}
 function hoop(g,c,x,y,z,r,t){return put(g,new T.Mesh(new T.TorusGeometry(r,t,14,72),paint(c,55)),x,y,z)}
 function line(g,c,r,...points){const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return put(g,new T.Mesh(new T.TubeGeometry(path,18,r,9,false),paint(c)),0,0,0)}
 function star(g,x,y,z,r,c){
  const shape=new T.Shape()
  for(let j=0;j<10;j++){let a=j*pi/5,b=r*(j%2?.51:1);shape[j?'lineTo':'moveTo'](b*Math.sin(a),b*Math.cos(a))}
  shape.closePath()
  return put(g,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.025,bevelSegments:3,bevelSize:r*.092,bevelThickness:.024}),paint(c,65)),x,y,z)
 }
 let prev
 const styles=[null,[0x2ee9d3,0x1962c4,0xffe346],[0xffd441,0xff5520,0x932754],[0x4e3189,0xf431af,0x74ffed]]
 function pilot(i,suit){
  if(prev){
    scene.remove(prev)
    prev.traverse(n=>{if(n.geometry&&n.geometry!==sphere)n.geometry.dispose()})
  }
  const [cloth,main,insignia]=styles[suit]||[white,colors[i],gold]
  const root=prev=group(scene,0,0,0),skin=fur[i]
  const head=group(root,0,.72,0),eyes=[]
  box(root,navy,0,-.65,-.52,1.84,1.63,.8,.26)
  box(root,main,0,-.65,-.64,1.95,1.45,.84,.24)
  ball(root,cloth,0,-.91,0,.86,.97,.68,60)
  const belt=hoop(root,navy,0,-1.39,0,.70,.115);belt.rotation.x=pi/2;belt.scale.y=.84
  box(root,navy,0,-1.0,.649,.97,.55,.14,.12)
  box(root,main,0,-.98,.725,.83,.4,.09)
  for(const j of [-1,0,1])ball(root,[cream,mint,ink][j+1],j*.23,-.98,.795,.073,.073,.045)
  box(root,cream,0,-1.45,.58,.38,.22,.11,.05)
  const collar=hoop(root,ink,0,-.41,0,.79,.145);collar.rotation.x=pi/2
  const hands=[]
  for(const sign of [-1,1]){
   const leg=group(root,.365*sign,-1.50,0);leg.rotation.z=sign*.31;leg.rotation.x=sign*-.34
   ball(leg,cloth,0,-.23,.04,.35,.53,.34)
   ball(leg,main,0,-.53,.075,.366,.20,.35)
   box(leg,cloth,0,-.71,.19,.74,.46,.95,.21)
   box(leg,navy,0,-.90,.20,.75,.19,.96,.08)
   box(leg,main,0,-.72,.657,.42,.12,.07,.035)
   const arm=group(root,sign*.68,-.75,0);hands.push(arm)
   ball(arm,main,0,0,0,.374,.36,.37)
   ball(arm,cloth,0,-.35,.08,.30,.56,.31)
   ball(arm,navy,0,-.68,.15,.317,.16,.314)
   ball(arm,main,0,-.78,.16,.314,.16,.317)
   const glove=group(arm,0,-1.02,.18)
   ball(glove,white,0,0,0,.355,.326,.327)
   ball(glove,white,sign*.28,.085,.19,.154,.19,.155)
   for(let j=-1;j<2;j++)ball(glove,white,j*.174,-.165,.012,.163,.22,.26)
   ball(head,navy,sign*1.36,0,-.005,.275,.55,.47)
   ball(head,main,sign*1.49,.025,.015,.269,.458,.423,75)
   ball(head,gold,sign*1.616,.04,.12,.14,.264,.247)
  }
  ball(head,cloth,0,0,0,1.55,1.455,1.38,68)
  ball(head,main,0,-.04,.44,1.485,1.355,1.112,75)
  ball(head,navy,0,-.06,.62,1.43,1.274,1.03,65)
  ball(head,0x272045,0,-.06,.80,1.36,1.20,.986,85)
  const aerial=line(head,navy,.055,[1.27,.45,.03],[1.45,.98,.04],[1.32,1.32,.04])
  ball(head,main,1.32,1.32,.04,.154,.154,.154,70)
  for(const s of [-1,1]){
   if(i===0||i===4){
    const ear=group(head,s*.805,1.08,.32);ear.rotation.z=-s*.38
    const shape=new T.Shape();shape.moveTo(-.41,0);shape.lineTo(-.12,.55);shape.quadraticCurveTo(0,.77,.12,.55);shape.lineTo(.41,0);shape.closePath()
    put(ear,new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.3,bevelEnabled:true,bevelSize:.1,bevelThickness:.15,bevelSegments:5}),paint(main)),0,0,0)
    ball(ear,pink,0,.277,.49,.145,.237,.062)
   }else if(i===1){
    ball(head,main,s*.94,1.11,.08,.494,.53,.32)
    ball(head,navy,s*.94,1.15,.32,.31,.33,.14)
   }else if(i===2){
    for(let k=0;k<3;k++)ball(head,pink,s*(1.24+k*.125),.94-k*.32,.18,.53,.16,.15).rotation.z=s*(.67-.24*k)
   }else{
    ball(head,main,s*.69,1.25,0,.33,.71,.34).rotation.z=-s*.35
    ball(head,0xff9aaa,s*.74,1.48,.27,.18,.414,.092).rotation.z=-s*.35
   }
  }
  ball(head,skin,0,-.11,1.21,1.185,1.016,.815,24)
  ball(head,cream,0,-.55,1.55,.91,.49,.49)
  for(const s of [-1,1]){
   if(i===1)ball(head,cream,s*.455,.01,1.83,.384,.425,.12)
   const eye=group(head,s*.444,.024,1.97);eyes.push(eye)
   ball(eye,ink,0,0,0,.149,.209,.085,74)
   ball(eye,white,-.042,.077,.079,.052)
   ball(head,0xff7080,s*.727,-.266,1.861,.178,.096,.052)
   ball(head,cream,s*.212,-.338,1.954,.283,.195,.13)
   if(i===0||i===4)for(let j=0;j<2;j++)line(head,0x6f3527,.023,[s*.865,-.22-j*.145,1.763],[s*1.09,-.18-j*.22,1.61],[s*1.25,-.18-j*.26,1.416])
  }
  ball(head,ink,0,-.515,2.005,.163,.165,.053)
  ball(head,pink,0,-.586,2.05,.10,.066,.022)
  ball(head,0x471d32,0,-.236,2.086,.115,.077,.063,66)
  for(let j=-1;j<=1;j++)ball(head,i===2?0x129e91:0xc35c33,j*.212,.656-Math.abs(j)*.03,1.795,.069,j===0?.184:.124,.055).rotation.z=j*.24
  line(head,white,.052,[-1.13,.46,1.227],[-1.01,.69,1.22],[-.77,.942,1.14])
  star(head,1.053,.628,1.45,.177,insignia)
  if(suit){
    for(let j=0;j<suit;j++)star(head,(j-(suit-1)/2)*.24,1.18,.93,.096,insignia)
    for(const sign of [-1,1])ball(head,insignia,sign*1.68,.09,.2,.095,.15,.14)
    star(root,0,-1.45,.67,.116,insignia)
  }
  if(i===4){for(let j of [-1,1])ball(head,0xff377d,-.80+j*.208,1.026,1.049,.26,.205,.128).rotation.z=j*.37;ball(head,gold,-.80,1.026,1.17,.129)}
  const tail=group(root,-.5,-1.36,-.49)
  if(i===0||i===4){
   line(tail,skin,.15,[0,0,0],[-.65,-.24,0],[-1.1,-.084,.05],[-1.3,.24,.05])
   ball(tail,cream,-1.3,.25,.05,.158,.24,.16)
  }
  return {root,head,eyes,hands,tail}
 }
 let actor,selected=-1
 return (index,t,aim=0,win=false,close=false,suit=0)=>{
  if(selected!==index+5*suit){actor=pilot(index,suit);selected=index+5*suit}
  const {root,head,eyes,hands,tail}=actor
  const size=close?340:Math.min(980,Math.max(480,Math.round(canvas.clientWidth*1.45)))
  if(canvas.width!==size)renderer.setSize(size,size,false)
  camera.zoom=close?1.42:1;camera.updateProjectionMatrix()
  root.position.y=close?-.89:-.055+.105*Math.sin(t*1.85)
  root.rotation.set(-.055,-.175+aim*.14+.06*Math.sin(t*.85),.18+.064*Math.sin(t*1.2))
  head.rotation.set(-.046+.037*Math.sin(2*t),aim*.13+.035*Math.sin(t),-.10+.039*Math.sin(1.5*t))
  hands[0].rotation.z=-1.03-.10*Math.sin(t*2)
  hands[1].rotation.z=1.95+.29*Math.sin(4.7*t)+(win?.38:0)
  tail.rotation.z=.16*Math.sin(t*2.6)
  for(const e of eyes)e.scale.y=.10+.9*Math.min(1,Math.abs((t+.65)%4.2-2.1)*10)
  renderer.render(scene,camera)
 }
}
