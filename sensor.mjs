// SmartSpectra 3.5 supplies timestamped chest movement. Its stable bit inherits
// the breathing rate verdict. Never substitute a rate estimate for a waveform.
const staleMs = 1250
const calibrationMs = 6500
const ceilingMs = 300000
const neutral = {value: 0.5, progress: 0, ageMs: null}
const clamp = x => Math.max(0, Math.min(1, x))

const guidance = {
  1: 'Face the camera with your shoulders visible.',
  2: 'More than one face. Please use the camera alone.',
  3: 'Center your face in the camera.',
  4: 'Adjust your distance until your face and shoulders fit.',
  5: 'Add steady light in front of you.',
  6: 'Reduce glare or direct sunlight.',
  7: 'Move back. Keep your face, shoulders and upper chest in view.',
  10: 'Camera adjusting. Stay comfortably still.',
  11: 'Camera frames are slow. Close other camera apps.',
  12: 'Motion detected. Settle into a comfortable position.',
  13: 'Move slightly farther from the camera.',
  14: 'Move a little closer to the camera.',
  15: 'Tilt the camera up to center your face.',
  16: 'Tilt the camera down to center your face.',
  17: 'Face the camera directly.'
}
const errors = {
  2: 'SmartSpectra authentication failed. Check your API key.',
  3: 'SmartSpectra configuration rejected. Use manual mode.',
  4: 'No scanning credits available. Use manual mode.',
  5: 'SmartSpectra network unavailable. Use manual mode.',
  7: 'Camera unavailable. Check permission for the Node host.',
  13: 'This key cannot access the requested camera metrics.',
  14: 'Camera frame rate too low for tracking.'
}

function tuner(movementOnly) {
  const samples = []
  let recovery=0, timestamp = -1, last = null, filtered = 0.5, filteredAt = -1
  const age = now => last === null ? null : Math.max(0, Math.round(now - last))
  function reset() {
    recovery=0
    samples.length = 0
    last = null
    filtered = 0.5
    filteredAt = -1
  }
  function append(trace, now) {
    for (const item of trace) {
      const t = Number(item.timestamp) / 1000
      if (!Number.isFinite(t) || t <= timestamp) continue
      if (t - timestamp > staleMs || (last !== null && age(now) > staleMs)) reset()
      timestamp = t
      if ((!movementOnly && !item.stable) || !Number.isFinite(item.value)) {
        reset()
        continue
      }
      if(recovery>0)recovery--
      last = now
      samples.push({t, x:item.value})
      while (samples.length > 900 || t - samples[0].t > 14000) samples.shift()
    }
  }
  function read(now) {
    const ageMs = age(now)
    if (ageMs > staleMs) return {...neutral, ageMs, state:'lost', message:'Signal paused. Waiting for fresh camera data.'}
    const n = samples.length
    const elapsed = n ? timestamp - samples[0].t : 0
    const progress = Math.min(elapsed / calibrationMs, n / 20, 1)
    const warming = {...neutral, ageMs, progress, state:'calibrating', message:!movementOnly&&timestamp>=0&&!n?'Waiting for stable breathing. Stay quiet or pause and choose Chest motion.':'Breathe normally with your shoulders in view.'}
    if(recovery)return {...warming,progress:0,message:"Signal returning. Stay comfortably still."}
    if (progress < 1) return warming
    if(movementOnly){
      const recent=samples.filter(s=>timestamp-s.t<=2000)
      if(recent.length<6||new Set(recent.map(s=>s.x)).size<5)return {...warming,progress:0,message:'Waiting for fresh chest movement.'}
    }
    const sorted = samples.map(s=>s.x).sort((a,b)=>a-b)
    const low = sorted[Math.floor(n*.08)], high = sorted[Math.floor(n*.92)]
    if (high - low < 1e-8) return {...warming,progress:0,message:'No usable movement yet. Check framing and lighting.'}
    const raw = clamp((samples[n-1].x - low) / (high - low))
    const centered = Math.abs(raw - .5) < .035 ? .5 : raw
    if (timestamp !== filteredAt) {
      filtered += .5*(centered-filtered)
      filteredAt = timestamp
    }
    return {movementOnly,value:filtered, progress:1, ageMs, state:'ready', message:'Live chest movement tunes the radio.'}
  }
  return {append,read,reset,interrupt(){recovery=3},get timestamp(){return timestamp}}
}

function headTuner(precision){
  let timestamp=-1,last=null,center=null,value=.5
  const baseline=[]
  function reset(){
    last=null;center=null;value=.5;baseline.length=0
  }
  function append(trace,now){
    for(const sample of trace){
      const t=Number(sample.timestamp)/1000
      if(!Number.isFinite(t)||t<=timestamp)continue
      if(sample.reset||t-timestamp>450||last!==null&&now-last>450)reset()
      timestamp=t
      if(!sample.stable){reset();continue}
      const xs=sample.value.map(p=>p.x).filter(Number.isFinite).sort((a,b)=>a-b)
      const trim=Math.floor(xs.length*.05)
      const left=xs[trim],right=xs[xs.length-1-trim],width=right-left
      if(xs.length<8||!(width>0)){reset();continue}
      last=now
      const x=(left+right)/2
      if(center===null){
        baseline.push({t,x})
        if(t-baseline[0].t<900||baseline.length<10)continue
        const sorted=baseline.map(s=>s.x).sort((a,b)=>a-b)
        center=sorted[Math.floor(sorted.length/2)]
        baseline.length=0
      }
      // Keep neutral reachable after recalibrating at one edge of a sweep.
      const radius=width*.075
      center=Math.max(x-radius,Math.min(x+radius,center))
      const offset=(center-x)/width
      value+=.35*((!precision&&Math.abs(offset)<.012?.5:clamp(.5+offset*7))-value)
    }
  }
  function read(now){
    const ageMs=last===null?null:Math.round(now-last)
    if(ageMs>450)return {...neutral,ageMs,state:'lost',message:'Tracking paused. Face the camera again.'}
    if(center===null)return {...neutral,ageMs,state:'calibrating',progress:baseline.length?Math.min(1,baseline.length/10,(timestamp-baseline[0].t)/900):0,message:'Look straight ahead for one second to set neutral.'}
    return {value,ageMs,progress:1,state:'ready',message:'Shift slightly left or right to tune.'}
  }
  return {append,read,reset,get timestamp(){return timestamp}}
}

async function importSDK() {
  const sdk = await import('@smartspectra/node-sdk')
  const {decodeMetrics} = await import('@smartspectra/node-sdk/messages')
  return {...sdk,decodeMetrics}
}

export function createSensor({apiKey=process.env.PRESAGE_API_KEY, load=importSDK, now=()=>performance.now()}={}) {
  const configured = !!apiKey?.trim()
  let current, closing=Promise.resolve(), generation=0
  let snapshot={...neutral,state:'idle',message:'Camera off.'}
  function status() {
    return {...snapshot, configured, source:'SmartSpectra'}
  }
  function stop(message) {
    generation++
    const session = current
    current = null
    snapshot = message ? {...neutral,state:'error',message} : {...neutral,state:'idle',message:'Camera off.'}
    if (session) {
      clearInterval(session.timer)
      session.tuning.reset()
      if (session.sdk) {
        const sdk = session.sdk
        closing=closing.then(async()=>{
          try { await sdk.stopAsync() } catch {}
          try { await sdk.destroy() } catch {
            snapshot={...neutral,state:'error',message:'Could not confirm camera shutdown. Quit the server.'}
          }
        })
      }
    }
    return closing.then(status)
  }

  async function start(gesture=false,head=false,movementOnly=false,precision=false) {
    if (!configured) return stop('PRESAGE_API_KEY is missing. Set it in the server environment or use manual mode.')
    if (current) return status()
    const id=++generation
    const session=current={tuning:head?headTuner(precision):tuner(movementOnly),since:now()}
    const active=()=>id===generation
    snapshot={...neutral,state:'starting',message:'Starting SmartSpectra…'}
    try {
      await closing
      if (!active()) return status()
      const m=await load()
      if (!active()) return status()
      const sdk=session.sdk=new m.SmartSpectraSDK({
        apiKey, enableTelemetry:false, enableAccumulatedOutput:false,
        logLevel:m.SmartSpectraLogLevel.kNone,
        requestedMetrics:[...(head?[m.MetricType.FACE_LANDMARKS]:[m.MetricType.CHEST_BREATHING,m.MetricType.BREATHING_RATE]),...(gesture?[m.MetricType.TALKING]:[])]
      })
      let voiceAt=-Infinity,speechFrames=0,candidate=null,onsetValue=null,pulseTime=-Infinity,validation=0, pulse=0, voiceStamp=-1, armed=false, quietStart=null, onset=null
      // Posture is advisory for the dial. Strict Breath still requires a stable rate.
      // The landmark packet must still pass its own stability and freshness checks.
      const angleWarning=()=>validation===m.ValidationCode.kFaceNotForward
      const blocked=()=>validation!==0&&!angleWarning()
      const fail=code=>{if(active()) void stop(errors[code] || 'SmartSpectra stopped. Check camera access and try manual mode.')}
      function update() {
        if (!active()) return
        const time=now()
        if(time-session.since>=ceilingMs) return void stop('Five-minute limit reached. Camera stopped.')
        if(blocked()) {
          snapshot={...neutral,state:'lost',message:head&&validation===1?'Center your face in the camera.':guidance[validation] || 'Center your face and shoulders.'}
          return
        }
        const currentReading=session.tuning.read(time)
        const speechFresh=gesture&&time-voiceAt<=500&&Math.abs(session.tuning.timestamp-voiceStamp)<=500
        if(!speechFresh){armed=false;quietStart=onset=null}
        if(currentReading.state!=='ready'){armed=false;quietStart=onset=onsetValue=null}
        snapshot={...currentReading,speechFresh,angleWarning:angleWarning(),pulse,armed,gesture, onsetValue:time-pulseTime<500?onsetValue:null}
      }
      sdk.on('validationStatus',code=>{
        if (!active()) return
        validation=code
        if(blocked()){
          if(!head&&code===m.ValidationCode?.kChestNotVisible)session.tuning.interrupt()
          else session.tuning.reset()
          armed=false;quietStart=onset=onsetValue=null
        }
        update()
      })
      sdk.on('metrics',bytes=>{
        if (!active() || blocked()) return
        try {
          const packet=m.decodeMetrics(bytes)
          const trace=(head?packet.face?.landmarks:packet.breathing?.upperTrace)||[]
          let next=0
          const appendThrough=t=>{
            const start=next
            while(next<trace.length && Number(trace[next].timestamp)/1000<=t)next++
            if(next>start){session.tuning.append(trace.slice(start,next),now());update()}
          }
          if(gesture)for(const sample of packet.face?.talking||[]){
            const t=Number(sample.timestamp)/1000
            if(!Number.isFinite(t)||t<=voiceStamp)continue
            appendThrough(t)
            if(Math.abs(session.tuning.timestamp-t)>350){armed=false;quietStart=onset=null;continue}
            if(t-voiceStamp>500||!sample.stable||snapshot.state!=='ready'){
              armed=false;quietStart=onset=null
            }
            voiceStamp=t
            voiceAt=sample.stable?now():-Infinity
            if(!sample.stable||snapshot.state!=='ready')continue
            if(!sample.detected){
              onset=null;quietStart??=t
              if(t-quietStart>=450)armed=true
            }else{
              quietStart=null;if(onset===null||t-onset>500){onset=t;candidate=snapshot.value;speechFrames=0}
              speechFrames++
              if(armed&&speechFrames>=3&&t-onset>=55){
                armed=false
                const newest=Math.max(session.tuning.timestamp,Number(trace.at(-1)?.timestamp??sample.timestamp)/1000)
                if(newest-t<=350){pulse++;onsetValue=candidate;pulseTime=now()}
              }
            }
          }
          if(next<trace.length)session.tuning.append(trace.slice(next),now())
          update()
        } catch {fail(8)}
      })
      sdk.on('error',fail)
      sdk.on('processingStatus',s=>{
        if (s===m.ProcessingStatus.kError) queueMicrotask(()=>fail(8))
      })
      sdk.useCamera(m.CameraSelection.default,{width:640,height:480,fps:30})
      session.timer=setInterval(update,150)
      session.timer.unref()
      sdk.start()
      update()
    } catch(e) {
      if (active()) await stop(errors[e.code] || 'Unable to start SmartSpectra. Check the SDK installation and camera permission.')
    }
    return status()
  }
  return {start,stop:()=>stop(),status}
}
