// 潜水艇 · a model submarine in a glass tank: a syringe on the bench pulls air out of its ballast tank (water floods in, it sinks)
// or pushes air back (water is driven out through the flood holes, it rises). Cargo makes it heavier; salt makes the water denser.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {$,$$,TAU,clamp,modeOf,ease,ICON,store as cstore,profile,B,mk,onAudio,ac,master,play,clack,say,hush,burst,celebrate,drawFx,soundPanel,players,taskLine,hsh,onTheme} from '../core/core.js';
import {v,mesh,stage,canvasTex,framer,freeBand,partsKit,tapper,freeCam,dragParts} from '../core/stage.js';
{
const app=$('#app'),store=cstore('sub.');
/* ---------- the model in numbers (grams, millilitres, metres) ---------- */
// hull displaces 1000 mL; empty it weighs 876 g; the ballast tank holds 160 mL; each brass cargo block is 50 g and 6 mL
const R0=0.034,SX=-0.05,WS=0.40,FY=0.058,YMIN=FY+R0+0.003,CAP=160,M0=876,MC=50,VCG=6,VH=1000,P0=101.325,SEA=1.025,LY=0.66;
const TX=0.39,TZ=0.14,TOP=0.45,GB=0.04,SYR=v(0.56,0.062,0.075),JAR=v(0.6,0.024,-0.1),TRAY=v(-0.53,0.024,0.05);
const segF=u=>{u=clamp(u,0,1);const a=2*Math.acos(1-2*u);return(a-Math.sin(a))/TAU};// share of a circle's area below a line at height u (0..1)
const segU=f=>{if(f<=0)return 0;if(f>=1)return 1;let a=0,b=1;for(let i=0;i<22;i++){const m=(a+b)/2;segF(m)<f?a=m:b=m}return(a+b)/2};

/* ---------- words ---------- */
const INFO={
hull:['船体','潜水艇的外壳，又长又圆，像一根雪茄。这种形状在水里走起来阻力小。','真的潜水艇有两层壳：里面的耐压壳能顶住深海巨大的水压，外面是一层薄壳。水舱就夹在两层壳中间。'],
tank:['压载水舱','中间透明的这一段是水舱。往里灌水，潜水艇变重，就往下沉；把水挤出去，它变轻，就浮上来。','水舱能装 160 毫升水。潜水艇的大小不变，排开的水就不变，浮力也不变；它是靠改变自己的重量来沉浮的。'],
holes:['进水孔','水舱下面的一排小孔。水就是从这里进出水舱的。','小孔开在水舱的下半边：空气轻，总在上面；水重，在下面。推注射器，空气把水从小孔挤出去；拉注射器，水就从小孔流进来。'],
sail:['指挥塔','潜水艇背上高高的这一块叫指挥塔。浮在水面的时候，人从这里进出、往外看。','指挥塔里面会灌满水，所以它不产生浮力。潜望镜和天线都装在指挥塔上。'],
planes:['水平舵','这几片小翅膀叫水平舵，能让潜水艇抬头或者低头。','潜水艇往前开的时候，水平舵像飞机的机翼，让它斜着往上或往下走。这个模型没有发动机，所以主要靠水舱沉浮。'],
rudder:['方向舵','尾巴上竖着的这片叫方向舵，管往左转还是往右转。','方向舵偏向一边，水流就把尾巴推向另一边，船头就转过去了。轮船和飞机也是这样转弯的。'],
prop:['螺旋桨','螺旋桨转起来，推着潜水艇往前走。','它有七片弯弯的桨叶。潜水艇的螺旋桨叶片多、转得慢，声音小，不容易被别人听见。'],
tube:['软管','这根细管子把注射器和水舱连起来，空气在里面来回走。','真的潜水艇没有管子连到岸上。它带着装满压缩空气的气瓶，要上浮的时候，就用高压空气把水舱里的水吹出去。'],
syringe:['注射器','往外拉，水舱里的空气被吸走，水就流进去了；往里推，空气又把水挤出去。','注射器能装 160 毫升空气，正好和水舱一样大：全部推进去，水舱里全是空气；全部拉出来，水舱就灌满了水。'],
cargo:['货物','三块小铜块，每块重 50 克。装上它们，潜水艇就变重了。','每块铜块重 50 克，体积大约 6 毫升，所以放进水里，它只让潜水艇重了大约 44 克。装得太多，水舱里全是空气也浮不起来。'],
salt:['盐','这是一瓶盐。把盐倒进水里，淡水就变成了海水。','海水里溶着盐，每毫升大约重 1.025 克，比淡水重一点。同样大的东西，在海水里受到的浮力更大，所以人在海里更容易浮起来。'],
glass:['水箱','装满水的玻璃水箱，潜水艇就在里面上上下下。玻璃上的尺子能量出它潜了多深。','水越深，压力越大：每往下 10 厘米，水压大约增加 1 千帕。在真的深海里，每往下 10 米，就多压上一个大气压。']};
const T={
modeplay:'小发明家，出发！',modelearn:'懂模式：点一点零件，我来告诉你潜水艇是怎么沉浮的。',modedeep:'大发明家：看看重力、浮力和水压。',
sinkStart:'水流进水舱，潜水艇变重了，往下沉！',sinkPlay:'往下沉啦！',bottom:'咚！沉到水底啦。',bottomDeep:'重力比浮力大，它就一直往下沉，直到碰到水底。',
rise:'浮上来啦！把水挤出去，潜水艇变轻了。',risePlay:'浮上来啦！',
hover:'停住啦！浮力和重力一样大，潜水艇就停在水中间。真的潜水艇就是这样悬停的。',
compress:'越往下，水压越大，水舱里的空气被压小，水就又多进来一点。所以潜水艇会越沉越快，要一直小心地调。',
bubble:'咕噜咕噜！水舱里的水都挤出去了，多出来的空气变成了泡泡。',
cargoOn:'装上货物，潜水艇就变重了。',cargo2:'装着两个货物，也浮在水面上！',heavy:'太重啦！水舱里全是空气，也浮不起来。拿掉一个货物，或者往水里加点盐试试。',
seaS:'加盐！淡水变成了海水。',seaL:'加了盐，淡水变成了海水。海水更重，浮力也更大。',freshS:'换回了淡水。',seaFloat:'海水的浮力更大，三个货物也能浮起来！',
boomLearn:'先把潜水艇从水里拿出来。点零件，听它是做什么的；也可以按住零件，拖回原来的位置。',boomPlay:'先把潜水艇从水里拿出来。按住零件，把它拖回发光的位置！',dragHint:'按住零件，把它拖回去！',built:'装好啦！放回水里。',
guessQ:'潜水艇装了三个货物，沉在水底。猜一猜：往水里加盐，它会怎么样？',calcQ:'算一算：潜水艇和货物一共重 1026 克，排开 1018 毫升水。海水每毫升重 1.025 克，浮力是多少？',
gPour:'我们来加盐，看看会怎样。',res:'它浮上来了！海水比淡水重，同样大的潜水艇，在海水里受到的浮力更大。',resDeep:'1018 乘以 1.025，大约是 1043 克，比 1026 克大，所以浮上来了。',
gRight:'猜对啦！',gOff:'没想到吧？',cRight:'算对啦！',cWrong:'没算对，再想想。',
fWrong:'不是它哦，再找找看。',fDone:'全都找到啦！你真厉害！',all:'十二个零件，你全都认识啦！',allTasks:'所有任务都完成啦！你是潜水小能手！'};
const TASKS=[['sink','沉到水底'],['rise','从水底浮上来'],['hover','停在水中间 3 秒'],['bubble','推到底，吹出泡泡'],['cargo','装 2 个货物，还浮在水面'],['heavy','装 3 个货物，发现浮不起来'],['sea','在海水里，把 3 个货物浮起来'],['guess','猜一猜：猜对一次'],['find','找一找：5 题全对'],['parts','认识全部 12 个零件']];
const SUB={play:'随便玩：拉一拉、推一推、装货物 · 想知道为什么，点卡片上的问号',learn:'随便玩：拉一拉、推一推、装货物 · 想知道为什么，点卡片上的问号',deep:'看原理：重力、浮力和水压'};
const VOICES={m:'你好，我是云希，我来给你讲潜水艇。',f:'你好，我是晓晓，我来给你讲潜水艇。'};
const fPrompt=n=>`${n}在哪里？点一点它。`,fRight=n=>`对啦，这就是${n}！`;
const GOPT={play:[['还是沉在水底',false],['浮上来',true],['沉得更深',false]],deep:[['1000 克',false],['1018 克',false],['1043 克',true],['1060 克',false]]};

/* ---------- stage ---------- */
const cv=$('#c'),ST=stage(cv,{box:0.95,sun:[0.55,2.8,1.5],far:6,minD:0.2,maxD:4});
const {R,scene,cam,ctl,sun,gridU}=ST;R.localClippingEnabled=true;sun.target.position.set(0.05,0,0);gridU.uC.value.set(0.05,0);gridU.uR.value=1.7;
const rig=new THREE.Group();scene.add(rig);

/* ---------- materials ---------- */
function woodTex(base,dark,seed){return canvasTex(R,1024,256,(g,W,Hh)=>{g.fillStyle=base;g.fillRect(0,0,W,Hh);let sd=seed;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
for(let i=0;i<260;i++){const y=rnd()*Hh,a=0.03+rnd()*0.09,amp=1+rnd()*5,fr=0.002+rnd()*0.008,ph=rnd()*6;g.strokeStyle=`rgba(${dark},${a})`;g.lineWidth=0.5+rnd()*2.4;g.beginPath();
for(let x=0;x<=W;x+=8){const yy=y+Math.sin(x*fr+ph)*amp+Math.sin(x*fr*3.1+ph*2)*amp*0.3;x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}})}
const M={
oak:new THREE.MeshStandardMaterial({map:woodTex('#c79a63','92,58,25',11),roughness:0.62}),
maple:new THREE.MeshStandardMaterial({map:woodTex('#dcc19b','120,82,40',29),roughness:0.6}),
steel:new THREE.MeshStandardMaterial({color:0xb4b8be,metalness:1,roughness:0.33}),
brass:new THREE.MeshStandardMaterial({color:0xd2ab55,metalness:1,roughness:0.3}),
black:new THREE.MeshStandardMaterial({color:0x1d1e21,roughness:0.55}),
rubber:new THREE.MeshStandardMaterial({color:0x1c1d20,roughness:0.8}),
dark:new THREE.MeshStandardMaterial({color:0x34373d,roughness:0.6}),
sail:new THREE.MeshPhysicalMaterial({color:0x2a2d33,roughness:0.5,metalness:0.15,clearcoat:0.5,clearcoatRoughness:0.3}),
hull:new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:0.5,metalness:0.15,clearcoat:0.5,clearcoatRoughness:0.3}),
prop:new THREE.MeshPhysicalMaterial({color:0xc89a4a,metalness:1,roughness:0.25,side:THREE.DoubleSide}),
white:new THREE.MeshStandardMaterial({color:0xf1f0ec,roughness:0.5}),
salt:new THREE.MeshStandardMaterial({color:0xf6f6f3,roughness:1}),
acr:new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.06,metalness:0,transparent:true,opacity:0.2,depthWrite:false,side:THREE.DoubleSide}),
pp:new THREE.MeshPhysicalMaterial({color:0xf4f8fa,roughness:0.15,metalness:0,transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide}),
glass:new THREE.MeshPhysicalMaterial({color:0xe6f3f0,roughness:0.03,metalness:0,transparent:true,opacity:0.1,depthWrite:false,side:THREE.DoubleSide}),
edge:new THREE.MeshPhysicalMaterial({color:0x8fc5b0,roughness:0.1,transparent:true,opacity:0.55,depthWrite:false}),
sil:new THREE.MeshPhysicalMaterial({color:0xdcebf2,roughness:0.15,transparent:true,opacity:0.72,depthWrite:false})};
const xc=(r,h,m,seg=32)=>mesh(new THREE.CylinderGeometry(r,r,h,seg).rotateZ(Math.PI/2),m);
const yc=(r,h,m,seg=32)=>mesh(new THREE.CylinderGeometry(r,r,h,seg),m);
const rbox=(w,h,d,r,m,p)=>mesh(new RoundedBoxGeometry(w,h,d,3,r),m,p);
const quiet=o=>{o.traverse(m=>{if(m.isMesh){m.userData.noPick=true;m.userData.noShadow=true;m.userData.noHL=true;m.castShadow=false}});return o};

/* ---------- bench, tray, glass tank, gravel, water (the tank stays put) ---------- */
const fixed=new THREE.Group();rig.add(fixed);
const bench=rbox(1.46,0.024,0.44,0.006,M.oak,v(0.05,0.012,0));bench.receiveShadow=true;fixed.add(bench);
for(const[x,z]of[[-0.62,-0.19],[-0.62,0.19],[0.72,-0.19],[0.72,0.19]])fixed.add(yc(0.006,0.003,M.brass,16).translateX(x).translateZ(z).translateY(0.0245));
const tray=rbox(0.06,0.008,0.112,0.003,M.maple,v(TRAY.x,TRAY.y+0.004,TRAY.z));fixed.add(tray);
for(const s of[-1,1]){fixed.add(rbox(0.012,0.022,0.05,0.003,M.maple,v(SYR.x+s*0.035,0.035,SYR.z)))}
fixed.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
const tankG=new THREE.Group();
{const H=TOP-0.024,yc0=(TOP+0.024)/2;
const rim=(y,h)=>{for(const[w,d,x,z]of[[2*TX+0.034,0.017,0,TZ+0.0085],[2*TX+0.034,0.017,0,-TZ-0.0085],[0.017,2*TZ,TX+0.0085,0],[0.017,2*TZ,-TX-0.0085,0]])tankG.add(rbox(w,h,d,0.003,M.black,v(x,y,z)))};
rim(0.032,0.016);rim(TOP-0.007,0.014);
const pane=(w,h,d,p)=>{const o=mesh(new THREE.BoxGeometry(w,h,d),M.glass,p);o.renderOrder=4;tankG.add(quiet(o))};
pane(2*TX+0.012,H,0.006,v(0,yc0,TZ+0.003));pane(2*TX+0.012,H,0.006,v(0,yc0,-TZ-0.003));pane(0.006,H,2*TZ,v(TX+0.003,yc0,0));pane(0.006,H,2*TZ,v(-TX-0.003,yc0,0));
for(const x of[-1,1])for(const z of[-1,1]){const e=mesh(new THREE.BoxGeometry(0.007,H,0.007),M.edge,v(x*(TX+0.003),yc0,z*(TZ+0.003)));e.renderOrder=4;tankG.add(quiet(e))}
// sand bed and gravel
tankG.add(mesh(new THREE.BoxGeometry(2*TX,FY-0.006-GB,2*TZ),new THREE.MeshStandardMaterial({color:0xcdbb98,roughness:1}),v(0,(GB+FY-0.006)/2,0)));
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,N=900,gr=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({roughness:0.85}),N);
const pal=[0xcdbb9a,0xb7a17c,0xe2d6bd,0x8d7b62,0xd9cdb5,0xa38d6d].map(c=>new THREE.Color(c)),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
for(let i=0;i<N;i++){const s=0.0035+rnd()*0.005;e.set(rnd()*6,rnd()*6,rnd()*6);q.setFromEuler(e);m4.compose(v(-TX+0.004+rnd()*(2*TX-0.008),FY-0.005+rnd()*0.003,-TZ+0.004+rnd()*(2*TZ-0.008)),q,v(s*(0.8+rnd()*0.5),s*(0.55+rnd()*0.3),s*(0.8+rnd()*0.5)));gr.setMatrixAt(i,m4);gr.setColorAt(i,pal[i%pal.length])}
gr.receiveShadow=true;gr.userData.noShadow=true;tankG.add(gr);
// a ruler on the front glass: 0 at the water line, centimetres downwards
const rh=WS+0.03-FY,rt=canvasTex(R,96,1024,(g,w,h)=>{g.fillStyle='rgba(255,255,255,.82)';g.fillRect(0,0,w,h);g.fillStyle='#16171a';g.strokeStyle='#16171a';g.font='700 26px "PingFang SC","Noto Sans SC",sans-serif';g.textAlign='right';g.textBaseline='middle';
for(let c=0;c<=34;c++){const y=(1-(WS-c/100-FY)/rh)*h,L=c%5===0?40:20;g.lineWidth=c%5===0?4:2;g.beginPath();g.moveTo(0,y);g.lineTo(L,y);g.stroke();if(c%5===0&&c>0)g.fillText(c,w-6,y)}
g.fillStyle='#2463d8';g.fillRect(0,(1-(WS-FY)/rh)*h-2,w,4)});
const ruler=mesh(new THREE.PlaneGeometry(0.024,rh),new THREE.MeshStandardMaterial({map:rt,transparent:true,roughness:0.6}),v(-TX+0.035,FY+rh/2,TZ+0.0065));ruler.userData.noShadow=true;tankG.add(ruler)}
tankG.traverse(m=>{if(m.isMesh&&!m.userData.noShadow){m.castShadow=true;m.receiveShadow=true}});
// the water: a tinted volume, a rippling surface with two drifting normal maps, light patterns on the gravel
const WAV=[[1,2,1,0],[3,1,0.6,1],[-2,3,0.5,2],[5,-2,0.25,0.5],[4,5,0.18,1.3],[-6,1,0.12,2.2],[7,4,0.08,0.7]];
const nTex=canvasTex(R,256,256,(g,W,H)=>{const im=g.createImageData(W,H),h=(x,y)=>{let s=0;for(const[a,b,c,ph]of WAV)s+=c*Math.sin(TAU*(a*x+b*y)+ph);return s};
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i/W,y=j/H,ee=1/W,dx=(h(x+ee,y)-h(x-ee,y))/(2*ee),dy=(h(x,y+ee)-h(x,y-ee))/(2*ee),nx=-dx*0.018,ny=-dy*0.018,l=Math.hypot(nx,ny,1),k=(j*W+i)*4;
im.data[k]=(nx/l*0.5+0.5)*255;im.data[k+1]=(ny/l*0.5+0.5)*255;im.data[k+2]=(1/l*0.5+0.5)*255;im.data[k+3]=255}g.putImageData(im,0,0)});
nTex.colorSpace=THREE.NoColorSpace;nTex.wrapS=nTex.wrapT=THREE.RepeatWrapping;nTex.repeat.set(3,1.1);const nTex2=nTex.clone();nTex2.repeat.set(4.3,1.6);
const FRESH=new THREE.Color(0x7dbccc),SALTY=new THREE.Color(0x6cb2a6),FRESHS=new THREE.Color(0xd2ebf0),SALTYS=new THREE.Color(0xc8e8df);
const waterM=new THREE.MeshPhysicalMaterial({color:FRESH.clone(),roughness:0.1,metalness:0,transparent:true,opacity:0.32,depthWrite:false});
const water=new THREE.Mesh(new THREE.BoxGeometry(2*TX,WS-GB,2*TZ),[waterM,waterM,new THREE.MeshBasicMaterial({visible:false}),waterM,waterM,waterM]);water.position.set(0,(WS+GB)/2,0);water.renderOrder=2;quiet(water);tankG.add(water);
const surfM=new THREE.MeshPhysicalMaterial({color:FRESHS.clone(),roughness:0.05,metalness:0,transparent:true,opacity:0.4,depthWrite:false,side:THREE.DoubleSide,normalMap:nTex,normalScale:new THREE.Vector2(0.5,0.5),clearcoat:1,clearcoatRoughness:0.05,clearcoatNormalMap:nTex2,clearcoatNormalScale:new THREE.Vector2(0.4,0.4),envMapIntensity:1.4});
const surf=mesh(new THREE.PlaneGeometry(2*TX,2*TZ).rotateX(-Math.PI/2),surfM,v(0,WS,0));surf.renderOrder=3;quiet(surf);tankG.add(surf);
for(const z of[TZ-0.0006,-TZ+0.0006]){const mn=mesh(new THREE.PlaneGeometry(2*TX,0.003),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.4,depthWrite:false,side:THREE.DoubleSide}),v(0,WS-0.0008,z));mn.renderOrder=3;tankG.add(quiet(mn))}
const cau=canvasTex(R,256,256,(g,W,H)=>{let s2=3;const r2=()=>(s2=s2*16807%2147483647)/2147483647,P=Array.from({length:22},()=>[r2()*W,r2()*H]),im=g.createImageData(W,H);
for(let j=0;j<H;j++)for(let i=0;i<W;i++){let d1=1e9,d2=1e9;for(const[px,py]of P)for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const d=Math.hypot(i-px-ox*W,j-py-oy*H);if(d<d1){d2=d1;d1=d}else if(d<d2)d2=d}
const c=Math.exp(-(d2-d1)/3.2)*255,k=(j*W+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=c;im.data[k+3]=255}g.putImageData(im,0,0)});
cau.colorSpace=THREE.NoColorSpace;cau.wrapS=cau.wrapT=THREE.RepeatWrapping;
const cauU={t:{value:cau},u:{value:0},k:{value:0.42}};
const cauM=new THREE.ShaderMaterial({uniforms:cauU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'uniform sampler2D t;uniform float u,k;varying vec2 vU;void main(){vec2 a=vU*vec2(5.2,1.9);float c1=texture2D(t,a+vec2(u*.031,u*.022)).r;float c2=texture2D(t,a*1.13+vec2(-u*.024,u*.035)+.37).r;float c=pow(min(c1,c2),1.6);gl_FragColor=vec4(vec3(.82,.96,1.)*c*k,1.);}'});
const cauP=mesh(new THREE.PlaneGeometry(2*TX,2*TZ).rotateX(-Math.PI/2),cauM,v(0,FY+0.0012,0));cauP.renderOrder=1;quiet(cauP);tankG.add(cauP);

/* ---------- parts ---------- */
const PK=partsKit(rig,Object.fromEntries(Object.entries(INFO).map(([k,x])=>[k,x[0]])));
PK.part('glass',[[tankG,[0,0,0]]],v(TX-0.06,TOP+0.02,TZ));
// the submarine: subG moves up and down, subIn pitches and rolls
const subG=new THREE.Group(),subIn=new THREE.Group();subG.add(subIn);rig.add(subG);
function hullGeo(pts){const g=new THREE.LatheGeometry(pts.map(([x,r])=>new THREE.Vector2(r,x)),64);g.rotateZ(-Math.PI/2);
const p=g.attributes.position,col=new Float32Array(p.count*3),cT=new THREE.Color(0x2a2d33),cB=new THREE.Color(0x7c2c24),c=new THREE.Color();
for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i),r=Math.hypot(y,z)||1;c.copy(cT).lerp(cB,clamp((-y/r-0.18)/0.14,0,1));col.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const prof=(a,b,f,N)=>Array.from({length:N+1},(_,i)=>{const x=a+(b-a)*i/N;return[x,f(x)]});
const rTail=x=>{const t=clamp((-0.11-x)/0.076,0,1);return R0*(1-0.8*Math.pow(t,1.7))};
const frontG=new THREE.Group(),rearG=new THREE.Group();
frontG.add(mesh(hullGeo([...prof(0.06,0.12,()=>R0,3),...prof(0.12,0.18,x=>R0*Math.sqrt(Math.max(0,1-((x-0.12)/0.06)**2)),28).slice(1)]),M.hull));
rearG.add(mesh(hullGeo([[-0.1862,0],...prof(-0.186,-0.11,rTail,20),...prof(-0.11,-0.06,()=>R0,3).slice(1)]),M.hull));
for(const[g,x,s]of[[frontG,0.0598,1],[rearG,-0.0598,-1]]){g.add(mesh(new THREE.CircleGeometry(R0-0.0004,40).rotateY(s*Math.PI/2),M.dark,v(x,0,0)),xc(R0+0.0014,0.007,M.steel,48).translateX(x-s*0.0005))}
rearG.add(rbox(0.078,0.0025,0.024,0.001,M.steel,v(-0.096,R0+0.0006,0)));
subIn.add(frontG,rearG);PK.part('hull',[[frontG,[0.075,0,0]],[rearG,[-0.075,0,0]]],v(0.1,R0+0.01,0));
// clear ballast tank with water inside, cut level by a world-space plane
const clipP=new THREE.Plane(v(0,-1,0),0),tankP=new THREE.Group();
const acr=xc(R0,0.12,M.acr,48);acr.geometry=new THREE.CylinderGeometry(R0,R0,0.12,48,1,true).rotateZ(Math.PI/2);acr.renderOrder=1;acr.userData.noShadow=true;
const inWM=new THREE.MeshPhysicalMaterial({color:0x5aa7c2,roughness:0.1,transparent:true,opacity:0.55,depthWrite:false,clippingPlanes:[clipP]});
const RI=R0-0.0016,inW=mesh(new THREE.CylinderGeometry(RI,RI,0.116,40).rotateZ(Math.PI/2),inWM);inW.renderOrder=1;quiet(inW);
const inS=mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({color:0xa8d8e6,roughness:0.1,transparent:true,opacity:0.75,depthWrite:false,side:THREE.DoubleSide}));inS.renderOrder=1;quiet(inS);
const fit=new THREE.Group();fit.position.set(-0.04,R0,0);fit.add(yc(0.0058,0.004,M.brass,20).translateY(0.001),yc(0.0032,0.014,M.brass,16).translateY(0.008));
tankP.add(acr,inW,inS,fit);subIn.add(tankP);PK.part('tank',[[tankP,[0,0,0]]],v(0,R0+0.02,0));
// flood holes: a row low on each side of the clear tank
const holesG=new THREE.Group(),HA=0.9,HOLES=[];
for(const s of[1,-1])for(let k=0;k<6;k++){const x=-0.045+k*0.018,n=v(0,-Math.sin(HA),s*Math.cos(HA)),p=n.clone().multiplyScalar(R0+0.0004).setX(x);
const d=mesh(new THREE.CircleGeometry(0.0034,20),M.black,p);d.lookAt(p.clone().add(n));holesG.add(d);HOLES.push(p.clone())}
for(const t0 of[-HA,Math.PI+HA]){const hb=mesh(new THREE.CylinderGeometry(R0+0.0006,R0+0.0006,0.104,48,1,true,t0-0.16,0.32).rotateZ(Math.PI/2),new THREE.MeshBasicMaterial({visible:false}));hb.userData.noShadow=true;hb.userData.noHL=true;holesG.add(hb)}
subIn.add(holesG);PK.part('holes',[[holesG,[0,-0.06,0]]],v(0,-R0-0.005,R0*0.6));
// sail with periscope; sail planes and stern planes; rudder; seven-blade propeller
const sailG=new THREE.Group();
{const s=new THREE.Shape();s.moveTo(0.07,-0.004);s.lineTo(0.128,-0.004);s.lineTo(0.128,0.03);s.quadraticCurveTo(0.127,0.046,0.112,0.047);s.lineTo(0.08,0.047);s.quadraticCurveTo(0.071,0.046,0.07,0.036);s.lineTo(0.07,-0.004);
const g=new THREE.ExtrudeGeometry(s,{depth:0.014,bevelEnabled:true,bevelThickness:0.002,bevelSize:0.002,bevelSegments:2,curveSegments:12});g.translate(0,R0,-0.007);
sailG.add(mesh(g,M.sail),yc(0.0018,0.022,M.steel,10).translateX(0.088).translateY(R0+0.058),rbox(0.007,0.004,0.004,0.001,M.dark,v(0.0895,R0+0.07,0)),yc(0.001,0.016,M.steel,8).translateX(0.08).translateY(R0+0.055))}
subIn.add(sailG);PK.part('sail',[[sailG,[0,0.075,0]]],v(0.1,R0+0.07,0));
const planesG=new THREE.Group(),sternPl=new THREE.Group();
for(const s of[-1,1]){planesG.add(rbox(0.016,0.0026,0.024,0.001,M.sail,v(0.112,R0+0.03,s*0.02)));sternPl.add(rbox(0.024,0.0026,0.03,0.001,M.sail,v(-0.163,0,s*0.03)))}
subIn.add(planesG,sternPl);PK.part('planes',[[planesG,[0,0.075,0.05]],[sternPl,[-0.04,0,0.06]]],v(0.112,R0+0.035,0.03));
const rudG=new THREE.Group();{const fin=(x0,x1,y0,y1,s)=>{const sh=new THREE.Shape();sh.moveTo(x0,y0);sh.lineTo(x1,y0);sh.lineTo(x1-0.004,y1);sh.lineTo(x0+0.009,y1);sh.lineTo(x0,y0);const g=new THREE.ExtrudeGeometry(sh,{depth:0.0016,bevelEnabled:true,bevelThickness:0.0005,bevelSize:0.0005,bevelSegments:1});g.translate(0,0,-0.0008);if(s<0)g.scale(1,-1,1);return mesh(g,M.sail)};
rudG.add(fin(-0.177,-0.151,0.012,0.046,1),fin(-0.175,-0.153,0.012,0.031,-1))}
subIn.add(rudG);PK.part('rudder',[[rudG,[-0.05,0.04,0]]],v(-0.164,0.05,0));
const propG=new THREE.Group(),propR=new THREE.Group();propG.position.set(-0.192,0,0);propG.add(propR);
{propR.add(mesh(new THREE.LatheGeometry([[0,-0.014],[0.004,-0.012],[0.0062,-0.004],[0.0065,0.006],[0.006,0.008]].map(([r,y])=>new THREE.Vector2(r,y)),24).rotateZ(-Math.PI/2),M.prop));
const bs=new THREE.Shape();bs.moveTo(0,-0.004);bs.bezierCurveTo(0.008,-0.009,0.02,-0.008,0.023,-0.001);bs.bezierCurveTo(0.022,0.006,0.012,0.007,0,0.004);bs.lineTo(0,-0.004);
const bg=new THREE.ShapeGeometry(bs,12);bg.rotateZ(Math.PI/2);bg.rotateY(Math.PI/2-0.6);bg.translate(-0.002,0.004,0);
for(let k=0;k<7;k++){const b=mesh(bg,M.prop);b.rotation.x=k*TAU/7;propR.add(b)}}
subIn.add(propG);PK.part('prop',[[propG,[-0.09,0,0]]],v(0,0.03,0));
subIn.traverse(m=>{if(m.isMesh&&!m.userData.noShadow)m.castShadow=true});
// cargo: three brass blocks; each sits in a carrier that flies between the tray and the deck
const cargo=[0,1,2].map(k=>{const c=new THREE.Object3D();rig.add(c);const b=rbox(0.02,0.014,0.02,0.002,M.brass);c.add(b);return{c,b,s:0,on:false,i:k}});
PK.part('cargo',cargo.map(x=>[x.b,[0,0.05,0]]),v(0,0.02,0));
const trayPos=k=>v(TRAY.x,TRAY.y+0.015,TRAY.z+(k-1)*0.033),deckLoc=k=>v(-0.072-k*0.024,R0+0.0095,0);
// syringe on two cradles: barrel with scale, rubber piston on a cross-shaped rod
const syrG=new THREE.Group(),plG=new THREE.Group();syrG.position.copy(SYR);
{const br=mesh(new THREE.CylinderGeometry(0.026,0.026,0.11,40,1,true).rotateZ(Math.PI/2),M.pp);br.renderOrder=1;br.userData.noShadow=true;syrG.add(br);
const nz=mesh(new THREE.LatheGeometry([[0.026,0],[0.026,0.002],[0.01,0.008],[0.0045,0.018],[0.0035,0.026],[0,0.026]].map(([r,y])=>new THREE.Vector2(r,y)),32).rotateZ(Math.PI/2).translate(-0.055,0,0),M.pp);nz.renderOrder=1;syrG.add(nz);
const fl=mesh(new THREE.CylinderGeometry(0.026,0.026,0.005,32).rotateZ(Math.PI/2),M.white,v(0.056,0,0));fl.scale.set(1,1.7,1);syrG.add(fl);
const sc=canvasTex(R,1024,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#16171a';g.fillStyle='#16171a';g.font='700 34px "PingFang SC","Noto Sans SC",sans-serif';g.textAlign='center';g.textBaseline='top';
for(let ml=0;ml<=160;ml+=10){const x=(0.01+ml/160*0.8)*w,L=ml%40===0?56:32;g.lineWidth=ml%40===0?5:3;g.beginPath();g.moveTo(x,0);g.lineTo(x,L);g.stroke();if(ml%40===0)g.fillText(ml,x,62)}g.textAlign='left';g.fillText('mL',0.92*w,62)});
const scP=mesh(new THREE.PlaneGeometry(0.11,0.0137),new THREE.MeshBasicMaterial({map:sc,transparent:true,depthWrite:false}),v(0,0.008,0.0262));scP.renderOrder=2;quiet(scP);syrG.add(scP);
plG.add(xc(0.0252,0.012,M.rubber,32),xc(0.0258,0.002,M.rubber,32).translateX(-0.004),xc(0.0258,0.002,M.rubber,32).translateX(0.004),
rbox(0.1,0.022,0.004,0.001,M.white,v(0.056,0,0)),rbox(0.1,0.004,0.022,0.001,M.white,v(0.056,0,0)),xc(0.024,0.004,M.white,32).translateX(0.106));syrG.add(plG)}
PK.part('syringe',[[syrG,[0,0.07,0.04]]],v(0,0.04,0));
// tube: rebuilt along a curve whenever the submarine moves
const tube=new THREE.Mesh(new THREE.BufferGeometry(),M.sil);tube.renderOrder=1;tube.userData.noShadow=true;rig.add(tube);
PK.part('tube',[[tube,[0,0.02,0.07]]],v(0,0,0));
// salt shaker on the bench (lifts over the tank to pour)
const jarC=new THREE.Object3D(),jarG=new THREE.Group();jarC.position.copy(JAR);jarC.add(jarG);rig.add(jarC);
{const gl=mesh(new THREE.CylinderGeometry(0.026,0.026,0.074,40,1,true),M.pp,v(0,0.037,0));gl.renderOrder=1;gl.userData.noShadow=true;jarG.add(gl,mesh(new THREE.CircleGeometry(0.026,40).rotateX(Math.PI/2),M.pp,v(0,0.0005,0)));
const dome=mesh(new THREE.SphereGeometry(0.0272,40,10,0,TAU,0,Math.PI/2),M.steel,v(0,0.088,0));dome.scale.set(1,0.22,1);
jarG.add(yc(0.0245,0.048,M.salt,32).translateY(0.025),yc(0.0272,0.014,M.steel,40).translateY(0.081),dome);
for(let i=0;i<7;i++){const a=i*TAU/7,r=i?0.011:0;jarG.add(quiet(mesh(new THREE.CircleGeometry(0.0018,10).rotateX(-Math.PI/2),M.black,v(Math.cos(a)*r,0.0941,Math.sin(a)*r))))}
const lt=canvasTex(R,256,128,(g,w,h)=>{g.fillStyle='#f3ead6';g.fillRect(0,0,w,h);g.fillStyle='#c8302a';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillStyle='#16171a';g.font='800 64px "PingFang SC","Noto Sans SC",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('盐',w/2,h/2+2)});
jarG.add(mesh(new THREE.CylinderGeometry(0.0263,0.0263,0.032,32,1,true,-0.75,1.5),new THREE.MeshStandardMaterial({map:lt,roughness:0.7}),v(0,0.04,0)))}
jarG.traverse(m=>{if(m.isMesh&&!m.userData.noShadow)m.castShadow=true});
PK.part('salt',[[jarG,[0,0.06,0]]],v(0,0.11,0));
// arrows for the two forces (learn and deep)
const arrow=c=>{const m=new THREE.MeshBasicMaterial({color:c,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}),g=new THREE.Group(),sh=mesh(new THREE.CylinderGeometry(0.0032,0.0032,1,12).translate(0,0.5,0),m),hd=mesh(new THREE.ConeGeometry(0.0095,0.024,18).translate(0,0.012,0),m);
sh.renderOrder=hd.renderOrder=10;g.add(sh,hd);quiet(g);rig.add(g);const lb=document.createElement('div');lb.className='lb f'+(c===0xe2412b?' w':'');$('#labels').appendChild(lb);return{g,sh,hd,lb}};
const arB=arrow(0x2a6ff0),arW=arrow(0xe2412b);arW.g.rotation.z=Math.PI;
const setArrow=(a,L)=>{a.sh.scale.y=Math.max(0.001,L-0.022);a.hd.position.y=L-0.022};
// bubbles, falling grains and drops, rings on the water
const BN=70,bub=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.05,metalness:0,transparent:true,opacity:0.6,envMapIntensity:2,depthWrite:false}),BN);
bub.renderOrder=1;bub.frustumCulled=false;quiet(bub);rig.add(bub);const bubs=[];
const PN=160,pPos=new Float32Array(PN*3),pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
const grains=new THREE.Points(pGeo,new THREE.PointsMaterial({color:0xffffff,size:0.006,transparent:true,opacity:1,depthWrite:false}));grains.frustumCulled=false;rig.add(grains);const parts=[];
const rings=Array.from({length:10},()=>{const r=mesh(new THREE.RingGeometry(0.88,1,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));r.renderOrder=3;quiet(r);r.visible=false;rig.add(r);return{r,a:9,R:0.1,x:0,z:0}});
let ringI=0;const ring=(x,z,Rm=0.1,o=0.5)=>{const g=rings[ringI++%rings.length];Object.assign(g,{a:0,R:Rm,x,z,o});g.r.visible=true};

/* ---------- state ---------- */
const S={mode:modeOf(),sea:false,cargo:[false,false,false]};
let p=0,pT=0,wb=0,y=WS,vy=0,flow=0,Bg=1000,Wg=880,net=0,seaK=0,liftK=0,liftT=0,pendingBoom=false,exploded=false,boomPlay=false,sel=null,find=null,guess=null,pour=null,cardT=0,time=0,quietT=1.2,fastSink=false,propW=0,propA=0,lastVis=null,pushX=0,frac=1;
const loadFound=()=>new Set(store.get('found'+profile.cur,[]));let found=loadFound();
const ev={sinkSaid:false,wasBottom:false,bottomAt:-99,hoverT:0,hoverSaid:false,heavyT:0,heavyAt:-99,c2T:0,seaT:0,compSaid:false,cargoSaid:false,surfTop:true,bubSaid:false};
const nCargo=()=>cargo.filter(c=>c.on&&c.s>0.98).length;
const rho=()=>1+(SEA-1)*seaK;
// start floating at rest
{let a=WS-R0,b=WS+R0;for(let i=0;i<30;i++){const m=(a+b)/2,f=segF((WS-(m-R0))/(2*R0));f*VH>M0?a=m:b=m}y=(a+b)/2}

/* ---------- sound: water flowing in and out of the tank ---------- */
let gur=null;
onAudio(a=>{B.thud=mk(0.4,t=>(Math.sin(TAU*68*t)*0.9+Math.sin(TAU*131*t)*0.3)*Math.exp(-t*13));
B.blub=mk(0.12,t=>Math.sin(TAU*(420+2400*t)*t)*Math.exp(-t*32)*0.8);
B.splash=mk(0.7,(()=>{let q=0;return t=>{q+=((Math.random()*2-1)-q)*0.12;return q*2.4*Math.exp(-t*5.5)*Math.min(1,t*50)}})());
B.shake=mk(1.4,t=>{const ph=(t*9)%1;return(Math.random()*2-1)*Math.exp(-ph*28)*0.7});
const nb=mk(2,()=>Math.random()*2-1),src=a.createBufferSource();src.buffer=nb;src.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=300;f.Q.value=1.6;const g=a.createGain();g.gain.value=0;src.connect(f).connect(g).connect(master);src.start();gur={f,g}});

/* ---------- players, sound popover ---------- */
const KIT=players({id:'sub',tasks:TASKS,allTasks:T.allTasks,onPlayer:()=>{found=loadFound();if(sel)select(null);setMode(modeOf(),false)}});
const award=id=>KIT.award(id);
const voiceUI=soundPanel(VOICES);

/* ---------- cargo buttons & water ---------- */
const BLOCK='<svg class="i" viewBox="0 0 24 24"><path d="M4 9.5 12 6l8 3.5v6L12 19l-8-3.5z"/><path d="M4 9.5 12 13l8-3.5M12 13v6"/></svg>';
$('#lsw').insertAdjacentHTML('beforeend',[0,1,2].map(k=>`<button data-c="${k}" aria-label="货物 ${k+1}">${BLOCK}<span>货物 ${k+1}</span><i class="sw"></i></button>`).join(''));
function loadsUI(){$$('[data-c]').forEach(b=>{const k=+b.dataset.c;b.classList.toggle('on',S.cargo[k]);b.setAttribute('aria-pressed',S.cargo[k])});$$('[data-sea]').forEach(b=>b.classList.toggle('on',(b.dataset.sea==='1')===S.sea))}
const locked=()=>liftK>0.001||liftT>0||pour||(guess&&guess.st!=='ask'&&guess.st!=='done');
function setCargo(k,on){if(S.cargo[k]===on)return;S.cargo[k]=on;cargo[k].on=on;clack();loadsUI();if(on&&S.mode!=='play'&&!ev.cargoSaid){ev.cargoSaid=true;say(T.cargoOn)}}
$('#lsw').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||locked())return;const k=+b.dataset.c;setCargo(k,!S.cargo[k])});
$$('[data-sea]').forEach(b=>b.onclick=()=>{const s=b.dataset.sea==='1';if(s===S.sea||locked())return;if(s)startPour();else{S.sea=false;loadsUI();clack();say(T.freshS)}});
function startPour(done){if(pour)return;pour={k:0,set:false,done};play(B.wh,0.25,1.1)}

/* ---------- selection & card ---------- */
function discover(p){if(found.has(p.id))return false;found.add(p.id);store.set('found'+profile.cur,[...found]);play(B.chime,0.18,1.2);if(found.size===PK.parts.length)setTimeout(()=>{celebrate();say(T.all,award('parts'))},2600);return true}
function select(p,speak=true){if(sel)PK.mark(sel,false);sel=p;if(!p){$('#card').hidden=true;return}PK.mark(p,true);const[n,a,b]=INFO[p.id],isNew=discover(p);
$('#cT').textContent=n;$('#cD').textContent=a;$('#cE').textContent=b;$('#cN').hidden=!isNew;$('#cN').textContent=`新发现 ${found.size}/${PK.parts.length}`;$('#card').hidden=false;cardT=S.mode==='play'?3:0;if(speak)speakSel()}
function speakSel(){if(!sel)return;say(INFO[sel.id][0])}
function explain(){if(!sel)return;const[n,a,b]=INFO[sel.id];cardT=0;say(n,S.mode==='deep'?b:a)}
$('#cX').onclick=()=>select(null);$('#cSay').onclick=explain;

/* ---------- camera ---------- */
const visY=()=>y+(LY-y)*ease(clamp(liftK,0,1));
const FULL={t:[0.06,0.235,0],d:[0,0.2,1],w:1.34,h:0.47},FULLP={t:[0.03,0.25,0],d:[0.55,0.34,1],w:0.92,h:0.66},BOOM={t:[0.04,0.4,0],d:[0.02,0.26,1],w:1.34,h:0.76},BOOMP={t:[0.0,0.42,0],d:[0.5,0.36,1],w:0.95,h:1.0};
const VIEWS={get full(){return cam.aspect<0.62?FULLP:FULL},get near(){return{t:[SX+0.01,visY(),0],d:[0.22,0.22,1],w:0.46,h:0.22}},get boom(){return cam.aspect<0.62?BOOMP:BOOM},thumb:{t:[0.04,0.24,0],d:[-0.32,0.3,1],w:1.26,h:0.54}};
const free=()=>freeBand([$('.top'),$('#find'),$('#guess')],[$('.loads'),$('.drive')],$('.tools'),[$('.tools')]);
const F=framer(cam,ctl,VIEWS,free);let dragging=false;ctl.addEventListener('start',()=>dragging=true);ctl.addEventListener('end',()=>dragging=false);
freeCam(ctl,{center:()=>v(0,0.25,0),radius:0.8,reset:()=>F.go(F.view,0.7)});
$('#bView').onclick=()=>{F.go(F.view==='near'?(exploded?'boom':'full'):'near');viewUI()};
const viewUI=()=>$('#bView span').textContent=F.view==='near'?'全部':'近看';

/* ---------- take apart: lift the submarine out of the water first ---------- */
function explode(on){if(locked()&&on)return;if(guess)endGuess();if(on===exploded)return;exploded=on;boomPlay=on;PK.parts.forEach(p=>DK.reset(p));$('#bExplode').classList.toggle('on',on);$('#bExplode span').textContent=on?'装好':'拆开';
if(on){liftT=1;pendingBoom=true;play(B.wh,0.3,0.9);F.go('boom',1.2);if(!find)say(S.mode==='play'?T.boomPlay:T.boomLearn)}else{pendingBoom=false;PK.explode(false);play(B.wh,0.35,0.8)}viewUI()}
$('#bExplode').onclick=()=>explode(!exploded);
// drag-to-assemble (see the bicycle): 进阶 builds in order
const DEPS={holes:['hull'],sail:['hull'],planes:['hull'],rudder:['hull'],prop:['hull'],tube:['syringe']};
const needLine=n=>`先装${n}！`;
const DK=dragParts(cv,cam,ctl,{scene:ST.scene,parts:()=>PK.parts,can:()=>exploded&&!pendingBoom&&!find&&!pour,radius:p=>p.objs[0].off.length()*(S.mode==='deep'?0.2:0.45),
need:p=>S.mode==='deep'?(DEPS[p.id]||[]).find(d=>!PK.BY[d].home)||null:null,onGrab:()=>{select(null);play(B.clack,0.15,1.4)},
onSnap:p=>install(p),onMiss:()=>play(B.bonk,0.18,1.3),onNeed:(p,m)=>{play(B.bonk,0.25);PK.flash(PK.BY[m],1200);say(needLine(INFO[m][0]))}});
function install(p){if(p.home)return;p.home=true;p.delay=0;clack();discover(p);say(INFO[p.id][0]);
if(PK.parts.every(q=>q.home)){const al=null;boomPlay=false;exploded=false;$('#bExplode').classList.remove('on');$('#bExplode span').textContent='拆开';setTimeout(()=>{celebrate();say(T.built,al)},500)}}
const allHome=()=>PK.parts.every(p=>p.home&&p.e<0.02);

/* ---------- modes ---------- */
$$('.modes button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode,true));
function setMode(m,user){S.mode=m;app.dataset.mode=m;$('#sub').textContent=SUB[m];$$('.modes button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));if(sel)cardT=m==='play'?3:0;
if(guess&&guess.st==='ask')renderGuess();if(user){requestAnimationFrame(()=>F.go(F.view,0.6));say(T['mode'+m])}}

/* ---------- guess: three cargo blocks on the bottom; what happens when salt goes in? ---------- */
$('#bGuess').onclick=()=>{if(guess){endGuess();return}if(locked()||exploded)return;endFind();select(null);
guess={st:'ask',k:0,g:null};[0,1,2].forEach(k=>setCargo(k,true));if(S.sea){S.sea=false;seaK=0;loadsUI()}pT=0;fastSink=true;
app.classList.add('counting');$('#guess').hidden=false;renderGuess();F.go('full',0.8);viewUI();sayQ()};
const gDeep=()=>S.mode==='deep',sayQ=()=>say(gDeep()?T.calcQ:T.guessQ);
function renderGuess(){const o=GOPT[gDeep()?'deep':'play'];$('#gQ').textContent=gDeep()?'潜水艇和货物一共重 1026 克，排开 1018 毫升水。海水每毫升重 1.025 克，浮力是多少？':'潜水艇装了 3 个货物，沉在水底。往水里加盐，它会怎样？';
$('#gA').innerHTML=o.map(([t],i)=>`<button data-g="${i}">${t}</button>`).join('');$('#gS').textContent=''}
$('#gA').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!guess||guess.st!=='ask')return;guess.g=+b.dataset.g;guess.deep=gDeep();guess.st='wait';guess.k=0;
$$('#gA button').forEach(x=>{x.disabled=true;x.classList.toggle('no',x!==b)});b.classList.add('pri');$('#gS').textContent='你'+(guess.deep?'算':'猜')+'的是：'+b.textContent;say(T.gPour)});
$('#gX').onclick=()=>{hush();endGuess()};$('#gSay').onclick=()=>guess&&sayQ();
const onBottom=()=>y<=YMIN+0.0015&&Math.abs(vy)<0.02,surfaced=()=>y+R0>WS-0.004;
function guessStep(dt){const g=guess;if(!g)return;g.k+=dt;
if(g.st==='wait'&&((onBottom()&&nCargo()===3)||g.k>12)){g.st='pour';g.k=0;fastSink=false;startPour(()=>{if(guess){guess.st='watch';guess.k=0}})}
if(g.st==='watch'&&((surfaced()&&Math.abs(vy)<0.03)||g.k>14)){g.st='done';const o=GOPT[g.deep?'deep':'play'],ok=o[g.g][1];
$$('#gA button').forEach((x,i)=>{x.classList.toggle('ok',o[i][1])});$('#gS').textContent=(g.deep?'1018 × 1.025 ≈ 1043 克 > 1026 克，浮上来！':'它浮上来了！')+' '+(ok?(g.deep?'算对啦！':'猜对啦！'):(g.deep?'再想想。':'没想到吧？'));
const al=ok?award('guess'):null;if(ok)play(B.chime,0.3);say(g.deep?T.resDeep:T.res,ok?(g.deep?T.cRight:T.gRight):(g.deep?T.cWrong:T.gOff),al)}}
function endGuess(){if(!guess)return;guess=null;fastSink=false;app.classList.remove('counting');$('#guess').hidden=true;F.go(exploded?'boom':F.view==='near'?'near':'full',0.6)}

/* ---------- find-it game ---------- */
const POOL={play:['sail','prop','tank','syringe','tube','cargo','salt','glass'],learn:['sail','prop','tank','syringe','tube','cargo','salt','glass','holes','rudder','planes','hull'],deep:Object.keys(INFO)};
$('#bFind').onclick=()=>{if(find){endFind();return}if(locked())return;if(guess)endGuess();select(null);
find={list:[...POOL[S.mode]].sort(()=>Math.random()-0.5).slice(0,5),i:0,lock:false,miss:0};$('#find').hidden=false;$('#bFind').classList.add('on');app.classList.add('finding');askFind();F.go(F.view==='near'?'full':F.view,0.6);viewUI()};
const stars=()=>$('#fS').innerHTML=find.list.map((_,i)=>ICON.STAR.replace('<svg',`<svg class="${i<find.i?'on':''}"`)).join('');
function askFind(){const n=INFO[find.list[find.i]][0];$('#fQ').textContent=`${n}在哪里？`;stars();say(fPrompt(n))}
function guessPart(p,x,yy){if(find.lock)return;const id=find.list[find.i];
if(p.id===id){find.lock=true;PK.flash(p,1600,()=>sel===p);play(B.chime,0.3);discover(p);if(x!=null)burst(x,yy,40);say(fRight(INFO[id][0]));find.i++;stars();
setTimeout(()=>{if(!find)return;find.lock=false;if(find.i>=find.list.length){$('#fQ').textContent='全都找到啦！';celebrate();say(T.fDone,find.miss?null:award('find'));setTimeout(endFind,4200)}else askFind()},2000)}
else{find.miss++;PK.flash(p,700,()=>sel===p);play(B.bonk,0.3);say(INFO[p.id][0],T.fWrong)}}
function endFind(){if(!find)return;find=null;$('#find').hidden=true;$('#bFind').classList.remove('on');app.classList.remove('finding');F.go(F.view,0.6)}
$('#fX').onclick=endFind;$('#fSay').onclick=()=>find&&say(fPrompt(INFO[find.list[find.i]]?.[0]||''));

/* ---------- tapping the bench ---------- */
function tapPart(pp,e){if(find){guessPart(pp,e?.clientX,e?.clientY);return}
if(exploded&&S.mode==='play'&&!pp.home){PK.flash(pp,900);say(T.dragHint);return}
if(pp.id==='prop'){propW=40;play(B.clack,0.15,1.6)}
if(pp.id==='salt'&&S.mode==='play'&&!S.sea&&!locked()&&!exploded){startPour()}
if(pp!==sel)select(pp);else speakSel()}
tapper(cv,cam,()=>PK.pick,(o,e)=>{if(!o){if(!find)select(null);return}const pp=o.userData.part;if(pp)tapPart(pp,{clientX:e.clientX,clientY:e.clientY})});
for(const pp of PK.parts)pp.lb.onclick=()=>tapPart(pp,null);

/* ---------- the syringe control: drag the plunger, or hold 推 / 拉 ---------- */
const syr=$('#syr'),sSvg=$('#sSvg');
$('#sTk').innerHTML=Array.from({length:9},(_,i)=>{const x=28+i*13.5;return`<line x1="${x}" y1="22" x2="${x}" y2="${i%2?30:34}"/>`+(i%2?'':`<text x="${x}" y="84">${i*20}</text>`)}).join('');
const STROKE=108;let drag=null;
const touch=()=>{syr.classList.remove('fresh')};
const pushPast=d=>{if(d>0&&wb<8&&liftK<0.01)pushX+=d};// pushing on with the piston already home sends spare air out as bubbles
sSvg.addEventListener('pointerdown',e=>{if(locked())return;e.preventDefault();sSvg.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,p:pT,w:sSvg.getBoundingClientRect().width/300*STROKE};touch()});
sSvg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||locked())return;const raw=drag.p+(e.clientX-drag.x)/drag.w,np=clamp(raw,0,1);if(raw<0&&pT<=0.001)pushPast((np-raw)-(drag.over||0));drag.over=Math.max(0,-raw);pT=np});
const up=e=>{if(drag&&e.pointerId===drag.id)drag=null};sSvg.addEventListener('pointerup',up);sSvg.addEventListener('pointercancel',up);
let hold=null;const nudge=d=>{if(locked())return;touch();if(d<0&&pT<=0.001)pushPast(0.03);pT=clamp(pT+d,0,1)};
for(const[id,d]of[['#sPush',-0.04],['#sPull',0.04]]){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();nudge(d);clearInterval(hold);hold=setInterval(()=>nudge(d*0.6),140)});
for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{clearInterval(hold);hold=null})}
syr.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();nudge(0.04)}if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();nudge(-0.04)}});

/* ---------- physics: air, water, weight and buoyancy ---------- */
function physics(dt){const n=6,h=dt/n,nc=nCargo(),rh=rho();
p+=clamp(pT-p,-2.2*dt,2.2*dt);
for(let s=0;s<n;s++){
// air in the closed tank + syringe is squeezed by the water pressure at the tank's depth
const d=Math.max(0,WS-y),P=P0+rh*9.81*d,air=CAP*P0/P,wT=clamp(CAP-air+p*CAP,0,CAP);
const q=clamp((wT-wb)*5,-70,70);wb=clamp(wb+q*h,0,CAP);flow=q;
const u=(WS-(y-R0))/(2*R0),fr=segF(u),top=clamp((WS-(y+R0))/0.014,0,1);frac=fr;
Bg=rh*(VH*fr+VCG*nc*top);Wg=M0+MC*nc+wb;net=Bg-Wg;
const m=(Wg+rh*VH*fr*0.9)*1e-3,wet=Math.max(fr,0.05),k=fastSink?0.25:1;
const Fd=-((2*vy+25*vy*Math.abs(vy))*wet+(fr>0.01&&fr<0.999?14*vy:0))*k;
vy+=(net*9.81e-3+Fd)/m*h;y+=vy*h;
if(y<YMIN){if(vy<-0.035&&time-ev.bottomAt>0.6){play(B.thud,clamp(-vy*5,0.12,0.5),1);ev.bottomAt=time}y=YMIN;vy=Math.max(0,vy)}}}
function liftStep(dt){liftK=clamp(liftK+(liftT?1:-1)*dt/1.1,0,1);// out of the water the tank drains through the holes
if(liftK>0.35&&wb>0){const d=Math.min(wb,55*dt);wb-=d;if(Math.random()<d*0.8)drip()}
if(liftT&&liftK>=1&&pendingBoom){pendingBoom=false;PK.explode(true);PK.parts.forEach(p=>{if(!p.objs.some(x=>x.off.lengthSq()>0))p.home=true})}
if(liftT&&!exploded&&allHome()){liftT=0;F.go('full',1.2);viewUI()}
if(!liftT&&liftK<=0){lastVis=null;ring(SX,0,0.16,0.6);play(B.splash,0.3,0.9)}}

/* ---------- effects ---------- */
const wv=v(0,0,0),wv2=v(0,0,0);
function spawnBubble(){if(bubs.length>=BN)return;const h=HOLES[Math.floor(Math.random()*HOLES.length)];subIn.localToWorld(wv.copy(h));bubs.push({x:wv.x,y:wv.y,z:wv.z,r:0.003+Math.random()*0.004,v:0.07+Math.random()*0.06,ph:Math.random()*6})}
function drip(){if(parts.length>=PN)return;const h=HOLES[Math.floor(Math.random()*HOLES.length)];subIn.localToWorld(wv.copy(h));parts.push({x:wv.x,y:wv.y,z:wv.z,vx:0,vy:-0.05,vz:(Math.random()-0.5)*0.04,l:2})}
function fx(dt){// bubbles rise and wobble, pop at the surface
for(const b of bubs){b.v=Math.min(0.24,b.v+dt*0.1);b.y+=b.v*dt;b.ph+=dt*9;b.x+=Math.sin(b.ph)*0.004*dt*10}
for(let i=bubs.length-1;i>=0;i--)if(bubs[i].y>WS-0.002){const b=bubs[i];ring(b.x,b.z,0.03,0.4);if(Math.random()<0.5)play(B.blub,0.12,0.8+Math.random()*0.6);bubs.splice(i,1)}
const m=new THREE.Matrix4(),q=new THREE.Quaternion();
for(let i=0;i<BN;i++){const b=bubs[i];m.compose(b?wv.set(b.x,b.y,b.z):wv.set(0,-1,0),q,b?wv2.set(b.r,b.r*0.85,b.r):wv2.set(0,0,0));bub.setMatrixAt(i,m)}bub.instanceMatrix.needsUpdate=true;
// salt grains and drops fall into the water
for(const g of parts){g.vy-=9.81*dt*0.5;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;g.l-=dt}
for(let i=parts.length-1;i>=0;i--){const g=parts[i];if(g.l<=0||(g.y<WS&&g.prevY>=WS)||g.y<FY){if(g.y<WS+0.01&&Math.random()<0.08)ring(g.x,g.z,0.04,0.3);parts.splice(i,1)}else g.prevY=g.y}
for(let i=0;i<PN;i++){const g=parts[i];pPos[i*3]=g?g.x:0;pPos[i*3+1]=g?g.y:-1;pPos[i*3+2]=g?g.z:0}pGeo.attributes.position.needsUpdate=true;
for(const r of rings){if(r.a>8)continue;r.a+=dt;const k=r.a/1.4;if(k>=1){r.r.visible=false;r.a=9;continue}const s=0.005+r.R*ease(k);r.r.scale.set(s,1,s);r.r.position.set(r.x,WS+0.0006,r.z);r.r.material.opacity=r.o*(1-k)}
// pushing on with the piston home
if(pushX>0){const nB=Math.floor(pushX*220);if(nB>0){for(let i=0;i<nB;i++)spawnBubble();pushX-=nB/220;if(!ev.bubSaid&&time>quietT){ev.bubSaid=true;say(T.bubble,award('bubble'))}}}}
function pourStep(dt){const P=pour;if(!P){jarC.position.lerp(JAR,1);jarC.rotation.set(0,0,0);return}P.k+=dt;const k=P.k,UP=v(0.24,TOP+0.075,-0.01);
const a=ease(clamp(k/0.7,0,1)),b=ease(clamp((k-3.1)/0.7,0,1));jarC.position.lerpVectors(JAR,UP,a-b);jarC.position.y+=Math.sin(Math.PI*clamp(k/0.7,0,1))*0.04;
const tilt=2.3*ease(clamp((k-0.6)/0.35,0,1))*(1-ease(clamp((k-2.75)/0.35,0,1))),sh=k>0.95&&k<2.75?Math.sin(k*28)*0.08:0;jarC.rotation.z=tilt+sh;
if(k>0.95&&k<2.75){if(Math.floor((k-dt)*9)!==Math.floor(k*9))play(B.clack,0.05,1.8);jarG.localToWorld(wv.set(0,0.095,0));for(let i=0;i<3;i++)if(parts.length<PN)parts.push({x:wv.x+(Math.random()-0.5)*0.02,y:wv.y,z:wv.z+(Math.random()-0.5)*0.02,vx:(Math.random()-0.5)*0.05,vy:-0.1-Math.random()*0.1,vz:(Math.random()-0.5)*0.05,l:2})}
if(!P.set&&k>1.6){P.set=true;S.sea=true;loadsUI();if(!guess)say(S.mode==='play'?T.seaS:T.seaL)}
if(k>3.8){pour=null;P.done?.()}}
function cargoStep(dt){for(const c of cargo){const t=c.on?1:0;const was=c.s;c.s=clamp(c.s+clamp(t-c.s,-dt/0.9,dt/0.9),0,1);const e=ease(c.s);
subIn.localToWorld(wv.copy(deckLoc(c.i)));const tp=trayPos(c.i);c.c.position.lerpVectors(tp,wv,e);c.c.position.y+=Math.sin(Math.PI*c.s)*Math.max(0.04,0.56-Math.min(tp.y,wv.y)-0.1);
c.c.quaternion.slerpQuaternions(new THREE.Quaternion(),subIn.getWorldQuaternion(new THREE.Quaternion()),e);
if(was<1&&c.s>=1){clack();if(frac<0.999)ring(wv.x,wv.z,0.07,0.4)}if(was>0&&c.s<=0)clack()}}

/* ---------- events, hints and badges ---------- */
function events(dt){if(time<quietT||liftK>0.001)return;const mode=S.mode,nc=nCargo(),bot=onBottom(),srf=surfaced();
if(!ev.sinkSaid&&!srf&&vy<-0.03&&!guess){ev.sinkSaid=true;say(mode==='play'?T.sinkPlay:T.sinkStart)}
if(bot&&!ev.wasBottom){ev.wasBottom=true;if(!KIT.has('sink'))say(mode==='deep'?T.bottomDeep:T.bottom,award('sink'))}
if(srf&&ev.wasBottom&&Math.abs(vy)<0.05){ev.wasBottom=false;if(!KIT.has('rise')&&!guess)say(mode==='play'?T.risePlay:T.rise,award('rise'))}
const mid=y>YMIN+0.03&&y<WS-R0-0.035&&Math.abs(vy)<0.02&&!bot;ev.hoverT=mid?ev.hoverT+dt:0;if(ev.hoverT>3&&!ev.hoverSaid){ev.hoverSaid=true;say(T.hover,award('hover'))}
if(mode==='deep'&&!ev.compSaid&&y<YMIN+0.1&&vy<-0.008&&Math.abs(net)<12&&!guess){ev.compSaid=true;say(T.compress)}
ev.heavyT=nc===3&&rho()<1.01&&p<0.05&&bot?ev.heavyT+dt:0;if(ev.heavyT>2.5&&time-ev.heavyAt>30&&!guess){ev.heavyAt=time;say(T.heavy,award('heavy'))}
ev.c2T=nc>=2&&srf&&Math.abs(vy)<0.02?ev.c2T+dt:0;if(ev.c2T>1.2&&!KIT.has('cargo'))say(T.cargo2,award('cargo'));
ev.seaT=nc===3&&S.sea&&seaK>0.95&&srf&&Math.abs(vy)<0.03?ev.seaT+dt:0;if(ev.seaT>1&&!KIT.has('sea')&&!guess)say(T.seaFloat,award('sea'))}

/* ---------- draw ---------- */
let tubeKey='';const bq=new THREE.Quaternion();
function draw(dt){
const sY=visY(),srfK=clamp(1-Math.abs(sY-(WS-0.022))/0.03,0,1)*(liftK>0.001?0:1);
subG.position.set(SX,sY+Math.sin(time*2.1)*0.0018*srfK,0);
subIn.rotation.z+=((clamp(vy*0.9,-0.07,0.07)+Math.sin(time*1.3)*0.012*srfK)-subIn.rotation.z)*(1-Math.exp(-dt*3));subIn.rotation.x=Math.sin(time*1.7+1)*0.02*srfK;
propW*=Math.exp(-dt*0.8);propA+=propW*dt;propR.rotation.x=propA;
// water in the ballast tank
const f=wb/CAP,u=segU(f),hh=-RI+2*RI*u;subG.updateMatrixWorld(true);tankP.localToWorld(wv.set(0,hh,0));clipP.constant=f>0.995?9:wv.y;
inW.visible=f>0.004;inS.visible=f>0.004&&f<0.996;inS.position.set(0,hh,0);inS.scale.set(0.116,1,Math.max(0.001,2*Math.sqrt(Math.max(0,RI*RI-hh*hh))));
// syringe
plG.position.x=-0.048+p*0.088;
// water colour: fresh to sea
seaK+=((S.sea?1:0)-seaK)*(1-Math.exp(-dt*(pour?1.6:2.5)));waterM.color.copy(FRESH).lerp(SALTY,seaK);surfM.color.copy(FRESHS).lerp(SALTYS,seaK);
nTex.offset.set(time*0.012,time*0.006);nTex2.offset.set(-time*0.009,time*0.011);cauU.u.value=time;
// tube from the nozzle, over the rim, down to the fitting
fit.localToWorld(wv.set(0,0.015,0));const key=wv.toArray().map(x=>x.toFixed(4)).join();
if(key!==tubeKey){tubeKey=key;const F0=wv.clone(),N0=v(SYR.x-0.075,SYR.y,SYR.z),mx=0.375+(F0.x-0.375)*0.45,my=Math.max(F0.y+0.06,Math.min(TOP-0.02,(TOP+F0.y)/2+0.06));
const c=new THREE.CatmullRomCurve3([N0,v(N0.x-0.02,N0.y+0.012,N0.z-0.003),v(0.43,0.27,0.05),v(0.408,TOP+0.014,0.035),v(0.37,TOP-0.006,0.028),v(mx,my,0.018),v(F0.x+0.025,F0.y+0.03,0.006),F0],false,'centripetal');
tube.geometry.dispose();tube.geometry=new THREE.TubeGeometry(c,90,0.0038,8)}
// force arrows
const showF=S.mode!=='play'&&liftK<0.001&&!exploded&&!find;arB.g.visible=arW.g.visible=showF;
if(showF){const L=F2=>0.03+clamp((F2-850)/250,0,1.25)*0.09,lb=L(Bg),lw=L(Wg);arB.g.position.set(SX,sY+R0+0.006,0);arW.g.position.set(SX,sY-R0-0.006,0);setArrow(arB,lb);setArrow(arW,lw);
arB.g.updateMatrixWorld();arW.g.updateMatrixWorld();
for(const[a,L2,t]of[[arB,lb,S.mode==='deep'?`浮力 ${Bg.toFixed(0)} 克`:'浮力'],[arW,lw,S.mode==='deep'?`重力 ${Wg.toFixed(0)} 克`:'重力']]){a.g.localToWorld(wv.set(0,L2+0.012,0)).project(cam);a.lb.textContent=t;a.lb.classList.add('on');a.lb.style.transform=`translate(${((wv.x+1)/2*innerWidth).toFixed(1)}px,${((1-wv.y)/2*innerHeight).toFixed(1)}px) translate(-50%,-50%)`}}
else{arB.lb.classList.remove('on');arW.lb.classList.remove('on')}
// panel
const dTop=Math.max(0,WS-(y+R0));$('#mB').style.width=(clamp((Bg-850)/250,0,1)*100).toFixed(1)+'%';$('#mW').style.width=(clamp((Wg-850)/250,0,1)*100).toFixed(1)+'%';$('#mD').style.width=(clamp(dTop/(WS-YMIN-R0),0,1)*100).toFixed(1)+'%';
const bot=onBottom(),srf=surfaced();let st,cls='';
if(liftK>0.001){st='拿出水面了';}else if(bot&&net<-1){st='重力比浮力大：沉在水底';cls='dn'}else if(srf&&Math.abs(vy)<0.02){st='浮在水面：浮力和重力一样大'}else if(net>2){st='浮力比重力大：往上浮';cls='up'}else if(net<-2){st='重力比浮力大：往下沉';cls='dn'}else st='浮力和重力差不多：停在水中';
const stE=$('#st');if(stE.textContent!==st){stE.textContent=st;stE.className='st '+cls}
if(S.mode==='deep'){$('#tB').textContent=`浮力 ${Bg.toFixed(0)} 克`;$('#tW').textContent=`重力 ${Wg.toFixed(0)} 克`;$('#tD').textContent=`深度 ${(dTop*100).toFixed(1)} 厘米`;
$('#rd').innerHTML=`<span>水舱里的水</span><b>${wb.toFixed(0)} 毫升</b><span>排开的水</span><b>${(VH*frac+VCG*nCargo()).toFixed(0)} 毫升</b><span>水的密度</span><b>${rho().toFixed(3)} 克/毫升</b><span>水舱处水压</span><b>${(P0+rho()*9.81*Math.max(0,WS-y)).toFixed(1)} 千帕</b>`}
else{$('#tB').textContent='浮力：水往上托';$('#tW').textContent='重力：往下拉';$('#tD').textContent='潜得多深'}
// syringe control
$('#sPl').setAttribute('transform',`translate(${(28+p*STROKE).toFixed(1)} 0)`);$('#sAir').setAttribute('width',(6+p*STROKE).toFixed(1));syr.setAttribute('aria-valuenow',Math.round(p*CAP));
// gurgle
if(gur&&ac){const a=Math.abs(flow)/70;gur.g.gain.setTargetAtTime(profile.sound&&liftK<0.01?Math.min(1,a)*0.06:0,ac.currentTime,0.08);gur.f.frequency.setTargetAtTime(220+a*260+Math.sin(time*23)*60,ac.currentTime,0.05)}
// splash when the hull breaks the surface
const topOut=y+R0>WS;if(topOut&&!ev.surfTop&&vy>0.03&&liftK<0.001){ring(SX,0,0.14,0.55);ring(SX+0.1,0.02,0.1,0.35);play(B.splash,clamp(vy*3,0.1,0.4),1)}ev.surfTop=topOut}

/* ---------- resize & theme ---------- */
function resize(){const W=innerWidth,Hh=innerHeight;R.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix();F.snap()}
addEventListener('resize',resize);onTheme(ST.theme);

/* ---------- loop ---------- */
const clock=new THREE.Clock();let first=true;
function frame(){const dt=Math.min(clock.getDelta(),0.05);time+=dt;
if(liftK>0.001||liftT)liftStep(dt);else physics(dt);
cargoStep(dt);pourStep(dt);fx(dt);guessStep(dt);events(dt);
PK.update(dt,time);DK.update(dt);draw(dt);F.update(dt);
// the close-up view follows the submarine up and down
const vy2=visY();if(F.view==='near'&&lastVis!=null&&!dragging){cam.position.y+=vy2-lastVis;ctl.target.y+=vy2-lastVis}lastVis=vy2;
ctl.update();if(sel&&cardT>0){cardT-=dt;if(cardT<=0)select(null)}
R.render(scene,cam);drawFx(dt);PK.labels(cam,!find&&S.mode!=='play');
if(first){first=false;$('#load').classList.add('done');clearTimeout(window.__lt)}
requestAnimationFrame(frame)}

function allLines(){const L=[...Object.values(T),...Object.values(VOICES)];for(const k in INFO){const[n,a,b]=INFO[k];L.push(n,a,b,fPrompt(n),fRight(n),needLine(n))}TASKS.forEach(t=>L.push(taskLine(t[1])));return[...new Set(L)]}
window.__sub={lines:allLines,pick:(x,y)=>DK.pick(x,y),dist:id=>{const q=PK.parts.find(q=>q.id===id);return[DK.dist(q),q.objs[0].off.length(),q.e]},grip:(id,h)=>DK.grip(PK.parts.find(q=>q.id===id),h),home:()=>PK.parts.filter(q=>q.home).map(q=>q.id),hash:hsh,pt:id=>PK.screen(id,cam),view:n=>{F.go(n,0.01)},
set:o=>{if(o.pT!=null)pT=o.pT;if(o.p!=null){p=pT=o.p}if(o.cargo)o.cargo.forEach((c,k)=>setCargo(k,!!c));if(o.sea!=null){if(o.sea&&!S.sea)startPour();if(!o.sea){S.sea=false;loadsUI()}}if(o.push)pushPast(o.push)},
labels:()=>PK.parts.map(q=>[q.id,q.e.toFixed(2),q.lb.className]),
state:()=>({y:+y.toFixed(4),vy:+vy.toFixed(4),wb:+wb.toFixed(1),p:+p.toFixed(3),B:+Bg.toFixed(1),W:+Wg.toFixed(1),net:+net.toFixed(1),n:nCargo(),sea:S.sea,seaK:+seaK.toFixed(2),bottom:onBottom(),surfaced:surfaced(),lift:+liftK.toFixed(2),exploded,home:PK.parts.filter(q=>q.home).length,guess:guess&&guess.st,find:!!find,found:found.size,cur:profile.cur,pl:KIT.P,view:F.view,bubbles:bubs.length,pour:!!pour})};
function start(d){if(d&&typeof d==='object'&&['play','deep'].includes(d.mode))S.mode=d.mode;
setMode(S.mode,false);loadsUI();voiceUI();KIT.plUI();resize();requestAnimationFrame(frame)}
window.claude?.hot?.snapshot?.(()=>({mode:S.mode}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
