// Fixed seeds keep the scenery stable when the player resizes the window.
function generator(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
}

const tau = 2 * Math.PI
const clamp = n => Math.max(0, Math.min(1, n))
function glow(c, x, y, r, center, edge = '#00000000') {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,center)
  g.addColorStop(1,edge)
  c.fillStyle = g
  c.fillRect(x-r,y-r,2*r,2*r)
}

function background(width,height) {
  const sky = new OffscreenCanvas(width,height)
  const ctx = sky.getContext('2d')
  const random = generator(4281)
  const table = Float32Array.from({length:65536},random)
  const at = (x,y) => table[(x&255) + ((y&255)<<8)]
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y)
    let u=x-i, v=y-j
    u *= u*(3-2*u); v *= v*(3-2*v)
    return (at(i,j)*(1-u) + at(i+1,j)*u)*(1-v) + (at(i,j+1)*(1-u) + at(i+1,j+1)*u)*v
  }
  function billow(x,y) {
    let sum=0
    for (let w=.5;w>.01;w*=.5) {
      sum+=noise(x,y)*w
      const u=x
      x=1.6*x-1.26*y+19
      y=1.26*u+1.6*y+37
    }
    return sum
  }
  const image=ctx.createImageData(width,height)
  const px=image.data
  const radius=Math.max(width*1.31,height*.97)
  const top=height*.687
  const sx=width*.806
  const horizon=x=>top+radius-Math.sqrt(Math.max(0,radius*radius-(x-width*.615)**2))
  const sy=horizon(sx)
  for (let x=0;x<width;x++) {
    const skyLine=horizon(x), longitudinal=x/height
    for(let y=0;y<height;y++) {
      const d=(skyLine-y)/height
      const solarDistance=Math.hypot(x-sx,y-sy)/height
      const light=Math.exp(-solarDistance*2.6)
      const grain=random()*4-2
      const f=longitudinal*3, h=y/height*3
      let r,g,b
      if(d>=0) {
        const n=billow(f,h)
        const dust= Math.pow(clamp(n*1.67-.35),3)*Math.exp(-Math.abs((x/width-.72)*.58+y/height-.38+n*.26-.125)*5)
        const halo=Math.exp(-d*9)*(0.38+light)
        r=20+dust*110+halo*67
        g=13+dust*33+halo*23
        b=62+dust*135+halo*146
      } else {
        // Compress the cloud texture as the surface turns away from the viewer.
        const v=Math.sqrt(-d)*11
        const shear=noise(f*2,v)*2
        const n=billow(f*2+shear,v*2+shear)
        const cloud=clamp((n-.38)*3.7)
        const city=n<.47 && random()>.92 && noise(f*9,v*9)>.67
        const rim=Math.exp(d*23)
        const haze=Math.exp(d*7)*(0.25+light)
        r=22+rim*64+cloud*haze*116
        g=15+rim*46+(cloud*123+22)*haze
        b=64+rim*111+(cloud*121+28)*haze
        if(city) {r+=132;g+=76;b+=19}
      }
      const air=Math.exp(-Math.abs(d)*264)*(.58+light)
      const sun=light**6
      const j=(y*width+x)*4
      px[j]=r+grain+air*102+sun*230
      px[j+1]=g+grain+air*202+sun*110
      px[j+2]=b+grain+air*216+sun*36
      px[j+3]=255
    }
  }
  ctx.putImageData(image,0,0)
  ctx.globalCompositeOperation='screen'
  for (let j=0;j<width*height/430;j++) {
    const x=random()*width,y=random()*horizon(x)
    const p=random()**5
    ctx.fillStyle='rgba(207,232,255,'+(.18+p*.8)+')'
    const size=.55+p*1.4
    ctx.fillRect(x,y,size,size)
    if(p>.96) glow(ctx,x,y,6,'#7abfff90')
  }
  glow(ctx,sx,sy,height*.083,'#ffb67988')
  glow(ctx,sx,sy,height*.022,'#fffdeeff')
  ctx.translate(sx,sy);ctx.scale(1,.025)
  glow(ctx,0,0,width*.22,'#ffca81c0')
  return sky
}

function craft(c,t,tune) {
  const path=(d,fill,stroke='#101c30',w=1.4)=>{
    const p=new Path2D(d)
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  }
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const oval=(x,y,rx,ry,color)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()
  }
  const paint=(a,b,...colors)=>{
    const g=c.createLinearGradient(0,a,0,b)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  const alloy=paint(-45,43,'#718995','#fff9dc','#d6e2df','#5a8190','#16304a','#ffbd75')
  const orange=paint(-43,42,'#fff4cb','#ff893e','#d04c22','#692432','#ffbe71')
  const graphite=paint(-49,44,'#4d7280','#102134','#34536d','#0b162a','#f99459')
  c.save()
  c.rotate(-.43+Math.sin(t*.14)*.026)
  c.lineJoin='round'
  // Folded receiving mast, attitude jets and heat shielding.
  path('M-10 -23L-23 -104M-7 -24L-19 -71M-19 -71L-6 -65M-13 -45L-37 -59','#19324b','#a2bdc5',2)
  path('M-9 0L13 114M-12 0L5 86M28 10L49 88',null,'#68899c',2)
  rect(-42,-64,40,8,'#cfddda')
  rect(-37,-62,19,4,'#fd6d34')
  rect(-35,-102,23,3,'#a8bbc6')
  glow(c,-23,-104,14,'#ff6935a0')
  oval(-23,-104,2.5,2.5,'#ffba6c')
  oval(13,114,2,2,'#fefadf')
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    c.transform(1,sign*.053,sign*.22,.91,0,0)
    rect(35,-6,64,14,'#15273b')
    rect(35,-5,64,5,'#65798b')
    rect(39,4,64,2,'#efbf8e')
    for(let j=0;j<3;j++){
      const x=85+j*53
      rect(x-2,-53,55,112,'#0c162b')
      rect(x,-53,51,107,'#a2b6bb')
      rect(x+1,-52,49,105,'#192e55')
      for(let col=0;col<4;col++)for(let row=0;row<10;row++){
        const gleam=Math.max(0,1-Math.abs(x+col*11-row*8-110-46*Math.sin(t*.28))/68)
        rect(x+2+col*12,-51+row*10.3,11.15,9.65,
          'rgb('+(33+gleam*24)+','+(68+gleam*53)+','+(113+gleam*67)+')')
      }
      rect(x+1,0,49,1,'#a5c0bf')
      rect(x,53,51,2,'#ffd999')
      rect(x,57,51,1,'#bb6836')
      for(let v of [-37,32])rect(x-4,v,7,7,'#adbcc0')
    }
    rect(63,-12,13,24,'#fd8c37')
    rect(66,-11,7,23,'#283848')
    c.restore()
  }
  path('M8 -38L44 -50L66 -36L66 33L39 49L6 35Z',graphite)
  path('M40 -44L55 -42V39L40 46Z',alloy)
  for(const y of [-42,40]){
    rect(44,y-5,22,11,'#8ca4ae')
    rect(58,y-4,15,9,'#25405a')
    rect(66,y+4,7,1.6,'#ffc189')
  }
  path('M-55 -35H33L44 -19V32L34 44H-48Z',alloy)
  path('M12 -36H29V44H12Z',orange)
  rect(31,-31,4,71,'#193144')
  rect(-6,-12,14,20,'#35485a')
  for(let i=0;i<4;i++)rect(-5,-10+i*4,12,1,'#96b5c6')
  for(const x of [0,7,14]){
    rect(x,18,5,3,'#77ffed')
    glow(c,x,20,8,'#4de5d6b0')
  }
  // Parabolic antenna with an offset focal point and three feed struts.
  c.save()
  c.translate(-43,-3)
  c.rotate(-.28)
  path('M0 -58Q86 -1 0 58Z',graphite)
  oval(0,0,33,59,'#ffbe7b')
  oval(-3,-2,33,59,alloy)
  oval(-5,-2,29,54,paint(-56,53,'#162c43','#658392','#d2e3e3','#ffebba'))
  for(let j=0;j<10;j++){
    const a=j*tau/10
    path('M-2 0L'+(-5+29*Math.cos(a))+' '+(-2+54*Math.sin(a)),null,'#17334375',.9)
  }
  oval(-6,0,8,14,'#112841')
  path('M-10 -53L-55 4L-16 46M18 5L-55 4',null,'#14243a',3)
  path('M-10 -53L-55 4L-16 46M18 5L-55 4',null,'#fff3d3',1)
  rect(-62,-4,19,15,'#13243b')
  rect(-62,-2,12,12,'#ff7a3b')
  oval(-62,4,3,6,'#fffbcf')
  c.globalCompositeOperation='screen'
  glow(c,-61,4,24,'#ff6712a0')
  for(let i=0;i<3;i++){
    const phase=(t*.32+i/3)%1
    c.beginPath()
    c.ellipse(-62,4,21+phase*98,24+phase*140,0,Math.PI-.58,Math.PI+.58)
    c.strokeStyle='rgba(133,255,242,'+((1-phase)*(.33+.43*tune))+')'
    c.lineWidth=1.8;c.stroke()
  }
  c.restore()
  c.restore()
}

const hulls=[
 'M39 0L-32 19L-18 0L-32 -19Z',
 'M32 0L9 11L-21 21L-32 14L-28 -15L-20 -20L10 -11Z',
 'M44 0L-14 9L-33 29L-27 0L-33 -29L-14 -9Z',
 'M30 0L-8 15L-36 15L-28 -16L-8 -16Z',
 'M45 0L-6 18L-29 20L-21 4L-41 0L-21 -4L-29 -20L-6 -18Z'
].map(p=>new Path2D(p))
const liveries=['#ff8653','#85f5eb','#e2b4ff','#f9de71','#ffbfac']
function flyby(c,slot,x,y,angle,scale,t){
 c.save()
 c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
 const length=85+17*Math.sin(t*11+slot)
 const trail=c.createLinearGradient(-length,0,-22,0)
 trail.addColorStop(0,'#66f6ff00');trail.addColorStop(.77,'#54e9ffb0');trail.addColorStop(1,'#ffffff')
 c.beginPath();c.moveTo(-18,-7);c.lineTo(-length,0);c.lineTo(-18,7);c.fillStyle=trail;c.fill()
 glow(c,-25,0,30,'#7edbff')
 const g=c.createLinearGradient(0,-16,0,16)
 g.addColorStop(0,'#fff7d0');g.addColorStop(.5,'#b1c8cf');g.addColorStop(.51,'#526e90');g.addColorStop(1,'#14243a')
 c.fillStyle=g;c.fill(hulls[slot])
 c.strokeStyle='#071227';c.lineWidth=1.6;c.stroke(hulls[slot])
 c.fillStyle=liveries[slot];c.fillRect(-15,-10,7,20)
 c.fillStyle='#0b1c36';c.beginPath();c.ellipse(6,-1,14,6,0,0,tau);c.fill()
 c.fillStyle='#a7efff';c.fillRect(3,-5,10,2)
 glow(c,17,-2,12,'#ffcc80cd')
 c.restore()
}

export function initSpace(canvas) {
  const c=canvas.getContext('2d',{alpha:false})
  let backdrop, w=0, h=0, time=0, last=0, shift=0, sunrise=0, frame=0
  const state={playing:false,progress:0,tune:.5,reduced:false,won:false}
  const random=generator(590)
  const stars=Array.from({length:82},()=>[random(),random()*.65,random()])
  let crew=0
  const arrival=[]
  function resize(){
    const dpr=Math.min(1.75,window.devicePixelRatio||1)
    w=canvas.clientWidth || innerWidth
    h=canvas.clientHeight || innerHeight
    canvas.width=Math.round(dpr*w)
    canvas.height=Math.round(dpr*h)
    c.setTransform(dpr,0,0,dpr,0,0)
    const k=Math.min(dpr,1640/w,1110/h)
    backdrop=background(Math.ceil(w*k),Math.ceil(h*k))
    schedule()
  }
  function draw(now){
    frame=0
    const dt=Math.min(.08,(now-last)*.001)
    last=now
    if(!state.reduced)time+=dt
    const lerp=state.reduced?1:1-Math.exp(-dt*4)
    shift+=(Number(state.playing||state.won)-shift)*lerp
    sunrise+=(Number(state.won)-sunrise)*lerp
    c.drawImage(backdrop,0,0,w,h)
    c.save()
    c.globalCompositeOperation='screen'
    for(const [u,v,r] of stars){
      const x=u*w+Math.cos(time*.09+r*tau)*12*r, y=v*h+Math.sin(time*.05+r*tau)*8*r
      const a=.5+.23*Math.sin(time*1.6+r*44)
      const size=.65+r*1.15
      c.globalAlpha=a
      c.fillStyle='#e7fbff'; c.fillRect(x,y,size,size)
      if(r>.88){
        c.fillRect(x-3,y+.5,8,.8);c.fillRect(x+.5,y-4,.8,10)
        glow(c,x,y,10,'#9ee7ff80')
      }
    }
    c.globalAlpha=.28+state.progress*.35+sunrise*.37
    const east=w*.807, dawn=h*(.715-sunrise*.22)
    glow(c,east,dawn,h*(.13+sunrise*.55),'#ff9c41')
    if(sunrise>.01){
      c.globalAlpha=sunrise
      glow(c,east,dawn,h*.21,'#ffbd67')
      glow(c,east,dawn,h*.105,'#ffe18b')
      c.fillStyle='#fffde8';c.beginPath();c.arc(east,dawn,h*.028*sunrise,0,tau);c.fill()
      c.translate(east,dawn);c.scale(1,.015)
      glow(c,0,0,w*.5,'#ffde9e')
    }
    c.restore()
    const small=w<700
    const size=Math.min(w*(small?.59:.31),h*.58)/490
    c.save()
    c.translate(w*((small?.68:.74)+shift*.10)+Math.sin(time*.19)*9,h*((small?.245:.35)-shift*.15)+Math.cos(time*.53)*7)
    c.scale(size*(1-.59*shift),size*(1-.59*shift))
    if(state.playing&&w>1120)craft(c,time,state.tune)
    c.restore()
    const formationY=Math.max(95,h*.126)
    for(let i=0;i<crew;i++){
      const elapsed=time-arrival[i]
      const p=state.reduced?1:clamp(elapsed/3.25)
      const u=1-(1-p)**2.3
      const homeX=w*(.245+i*.09)
      const homeY=formationY+Math.abs(i-2)*4
      const sign=i%2?1:-1
      const sx=sign<0?-40:w+40
      const x=homeX+(sx-homeX)*(1-u)**2.3
      const y=homeY+(h*.78-homeY)*(1-u)**4
      const direction=sign<0?-.08:-3.06
      const rotation=direction-Math.atan2(4*(h*.78-homeY)*(1-u)**1.7,Math.abs(homeX-sx)*2.3)*(-sign)
      const size=Math.min(w/1900,.79)*(1+1.7*(1-u))
      flyby(c,i,x,y+Math.sin(time*1.3+i)*2.2,rotation,size,time)
      if(p<1){
        c.save();c.globalAlpha=1-p
        c.strokeStyle=liveries[i];c.lineWidth=2
        c.beginPath();c.arc(x,y,(37+30*p)*size,0,tau);c.stroke()
        c.restore()
      }
    }
    if(!state.reduced)schedule()
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(draw)
  }
  let debounce
  window.addEventListener('resize',()=>{
    clearTimeout(debounce)
    debounce=setTimeout(resize,115)
  })
  resize()
  return next=>{
    Object.assign(state,next)
    const target=Math.min(5,Math.max(0,Math.round(state.progress*5)))
    if(target<crew)arrival.length=target
    while(arrival.length<target)arrival.push(time)
    crew=target
    schedule()
  }
}
