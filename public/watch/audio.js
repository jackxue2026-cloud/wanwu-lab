// 修一块旧表 · sound. Real CC0 recordings (sfx/) for the parts that must sound true — escapement ticks,
// winding clicks, screws on steel, snaps — layered with small synthesized bodies; everything falls back
// to pure synthesis if a sample has not loaded yet.
const rnd=(a,b)=>a+Math.random()*(b-a);
export const S={on:true};
let AC=null,bus,rev,NB;
const BUF={};
const FILES={tick:[0,1,2,3],tickw:[0,1,2,3],wind:[0,1,2,3,4,5],snap:[0,1,2,3],clink:[1,2,3,4],screw:[0,2,3],drop:[''],brush:['']};

export function audio(){
  if(AC){if(AC.state!=='running')AC.resume();return AC}
  AC=new (window.AudioContext||window.webkitAudioContext)();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4;comp.connect(AC.destination);
  bus=AC.createGain();bus.gain.value=S.on?1:0;bus.connect(comp);
  rev=AC.createConvolver();const L=AC.sampleRate*.6|0,ir=AC.createBuffer(2,L,AC.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.4)}
  rev.buffer=ir;const rg=AC.createGain();rg.gain.value=.2;rev.connect(rg).connect(bus);
  NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const nd=NB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  for(const[k,ids]of Object.entries(FILES)){BUF[k]=[];for(const i of ids)fetch(`sfx/${k}${i}.wav`).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>AC.decodeAudioData(b,ok,no))).then(b=>BUF[k].push(b)).catch(()=>{})}
  return AC}
export function setOn(on){S.on=on;if(bus)bus.gain.value=on?1:0}
export const now=()=>AC?AC.currentTime:0;

function voice(vol=1,wet=.3,lp=0){const g=AC.createGain();g.gain.value=vol;let head=g;
  if(lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.5;g.connect(f);head=f}
  head.connect(bus);if(wet){const w=AC.createGain();w.gain.value=wet;head.connect(w).connect(rev)}return g}
function play(name,{vol=1,rate=1,lp=0,wet=.2,t=0,det=.04}={}){if(!AC)return false;const arr=BUF[name];if(!arr||!arr.length)return false;
  const src=AC.createBufferSource();src.buffer=arr[Math.random()*arr.length|0];src.playbackRate.value=rate*(1+rnd(-det,det));
  src.connect(voice(vol,wet,lp));src.start(AC.currentTime+t);return true}
function ring(parts,vol=1,t=0,o={}){if(!AC)return;const t0=AC.currentTime+t,out=voice(vol,o.wet??.3,o.lp);
  for(const[f,d,a]of parts){const os=AC.createOscillator(),g=AC.createGain();os.frequency.value=f*(o.det?rnd(1-o.det,1+o.det):1);
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(a,t0+.0015);g.gain.exponentialRampToValueAtTime(.0001,t0+d);
    os.connect(g).connect(out);os.start(t0);os.stop(t0+d+.05)}}
function noise(dur,type,freq,q,vol=1,t=0,o={}){if(!AC)return;const t0=AC.currentTime+t,src=AC.createBufferSource();src.buffer=NB;
  const f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t0+dur);
  const g=AC.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+(o.att||.0008));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  src.connect(f).connect(g).connect(voice(1,o.wet??.2,o.lp));src.start(t0,Math.random()*1.5);src.stop(t0+dur+.05)}
function thump(f0,f1,dur,vol,t=0){if(!AC)return;const t0=AC.currentTime+t,os=AC.createOscillator(),g=AC.createGain();
  os.frequency.setValueAtTime(f0,t0);os.frequency.exponentialRampToValueAtTime(f1,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.002);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  os.connect(g).connect(voice(1,.12));os.start(t0);os.stop(t0+dur+.05)}

export const snd={
  // a screw turning in its thread: one tiny dry click every sixth of a turn
  thread(k=0,small=false){play('wind',{vol:(small?.22:.32)-.12*k,rate:small?1.7:1.35,wet:.08})||(noise(.006,'bandpass',5200,2.2,.5-.25*k,0,{wet:.1}),ring([[6900,.02,.1]],1,0,{wet:.1}))},
  grain(){noise(.004,'bandpass',rnd(1800,3200),3,rnd(.15,.3),0,{wet:.06})},
  crack(){play('snap',{vol:.55,rate:.7})||noise(.012,'bandpass',2400,1.6,1.1);thump(210,90,.06,.45)},
  wrong(){noise(.005,'bandpass',1500,2,.3,0,{wet:.1})},
  snug(){play('snap',{vol:.75,rate:.9});thump(260,120,.05,.35,.003);if(!BUF.snap?.length)noise(.006,'highpass',2600,.7,.9)},
  // a case screw dropped into the steel dish: a real recording of screws bouncing on metal
  dish(){play('drop',{vol:1,rate:rnd(.95,1.1),wet:.35,det:0})||ring([[1730,.5,.18],[4120,.35,.1],[7400,.07,.15]],1,0,{wet:.4})},
  cup(){play('clink',{vol:.7,rate:rnd(1.1,1.3),wet:.3})||ring([[2300,.3,.15],[6100,.15,.1]],1)},
  pickup(){play('screw',{vol:.22,rate:1.4,wet:.05})||ring([[5200,.05,.06]],1)},
  tweez(){ring([[7800,.035,.07],[11800,.02,.05]],1,0,{wet:.1});noise(.003,'highpass',6000,.7,.25,0,{wet:.05})},
  pop(){thump(170,55,.16,.9);play('snap',{vol:.9,rate:.55,wet:.3});noise(.03,'bandpass',1200,1,.9,0,{wet:.3});ring([[1180,.45,.14],[2860,.3,.08],[4730,.2,.06]],1,.004,{wet:.4})},
  knifeIn(){noise(.02,'bandpass',3400,3,.4,0,{f2:5200});play('screw',{vol:.2,rate:1.6})},
  matDrop(){thump(140,60,.1,.6);noise(.05,'lowpass',900,.7,.5,0,{wet:.1});play('clink',{vol:.25,rate:.6,wet:.3})},
  // a small brass or steel part set down on the soft mat
  partDown(){thump(420,220,.03,.22);noise(.02,'lowpass',2200,.7,.25,0,{wet:.05});play('clink',{vol:.12,rate:1.5,wet:.1})},
  plastic(){noise(.008,'bandpass',2600,1.2,.7,0,{wet:.15});thump(520,300,.03,.3);noise(.006,'bandpass',1900,1.5,.4,.018,{wet:.1})},
  click(big=0){play('snap',{vol:.5+big*.45,rate:big?.75:1.15,wet:.15})||noise(.005,'highpass',2200,.7,.8+big*.3);thump(300-big*120,110,.05+big*.04,.3+big*.35)},
  seat(){play('snap',{vol:.32,rate:1.35,wet:.1})||noise(.004,'highpass',3000,.7,.5);thump(520,260,.02,.15)},
  whoosh(){noise(.45,'bandpass',380,1.2,.2,0,{f2:1500,att:.15,wet:.2})},
  air(){noise(.5,'bandpass',900,.6,.3,0,{f2:3000,att:.03,wet:.2})},
  // escapement; muffled behind a closed case back
  tick(alt,muf){play(muf?'tickw':'tick',{vol:muf?.42:.55,rate:alt?1.04:.97,lp:muf?2600:0,wet:.15,det:.01})||
    (noise(.0025,'bandpass',alt?4100:3600,4,.6,0,{lp:muf?2400:0}),ring([[alt?5400:5000,.014,.14],[2400,.02,.07]],1,0,{lp:muf?2400:0}))},
  // one tooth of the ratchet wheel passing the click while winding; back-winding slips softly
  wind(k,back,muf){play('wind',{vol:back?.13:.6+k*.15,rate:back?1.25:.95+k*.12,lp:muf?3200:0,wet:.12,det:.03})||noise(.004,'bandpass',4800,2,back?.15:.5)},
  stop(){thump(180,90,.08,.4);noise(.01,'bandpass',1400,1,.4)},
};
// continuous: the brush on the plate (a real brushing loop) and a gasket squeezing (filtered noise)
export function loop(kind){if(!AC)return null;const g=AC.createGain();g.gain.value=0;let src,f=null;
  if(kind==='brush'&&BUF.brush?.length){src=AC.createBufferSource();src.buffer=BUF.brush[0];src.loop=true;src.connect(g)}
  else{src=AC.createBufferSource();src.buffer=NB;src.loop=true;f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=kind==='brush'?3600:600;f.Q.value=kind==='brush'?.7:9;src.connect(f).connect(g)}
  g.connect(voice(1,.15));src.start();
  return{set(v,p=1){g.gain.setTargetAtTime(v,AC.currentTime,.03);if(f)f.frequency.setTargetAtTime((kind==='brush'?2600:600)*p,AC.currentTime,.04);else src.playbackRate.setTargetAtTime(.8+.4*p,AC.currentTime,.05)},
    stop(){g.gain.setTargetAtTime(0,AC.currentTime,.03);setTimeout(()=>{try{src.stop()}catch(e){}},300)}}}
