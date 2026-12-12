// 万物原理馆 · the shared 3D stage: renderer, studio light, floor grid, camera framing, take-apart parts, labels, tapping.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {$,clamp,ease} from './core.js';
export const v=(x,y,z=0)=>new THREE.Vector3(x,y,z);
export const mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);if(p)o.position.copy(p);return o};

/* ---------- renderer, light, floor ---------- */
export function stage(cv,{box=1.9,sun=[1.1,3.4,1.7],far=9,minD=0.45,maxD=9}={}){
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){const l=$('#load');if(l)l.firstElementChild.textContent='这台设备暂时不支持三维画面';throw e}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.05;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(),pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;scene.environmentIntensity=0.9;
const cam=new THREE.PerspectiveCamera(30,1,0.02,200),ctl=new OrbitControls(cam,cv);
Object.assign(ctl,{enableDamping:true,dampingFactor:0.08,enablePan:false,minDistance:minD,maxDistance:maxD,maxPolarAngle:1.5,minPolarAngle:0.15,rotateSpeed:0.7});
const SUN=v(...sun),L=new THREE.DirectionalLight(0xffffff,2.1);L.position.copy(SUN);L.castShadow=true;L.shadow.mapSize.set(2048,2048);
Object.assign(L.shadow.camera,{left:-box,right:box,top:box,bottom:-box,near:0.3,far});L.shadow.bias=-0.0004;L.shadow.normalBias=0.012;
scene.add(L,L.target,new THREE.AmbientLight(0xffffff,0.25));
const shMat=new THREE.ShadowMaterial({opacity:0.22}),ground=new THREE.Mesh(new THREE.PlaneGeometry(12,12).rotateX(-Math.PI/2),shMat);ground.receiveShadow=true;scene.add(ground);
const gridU={uCol:{value:new THREE.Color()},uA:{value:0.1},uOff:{value:0},uMin:{value:1},uC:{value:new THREE.Vector2(0.1,0)},uR:{value:2.8}};
const grid=new THREE.Mesh(new THREE.PlaneGeometry(12,12).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:gridU,transparent:true,depthWrite:false,
vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:'uniform vec3 uCol;uniform float uA,uOff,uMin,uR;uniform vec2 uC;varying vec3 vW;float ln(float x,float w){float f=abs(fract(x-.5)-.5);float d=fwidth(x);return 1.-smoothstep(w*d,(w+1.)*d,f);}void main(){vec2 p=vec2(vW.x+uOff,vW.z);float M=max(ln(p.x*2.,1.),ln(p.y*2.,1.));float m=max(ln(p.x*10.,.5),ln(p.y*10.,.5));float fd=1.-smoothstep(uR*.18,uR,length(vW.xz-uC));gl_FragColor=vec4(uCol,(M*.7+m*.28*uMin)*fd*uA);}'}));
grid.position.y=0.0005;scene.add(grid);
function theme(){const c=getComputedStyle(document.documentElement);gridU.uCol.value.set(c.getPropertyValue('--grid').trim()||'#222');gridU.uA.value=parseFloat(c.getPropertyValue('--ga'))||0.1;shMat.opacity=parseFloat(c.getPropertyValue('--sh'))||0.22}
return{R,scene,cam,ctl,sun:L,SUN,ground,grid,gridU,shMat,theme}}

export function canvasTex(R,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();return t}

/* ---------- camera framing: fit a view into the free space between the panels ---------- */
// views: {name:{t:[x,y,z] target, d:[x,y,z] direction, w,h size to fit}}; free(): {t,b,H} free band in px
export function framer(cam,ctl,views,free,origin=()=>v(0,0,0)){let tw=null,view='full';
function pose(name){const V=views[name],f=free(),fh=Math.max(0.3,(f.b-f.t)/f.H),off=((f.H-f.b)-f.t)/2/f.H,tv=Math.tan(THREE.MathUtils.degToRad(cam.fov)/2);
const W=f.W||innerWidth,l=f.l||0,r=f.r??W,fw=Math.max(0.4,(r-l)/W),ox=(l+r)/W-1;
const dist=Math.max(V.h/2/(tv*fh),V.w/2/(tv*cam.aspect*fw))*1.05,dir=v(...V.d).normalize(),t=v(...V.t).add(origin());t.y-=2*dist*tv*off;
if(ox)t.addScaledVector(v(0,0,0).crossVectors(dir.clone().negate(),v(0,1,0)).normalize(),-ox*dist*tv*cam.aspect);return{p:t.clone().addScaledVector(dir,dist),t}}
function go(name,dur=0.9){view=name;const to=pose(name);tw={k:0,d:dur,p0:cam.position.clone(),t0:ctl.target.clone(),p1:to.p,t1:to.t}}
function snap(name=view){const to=pose(name);if(tw){tw.p1=to.p;tw.t1=to.t}else{cam.position.copy(to.p);ctl.target.copy(to.t)}}
function update(dt){if(!tw)return;tw.k+=dt;const k=ease(clamp(tw.k/tw.d,0,1));cam.position.lerpVectors(tw.p0,tw.p1,k);ctl.target.lerpVectors(tw.t0,tw.t1,k);if(tw.k>=tw.d)tw=null}
ctl.addEventListener('start',()=>{tw=null});
return{pose,go,snap,update,get view(){return view},stop(){tw=null}}}
export function freeBand(topEls,bottomEls,phoneTop,leftEls=[]){const H=innerHeight,W=innerWidth;let t=0,l=0;
const row=W<=640||H<=520;
if(!row)for(const e of leftEls){if(!e||e.hidden)continue;const r=e.getBoundingClientRect();if(r.width)l=Math.max(l,r.right+4)}for(const e of topEls){if(!e||e.hidden)continue;const r=e.getBoundingClientRect();if(r.height)t=Math.max(t,r.bottom)}
if(row&&phoneTop){const r=phoneTop.getBoundingClientRect();t=Math.max(t,r.bottom)}
let b=H;for(const e of bottomEls){if(!e||e.hidden)continue;const r=e.getBoundingClientRect();if(r.height)b=Math.min(b,r.top)}return{t:t+8,b:b-8,H,W,l,r:W}}

/* ---------- parts you can take apart, highlight and label ---------- */
export function partsKit(root,names){const parts=[],pick=[],BY={},hl=new Map();
function part(id,objs,anchorPos,anchorIn=0){const p={id,objs:objs.map(([o,off])=>({o,base:o.position.clone(),off:v(...off)})),e:0,delay:0,home:true,i:parts.length,extra:v(0,0,0)};
for(const{o}of p.objs){if(!o.parent)root.add(o);pick.push(o);o.traverse(m=>{if(m.isMesh){if(!m.userData.noShadow)m.castShadow=true;m.userData.part=p}})}
p.anchor=new THREE.Object3D();p.anchor.position.copy(anchorPos);p.objs[anchorIn].o.add(p.anchor);parts.push(p);BY[id]=p;
const d=document.createElement('div');d.className='lb';d.textContent=names[id];$('#labels').appendChild(d);p.lb=d;return p}
function hiMat(m){if(!hl.has(m)){const c=m.clone();if(c.emissive){c.emissive.set(0xe2412b);c.emissiveIntensity=0.55}hl.set(m,c)}return hl.get(m)}
function mark(p,on){for(const{o}of p.objs)o.traverse(m=>{if(!m.isMesh||m.userData.noHL)return;if(on){if(!m.userData.m0)m.userData.m0=m.material;m.material=hiMat(m.userData.m0)}else if(m.userData.m0){m.material=m.userData.m0;delete m.userData.m0}})}
function explode(on){const n=parts.length;parts.forEach((p,i)=>{p.home=!on;p.delay=(on?i:n-1-i)*0.05})}
function update(dt,time){for(const p of parts){if(p.delay>0)p.delay-=dt;else p.e=clamp(p.e+(p.home?-dt:dt)/0.8,0,1);const k=ease(p.e),bob=Math.sin(time*1.4+p.i*1.7)*0.004*k;
for(const o of p.objs){o.o.position.copy(o.base).addScaledVector(o.off,k).add(p.extra);o.o.position.y+=bob}}}
const wv=v(0,0,0);
function labels(cam,show){const W=innerWidth,H=innerHeight;for(const p of parts){if(!show||p.e<0.95||p.hideLabel){p.lb.classList.remove('on');continue}p.anchor.getWorldPosition(wv).project(cam);
if(wv.z>1){p.lb.classList.remove('on');continue}p.lb.classList.add('on');p.lb.style.transform=`translate(${((wv.x+1)/2*W).toFixed(1)}px,${((1-wv.y)/2*H).toFixed(1)}px) translate(-50%,-140%)`}}
function screen(id,cam){BY[id].anchor.getWorldPosition(wv).project(cam);return[(wv.x+1)/2*innerWidth,(1-wv.y)/2*innerHeight]}
return{parts,pick,BY,part,mark,hiMat,hl,explode,update,labels,screen,flash(p,ms=1500,keep=()=>false){mark(p,true);setTimeout(()=>{if(!keep())mark(p,false)},ms)}}}

/* ---------- tapping things in the scene (a short tap, not a drag) ---------- */
export function tapper(cv,cam,targets,hit){const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let tp=null;
cv.addEventListener('pointerdown',e=>{tp=e.isPrimary?{x:e.clientX,y:e.clientY,t:performance.now()}:null});
cv.addEventListener('pointerup',e=>{if(!tp||!e.isPrimary)return;const ok=Math.hypot(e.clientX-tp.x,e.clientY-tp.y)<10&&performance.now()-tp.t<500;tp=null;if(!ok)return;
const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
const h=ray.intersectObjects(targets(),true).find(x=>x.object.visible&&!x.object.userData.noPick);hit(h?h.object:null,e)})}

/* ---------- free camera: pan with two fingers or the right mouse button, zoom towards the finger or pointer ----------
   the look-at point is kept within `radius` of center() so the exhibit can't be lost; a "回到全貌" button appears once the child moves the camera */
export function freeCam(ctl,{center,radius,reset}){
Object.assign(ctl,{enablePan:true,screenSpacePanning:true,zoomToCursor:true,panSpeed:0.9});
const b=document.createElement('button');b.className='recenter pan';b.hidden=true;b.innerHTML='<svg class="i" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.5"/></svg><span>回到全貌</span>';
(document.getElementById('app')||document.body).appendChild(b);
let user=false;ctl.addEventListener('start',()=>{user=true});ctl.addEventListener('end',()=>{if(user)b.hidden=false;user=false});
b.addEventListener('click',()=>{b.hidden=true;reset()});
const c0=new THREE.Vector3(),d=new THREE.Vector3();
ctl.addEventListener('change',()=>{c0.copy(center());d.subVectors(ctl.target,c0);const L=d.length();if(L>radius){const k=radius/L;d.multiplyScalar(k).add(c0);const shift=d.sub(ctl.target);ctl.target.add(shift);ctl.object.position.add(shift)}});
return{hide(){b.hidden=true}}}

/* ---------- drag-to-assemble: pull a part that is out back to its glowing ghost, it clicks into place ----------
   parts: [{id, objs:[{o,base,off}], e, home, extra}] (partsKit's shape); a part's position = base + off·ease(e) + extra.
   o: {scene, parts:()=>[], can:p=>bool (draggable now), radius:p=>metres (the catch zone around home), need:p=>id of a missing part or null,
       onSnap:p (mark it home: sound, words), onMiss:p, onNeed:(p,missingId), onGrab:p} */
export function dragParts(cv,cam,ctl,o){
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(),hit=new THREE.Vector3(),grab=new THREE.Vector3(),w=new THREE.Vector3(),hw=new THREE.Vector3();
const ghostM=new THREE.MeshBasicMaterial({color:0x3fb6ff,transparent:true,opacity:0.32,depthWrite:false});
let drag=null,ghost=null;const planeH=new THREE.Plane(),qh=new THREE.Vector3(),sv=new THREE.Vector3(),s2=new THREE.Vector2();const springs=new Set();
const pos=(e,p)=>{const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam)};
const meshes=()=>{const a=[];for(const p of o.parts())if(!p.home&&p.e>0.9&&o.can(p))for(const{o:x}of p.objs)a.push(x);return a};
const partOf=m=>{for(;m;m=m.parent)if(m.userData.part)return m.userData.part;return null};
const homeWorld=(p,out)=>{const x=p.objs[0];return x.o.parent.localToWorld(out.copy(x.base))};
const nowWorld=(p,out)=>p.objs[0].o.getWorldPosition(out);
// a see-through copy of the part, standing where it belongs
function makeGhost(p){const g=new THREE.Group(),m4=new THREE.Matrix4(),inv=new THREE.Matrix4(),home=new THREE.Matrix4();
for(const{o:x,base}of p.objs){x.updateWorldMatrix(true,true);inv.copy(x.matrixWorld).invert();home.compose(base,x.quaternion,x.scale).premultiply(x.parent.matrixWorld);
x.traverse(m=>{if(!m.isMesh||!m.visible||m.userData.noGhost)return;const c=m.isInstancedMesh?new THREE.InstancedMesh(m.geometry,ghostM,m.count):new THREE.Mesh(m.geometry,ghostM);
if(m.isInstancedMesh){c.instanceMatrix.copy(m.instanceMatrix);c.frustumCulled=false}c.matrixAutoUpdate=false;c.matrix.copy(home).multiply(m4.copy(inv).multiply(m.matrixWorld));c.userData.noPick=true;c.renderOrder=2;g.add(c)})}
o.scene.add(g);return g}
function dropGhost(){if(ghost){o.scene.remove(ghost);ghost=null}}
cv.addEventListener('pointerdown',e=>{if(drag||!e.isPrimary)return;pos(e);const h=ray.intersectObjects(meshes(),true).find(x=>x.object.visible&&!x.object.userData.noPick);if(!h)return;
const p=partOf(h.object);if(p)begin(p,e,h.point)},{capture:true});
function begin(p,e,at){ctl.enabled=false;springs.delete(p);cv.setPointerCapture(e.pointerId);
cam.getWorldDirection(w);plane.setFromNormalAndCoplanarPoint(w,at);grab.copy(at).sub(nowWorld(p,hw));
// the spot where the finger must end up, and a second plane through it: a part that stands out towards you
// sinks back to its own depth as the finger nears home, so a screen-only gesture can still seat it
const hg=homeWorld(p,new THREE.Vector3()).add(grab);planeH.setFromNormalAndCoplanarPoint(w,hg);
drag={p,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,hg,d0:Math.max(1,px(hg,e).length())}}
const px=(q,e)=>{const r=cv.getBoundingClientRect(),s=sv.copy(q).project(cam);return s2.set((s.x+1)/2*r.width+r.left-e.clientX,(1-s.y)/2*r.height+r.top-e.clientY)};
// a part's name tag floats over it, so pressing the tag picks the part up too (a plain tap still opens its card)
document.addEventListener('pointerdown',e=>{if(drag||!e.isPrimary)return;const t=e.target.closest&&e.target.closest('.lb');if(!t)return;
const p=o.parts().find(q=>q.lb===t);if(!p||p.home||p.e<=0.9||!o.can(p))return;pos(e);cam.getWorldDirection(w);plane.setFromNormalAndCoplanarPoint(w,nowWorld(p,hw));if(ray.ray.intersectPlane(plane,hit))begin(p,e,hit.clone())},{capture:true});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;drag.moved=true;o.onGrab?.(drag.p);ghost=makeGhost(drag.p)}
pos(e);if(!ray.ray.intersectPlane(plane,hit)||!ray.ray.intersectPlane(planeH,qh))return;hit.lerp(qh,1-Math.min(1,px(drag.hg,e).length()/drag.d0));const p=drag.p,x=p.objs[0],k=ease(p.e);
// the part's new place, in its parent's space, minus where explode alone would put it
w.copy(hit).sub(grab);x.o.parent.worldToLocal(w);p.extra.copy(w).sub(x.base).addScaledVector(x.off,-k)});
const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;ctl.enabled=true;dropGhost();if(!d.moved)return;
const p=d.p,dist=nowWorld(p,w).distanceTo(homeWorld(p,hw));
if(dist<o.radius(p)){const miss=o.need(p);if(miss){springs.add(p);o.onNeed(p,miss);return}
// click into place: from where it is now, straight home in a fraction of a second
const x=p.objs[0];p.extra.addScaledVector(x.off,ease(p.e));p.e=0;p.delay=0;springs.add(p);o.onSnap(p)}
else{springs.add(p);o.onMiss(p)}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
return{update(dt){for(const p of springs){p.extra.multiplyScalar(Math.exp(-dt*(p.home?16:9)));if(p.extra.lengthSq()<1e-8){p.extra.set(0,0,0);springs.delete(p)}}},
get dragging(){return!!drag},
dist(p){return nowWorld(p,w).distanceTo(homeWorld(p,hw))},pick(x,y){pos({clientX:x,clientY:y});const h=ray.intersectObjects(meshes(),true).find(q=>q.object.visible&&!q.object.userData.noPick);return h?partOf(h.object)?.id:null},
// test hook: a screen point on the part's first solid mesh, now or at home
grip(p,h){const x=p.objs[0];let m=null;x.o.traverse(q=>{if(q.isMesh&&!q.isInstancedMesh&&q.visible&&!m)m=q});const a=new THREE.Box3().setFromObject(m||x.o).getCenter(new THREE.Vector3());
if(h)a.sub(nowWorld(p,hw)).add(homeWorld(p,w));const r=cv.getBoundingClientRect();a.project(cam);return[(a.x+1)/2*r.width+r.left,(1-a.y)/2*r.height+r.top]},reset(p){springs.delete(p);p.extra.set(0,0,0)}}}
