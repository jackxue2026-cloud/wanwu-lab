// 修一块旧表 · the watch and the bench, modelled in millimetres.
// The watch is built back-up (case back on top, dial facing the mat); a flip shows the dial.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU=Math.PI*2;
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,k)=>a+(b-a)*k;
const rnd=(a,b)=>a+Math.random()*(b-a);
const V2=(r,y)=>new THREE.Vector2(r,y);

export function buildWorld(scene,R){
const aniso=R.capabilities.getMaxAnisotropy();
function tex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:!!o.read});draw(g,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;t.anisotropy=aniso;
  if(o.rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(o.rep[0],o.rep[1])}t.canvas=c;t.g=g;return t}
const gray=v=>{v=Math.max(0,Math.min(255,v|0));return`rgb(${v},${v},${v})`};

/* ---------------- surface finishes ---------------- */
// circumferential brushing for lathe surfaces (u runs around, v along the profile): rows of streaks + scratches
const brushR=tex(64,1024,(g,w,h)=>{for(let y=0;y<h;y++){g.fillStyle=gray(70+Math.random()*60);g.fillRect(0,y,w,1)}
  for(let i=0;i<40;i++){g.strokeStyle=gray(rnd(150,220));g.lineWidth=rnd(.5,1.5);g.beginPath();const y=rnd(0,h);g.moveTo(0,y);g.lineTo(w,y+rnd(-30,30));g.stroke()}},{data:true,rep:[8,1]});
// straight brushing for flat parts and lugs
const brushS=tex(512,512,(g,w,h)=>{for(let y=0;y<h;y++){g.fillStyle=gray(70+Math.random()*55);g.fillRect(0,y,w,1)}
  for(let i=0;i<30;i++){g.strokeStyle=gray(rnd(150,230));g.lineWidth=rnd(.5,1.4);g.beginPath();const x=rnd(0,w),y=rnd(0,h),a=rnd(0,TAU),l=rnd(20,140);g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}},{data:true,rep:[1,1]});
// polished but lived-in: mostly smooth with hairlines
const polishR=tex(512,512,(g,w,h)=>{g.fillStyle=gray(26);g.fillRect(0,0,w,h);for(let i=0;i<160;i++){g.strokeStyle=gray(rnd(60,150));g.lineWidth=rnd(.4,1.2);g.beginPath();
  const x=rnd(0,w),y=rnd(0,h),a=rnd(0,TAU),l=rnd(10,90);g.moveTo(x,y);g.quadraticCurveTo(x+rnd(-20,20),y+rnd(-20,20),x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}},{data:true,rep:[3,1]});
// a knurled crown
const knurl=tex(256,16,(g,w,h)=>{for(let x=0;x<w;x+=8){const gr=g.createLinearGradient(x,0,x+8,0);gr.addColorStop(0,'#000');gr.addColorStop(.5,'#fff');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(x,0,8,h)}},{data:true,rep:[5,1]});

const std=(o)=>new THREE.MeshStandardMaterial(o),phys=o=>new THREE.MeshPhysicalMaterial(o);
const M={
  polish:std({color:0xdadcdf,metalness:1,roughness:.12,roughnessMap:polishR}),
  brushed:std({color:0xcfd1d4,metalness:1,roughness:1,roughnessMap:brushR,side:THREE.DoubleSide}),
  brushFlat:std({color:0xcfd1d4,metalness:1,roughness:.9,roughnessMap:brushS}),
  inner:std({color:0xa9acb0,metalness:1,roughness:.45,side:THREE.DoubleSide}),
  dark:std({color:0x0b0b0c,roughness:.6}),
  brass:std({color:0xbfa06a,metalness:1,roughness:.42}),
  gold:std({color:0xe8c278,metalness:1,roughness:.2,side:THREE.DoubleSide}),
  goldPol:std({color:0xf0cf86,metalness:1,roughness:.08}),
  steelPol:std({color:0xe4e6e9,metalness:1,roughness:.07}),
  blued:phys({color:0x23479e,metalness:.85,roughness:.18,clearcoat:.8,clearcoatRoughness:.1}),
  ruby:phys({color:0xb0102c,metalness:0,roughness:.04,clearcoat:1,clearcoatRoughness:0,emissive:0x3a0008,sheen:.4,sheenColor:0xff4060}),
  rubber:std({color:0x121212,roughness:.78}),
  ivory:std({color:0xe9e3d3,roughness:.5,side:THREE.DoubleSide}),
  wood:std({color:0x7a4b2a,roughness:.55}),
  glass:phys({color:0xffffff,metalness:0,roughness:0,transparent:true,opacity:.12,clearcoat:1,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.6}),
  ring:std({color:0x9a8a66,metalness:.6,roughness:.55,side:THREE.DoubleSide}),
  cloth:std({color:0x2b2e31,roughness:1}),
};
M.polish.side=THREE.DoubleSide;M.ruby.side=THREE.DoubleSide;
const mk=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o};
const lathe=(pts,m,seg=128)=>mk(new THREE.LatheGeometry(pts.map(([r,y])=>V2(r,y)),seg),m);
const P2=(x,z)=>new THREE.Vector2(x,-z);
const arc=(cx,cz,r,a0,a1,n=24)=>{const p=[];for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);p.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}return p};
const shapeOf=pts=>new THREE.Shape(pts.map(([x,z])=>P2(x,z)));
// a flat part with polished bevelled edges (anglage): caps get the finish, sides/bevel get mirror polish
function slab(shape,depth,mats,bevel=.1){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:40});
  g.rotateX(-Math.PI/2);g.translate(0,bevel,0);return mk(g,mats)}
function gearShape(r,n,{td=.35,hub=.8,spokes=4,club=false,rim=.8}={}){const s=new THREE.Shape(),ri=r-td;
  for(let i=0;i<n;i++){const a=i/n*TAU,st=TAU/n,pts=club?[[ri,0],[r,.42],[r*.985,.55],[ri,.62]]:[[ri,0],[ri+td*.35,.12],[r,.3],[r,.5],[ri+td*.35,.68],[ri,.8]];
    pts.forEach(([rr,f],j)=>{const x=Math.cos(a+f*st)*rr,y=Math.sin(a+f*st)*rr;i===0&&j===0?s.moveTo(x,y):s.lineTo(x,y)})}
  if(spokes){const ro=ri*rim,w=Math.max(.18,r*.06);for(let k=0;k<spokes;k++){const a0=k/spokes*TAU+w/ro*2,a1=(k+1)/spokes*TAU-w/ro*2,h=new THREE.Path();
    h.absarc(0,0,ro,a0,a1,false);h.absarc(0,0,hub+w,a1-w/(hub+w),a0+w/(hub+w),true);s.holes.push(h)}}
  return s}
// a wheel: toothed disc + pinion + polished arbor tip
function wheel(r,n,mat,o={}){const g=new THREE.Group(),h=o.h??.2;g.add(slab(gearShape(r,n,o),h,[mat.roughnessMap?discUV(mat,r):mat,M.goldPol],.025));
  if(o.pinion!==false){g.add(mk(new THREE.CylinderGeometry(o.pr??.45,o.pr??.45,.9,o.leaves??12),M.steelPol,0,-.3,0));
    g.add(mk(new THREE.CylinderGeometry(.16,.16,1.6,10),M.steelPol,0,.2,0))}return g}

/* ---------------- textures that make it read as a real watch ---------------- */
const BR=26.4,BS=1024,pxOf=(x,z,S=BS)=>[(x+BR/2)/BR*S,(z+BR/2)/BR*S];
// Côtes de Genève stripes and gold-filled engraving on the bridges
const stripes=(g,w,h,light)=>{g.save();g.translate(w/2,h/2);g.rotate(-.5);for(let x=-w;x<w;x+=44){const gr=g.createLinearGradient(x,0,x+44,0);
  if(light){gr.addColorStop(0,'#c2c4c7');gr.addColorStop(.5,'#f1f2f4');gr.addColorStop(1,'#bfc1c4')}else{gr.addColorStop(0,'#5a5a5a');gr.addColorStop(.5,'#2a2a2a');gr.addColorStop(1,'#5c5c5c')}
  g.fillStyle=gr;g.fillRect(x,-h,44,2*h)}g.restore()};
const bridgeT=tex(BS,BS,(g,w,h)=>{stripes(g,w,h,true);
  const txt=(s,x,z,a,sz)=>{const[px,py]=pxOf(x,z);g.save();g.translate(px,py);g.rotate(a);g.font=`700 ${sz}px Helvetica,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='rgba(50,36,14,.9)';g.fillText(s,1.5,1.5);g.fillStyle='#d6a94f';g.fillText(s,0,0);g.restore()};
  txt('SEVENTEEN  17  JEWELS',6.9,-1.9,-.05,25);txt('UNADJUSTED',8.4,6.6,-.95,21);txt('No. 40213',-8.8,-2.6,0,20);txt('F',-3.4,9.5,0,28);txt('S',-9.6,9.2,0,28)});
const bridgeR=tex(BS,BS,(g,w,h)=>stripes(g,w,h,false),{data:true});
for(const t of[bridgeT,bridgeR]){t.repeat.set(1/BR,1/BR);t.offset.set(.5,.5)}
// perlage on the main plate
const perl=(g,w,h,light)=>{g.fillStyle=light?'#c8cacd':'#555';g.fillRect(0,0,w,h);for(let y=0,row=0;y<h+40;y+=28,row++)for(let x=(row%2)*19;x<w+40;x+=38){
  const gr=g.createRadialGradient(x-6,y-6,1,x,y,28);if(light){gr.addColorStop(0,'#eef0f2');gr.addColorStop(.6,'#d0d2d5');gr.addColorStop(1,'#b5b7ba')}else{gr.addColorStop(0,'#222');gr.addColorStop(1,'#666')}
  g.fillStyle=gr;g.beginPath();g.arc(x,y,28,0,TAU);g.fill()}};
const plateT=tex(BS,BS,(g,w,h)=>perl(g,w,h,true)),plateR=tex(BS,BS,(g,w,h)=>perl(g,w,h,false),{data:true});
// sunray on the ratchet and crown wheels; circular graining on gilt wheels
const sun=tex(512,512,(g,w)=>{const c=w/2;g.fillStyle='#555';g.fillRect(0,0,w,w);for(let i=0;i<900;i++){const a=rnd(0,TAU);g.strokeStyle=gray(rnd(30,110));g.lineWidth=rnd(.6,1.6);g.beginPath();g.moveTo(c,c);g.lineTo(c+Math.cos(a)*c*1.5,c+Math.sin(a)*c*1.5);g.stroke()}},{data:true});
const grain=tex(512,512,(g,w)=>{const c=w/2;g.fillStyle='#666';g.fillRect(0,0,w,w);for(let r=2;r<c*1.5;r+=1.3){g.strokeStyle=gray(rnd(40,120));g.beginPath();g.arc(c,c,r,0,TAU);g.stroke()}},{data:true});
const steelSun=std({color:0xe2e4e7,metalness:1,roughness:1,roughnessMap:sun}),giltM=std({color:0xe6c07a,metalness:1,roughness:1,roughnessMap:grain});
const discUV=(m,r)=>{const t=m.roughnessMap.clone();t.needsUpdate=true;t.repeat.set(1/(2*r),1/(2*r));t.offset.set(.5,.5);const c=m.clone();c.roughnessMap=t;return c};
// case back: concentric brushing + engraving + wear
const lidT=tex(1024,1024,(g,w)=>{const c=w/2;g.fillStyle='#cfd1d4';g.fillRect(0,0,w,w);g.lineWidth=1.2;
  for(let r=1;r<c*1.45;r+=1.1){const l=186+Math.random()*46|0;g.strokeStyle=`rgba(${l},${l+1},${l+4},.6)`;g.beginPath();g.arc(c,c,r,0,TAU);g.stroke()}
  const ringTxt=(s,r,sz)=>{g.font=`600 ${sz}px Helvetica,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';let a=-Math.PI/2-g.measureText(s).width/r/2;
    for(const ch of s){const cw=g.measureText(ch).width;a+=cw/r/2;g.save();g.translate(c+Math.cos(a)*r,c+Math.sin(a)*r);g.rotate(a+Math.PI/2);
      g.fillStyle='rgba(255,255,255,.55)';g.fillText(ch,1,1);g.fillStyle='rgba(55,57,61,.92)';g.fillText(ch,0,0);g.restore();a+=cw/r/2}};
  ringTxt('STAINLESS STEEL  ·  WATER RESISTANT  ·  17 JEWELS  ·  SHOCK PROTECTED  ·  ANTIMAGNETIC  ·',398,30);
  g.strokeStyle='rgba(60,62,66,.55)';g.lineWidth=2;for(const r of[360,436]){g.beginPath();g.arc(c,c,r,0,TAU);g.stroke()}
  g.font='600 34px Helvetica,Arial,sans-serif';g.textAlign='center';g.fillStyle='rgba(55,57,61,.85)';g.fillText('No. 4 0 2 1 3',c,c+40);g.font='600 22px Helvetica,Arial,sans-serif';g.fillText('REF. 1962',c,c+86);
  for(let i=0;i<260;i++){const x=rnd(60,w-60),y=rnd(60,w-60),a=rnd(0,TAU),l=rnd(8,80);g.strokeStyle=`rgba(255,255,255,${rnd(.08,.32)})`;g.lineWidth=rnd(.5,1.4);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}});
// an aged cream dial (applied indices are 3D, so only the printing lives here)
const dialT=tex(1024,1024,(g,w)=>{const c=w/2,gr=g.createRadialGradient(c*.85,c*.8,40,c,c,c);gr.addColorStop(0,'#f2e9d3');gr.addColorStop(1,'#dbcba6');g.fillStyle=gr;g.fillRect(0,0,w,w);
  for(let i=0;i<80;i++){const x=rnd(0,w),y=rnd(0,w),r=rnd(10,120),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(150,110,55,${rnd(.04,.15)})`);q.addColorStop(1,'rgba(150,110,55,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<70;i++){g.fillStyle=`rgba(120,85,40,${rnd(.15,.4)})`;g.beginPath();g.arc(rnd(60,w-60),rnd(60,w-60),rnd(.8,3),0,TAU);g.fill()}
  g.strokeStyle='#3a3127';g.lineWidth=2.2;for(const r of[462,496]){g.beginPath();g.arc(c,c,r,0,TAU);g.stroke()}
  for(let i=0;i<60;i++){const a=i/60*TAU;g.lineWidth=i%5?2.4:5;g.beginPath();g.moveTo(c+Math.sin(a)*466,c-Math.cos(a)*466);g.lineTo(c+Math.sin(a)*492,c-Math.cos(a)*492);g.stroke()}
  g.fillStyle='#463a2d';g.textAlign='center';g.font='600 30px Georgia,serif';g.fillText('ANTIMAGNETIC',c,c-205);g.font='600 26px Helvetica,Arial,sans-serif';g.fillText('17  JEWELS',c,c+232)});

/* ---------------- the bench ---------------- */
const matT=tex(512,512,(g,w,h)=>{g.fillStyle='#22352e';g.fillRect(0,0,w,h);const id=g.getImageData(0,0,w,h),d=id.data;
  for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n}g.putImageData(id,0,0)},{rep:[10,10]});
const mat=new THREE.Mesh(new THREE.PlaneGeometry(900,900).rotateX(-Math.PI/2),std({map:matT,roughness:.94}));mat.receiveShadow=true;scene.add(mat);
const at=(o,x,y,z)=>{o.position.set(x,y,z);scene.add(o);return o};
const L={DISH:V(-35,0,22),LIDREST:V(-37,0,-17),HOLDER:V(42,0,17),CUP:V(67,0,39),CLOTH:V(56,0,-24)};
at(lathe([[0,1.0],[8,1.0],[11.4,2.2],[13.1,4.3],[13.7,4.65],[14.2,4.4],[12.4,1.5],[8.4,.15],[0,.15]],M.brushed,96),L.DISH.x,0,L.DISH.z);
at(lathe([[0,.9],[4.6,.9],[6.6,2.4],[7.6,3.6],[8.0,3.8],[8.3,3.5],[7.2,1.2],[4.8,.1],[0,.1]],M.brushed,72),L.CUP.x,0,L.CUP.z);
at(lathe([[0,3.4],[13.6,3.4],[13.6,6.5],[16.2,6.5],[16.8,6.0],[16.8,.5],[16.3,0],[0,0]],M.ivory,96),L.HOLDER.x,0,L.HOLDER.z);
{const clT=tex(256,256,(g,w,h)=>{g.fillStyle='#2e3236';g.fillRect(0,0,w,h);for(let i=0;i<w;i+=2){g.fillStyle=`rgba(255,255,255,${rnd(.01,.05)})`;g.fillRect(i,0,1,h);g.fillStyle=`rgba(0,0,0,${rnd(.02,.08)})`;g.fillRect(0,i,w,1)}},{rep:[6,4]});
  M.cloth.map=clT;M.cloth.color.set(0xffffff);
  const cl=mk(new RoundedBoxGeometry(66,.6,42,2,.3),M.cloth);cl.castShadow=false;at(cl,L.CLOTH.x,.3,L.CLOTH.z)}

/* ---------------- the watch ---------------- */
const W=new THREE.Group();scene.add(W);
// case: polished bezel and chamfers, brushed flanks and top, plain inner wall
W.add(lathe([[16.2,.45],[16.4,0],[17.4,0],[18.9,.6],[19.55,1.6],[19.6,2.0]],M.polish));
W.add(lathe([[19.6,2.0],[20.1,3.3],[20.15,5.5],[20.1,7.6],[19.65,9.05]],M.brushed));
W.add(lathe([[19.65,9.05],[19.05,9.6]],M.polish));
W.add(lathe([[19.05,9.6],[16.25,9.6]],M.brushed));
W.add(lathe([[16.25,9.6],[16.2,2.0],[16.2,.45]],M.inner));
// domed acrylic crystal and the dial seat
W.add(lathe([[0,.05],[8,.18],[13,.42],[15.6,.75],[16.25,1.05]],M.glass,96));
W.add(mk(new THREE.CylinderGeometry(16.2,16.2,.6,64,1,true),M.dark,0,1.7,0));
// lugs: brushed tops, polished chamfered edges, spring-bar holes
const lugM=M.brushFlat;
for(const sx of[-1,1])for(const sz of[-1,1]){const l=mk(new RoundedBoxGeometry(3.3,5.4,8,5,1.0),lugM,sx*10.5,5.5,sz*21.4);W.add(l);
  W.add(mk(new THREE.CylinderGeometry(.42,.42,.12,16).rotateZ(Math.PI/2),M.dark,sx*12.17,5.5,sz*23.6))}
// crown on its stem
const CROWN=new THREE.Group();CROWN.position.set(23.6,5.5,0);W.add(CROWN);
W.add(mk(new THREE.CylinderGeometry(.9,.9,2.4,24).rotateZ(Math.PI/2),M.steelPol,21.1,5.5,0));
{const kn=M.polish.clone();kn.bumpMap=knurl;kn.bumpScale=3;
  CROWN.add(mk(new THREE.CylinderGeometry(2.9,2.9,3.2,64).rotateZ(Math.PI/2),[kn,M.polish,M.polish]));
  CROWN.add(mk(new THREE.CylinderGeometry(2.4,2.75,.5,64).rotateZ(Math.PI/2),M.polish,1.8,0,0))}
W.add(lathe([[13.1,2.3],[16.2,2.3],[16.2,5.9],[13.1,5.9],[13.1,2.3]],M.ring,96));
const holeAt=i=>{const a=Math.PI/4+i*Math.PI/2;return[Math.cos(a)*17.3,Math.sin(a)*17.3]};
for(let i=0;i<4;i++){const[x,z]=holeAt(i);W.add(mk(new THREE.CylinderGeometry(.55,.55,.05,16),M.dark,x,9.62,z))}

/* ---------------- the movement ---------------- */
const MV=new THREE.Group();W.add(MV);
const part=(id,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);g.userData.part=id;MV.add(g);return g};
{const side=std({color:0xc8cacd,metalness:1,roughness:.35}),top=std({color:0xffffff,metalness:1,roughness:.9,map:plateT,roughnessMap:plateR});
  MV.add(mk(new THREE.CylinderGeometry(13,13,3.3,128),[side,top,side],0,3.95,0))}
const bridgeM=std({color:0xffffff,metalness:1,roughness:.55,map:bridgeT,roughnessMap:bridgeR});
const BM=[bridgeM,M.steelPol];
// mainspring barrel (hidden under its bridge until that comes off)
const barrel=part('barrel',-2,5.62,-5.5);{const b=wheel(5.3,78,giltM,{td:.22,spokes:0,h:.9,pinion:false});barrel.add(b);
  barrel.add(mk(new THREE.CylinderGeometry(4.6,4.6,.05,64),giltM,0,.93,0));barrel.add(mk(new THREE.CylinderGeometry(1.1,1.1,.2,24),M.steelPol,0,.95,0))}
const fourth=part('fourth',6.4,5.62,5.6);fourth.add(wheel(2.5,64,giltM,{td:.15,hub:.45,spokes:4}));
// barrel bridge with the click (pawl) that clicks on the ratchet
const barrelBridge=part('barrelBridge',0,5.6,0);
barrelBridge.add(slab(shapeOf([...arc(0,0,12.7,TAU*190/360,TAU*352/360,48),[9.2,-1.2],[4.8,-.7],[.2,-.5],[-4.8,-.9],[-9,-1.7]]),.85,BM,.1));
const CLICK=new THREE.Group();CLICK.position.set(3.6,1.06,-2.2);barrelBridge.add(CLICK);
CLICK.add(slab(shapeOf([[0,-.3],[-.2,.3],[-1.6,.5],[-2.3,.15],[-1.5,-.25]]),.25,[M.steelPol,M.steelPol],.03));
CLICK.add(mk(new THREE.CylinderGeometry(.4,.4,.3,16),M.blued,0,.25,0));
// train bridge with its jewels
const trainBridge=part('trainBridge',0,5.6,0);
trainBridge.add(slab(shapeOf([[2,.7],[12.55,.7],...arc(0,0,12.6,.07,TAU*55/360,20).slice(1),[1.8,9.7],[.9,5.2]]),.85,BM,.1));
const jewelOn=(g,x,y,z,big)=>{g.add(mk(new THREE.CylinderGeometry(big?.98:.8,big?.98:.8,.14,32),M.goldPol,x,y,z));
  g.add(lathe([[0,.2],[.25,.18],[.42,.08],[.44,0]],M.ruby,24).translateX(x).translateY(y+.06).translateZ(z));g.add(mk(new THREE.CylinderGeometry(.07,.07,.02,8),M.dark,x,y+.27,z))};
jewelOn(trainBridge,2.6,1.07,3.2);jewelOn(trainBridge,6.4,1.07,5.6);jewelOn(trainBridge,7.7,1.07,2.0);
// wheels on the plate
const ratchet=part('ratchet',-2,6.67,-5.5);ratchet.add(slab(gearShape(4.8,52,{td:.3,spokes:0}),.4,[discUV(steelSun,4.8),M.steelPol],.03));
const crownW=part('crownW',5.8,6.67,-6);crownW.add(slab(gearShape(2.25,28,{td:.24,spokes:0}),.36,[discUV(steelSun,2.25),M.steelPol],.03));
const third=part('third',2.6,5.62,3.2);third.add(wheel(2.75,72,giltM,{td:.15,hub:.5,spokes:4}));
const escape=part('escape',-1.2,5.62,8.6);escape.add(wheel(1.75,15,M.steelPol,{td:.42,hub:.35,spokes:5,club:true,h:.16,pr:.3,leaves:7}));
jewelOn(MV,-1.2,5.6,8.6);for(const[x,z]of[[2.6,3.2],[6.4,5.6],[-6.5,6.2],[-3.1,8.0],[-2,-5.5]])jewelOn(MV,x,5.56,z,x===-2);
// pallet fork with its two ruby pallets
const fork=part('fork',-3.1,5.7,8.0);
fork.add(slab(shapeOf([[0,-.18],[2.2,-.1],[2.3,.1],[0,.18],[-2.0,.25],[-2.0,-.25]]),.12,[M.steelPol,M.steelPol],0));
for(const[x,z]of[[1.5,.55],[1.5,-.55]])fork.add(mk(new THREE.BoxGeometry(.25,.3,.6),M.ruby,x,.15,z));
fork.add(mk(new THREE.CylinderGeometry(.14,.14,1.2,8),M.steelPol,0,.2,0));
// balance cock carrying the balance wheel, hairspring, shock-protection spring and regulator
const cock=part('cock',0,5.75,0);
cock.add(slab(shapeOf([[-12.45,-1.2],[-9.6,-.7],[-5.5,4.7],...arc(-6.5,6.2,1.75,-.95,2.75,24).slice(1),[-8.6,5.7],[-12.0,3.4]]),1.55,BM,.1));
const BAL=new THREE.Group();BAL.position.set(-6.5,.2,6.2);cock.add(BAL);
BAL.add(lathe([[3.55,0],[4.05,0],[4.05,.42],[3.55,.42],[3.55,0]],M.gold,96));
BAL.add(mk(new THREE.BoxGeometry(7.2,.26,.42),M.gold,0,.2,0));
for(let i=0;i<18;i++){const a=i/18*TAU,s=mk(new THREE.CylinderGeometry(.16,.16,.42,10).rotateZ(Math.PI/2),M.goldPol,Math.cos(a)*4.22,.21,Math.sin(a)*4.22);s.rotation.y=-a;BAL.add(s)}
BAL.add(mk(new THREE.CylinderGeometry(.28,.28,1.5,12),M.steelPol,0,.25,0),mk(new THREE.CylinderGeometry(.75,.75,.12,24),M.steelPol,0,-.1,0));
const SPR=new THREE.Group();SPR.position.set(-6.5,.72,6.2);cock.add(SPR);
{const pts=[];for(let i=0;i<=1400;i++){const t=i/1400,a=t*TAU*13,r=.55+t*2.35;pts.push(V(Math.cos(a)*r,0,Math.sin(a)*r))}
  SPR.add(mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),1400,.028,4),std({color:0x9aa0ad,metalness:1,roughness:.25})))}
cock.add(mk(new THREE.BoxGeometry(.5,.8,.5),M.steelPol,-9.3,.95,7.5));  // hairspring stud
{const reg=mk(new THREE.BoxGeometry(4.6,.1,.3),M.steelPol,-4.4,1.9,8.1);reg.rotation.y=-.72;cock.add(reg)}
jewelOn(cock,-6.5,1.82,6.2,1);
cock.add(mk(new THREE.TorusGeometry(.95,.07,8,40,TAU*.8).rotateX(Math.PI/2),M.goldPol,-6.5,1.98,6.2));
// dial with applied faceted indices, faceted dauphine hands, red seconds hand
{MV.add(mk(new THREE.CircleGeometry(15.8,128).rotateX(Math.PI/2),std({map:dialT,roughness:.55}),0,2.0,0));
  MV.add(mk(new THREE.CylinderGeometry(15.8,15.8,.3,128),M.brass,0,2.16,0));
  const idx=new THREE.BoxGeometry(.75,.3,2.5);
  for(let i=0;i<12;i++){const a=i/12*TAU;for(const off of(i===0?[-.65,.65]:[0])){const o=mk(idx,M.goldPol);const r=12.4;
    o.position.set(Math.sin(a)*r+Math.cos(a)*off,1.84,Math.cos(a)*r-Math.sin(a)*off);o.rotation.y=a;MV.add(o)}}}
function dauphine(len,w,tail,h){const T=[0,0,len],L=[-w,0,0],Rr=[w,0,0],B=[0,0,-tail],C=[0,-h,0];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([T,L,C,T,C,Rr,B,C,L,B,Rr,C].flat(),3));g.computeVertexNormals();return g}
const handM=std({color:0xeedba6,metalness:1,roughness:.12,side:THREE.DoubleSide});
const hand=(geo,y)=>{const g=new THREE.Group();g.position.y=y;g.add(mk(geo,handM));MV.add(g);return g};
const HH=hand(dauphine(8,.8,1.3,.22),1.86),HM=hand(dauphine(12.2,.66,1.5,.2),1.7);
const HS=new THREE.Group();HS.position.y=1.55;MV.add(HS);
HS.add(mk(new THREE.BoxGeometry(.16,.05,15.5),std({color:0xa02a1c,metalness:.4,roughness:.3}),0,0,4.6),mk(new THREE.CylinderGeometry(.6,.6,.14,24),handM,0,-.04,0));

// dust lying on the movement
const DS=512,dustT=tex(DS,DS,(g,w)=>{const c=w/2;g.save();g.beginPath();g.arc(c,c,c-2,0,TAU);g.clip();
  g.fillStyle='rgba(122,112,94,.46)';g.fillRect(0,0,w,w);
  for(let i=0;i<70;i++){const x=rnd(0,w),y=rnd(0,w),r=rnd(15,70),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(140,128,108,.45)');q.addColorStop(1,'rgba(140,128,108,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
  for(let i=0;i<3200;i++){const l=rnd(70,190)|0;g.fillStyle=`rgba(${l},${l-6|0},${l-18|0},${rnd(.35,.9)})`;g.beginPath();g.arc(rnd(0,w),rnd(0,w),rnd(.4,1.8),0,TAU);g.fill()}
  for(let i=0;i<34;i++){let x=rnd(40,w-40),y=rnd(40,w-40),a=rnd(0,TAU);g.strokeStyle=`rgba(${rnd(170,215)|0},${rnd(165,205)|0},${rnd(150,190)|0},.8)`;g.lineWidth=rnd(.8,1.8);g.beginPath();g.moveTo(x,y);
    for(let k=0;k<14;k++){a+=rnd(-.6,.6);x+=Math.cos(a)*rnd(4,9);y+=Math.sin(a)*rnd(4,9);g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<10;i++){const x=rnd(60,w-60),y=rnd(60,w-60);for(let k=0;k<60;k++){g.fillStyle=`rgba(${rnd(150,200)|0},${rnd(145,190)|0},${rnd(130,170)|0},.5)`;g.beginPath();g.arc(x+rnd(-14,14),y+rnd(-14,14),rnd(1,3.5),0,TAU);g.fill()}}
  g.restore()},{read:true});
const dust=mk(new THREE.CircleGeometry(13.2,64).rotateX(-Math.PI/2),std({map:dustT,transparent:true,roughness:1,depthWrite:false}),0,7.95,0);
dust.castShadow=false;dust.renderOrder=2;MV.add(dust);

// case back with its gasket and opening notch
const LID=new THREE.Group();W.add(LID);LID.position.y=9.6;
{const lidM=std({color:0xe4e6e9,metalness:1,roughness:.3,map:lidT});
  LID.add(lathe([[18.3,0],[18.6,.3],[18.6,.85],[18.2,1.15],[16.0,1.3]],M.polish));
  LID.add(mk(new THREE.CircleGeometry(16.0,128).rotateX(-Math.PI/2),lidM,0,1.305,0));
  LID.add(mk(new THREE.CircleGeometry(18.3,96).rotateX(Math.PI/2),std({color:0xc4c6c9,metalness:1,roughness:.45}),0,0,0));
  LID.add(mk(new THREE.TorusGeometry(16.55,.42,12,96).rotateX(Math.PI/2),M.rubber,0,-.1,0));
  LID.add(mk(new THREE.BoxGeometry(2.4,.55,.7),M.dark,0,.55,18.45));
  for(let i=0;i<4;i++){const[x,z]=holeAt(i);LID.add(mk(new THREE.CylinderGeometry(1.2,1.2,.04,24),M.dark,x,1.12,z))}}

/* ---------------- screws ---------------- */
function screwMesh(s=1,head=M.polish){const g=new THREE.Group(),r=1.1,d=.15,a=Math.acos(d/r);
  const half=(a0,a1)=>{const sh=new THREE.Shape();sh.absarc(0,0,r,a0,a1,false);sh.closePath();return sh};
  const hg=new THREE.ExtrudeGeometry([half(-a,a),half(Math.PI-a,Math.PI+a)],{depth:.36,bevelEnabled:true,bevelThickness:.1,bevelSize:.08,bevelSegments:3,curveSegments:24});
  hg.rotateX(-Math.PI/2);g.add(mk(hg,head,0,.3,0));g.add(mk(new THREE.CylinderGeometry(r,r,.3,32),head,0,.15,0));
  const pts=[];for(let i=0;i<=34;i++)pts.push(V2(i%2?.42:.52,-i*.1));pts.push(V2(0,-3.45));
  g.add(mk(new THREE.LatheGeometry(pts.reverse(),20),M.steelPol));g.scale.setScalar(s);return g}
const screws=[];
const addScrew=(o)=>{const g=screwMesh(o.s,o.head);o.par.add(g);const s=Object.assign({g,ang:rnd(0,TAU),turn:0,strain:0,broke:false,next:0,wrong:0,grain:0,state:'in'},o);
  s.home=V(o.x,o.y,o.z);s.T=o.turns*TAU;s.next=TAU/6;screws.push(s);return s};
for(let i=0;i<4;i++){const[x,z]=holeAt(i);addScrew({kind:'case',par:W,x,y:10.82,z,s:1,head:M.polish,turns:2.5,pitch:.42,
  slot:[[-3,-1.5,.6],[3.2,1.4,2.4],[.2,4.2,1.2],[-1.2,-4.6,-.8]][i]})}
const mvScrew=(id,part,x,y,z,o={})=>addScrew(Object.assign({kind:'mv',id,part,par:MV,x,y,z,s:.6,head:M.blued,turns:1.3,pitch:.3},o));
mvScrew('cockS','cock',-10.6,7.5,1.2);
mvScrew('ratS','ratchet',-2,7.12,-5.5,{s:1.05,head:M.steelPol,turns:1.1});
mvScrew('crS','crownW',5.8,7.08,-6,{s:.72,head:M.steelPol,lh:true});
mvScrew('bb1','barrelBridge',-9.4,6.65,-5.4);mvScrew('bb2','barrelBridge',9.6,6.65,-3.5);mvScrew('bb3','barrelBridge',.6,6.65,-10.6);
mvScrew('tb1','trainBridge',10.4,6.65,3.2);mvScrew('tb2','trainBridge',4.3,6.65,9.2);
screws.filter(s=>s.kind==='mv').forEach((s,i)=>{const a=i/8*TAU;s.cupAt=[Math.cos(a)*rnd(1.5,3.5),Math.sin(a)*rnd(1.5,3.5)]});

// parts that come out, in a sensible order, and where each one lies on the cloth
const PARTS=[
  {id:'cock',g:cock,name:'摆轮夹板和摆轮',needs:[],mat:[33,-14]},
  {id:'fork',g:fork,name:'擒纵叉',needs:['cock'],mat:[42,-14]},
  {id:'escape',g:escape,name:'擒纵轮',needs:['fork'],mat:[49,-14]},
  {id:'ratchet',g:ratchet,name:'棘轮',needs:[],mat:[58,-13]},
  {id:'crownW',g:crownW,name:'小钢轮',needs:[],mat:[68,-13]},
  {id:'trainBridge',g:trainBridge,name:'轮系夹板',needs:[],mat:[77,-31]},
  {id:'third',g:third,name:'三轮',needs:['trainBridge'],mat:[75,-14]},
  {id:'fourth',g:fourth,name:'四轮',needs:['trainBridge'],mat:[82,-14]},
  {id:'barrelBridge',g:barrelBridge,name:'条盒夹板',needs:['ratchet','crownW'],mat:[37,-32]},
  {id:'barrel',g:barrel,name:'发条盒',needs:['barrelBridge'],mat:[57,-31]},
];
for(const p of PARTS){p.home=p.g.position.clone();p.state='in';p.screws=screws.filter(s=>s.part===p.id);
  // lay each part so its visible middle sits on its spot (bridge groups are centred on the movement axis)
  const bx=new THREE.Box3().setFromObject(p.g),c=bx.getCenter(V());p.mat=[p.mat[0]-(c.x-p.home.x),p.mat[1]-(c.z-p.home.z)];p.restY=.62+(p.home.y-bx.min.y)}

// tools: magnetised screwdriver, case knife, soft brush, tweezers
const DRV={o:new THREE.Group(),spin:new THREE.Group()};
{const knm=M.polish.clone();knm.bumpMap=knurl;knm.bumpScale=3;
  DRV.spin.add(mk(new THREE.BoxGeometry(1.9,1.3,.2),M.steelPol,0,.65,0),mk(new THREE.CylinderGeometry(.5,.55,19,16),M.steelPol,0,10.5,0),
    mk(new THREE.CylinderGeometry(2.2,.6,3,24),M.steelPol,0,21,0),mk(new THREE.CylinderGeometry(2.6,2.6,36,40),[knm,M.polish,M.polish],0,40.5,0),
    mk(new THREE.CylinderGeometry(2.75,2.75,3.2,40),std({color:0x2f6bd2,metalness:.6,roughness:.3}),0,60,0))}
DRV.o.add(DRV.spin);DRV.o.rotation.x=-.2;DRV.o.rotation.z=.12;scene.add(DRV.o);DRV.o.visible=false;
const KNIFE=new THREE.Group();scene.add(KNIFE);KNIFE.visible=false;
KNIFE.add(mk(new THREE.BoxGeometry(3,.25,9),M.steelPol,0,0,4.2),mk(new THREE.CylinderGeometry(2.3,2.1,30,32).rotateX(Math.PI/2),M.wood,0,0,23.5),
  mk(new THREE.CylinderGeometry(2.4,2.4,2.4,32).rotateX(Math.PI/2),M.brass,0,0,9.2));
const BRUSH=new THREE.Group();scene.add(BRUSH);BRUSH.visible=false;
{const inner=new THREE.Group();inner.rotation.z=-.55;inner.rotation.x=.25;BRUSH.add(inner);
  inner.add(mk(new THREE.CylinderGeometry(2.1,1.3,4.6,24),std({color:0x2b231d,roughness:1}),0,2.3,0),
    mk(new THREE.CylinderGeometry(2.2,2.2,5,24),M.brass,0,6.8,0),mk(new THREE.CylinderGeometry(1.7,1.4,40,24),M.wood,0,29,0))}
// tweezers: two tapered prongs meeting at the back, tips at the origin
const TWZ={o:new THREE.Group(),a:new THREE.Group(),b:new THREE.Group()};
{const prong=()=>{const geo=new THREE.BoxGeometry(1,.35,58,1,1,8);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i)+29;p.setZ(i,z);p.setX(i,p.getX(i)*lerp(.35,1.6,z/58))}geo.computeVertexNormals();return geo};
  for(const[s,grp]of[[1,TWZ.a],[-1,TWZ.b]]){grp.add(mk(prong(),M.steelPol));grp.rotation.y=s*.03;TWZ.o.add(grp)}
  TWZ.o.quaternion.setFromUnitVectors(V(0,0,1),V(.55,1,-.35).normalize());scene.add(TWZ.o);TWZ.o.visible=false}

return{M,W,MV,LID,CROWN,CLICK,BAL,SPR,HH,HM,HS,escape,fork,ratchet,crownW,dust,dustT,DS,screws,PARTS,L,DRV,KNIFE,BRUSH,TWZ,holeAt}}
