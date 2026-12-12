/* 造车送信 (prototype)
   LOOP   build a cart on a grid → ride it out → it tips over / sinks / stalls in a funny way → back to the workshop to fix it
   SCIENCE hidden in the parts: gears (轻松挡 strong but slow, 快挡 fast but weak), floating (iron sinks, a hollow float holds it up),
          balance (tall and short tips over). The words only come after the child has seen it happen.
   PHYSICS planck.js (Box2D), side view, y up, metres. Units of mass are made up: water = 1 per square metre. */
import {$,$$,B,play,audio,say,hush,burst,drawFx,toast,soundPanel,store,profile} from '../core/core.js';

const pl=window.planck,V=pl.Vec2,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const S=store('wl.build.');
const COLS=7,ROWS=4,CELL=0.5,WR=0.32;          // grid, cell size, wheel radius (a wheel pokes out of its cell so it can touch the ground)
const GRAV=10,RHO=1;                            // water density
const DENS={block:1.6,seat:1.0,float:0.12,wheel:1.1,rider:0.9};
const GEARS=[{w:7,T:6},{w:15,T:1.3}];           // 轻松挡: slow and strong · 快挡: fast and weak (same rider, same legs)
const PARTS=[['block','铁架'],['wheel','轮子'],['float','浮筒'],['seat','骑手座'],['erase','拿掉']];

/* ---------- levels ---------- */
// ground: polyline [x,y]; water: {x0,x1,y}; goal: x of the mailbox; stars: [delivered, within t seconds, at most n parts]
const LEVELS=[
{id:'l1',name:'平路送信',say:'把信送到前面的邮筒！',ground:[[-30,0],[12,0],[14,.35],[16,0],[46,0]],goal:30,t:11,n:6,
 start:{seat:[2,1],block:[[1,1],[3,1]],wheel:[[1,0],[3,0]]}},
{id:'l2',name:'大陡坡',say:'邮筒在山坡上面！',ground:[[-30,0],[8,0],[10,.4],[19,4.6],[21,4.9],[44,4.9]],goal:29,t:13,n:7},
{id:'l3',name:'过小河',say:'邮筒在小河对面！',ground:[[-30,0],[9,0],[13.5,-2.6],[21,-2.6],[28,.2],[50,.2]],water:{x0:9.2,x1:27.5,y:-.15},goal:35,t:30,n:9}];

/* ---------- discoveries: said once, the first time the child sees it happen ---------- */
const FIND={
low:'轻松挡转得慢，可是力气大，能爬上陡坡。',
fast:'快挡转得快，可是要用很大的力气，爬坡就蹬不动了。',
sink:'铁比水重，掉进水里就沉下去了。',
float:'浮筒里面是空气，又大又轻，水会把它往上托。',
paddle:'轮子在水里转，就像船桨一样，把车往前划。',
flip:'车又高又短，就容易翻；做得长一点、矮一点，就稳多了。'};
const found=new Set(S.get('found',[]));
function discover(k){if(found.has(k))return;found.add(k);S.set('found',[...found]);toast('发现：'+FIND[k],'card');play(B.chime,0.25,1.2);play(B.chime,0.2,1.6,0.12);say(FIND[k])}

/* ---------- state ---------- */
const best=S.get('best',{});                       // level id -> stars got (array of 3 booleans)
let L=0,tool='block',mode='shop',gear=0,pedal=false,design=loadDesign(0);
function emptyGrid(){return Array.from({length:ROWS},()=>Array(COLS).fill(null))}
function fromStart(st){const g=emptyGrid();if(!st)return g;g[st.seat[1]][st.seat[0]]='seat';(st.block||[]).forEach(([c,r])=>g[r][c]='block');(st.wheel||[]).forEach(([c,r])=>g[r][c]='wheel');(st.float||[]).forEach(([c,r])=>g[r][c]='float');return g}
function loadDesign(i){const d=S.get('car',null);return d&&d.length===ROWS?d:fromStart(LEVELS[0].start)}
const saveDesign=()=>S.set('car',design);
const count=()=>design.flat().filter(Boolean).length;
const unlocked=i=>i===0||(best[LEVELS[i-1].id]||[])[0];

/* ---------- canvas ---------- */
const cv=$('#c'),g=cv.getContext('2d');let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR)}
addEventListener('resize',resize);resize();
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------- drawing the parts (shared by the workshop, the tray and the road) ---------- */
// all drawn in a local frame where 1 unit = 1 metre, y up, centred on the part
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function drawBlock(c=g){c.fillStyle='#8d96a1';c.strokeStyle='#59616b';c.lineWidth=.03;c.beginPath();c.roundRect(-.25,-.25,.5,.5,.04);c.fill();c.stroke();
c.strokeStyle='#6d7580';c.lineWidth=.045;c.beginPath();c.moveTo(-.2,-.2);c.lineTo(.2,.2);c.moveTo(-.2,.2);c.lineTo(.2,-.2);c.stroke();
c.fillStyle='#4c535c';for(const[x,y]of[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]]){c.beginPath();c.arc(x,y,.028,0,TAU);c.fill()}}
function drawFloat(c=g){c.fillStyle='#f08a24';c.strokeStyle='#b85f10';c.lineWidth=.03;c.beginPath();c.roundRect(-.24,-.22,.48,.44,.18);c.fill();c.stroke();
c.fillStyle='#fff';c.fillRect(-.24,-.05,.48,.1);c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(-.1,.12,.08,.04,0,0,TAU);c.fill()}
function drawWheel(c=g,a=0){c.fillStyle='#222';c.beginPath();c.arc(0,0,WR,0,TAU);c.fill();c.fillStyle='#c8ccd2';c.beginPath();c.arc(0,0,WR-.06,0,TAU);c.fill();
c.fillStyle='#eef0f3';c.beginPath();c.arc(0,0,WR-.09,0,TAU);c.fill();c.strokeStyle='#8d939b';c.lineWidth=.018;c.beginPath();
for(let i=0;i<8;i++){const t=a+i*TAU/8;c.moveTo(0,0);c.lineTo(Math.cos(t)*(WR-.08),Math.sin(t)*(WR-.08))}c.stroke();
c.fillStyle='#5d636b';c.beginPath();c.arc(0,0,.05,0,TAU);c.fill();c.strokeStyle='#444';c.lineWidth=.02;c.setLineDash([.03,.03]);c.beginPath();c.arc(0,0,WR-.015,a,a+TAU);c.stroke();c.setLineDash([])}
function drawSeat(c=g,crank=0){ // a little frame with a saddle on top and the pedal crank in the middle
c.strokeStyle='#d33a26';c.lineWidth=.06;c.lineCap='round';c.beginPath();c.moveTo(-.2,-.2);c.lineTo(.2,-.2);c.lineTo(0,.16);c.closePath();c.stroke();
c.fillStyle='#222';c.beginPath();c.roundRect(-.17,.15,.3,.08,.04);c.fill();
c.fillStyle='#9aa1aa';c.beginPath();c.arc(0,-.05,.09,0,TAU);c.fill();c.strokeStyle='#333';c.lineWidth=.035;c.beginPath();
const px=Math.cos(crank)*.1,py=Math.sin(crank)*.1;c.moveTo(-px,-.05-py);c.lineTo(px,-.05+py);c.stroke();c.lineCap='butt'}
// the postman: drawn relative to the seat top; fallen → swirly eyes
function drawRider(c,crank,hurt){c.lineCap='round';const kx=Math.cos(crank)*.1,ky=Math.sin(crank)*.1;
c.strokeStyle='#2b4a8a';c.lineWidth=.07;c.beginPath();c.moveTo(-.02,.2);c.lineTo(.07+kx*.4,.0);c.lineTo(kx,-.28+ky);c.moveTo(-.02,.2);c.lineTo(.03-kx*.4,.0);c.lineTo(-kx,-.28-ky);c.stroke();
c.fillStyle='#2f6fd0';c.beginPath();c.roundRect(-.12,.18,.22,.34,.08);c.fill();                      // shirt
c.fillStyle='#8a5a2b';c.beginPath();c.roundRect(-.2,.22,.12,.16,.03);c.fill();                       // letter bag
c.strokeStyle='#f1c9a0';c.lineWidth=.06;c.beginPath();c.moveTo(.04,.44);c.lineTo(.2,.34);c.stroke();// arm to the handlebar
c.fillStyle='#f6d2ae';c.beginPath();c.arc(0,.66,.15,0,TAU);c.fill();                                 // head
c.fillStyle='#1f5fbf';c.beginPath();c.ellipse(-.01,.76,.16,.07,0,Math.PI,TAU);c.fill();c.fillRect(-.02,.74,.22,.035); // cap
c.fillStyle='#222';c.strokeStyle='#222';c.lineWidth=.02;
if(hurt){for(const x of[.0,.09]){c.beginPath();c.arc(x,.65,.025,0,TAU*.8);c.stroke()}}
else{for(const x of[.0,.09]){c.beginPath();c.arc(x,.66,.018,0,TAU);c.fill()}c.beginPath();c.arc(.05,.61,.04,Math.PI+.4,TAU-.4);c.stroke()}
c.lineCap='butt'}
const DRAW={block:drawBlock,float:drawFloat,wheel:c=>drawWheel(c),seat:c=>drawSeat(c)};
function partIcon(cnv,k){const c=cnv.getContext('2d'),s=cnv.width;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s,s);c.translate(s/2,s/2);
if(k==='erase'){c.strokeStyle=css('--acc');c.lineWidth=s*.08;c.lineCap='round';c.beginPath();c.moveTo(-s*.25,-s*.25);c.lineTo(s*.25,s*.25);c.moveTo(s*.25,-s*.25);c.lineTo(-s*.25,s*.25);c.stroke();return}
const k2=k==='wheel'?s*1.35:s*1.6;c.scale(k2,-k2);if(k==='seat'){c.scale(.6,.6);c.translate(0,-.3);drawSeat(c);c.save();c.translate(-.02,.23);drawRider(c,0,false);c.restore()}else DRAW[k](c)}

/* ---------- the parts tray ---------- */
$('#tray').innerHTML=PARTS.map(([k,n],i)=>(i===4?'<i class="sep"></i>':'')+`<button data-t="${k}"><canvas width="92" height="92"></canvas>${n}</button>`).join('');
$$('#tray button').forEach(b=>{partIcon(b.querySelector('canvas'),b.dataset.t);b.onclick=()=>{tool=b.dataset.t;trayUI();play(B.clack,0.2,1.4)}});
function trayUI(){$$('#tray button').forEach(b=>b.classList.toggle('on',b.dataset.t===tool))}
trayUI();

/* ---------- the workshop grid ---------- */
// the grid sits between the header (~80px) and the parts tray (~110px); 1.5 rows of headroom above it for the rider
function shopGeom(){const top=H>600?130:76,cs=Math.min((W-60)/COLS,(H-top-120)/(ROWS+1.5),120),gh=cs*(ROWS+1.5);return{cs,x0:(W-cs*COLS)/2,y0:top+Math.max(0,(H-top-120-gh)/2)+cs*1.5,big:H>600}}
function cellAt(px,py){const{cs,x0,y0}=shopGeom();const c=Math.floor((px-x0)/cs),r=ROWS-1-Math.floor((py-y0)/cs);return c>=0&&c<COLS&&r>=0&&r<ROWS?[c,r]:null}
let paint=null,lastCell='';
cv.addEventListener('pointerdown',e=>{audio();if(mode!=='shop')return;const cell=cellAt(e.clientX,e.clientY);if(!cell)return;cv.setPointerCapture(e.pointerId);
const cur=design[cell[1]][cell[0]];paint=tool==='erase'||cur===tool?'erase':tool;lastCell='';put(cell)});
cv.addEventListener('pointermove',e=>{if(!paint)return;const cell=cellAt(e.clientX,e.clientY);if(cell)put(cell)});
addEventListener('pointerup',()=>{paint=null});
function put([c,r]){const k=c+','+r;if(k===lastCell)return;lastCell=k;const was=design[r][c],now=paint==='erase'?null:paint;if(was===now)return;
if(now==='seat')for(const row of design)for(let i=0;i<COLS;i++)if(row[i]==='seat')row[i]=null; // only one rider
design[r][c]=now;saveDesign();play(now?B.clack:B.bonk,now?0.3:0.2,now?1:1.3);$('#hint').hidden=true;goalUI()}

function drawShop(){const{cs,x0,y0,big}=shopGeom();
g.fillStyle=css('--bg2');g.fillRect(0,0,W,H);
const gr=g.createRadialGradient(W/2,H*.4,0,W/2,H*.4,Math.max(W,H)*.8);gr.addColorStop(0,css('--bg1'));gr.addColorStop(1,css('--bg2'));g.fillStyle=gr;g.fillRect(0,0,W,H);
// workbench
g.fillStyle='rgba(0,0,0,.05)';rr(x0-18,y0-cs*1.5,cs*COLS+36,cs*(ROWS+1.5)+18,22);g.fill();
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const x=x0+c*cs,y=y0+(ROWS-1-r)*cs;g.fillStyle='rgba(255,255,255,.55)';g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=1.5;g.setLineDash([5,5]);rr(x+3,y+3,cs-6,cs-6,10);g.fill();g.stroke();g.setLineDash([])}
// floor line where the wheels would stand
g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=3;g.beginPath();g.moveTo(x0-10,y0+ROWS*cs+(WR-.25)*cs/CELL);g.lineTo(x0+COLS*cs+10,y0+ROWS*cs+(WR-.25)*cs/CELL);g.stroke();
if(big){g.fillStyle=css('--ink');g.font='800 '+Math.round(clamp(cs*.3,18,28))+'px "PingFang SC","Noto Sans SC",sans-serif';g.textAlign='center';g.fillText(LEVELS[L].say,W/2,y0-cs*1.5-16);
g.fillStyle=css('--mut');g.font='700 '+Math.round(clamp(cs*.2,14,18))+'px "PingFang SC","Noto Sans SC",sans-serif';g.fillText('选一个零件，点格子放上去；再点一下就拿掉',W/2,y0-cs*1.5+cs*.35)}
const conn=connected(design);
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=design[r][c];if(!k)continue;const x=x0+(c+.5)*cs,y=y0+(ROWS-1-r+.5)*cs;
g.save();g.translate(x,y);g.scale(cs/CELL,-cs/CELL);g.globalAlpha=conn.has(c+','+r)?1:.4;
if(k==='seat'){drawSeat(g);g.save();g.translate(-.02,.23);drawRider(g,0,false);g.restore()}else DRAW[k](g);g.restore()}}

/* which parts hang together with the rider (wheels hang on any neighbouring block) */
function connected(d){const out=new Set(),q=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(d[r][c]==='seat'){q.push([c,r]);out.add(c+','+r)}
while(q.length){const[c,r]=q.shift();for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const cc=c+dc,r2=r+dr;if(cc<0||cc>=COLS||r2<0||r2>=ROWS)continue;const k=d[r2][cc],id=cc+','+r2;
if(!k||out.has(id))continue;if(d[r][c]==='wheel')continue;out.add(id);if(k!=='wheel')q.push([cc,r2])}}return out}

/* ---------- the road: physics world ---------- */
let tipT=0,world=null,car=null,t0=0,simT=0,acc=0,state='',stuckT=0,crank=0,cam={x:0,y:0},ending=0;
function buildWorld(){const lv=LEVELS[L];world=new pl.World({gravity:V(0,-GRAV)});
const ground=world.createBody();ground.createFixture(pl.Chain(lv.ground.map(([x,y])=>V(x,y))),{friction:.9});ground.setUserData({ground:1});
// walls so nobody rides off the map
ground.createFixture(pl.Edge(V(-6,-5),V(-6,12)));
const conn=connected(design);let minR=ROWS,minC=COLS,maxC=0;
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(conn.has(c+','+r)){minR=Math.min(minR,r);minC=Math.min(minC,c);maxC=Math.max(maxC,c)}
const lowest=design[minR].some((k,c)=>k==='wheel'&&conn.has(c+','+minR))?WR:CELL/2;
const ox=-((minC+maxC)/2)*CELL,oy=lv.ground[0][1]+lowest+.02-minR*CELL;
const at=(c,r)=>V(ox+c*CELL,oy+r*CELL);
const filt={filterGroupIndex:-1};
const body=world.createBody({type:'dynamic',position:V(0,0),angularDamping:.1});body.setUserData({car:1});
const parts=[],wheels=[];let seat=null,nParts=0;
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=design[r][c];if(!k||!conn.has(c+','+r))continue;nParts++;const p=at(c,r);
if(k==='wheel'){const w=world.createBody({type:'dynamic',position:p,angularDamping:.05});w.createFixture(pl.Circle(WR),{density:DENS.wheel,friction:1.4,restitution:.05,...filt});w.setUserData({wheel:1});
const j=world.createJoint(pl.RevoluteJoint({enableMotor:false,maxMotorTorque:0},body,w,p));wheels.push({b:w,j});continue}
const f=body.createFixture(pl.Box(CELL/2,CELL/2,V(p.x,p.y),0),{density:DENS[k],friction:.6,...filt});f.setUserData({kind:k,c,r});parts.push({k,c,r,p});if(k==='seat')seat=p}
// the rider: a body with a torso and a head, welded on the seat; the weld breaks when the head bumps the ground
const rb=world.createBody({type:'dynamic',position:V(seat.x,seat.y+CELL/2),angularDamping:.4});
rb.createFixture(pl.Box(.11,.17,V(-.01,.35),0),{density:DENS.rider,friction:.5,...filt}).setUserData({head:1});
const head=rb.createFixture(pl.Circle(V(0,.66),.15),{density:DENS.rider,friction:.5,restitution:.2,...filt});head.setUserData({head:1});
const weld=world.createJoint(pl.WeldJoint({},body,rb,V(seat.x,seat.y+CELL/2)));
car={body,wheels,parts,rider:rb,weld,seat,nParts,fallen:false,minX:0};
world.on('begin-contact',ct=>{const a=ct.getFixtureA(),b=ct.getFixtureB();const h=(a.getUserData()||{}).head?a:(b.getUserData()||{}).head?b:null;if(!h)return;const o=h===a?b:a;
if(o.getBody().getUserData()?.ground)fall('flip')});
cam.x=0;cam.y=oy+.6}

function fall(why){if(!car||car.fallen||state!=='ride')return;car.fallen=why;setTimeout(()=>{if(car&&car.weld){world.destroyJoint(car.weld);car.weld=null;car.rider.applyLinearImpulse(V(-.4,1.2),car.rider.getWorldCenter(),true)}},0);
play(B.bonk,0.4,0.8);play(B.bonk,0.3,0.6,0.12);if(why==='flip')discover('flip');ending=simT+1.8}

/* buoyancy: clip every shape against the water line, push up on the wet part, and drag it through the water */
function clipBelow(pts,wy){const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ai=a.y<wy,bi=b.y<wy;if(ai)out.push(a);if(ai!==bi){const t=(wy-a.y)/(b.y-a.y);out.push({x:a.x+(b.x-a.x)*t,y:wy})}}return out}
function areaC(p){let A=0,cx=0,cy=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],cr=a.x*b.y-b.x*a.y;A+=cr;cx+=(a.x+b.x)*cr;cy+=(a.y+b.y)*cr}if(Math.abs(A)<1e-6)return null;return{A:Math.abs(A/2),x:cx/(3*A),y:cy/(3*A)}}
function shapePts(f){const b=f.getBody(),s=f.getShape();if(s.getType()==='circle'){const c=b.getWorldPoint(s.getCenter()),r=s.getRadius(),o=[];for(let i=0;i<14;i++){const t=i*TAU/14;o.push({x:c.x+Math.cos(t)*r,y:c.y+Math.sin(t)*r})}return o}
return s.m_vertices.map(v=>{const w=b.getWorldPoint(v);return{x:w.x,y:w.y}})}
let wetFloat=0,wetPaddle=0;
function water(){const wt=LEVELS[L].water;if(!wt)return;wetFloat=0;wetPaddle=0;
for(let b=world.getBodyList();b;b=b.getNext()){if(!b.isDynamic())continue;for(let f=b.getFixtureList();f;f=f.getNext()){const pts=shapePts(f);
const cx=pts.reduce((s,p)=>s+p.x,0)/pts.length;if(cx<wt.x0||cx>wt.x1)continue;const wet=clipBelow(pts,wt.y);if(wet.length<3)continue;const a=areaC(wet);if(!a)continue;
const pt=V(a.x,a.y),isW=b.getUserData()?.wheel;b.applyForce(V(0,RHO*GRAV*a.A),pt,true);
const v=isW?b.getLinearVelocity():b.getLinearVelocityFromWorldPoint(pt);b.applyForce(V(-v.x*a.A*4,-v.y*a.A*4),isW?b.getWorldCenter():pt,true);
// a spinning tyre pushes water back with its tread, like amphibious ATVs do: slow, but it moves
if(isW){const w=b.getAngularVelocity();b.applyForce(V(clamp(-w*WR*.6,-2,2)*a.A*5,0),b.getWorldCenter(),true)}
const kd=(f.getUserData()||{}).kind;if(kd==='float')wetFloat+=a.A;if(b.getUserData()?.wheel&&Math.abs(b.getAngularVelocity())>2)wetPaddle+=a.A}}
if(car&&!car.fallen){const hp=car.rider.getWorldPoint(V(0,.66));if(hp.x>wt.x0&&hp.x<wt.x1&&hp.y<wt.y-.05){car.fallen='sink';ending=simT+2.2;play(B.bonk,0.4,0.5);discover('sink');if(car.weld){world.destroyJoint(car.weld);car.weld=null}}
const cp=car.body.getWorldCenter();if(cp.x>wt.x0+1&&cp.x<wt.x1-1){if(wetFloat>.05&&!car.fallen)discover('float');if(wetPaddle>.04&&pedal&&Math.abs(car.body.getLinearVelocity().x)>.3)discover('paddle')}}}

function drive(){if(!car)return;const gr=GEARS[gear],n=car.wheels.length||1,on=pedal&&!car.fallen&&state==='ride';
for(const w of car.wheels){w.j.enableMotor(on);w.j.setMotorSpeed(-gr.w);w.j.setMaxMotorTorque(on?gr.T/n:0)}
if(on)crank+=(car.wheels.length?Math.min(gr.w,Math.abs(car.wheels[0].b.getAngularVelocity())+1):6)*.016*(gear?0.55:1.4);}

function stepWorld(dt){if(!world)return;acc=Math.min(acc+dt,0.1);while(acc>=1/60){drive();water();world.step(1/60,8,3);simT+=1/60;acc-=1/60;watch()}}

/* what the child sees happen: delivered, fell, stuck */
function watch(){if(state!=='ride'||!car)return;const lv=LEVELS[L],p=car.body.getWorldCenter(),v=car.body.getLinearVelocity();
const ang=Math.abs(((car.rider.getAngle()%TAU)+TAU+Math.PI)%TAU-Math.PI);tipT=ang>1.25?tipT+1/60:0;if(tipT>.4&&!car.fallen)fall('flip');
if(!car.fallen&&p.x>=lv.goal){win();return}
if(car.fallen&&simT>ending){lose(car.fallen);return}
// stuck: pedalling but not moving
if(pedal&&v.x<.12&&!car.fallen){stuckT+=1/60;if(stuckT>2.2){stuckT=-3;stuck()}}else if(Math.abs(v.x)>.3)stuckT=Math.max(0,stuckT-.02);
if(p.y<-12&&!car.fallen){car.fallen='sink';ending=simT+.5}
// a slope climbed in the strong gear
if(gear===0&&pedal&&v.x>.25&&car.body.getAngle()>.25&&wheelsTouch())discover('low')}
const wheelsTouch=()=>car.wheels.some(w=>{for(let c=w.b.getContactList();c;c=c.next)if(c.contact.isTouching())return true;return false});

function stuck(){if(car.fallen)return;const lv=LEVELS[L],x=car.body.getWorldCenter().x;
const touch=wheelsTouch();
let tip;if(!car.wheels.length)tip=['没有轮子，车走不动呀！','回车间，在车底下装两个轮子。'];
else if(!touch)tip=['轮子碰不到地，在空中白转！','把轮子装在车的最下面。'];
else if(gear===1&&car.body.getAngle()>.12){tip=['坡太陡，蹬不动了！','试试换成轻松挡。'];discover('fast')}
else tip=['车卡住了！','回车间改一改，或者换个挡试试。'];
showHint(tip[0]+' '+tip[1])}
function showHint(t){const h=$('#hint');h.textContent=t;h.hidden=false;say(t);clearTimeout(showHint.t);showHint.t=setTimeout(()=>h.hidden=true,5200)}

/* ---------- results ---------- */
const STAR=on=>`<svg viewBox="0 0 24 24"><path class="${on?'st1':'st0'}" d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`;
function win(){state='done';pedal=false;const lv=LEVELS[L],t=simT,st=[true,t<=lv.t,car.nParts<=lv.n];
const old=best[lv.id]||[false,false,false];best[lv.id]=old.map((x,i)=>x||st[i]);S.set('best',best);goalUI();
burst(W*.6,H*.35,120);play(B.chime,0.35,1.2);play(B.chime,0.3,1.5,0.15);play(B.fan,0.3);
const next=L+1<LEVELS.length;say(st.every(Boolean)?'太棒了！三颗星！':'信送到啦！');
overlay(`<h2>信送到啦！</h2><div class="bigst">${st.map(STAR).join('')}</div>
<div class="goals"><div>${STAR(1)}把信送到邮筒</div><div>${STAR(st[1])}${lv.t} 秒内送到（这次 ${t.toFixed(1)} 秒）</div><div>${STAR(st[2])}最多用 ${lv.n} 个零件（这次 ${car.nParts} 个）</div></div>
<div class="bacts"><button id="oShop">回车间改一改</button><button id="oAgain">再骑一次</button>${next?'<button class="bpri" id="oNext">下一关</button>':'<button class="bpri" id="oMap">选关</button>'}</div>`);
$('#oShop').onclick=toShop;$('#oAgain').onclick=ride;if(next)$('#oNext').onclick=()=>{L++;S.set('lv',L);toShop();intro()};else $('#oMap').onclick=levelMap}
const LOSE={flip:['哎哟，翻车了！','车又高又短就容易翻。把车做得长一点、矮一点试试。'],sink:['扑通！掉进水里啦！','铁会沉下去。想想，什么东西能在水上浮起来？']};
function lose(why){state='done';pedal=false;const[h,tip]=LOSE[why]||LOSE.flip;say(h,tip);
overlay(`<h2>${h}</h2><p>别着急，发明家都是这样一次次改出来的。</p><div class="tip"><svg viewBox="0 0 24 24" class="i"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>${tip}</div>
<div class="bacts"><button id="oAgain">再试一次</button><button class="bpri" id="oShop">回车间改一改</button></div>`);$('#oShop').onclick=toShop;$('#oAgain').onclick=ride}
function overlay(h){$('#ovB').innerHTML=h;$('#ov').hidden=false}
const closeOv=()=>{$('#ov').hidden=true;hush()};

/* ---------- level map ---------- */
function levelMap(){mode='shop';showUI();overlay(`<h2>造车送信</h2><p>在车间拼一辆车，骑出去把信送到邮筒。翻车了、沉了都没关系，回来改一改！</p>
<div class="lv">${LEVELS.map((lv,i)=>`<button data-l="${i}" ${unlocked(i)?'':'disabled'}><canvas width="380" height="180" data-m="${i}"></canvas><b>${i+1}. ${lv.name}</b><span class="ss">${(best[lv.id]||[0,0,0]).map(STAR).join('')}</span></button>`).join('')}</div>
<div class="found">已经发现：${found.size} / ${Object.keys(FIND).length}</div>`);
$$('#ovB canvas[data-m]').forEach(c=>miniMap(c,LEVELS[+c.dataset.m]));
$$('#ovB [data-l]').forEach(b=>b.onclick=()=>{L=+b.dataset.l;S.set('lv',L);closeOv();toShop();intro()})}
function miniMap(cv2,lv){const c=cv2.getContext('2d'),w=cv2.width,h=cv2.height,xs=lv.ground.map(p=>p[0]).filter(x=>x>-4),x0=-4,x1=Math.max(lv.goal+6,...xs.slice(-1)),y0=-3.4,y1=4.6;
const X=x=>(x-x0)/(x1-x0)*w,Y=y=>h-(y-y0)/(y1-y0)*h;c.fillStyle='#cfe8f7';c.fillRect(0,0,w,h);
if(lv.water){c.fillStyle='#5aa9de';c.fillRect(X(lv.water.x0),Y(lv.water.y),X(lv.water.x1)-X(lv.water.x0),h)}
c.fillStyle='#8cbf6a';c.beginPath();c.moveTo(X(x0),h);lv.ground.forEach(([x,y])=>c.lineTo(X(x),Y(y)));c.lineTo(X(x1),h);c.fill();
const gy=gyAt(lv,lv.goal);c.fillStyle='#e2412b';c.fillRect(X(lv.goal)-6,Y(gy)-28,12,16);c.fillStyle='#555';c.fillRect(X(lv.goal)-1.5,Y(gy)-12,3,12)}
function gyAt(lv,x){const gp=lv.ground;for(let i=0;i<gp.length-1;i++){const[a,ay]=gp[i],[b,by]=gp[i+1];if(x>=a&&x<=b)return ay+(by-ay)*(x-a)/(b-a)}return 0}

/* ---------- modes ---------- */
function goalUI(){const lv=LEVELS[L],st=best[lv.id]||[0,0,0];$('#goal').innerHTML=`${L+1}. ${lv.name}<small>${st.map(STAR).join('')}</small>`}
$('#goal').onclick=()=>{if(state==='ride')return;levelMap()};
function showUI(){$('#shop').hidden=mode!=='shop';$('#road').hidden=mode!=='road';$('#bBack').hidden=mode!=='road';goalUI()}
function intro(){say(LEVELS[L].say)}
function toShop(){closeOv();mode='shop';state='';world=null;car=null;pedal=false;$('#bPedal').classList.remove('down');showUI()}
function ride(){closeOv();const conn=connected(design);
if(![...design.flat()].includes('seat')){showHint('先放一个骑手座，邮差要坐在上面！');tool='seat';trayUI();return}
const sc=design.findIndex(r=>r.includes('seat')),sr=sc,scc=design[sr].indexOf('seat');if(sr+1<ROWS&&design[sr+1][scc]){showHint('骑手头顶上不能放东西，给他留出位置！');return}
const loose=design.flat().filter(Boolean).length-conn.size;if(loose)toast(`有 ${loose} 个零件没连上，先放在车间里`);
mode='road';state='ride';simT=0;tipT=0;acc=0;stuckT=0;showUI();$('#hint').hidden=true;buildWorld();play(B.wh||B.clack,0.2);say('按住红色按钮，蹬起来！')}
$('#bGo').onclick=()=>{audio();ride()};$('#bBack').onclick=()=>{hush();toShop()};

/* pedal: hold the button (or the space bar) */
const pb=$('#bPedal');const pd=on=>{if(on)audio();pedal=on&&state==='ride';pb.classList.toggle('down',pedal)};
pb.addEventListener('pointerdown',e=>{e.preventDefault();pb.setPointerCapture(e.pointerId);pd(true)});pb.addEventListener('pointerup',()=>pd(false));pb.addEventListener('pointercancel',()=>pd(false));pb.addEventListener('lostpointercapture',()=>pd(false));
addEventListener('keydown',e=>{if(mode!=='road')return;if(e.code==='Space'||e.code==='ArrowRight'){e.preventDefault();pd(true)}if(e.code==='ArrowUp'||e.code==='ArrowDown')setGear(gear?0:1)});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowRight')pd(false)});
function setGear(i){gear=i;$$('.gear button').forEach(b=>b.classList.toggle('on',+b.dataset.g===gear));play(B.clack,0.3,i?1.3:0.9)}
$$('.gear button').forEach(b=>b.onclick=()=>setGear(+b.dataset.g));
const cog=(n,r)=>{let d='';for(let i=0;i<n;i++){const a=i*TAU/n,a2=a+TAU/n/2;d+=`${i?'L':'M'}${20+Math.cos(a)*r} ${20+Math.sin(a)*r}L${20+Math.cos(a2)*(r-3)} ${20+Math.sin(a2)*(r-3)}`}return`<path d="${d}Z" fill="currentColor"/><circle cx="20" cy="20" r="${r*.35}" fill="var(--pan)"/>`};
$('#gBig').innerHTML=cog(22,18);$('#gSmall').innerHTML=cog(10,9);

/* ---------- drawing the road ---------- */
function drawRoad(){const lv=LEVELS[L];if(car){const p=car.body.getWorldCenter();cam.x+=(p.x+1.5-cam.x)*.08;cam.y+=(p.y+.4-cam.y)*.06}
const ppm=clamp(Math.min(W/11,H/6.5),40,120),X=x=>W/2+(x-cam.x)*ppm,Y=y=>H*.55-(y-cam.y)*ppm;
const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,css('--sky1'));sky.addColorStop(1,css('--sky2'));g.fillStyle=sky;g.fillRect(0,0,W,H);
// far hills (parallax)
g.fillStyle='rgba(120,170,110,.35)';g.beginPath();g.moveTo(0,H);for(let sx=0;sx<=W+20;sx+=20){const wx=sx/ppm+cam.x*.4;g.lineTo(sx,H*.5-Math.sin(wx*.35)*30-Math.sin(wx*.13)*40)}g.lineTo(W,H);g.fill();
// mailbox
const gy=gyAt(lv,lv.goal);g.save();g.translate(X(lv.goal),Y(gy));g.scale(ppm,-ppm);g.fillStyle='#5b5e66';g.fillRect(-.04,0,.08,.9);g.fillStyle='#2f8a4a';g.beginPath();g.roundRect(-.26,.85,.52,.42,[.2,.2,.04,.04]);g.fill();
g.fillStyle='#1d5e31';g.fillRect(-.16,1.08,.32,.04);g.fillStyle='#e2412b';g.fillRect(.24,1.0,.03,.34);g.fillRect(.27,1.24,.16,.1);g.restore();
// start line
g.fillStyle='rgba(255,255,255,.8)';g.fillRect(X(-.1),Y(lv.ground[0][1])-2,ppm*.1,6);
// ground
g.fillStyle=css('--grass');g.beginPath();g.moveTo(X(lv.ground[0][0]),H+10);lv.ground.forEach(([x,y])=>g.lineTo(X(x),Y(y)));g.lineTo(X(lv.ground.at(-1)[0]),H+10);g.fill();
g.strokeStyle='#6f9d4c';g.lineWidth=Math.max(3,ppm*.08);g.beginPath();lv.ground.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.stroke();
g.fillStyle='rgba(120,90,60,.25)';g.beginPath();g.moveTo(X(lv.ground[0][0]),H+10);lv.ground.forEach(([x,y])=>g.lineTo(X(x),Y(y-.35)));g.lineTo(X(lv.ground.at(-1)[0]),H+10);g.fill();
// the cart and the rider
if(car){const b=car.body;
for(const w of car.wheels){const p=w.b.getPosition();g.save();g.translate(X(p.x),Y(p.y));g.scale(ppm,-ppm);drawWheel(g,w.b.getAngle());g.restore()}
g.save();const bp=b.getPosition();g.translate(X(bp.x),Y(bp.y));g.scale(ppm,-ppm);g.rotate(b.getAngle());
for(const pt of car.parts){g.save();g.translate(pt.p.x,pt.p.y);if(pt.k==='seat')drawSeat(g,crank);else DRAW[pt.k](g);g.restore()}g.restore();
const r=car.rider,rp=r.getPosition();g.save();g.translate(X(rp.x),Y(rp.y));g.scale(ppm,-ppm);g.rotate(r.getAngle());g.translate(-.02,0);drawRider(g,car.weld?crank:1.2,!!car.fallen);g.restore()}
// water on top, so what is under it looks wet
const wt=lv.water;if(wt){const x0=X(wt.x0),x1=X(wt.x1),y=Y(wt.y);g.fillStyle='rgba(60,150,215,.55)';g.beginPath();
for(let sx=x0;sx<=x1;sx+=8)g.lineTo(sx,Math.min(y+Math.sin(sx*.05+now()*2)*3,Y(gyAt(lv,(sx-W/2)/ppm+cam.x))));
for(let wx=wt.x1;wx>=wt.x0;wx-=.2)g.lineTo(X(wx),Y(Math.min(gyAt(lv,wx),wt.y)));g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();for(let sx=x0;sx<=x1;sx+=8)(sx===x0?g.moveTo:g.lineTo).call(g,sx,y+Math.sin(sx*.05+now()*2)*3);g.stroke()}
// progress
if(car){const p=car.body.getWorldCenter().x;$('#pL').style.width=clamp(p/lv.goal*100,0,100)+'%';$('#pT').textContent=simT.toFixed(1)+' 秒';$('#pN').textContent=GEARS[gear]&&gear?'快挡':'轻松挡'}}

/* ---------- loop ---------- */
const now=()=>performance.now()/1000;let last=now();
function frame(){const t=now(),dt=Math.min(.05,t-last);last=t;g.setTransform(DPR,0,0,DPR,0,0);
if(mode==='road'){if(state==='ride')stepWorld(dt);else if(world&&car&&car.fallen)stepWorld(dt);drawRoad()}else drawShop();
drawFx(dt);requestAnimationFrame(frame)}

soundPanel({m:'你好，我是云希。来造一辆车，去送信吧！',f:'你好，我是晓晓。来造一辆车，去送信吧！'});
L=clamp(S.get('lv',0),0,LEVELS.length-1);if(!unlocked(L))L=0;showUI();levelMap();frame();
window.__build={lines:()=>['你好，我是云希。来造一辆车，去送信吧！','你好，我是晓晓。来造一辆车，去送信吧！',...LEVELS.map(l=>l.say),...Object.values(FIND),
'按住红色按钮，蹬起来！','太棒了！三颗星！','信送到啦！',...Object.values(LOSE).flat(),'先放一个骑手座，邮差要坐在上面！','骑手头顶上不能放东西，给他留出位置！',
'没有轮子，车走不动呀！ 回车间，在车底下装两个轮子。','轮子碰不到地，在空中白转！ 把轮子装在车的最下面。','坡太陡，蹬不动了！ 试试换成轻松挡。','车卡住了！ 回车间改一改，或者换个挡试试。'],
state:()=>({m:car?car.body.getMass()+car.wheels.reduce((s,w)=>s+w.b.getMass(),0)+car.rider.getMass():0,mode,state,L,gear,simT,x:car?car.body.getWorldCenter().x:null,y:car?car.body.getWorldCenter().y:null,fallen:car?car.fallen:null,ang:car?car.body.getAngle():null}),
set:(d)=>{design=d;saveDesign()},go:ride,pedal:pd,gear:setGear,level:i=>{L=i;toShop()},
// test hook: run the simulation without waiting for real time
sim:(sec,ped=true)=>{pd(ped);pedal=ped;for(let i=0;i<sec*60&&state==='ride';i++){drive();water();world.step(1/60,8,3);simT+=1/60;watch()}return window.__build.state()}};
