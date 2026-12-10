// 手摇发电机 · a school lab dynamo: crank → belt → coil spinning between a horseshoe magnet → commutator or slip rings → meter, bulbs, fan
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {$,$$,TAU,clamp,modeOf,mod,ease,CNN,ICON,store as cstore,profile,B,mk,onAudio,ac,master,play,clack,say,hush,burst,celebrate,drawFx,toast,popovers,soundPanel,players,taskLine,crankDial,hsh,onTheme} from '../core/core.js';
import {v,mesh,stage,canvasTex,framer,freeBand,partsKit,tapper,freeCam,dragParts} from '../core/stage.js';
{
const root=document.documentElement,app=$('#app'),store=cstore('gen.');
/* ---------- the machine in numbers ---------- */
const H=0.125,G=5,K=0.2475,RA=2,RB=12,RF=15,PB=3,CK=(G*K)**2*0.5,TMAX=1.0,TF=0.012,J=0.006,KT=10,AUTO=TAU*1.25,IFS=1.2;
const C1=v(-0.27,0.215,0.075),R1=0.1,C2=v(0,H,0.075),R2=0.02,BX=[0.47,0.56,0.65],FXX=0.745,SWZ=0.08,YB=0.018;

/* ---------- words ---------- */
const INFO={
crank:['摇把','用手转动摇把，就是给发电机送去力气。灯里的电，就是从你的力气变来的。','摇把转得越快，发出的电越多。但开的灯越多，摇起来就越费劲：电不是凭空来的，是你的力气变的。'],
wheel:['大轮','大轮转一圈，皮带就带着小轮转好几圈，让线圈转得飞快。','大轮直径 20 厘米，小轮直径 4 厘米，所以大轮转 1 圈，小轮转 5 圈。和自行车的牙盘带飞轮，是一个道理。'],
belt:['皮带','皮带套在大轮和小轮上，把大轮的转动传给小轮。','皮带要绷紧，靠摩擦力带动小轮。如果太松，就会打滑，线圈就转不快了。'],
pulley:['小轮','小轮和线圈装在同一根轴上。小轮一转，线圈就跟着转。','小轮越小，线圈就转得越快。线圈每转一圈，电流就来回变化一次。'],
magnet:['磁铁','这是一块大磁铁。红色这头叫 N 极，蓝色这头叫 S 极。没有它，就发不出电。','两极之间有看不见的磁场。线圈在磁场里转动、切割磁感线，线圈里就产生了电。这叫电磁感应，是法拉第在 1831 年发现的。'],
coil:['线圈','铜线绕了很多很多圈。它在磁铁中间转动，电就在铜线里产生了。','线圈有 200 圈。圈数越多、转得越快、磁铁越强，产生的电压就越高。红色标记能帮你数它转了几圈。'],
comm:['换向器','两片半圆形的铜片。它让电流总往一个方向流，这叫直流电。','线圈每转半圈，里面的电流方向就要反一次。换向器正好在这时交换两个电刷的接头，所以外面的电流方向一直不变。'],
rings:['滑环','两个完整的铜环。用它的时候，电流一会儿往这边，一会儿往那边，这叫交流电。','家里插座里的电也是交流电，每秒钟来回变化 50 次，叫 50 赫兹。你摇的时候，大约每秒变化 6 次。'],
brush:['电刷','电刷轻轻压在转动的铜环上，把线圈里的电引出来。','电刷是用石墨做的，又导电又滑，转起来不会卡住，但用久了会磨损。拨“交流”“直流”，就是换用哪一对电刷。'],
meter:['电流表','电流表的指针告诉你：电有多大，往哪个方向流。','这是零点在中间的电流表：电流往一个方向，指针往右；反过来，指针往左。交流电让它左右摆动。'],
bulb:['灯泡','电流通过细细的灯丝，灯丝变得很烫，就发光了。','灯丝是钨做的，能热到 2500 度以上。这种小灯泡是 6 伏 3 瓦：电太多，灯丝就会烧断。三盏灯并排接着，叫并联。'],
fan:['小风扇','风扇里有个电动机。电动机和发电机很像，只是反过来：用电，变成转动。','电动机里也有磁铁和线圈。直流电让它一直往一个方向转；交流电变得太快，它只能抖。'],
wire:['导线','电沿着导线跑：从发电机跑到灯泡，再跑回来，形成一个圈，这叫电路。','导线里面是铜，外面包着塑料。电路断开任何一处，灯都会灭。小亮点表示电流流动的方向。']};
const T={
modeplay:'小发明家，出发！',modelearn:'懂模式：点一点零件，我来告诉你电是怎么来的。',modedeep:'大发明家：看看电压、电流和功率。',
lit:'灯亮了！这电是你自己摇出来的。',litDeep:'灯亮了！你手上的力气，变成了电，又变成了光。',faster:'摇得越快，灯就越亮。',
noLoad:'灯都关着呢。按下面的开关，把灯打开。',openDeep:'没有接通用电器，电路是断开的，没有电流，所以摇起来特别轻松。',
heavy:'开的灯越多，摇起来越费劲。因为每一盏灯，都要用你的力气。',stuck:'太费劲啦，摇不动！关掉几盏灯试试。',three:'三盏灯都亮啦！点亮更多的灯，需要更大的力气。',
tooBright:'太亮啦，小心！',blow:'啪！灯泡烧坏了：电太多，灯丝太烫，就断了。',blowHint:'点一下坏灯泡，换个新的。',fixed:'换上新灯泡啦！',
fanAC:'风扇只会抖？因为这是交流电：电流一会儿往这边，一会儿往那边。拨到直流试试。',fanGo:'风扇转起来啦！',fanRev:'反着摇，风扇也反着转！',
magOut:'磁铁拿走了。现在摇一摇，灯还会亮吗？',noMag:'没有磁铁，摇得再快也发不出电！',magIn:'磁铁放回来啦。',
ac:'交流电：电流一会儿往这边流，一会儿往那边流。慢慢摇，看电流表的指针。',dc:'直流电：换向器让电流总往一个方向流。',acS:'交流电',dcS:'直流电',
boomLearn:'点零件，听它是做什么的；也可以按住零件，拖回原来的位置。',boomPlay:'按住零件，把它拖回发光的位置，装好发电机！',dragHint:'按住零件，把它拖回去！',built:'装好啦！',broken:'零件还没装好，发不了电。',
cStart:'只摇一圈，看着线圈上的红色标记，数一数线圈转了几圈。',cMore:'和自行车的链条一样：大轮带小轮，小轮就转得更快。',
guessQ:'猜一猜：摇把转一圈，线圈会转几圈？',calcQ:'算一算：大轮直径 20 厘米，小轮直径 4 厘米。摇把转一圈，线圈转几圈？',
gRight:'猜对啦！',gNear:'很接近！',gOff:'没想到吧？原来是这样。',cRight:'算对啦！',cWrong:'没算对，再看看大轮和小轮的直径。',
fWrong:'不是它哦，再找找看。',fDone:'全都找到啦！你真厉害！',all:'十三个零件，你全都认识啦！',allTasks:'所有任务都完成啦！你是发电小能手！'};
const TASKS=[['light','点亮一盏灯'],['three','同时点亮三盏灯'],['fan','让风扇转起来'],['reverse','让风扇倒着转'],['nomag','拿走磁铁，再摇一摇'],['blow','摇得太快，烧坏一盏灯'],['build','拆开，再一个个装回去'],['guess','数一数：猜对一次'],['find','找一找：5 题全对'],['parts','认识全部 13 个零件']];
const SUB={play:'随便玩：摇一摇、开关灯、拆开 · 想知道为什么，点卡片上的问号',learn:'随便玩：摇一摇、开关灯、拆开 · 想知道为什么，点卡片上的问号',deep:'看原理：电压、电流和功率'};
const VOICES={m:'你好，我是云希，我来给你讲发电机。',f:'你好，我是晓晓，我来给你讲发电机。'};
const fPrompt=n=>`${n}在哪里？点一点它。`,fRight=n=>`对啦，这就是${n}！`,resLine=n=>`摇一圈，线圈转了${CNN[n]}圈！`;
const LNAME=['灯 1','灯 2','灯 3','风扇'];

/* ---------- stage ---------- */
const cv=$('#c'),ST=stage(cv,{box:0.85,sun:[0.9,2.6,1.6],far:6,minD:0.25,maxD:4});
const {R,scene,cam,ctl,sun,gridU}=ST;sun.target.position.set(0.18,0,0);gridU.uC.value.set(0.18,0);gridU.uR.value=1.6;
const rig=new THREE.Group();scene.add(rig);

/* ---------- materials ---------- */
function woodTex(base,dark,seed){return canvasTex(R,1024,256,(g,W,Hh)=>{g.fillStyle=base;g.fillRect(0,0,W,Hh);let sd=seed;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
for(let i=0;i<260;i++){const y=rnd()*Hh,a=0.03+rnd()*0.09,amp=1+rnd()*5,fr=0.002+rnd()*0.008,ph=rnd()*6;g.strokeStyle=`rgba(${dark},${a})`;g.lineWidth=0.5+rnd()*2.4;g.beginPath();
for(let x=0;x<=W;x+=8){const yy=y+Math.sin(x*fr+ph)*amp+Math.sin(x*fr*3.1+ph*2)*amp*0.3;x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}
for(let i=0;i<5;i++){const x=rnd()*W,y=rnd()*Hh;g.fillStyle=`rgba(${dark},0.10)`;g.beginPath();g.ellipse(x,y,14+rnd()*20,3+rnd()*3,0,0,TAU);g.fill()}})}
const M={
oak:new THREE.MeshStandardMaterial({map:woodTex('#c79a63','92,58,25',11),roughness:0.62}),
maple:new THREE.MeshStandardMaterial({map:woodTex('#dcc19b','120,82,40',29),roughness:0.6}),
knob:new THREE.MeshStandardMaterial({map:woodTex('#9b6a3c','60,32,12',5),roughness:0.45}),
enamel:new THREE.MeshPhysicalMaterial({color:0x2b2e33,metalness:0.4,roughness:0.35,clearcoat:1,clearcoatRoughness:0.1}),
alloy:new THREE.MeshStandardMaterial({color:0xd8dbe0,metalness:1,roughness:0.27}),
steel:new THREE.MeshStandardMaterial({color:0xb4b8be,metalness:1,roughness:0.33}),
copper:new THREE.MeshStandardMaterial({color:0xc8733e,metalness:1,roughness:0.3}),
brass:new THREE.MeshStandardMaterial({color:0xd2ab55,metalness:1,roughness:0.3}),
bake:new THREE.MeshStandardMaterial({color:0x1f2124,roughness:0.5}),
carbon:new THREE.MeshStandardMaterial({color:0x3a3b3e,roughness:0.85}),
rubber:new THREE.MeshStandardMaterial({color:0x1c1d20,roughness:0.85}),
porc:new THREE.MeshPhysicalMaterial({color:0xf3f1ea,roughness:0.25,clearcoat:0.6}),
red:new THREE.MeshPhysicalMaterial({color:0xc8302a,metalness:0.2,roughness:0.35,clearcoat:1,clearcoatRoughness:0.08}),
blue:new THREE.MeshPhysicalMaterial({color:0x2459c2,metalness:0.2,roughness:0.35,clearcoat:1,clearcoatRoughness:0.08}),
wireR:new THREE.MeshStandardMaterial({color:0xc62828,roughness:0.45}),
wireK:new THREE.MeshStandardMaterial({color:0x222326,roughness:0.45}),
tag:new THREE.MeshStandardMaterial({color:0xe2412b,roughness:0.4,emissive:0xe2412b,emissiveIntensity:0.15}),
blade:new THREE.MeshPhysicalMaterial({color:0xe2412b,roughness:0.3,clearcoat:0.5,side:THREE.DoubleSide})};
const zc=(r,h,m,seg=32)=>mesh(new THREE.CylinderGeometry(r,r,h,seg).rotateX(Math.PI/2),m);
const yc=(r,h,m,seg=32)=>mesh(new THREE.CylinderGeometry(r,r,h,seg),m);
const rbox=(w,h,d,r,m,p)=>mesh(new RoundedBoxGeometry(w,h,d,3,r),m,p);
function lathe(pts,m,seg=48){return mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg),m)}
function tubeAlong(pts,r,m,closed=false,seg){const c=new THREE.CatmullRomCurve3(pts,closed,'centripetal');return{c,o:mesh(new THREE.TubeGeometry(c,seg||Math.max(16,pts.length*12),r,8,closed),m)}}

/* ---------- the two boards and the stands (they stay put) ---------- */
const fixed=new THREE.Group();rig.add(fixed);
const base1=rbox(0.64,0.024,0.30,0.006,M.oak,v(-0.11,0.012,0)),base2=rbox(0.54,0.018,0.30,0.005,M.maple,v(0.54,0.009,0));
fixed.add(base1,base2);base1.receiveShadow=base2.receiveShadow=true;
for(const[x,z]of[[-0.41,-0.13],[-0.41,0.13],[0.18,-0.13],[0.18,0.13]])fixed.add(yc(0.006,0.003,M.brass,16).translateX(x).translateZ(z).translateY(0.0245));
// crank stand (A-frame behind the big wheel)
{const s=new THREE.Shape();s.moveTo(-0.055,0);s.lineTo(0.055,0);s.lineTo(0.02,C1.y-0.024);s.absarc(0,C1.y-0.024,0.02,0,Math.PI,false);s.lineTo(-0.055,0);
const h=new THREE.Path();h.absarc(0,0.07,0.018,0,TAU,true);s.holes.push(h);
const g=new THREE.ExtrudeGeometry(s,{depth:0.012,bevelEnabled:true,bevelThickness:0.002,bevelSize:0.002,bevelSegments:2,curveSegments:24});
const st=mesh(g,M.enamel,v(C1.x,0.024,0.034));fixed.add(st,zc(0.017,0.03,M.alloy).translateX(C1.x).translateY(C1.y).translateZ(0.045))}
// armature bearings (front and back)
for(const z of[0.045,-0.152]){const s=new THREE.Shape();s.moveTo(-0.03,0);s.lineTo(0.03,0);s.lineTo(0.016,H-0.024-0.002);s.absarc(0,H-0.024,0.016,0,Math.PI,false);s.lineTo(-0.03,0);
const g=new THREE.ExtrudeGeometry(s,{depth:0.008,bevelEnabled:true,bevelThickness:0.0015,bevelSize:0.0015,bevelSegments:2,curveSegments:20});fixed.add(mesh(g,M.alloy,v(0,0.024,z-0.004)),zc(0.011,0.014,M.steel).translateY(H).translateZ(z))}
// magnet seat
fixed.add(rbox(0.12,0.024,0.09,0.003,M.bake,v(0,0.036,-0.025)));
// shaft (stays: the coil, commutator and rings slide off it)
const shaft=zc(0.0045,0.27,M.steel,20);shaft.position.set(0,H,-0.03);fixed.add(shaft);
// terminals on the generator board
function post(col,p){const g=new THREE.Group();g.position.copy(p);g.add(yc(0.009,0.006,M.bake).translateY(0.003),yc(0.0028,0.022,M.brass,12).translateY(0.016),yc(0.008,0.011,col,20).translateY(0.022),yc(0.0085,0.002,col,20).translateY(0.017));return g}
const TP=v(0.165,0.024,-0.115),TN=v(0.165,0.024,-0.045);fixed.add(post(M.red,TP),post(M.bake,TN));
// meter posts and bus bars on the load board
const MP=v(0.318,YB,0.012),MN=v(0.372,YB,0.012);fixed.add(post(M.red,MP),post(M.bake,MN));
const ZR=-0.112,ZK=0.128,BX0=0.41,BX1=0.765;
for(const z of[ZR,ZK])fixed.add(rbox(BX1-BX0+0.012,0.003,0.008,0.001,M.brass,v((BX0+BX1)/2,YB+0.0015,z)));
fixed.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});

/* ---------- parts ---------- */
const PK=partsKit(rig,Object.fromEntries(Object.entries(INFO).map(([k,x])=>[k,x[0]])));
// big wheel: grooved rim, five spokes, hub
const wheelG=new THREE.Group(),wheelR=new THREE.Group();wheelG.position.copy(C1);wheelG.add(wheelR);
{const rim=lathe([[0.086,-0.008],[0.1,-0.008],[0.1,-0.0045],[0.094,0],[0.1,0.0045],[0.1,0.008],[0.086,0.008],[0.086,-0.008]],M.enamel,96);rim.rotation.x=Math.PI/2;wheelR.add(rim);
const sp=[];for(let k=0;k<5;k++){const a=k*TAU/5,g=new THREE.BoxGeometry(0.07,0.011,0.007);g.translate(0.052,0,0);g.rotateZ(a);sp.push(g)}
wheelR.add(mesh(mergeGeometries(sp),M.enamel),zc(0.021,0.02,M.enamel),zc(0.012,0.024,M.alloy),zc(0.006,0.075,M.steel).translateZ(0.002));
const dot=zc(0.006,0.002,M.alloy);dot.position.set(0,0.07,0.0085);wheelR.add(dot)}
PK.part('wheel',[[wheelG,[-0.03,0.07,0.15]]],v(0,0.11,0.01));
// crank arm and wooden knob
const crankG=new THREE.Group(),crankR=new THREE.Group();crankG.position.set(C1.x,C1.y,0.092);crankG.add(crankR);
{const s=new THREE.Shape();s.absarc(0,0,0.016,Math.PI,TAU,false);s.lineTo(0.01,0.078);s.absarc(0,0.078,0.01,0,Math.PI,false);s.lineTo(-0.016,0);
const g=new THREE.ExtrudeGeometry(s,{depth:0.007,bevelEnabled:true,bevelThickness:0.002,bevelSize:0.002,bevelSegments:2,curveSegments:20});g.translate(0,0,-0.0035);
crankR.add(mesh(g,M.alloy),zc(0.009,0.012,M.steel));const kn=zc(0.011,0.05,M.knob,24);kn.position.set(0,0.078,0.03);crankR.add(kn,mesh(new THREE.SphereGeometry(0.011,24,12,0,TAU,0,Math.PI/2).rotateX(Math.PI/2),M.knob,v(0,0.078,0.055)),zc(0.004,0.012,M.steel).translateY(0.078).translateZ(0.002))}
PK.part('crank',[[crankG,[0.0,0.03,0.2]]],v(0,0.1,0.06));
// small pulley on the armature shaft
const pulG=new THREE.Group(),pulR=new THREE.Group();pulG.position.copy(C2);pulG.add(pulR);
{const p=lathe([[0.0045,-0.008],[0.02,-0.008],[0.02,-0.0045],[0.0165,0],[0.02,0.0045],[0.02,0.008],[0.0045,0.008]],M.alloy,48);p.rotation.x=Math.PI/2;pulR.add(p,zc(0.009,0.022,M.alloy).translateZ(0.008));
const d=mesh(new THREE.CircleGeometry(0.003,16),M.tag,v(0,0.012,0.0082));pulR.add(d)}
PK.part('pulley',[[pulG,[0,-0.035,0.2]]],v(0,0.04,0.01));
// belt: open belt round both grooves, with faint marks so you can see it run
const beltPts=(()=>{const a=[C1.x,C1.y],b=[C2.x,C2.y],r1=0.095,r2=0.0175,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,c=(r1-r2)/L,s=Math.sqrt(1-c*c);
const n1=[ux*c-uy*s,uy*c+ux*s],n2=[ux*c+uy*s,uy*c-ux*s],an=x=>Math.atan2(x[1],x[0]),P=[];
// wrap the far side of each wheel, CCW from tangent 1 to tangent 2
const arc=(C,r,a0,a1,N)=>{let d=a1-a0;while(d<0)d+=TAU;for(let i=0;i<=N;i++){const t=a0+d*i/N;P.push(v(C[0]+r*Math.cos(t),C[1]+r*Math.sin(t),C1.z))}};
arc(b,r2,an(n2),an(n1),18);arc(a,r1,an(n1),an(n2),60);return P})();
const beltTex=canvasTex(R,128,8,(g,w,h)=>{g.fillStyle='#202125';g.fillRect(0,0,w,h);g.fillStyle='#4a4c52';g.fillRect(0,0,10,h)});beltTex.wrapS=THREE.RepeatWrapping;
const beltM=new THREE.MeshStandardMaterial({map:beltTex,roughness:0.8}),belt=tubeAlong(beltPts,0.0034,beltM,true,240),BELTL=belt.c.getLength();beltTex.repeat.set(Math.round(BELTL/0.03),1);
PK.part('belt',[[belt.o,[0,0.09,0.11]]],v(-0.13,0.2,C1.z));
// horseshoe magnet: red N half, blue S half, pole faces round the coil
const magG=new THREE.Group();
{const ro=0.078,ri=0.052,top=H+0.06,half=(sg)=>{const s=new THREE.Shape();s.moveTo(sg*ro,top);s.lineTo(sg*ro,H);s.absarc(0,H,ro,sg>0?0:Math.PI,-Math.PI/2,sg>0);s.lineTo(0,H-ri);s.absarc(0,H,ri,-Math.PI/2,sg>0?0:Math.PI,sg<0);s.lineTo(sg*ri,top);s.lineTo(sg*ro,top);return s};
for(const[sg,m,l]of[[-1,M.red,'N'],[1,M.blue,'S']]){const g=new THREE.ExtrudeGeometry(half(sg),{depth:0.08,bevelEnabled:true,bevelThickness:0.002,bevelSize:0.002,bevelSegments:2,curveSegments:32});g.translate(0,0,-0.065);magG.add(mesh(g,m));
const t=canvasTex(R,128,128,(c,w,h)=>{c.fillStyle='#fff';c.font='800 96px "PingFang SC","Noto Sans SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(l,w/2,h/2+4)});
const q=mesh(new THREE.PlaneGeometry(0.022,0.022),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),v(sg*0.065,top+0.0026,-0.025));q.rotation.x=-Math.PI/2;q.userData.noShadow=true;q.userData.noHL=true;magG.add(q)}}
const magP=PK.part('magnet',[[magG,[0,0.2,-0.02]]],v(-0.065,H+0.07,-0.025));
// the coil: copper winding on a rounded rectangle round the shaft, plus its red tag
const armG=new THREE.Group();armG.position.set(0,H,0);
{const rc=0.038,z0=-0.075,z1=0.025,cr=0.012,pts=[];const corner=(cy,cz,a0)=>{for(let i=0;i<=6;i++){const a=a0+i/6*Math.PI/2;pts.push(v(0,cy+cr*Math.cos(a),cz+cr*Math.sin(a)))}};
corner(rc-cr,z1-cr,0);corner(-rc+cr,z1-cr,Math.PI/2);corner(-rc+cr,z0+cr,Math.PI);corner(rc-cr,z0+cr,Math.PI*1.5);
const wt=canvasTex(R,64,16,(g,w,h)=>{g.fillStyle='#d68250';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){g.fillStyle='rgba(70,25,0,.55)';g.fillRect(x,0,1.6,h);g.fillStyle='rgba(255,220,180,.35)';g.fillRect(x+3,0,1.5,h)}});
wt.wrapS=THREE.RepeatWrapping;const cm=new THREE.MeshStandardMaterial({map:wt,metalness:0.85,roughness:0.35,color:0xffffff});
const c=new THREE.CatmullRomCurve3(pts,true,'catmullrom',0.1),tg=new THREE.TubeGeometry(c,160,0.0065,10,true);tg.scale(0.75,1,1);wt.repeat.set(Math.round(c.getLength()/0.0011/8),1);
armG.add(mesh(tg,cm));for(const z of[z0,z1])armG.add(rbox(0.016,0.022,0.012,0.003,M.bake,v(0,0,z)));
armG.add(rbox(0.012,0.006,0.016,0.002,M.tag,v(0,rc+0.006,(z0+z1)/2)))}
PK.part('coil',[[armG,[0,0.11,0.17]]],v(0,0.05,-0.025));
// commutator (split ring) and slip rings, on the back of the shaft
const commG=new THREE.Group(),ringsG=new THREE.Group();commG.position.set(0,H,-0.092);ringsG.position.set(0,H,-0.121);
{for(const a of[0,Math.PI]){const g=new THREE.CylinderGeometry(0.0115,0.0115,0.013,24,1,false,a+0.09,Math.PI-0.18);g.rotateX(Math.PI/2);commG.add(mesh(g,M.copper))}
commG.add(zc(0.009,0.015,M.bake,20));
for(const z of[0.009,-0.009])ringsG.add(zc(0.0115,0.008,M.brass,32).translateZ(z));ringsG.add(zc(0.009,0.03,M.bake,20))}
PK.part('comm',[[commG,[0,0.03,-0.14]]],v(0,0.026,0));
PK.part('rings',[[ringsG,[0,0.07,-0.2]]],v(0,0.026,0));
// brushes: one pair for the slip rings (AC), one pair top and bottom of the commutator (DC)
const brushG=new THREE.Group(),bAC=new THREE.Group(),bDC=new THREE.Group();brushG.add(bAC,bDC);
{const hy=0.082;brushG.add(rbox(0.02,hy-0.024,0.064,0.003,M.bake,v(0.054,(hy+0.024)/2,-0.11)));
for(const z of[-0.112,-0.13]){bAC.add(rbox(0.03,0.0015,0.006,0.0005,M.brass,v(0.031,H,z)),rbox(0.008,0.007,0.007,0.001,M.carbon,v(0.0155,H,z)),rbox(0.003,H-hy,0.006,0.0005,M.brass,v(0.046,(H+hy)/2,z)))}
for(const s of[1,-1]){const y=H+s*0.0205;bDC.add(rbox(0.05,0.0015,0.006,0.0005,M.brass,v(0.024,y,-0.092)),rbox(0.007,0.008,0.007,0.001,M.carbon,v(0,H+s*0.0155,-0.092)),rbox(0.003,y-hy,0.006,0.0005,M.brass,v(0.049,(y+hy)/2,-0.092)))}}
PK.part('brush',[[brushG,[0.09,0.06,-0.04]]],v(0.054,0.09,-0.11));
// center-zero meter
const meterG=new THREE.Group();meterG.position.set(0.345,YB,-0.055);
const needle=new THREE.Group();
{const body=rbox(0.11,0.12,0.05,0.008,M.bake,v(0,0.06,0));meterG.add(body);
const bez=new THREE.Shape();bez.moveTo(-0.048,-0.05);bez.lineTo(0.048,-0.05);bez.lineTo(0.048,0.05);bez.lineTo(-0.048,0.05);bez.lineTo(-0.048,-0.05);
const hole=new THREE.Path();hole.moveTo(-0.043,-0.045);hole.lineTo(-0.043,0.045);hole.lineTo(0.043,0.045);hole.lineTo(0.043,-0.045);hole.lineTo(-0.043,-0.045);bez.holes.push(hole);
meterG.add(mesh(new THREE.ExtrudeGeometry(bez,{depth:0.003,bevelEnabled:true,bevelThickness:0.001,bevelSize:0.001,bevelSegments:1}),M.alloy,v(0,0.062,0.025)));
const face=canvasTex(R,512,512,(g,w,h)=>{g.fillStyle='#f7f5ef';g.fillRect(0,0,w,h);const cx=256,cy=440,r=330;g.strokeStyle='#16171a';g.lineCap='round';
for(let i=-10;i<=10;i++){const a=-Math.PI/2+i*5*Math.PI/180,L=i%5===0?40:22;g.lineWidth=i%5===0?6:3;g.beginPath();g.moveTo(cx+r*Math.cos(a),cy+r*Math.sin(a));g.lineTo(cx+(r-L)*Math.cos(a),cy+(r-L)*Math.sin(a));g.stroke()}
g.lineWidth=4;g.beginPath();g.arc(cx,cy,r,-Math.PI/2-50*Math.PI/180,-Math.PI/2+50*Math.PI/180);g.stroke();
g.fillStyle='#16171a';g.font='700 40px "PingFang SC","Noto Sans SC",sans-serif';g.textAlign='center';g.textBaseline='middle';
[[-10,'1'],[-5,'0.5'],[0,'0'],[5,'0.5'],[10,'1']].forEach(([i,t])=>{const a=-Math.PI/2+i*5*Math.PI/180;g.fillText(t,cx+(r-80)*Math.cos(a),cy+(r-80)*Math.sin(a))});
g.font='800 56px "PingFang SC","Noto Sans SC",sans-serif';g.fillStyle='#2459c2';g.fillText('−',70,180);g.fillStyle='#c8302a';g.fillText('+',442,180);g.fillStyle='#16171a';g.font='800 46px "PingFang SC","Noto Sans SC",sans-serif';g.fillText('A',256,330);
g.font='600 30px "PingFang SC","Noto Sans SC",sans-serif';g.fillStyle='#5b5e66';g.fillText('电流表',256,385)});
const fm=mesh(new THREE.PlaneGeometry(0.086,0.09),new THREE.MeshStandardMaterial({map:face,roughness:0.6}),v(0,0.062,0.0255));fm.userData.noHL=false;meterG.add(fm);
// the pivot sits at the face's point (256,440)
needle.position.set(0,0.062+0.045-440/512*0.09,0.0268);
const ns=new THREE.Shape();ns.moveTo(-0.0012,0);ns.lineTo(0.0012,0);ns.lineTo(0.0004,0.056);ns.lineTo(-0.0004,0.056);ns.lineTo(-0.0012,0);
needle.add(mesh(new THREE.ShapeGeometry(ns),new THREE.MeshStandardMaterial({color:0x16171a,roughness:0.4})),zc(0.003,0.002,M.red,16));meterG.add(needle);
const glass=mesh(new THREE.PlaneGeometry(0.088,0.092),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.04,metalness:0,transparent:true,opacity:0.12,depthWrite:false}),v(0,0.062,0.029));glass.userData.noShadow=true;glass.userData.noPick=true;meterG.add(glass)}
PK.part('meter',[[meterG,[-0.04,0.11,-0.06]]],v(0,0.13,0));
// three bulbs in sockets (the sockets stay, the bulbs lift out)
const glowTex=canvasTex(R,128,128,(g,w,h)=>{const r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.25,'rgba(255,255,255,.55)');r.addColorStop(0.6,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)});
const bulbs=BX.map((x,i)=>{const sock=new THREE.Group();sock.position.set(x,YB,-0.055);sock.add(yc(0.017,0.007,M.porc).translateY(0.0035),yc(0.011,0.013,M.bake,24).translateY(0.0135));fixed.add(sock);sock.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});
const g=new THREE.Group();g.position.set(x,YB+0.02,-0.055);
const screw=lathe([[0.0001,-0.007],[0.0068,-0.007],...Array.from({length:7},(_,k)=>[k%2?0.0076:0.0068,-0.006+k*0.0016]),[0.0075,0.004],[0.0001,0.004]],M.brass,24);g.add(screw);
const gpts=[[0.0072,0.004],[0.0073,0.008],[0.0082,0.0115],...Array.from({length:19},(_,k)=>{const a=-1.05+k/18*(Math.PI/2+1.05);return[0.0165*Math.cos(a),0.028+0.0165*Math.sin(a)]}),[0.0001,0.0445]];
const glassM=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.04,metalness:0,transparent:true,opacity:0.22,depthWrite:false,side:THREE.DoubleSide,emissive:0x000000});
const gm=lathe(gpts,glassM,40);gm.userData.noShadow=true;g.add(gm);
const filM=new THREE.MeshStandardMaterial({color:0x3a3a3a,roughness:0.5,emissive:0x000000,emissiveIntensity:1,toneMapped:true});
const hp=[];for(let k=0;k<=60;k++){const t=k/60,a=t*TAU*7;hp.push(v(-0.004+0.008*t,0.028+0.0011*Math.cos(a),0.0011*Math.sin(a)))}
const fil=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp),120,0.00035,5),filM);fil.userData.noHL=true;fil.userData.noShadow=true;g.add(fil);
for(const s of[-1,1])g.add(mesh(new THREE.CylinderGeometry(0.0003,0.0003,0.022,4),M.steel,v(0.004*s,0.017,0)));
const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffc070,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));spr.position.set(0,0.028,0);spr.scale.setScalar(0.05);spr.userData.noPick=true;g.add(spr);
const L=new THREE.PointLight(0xffb060,0,0.9,2);L.position.set(0,0.03,0);g.add(L);
return{g,glassM,filM,fil,spr,L,T:0,over:0,blown:false,warn:false,i}});
const bulbP=PK.part('bulb',bulbs.map(b=>[b.g,[0,0.1,0.02]]),v(0,0.065,0),1);
// fan: motor can on a bracket, red three-blade propeller
const fanG=new THREE.Group(),prop=new THREE.Group();fanG.position.set(FXX,YB,-0.06);
const blur=mesh(new THREE.CircleGeometry(0.05,48),new THREE.MeshBasicMaterial({color:0xe2412b,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}),v(0,0.067,0.042));blur.userData.noShadow=true;blur.userData.noHL=true;blur.userData.noPick=true;
{fanG.add(rbox(0.032,0.05,0.004,0.0012,M.alloy,v(0,0.025,-0.012)),rbox(0.032,0.003,0.03,0.001,M.alloy,v(0,0.0015,-0.004)));
const can=zc(0.017,0.036,M.alloy,32);can.position.set(0,0.067,0.0);fanG.add(can,zc(0.0175,0.004,M.brass,32).translateY(0.067).translateZ(0.019),zc(0.0015,0.03,M.steel,8).translateY(0.067).translateZ(0.03));
for(const s of[-1,1])fanG.add(rbox(0.004,0.006,0.004,0.0005,M.brass,v(0.008*s,0.067,-0.02)));
prop.position.set(0,0.067,0.04);prop.add(zc(0.0065,0.01,M.blade,20));
const bs=new THREE.Shape();bs.moveTo(0,-0.006);bs.bezierCurveTo(0.02,-0.012,0.045,-0.011,0.048,0);bs.bezierCurveTo(0.045,0.011,0.02,0.012,0,0.006);bs.lineTo(0,-0.006);
for(let k=0;k<3;k++){const b=mesh(new THREE.ShapeGeometry(bs,16),M.blade);b.rotation.set(0.45,0,0);const h=new THREE.Group();h.rotation.z=k*TAU/3+Math.PI/2;h.add(b);prop.add(h)}
fanG.add(prop,blur)}
PK.part('fan',[[fanG,[0.06,0.1,-0.03]]],v(0,0.13,0.03));
// knife switches (one per bulb, one for the fan): tap to open or close
const sws=[...BX,FXX].map((x,k)=>{const g=new THREE.Group();g.position.set(x,YB,SWZ);
g.add(rbox(0.028,0.006,0.054,0.002,M.porc,v(0,0.003,0)));for(const z of[-0.019,0.019])for(const s of[-1,1])g.add(rbox(0.0015,0.012,0.008,0.0004,M.brass,v(0.0028*s,0.011,z)));
const piv=new THREE.Group();piv.position.set(0,0.014,-0.019);const bl=rbox(0.0026,0.006,0.046,0.0008,M.copper,v(0,0,0.02));const hd=mesh(new THREE.CapsuleGeometry(0.0045,0.012,6,12),M.bake,v(0,0.009,0.042));
piv.add(bl,hd);g.add(piv);g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.userData.sw=k}});fixed.add(g);return{g,piv,a:0}});
// wires: generator → meter → red bus → each branch → black bus → generator
const wires=[];
function wire(pts,m,cur,r=0.0026){const w=tubeAlong(pts,r,m);w.o.castShadow=true;const L=w.c.getLength(),N=120,tab=[];for(let i=0;i<=N;i++)tab.push(w.c.getPointAt(i/N));const x={o:w.o,L,tab,cur,ph:0};wires.push(x);return w.o}
function bar(a,b,cur){const N=2,tab=[a,b];const L=a.distanceTo(b);const x={o:null,L,tab:[a.clone(),b.clone()],cur,ph:0,lin:true};wires.push(x)}
const Y=0.0045,YB2=YB+0.0035,wireG=new THREE.Group();
const I={tot:0,b:[0,0,0],f:0};
const sumFrom=k=>{let s=0;for(let j=k;j<4;j++)s+=j<3?I.b[j]:I.f;return s};
wireG.add(
wire([v(0.064,0.03,-0.1),v(0.11,0.03,-0.106),v(TP.x,0.032,TP.z)],M.wireR,()=>I.tot),
wire([v(0.064,0.03,-0.126),v(0.12,0.028,-0.085),v(TN.x,0.032,TN.z)],M.wireK,()=>-I.tot),
wire([v(TP.x,0.035,TP.z),v(0.2,0.02,-0.1),v(0.235,Y,-0.06),v(0.262,Y,-0.02),v(0.285,YB2+0.002,0.0),v(MP.x,0.03,MP.z)],M.wireR,()=>I.tot),
wire([v(MN.x,0.03,MN.z),v(0.39,YB2,-0.03),v(BX0+0.005,YB2+0.002,ZR+0.01)],M.wireR,()=>I.tot),
wire([v(BX0+0.005,YB2+0.002,ZK),v(0.33,YB2,0.135),v(0.285,YB2,0.14),v(0.262,Y,0.12),v(0.232,Y,0.07),v(0.212,0.026,0.03),v(TN.x,0.035,TN.z)],M.wireK,()=>I.tot));
// branch wires
[...BX,FXX].forEach((x,k)=>{const c=()=>k<3?I.b[k]:I.f;
wireG.add(wire([v(x-0.012,YB2,ZR),v(x-0.014,YB2,-0.085),v(x-0.012,YB2,-0.07)],M.wireR,c,0.0018),
wire([v(x+0.012,YB2,-0.04),v(x+0.012,YB2,0.0),v(x+0.004,YB2+0.002,SWZ-0.024)],M.wireK,c,0.0018),
wire([v(x+0.004,YB2+0.002,SWZ+0.024),v(x+0.008,YB2,0.112),v(x+0.012,YB2,ZK)],M.wireK,c,0.0018))});
// bus bars carry what the branches further on still need
const TAPX=[...BX,FXX].map(x=>x-0.012);
bar(v(BX0+0.005,YB+0.004,ZR),v(TAPX[0],YB+0.004,ZR),()=>sumFrom(0));for(let k=0;k<3;k++)bar(v(TAPX[k],YB+0.004,ZR),v(TAPX[k+1],YB+0.004,ZR),()=>sumFrom(k+1));
for(let k=3;k>0;k--)bar(v(TAPX[k]+0.024,YB+0.004,ZK),v(TAPX[k-1]+0.024,YB+0.004,ZK),()=>sumFrom(k));bar(v(TAPX[0]+0.024,YB+0.004,ZK),v(BX0+0.005,YB+0.004,ZK),()=>sumFrom(0));
PK.part('wire',[[wireG,[0,0.05,0.04]]],v(0.25,0.03,0.0));
const NDOT=wires.reduce((s,w)=>s+Math.ceil(w.L/0.022),0);
const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(0.0034,10,8),new THREE.MeshBasicMaterial({color:0xffd23f,toneMapped:false}),NDOT);dots.frustumCulled=false;dots.userData.noPick=true;rig.add(dots);
const BYID=PK.BY;

/* ---------- state ---------- */
const S={mode:modeOf(),ac:store.get('ac',true),on:store.get('on',[true,false,false,false]),magOut:false};
if(!Array.isArray(S.on)||S.on.length!==4)S.on=[true,false,false,false];
let testW=null,th=0,w=0,tha=0,wa=0,wf=0,fingerAcc=0,holding=false,auto=false,effort=0,over=false,needLoad=0,tau=0,phi=0,phiV=0,wF=0,thF=0,magK=0,exploded=false,sel=null,count=null,find=null,cardT=0,intro=1.6,quietT=2.8,time=0,E=0,Vl=0;
const sm={V2:0,I2:0,P:0,Ph:0,wa:0};
const loadFound=()=>new Set(store.get('found'+profile.cur,[]));let found=loadFound();
const ev={lit:false,bright:false,three:false,heavy:false,stuckT:0,stuckAt:-99,noLoadT:0,noLoadAt:-99,magT:0,brokeAt:-99,fanACT:0,fanACsaid:false,acc:0};

/* ---------- sound: the whirr of the belt and coil ---------- */
let hum=null;
onAudio(a=>{B.pop=mk(0.25,t=>((Math.random()*2-1)*0.9*Math.exp(-t*40)+Math.sin(TAU*2400*t)*0.5*Math.exp(-t*90)));
const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o.frequency.value=60;f.type='lowpass';f.frequency.value=500;f.Q.value=0.7;g.gain.value=0;o.connect(f).connect(g).connect(master);o.start();hum={o,f,g}});

/* ---------- players, sound popover ---------- */
const KIT=players({id:'gen',tasks:TASKS,allTasks:T.allTasks,onPlayer:()=>{found=loadFound();if(sel)select(null);setMode(modeOf(),false)}});
const award=id=>KIT.award(id);
const voiceUI=soundPanel(VOICES);

/* ---------- switches & AC/DC ---------- */
const BULB='<svg class="i" viewBox="0 0 24 24"><path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7v.5h6V16c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/></svg>';
const FAN='<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.8"/><path d="M12 10.2C11 6 12.5 3 15.5 3.5c2.2.4 1.8 3.8-1.8 7M13.6 12.9c4 1.4 5.7 4.3 3.8 6.6-1.4 1.7-4.2-.3-5-4.2M10.4 12.9c-4 1.6-7.3.9-7.4-2-.1-2.2 3.3-2.5 5.7.4"/></svg>';
$('#lsw').innerHTML=LNAME.map((n,k)=>`<button data-l="${k}" aria-label="${n}的开关">${k<3?BULB:FAN}<span>${n}</span><i class="sw"></i></button>`).join('');
function loadsUI(){$$('[data-l]').forEach(b=>{const k=+b.dataset.l,bad=k<3&&bulbs[k].blown;b.classList.toggle('on',S.on[k]&&!bad);b.classList.toggle('bad',bad);b.querySelector('span').textContent=bad?'换灯泡':LNAME[k];b.setAttribute('aria-pressed',S.on[k])});
$$('[data-ac]').forEach(b=>b.classList.toggle('on',(b.dataset.ac==='1')===S.ac))}
function toggle(k){if(k<3&&bulbs[k].blown){fixBulb(k);return}S.on[k]=!S.on[k];store.set('on',S.on);clack();loadsUI()}
$('#lsw').addEventListener('click',e=>{const b=e.target.closest('button');if(b)toggle(+b.dataset.l)});
$$('[data-ac]').forEach(b=>b.onclick=()=>{const a=b.dataset.ac==='1';if(a===S.ac)return;S.ac=a;store.set('ac',a);clack();play(B.clack,0.2,0.7,0.12);loadsUI();say(S.mode==='play'?(a?T.acS:T.dcS):(a?T.ac:T.dc))});
function fixBulb(k){const b=bulbs[k];b.blown=false;b.T=0;b.over=0;b.warn=false;b.fil.visible=true;b.glassM.color.set(0xffffff);b.glassM.opacity=0.22;clack();loadsUI();say(T.fixed)}

/* ---------- selection & card ---------- */
function discover(p){if(found.has(p.id))return false;found.add(p.id);store.set('found'+profile.cur,[...found]);play(B.chime,0.18,1.2);if(found.size===PK.parts.length)setTimeout(()=>{celebrate();say(T.all,award('parts'))},2600);return true}
function select(p,speak=true){if(sel)PK.mark(sel,false);sel=p;if(!p){$('#card').hidden=true;return}PK.mark(p,true);const[n,a,b]=INFO[p.id],isNew=discover(p);
$('#cT').textContent=n;$('#cD').textContent=a;$('#cE').textContent=b;$('#cN').hidden=!isNew;$('#cN').textContent=`新发现 ${found.size}/${PK.parts.length}`;$('#card').hidden=false;cardT=S.mode==='play'?3:0;if(speak)speakSel()}
function speakSel(){if(!sel)return;say(INFO[sel.id][0])}
function explain(){if(!sel)return;const[n,a,b]=INFO[sel.id];cardT=0;say(n,S.mode==='deep'?b:a)}
$('#cX').onclick=()=>select(null);$('#cSay').onclick=explain;

/* ---------- camera ---------- */
const FULL={t:[0.19,0.1,0.0],d:[0.05,0.5,1],w:1.3,h:0.4},FULLP={t:[0.17,0.1,0.0],d:[0.95,0.9,1],w:0.95,h:0.62},BOOM={t:[0.19,0.17,0.0],d:[0.08,0.55,1],w:1.5,h:0.62},BOOMP={t:[0.17,0.17,0.0],d:[0.95,0.95,1],w:1.2,h:0.85};
const VIEWS={get full(){return cam.aspect<0.62?FULLP:FULL},near:{t:[0.01,0.125,-0.06],d:[0.8,0.75,-0.75],w:0.34,h:0.24},get boom(){return cam.aspect<0.62?BOOMP:BOOM},thumb:{t:[0.17,0.1,0.0],d:[-0.42,0.62,1],w:1.24,h:0.5}};
const free=()=>freeBand([$('.top'),$('#find'),$('#count')],[$('.loads'),$('.drive')],$('.tools'),[$('.tools')]);
const F=framer(cam,ctl,VIEWS,free);
freeCam(ctl,{center:()=>v(0,0.1,0),radius:0.7,reset:()=>F.go(F.view,0.7)});
$('#bView').onclick=()=>{F.go(F.view==='near'?(exploded?'boom':'full'):'near');viewUI()};
const viewUI=()=>$('#bView span').textContent=F.view==='near'?'全部':'近看';

/* ---------- take apart & put back ---------- */
const busy=()=>count&&(count.st==='prep'||count.st==='run');
let boomPlay=false;
function explode(on){if(busy())return;endCount();exploded=on;boomPlay=on;PK.parts.forEach(p=>DK.reset(p));PK.explode(on);PK.parts.forEach(p=>{if(!p.objs.some(x=>x.off.lengthSq()>0))p.home=true});$('#bExplode').classList.toggle('on',on);$('#bExplode span').textContent=on?'装好':'拆开';play(B.wh,0.35,on?1:0.8);F.go(on?'boom':'full',1.1);viewUI();
if(on&&!find)say(S.mode==='play'?T.boomPlay:T.boomLearn)}
$('#bExplode').onclick=()=>explode(!exploded);
// drag-to-assemble (see the bicycle): 进阶 builds in order
const DEPS={crank:['wheel'],belt:['wheel','pulley'],comm:['coil'],rings:['coil'],brush:['comm','rings'],bulb:['wire'],fan:['wire'],meter:['wire']};
const needLine=n=>`先装${n}！`;
const DK=dragParts(cv,cam,ctl,{scene:ST.scene,parts:()=>PK.parts,can:()=>exploded&&!find&&!busy(),radius:p=>p.objs[0].off.length()*(S.mode==='deep'?0.2:0.45),
need:p=>S.mode==='deep'?(DEPS[p.id]||[]).find(d=>!PK.BY[d].home)||null:null,onGrab:()=>{select(null);play(B.clack,0.15,1.4)},
onSnap:p=>install(p),onMiss:()=>play(B.bonk,0.18,1.3),onNeed:(p,m)=>{play(B.bonk,0.25);PK.flash(PK.BY[m],1200);say(needLine(INFO[m][0]))}});
function install(p){if(p.home)return;p.home=true;p.delay=0;clack();discover(p);say(INFO[p.id][0]);
if(PK.parts.every(q=>q.home)){exploded=false;$('#bExplode').classList.remove('on');$('#bExplode span').textContent='拆开';const al=boomPlay?award('build'):null;boomPlay=false;setTimeout(()=>{F.go('full');viewUI();celebrate();say(T.built,al)},700)}}
const allHome=()=>PK.parts.every(p=>p.home&&p.e<0.02);
// lift the magnet away / put it back
function setMag(out){S.magOut=out;$('#bMag').classList.toggle('on',out);$('#bMag span').textContent=out?'放回磁铁':'拿走磁铁';play(B.wh,0.3,out?1.1:0.85);say(out?T.magOut:T.magIn)}
$('#bMag').onclick=()=>{if(busy())return;setMag(!S.magOut)};

/* ---------- modes ---------- */
$$('.modes button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode,true));
function setMode(m,user){S.mode=m;app.dataset.mode=m;$('#sub').textContent=SUB[m];$$('.modes button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));if(sel)cardT=m==='play'?3:0;
if(user){requestAnimationFrame(()=>F.go(F.view,0.6));say(T['mode'+m])}}

/* ---------- count: how many turns of the coil for one turn of the crank? ---------- */
$('#bCount').onclick=()=>{if(busy()||count?.st==='guess')return;endFind();if(exploded)explode(false);if(S.magOut)setMag(false);select(null);
count={st:'guess',k:0,n:0};app.classList.add('counting');$('#count').hidden=false;$('#cNum').textContent='?';$('#cSub').textContent='';renderGuess();F.go('near',0.9);viewUI();say(S.mode==='deep'?T.calcQ:T.guessQ)};
function renderGuess(){const deep=S.mode==='deep',o=deep?[4,5,10,16]:[2,3,4,5,6];$('#cQ').textContent=deep?'大轮直径 20 厘米，小轮直径 4 厘米：摇把转 1 圈，线圈转几圈？':'猜一猜：摇把转 1 圈，线圈转几圈？';$('#cG').innerHTML=o.map(x=>`<button data-g="${x}">${x}</button>`).join('')}
$('#cG').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||count?.st!=='guess')return;const c=count;c.g=+b.dataset.g;$('#cG').innerHTML='';$('#cQ').textContent='摇把转 1 圈，线圈转几圈？';
$('#cSub').textContent=`你${S.mode==='deep'?'算':'猜'}的是 ${c.g} 圈`;const ph=tha-G*th,kk=Math.ceil((G*th+ph)/TAU+0.02);
Object.assign(c,{st:'prep',k:0,t0:th,t1:(kk*TAU-ph)/G,n:0,d:6.5});$('#cNum').textContent='0';say(T.cStart)});
$('#cXc').onclick=()=>{hush();endCount()};
function runCount(dt){const c=count;c.k+=dt;if(c.st==='guess')return null;
if(c.st==='prep'){const t=ease(clamp(c.k/1.2,0,1)),nt=c.t0+(c.t1-c.t0)*t;if(c.k>=2.6){c.st='run';c.k=0;c.ts=c.t1}return nt}
if(c.st==='run'){const p=clamp(c.k/c.d,0,1),nt=c.ts+TAU*p,n=Math.floor(p*G+1e-6);
if(n>c.n){c.n=n;const e=$('#cNum');e.textContent=n;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');say(CNN[n]+'圈！')}
if(p>=1){c.st='done';c.k=0;w=0;const deep=S.mode==='deep',d=Math.abs(c.g-G),ok=d<0.01,near=!deep&&d<=1;
$('#cSub').textContent=(deep?'20 ÷ 4 = 5 圈 · ':'')+`你${deep?'算':'猜'}的是 ${c.g} 圈 · `+(ok?(deep?'算对啦！':'猜对啦！'):near?'很接近！':'再想想');
const vl=deep?(ok?T.cRight:T.cWrong):(ok?T.gRight:near?T.gNear:T.gOff),al=ok?award('guess'):null;if(ok)play(B.chime,0.3);setTimeout(()=>say(resLine(G),vl,al,S.mode==='deep'?null:T.cMore),600)}return nt}
if(c.k>10)endCount();return null}
function endCount(){if(!count)return;count=null;app.classList.remove('counting');$('#count').hidden=true;F.go(exploded?'boom':'full',0.6);viewUI()}

/* ---------- find-it game ---------- */
const POOL={play:['crank','wheel','belt','magnet','coil','bulb','fan','meter'],learn:['crank','wheel','belt','pulley','magnet','coil','bulb','fan','meter','wire','brush'],deep:Object.keys(INFO)};
const STAR=ICON.STAR;
$('#bFind').onclick=()=>{if(find){endFind();return}if(busy())return;endCount();select(null);
find={list:[...POOL[S.mode]].sort(()=>Math.random()-0.5).slice(0,5),i:0,lock:false,miss:0};$('#find').hidden=false;$('#bFind').classList.add('on');app.classList.add('finding');askFind();F.go(F.view==='near'?'full':F.view,0.6);viewUI()};
const stars=()=>$('#fS').innerHTML=find.list.map((_,i)=>STAR.replace('<svg',`<svg class="${i<find.i?'on':''}"`)).join('');
function askFind(){const n=INFO[find.list[find.i]][0];$('#fQ').textContent=`${n}在哪里？`;stars();say(fPrompt(n))}
function guess(p,x,y){if(find.lock)return;const id=find.list[find.i];
if(p.id===id){find.lock=true;PK.flash(p,1600,()=>sel===p);play(B.chime,0.3);discover(p);if(x!=null)burst(x,y,40);say(fRight(INFO[id][0]));find.i++;stars();
setTimeout(()=>{if(!find)return;find.lock=false;if(find.i>=find.list.length){$('#fQ').textContent='全都找到啦！';celebrate();say(T.fDone,find.miss?null:award('find'));setTimeout(endFind,4200)}else askFind()},2000)}
else{find.miss++;PK.flash(p,700,()=>sel===p);play(B.bonk,0.3);say(INFO[p.id][0],T.fWrong)}}
function endFind(){if(!find)return;find=null;$('#find').hidden=true;$('#bFind').classList.remove('on');app.classList.remove('finding');F.go(F.view,0.6)}
$('#fX').onclick=endFind;$('#fSay').onclick=()=>find&&say(fPrompt(INFO[find.list[find.i]]?.[0]||''));

/* ---------- tapping the bench ---------- */
function tapPart(p,ev){if(find){guess(p,ev?.clientX,ev?.clientY);return}
if(exploded&&S.mode==='play'&&!p.home){PK.flash(p,900);say(T.dragHint);return}
if(p.id==='bulb'&&ev){const b=bulbs.find(b=>b.g===ev.obj);if(b&&b.blown){fixBulb(b.i);return}}
if(p!==sel)select(p);else speakSel()}
tapper(cv,cam,()=>[...PK.pick,...sws.map(s=>s.g)],(o,e)=>{if(!o){if(!find)select(null);return}
if(o.userData.sw!=null&&!find){toggle(o.userData.sw);return}
const p=o.userData.part;if(!p)return;let g=o;while(g.parent&&!bulbs.some(b=>b.g===g))g=g.parent;tapPart(p,{clientX:e.clientX,clientY:e.clientY,obj:g})});
for(const p of PK.parts)p.lb.onclick=()=>tapPart(p,null);

/* ---------- the crank dial ---------- */
const dial=$('#dial');
crankDial(dial,{begin:()=>{if(busy()||count?.st==='guess')return false;endCount();intro=0},hold:b=>{holding=b},delta:d=>{if(count)return;fingerAcc+=d},auto:b=>{auto=b;if(b)intro=0}});

/* ---------- physics: hand, belt, coil, circuit ---------- */
function circuit(){// load conductance from switches, intact bulbs and fan
let g=0;for(let k=0;k<3;k++)if(S.on[k]&&!bulbs[k].blown)g+=1/RB;if(S.on[3])g+=1/RF;return g}
const connected=()=>PK.BY.belt.home&&PK.BY.pulley.home&&PK.BY.wheel.home&&PK.BY.belt.e<0.05;
const live=()=>allHome()&&magK<0.15;
function physics(dt,driven){// driven: crank angle forced by the count experiment
const n=clamp(Math.ceil(Math.abs(wa)*dt/0.15)+1,1,24),h=dt/n,gl=circuit(),cpl=connected(),on=live(),Rl=gl>0?1/gl:Infinity;
const cl=cpl&&on&&gl>0?CK/(RA+Rl):0,eng=holding||auto;let wT=auto?AUTO:wf,needMax=0,tauAcc=0;
for(let s=0;s<n;s++){
if(driven!=null){const nt=th+(driven-th)*(s+1)/n;w=(nt-th)/h;th=nt;tau=cl*w}
else{const fr=Math.abs(w)>1e-3?Math.sign(w)*TF:0;
if(eng){const need=J*(wT-w)*KT+cl*w+(Math.abs(wT)>0.05||Math.abs(w)>0.05?Math.sign(wT||w)*TF:0);needMax=Math.max(needMax,Math.abs(need));tau=clamp(need,-TMAX,TMAX);w+=(tau-cl*w-fr)/J*h}
else{tau=0;const a=-(cl*w+fr)/J,nw=w+a*h;w=Math.sign(nw)!==Math.sign(w)&&Math.abs(w)>0?0:nw}
th+=w*h}
tauAcc+=Math.abs(tau)/n;
if(cpl){wa=G*w;tha+=wa*h}else{wa*=Math.exp(-1.5*h);tha+=wa*h}
// emf: slip rings give sin, the commutator flips every half turn
const sn=Math.sin(tha),e=on&&cpl?K*wa*(S.ac?sn:Math.abs(sn)):0;E=e;
const it=gl>0?e/(RA+Rl):0,V=it*(gl>0?Rl:0);Vl=V;I.tot=it;for(let k=0;k<3;k++)I.b[k]=S.on[k]&&!bulbs[k].blown?V/RB:0;I.f=S.on[3]?V/RF:0;
for(const b of bulbs){const pr=(b.blown?0:I.b[b.i]*I.b[b.i]*RB/PB);b.T+=(pr-b.T)*(1-Math.exp(-h/0.08));if(pr>2.0)b.over+=h;else b.over=Math.max(0,b.over-h*0.5)}
wF+=(330*I.f-2*wF)*h;if(Math.abs(I.f)<0.03&&Math.abs(wF)<2)wF*=Math.exp(-6*h);thF+=wF*h;
const tgt=clamp(it/IFS,-1.08,1.08);phiV+=(196*(tgt-phi)-2*0.5*14*phiV)*h;phi+=phiV*h;
for(const x of wires)x.ph+=x.cur()*h*0.2;
sm.V2+=(V*V-sm.V2)*(1-Math.exp(-h/0.4));sm.I2+=(it*it-sm.I2)*(1-Math.exp(-h/0.4));sm.P+=(V*it-sm.P)*(1-Math.exp(-h/0.4));sm.Ph+=(tau*w-sm.Ph)*(1-Math.exp(-h/0.4))}
sm.wa+=(Math.abs(wa)-sm.wa)*(1-Math.exp(-dt/0.3));
const req=eng&&driven==null?needMax/TMAX:driven!=null?Math.abs(tau)/TMAX:0;effort+=(clamp(req,0,1.2)-effort)*(1-Math.exp(-dt*5));over=eng&&driven==null&&needMax>TMAX*1.02;needLoad=gl}

/* ---------- events, hints and badges ---------- */
function events(dt){if(time<quietT)return;const mode=S.mode,turning=Math.abs(w)>4,gl=circuit(),brightest=Math.max(...bulbs.map(b=>b.blown?0:b.T));
for(const b of bulbs){if(!b.blown&&b.over>0.5)blow(b);else if(!b.blown&&!b.warn&&b.T>1.55&&ev.lit){b.warn=true;if(!ev.bright){ev.bright=true;say(T.tooBright)}}}
if(!ev.lit&&brightest>0.55){ev.lit=true;say(mode==='deep'?T.litDeep:T.lit,award('light'),mode==='learn'?T.faster:null)}
if(!ev.three&&bulbs.every(b=>!b.blown&&b.T>0.5)){ev.three=true;say(T.three,award('three'))}
if(!ev.heavy&&mode!=='play'&&effort>0.85&&gl>=2/RB-1e-6){ev.heavy=true;say(T.heavy)}
ev.stuckT=over?ev.stuckT+dt:0;if(ev.stuckT>1.2&&time-ev.stuckAt>12){ev.stuckAt=time;say(T.stuck)}
// cranking with every switch open
ev.noLoadT=turning&&gl===0&&live()&&connected()?ev.noLoadT+dt:0;if(ev.noLoadT>2.2&&time-ev.noLoadAt>25){ev.noLoadAt=time;say(mode==='deep'?T.openDeep:T.noLoad)}
// fan
if(wF>30&&!KIT.has('fan'))say(T.fanGo,award('fan'));
if(wF<-30&&!KIT.has('reverse'))say(T.fanRev,award('reverse'));
ev.fanACT=S.ac&&S.on[3]&&turning&&Math.abs(wF)<20&&live()?ev.fanACT+dt:0;if(ev.fanACT>2.5&&!ev.fanACsaid){ev.fanACsaid=true;say(T.fanAC)}
// magnet away
ev.magT=S.magOut&&magK>0.9&&turning?ev.magT+dt:0;if(ev.magT>1.5){ev.magT=-99;say(T.noMag,award('nomag'))}
if(!S.magOut&&ev.magT<0)ev.magT=0;
// taken apart
if(turning&&!allHome()&&time-ev.brokeAt>15&&!count){ev.brokeAt=time;say(T.broken)}}
function blow(b){b.blown=true;b.T=0;b.over=0;b.fil.visible=false;b.glassM.color.set(0x8f8a80);b.glassM.opacity=0.32;play(B.pop,0.5);b.g.getWorldPosition(wv).project(cam);burst((wv.x+1)/2*innerWidth,(1-wv.y)/2*innerHeight,25);loadsUI();say(T.blow,award('blow'),T.blowHint)}

/* ---------- draw ---------- */
const _m=new THREE.Matrix4(),_p=v(0,0,0),_s=v(1,1,1),_q=new THREE.Quaternion(),cA=new THREE.Color(),cB=new THREE.Color(),wv=v(0,0,0);
const COLD=new THREE.Color(1,0.22,0.03),WARM=new THREE.Color(1,0.72,0.42),HOT=new THREE.Color(1,0.93,0.82);
function draw(dt){
wheelR.rotation.z=-th;crankR.rotation.z=-th;pulR.rotation.z=-tha;armG.rotation.z=-tha;commG.rotation.z=-tha;ringsG.rotation.z=-tha;prop.rotation.z=-thF;
beltTex.offset.x=mod(th*R1/BELTL*beltTex.repeat.x,1);
// brushes: the pair in use presses on, the other lifts away
const kAC=S.ac?0:1;bAC.position.x+=((kAC*0.007)-bAC.position.x)*0.2;bDC.scale.y+=((S.ac?1.45:1)-bDC.scale.y)*0.2;bDC.position.y=H*(1-bDC.scale.y);
// meter needle
needle.rotation.z=-phi*50*Math.PI/180;
// magnet away: slide back and up
magK+=((S.magOut?1:0)-magK)*(1-Math.exp(-dt*4));const mk2=ease(clamp(magK,0,1));magP.extra.set(0,0.07*mk2,-0.26*mk2);
// bulbs
for(const b of bulbs){const t=b.blown?0:clamp(b.T,0,2.6),vis=1-Math.exp(-2.4*t);
if(t<1)cA.copy(COLD).lerp(WARM,Math.pow(t,0.6));else cA.copy(WARM).lerp(HOT,clamp((t-1)/1.2,0,1));
b.filM.emissive.copy(cA).multiplyScalar(0.15+9*vis*vis);b.glassM.emissive.copy(cA).multiplyScalar(0.55*vis*vis);
b.spr.material.color.copy(cA);b.spr.material.opacity=clamp(1.15*Math.pow(vis,1.3),0,1);b.spr.scale.setScalar(0.03+0.055*vis);b.L.color.copy(cA);b.L.intensity=0.3*vis*vis}
// fan blur
const fs=clamp(Math.abs(wF)/45,0,1);blur.material.opacity=0.28*fs;
// current dots
let n=0;for(const x of wires){const c=x.cur(),a=Math.abs(c),m=Math.ceil(x.L/0.022),sp=x.L/m;const show=a>0.012&&!exploded&&PK.BY.wire.e<0.02;const sc=show?clamp(a/0.12,0.35,1):0;
for(let i=0;i<m;i++){if(!sc){_s.setScalar(0);_m.compose(_p.set(0,-1,0),_q,_s);dots.setMatrixAt(n++,_m);continue}
const s=mod(i*sp+x.ph,x.L)/x.L;if(x.lin)_p.lerpVectors(x.tab[0],x.tab[1],s);else{const f=s*(x.tab.length-1),k=Math.min(Math.floor(f),x.tab.length-2);_p.lerpVectors(x.tab[k],x.tab[k+1],f-k)}
_s.setScalar(sc);_m.compose(_p,_q,_s);dots.setMatrixAt(n++,_m)}}
dots.instanceMatrix.needsUpdate=true;
// switches
sws.forEach((s,k)=>{s.a+=((S.on[k]?0:1)-s.a)*(1-Math.exp(-dt*14));s.piv.rotation.x=-1.05*s.a});
// meters & readouts
$('#mF').style.width=(clamp(effort,0,1)*100).toFixed(1)+'%';$('#bF').classList.toggle('over',over);
const pw=Math.max(0,sm.P);$('#mP').style.width=(clamp(pw/6,0,1)*100).toFixed(1)+'%';
$('#dArm').setAttribute('transform',`rotate(${(th*180/Math.PI).toFixed(1)})`);
if(count){$('#cProg').style.strokeDashoffset=(251.3*(1-clamp(count.st==='run'?count.k/count.d:count.st==='done'?1:0,0,1))).toFixed(1);$('#cArm').setAttribute('transform',`rotate(${(th*180/Math.PI).toFixed(1)})`)}
if(S.mode==='deep'){$('#tF').textContent=`你的手 ${Math.max(0,sm.Ph).toFixed(1)} 瓦`;$('#tP').textContent=`灯和风扇 ${pw.toFixed(1)} 瓦`;
const hz=sm.wa/TAU;$('#rd').innerHTML=`<span>线圈</span><b>${hz.toFixed(1)} 圈/秒</b><span>电压</span><b>${Math.sqrt(sm.V2).toFixed(1)} 伏</b><span>电流</span><b>${Math.sqrt(sm.I2).toFixed(2)} 安</b><span>${S.ac?'交流':'直流'}</span><b>${S.ac?(hz).toFixed(1)+' 赫兹':'方向不变'}</b>`}
else if(S.mode==='learn'){$('#tF').textContent=over?'太费劲啦！':'摇起来的力气';$('#tP').textContent='发出的电'}
// hum
if(hum&&ac){const sp=Math.abs(wa);hum.o.frequency.setTargetAtTime(28+sp*2.1,ac.currentTime,0.05);hum.g.gain.setTargetAtTime(profile.sound?Math.min(1,sp/40)*0.045:0,ac.currentTime,0.08)}}

/* ---------- resize & theme ---------- */
function resize(){const W=innerWidth,Hh=innerHeight;R.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix();F.snap()}
addEventListener('resize',resize);onTheme(ST.theme);

/* ---------- loop ---------- */
const clock=new THREE.Clock();let first=true;
function frame(){const dt=Math.min(clock.getDelta(),0.05);time+=dt;
wf+=((testW??fingerAcc/Math.max(dt,1e-3))-wf)*(1-Math.exp(-dt*10));fingerAcc=0;
if(intro>0){intro-=dt;auto=intro>0&&!holding}
const driven=count?runCount(dt):null;physics(dt,driven);events(dt);
PK.update(dt,time);DK.update(dt);draw(dt);F.update(dt);ctl.update();
if(sel&&cardT>0){cardT-=dt;if(cardT<=0)select(null)}
R.render(scene,cam);drawFx(dt);PK.labels(cam,!find&&S.mode!=='play');
if(first){first=false;$('#load').classList.add('done');clearTimeout(window.__lt)}
requestAnimationFrame(frame)}

function allLines(){const L=[...Object.values(T),...Object.values(VOICES)];for(const k in INFO){const[n,a,b]=INFO[k];L.push(n,a,b,fPrompt(n),fRight(n),needLine(n))}
for(let i=1;i<=G;i++)L.push(CNN[i]+'圈！');L.push(resLine(G));TASKS.forEach(t=>L.push(taskLine(t[1])));return[...new Set(L)]}
window.__gen={lines:allLines,pick:(x,y)=>DK.pick(x,y),grip:(id,h)=>DK.grip(PK.parts.find(q=>q.id===id),h),home:()=>PK.parts.filter(q=>q.home).map(q=>q.id),hash:hsh,pt:id=>PK.screen(id,cam),
sw:k=>{const p=sws[k].g.getWorldPosition(wv).project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]},
set:o=>{intro=0;if(o.auto!=null)auto=o.auto;if(o.finger!==undefined){testW=o.finger;holding=o.finger!=null}},view:n=>{F.go(n,0.01)},labels:()=>PK.parts.map(p=>[p.id,p.e.toFixed(2),p.lb.className,p.lb.style.transform]),
state:()=>({w,wa,th,tha,E,V:Vl,I:I.tot,phi,wF,effort,over,b:bulbs.map(b=>+b.T.toFixed(2)),blown:bulbs.map(b=>b.blown),on:S.on,ac:S.ac,mag:S.magOut,exploded,home:PK.parts.filter(p=>p.home).length,count:count&&count.st,find:!!find,found:found.size,cur:profile.cur,pl:KIT.P,view:F.view})};
function start(d){if(d&&typeof d==='object'){if(['play','deep'].includes(d.mode))S.mode=d.mode;if(typeof d.ac==='boolean')S.ac=d.ac}
setMode(S.mode,false);loadsUI();voiceUI();KIT.plUI();resize();requestAnimationFrame(frame)}
window.claude?.hot?.snapshot?.(()=>({mode:S.mode,ac:S.ac}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
