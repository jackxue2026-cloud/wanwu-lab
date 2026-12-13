// 修一块旧表 · the bench: camera, gestures and the repair, step by step.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {audio,snd,loop,setOn,S} from './audio.js';
import {buildWorld,TAU,V} from './model.js';

const $=s=>document.querySelector(s);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,eout=t=>1-Math.pow(1-t,3);
const rnd=(a,b)=>a+Math.random()*(b-a);
const vib=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* ================= renderer ================= */
const cv=$('#c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.5));
R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.0;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x14120e);scene.fog=new THREE.Fog(0x14120e,320,700);
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),0.03).texture;scene.environmentIntensity=.9;
const cam=new THREE.PerspectiveCamera(28,1,1,3000);
// a warm desk lamp, a cool fill from the window, a sky bounce
const key=new THREE.DirectionalLight(0xfff0d8,2.7);key.position.set(-70,170,80);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:60,far:420});key.shadow.bias=-.0003;key.shadow.normalBias=.04;key.shadow.radius=3;
scene.add(key,key.target,new THREE.HemisphereLight(0xe4e8ff,0x2a2418,.4));
const rim=new THREE.DirectionalLight(0xcfe0ff,.8);rim.position.set(90,70,-110);scene.add(rim);

const WD=buildWorld(scene,R);
const {W,MV,LID,CROWN,CLICK,BAL,SPR,HH,HM,HS,escape,fork,ratchet,crownW,dust,dustT,DS,screws,PARTS,L,DRV,KNIFE,BRUSH,TWZ}=WD;
const P=Object.fromEntries(PARTS.map(p=>[p.id,p]));
const caseScrews=screws.filter(s=>s.kind==='case'),mvScrews=screws.filter(s=>s.kind==='mv');
const MVH=V(L.HOLDER.x,4.5,L.HOLDER.z);

/* ================= render on demand ================= */
let dirty=true,shadowDirty=true;
const poke=(sh=true)=>{dirty=true;if(sh)shadowDirty=true};

/* ================= camera framing ================= */
const VIEWS={
  face:{t:[0,11,1],el:62,w:56,h:58},
  screws:{t:[-7,8,6],el:60,w:84,h:62,pw:66},
  pry:{t:[0,9,6],el:46,w:64,h:58},
  clean:{t:[0,7,1],el:76,w:34,h:34},
  wind:{t:[7,7,2],el:62,w:60,h:46,pw:54},
  back:{t:[2,7,5],el:56,w:120,h:84,pw:94},
  deep:{t:[42,6,14],el:64,w:50,h:38,pw:40},
  bench:{t:[52,3,-4],el:62,w:92,h:92,pw:80},
};
const CAM={p:V(0,90,140),t:V(0,8,0),p0:V(),t0:V(),p1:V(),t1:V(),k:1,d:1,view:'face'};
function pose(name){const v=VIEWS[name],a=cam.aspect,tv=Math.tan(cam.fov*Math.PI/360),w=a<.85&&v.pw?v.pw:v.w;
  const dist=Math.max(v.h/2/(tv*.78),w/2/(tv*a)),el=v.el*Math.PI/180,dir=V(0,Math.sin(el),Math.cos(el));
  const t=V(...v.t),up=V(0,Math.cos(el),-Math.sin(el));t.addScaledVector(up,-dist*tv*.05);
  return{p:t.clone().addScaledVector(dir,dist),t}}
function view(name,d=1.2){CAM.view=name;const q=pose(name);CAM.p0.copy(CAM.p);CAM.t0.copy(CAM.t);CAM.p1.copy(q.p);CAM.t1.copy(q.t);CAM.k=0;CAM.d=d;poke(false)}
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();const q=pose(CAM.view);
  if(CAM.k>=1){CAM.p.copy(q.p);CAM.t.copy(q.t)}else{CAM.p1.copy(q.p);CAM.t1.copy(q.t)}poke()}
addEventListener('resize',resize);

/* ================= tweens ================= */
const tweens=[];
const tween=(d,fn,delay=0)=>new Promise(res=>tweens.push({d,t:-delay,fn,res}));
const wait=s=>tween(s,()=>{});
function fly(obj,to,{d=.8,arcH=10,rot=null,e=ease}={}){const p0=obj.position.clone(),q0=obj.quaternion.clone(),q1=rot?new THREE.Quaternion().setFromEuler(rot):q0.clone();
  return tween(d,k=>{const kk=e(k);obj.position.lerpVectors(p0,to,kk);obj.position.y+=Math.sin(Math.PI*kk)*arcH;obj.quaternion.slerpQuaternions(q0,q1,kk)})}

/* ================= UI ================= */
let phase='intro',baseHint='',hintTimer=0;
function hint(t,btns=[]){baseHint=t;$('#ht').textContent=t;$('#ht').style.display=t?'':'none';$('#hint').classList.toggle('off',!t&&!btns.length);const hb=$('#hb');hb.innerHTML='';
  for(const[l,f,c]of btns){const b=document.createElement('button');b.className='bt '+(c||'pri');b.textContent=l;b.onclick=e=>{e.stopPropagation();audio();f()};hb.appendChild(b)}}
function flash(t){$('#ht').textContent=t;clearTimeout(hintTimer);hintTimer=setTimeout(()=>{$('#ht').textContent=baseHint},2600)}
const RING={el:$('#ring'),s:null,cw:false},SWIPE=$('#swipe');
const scr=p=>{const q=p.clone().project(cam);return{x:(q.x+1)/2*innerWidth,y:(1-q.y)/2*innerHeight}};
const wpos=o=>o.getWorldPosition(V());
function screwScreen(s){const p=wpos(s.g);p.y+=.6*s.g.scale.x;return scr(p)}
$('#snd').onclick=()=>{setOn(!S.on);$('#sw').style.opacity=S.on?1:0;audio()};

/* ================= the watch running ================= */
const TIME={s:37+8*60+10*3600};
function setHands(){const s=TIME.s;HS.rotation.y=(s%60)/60*TAU;HM.rotation.y=(s%3600)/3600*TAU;HH.rotation.y=(s%43200)/43200*TAU}
setHands();
const LIFE={amp:0,t:0,last:0,alt:0,muffle:false,wind:0};
function running(){return P.cock.state==='in'&&P.barrel.state==='in'&&P.fork.state==='in'&&P.escape.state==='in'&&LIFE.wind>.1}
function life(dt){const target=running()?Math.min(1,.4+LIFE.wind):0;if(target===0&&LIFE.amp<.01){LIFE.amp=0;return false}
  LIFE.amp+=(target-LIFE.amp)*Math.min(1,dt*1.2);LIFE.t+=dt;const s=Math.sin(LIFE.t*TAU*2.5),th=s*4.3*LIFE.amp;
  BAL.rotation.y=th;SPR.rotation.y=th*.35;SPR.scale.set(1+th*.01,1,1+th*.01);
  const sgn=Math.sign(s);if(sgn!==LIFE.last&&LIFE.amp>.18){LIFE.last=sgn;LIFE.alt^=1;snd.tick(LIFE.alt,LIFE.muffle);
    escape.rotation.y-=TAU/30;fork.rotation.y=LIFE.alt?.1:-.1;TIME.s+=.2;setHands();return 'tick'}
  return true}

/* ================= interaction plumbing ================= */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
const rayAt=e=>{ndc.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ndc,cam);return ray};
const planeHit=(e,y)=>rayAt(e).ray.intersectPlane(new THREE.Plane(V(0,1,0),-y),V());
const near=(e,obj,px)=>{const q=scr(wpos(obj));return Math.hypot(e.clientX-q.x,e.clientY-q.y)<px};
// what the finger is on; small parts (the pallet fork is 0.1 mm thick) also count when the finger is just near them
function partHit(e,list){const hits=rayAt(e).intersectObjects(list.map(p=>p.g),true);
  for(const h of hits){let o=h.object;while(o&&!o.userData.part)o=o.parent;if(o)return P[o.userData.part]}
  let best=null,bd=55;for(const p of list){const q=scr(new THREE.Box3().setFromObject(p.g).getCenter(V())),d=Math.hypot(e.clientX-q.x,e.clientY-q.y);if(d<bd){bd=d;best=p}}return best}
function nearestScrew(e,list,px){let best=null,bd=px;for(const s of list){const q=screwScreen(s),d=Math.hypot(e.clientX-q.x,e.clientY-q.y);if(d<bd){bd=d;best=s}}return best}
let act=null,started=0,brushLoop=null,squeak=null;

cv.addEventListener('pointerdown',e=>{audio();if(act)return;cv.setPointerCapture(e.pointerId);poke();
  const ph=phase;
  if(ph==='screws'||ph==='tighten'){const s=nearestScrew(e,caseScrews.filter(s=>s.state===(ph==='screws'?'in':'loose')),130);if(s)grabScrew(s)}
  else if(ph==='deep'){const p=partHit(e,PARTS.filter(p=>p.state==='in')),close=nearestScrew(e,mvScrews.filter(s=>s.state==='in'),30);
    if(p&&canLift(p)&&free(p)&&!close)tryLift(p,e);else{const s=nearestScrew(e,mvScrews.filter(s=>s.state==='in'),95);if(s)grabScrew(s);else if(p)tryLift(p,e)}}
  else if(ph==='build'){const s=nearestScrew(e,mvScrews.filter(s=>s.state==='loose'),90);if(s)grabScrew(s);else{const p=partHit(e,PARTS.filter(p=>p.state==='out'));if(p)tryPlace(p)}}
  else if(ph==='wind'||ph==='windEnd'){act={k:'wind',y:e.clientY}}
  else if(ph==='pry'){act={k:'pry',y0:e.clientY,p:0};squeak=loop('squeak')}
  else if(ph==='clean'){act={k:'brush',last:null,lt:performance.now()};brushLoop=loop('brush');BRUSH.visible=true;moveBrush(e)}
  else if((ph==='lift'||ph==='insert'||ph==='built')&&near(e,MV,260)){act={k:'move'};snd.pickup()}
  else if(ph==='lid'&&near(e,LID,220))lidOn();
  else if(ph==='press'){act={k:'press'};squeak=loop('squeak')}
});
cv.addEventListener('pointermove',e=>{if(!act)return;poke();
  if(act.k==='screw'){const s=act.s,q=screwScreen(s),dx=e.clientX-q.x,dy=e.clientY-q.y;if(dx*dx+dy*dy<16*16){act.pa=null;return}
    const a=Math.atan2(dy,dx);if(act.pa==null){act.pa=a;return}let d=a-act.pa;d=(d+3*Math.PI)%TAU-Math.PI;act.pa=a;
    const loosenDir=s.lh?d:-d;s.state==='in'?loosen(s,loosenDir):tighten(s,-loosenDir)}
  else if(act.k==='wind'){const dy=e.clientY-act.y;act.y=e.clientY;windBy(-dy)}
  else if(act.k==='pry'){act.p=clamp((e.clientY-act.y0)/150,0,1);setPry(act.p);squeak&&squeak.set(act.p*.22,1+act.p*1.5);if(Math.random()<act.p*.35)snd.grain();if(act.p>=1)pop()}
  else if(act.k==='brush')moveBrush(e);
  else if(act.k==='move'){const p=planeHit(e,13);if(p){MV.position.x=p.x;MV.position.z=p.z;MV.userData.ty=12}}
  else if(act.k==='part'){const p=planeHit(e,18);if(p&&act.p.flying!==true){act.moved=true;act.p.g.position.x=p.x;act.p.g.position.z=p.z}}
});
const endAct=()=>{if(!act)return;const a=act;act=null;poke();
  if(a.k==='screw')DRV.ty=26;
  else if(a.k==='pry'){squeak&&squeak.stop();squeak=null;if(phase==='pry'){tween(.25,k=>setPry(a.p*(1-eout(k))));if(a.p>.1)snd.wrong()}}
  else if(a.k==='brush'){brushLoop&&brushLoop.stop();brushLoop=null;BRUSH.visible=false}
  else if(a.k==='move')dropMovement();
  else if(a.k==='part')putOnCloth(a.p);
  else if(a.k==='press'){squeak&&squeak.stop();squeak=null}};
cv.addEventListener('pointerup',endAct);cv.addEventListener('pointercancel',endAct);

/* ================= screws (case back and movement) ================= */
const DRVS={y:90,ty:90,anchor:V(),s:null,show:false};
function grabScrew(s){act={k:'screw',s,pa:null};DRVS.show=true;if(DRVS.s!==s||DRVS.y>40)DRVS.y=24;DRVS.s=s;DRVS.ty=0;RING.s=s;RING.cw=s.state==='loose'?!s.lh:!!s.lh}
function placeScrew(s){s.g.position.copy(s.home);s.g.position.y+=s.turn/TAU*s.pitch;s.g.rotation.set(0,s.lh?-s.ang:s.ang,0)}
screws.forEach(placeScrew);
function loosen(s,q){
  if(q<=0){s.wrong+=-q;if(s.wrong>.5){s.wrong=0;snd.wrong()}return}
  const brk=s.kind==='case'?.6:.35;
  if(!s.broke){s.strain+=q;s.ang+=q*.07;s.grain+=q;while(s.grain>.07){s.grain-=.07;snd.grain()}
    if(s.strain>brk){s.broke=true;snd.crack();vib(20);s.ang+=.3;s.turn+=.3}placeScrew(s);return}
  s.turn+=q;s.ang+=q;
  while(s.turn>=s.next){snd.thread(s.turn/s.T,s.kind==='mv');vib(4);s.next+=TAU/6}
  if(s.turn>=s.T){s.turn=s.T;placeScrew(s);release(s);return}
  placeScrew(s)}
function tighten(s,q){
  if(q<0){const back=Math.min(-q,s.T-s.turn);s.turn+=back;s.ang-=back;placeScrew(s);return}
  const hard=s.turn<.9,k=hard?.35:1;s.turn-=q*k;s.ang-=q*k;
  while(s.turn<=s.next-TAU/6&&s.next>TAU/6){s.next-=TAU/6;snd.thread(.3,s.kind==='mv');vib(4)}
  if(hard&&Math.random()<q*3)snd.grain();
  if(s.turn<=0){s.turn=0;s.next=TAU/6;s.broke=false;s.strain=0;placeScrew(s);s.state='in';snd.snug();vib(30);act=null;DRVS.ty=26;RING.s=null;screwTight(s);return}
  placeScrew(s)}
async function release(s){s.state='flying';act=null;RING.s=null;DRVS.s=s;DRVS.ty=0;snd.pickup();const y0=s.g.position.y;
  // the magnetised driver lifts it out and carries it to the dish
  await tween(.22,k=>{s.g.position.y=y0+eout(k)*7});
  scene.attach(s.g);
  const mv=s.kind==='mv',to=mv?V(L.CUP.x+s.cupAt[0],1.6,L.CUP.z+s.cupAt[1]):V(L.DISH.x+s.slot[0],L.DISH.y+2.1,L.DISH.z+s.slot[1]);
  await fly(s.g,V(to.x,to.y+10,to.z),{d:mv?.45:.55,arcH:5});
  DRVS.s=null;DRVS.ty=90;
  const q0=s.g.quaternion.clone(),q1=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2-.2,rnd(0,TAU),0,'YXZ'));
  await tween(.2,k=>{s.g.position.y=to.y+10*(1-k*k);s.g.quaternion.slerpQuaternions(q0,q1,k)});
  mv?snd.cup():snd.dish();vib(10);
  tween(.5,k=>{s.g.position.y=to.y+Math.abs(Math.sin(k*Math.PI*3))*(1-k)*1.2});
  s.state='out';s.turn=0;s.broke=false;s.strain=0;s.next=TAU/6;
  if(!mv){const n=caseScrews.filter(x=>x.state==='in').length;if(!n){await wait(.5);startPry()}else hint(`绕着螺丝逆时针画圈，把它拧下来（还剩 ${n} 颗）`)}
  else deepHint()}
// screws hop from the dish/cup back into their holes, loose
async function screwsBack(list){for(const s of list){s.turn=s.T;s.next=s.T;s.ang=rnd(0,TAU);snd.pickup();
    const home=s.par.localToWorld(s.home.clone());home.y+=s.T/TAU*s.pitch;
    await fly(s.g,home,{d:.4,arcH:8,rot:new THREE.Euler(0,s.ang,0)});s.par.attach(s.g);s.state='loose';placeScrew(s);snd.thread(.8,s.kind==='mv');await wait(.06)}}
function screwTight(s){if(s.kind==='case'){const n=caseScrews.filter(x=>x.state==='loose').length;if(!n)setTimeout(closed,500);else hint(`顺时针画圈，把螺丝拧紧（还剩 ${n} 颗）`)}
  else{DRVS.ty=90;buildHint()}}

/* ================= case back ================= */
function setPry(p){const a=p*.05;LID.rotation.set(-a,0,0);LID.position.set(0,9.6+18.6*Math.sin(a),-18.6+18.6*Math.cos(a));KNIFE.rotation.x=-.42+p*.32;poke()}
function startPry(){phase='pry';view('pry');KNIFE.visible=true;KNIFE.position.set(0,10.05,24);KNIFE.rotation.set(-.42,0,0);
  tween(.5,k=>{KNIFE.position.z=lerp(24,18.4,eout(k))}).then(()=>snd.knifeIn());
  hint('螺丝都下来了。按住屏幕往下拉，用表刀撬开后盖')}
async function pop(){if(phase!=='pry')return;phase='popping';act=null;squeak&&squeak.stop();squeak=null;snd.pop();vib(35);
  fly(KNIFE,V(10,40,60),{d:.5,arcH:0}).then(()=>KNIFE.visible=false);
  scene.attach(LID);await fly(LID,V(L.LIDREST.x,1.31,L.LIDREST.z),{d:1.0,arcH:26,rot:new THREE.Euler(Math.PI,.6,0),e:eout});
  snd.matDrop();vib(15);await tween(.25,k=>{LID.position.y=1.31+Math.sin(k*Math.PI)*.8*(1-k)});
  phase='clean';view('clean',1.3);hint('机芯上落满了灰。用刷子轻轻刷干净');DUST.base=dustAlpha();DUST.t=0}

/* ================= dust ================= */
const DUST={base:1,t:0,done:false,map:null},small=document.createElement('canvas');small.width=small.height=48;const sg=small.getContext('2d',{willReadFrequently:true});
function dustAlpha(){sg.clearRect(0,0,48,48);sg.drawImage(dustT.canvas,0,0,48,48);const d=sg.getImageData(0,0,48,48).data;DUST.map=d;let a=0;for(let i=3;i<d.length;i+=4)a+=d[i];return a}
const pxOf=(x,z,S)=>[(x+13.2)/26.4*S,(z+13.2)/26.4*S];
function moveBrush(e){const p=planeHit(e,7.95);if(!p)return;BRUSH.position.copy(p);
  const now=performance.now(),last=act.last;act.last=p.clone();const dt=Math.max(1,now-act.lt);act.lt=now;if(!last)return;
  const dist=p.distanceTo(last),speed=dist/dt*1000;brushLoop&&brushLoop.set(clamp(speed/90,0,1)*.55,.8+clamp(speed/120,0,1)*.6);
  const g=dustT.g;g.save();g.globalCompositeOperation='destination-out';const n=Math.ceil(dist/.3)+1,r=2.4/26.4*DS;
  for(let i=0;i<=n;i++){const[px,py]=pxOf(lerp(last.x,p.x,i/n),lerp(last.z,p.z,i/n),DS);
    const q=g.createRadialGradient(px,py,0,px,py,r);q.addColorStop(0,'rgba(0,0,0,.55)');q.addColorStop(.6,'rgba(0,0,0,.25)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(px-r,py-r,2*r,2*r)}
  g.restore();dustT.needsUpdate=true;
  // knock motes off only where there was dust (read from the coarse map, no GPU readback per stroke)
  const[sx,sy]=pxOf(p.x,p.z,48),a=DUST.map?DUST.map[((sy|0)*48+(sx|0))*4+3]||0:0;
  if(a>20&&Math.hypot(p.x,p.z)<13)puff(p,p.clone().sub(last).normalize().multiplyScalar(20),Math.min(8,1+dist*3|0))}
function dustCheck(dt){if(phase!=='clean'||DUST.done)return;DUST.t+=dt;if(DUST.t<.35)return;DUST.t=0;if(dustAlpha()/DUST.base<.14){DUST.done=true;finishClean()}}
async function finishClean(){act=null;brushLoop&&brushLoop.stop();brushLoop=null;BRUSH.visible=false;phase='cleaned';snd.air();
  for(let k=0;k<60;k++)puff(V(rnd(-11,11),8,rnd(-11,11)),V(rnd(-1,1),0,rnd(-1,1)).multiplyScalar(25),1);
  const m=dust.material;await tween(.8,k=>{m.opacity=1-k});MV.remove(dust);
  hint('');await wait(.4);startWind('wind')}
// motes
const NP=500,pPos=new Float32Array(NP*3).fill(-999),pVel=new Float32Array(NP*3),pLife=new Float32Array(NP);let pI=0,motesAlive=0;
const motes=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pPos,3)),new THREE.PointsMaterial({color:0xa79c86,size:.32,transparent:true,opacity:.85,depthWrite:false}));
motes.frustumCulled=false;scene.add(motes);
function puff(p,dir,n){for(let k=0;k<n;k++){const i=pI++%NP;pPos[i*3]=p.x+rnd(-.8,.8);pPos[i*3+1]=p.y+rnd(0,.4);pPos[i*3+2]=p.z+rnd(-.8,.8);
  pVel[i*3]=dir.x*rnd(.4,1.4)+rnd(-6,6);pVel[i*3+1]=rnd(4,14);pVel[i*3+2]=dir.z*rnd(.4,1.4)+rnd(-6,6);pLife[i]=rnd(.6,1.4)}motesAlive=1.5}

/* ================= winding the crown ================= */
const WIND={rat:0,crown:0,acc:0,back:0,target:1,lock:false};
function startWind(ph){phase=ph;WIND.target=ph==='wind'?1:.5;WIND.lock=false;
  if(ph==='wind'){view('wind',1.2);hint('还是不走。往上推表冠给它上弦')}
  else{view('face',1.2);hint('发条是松的。往上推表冠，给它上弦')}}
function windBy(px){if(WIND.lock)return;const muf=phase==='windEnd';
  if(px<0){WIND.crown+=px/30;CROWN.rotation.x=WIND.crown;WIND.back+=-px;if(WIND.back>13){WIND.back=0;snd.wind(0,true,muf)}return}
  const k=1-.55*LIFE.wind,d=px/30*k;WIND.crown+=d;CROWN.rotation.x=WIND.crown;
  WIND.acc+=d*.28;const tooth=TAU/52;
  while(WIND.acc>=tooth){WIND.acc-=tooth;WIND.rat+=tooth;LIFE.wind=Math.min(1,LIFE.wind+1/52);snd.wind(LIFE.wind,false,muf);vib(3);
    CLICK.rotation.y=.18;tween(.08,q=>{CLICK.rotation.y=.18*(1-q)});
    if(LIFE.wind>=WIND.target){WIND.lock=true;snd.stop();vib(25);act=null;windDone();break}}
  ratchet.rotation.y=-WIND.rat;crownW.rotation.y=WIND.rat*2.2}
async function windDone(){if(phase==='wind'){hint('');await wait(2.6);phase='lift';view('back',1.2);hint('它走起来了！把机芯拿出来，放到右边的托座上')}
  else{await wait(1.4);finish()}}

/* ================= movement: out, apart, together, back in ================= */
async function dropMovement(){const p=MV.position,inCase=Math.hypot(p.x,p.z)<18;
  if(phase==='lift'){if(!inCase){await fly(MV,MVH.clone(),{d:.45,arcH:2});snd.plastic();vib(12);chooseApart()}else{await fly(MV,V(),{d:.35,arcH:1});snd.click()}}
  else if(phase==='insert'||phase==='built'){if(Math.hypot(p.x,p.z)<22){await fly(MV,V(),{d:.4,arcH:1});snd.click();vib(15);LIFE.muffle=false;phase='lid';view('back',.9);hint('点一下后盖，把它盖上')}
    else{await fly(MV,MVH.clone(),{d:.4,arcH:2});snd.plastic()}}}
function chooseApart(){phase='choose';hint('要把机芯拆开看看吗？',[['拆开机芯',startDeep,'pri'],['直接装回去',putBack,'sec']])}
function putBack(){phase='insert';hint('把机芯放回表壳里',[['一键装回',autoAssemble,'sec']])}
function startDeep(){phase='deep';view('deep',1.2);deepHint()}
function deepHint(){if(phase!=='deep')return;const left=PARTS.filter(p=>p.state!=='out').length;
  if(!left){phase='apart';RING.s=null;view('bench',1.4);hint(`全拆开了：${PARTS.length} 个零件、${mvScrews.length} 颗螺丝`,[['自己装回去',startBuild,'pri'],['一键组装',autoBuild,'sec']]);return}
  const next=PARTS.find(p=>p.state==='in'&&canLift(p));
  hint(next&&next.screws.some(s=>s.state==='in')?(next.screws.some(s=>s.lh&&s.state==='in')?'这颗是反牙螺丝：顺时针才能拧松':'拧下螺丝（逆时针画圈），再用镊子把零件夹出来')
    :'点一下零件，用镊子把它夹出来',[['一键拆开',autoApart,'sec']])}
const canLift=p=>p.state==='in'&&p.needs.every(id=>P[id].state==='out');
const free=p=>p.screws.every(s=>s.state==='out');
function wiggle(p){const r0=p.g.rotation.y;tween(.3,k=>{p.g.rotation.y=r0+Math.sin(k*TAU*2)*.04*(1-k)});snd.wrong()}
function tryLift(p,e){if(!canLift(p)){wiggle(p);flash('上面还压着别的零件，先把它们拿走');return}
  if(!free(p)){wiggle(p);const s=p.screws.find(s=>s.state==='in');RING.s=s;RING.cw=!!s.lh;flash(s.lh?'先拧下这颗反牙螺丝（顺时针拧松）':'先把固定它的螺丝拧下来');return}
  act={k:'part',p,moved:false};p.state='lifting';tweezersTo(p.g);snd.tweez();
  if(p.id==='barrel'){LIFE.wind=0}
  scene.attach(p.g);p.flying=true;p.liftP=fly(p.g,p.g.position.clone().setY(p.g.position.y+10),{d:.25,arcH:0}).then(()=>{p.flying=false})}
async function putOnCloth(p){await p.liftP;p.flying=true;const to=V(p.mat[0],p.restY,p.mat[1]);await fly(p.g,to,{d:.55,arcH:8});p.flying=false;tweezersAway();snd.partDown();vib(6);p.state='out';deepHint()}
// tweezers follow whatever they are holding
const TW={target:null,show:false};
function tweezersTo(o){TW.target=o;TWZ.o.visible=true;TW.show=true;TWZ.a.rotation.y=.012;TWZ.b.rotation.y=-.012}
function tweezersAway(){TW.target=null;TWZ.a.rotation.y=.03;TWZ.b.rotation.y=-.03;const p0=TWZ.o.position.clone();tween(.35,k=>{TWZ.o.position.copy(p0).add(V(0,k*40,k*30))}).then(()=>{if(!TW.target)TWZ.o.visible=false})}
// building it back up: a part can go in once everything under it is in and every screw so far is tight
function startBuild(){phase='build';view('bench',1.2);buildHint()}
const pending=()=>mvScrews.filter(s=>s.state!=='in'&&P[s.part].state==='in');
function buildHint(){if(phase!=='build')return;if(pending().length){hint(pending().some(s=>s.lh)?'这颗反牙螺丝要逆时针拧紧':'顺时针画圈，把螺丝拧紧',[['一键组装',autoBuild,'sec']]);return}
  if(PARTS.every(p=>p.state==='in')){built();return}
  RING.s=null;hint('点一个零件，用镊子把它装回去（从最下面的装起）',[['一键组装',autoBuild,'sec']])}
const canPlace=p=>p.state==='out'&&PARTS.filter(q=>q.needs.includes(p.id)).every(q=>q.state==='in');
async function tryPlace(p){if(pending().length){wiggle(p);flash('先把刚才的螺丝拧紧');return}
  if(!canPlace(p)){wiggle(p);flash('它下面的零件还没装好');return}
  p.state='placing';tweezersTo(p.g);snd.tweez();
  const home=MV.localToWorld(p.home.clone());await fly(p.g,home.clone().setY(home.y+6),{d:.6,arcH:10,rot:new THREE.Euler(0,0,0)});
  await tween(.18,k=>{p.g.position.y=home.y+6*(1-k)});MV.attach(p.g);p.g.position.copy(p.home);p.g.rotation.set(0,0,0);snd.seat();vib(10);tweezersAway();p.state='in';
  if(p.screws.length){await screwsBack(p.screws)}buildHint()}
function built(){phase='built';RING.s=null;view('back',1.2);
  hint('机芯装好了。把它放回表壳里',[['一键装回',autoAssemble,'sec']])}
async function autoApart(){phase='auto';hint('');for(const p of PARTS){if(p.state!=='in')continue;
    for(const s of p.screws){if(s.state!=='in')continue;DRVS.show=true;DRVS.s=s;DRVS.y=10;DRVS.ty=0;await tween(.3,k=>{s.turn=s.T*k;s.ang+=.4;placeScrew(s);if(Math.random()<.35)snd.thread(k,true)});await release(s)}
    if(p.id==='barrel')LIFE.wind=0;tweezersTo(p.g);snd.tweez();scene.attach(p.g);p.state='lifting';await putOnClothAuto(p)}
  phase='deep';deepHint()}
async function putOnClothAuto(p){await fly(p.g,V(p.mat[0],p.restY,p.mat[1]),{d:.5,arcH:12});tweezersAway();snd.partDown();p.state='out'}
async function autoBuild(){phase='auto';hint('');
  for(const p of [...PARTS].reverse()){if(p.state!=='out')continue;tweezersTo(p.g);snd.tweez();
    const home=MV.localToWorld(p.home.clone());await fly(p.g,home,{d:.45,arcH:10,rot:new THREE.Euler(0,0,0)});MV.attach(p.g);p.g.position.copy(p.home);p.g.rotation.set(0,0,0);snd.seat();tweezersAway();p.state='in';
    if(p.screws.length)await screwsBack(p.screws)}
  for(const s of mvScrews.filter(s=>s.state==='loose')){DRVS.show=true;DRVS.s=s;DRVS.y=10;DRVS.ty=0;await tween(.3,k=>{s.turn=s.T*(1-k);s.ang-=.4;placeScrew(s);if(Math.random()<.35)snd.thread(.4,true)});s.state='in';s.turn=0;placeScrew(s);snd.snug()}
  DRVS.ty=90;phase='build';buildHint()}

/* ================= closing up ================= */
async function lidOn(){phase='lidfly';hint('');snd.whoosh();await fly(LID,V(0,13.2,0),{d:.8,arcH:14,rot:new THREE.Euler(0,0,0)});W.attach(LID);phase='press';hint('按住后盖不放，把它压下去')}
function pressStep(dt){if(phase!=='press')return false;const down=act&&act.k==='press';let y=LID.position.y,y0=y;
  y=down?y-dt*4.2:Math.min(13.2,y+dt*3);LID.position.y=y;squeak&&squeak.set(y<10.6?.18:0,1.3);if(down&&y<10.6&&Math.random()<.3)snd.grain();
  if(y<=9.6){LID.position.y=9.6;act=null;squeak&&squeak.stop();squeak=null;snd.click(1);vib(40);LIFE.muffle=true;caseScrewsIn()}return y!==y0}
async function caseScrewsIn(){phase='hop';hint('');view('screws',.9);await wait(.9);await screwsBack(caseScrews);phase='tighten';hint('顺时针画圈，把 4 颗螺丝拧紧')}
async function closed(){phase='closing';hint('');DRVS.ty=90;await wait(.3);snd.whoosh();view('face',1.4);
  const y0=W.position.y;await tween(1.1,k=>{const kk=ease(k);W.rotation.x=Math.PI*kk;W.position.y=lerp(y0,11.65,kk)+Math.sin(Math.PI*kk)*24});
  snd.matDrop();vib(15);LIFE.muffle=true;await wait(.6);
  if(running())finish();else startWind('windEnd')}
async function autoAssemble(){phase='auto';hint('');view('back',.9);
  await fly(MV,V(),{d:.6,arcH:8});snd.click();vib(12);await wait(.25);
  snd.whoosh();await fly(LID,V(0,9.6,0),{d:.75,arcH:14,rot:new THREE.Euler(0,0,0)});W.attach(LID);snd.click(1);vib(30);LIFE.muffle=true;await wait(.2);
  for(const s of caseScrews){s.turn=s.T;s.ang=rnd(0,TAU);await fly(s.g,W.localToWorld(s.home.clone()).setY(10.82+s.pitch*2.5),{d:.32,arcH:8,rot:new THREE.Euler(0,s.ang,0)});W.attach(s.g);placeScrew(s);snd.thread(.8);
    await tween(.42,k=>{s.turn=s.T*(1-k);s.ang-=.35;placeScrew(s);if(Math.random()<.3)snd.thread(.4)});s.turn=0;s.next=TAU/6;s.broke=false;s.strain=0;placeScrew(s);snd.snug();vib(20);s.state='in'}
  await wait(.3);closed()}
function finish(){phase='done';const sec=Math.round((performance.now()-started)/1000);$('#es').textContent=`用时 ${Math.floor(sec/60)} 分 ${sec%60} 秒`;
  setTimeout(()=>{$('#end').classList.add('on');hint('',[['再修一次',()=>location.reload(),'pri']])},1200)}

/* ================= start ================= */
W.rotation.x=Math.PI;W.position.y=11.65;
function begin(){started=performance.now();phase='flipping';hint('');snd.whoosh();view('back',1.4);
  tween(1.1,k=>{const kk=ease(k);W.rotation.x=Math.PI*(1-kk);W.position.y=lerp(11.65,0,kk)+Math.sin(Math.PI*kk)*24}).then(()=>{snd.matDrop();vib(15);view('screws',.8);return wait(.8)}).then(()=>{phase='screws';
    RING.s=caseScrews[3];hint('绕着螺丝逆时针画圈，把它拧下来（还剩 4 颗）')})}

/* ================= frame loop ================= */
let tPrev=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-tPrev)/1000);tPrev=now;
  if(tweens.length)poke();
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];w.t+=dt;if(w.t<0)continue;const k=clamp(w.t/w.d,0,1);w.fn(k);if(k>=1){tweens.splice(i,1);w.res()}}
  if(CAM.k<1){CAM.k=Math.min(1,CAM.k+dt/CAM.d);const k=ease(CAM.k);CAM.p.lerpVectors(CAM.p0,CAM.p1,k);CAM.t.lerpVectors(CAM.t0,CAM.t1,k);poke(false)}
  // screwdriver: follows its screw and spins with it
  if(DRVS.show){if(DRVS.s){DRVS.s.g.getWorldPosition(DRVS.anchor);DRV.spin.rotation.y=DRVS.s.lh?-DRVS.s.ang:DRVS.s.ang}
    const y=lerp(DRVS.y,DRVS.ty,1-Math.exp(-dt*14));if(Math.abs(y-DRVS.y)>.01)poke();DRVS.y=y;
    const sc=DRVS.s?DRVS.s.g.scale.x:1;DRV.o.scale.setScalar(DRVS.s&&DRVS.s.kind==='mv'?.75:1);
    DRV.o.position.set(DRVS.anchor.x,DRVS.anchor.y+.78*sc+DRVS.y,DRVS.anchor.z);DRV.o.visible=DRVS.y<75}
  if(TW.target){const p=wpos(TW.target);TWZ.o.position.set(p.x,p.y+1.2,p.z);poke()}
  for(const s of caseScrews)if(s.state==='in'&&s.broke&&phase==='screws'){const k=clamp((s.turn-(s.T-TAU*.7))/(TAU*.7),0,1);if(k>0){s.g.rotation.z=Math.sin(now/110+s.g.id)*.035*k;poke()}}
  if(act?.k==='move'&&MV.userData.ty!=null)MV.position.y=lerp(MV.position.y,MV.userData.ty,1-Math.exp(-dt*10));
  if(pressStep(dt))poke();dustCheck(dt);
  const lv=life(dt);const faceUp=W.rotation.x>1.5;if(lv==='tick'||(lv&&!faceUp))poke(false);
  if(motesAlive>0){motesAlive-=dt;for(let i=0;i<NP;i++){if(pLife[i]<=0)continue;pLife[i]-=dt;pVel[i*3+1]-=dt*6;for(let k=0;k<3;k++){pPos[i*3+k]+=pVel[i*3+k]*dt;pVel[i*3+k]*=.96}if(pLife[i]<=0)pPos[i*3+1]=-999}
    motes.geometry.attributes.position.needsUpdate=true;poke(false)}
  // gesture guides: a ring around the next screw, an arrow beside the crown
  const scrPh=phase==='screws'||phase==='tighten'||phase==='deep'||phase==='build';
  if(scrPh&&!act){const want=phase==='screws'||phase==='deep'?'in':'loose',pool=phase==='screws'||phase==='tighten'?caseScrews:mvScrews;
    if(!RING.s||RING.s.state!==want||!pool.includes(RING.s)){RING.s=phase==='deep'?null:pool.find(s=>s.state===want)||null;if(RING.s)RING.cw=want==='loose'?!RING.s.lh:!!RING.s.lh}}
  const showRing=scrPh&&RING.s&&!act&&RING.s.state!=='flying';RING.el.classList.toggle('on',!!showRing);RING.el.classList.toggle('cw',RING.cw);
  if(showRing){const q=screwScreen(RING.s);RING.el.style.transform=`translate(${q.x}px,${q.y}px)`}
  const showSwipe=(phase==='wind'||phase==='windEnd')&&!act;SWIPE.classList.toggle('on',showSwipe);
  if(showSwipe){const q=scr(wpos(CROWN));SWIPE.style.transform=`translate(${q.x+(innerWidth<600?34:48)}px,${q.y}px)`}
  if(!dirty)return;dirty=false;
  cam.position.copy(CAM.p);cam.lookAt(CAM.t);
  if(shadowDirty){R.shadowMap.needsUpdate=true;shadowDirty=false}
  R.render(scene,cam)}
resize();CAM.p.copy(pose('face').p);CAM.t.copy(pose('face').t);
requestAnimationFrame(frame);
setTimeout(()=>{$('#load').classList.add('off');hint('这块旧表停了。翻过来，打开看看',[['翻过来',begin,'pri']])},350);
function skipToDeep(){started=performance.now();W.rotation.x=0;W.position.y=0;for(const s of caseScrews){scene.attach(s.g);s.g.position.set(L.DISH.x+s.slot[0],2.1,L.DISH.z+s.slot[1]);s.g.rotation.set(Math.PI/2-.2,0,0);s.state='out'}
  scene.attach(LID);LID.position.set(L.LIDREST.x,1.31,L.LIDREST.z);LID.rotation.set(Math.PI,.6,0);MV.remove(dust);MV.position.copy(MVH);LIFE.wind=1;CAM.p.copy(pose('deep').p);startDeep();poke()}
window.__w={get phase(){return phase},skipToDeep,center:o=>scr(new THREE.Box3().setFromObject(o).getCenter(V())),get act(){return act},screws,caseScrews,mvScrews,PARTS,screwScreen,MV,LID,CROWN,L,cam,LIFE,scr,wpos,V};
