/* 造车送信
   LOOP    build a cart on a grid → ride it out → it tips over / sinks / stalls / drops into a ditch → back to the workshop to fix it
   SCIENCE every rule is real physics, never a made-up game rule: gears (same legs, different teeth), wheel size, centre of gravity,
           floating (displaced water), paddling (action and reaction). Words come only after the child has seen it happen:
           a one-line 「发现」 the first time, and a 「为什么？」 page (one sentence, a moving picture, an example from real life)
           that the child can open after a ride. 进阶 adds the numbers, the centre of gravity and the force arrows.
   PHYSICS planck.js (Box2D), side view, y up, metres. Mass unit: 1 = the water that fills one square metre. */
import {$,$$,B,play,audio,say,hush,burst,drawFx,toast,soundPanel,store,profile,setLevel,syncLevel,isBig} from '../core/core.js';

const pl=window.planck,V=pl.Vec2,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const S=store('wl.build.');
const COLS=7,ROWS=4,CELL=0.5;
const GRAV=10,RHO=1;
const DENS={block:1.6,seat:1.0,float:0.12,rider:0.9};
const WHEEL={wheel:{r:.32,d:1.1},big:{r:.46,d:.7}};
const RIDER_M=.22*.34*DENS.rider+Math.PI*.15*.15*DENS.rider;
// the rider's legs: the same strength and the same pedalling speed in every gear; the teeth decide how that turns the wheels
const LEG={T:5,w:6.7};
const GEARS=[{n:'轻松挡',f:30,r:36},{n:'快挡',f:46,r:18}].map(g=>({...g,k:g.f/g.r}));
const PARTS=[['block','铁架'],['wheel','轮子'],['big','大轮子'],['float','浮筒'],['seat','骑手座'],['erase','拿掉'],['clear','清空']];
const isWheel=k=>k==='wheel'||k==='big';

/* ---------- levels ----------
   ground: polyline [x,y]; water: {x0,x1,y}; pits: [[x0,x1]] (for the hint only); goal: x of the mailbox
   stars: delivered · within t seconds · at most n parts. topic: the 「为什么？」 page this level is about */
const pit=(x,w,y=0,d=.9)=>[[x,y],[x+.05,y-d],[x+w-.05,y-d],[x+w,y]];
const bumps=(x0,n,gap,h)=>{const o=[];for(let i=0;i<n;i++){const x=x0+i*gap;o.push([x,0],[x+gap*.25,h],[x+gap*.5,0])}return o};
const LEVELS=[
{id:'l1',name:'平路送信',say:'把信送到前面的邮筒！',ground:[[-30,0],[12,0],[14,.35],[16,0],[46,0]],goal:30,t:11,n:6,topic:'gear',
 start:{seat:[2,1],block:[[1,1],[3,1]],wheel:[[1,0],[3,0]]}},
{id:'l2',name:'小土坡',say:'翻过小土坡，把信送过去！',ground:[[-30,0],[10,0],[18,1.6],[22,1.8],[30,1],[52,1]],goal:34,t:13,n:6,topic:'gear'},
{id:'l3',name:'大陡坡',say:'邮筒在山坡上面！',ground:[[-30,0],[7,0],[9,.3],[19,6.5],[21,6.8],[44,6.8]],goal:28,t:14,n:7,topic:'gear'},
{id:'l4',name:'跨过小沟',say:'路上有两条小沟，别掉进去！',ground:[[-30,0],...pit(12,.8),...pit(22,1.3),[48,0]],pits:[[12,12.8],[22,23.3]],goal:32,t:12,n:7,topic:'wheel'},
{id:'l5',name:'颠簸路',say:'这条路坑坑洼洼的，坐稳了！',ground:[[-30,0],...bumps(7,9,2,.26),[25,0],[50,0]],goal:32,t:13,n:7,topic:'balance'},
{id:'l6',name:'过小河',say:'邮筒在小河对面！',ground:[[-30,0],[9,0],[13.5,-2.6],[21,-2.6],[28,.2],[50,.2]],water:{x0:9.2,x1:27.5,y:-.15},goal:35,t:30,n:9,topic:'float'},
{id:'l7',name:'深河上坡',say:'过了河，还要爬上山坡！',ground:[[-30,0],[9,0],[13.5,-2.6],[21,-2.6],[26,-.3],[32,2.6],[34,2.8],[56,2.8]],water:{x0:9.2,x1:25.7,y:-.15},goal:40,t:34,n:9,topic:'paddle'},
{id:'l8',name:'送信大挑战',say:'上坡、跨沟、过河，最后一关！',ground:[[-30,0],[6,0],[12,2.4],...pit(16,.9,2.4),[20,2.4],[23,0],[26,0],[29,-2.4],[35,-2.4],[40,.2],[64,.2]],
 pits:[[16,16.9]],water:{x0:26.2,x1:39.8,y:-.15},goal:46,t:30,n:10,topic:'balance'}];

/* ---------- 发现: said once, the first time the child sees it happen ---------- */
const FIND={
low:['gear','轻松挡转得慢，可是力气大，能爬上陡坡。'],
fast:['gear','快挡转得快，可是要用很大的力气，爬坡就蹬不动了。'],
big:['wheel','大轮子转一圈，走得更远，还能滚过小沟。'],
ditch:['wheel','小轮子掉进沟里就出不来了。'],
flip:['balance','车又高又短，就容易翻；做得长一点、矮一点，就稳多了。'],
sink:['float','铁比水重，掉进水里就沉下去了。'],
float:['float','浮筒里面是空气，又大又轻，水会把它往上托。'],
paddle:['paddle','轮子在水里转，就像船桨一样，把车往前划。']};
const found=new Set(S.get('found',[]));
function discover(k){if(found.has(k)||!FIND[k])return;found.add(k);S.set('found',[...found]);toast('发现：'+FIND[k][1],'card');play(B.chime,0.25,1.2);play(B.chime,0.2,1.6,0.12);say(FIND[k][1])}

/* ---------- 为什么？ one sentence, a moving picture, an example from real life; 进阶 adds the numbers ---------- */
const WHY={
gear:{t:'齿轮和挡位',say:'轻松挡：脚踩一圈，轮子转不到一圈，走得慢，可是力气大。快挡：脚踩一圈，轮子转两圈多，走得快，可是蹬起来很费劲。',
 life:'骑山地车爬坡时，要把链条换到后面最大的那个齿轮上，就是这个道理。',
 deep:'轻松挡：前齿轮 30 齿，后齿轮 36 齿，脚踩 1 圈，轮子转 30÷36≈0.8 圈。快挡：前 46 齿，后 18 齿，脚踩 1 圈，轮子转 46÷18≈2.6 圈。腿的力气一样大，轮子转的圈数越多，每一圈分到的力气就越少。'},
wheel:{t:'轮子大小',say:'大轮子转一圈，走的路更长，碰到小沟和石头也更容易滚过去。可是大轮子更难转动，要花更大的力气。',
 life:'拖拉机和越野车的轮子特别大，就是为了在坑坑洼洼的地里也能开。',
 deep:'轮子转一圈走的路，正好是轮子一圈的长度：直径 × 3.14。小轮子直径 0.64 米，一圈约 2 米；大轮子直径 0.92 米，一圈约 2.9 米。小沟比轮子的半径还深，小轮子掉进去就爬不出来。车跑得快，会带着往前冲的劲儿（这叫惯性），一下子就越过去了。'},
balance:{t:'重心',say:'整辆车的重量，好像都集中在一个点上，这个点叫重心。重心高、车身短，稍微一歪就翻；重心低、车身长，就很稳。',
 life:'赛车做得又低又宽，不容易翻；不倒翁的重心在最下面，所以怎么推都不倒。',
 deep:'只要重心还在前后两个轮子着地点的中间，车就不会翻。车越歪，重心就越往外跑，跑出去就翻了。进阶模式里，红点就是重心。'},
float:{t:'浮力',say:'东西放进水里，会把一些水挤开，水就把它往上托。挤开的水越多，托的力气越大。浮筒又大又轻，挤开很多水，就能把铁车托起来。',
 life:'大轮船是钢铁做的，可是船身里面是空的，挤开了很多很多水，所以能浮在海上。',
 deep:'在这里，1 格大小的水重 1 份。铁架 1 格重 1.6 份，比同样大的水重，会沉；浮筒 1 格只重 0.12 份，放进水里能多托起 0.88 份。整辆车能挤开的水比车重，就能浮起来。'},
paddle:{t:'划水',say:'轮胎在水里把水往后拨，水就把车往前推。你推水，水也推你。',
 life:'游泳时手往后划，人就往前走；老式的明轮船，就是靠转动的大轮子划水前进的。',
 deep:'这叫作用力和反作用力：轮胎给水一个往后的力，水同时给轮胎一个往前的力，两个力一样大、方向相反。'}};
const topicSeen=k=>[...found].some(f=>FIND[f]&&FIND[f][0]===k);

/* ---------- state ---------- */
const best=S.get('best',{});
let L=0,tool='block',mode='shop',gear=0,pedal=false,design=loadDesign();
function emptyGrid(){return Array.from({length:ROWS},()=>Array(COLS).fill(null))}
function fromStart(st){const g=emptyGrid();g[st.seat[1]][st.seat[0]]='seat';(st.block||[]).forEach(([c,r])=>g[r][c]='block');(st.wheel||[]).forEach(([c,r])=>g[r][c]='wheel');return g}
function loadDesign(){const d=S.get('car',null);return d&&d.length===ROWS&&d.every(r=>r.length===COLS)?d:fromStart(LEVELS[0].start)}
const saveDesign=()=>S.set('car',design);
const unlocked=i=>i===0||(best[LEVELS[i-1].id]||[])[0];

/* ---------- canvas ---------- */
const cv=$('#c'),g=cv.getContext('2d');let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR)}
addEventListener('resize',resize);resize();
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const FONT='"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';

/* ---------- drawing the parts: local frame, 1 unit = 1 metre, y up, centred on the part ---------- */
function drawBlock(c){c.fillStyle='#8d96a1';c.strokeStyle='#59616b';c.lineWidth=.03;c.beginPath();c.roundRect(-.25,-.25,.5,.5,.04);c.fill();c.stroke();
c.strokeStyle='#6d7580';c.lineWidth=.045;c.beginPath();c.moveTo(-.2,-.2);c.lineTo(.2,.2);c.moveTo(-.2,.2);c.lineTo(.2,-.2);c.stroke();
c.fillStyle='#4c535c';for(const[x,y]of[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]]){c.beginPath();c.arc(x,y,.028,0,TAU);c.fill()}}
function drawFloat(c){c.fillStyle='#f08a24';c.strokeStyle='#b85f10';c.lineWidth=.03;c.beginPath();c.roundRect(-.24,-.22,.48,.44,.18);c.fill();c.stroke();
c.fillStyle='#fff';c.fillRect(-.24,-.05,.48,.1);c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(-.1,.12,.08,.04,0,0,TAU);c.fill()}
function drawWheel(c,a=0,R=.32){c.fillStyle='#222';c.beginPath();c.arc(0,0,R,0,TAU);c.fill();c.fillStyle='#c8ccd2';c.beginPath();c.arc(0,0,R-.06,0,TAU);c.fill();
c.fillStyle='#eef0f3';c.beginPath();c.arc(0,0,R-.09,0,TAU);c.fill();c.strokeStyle='#8d939b';c.lineWidth=.018;c.beginPath();
const n=R>.4?12:8;for(let i=0;i<n;i++){const t=a+i*TAU/n;c.moveTo(0,0);c.lineTo(Math.cos(t)*(R-.08),Math.sin(t)*(R-.08))}c.stroke();
c.fillStyle='#5d636b';c.beginPath();c.arc(0,0,.05,0,TAU);c.fill();c.strokeStyle='#444';c.lineWidth=.02;c.setLineDash([.03,.03]);c.beginPath();c.arc(0,0,R-.015,a,a+TAU);c.stroke();c.setLineDash([]);
c.fillStyle='#e2412b';c.beginPath();c.arc(Math.cos(a)*(R-.12),Math.sin(a)*(R-.12),.025,0,TAU);c.fill()} // a red dot to count turns
function drawSeat(c,crank=0){c.strokeStyle='#d33a26';c.lineWidth=.06;c.lineCap='round';c.beginPath();c.moveTo(-.2,-.2);c.lineTo(.2,-.2);c.lineTo(0,.16);c.closePath();c.stroke();
c.fillStyle='#222';c.beginPath();c.roundRect(-.17,.15,.3,.08,.04);c.fill();
c.fillStyle='#9aa1aa';c.beginPath();c.arc(0,-.05,.09,0,TAU);c.fill();c.strokeStyle='#333';c.lineWidth=.035;c.beginPath();
const px=Math.cos(crank)*.1,py=Math.sin(crank)*.1;c.moveTo(-px,-.05-py);c.lineTo(px,-.05+py);c.stroke();c.lineCap='butt'}
function drawRider(c,crank,hurt){c.lineCap='round';const kx=Math.cos(crank)*.1,ky=Math.sin(crank)*.1;
c.strokeStyle='#2b4a8a';c.lineWidth=.07;c.beginPath();c.moveTo(-.02,.2);c.lineTo(.07+kx*.4,.0);c.lineTo(kx,-.28+ky);c.moveTo(-.02,.2);c.lineTo(.03-kx*.4,.0);c.lineTo(-kx,-.28-ky);c.stroke();
c.fillStyle='#2f6fd0';c.beginPath();c.roundRect(-.12,.18,.22,.34,.08);c.fill();
c.fillStyle='#8a5a2b';c.beginPath();c.roundRect(-.2,.22,.12,.16,.03);c.fill();c.fillStyle='#fff';c.fillRect(-.18,.33,.08,.05);
c.strokeStyle='#f1c9a0';c.lineWidth=.06;c.beginPath();c.moveTo(.04,.44);c.lineTo(.2,.34);c.stroke();
c.fillStyle='#f6d2ae';c.beginPath();c.arc(0,.66,.15,0,TAU);c.fill();
c.fillStyle='#1f5fbf';c.beginPath();c.ellipse(-.01,.76,.16,.07,0,Math.PI,TAU);c.fill();c.fillRect(-.02,.74,.22,.035);
c.fillStyle='#222';c.strokeStyle='#222';c.lineWidth=.02;
if(hurt){for(const x of[.0,.09]){c.beginPath();c.arc(x,.65,.025,0,TAU*.8);c.stroke()}c.beginPath();c.arc(.05,.58,.03,0,TAU);c.stroke()}
else{for(const x of[.0,.09]){c.beginPath();c.arc(x,.66,.018,0,TAU);c.fill()}c.beginPath();c.arc(.05,.61,.04,Math.PI+.4,TAU-.4);c.stroke()}
c.lineCap='butt'}
function drawPart(c,k,crank=0){if(k==='block')drawBlock(c);else if(k==='float')drawFloat(c);else if(k==='seat')drawSeat(c,crank);else if(isWheel(k))drawWheel(c,0,WHEEL[k].r)}
function partIcon(cnv,k){const c=cnv.getContext('2d'),s=cnv.width;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s,s);c.translate(s/2,s/2);
if(k==='erase'||k==='clear'){c.strokeStyle=k==='erase'?css('--acc'):css('--mut');c.lineWidth=s*.07;c.lineCap='round';c.lineJoin='round';c.beginPath();
 if(k==='erase'){c.moveTo(-s*.22,-s*.22);c.lineTo(s*.22,s*.22);c.moveTo(s*.22,-s*.22);c.lineTo(-s*.22,s*.22)}
 else{c.moveTo(-s*.26,-s*.18);c.lineTo(s*.26,-s*.18);c.moveTo(-s*.18,-s*.18);c.lineTo(-s*.14,s*.28);c.lineTo(s*.14,s*.28);c.lineTo(s*.18,-s*.18);c.moveTo(-s*.07,-s*.18);c.lineTo(-s*.07,-s*.28);c.lineTo(s*.07,-s*.28);c.lineTo(s*.07,-s*.18)}c.stroke();return}
if(k==='seat'){c.scale(s*.95,-s*.95);c.translate(0,-.32);c.scale(.62,.62);drawSeat(c);c.translate(-.02,.23);drawRider(c,0,false);return}
const k2=k==='big'?s*1.05:k==='wheel'?s*1.4:s*1.6;c.scale(k2,-k2);drawPart(c,k)}

/* ---------- parts tray ---------- */
$('#tray').innerHTML=PARTS.map(([k,n])=>(k==='erase'?'<i class="sep"></i>':'')+`<button data-t="${k}"><canvas width="92" height="92"></canvas>${n}</button>`).join('');
$$('#tray button').forEach(b=>{partIcon(b.querySelector('canvas'),b.dataset.t);b.onclick=()=>{audio();if(b.dataset.t==='clear'){design=emptyGrid();saveDesign();play(B.bonk,0.3,0.8);tool='seat';trayUI();numsUI();showHint('清空了！先放一个骑手座吧。');return}tool=b.dataset.t;trayUI();play(B.clack,0.2,1.4)}});
function trayUI(){$$('#tray button').forEach(b=>b.classList.toggle('on',b.dataset.t===tool))}
trayUI();

/* ---------- workshop grid ---------- */
// the grid sits between the header and the parts tray, with 1.5 rows of headroom above it for the rider
function shopGeom(){const top=H>600?130:76,cs=Math.min((W-60)/COLS,(H-top-120)/(ROWS+1.5),120),gh=cs*(ROWS+1.5);return{cs,x0:(W-cs*COLS)/2,y0:top+Math.max(0,(H-top-120-gh)/2)+cs*1.5,big:H>600}}
function cellAt(px,py){const{cs,x0,y0}=shopGeom();const c=Math.floor((px-x0)/cs),r=ROWS-1-Math.floor((py-y0)/cs);return c>=0&&c<COLS&&r>=0&&r<ROWS?[c,r]:null}
let paint=null,lastCell='';
cv.addEventListener('pointerdown',e=>{audio();if(mode!=='shop')return;const cell=cellAt(e.clientX,e.clientY);if(!cell)return;cv.setPointerCapture(e.pointerId);
const cur=design[cell[1]][cell[0]];paint=tool==='erase'||cur===tool?'erase':tool;lastCell='';put(cell)});
cv.addEventListener('pointermove',e=>{if(!paint)return;const cell=cellAt(e.clientX,e.clientY);if(cell)put(cell)});
addEventListener('pointerup',()=>{paint=null});
function put([c,r]){const k=c+','+r;if(k===lastCell)return;lastCell=k;const was=design[r][c],now=paint==='erase'?null:paint;if(was===now)return;
if(now==='seat')for(const row of design)for(let i=0;i<COLS;i++)if(row[i]==='seat')row[i]=null;
design[r][c]=now;saveDesign();play(now?B.clack:B.bonk,now?0.3:0.2,now?(now==='big'?.8:1):1.3);$('#hint').hidden=true;numsUI()}

/* which parts hang together with the rider (wheels hang on a neighbouring block) */
function connected(d){const out=new Set(),q=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(d[r][c]==='seat'){q.push([c,r]);out.add(c+','+r)}
while(q.length){const[c,r]=q.shift();for(const[dc,dr]of[[1,0],[-1,0],[0,1],[0,-1]]){const cc=c+dc,r2=r+dr;if(cc<0||cc>=COLS||r2<0||r2>=ROWS)continue;const k=d[r2][cc],id=cc+','+r2;
if(!k||out.has(id))continue;out.add(id);if(!isWheel(k))q.push([cc,r2])}}return out}
/* weight, the water it can push aside, and the centre of gravity (grid units), for the numbers and the red dot */
function designStats(d=design){const conn=connected(d);let m=0,vol=0,mx=0,my=0,n=0;const add=(mm,v,x,y)=>{m+=mm;vol+=v;mx+=mm*x;my+=mm*y};
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=d[r][c];if(!k||!conn.has(c+','+r))continue;n++;
if(isWheel(k)){const a=Math.PI*WHEEL[k].r**2;add(a*WHEEL[k].d,a,c,r)}else{add(.25*DENS[k],.25,c,r);if(k==='seat')add(RIDER_M,.14,c,r+1.1)}}
return{n,m,vol,cx:m?mx/m:0,cy:m?my/m:0,ok:vol*RHO>m}}

function drawShop(){const{cs,x0,y0,big}=shopGeom();
const gr=g.createRadialGradient(W/2,H*.4,0,W/2,H*.4,Math.max(W,H)*.8);gr.addColorStop(0,css('--bg1'));gr.addColorStop(1,css('--bg2'));g.fillStyle=gr;g.fillRect(0,0,W,H);
g.fillStyle='rgba(0,0,0,.05)';g.beginPath();g.roundRect(x0-18,y0-cs*1.5,cs*COLS+36,cs*(ROWS+1.5)+18,22);g.fill();
if(big){g.fillStyle=css('--ink');g.font=`800 ${Math.round(clamp(cs*.3,18,28))}px ${FONT}`;g.textAlign='center';g.fillText(LEVELS[L].say,W/2,y0-cs*1.5-16);
g.fillStyle=css('--mut');g.font=`700 ${Math.round(clamp(cs*.2,14,18))}px ${FONT}`;g.fillText('选一个零件，点格子放上去；再点一下就拿掉',W/2,y0-cs*1.5+cs*.35)}
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const x=x0+c*cs,y=y0+(ROWS-1-r)*cs;g.fillStyle='rgba(255,255,255,.55)';g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=1.5;g.setLineDash([5,5]);g.beginPath();g.roundRect(x+3,y+3,cs-6,cs-6,10);g.fill();g.stroke();g.setLineDash([])}
const conn=connected(design);
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=design[r][c];if(!k)continue;const x=x0+(c+.5)*cs,y=y0+(ROWS-1-r+.5)*cs;
g.save();g.translate(x,y);g.scale(cs/CELL,-cs/CELL);g.globalAlpha=conn.has(c+','+r)?1:.35;drawPart(g,k);if(k==='seat'){g.translate(-.02,.23);drawRider(g,0,false)}g.restore()}
// 进阶: the centre of gravity, as a red dot with a plumb line
if(isBig()){const st=designStats();if(st.m){const x=x0+(st.cx+.5)*cs,y=y0+(ROWS-1-st.cy+.5)*cs;cog(x,y,cs*.12,cs*1.2)}}}
function cog(x,y,r,len){g.strokeStyle='rgba(226,65,43,.7)';g.lineWidth=2;g.setLineDash([6,5]);g.beginPath();g.moveTo(x,y);g.lineTo(x,y+len);g.stroke();g.setLineDash([]);
g.fillStyle='#e2412b';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.stroke();
g.fillStyle='#fff';g.beginPath();g.moveTo(x,y);g.arc(x,y,r*.6,0,Math.PI/2);g.closePath();g.fill();g.beginPath();g.moveTo(x,y);g.arc(x,y,r*.6,Math.PI,Math.PI*1.5);g.closePath();g.fill()}

/* ---------- road: physics ---------- */
let world=null,car=null,simT=0,acc=0,state='',stuckT=0,tipT=0,crank=0,lastClick=0,cam={x:0,y:0},ending=0,shake=0,fx=[],wetArrows=[],splashed=false;
function buildWorld(){const lv=LEVELS[L];world=new pl.World({gravity:V(0,-GRAV)});
const ground=world.createBody();ground.createFixture(pl.Chain(lv.ground.map(([x,y])=>V(x,y))),{friction:.9});ground.setUserData({ground:1});
ground.createFixture(pl.Edge(V(-6,-5),V(-6,14)));
const conn=connected(design);let minR=ROWS,minC=COLS,maxC=0;
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(conn.has(c+','+r)){minR=Math.min(minR,r);minC=Math.min(minC,c);maxC=Math.max(maxC,c)}
// stand the cart on whatever is lowest: the biggest wheel in the bottom row, or the bottom of a block
let lowest=CELL/2;for(let r=minR;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=design[r][c];if(isWheel(k)&&conn.has(c+','+r))lowest=Math.max(lowest,WHEEL[k].r-(r-minR)*CELL)}
const ox=-((minC+maxC)/2)*CELL,oy=lv.ground[0][1]+lowest+.02-minR*CELL,at=(c,r)=>V(ox+c*CELL,oy+r*CELL),filt={filterGroupIndex:-1};
const body=world.createBody({type:'dynamic',position:V(0,0),angularDamping:.1});body.setUserData({car:1});
const parts=[],wheels=[];let seat=null,nParts=0;
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=design[r][c];if(!k||!conn.has(c+','+r))continue;nParts++;const p=at(c,r);
if(isWheel(k)){const R=WHEEL[k].r,w=world.createBody({type:'dynamic',position:p,angularDamping:.05});w.createFixture(pl.Circle(R),{density:WHEEL[k].d,friction:1.4,restitution:.05,...filt});w.setUserData({wheel:1,r:R});
wheels.push({b:w,r:R,j:world.createJoint(pl.RevoluteJoint({enableMotor:false,maxMotorTorque:0},body,w,p))});continue}
const f=body.createFixture(pl.Box(CELL/2,CELL/2,V(p.x,p.y),0),{density:DENS[k],friction:.6,...filt});f.setUserData({kind:k});parts.push({k,p});if(k==='seat')seat=p}
// the rider: torso and head on one body, welded to the seat; the weld breaks when the rider hits the ground
const rb=world.createBody({type:'dynamic',position:V(seat.x,seat.y+CELL/2),angularDamping:.4});
rb.createFixture(pl.Box(.11,.17,V(-.01,.35),0),{density:DENS.rider,friction:.5,...filt}).setUserData({head:1});
rb.createFixture(pl.Circle(V(0,.66),.15),{density:DENS.rider,friction:.5,restitution:.2,...filt}).setUserData({head:1});
const weld=world.createJoint(pl.WeldJoint({},body,rb,V(seat.x,seat.y+CELL/2)));
car={body,wheels,parts,rider:rb,weld,nParts,fallen:false};
world.on('begin-contact',ct=>{const a=ct.getFixtureA(),b=ct.getFixtureB(),h=(a.getUserData()||{}).head?a:(b.getUserData()||{}).head?b:null;if(!h)return;
if((h===a?b:a).getBody().getUserData()?.ground)fall('flip')});
cam.x=0;cam.y=oy+.6;fx=[];splashed=false}

function fall(why){if(!car||car.fallen||state!=='ride')return;car.fallen=why;
setTimeout(()=>{if(car&&car.weld){world.destroyJoint(car.weld);car.weld=null;car.rider.applyLinearImpulse(V(-.4,1.2),car.rider.getWorldCenter(),true)}},0);
play(B.bonk,0.45,0.8);play(B.bonk,0.3,0.6,0.12);shake=.5;if(why==='flip')discover('flip');ending=simT+1.8}

/* buoyancy: clip every shape against the water line; push up on the wet part with the weight of the water it pushes aside; drag it */
function clipBelow(pts,wy){const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ai=a.y<wy,bi=b.y<wy;if(ai)out.push(a);if(ai!==bi){const t=(wy-a.y)/(b.y-a.y);out.push({x:a.x+(b.x-a.x)*t,y:wy})}}return out}
function areaC(p){let A=0,cx=0,cy=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],cr=a.x*b.y-b.x*a.y;A+=cr;cx+=(a.x+b.x)*cr;cy+=(a.y+b.y)*cr}if(Math.abs(A)<1e-6)return null;return{A:Math.abs(A/2),x:cx/(3*A),y:cy/(3*A)}}
function shapePts(f){const b=f.getBody(),s=f.getShape();if(s.getType()==='circle'){const c=b.getWorldPoint(s.getCenter()),r=s.getRadius(),o=[];for(let i=0;i<14;i++){const t=i*TAU/14;o.push({x:c.x+Math.cos(t)*r,y:c.y+Math.sin(t)*r})}return o}
return s.m_vertices.map(v=>{const w=b.getWorldPoint(v);return{x:w.x,y:w.y}})}
let wetFloat=0,wetPaddle=0,wetLift=0;
function water(){const wt=LEVELS[L].water;wetArrows=[];wetLift=0;if(!wt)return;wetFloat=0;wetPaddle=0;
for(let b=world.getBodyList();b;b=b.getNext()){if(!b.isDynamic())continue;for(let f=b.getFixtureList();f;f=f.getNext()){const pts=shapePts(f);
const cx=pts.reduce((s,p)=>s+p.x,0)/pts.length;if(cx<wt.x0||cx>wt.x1)continue;const wet=clipBelow(pts,wt.y);if(wet.length<3)continue;const a=areaC(wet);if(!a)continue;
const pt=V(a.x,a.y),isW=b.getUserData()?.wheel;b.applyForce(V(0,RHO*GRAV*a.A),pt,true);wetLift+=a.A;wetArrows.push([a.x,a.y,a.A]);
const v=isW?b.getLinearVelocity():b.getLinearVelocityFromWorldPoint(pt);b.applyForce(V(-v.x*a.A*4,-v.y*a.A*4),isW?b.getWorldCenter():pt,true);
// a spinning tyre pushes water back with its tread (amphibious ATVs move this way): slow, but it moves
if(isW){const w=b.getAngularVelocity();b.applyForce(V(clamp(-w*b.getUserData().r*.6,-2,2)*a.A*5,0),b.getWorldCenter(),true)}
if((f.getUserData()||{}).kind==='float')wetFloat+=a.A;if(isW&&Math.abs(b.getAngularVelocity())>2)wetPaddle+=a.A}}
if(car&&wetLift>.02&&!splashed){splashed=true;splash()}
if(car&&!car.fallen){const hp=car.rider.getWorldPoint(V(0,.66));if(hp.x>wt.x0&&hp.x<wt.x1&&hp.y<wt.y-.05){car.fallen='sink';ending=simT+2.2;play(B.bonk,0.4,0.5);play(B.wh,0.4,0.5);discover('sink');if(car.weld){world.destroyJoint(car.weld);car.weld=null}}
const cp=car.body.getWorldCenter();if(cp.x>wt.x0+1&&cp.x<wt.x1-1){if(wetFloat>.05&&!car.fallen)discover('float');if(wetPaddle>.04&&pedal&&car.body.getLinearVelocity().x>.3)discover('paddle')}}}
function splash(){play(B.wh,0.5,0.7);const p=car.body.getWorldCenter(),wy=LEVELS[L].water.y;for(let i=0;i<26;i++)fx.push({x:p.x+(Math.random()-.5)*1.2,y:wy,vx:(Math.random()-.3)*3,vy:2+Math.random()*3,l:1,c:'rgba(120,190,240,.9)',r:.04+Math.random()*.04})}

function drive(){if(!car)return;const gr=GEARS[gear],n=car.wheels.length||1,on=pedal&&!car.fallen&&state==='ride';
for(const w of car.wheels){w.j.enableMotor(on);w.j.setMotorSpeed(-LEG.w*gr.k);w.j.setMaxMotorTorque(on?LEG.T/gr.k/n:0)}
if(on){const ww=car.wheels.length?Math.abs(car.wheels[0].b.getAngularVelocity()):LEG.w*gr.k;crank+=Math.min(LEG.w,ww/gr.k+.6)/60;
 if(crank-lastClick>Math.PI){lastClick=crank;play(B.clack,0.06,gear?1.2:0.8)}}}
function stepWorld(dt){if(!world)return;acc=Math.min(acc+dt,0.1);while(acc>=1/60){step1();acc-=1/60}}
function step1(){drive();water();world.step(1/60,8,3);simT+=1/60;watch()}

const wheelsTouch=()=>car.wheels.some(w=>{for(let c=w.b.getContactList();c;c=c.next)if(c.contact.isTouching())return true;return false});
function watch(){if(state!=='ride'||!car)return;const lv=LEVELS[L],p=car.body.getWorldCenter(),v=car.body.getLinearVelocity();
const ang=Math.abs(((car.rider.getAngle()%TAU)+TAU+Math.PI)%TAU-Math.PI);tipT=ang>1.25?tipT+1/60:0;if(tipT>.4&&!car.fallen)fall('flip');
if(!car.fallen&&p.x>=lv.goal){win();return}
if(car.fallen&&simT>ending){lose(car.fallen);return}
if(pedal&&v.x<.12&&!car.fallen){stuckT+=1/60;if(stuckT>2.2){stuckT=-3;stuck()}}else if(v.x>.3)stuckT=Math.max(0,stuckT-.02);
if(p.y<-14&&!car.fallen){car.fallen='sink';ending=simT+.5}
if(gear===0&&pedal&&v.x>.25&&car.body.getAngle()>.3&&wheelsTouch())discover('low');
// rolled over a ditch with a big wheel
for(const[,b]of lv.pits||[])if(p.x>b+.8&&p.x<b+2&&car.wheels.some(w=>w.r>.4))discover('big')}

function stuck(){if(car.fallen)return;const lv=LEVELS[L];let tip;
const inPit=(lv.pits||[]).some(([a,b])=>car.wheels.some(w=>{const q=w.b.getPosition();return q.x>a-.1&&q.x<b+.1&&q.y<gyAt(lv,a-.2)+w.r-.15}));
if(!car.wheels.length)tip=STUCK[0];
else if(!wheelsTouch()&&!inPit)tip=STUCK[1];
else if(inPit){tip=STUCK[2];discover('ditch')}
else if(gear===1&&car.body.getAngle()>.12){tip=STUCK[3];discover('fast')}
else tip=STUCK[4];
showHint(tip)}
const STUCK=['没有轮子，车走不动呀！回车间，在车底下装两个轮子。','轮子碰不到地，在空中白转！把轮子装在车的最下面。','掉进沟里了！试试大轮子，或者用快挡冲过去。','坡太陡，蹬不动了！试试换成轻松挡。','车卡住了！回车间改一改，或者换个挡试试。'];
function showHint(t){const h=$('#hint');h.textContent=t;h.hidden=false;say(t);clearTimeout(showHint.t);showHint.t=setTimeout(()=>h.hidden=true,5200)}

/* ---------- results ---------- */
const STAR=on=>`<svg viewBox="0 0 24 24"><path class="${on?'st1':'st0'}" d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>`;
const WHYBTN=k=>`<button class="why" data-why="${k}">💡 为什么？</button>`;
let back=null;
function win(){state='done';pedal=false;const lv=LEVELS[L],t=simT,st=[true,t<=lv.t,car.nParts<=lv.n];
const old=best[lv.id]||[false,false,false];best[lv.id]=old.map((x,i)=>x||st[i]);S.set('best',best);goalUI();
burst(W*.6,H*.35,120);play(B.chime,0.35,1.2);play(B.chime,0.3,1.5,0.15);play(B.fan,0.3);
const next=L+1<LEVELS.length;say(st.every(Boolean)?'太棒了！三颗星！':'信送到啦！');
back=()=>overlay(`<h2>信送到啦！</h2><div class="bigst">${st.map(STAR).join('')}</div>
<div class="goals"><div>${STAR(1)}把信送到邮筒</div><div>${STAR(st[1])}${lv.t} 秒内送到（这次 ${t.toFixed(1)} 秒）</div><div>${STAR(st[2])}最多用 ${lv.n} 个零件（这次 ${car.nParts} 个）</div></div>
<div class="bacts">${WHYBTN(lv.topic)}<button id="oShop">回车间改一改</button><button id="oAgain">再骑一次</button>${next?'<button class="bpri" id="oNext">下一关</button>':'<button class="bpri" id="oMap">选关</button>'}</div>`,()=>{
$('#oShop').onclick=toShop;$('#oAgain').onclick=ride;if(next)$('#oNext').onclick=()=>{L++;S.set('lv',L);toShop();intro()};else $('#oMap').onclick=levelMap});back()}
const LOSE={flip:['哎哟，翻车了！','车又高又短就容易翻。把车做得长一点、矮一点试试。','balance'],sink:['扑通！掉进水里啦！','铁会沉下去。想想，什么东西能在水上浮起来？','float']};
function lose(why){state='done';pedal=false;const[h,tip,topic]=LOSE[why]||LOSE.flip;say(h,tip);
back=()=>overlay(`<h2>${h}</h2><p>别着急，发明家都是这样一次次改出来的。</p><div class="tip"><svg viewBox="0 0 24 24" class="i"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>${tip}</div>
<div class="bacts">${WHYBTN(topic)}<button id="oAgain">再试一次</button><button class="bpri" id="oShop">回车间改一改</button></div>`,()=>{$('#oShop').onclick=toShop;$('#oAgain').onclick=ride});back()}
let ovAnim=null;
function overlay(h,wire){cancelAnimationFrame(ovAnim);$('#ovB').innerHTML=h;$('#ovB').classList.toggle('why',h.includes('data-whyc'));$('#ov').hidden=false;
$$('#ovB [data-why]').forEach(b=>b.onclick=()=>why(b.dataset.why));if(wire)wire()}
const closeOv=()=>{cancelAnimationFrame(ovAnim);$('#ov').hidden=true;hush()};

/* ---------- 为什么？ page ---------- */
function why(k){const w=WHY[k],ret=back;play(B.chime,0.2,1.1);say(w.say);
overlay(`<button class="x pan" id="wX" aria-label="关上"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h2>${w.t}</h2><canvas width="1120" height="560" data-whyc="${k}"></canvas>
<div class="say">${w.say}</div><div class="life"><b>生活里</b><span>${w.life}</span></div><div class="deep">${w.deep}</div>
<div class="bacts"><button id="wAgain">🔊 再听一遍</button><button class="bpri" id="wBack">知道了</button></div>`,()=>{
const done=()=>{hush();if(ret){back=ret;ret()}else closeOv()};$('#wX').onclick=done;$('#wBack').onclick=done;$('#wAgain').onclick=()=>say(w.say);
const c=$('#ovB canvas'),x=c.getContext('2d'),t0=performance.now();const loop=()=>{DIAG[k](x,(performance.now()-t0)/1000);ovAnim=requestAnimationFrame(loop)};loop()})}

/* little moving pictures, drawn on a 1120×560 canvas */
function lbl(x,t,px,py,size=34,col='#16171a',al='center'){x.fillStyle=col;x.font=`800 ${size}px ${FONT}`;x.textAlign=al;x.fillText(t,px,py)}
function cogShape(x,cx,cy,teeth,rot,col){const r=teeth*2.6,ri=r-9;x.fillStyle=col;x.beginPath();for(let i=0;i<teeth*2;i++){const a=rot+i*Math.PI/teeth,rr=i%2?ri:r;x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr)}x.closePath();x.fill();
x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,r*.35,0,TAU);x.fill();x.fillStyle=col;x.beginPath();x.arc(cx+Math.cos(rot)*r*.62,cy+Math.sin(rot)*r*.62,7,0,TAU);x.fill()}
function arrow(x,x0,y0,x1,y1,col,w=10){const a=Math.atan2(y1-y0,x1-x0),h=w*2.2;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(x0,y0);x.lineTo(x1-Math.cos(a)*h*.6,y1-Math.sin(a)*h*.6);x.stroke();
x.beginPath();x.moveTo(x1,y1);x.lineTo(x1-Math.cos(a-.5)*h,y1-Math.sin(a-.5)*h);x.lineTo(x1-Math.cos(a+.5)*h,y1-Math.sin(a+.5)*h);x.closePath();x.fill()}
function bg(x,c='#eef6fb'){x.setTransform(1,0,0,1,0,0);x.fillStyle=c;x.fillRect(0,0,1120,560)}
const DIAG={
gear(x,t){bg(x);const rot=t*1.6,turns=rot/TAU;for(const[i,G]of GEARS.entries()){const ox=i?560:0,fx=ox+150,rx=ox+390,cy=250,rf=G.f*2.6,rr=G.r*2.6;
 lbl(x,G.n,ox+280,60,36,i?'#e2412b':'#16171a');
 x.strokeStyle='#555';x.lineWidth=6;x.beginPath();x.moveTo(fx,cy-rf);x.lineTo(rx,cy-rr);x.moveTo(fx,cy+rf);x.lineTo(rx,cy+rr);x.stroke();
 cogShape(x,fx,cy,G.f,rot,'#5d636b');cogShape(x,rx,cy,G.r,rot*G.k,'#e2412b');
 lbl(x,`前 ${G.f} 齿`,fx,cy+rf+40,24,'#5b5e66');lbl(x,`后 ${G.r} 齿`,rx,cy+rr+40,24,'#5b5e66');
 lbl(x,`脚踩 ${Math.floor(turns)} 圈 → 轮子转 ${Math.floor(turns*G.k)} 圈`,ox+280,470,26);
 lbl(x,i?'走得快，蹬着费劲':'走得慢，力气大',ox+280,515,26,i?'#e2412b':'#2f9e5b')}},
wheel(x,t){bg(x);const run=Math.min(1,(t%5)/4);for(const[i,R]of[[0,46],[1,66]]){const y0=i?470:230,turn=run*TAU,dist=turn*R;
 x.fillStyle='#8cbf6a';x.fillRect(0,y0,1120,60);
 x.strokeStyle='#e2412b';x.lineWidth=5;x.setLineDash([10,8]);x.beginPath();x.moveTo(110,y0+20);x.lineTo(110+TAU*R,y0+20);x.stroke();x.setLineDash([]);
 x.save();x.translate(110+dist,y0-R);x.scale(R/.32,-(R/.32));drawWheel(x,-turn,.32);x.restore();
 lbl(x,i?'大轮子：转一圈，走得远':'小轮子：转一圈',150+TAU*R,y0-R+10,26,i?'#e2412b':'#16171a','left')}lbl(x,'同样转一圈，谁走得远？',560,60,32)},
balance(x,t){bg(x);const tilt=(Math.sin(t*1.3)*.5+.5)*.6;for(const[i,cfg]of[[0,{w:90,h:230,cog:150}],[1,{w:250,h:90,cog:50}]]){const ox=i?820:300,oy=440;
 x.fillStyle='#8cbf6a';x.fillRect(ox-220,oy,440,60);const pivot=ox+cfg.w/2;x.save();x.translate(pivot,oy);x.rotate(tilt);x.translate(-pivot,-oy);
 x.fillStyle='#8d96a1';x.fillRect(ox-cfg.w/2,oy-cfg.h-40,cfg.w,cfg.h);x.fillStyle='#222';x.beginPath();x.arc(ox-cfg.w/2+20,oy-20,20,0,TAU);x.arc(ox+cfg.w/2-20,oy-20,20,0,TAU);x.fill();x.restore();
 const dx=-cfg.w/2,dy=-40-cfg.cog,c=Math.cos(tilt),s=Math.sin(tilt),wx=pivot+dx*c-dy*s,wy=oy+dx*s+dy*c,out=wx>pivot;
 x.strokeStyle=out?'#e2412b':'#2f9e5b';x.lineWidth=4;x.setLineDash([8,6]);x.beginPath();x.moveTo(wx,wy);x.lineTo(wx,oy);x.stroke();x.setLineDash([]);
 x.fillStyle='#e2412b';x.beginPath();x.arc(wx,wy,14,0,TAU);x.fill();x.fillStyle='#16171a';x.beginPath();x.arc(pivot,oy,8,0,TAU);x.fill();
 lbl(x,out?'要翻了！':'很稳',ox,60,34,out?'#e2412b':'#2f9e5b');lbl(x,i?'又低又长':'又高又短',ox,100,26,'#5b5e66')}
 lbl(x,'红点是重心：红点跑到黑点（着地的轮子）外面，车就翻了',560,540,24,'#2a3a4a')},
float(x,t){bg(x);x.fillStyle='rgba(60,150,215,.35)';x.fillRect(0,200,1120,360);x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(0,200);x.lineTo(1120,200);x.stroke();
 const k=Math.min(1,(t%6)/2.5),y1=200+k*240;x.save();x.translate(280,y1);x.scale(160,-160);drawBlock(x);x.restore();
 arrow(x,280,y1,280,y1+120,'#16171a');arrow(x,240,y1,240,y1-70,'#2463d8',8);lbl(x,'铁架：重量比托力大，沉下去',280,70,28);
 const y2=190+Math.sin(t*2)*6;x.save();x.translate(760,y2);x.scale(160,-160);drawBlock(x);x.translate(.5,0);drawFloat(x);x.translate(-1,0);drawFloat(x);x.restore();
 arrow(x,760,y2,760,y2+120,'#16171a');arrow(x,680,y2+40,680,y2-90,'#2463d8',12);arrow(x,840,y2+40,840,y2-90,'#2463d8',12);lbl(x,'加上浮筒：托力和重量一样大，浮起来',760,70,28);
 lbl(x,'黑箭头：重量　　蓝箭头：水往上托',560,540,24,'#2a3a4a')},
paddle(x,t){bg(x);x.fillStyle='rgba(60,150,215,.4)';x.fillRect(0,300,1120,260);x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(0,300);x.lineTo(1120,300);x.stroke();
 const cx=500+((t*40)%200)-100;x.save();x.translate(cx,300);x.scale(300,-300);drawWheel(x,-t*4,.32);x.restore();
 for(let i=0;i<3;i++){const o=(t*120+i*60)%180;arrow(x,cx-20-o,400+i*28,cx-110-o,400+i*28,'#2463d8',7)}
 arrow(x,cx+60,170,cx+230,170,'#e2412b',12);lbl(x,'车往前',cx+145,140,28,'#e2412b');lbl(x,'水往后',cx-200,540,28,'#2463d8')}};

/* ---------- level map and the 发现册 ---------- */
function levelMap(){mode='shop';showUI();back=null;const nf=Object.keys(WHY).filter(topicSeen).length;
overlay(`<h2>造车送信</h2><p>在车间拼一辆车，骑出去把信送到邮筒。翻车了、沉了都没关系，回来改一改！</p>
<div class="lv">${LEVELS.map((lv,i)=>`<button data-l="${i}" ${unlocked(i)?'':'disabled'}><canvas width="380" height="180" data-m="${i}"></canvas><b>${i+1}. ${lv.name}</b><span class="ss">${(best[lv.id]||[0,0,0]).map(STAR).join('')}</span></button>`).join('')}</div>
<button class="bookbtn" id="bBook">📒 发现册 ${nf} / ${Object.keys(WHY).length}</button>`,()=>{
$$('#ovB canvas[data-m]').forEach(c=>miniMap(c,LEVELS[+c.dataset.m]));
$$('#ovB [data-l]').forEach(b=>b.onclick=()=>{L=+b.dataset.l;S.set('lv',L);closeOv();toShop();intro()});$('#bBook').onclick=book})}
const HINT={gear:'在陡坡上换换挡试试',wheel:'试试大轮子过小沟',balance:'把车搭得很高试试',float:'把车开进河里试试',paddle:'在水里蹬车试试'};
function book(){back=book;say('这是你的发现册。点一张卡片，看看为什么。');
overlay(`<button class="x pan" id="bkX" aria-label="关上"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h2>发现册</h2><p>骑车时发现过的事，点开看看为什么。还没发现的，去关卡里找找吧！</p>
<div class="cards">${Object.entries(WHY).map(([k,w])=>topicSeen(k)?`<button data-why="${k}"><b>💡 ${w.t}</b><span>${w.life}</span></button>`:`<button disabled><b>？？？</b><span>${HINT[k]}</span></button>`).join('')}</div>`,()=>{$('#bkX').onclick=()=>{hush();levelMap()}})}
function miniMap(cv2,lv){const c=cv2.getContext('2d'),w=cv2.width,h=cv2.height,x0=-4,x1=lv.goal+6,ys=lv.ground.map(p=>p[1]),y0=Math.min(-1,...ys)-.6,y1=Math.max(...ys)+2.6;
const X=x=>(x-x0)/(x1-x0)*w,Y=y=>h-(y-y0)/(y1-y0)*h;c.fillStyle='#cfe8f7';c.fillRect(0,0,w,h);
if(lv.water){c.fillStyle='#5aa9de';c.fillRect(X(lv.water.x0),Y(lv.water.y),X(lv.water.x1)-X(lv.water.x0),h)}
c.fillStyle='#8cbf6a';c.beginPath();c.moveTo(X(x0),h);lv.ground.forEach(([x,y])=>c.lineTo(X(x),Y(y)));c.lineTo(X(x1),h);c.fill();
const gy=gyAt(lv,lv.goal);c.fillStyle='#2f8a4a';c.fillRect(X(lv.goal)-7,Y(gy)-30,14,16);c.fillStyle='#555';c.fillRect(X(lv.goal)-1.5,Y(gy)-14,3,14)}
function gyAt(lv,x){const gp=lv.ground;for(let i=0;i<gp.length-1;i++){const[a,ay]=gp[i],[b,by]=gp[i+1];if(x>=a&&x<=b)return ay+(by-ay)*(x-a)/((b-a)||1)}return gp.at(-1)[1]}

/* ---------- 进阶 numbers ---------- */
function numsUI(){if(!isBig())return;const n=$('#nums');if(mode==='shop'){const st=designStats(),lv=LEVELS[L],mx=Math.max(st.m,st.vol,.01),bar=(v,c)=>`<i style="width:${Math.min(100,v/mx*100)}%;background:${c}"></i>`;
n.innerHTML=`<div class="row">零件<b>${st.n} 个（${lv.n} 个以内拿星）</b></div><div class="row">车重（连邮差）<b>${st.m.toFixed(2)} 份</b></div><div class="row">能挤开的水<b>${st.vol.toFixed(2)} 份</b></div>
<div class="vs">${bar(st.m,'#16171a')}${bar(st.vol,'#2463d8')}</div><div class="verdict">放进水里：${st.m?(st.ok?'能浮起来':'会沉下去'):'—'}</div><div class="row">红点 = 重心</div>`}
else if(car){const v=car.body.getLinearVelocity(),G=GEARS[gear],m=car.body.getMass()+car.wheels.reduce((s,w)=>s+w.b.getMass(),0)+car.rider.getMass();
n.innerHTML=`<div class="row">速度<b>${(Math.hypot(v.x,v.y)*3.6).toFixed(1)} 公里/时</b></div><div class="row">${G.n}<b>前 ${G.f} · 后 ${G.r} 齿</b></div><div class="row">脚踩 1 圈，轮子转<b>${G.k.toFixed(1)} 圈</b></div>
<div class="row">车身斜着<b>${Math.round(Math.abs(car.body.getAngle())*57.3)}°</b></div>${LEVELS[L].water?`<div class="row">水的托力 / 车重<b>${(wetLift*RHO).toFixed(2)} / ${m.toFixed(2)}</b></div>`:''}`}}

/* ---------- modes ---------- */
function goalUI(){const lv=LEVELS[L],st=best[lv.id]||[0,0,0];$('#goal').innerHTML=`${L+1}. ${lv.name}<small>${st.map(STAR).join('')}</small>`}
$('#goal').onclick=()=>{if(state==='ride')return;levelMap()};
function showUI(){$('#shop').hidden=mode!=='shop';$('#road').hidden=mode!=='road';$('#bBack').hidden=$('#bAgain').hidden=mode!=='road';goalUI();numsUI()}
function lvUI(){$$('.modes button').forEach(b=>{const on=b.dataset.l===profile.lv;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});$('#app').dataset.big=isBig()?1:0;numsUI()}
$$('.modes button').forEach(b=>b.onclick=()=>{audio();setLevel(b.dataset.l);play(B.chime,0.2,b.dataset.l==='big'?1.5:1.2);lvUI()});
addEventListener('pageshow',()=>{syncLevel();lvUI()});
function intro(){say(LEVELS[L].say)}
function toShop(){closeOv();mode='shop';state='';world=null;car=null;pedal=false;$('#bPedal').classList.remove('down');showUI()}
function ride(){closeOv();const conn=connected(design);
if(!design.flat().includes('seat')){showHint('先放一个骑手座，邮差要坐在上面！');tool='seat';trayUI();return}
const sr=design.findIndex(r=>r.includes('seat')),sc=design[sr].indexOf('seat');if(sr+1<ROWS&&design[sr+1][sc]){showHint('骑手头顶上不能放东西，给他留出位置！');return}
const loose=design.flat().filter(Boolean).length-conn.size;if(loose)toast(`有 ${loose} 个零件没连上，先放在车间里`);
mode='road';state='ride';simT=0;acc=0;stuckT=0;tipT=0;crank=0;lastClick=0;showUI();$('#hint').hidden=true;buildWorld();play(B.clack,0.2);say('按住红色按钮，蹬起来！')}
$('#bGo').onclick=()=>{audio();ride()};$('#bBack').onclick=()=>{hush();toShop()};$('#bAgain').onclick=()=>{hush();ride()};

const pb=$('#bPedal');const pd=on=>{if(on)audio();pedal=on&&state==='ride';pb.classList.toggle('down',pedal)};
pb.addEventListener('pointerdown',e=>{e.preventDefault();pb.setPointerCapture(e.pointerId);pd(true)});pb.addEventListener('pointerup',()=>pd(false));pb.addEventListener('pointercancel',()=>pd(false));pb.addEventListener('lostpointercapture',()=>pd(false));
addEventListener('keydown',e=>{if(mode!=='road')return;if(e.code==='Space'||e.code==='ArrowRight'){e.preventDefault();pd(true)}if(e.code==='ArrowUp'||e.code==='ArrowDown')setGear(gear?0:1)});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowRight')pd(false)});
function setGear(i){gear=i;$$('.gear button').forEach(b=>b.classList.toggle('on',+b.dataset.g===gear));play(B.clack,0.3,i?1.3:0.9)}
$$('.gear button').forEach(b=>b.onclick=()=>setGear(+b.dataset.g));
const cogSvg=(n,r)=>{let d='';for(let i=0;i<n;i++){const a=i*TAU/n,a2=a+TAU/n/2;d+=`${i?'L':'M'}${20+Math.cos(a)*r} ${20+Math.sin(a)*r}L${20+Math.cos(a2)*(r-3)} ${20+Math.sin(a2)*(r-3)}`}return`<path d="${d}Z" fill="currentColor"/><circle cx="20" cy="20" r="${r*.35}" fill="var(--pan)"/>`};
$('#gBig').innerHTML=cogSvg(22,18);$('#gSmall').innerHTML=cogSvg(10,9);

/* ---------- drawing the road ---------- */
function drawRoad(dt){const lv=LEVELS[L];if(car){const p=car.body.getWorldCenter();cam.x+=(p.x+1.5-cam.x)*.08;cam.y+=(p.y+.4-cam.y)*.06}
const ppm=clamp(Math.min(W/11,H/6.5),40,120);shake=Math.max(0,shake-dt);const sx0=(Math.random()-.5)*shake*16,sy0=(Math.random()-.5)*shake*16;
const X=x=>W/2+(x-cam.x)*ppm+sx0,Y=y=>H*.55-(y-cam.y)*ppm+sy0;
const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,css('--sky1'));sky.addColorStop(1,css('--sky2'));g.fillStyle=sky;g.fillRect(0,0,W,H);
g.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<5;i++){const cx=((i*397-cam.x*ppm*.15)%(W+300)+W+300)%(W+300)-150,cy=70+(i*37)%120;g.beginPath();g.ellipse(cx,cy,70,22,0,0,TAU);g.ellipse(cx+40,cy-12,50,20,0,0,TAU);g.fill()}
g.fillStyle='rgba(120,170,110,.35)';g.beginPath();g.moveTo(0,H);for(let sx=0;sx<=W+20;sx+=20){const wx=sx/ppm+cam.x*.4;g.lineTo(sx,H*.5-Math.sin(wx*.35)*30-Math.sin(wx*.13)*40)}g.lineTo(W,H);g.fill();
// mailbox
const gy=gyAt(lv,lv.goal);g.save();g.translate(X(lv.goal),Y(gy));g.scale(ppm,-ppm);g.fillStyle='#5b5e66';g.fillRect(-.04,0,.08,.9);g.fillStyle='#2f8a4a';g.beginPath();g.roundRect(-.26,.85,.52,.42,[.2,.2,.04,.04]);g.fill();
g.fillStyle='#1d5e31';g.fillRect(-.16,1.08,.32,.04);g.fillStyle='#e2412b';g.fillRect(.24,1.0,.03,.34);g.fillRect(.27,1.24,.16,.1);g.restore();
g.fillStyle='rgba(255,255,255,.8)';g.fillRect(X(-.1),Y(lv.ground[0][1])-2,ppm*.1,6);
// ground
const gp=lv.ground,last=gp.at(-1)[0];g.fillStyle=css('--grass');g.beginPath();g.moveTo(X(gp[0][0]),H+10);gp.forEach(([x,y])=>g.lineTo(X(x),Y(y)));g.lineTo(X(last),H+10);g.fill();
g.fillStyle='rgba(120,90,60,.28)';g.beginPath();g.moveTo(X(gp[0][0]),H+10);gp.forEach(([x,y])=>g.lineTo(X(x),Y(y-.35)));g.lineTo(X(last),H+10);g.fill();
g.strokeStyle='#6f9d4c';g.lineWidth=Math.max(3,ppm*.08);g.lineJoin='round';g.beginPath();gp.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.stroke();
// cart and rider
if(car){const b=car.body;
for(const w of car.wheels){const p=w.b.getPosition();g.save();g.translate(X(p.x),Y(p.y));g.scale(ppm,-ppm);drawWheel(g,w.b.getAngle(),w.r);g.restore()}
g.save();const bp=b.getPosition();g.translate(X(bp.x),Y(bp.y));g.scale(ppm,-ppm);g.rotate(b.getAngle());
for(const pt of car.parts){g.save();g.translate(pt.p.x,pt.p.y);drawPart(g,pt.k,crank);g.restore()}g.restore();
const r=car.rider,rp=r.getPosition();g.save();g.translate(X(rp.x),Y(rp.y));g.scale(ppm,-ppm);g.rotate(r.getAngle());g.translate(-.02,0);drawRider(g,car.weld?crank:1.2,!!car.fallen);g.restore()}
// water on top, so what is under it looks wet
const wt=lv.water;if(wt){const x0=X(wt.x0),x1=X(wt.x1),y=Y(wt.y),wave=sx=>y+Math.sin(sx*.05+now()*2)*3;g.fillStyle='rgba(60,150,215,.55)';g.beginPath();
for(let sx=x0;sx<=x1;sx+=8)g.lineTo(sx,Math.min(wave(sx),Y(gyAt(lv,(sx-W/2-sx0)/ppm+cam.x))));
for(let wx=wt.x1;wx>=wt.x0;wx-=.2)g.lineTo(X(wx),Y(Math.min(gyAt(lv,wx),wt.y)));g.closePath();g.fill()}
// splash drops
fx=fx.filter(p=>{p.vy-=GRAV*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.l-=dt;if(p.l<=0)return false;g.globalAlpha=Math.min(1,p.l*2);g.fillStyle=p.c;g.beginPath();g.arc(X(p.x),Y(p.y),p.r*ppm,0,TAU);g.fill();g.globalAlpha=1;return true});
// 进阶: the centre of gravity and the water pushing up
if(car&&isBig()){for(const[ax,ay,A]of wetArrows){const len=clamp(A*ppm*2.2,6,ppm*.9);arrowG(X(ax),Y(ay),X(ax),Y(ay)-len,'#2463d8',3)}
 let m=0,cx=0,cy=0;const add=bd=>{const mm=bd.getMass(),c=bd.getWorldCenter();m+=mm;cx+=c.x*mm;cy+=c.y*mm};add(car.body);car.wheels.forEach(w=>add(w.b));if(car.weld)add(car.rider);
 if(m){const px=X(cx/m),py=Y(cy/m);arrowG(px,py,px,py+ppm*.7,'#16171a',4);cog(px,py,ppm*.07,0)}}
if(car){const p=car.body.getWorldCenter().x;$('#pL').style.width=clamp(p/lv.goal*100,0,100)+'%';$('#pT').textContent=simT.toFixed(1)+' 秒';$('#pN').textContent=GEARS[gear].n}}
function arrowG(x0,y0,x1,y1,col,w){const a=Math.atan2(y1-y0,x1-x0),h=w*3;g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.beginPath();g.moveTo(x1+Math.cos(a)*h*.5,y1+Math.sin(a)*h*.5);g.lineTo(x1-Math.cos(a-.6)*h,y1-Math.sin(a-.6)*h);g.lineTo(x1-Math.cos(a+.6)*h,y1-Math.sin(a+.6)*h);g.closePath();g.fill()}

/* ---------- loop ---------- */
const now=()=>performance.now()/1000;let last=now(),numsT=0;
function frame(){const t=now(),dt=Math.min(.05,t-last);last=t;g.setTransform(DPR,0,0,DPR,0,0);
if(mode==='road'){if(world)stepWorld(dt);drawRoad(dt);numsT+=dt;if(numsT>.2){numsT=0;numsUI()}}else drawShop();
drawFx(dt);requestAnimationFrame(frame)}

const HELLO={m:'你好，我是云希。来造一辆车，去送信吧！',f:'你好，我是晓晓。来造一辆车，去送信吧！'};
soundPanel(HELLO);syncLevel();lvUI();
L=clamp(S.get('lv',0),0,LEVELS.length-1);if(!unlocked(L))L=0;showUI();levelMap();frame();
window.__build={lines:()=>[...Object.values(HELLO),...LEVELS.map(l=>l.say),...Object.values(FIND).map(f=>f[1]),...Object.values(WHY).map(w=>w.say),
'按住红色按钮，蹬起来！','太棒了！三颗星！','信送到啦！',...Object.values(LOSE).flatMap(l=>l.slice(0,2)),'先放一个骑手座，邮差要坐在上面！','骑手头顶上不能放东西，给他留出位置！','清空了！先放一个骑手座吧。','这是你的发现册。点一张卡片，看看为什么。',...STUCK],
state:()=>({m:car?car.body.getMass()+car.wheels.reduce((s,w)=>s+w.b.getMass(),0)+car.rider.getMass():0,mode,state,L,gear,simT,x:car?car.body.getWorldCenter().x:null,y:car?car.body.getWorldCenter().y:null,fallen:car?car.fallen:null,ang:car?car.body.getAngle():null}),
set:d=>{design=d;saveDesign();numsUI()},go:ride,pedal:pd,gear:setGear,level:i=>{L=i;toShop()},why,book,levelMap,
sim:(sec,ped=true)=>{pd(ped);pedal=ped;for(let i=0;i<sec*60&&state==='ride';i++)step1();return window.__build.state()}};
