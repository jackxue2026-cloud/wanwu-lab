// 万物原理馆 · shared base for every exhibit and the hub:
// storage, the two players and their badges, sound & neural voice, toasts, confetti, popovers, the crank dial.
export const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
export const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mod=(a,m)=>((a%m)+m)%m, ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
export const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
export const CNN=['零','一','两','三','四','五','六','七','八','九','十'];
export const PCOL=['#2463d8','#2f9e5b'];
export const ICON={
MEDAL:'<svg viewBox="0 0 24 24"><path d="M6 2h4.5L12 6.5 13.5 2H18l-3.4 7.4A6.5 6.5 0 1 1 9.4 9.4z"/></svg>',
CROWN:'<svg viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
PEN:'<svg class="i" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
STAR:'<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',
CARD:'<svg viewBox="0 0 24 24"><rect x="4" y="2.5" width="16" height="19" rx="3"/><path d="M12 7.5l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z" fill="#fff"/></svg>',
BOOK:'<svg class="i" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></svg>',
ASK:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2 1-1.2 1.9v.4"/><path d="M12 17.3v.2"/></svg>'};
// two levels instead of three modes: the level follows the child (picked on the hub or in any exhibit, any time)
// small = 小发明家 (the exhibits' 'play' mode, short words, explanations only on request); big = 大发明家 ('deep': numbers and principles)
export const LEVELS={small:'小发明家',big:'大发明家'};
// the exhibits of the hall; tasks = how many badges each one has
export const EXHIBITS=[
{id:'bike',name:'自行车',href:'bike/index.html',tasks:9,tag:'齿轮和链条，怎样让车跑起来'},
{id:'gen',name:'发电机',href:'gen/index.html',tasks:10,tag:'摇一摇，电是从哪里来的'},
{id:'sub',name:'潜水艇',href:'sub/index.html',tasks:10,tag:'怎样浮起来，又沉下去'}];

/* ---------- storage ---------- */
export const store=pre=>({get(k,d){try{const x=localStorage.getItem(pre+k);return x==null?d:JSON.parse(x)}catch(e){return d}},set(k,x){try{localStorage.setItem(pre+k,JSON.stringify(x))}catch(e){}}});
const W=store('wl.'),OLD=store('bike.');
// names, who is playing, voice and sound are shared by the whole hall (first taken over from the bicycle, which came first)
export const profile=(()=>{let names=W.get('names',null);
if(!Array.isArray(names)||names.length!==2||!names.every(n=>typeof n==='string'&&n)){const bp=OLD.get('players',null);
names=Array.isArray(bp)&&bp.length===2&&bp.every(p=>p&&typeof p.n==='string'&&p.n)?bp.map(p=>p.n):['大宝','二宝'];W.set('names',names)}
let cur=W.get('cur',null);if(cur!==0&&cur!==1){cur=OLD.get('cur',0)===1?1:0;W.set('cur',cur)}
let voice=W.get('voice',null);if(voice!=='m'&&voice!=='f'){voice=OLD.get('voice','m')==='f'?'f':'m';W.set('voice',voice)}
let level=W.get('level',null);if(!Array.isArray(level)||level.length!==2||!level.every(l=>l==='small'||l==='big')){level=['big','small'];W.set('level',level)}
return{names,cur,voice,level,sound:W.get('sound',true)!==false}})();
export const setLevel=(i,l)=>{if(l!=='small'&&l!=='big')return;profile.level[i]=l;W.set('level',profile.level)};
export const modeOf=(i=profile.cur)=>profile.level[i]==='big'?'deep':'play';
// the exhibits' level switch (.modes) stores the choice for whoever is playing
addEventListener('click',e=>{const b=e.target.closest?.('.modes button[data-mode]');if(b)setLevel(profile.cur,b.dataset.mode==='deep'?'big':'small')},true);
export const setCur=i=>{profile.cur=i;W.set('cur',i)};
export const rename=(i,n)=>{profile.names[i]=n;W.set('names',profile.names)};
export const setVoice=v=>{profile.voice=v;W.set('voice',v)};
export const setSound=b=>{profile.sound=b;W.set('sound',b);if(!b)hush()};
// each exhibit keeps its own badges (and records) per player under its own prefix
export function progress(id){const s=store(id+'.');let P=s.get('players',null);
if(!Array.isArray(P)||P.length!==2||!P.every(p=>p&&Array.isArray(p.b)))P=[{best:null,b:[]},{best:null,b:[]}];
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
// b: badges (task ids) · s: stars per challenge level · t: best time per level · c: discovery cards
P.forEach(p=>{p.b=p.b.filter(x=>typeof x==='string');p.s=obj(p.s);p.t=obj(p.t);p.c=Array.isArray(p.c)?p.c.filter(x=>typeof x==='string'):[];
// badges earned before the cards existed bring their cards along (CARDS is defined further down, read only when called)
CARDS.forEach(c=>{if(c.hall===id&&c.task&&p.b.includes(c.task)&&!p.c.includes(c.id))p.c.push(c.id)})});return{P,save:()=>s.set('players',P),s}}
export const starsOf=(id,i)=>Object.values(progress(id).P[i].s).reduce((a,n)=>a+(+n||0),0);

/* ---------- discovery cards: the explanation becomes the prize ----------
   f = the front, one sentence a small child understands (it is also read aloud); b = the back, the why, for big children and parents
   hint = where to look for it; task = handed out together with that badge; odd = a funny discovery (made by breaking or misusing things) */
export const CARDS=[
{id:'b-low',hall:'bike',f:'爬坡换轻松档，脚上就不费劲',b:'小牙盘配大飞轮，踩一圈后轮转得少，车走得近，但每一脚需要的力气小。省了力气，就要多踩几圈。',hint:'上坡前换个轻松的档'},
{id:'b-high',hall:'bike',f:'平路换快档，踩一圈跑得更远',b:'大牙盘配小飞轮，踩一圈后轮能转四圈多，车往前走 9 米。可每一脚都更费力，所以快档只适合平路和下坡。',hint:'平路上换最快的档，骑快一点'},
{id:'b-coast',hall:'bike',f:'下坡不用踩，车自己会跑',b:'下坡时，重力拉着人和车往下走，高度变成了速度。上坡时攒下的“高度”，下坡时还给你。',hint:'到了下坡，手停下来看看'},
{id:'b-gear',hall:'bike',f:'大齿轮带小齿轮，小的转得更快',b:'牙盘转 1 圈，链条拉过 46 个齿；飞轮只有 11 个齿，就要转 46÷11，差不多 4 圈。',hint:'试试“数一数”'},
{id:'b-cargo',hall:'bike',f:'车越重，爬坡越费劲',b:'爬坡时要把人、车和货一起往上抬。东西越重，需要的力气越大，所以载货要早点换轻松档。',hint:'山路送信第 5 关'},
{id:'b-mud',hall:'bike',f:'泥巴路比柏油路难骑',b:'软软的泥巴会被轮胎压下去，还会粘住轮胎，阻力比柏油路大好几倍。这叫滚动阻力。',hint:'山路送信第 6 关'},
{id:'b-click',hall:'bike',f:'不踩的时候，飞轮咔咔响',b:'飞轮里有小棘爪，只能往前推，不能往后推。车往前滑、脚不动时，棘爪一下下滑过齿，就发出咔咔声。',hint:'把脚踏转快，再松手听一听'},
{id:'b-frame',hall:'bike',f:'三角形最结实',b:'车架由前后两个三角形组成。三条边的长度定了，三角形就没法变形，所以车架又轻又结实。',hint:'点一点车架'},
{id:'b-odd-stuck',hall:'bike',odd:true,f:'最快的档爬陡坡？根本踩不动！',b:'最快的档每踩一圈要推车走 9 米。上坡需要的力气比腿能使出的还大，车就停住了。',hint:'用最快的档去爬坡'},
{id:'b-odd-back',hall:'bike',odd:true,f:'停在坡上，车会往回溜',b:'上坡时一停下来，没有了往前推的力，重力就把车往坡下拉。',hint:'在上坡停下来不踩'},
{id:'b-odd-bell',hall:'bike',odd:true,f:'叮叮叮！车铃响了十下',b:'车铃是个金属碗，敲一下就飞快地振动。振动推着空气，传到耳朵里就是声音。',hint:'车把上有个铃铛'},
{id:'g-light',hall:'gen',task:'light',f:'手上的力气能变成电',b:'摇把带着线圈在磁铁中间转，线圈里就有了电流。你的力气变成了电，又变成了灯光。',hint:'摇一摇，点亮灯'},
{id:'g-more',hall:'gen',task:'three',f:'开的灯越多，摇起来越沉',b:'每一盏灯都要用电，电都是你的力气变的。用的电越多，摇把就越难摇。',hint:'同时点亮三盏灯'},
{id:'g-nomag',hall:'gen',task:'nomag',f:'没有磁铁，就发不出电',b:'发电靠的是线圈在磁场里转动。拿走磁铁就没有磁场，转得再快也没有电。',hint:'拿走磁铁再摇'},
{id:'g-back',hall:'gen',task:'reverse',f:'电反着流，风扇就倒着转',b:'直流电动机里，电流的方向一反，线圈受力的方向也反过来，风扇就倒着转。',hint:'让风扇倒着转'},
{id:'g-odd-blow',hall:'gen',task:'blow',odd:true,f:'摇太快，灯泡烧坏了！',b:'电太多时，灯丝被加热得太烫，就会熔断。电路断开了，灯就灭了。',hint:'摇得飞快试试'},
{id:'s-sink',hall:'sub',task:'sink',f:'吸进水，潜水艇就变重沉下去',b:'潜水艇的水舱吸进水，整艘船变重了。重力比浮力大，就往下沉。',hint:'拉注射器'},
{id:'s-rise',hall:'sub',task:'rise',f:'把水推出去，潜水艇就浮上来',b:'把水舱里的水推出去，船变轻了。浮力比重力大，就往上浮。',hint:'沉到底再推注射器'},
{id:'s-hover',hall:'sub',task:'hover',f:'重力和浮力一样大，就停在水中间',b:'重力正好等于浮力时，往上和往下的力抵消了，潜水艇就悬在水里。真潜水艇也这样停在海里。',hint:'停在水中间 3 秒'},
{id:'s-sea',hall:'sub',task:'sea',f:'海水比淡水更能托起东西',b:'海水里溶了盐，同样一杯水更重。排开同样多的水，得到的浮力更大。',hint:'往水里加盐'},
{id:'s-odd-heavy',hall:'sub',task:'heavy',odd:true,f:'货太多，怎么都浮不起来',b:'货物太重了，就算把水舱里的水全推出去，重力还是比浮力大。',hint:'装上 3 个货物'}];
export const cardsOf=(id,i)=>progress(id).P[i].c.filter(c=>CARDS.some(k=>k.id===c&&k.hall===id)).length;

/* ---------- sound ---------- */
export let ac=null,master=null;let vGain=null;export const B={};const hooks=[];
export function mk(d,f){const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=f(i/ac.sampleRate);return b}
export const tone=(fs,dec)=>t=>fs.reduce((s,[f,a,w=0])=>t<w?s:s+Math.sin(TAU*f*(t-w))*a*Math.exp(-(t-w)*dec)*Math.min(1,(t-w)*600),0);
export function onAudio(f){hooks.push(f);if(ac)try{f(ac)}catch(e){}}
export function audio(){if(ac){if(ac.state==='suspended')ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);vGain=ac.createGain();vGain.gain.value=1.1;vGain.connect(master);
B.clack=mk(0.09,t=>((Math.random()*2-1)*0.45+Math.sin(TAU*1700*t)*0.5+Math.sin(TAU*240*t)*0.4)*Math.exp(-t*70));
B.wh=mk(0.7,t=>(Math.random()*2-1)*Math.sin(Math.PI*t/0.7)**2*0.5);
B.chime=mk(0.9,tone([[1318.5,0.5],[1975.5,0.45,0.09]],5));
B.bonk=mk(0.3,tone([[196,0.6],[147,0.5,0.08]],12));
B.fan=mk(1.4,tone([[523.3,0.4],[659.3,0.4,0.12],[784,0.4,0.24],[1046.5,0.5,0.36]],3.2));
hooks.forEach(f=>{try{f(ac)}catch(e){}})}catch(e){ac=null}}
['pointerdown','pointerup','touchend','click','keydown'].forEach(n=>addEventListener(n,audio,{capture:true}));
export function play(b,g=0.2,r=1,w=0){if(!ac||!profile.sound||!b)return;const s=ac.createBufferSource(),Gn=ac.createGain();s.buffer=b;s.playbackRate.value=r;Gn.gain.value=g;s.connect(Gn).connect(master);s.start(ac.currentTime+w)}
export const clack=()=>{play(B.clack,0.35,1);play(B.clack,0.25,1.3,0.07)};

/* ---------- neural voice clips (Microsoft 云希 / 晓晓), with the browser's own voice as a fallback ---------- */
const VBASE=new URL('../voice/',import.meta.url).href;
export const hsh=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const dec=new Map();
// on the web each page's clips come joined end to end in one mp3 per voice (voice/m/sub.mp3), with an index voice/m/sub.json {hash:[offset,length]}
const PACK=document.documentElement.dataset.pack,packs=new Map();
function pack(v){if(!PACK)return Promise.resolve(null);const u=VBASE+v+'/'+PACK;if(!packs.has(v))packs.set(v,Promise.all([fetch(u+'.json').then(r=>r.ok?r.json():null),fetch(u+'.mp3').then(r=>r.ok?r.arrayBuffer():null)]).then(([idx,a])=>idx&&a?{idx,a,o:0}:null).catch(()=>null));return packs.get(v)}
if(PACK&&location.protocol!=='file:')setTimeout(()=>pack(profile.voice),300);
function clipBuf(t){if(!ac)return Promise.resolve(null);const h=hsh(t),k=profile.voice+'/'+h;if(dec.has(k))return dec.get(k);
const p=pack(profile.voice).then(P=>{const e=P&&P.idx[h];return e?P.a.slice(P.o+e[0],P.o+e[0]+e[1]):fetch(VBASE+k+'.mp3').then(r=>r.ok?r.arrayBuffer():null)}).then(a=>a&&new Promise(res=>{try{ac.decodeAudioData(a,res,()=>res(null))}catch(er){res(null)}})).catch(()=>null);
p.then(b=>{if(!b)dec.delete(k)});dec.set(k,p);return p}
let tv=null;const vp=()=>{try{const vs=speechSynthesis.getVoices();tv=vs.find(x=>/^zh[-_]CN/i.test(x.lang))||vs.find(x=>/^zh/i.test(x.lang))||null}catch(e){}};
if('speechSynthesis'in window){vp();speechSynthesis.addEventListener?.('voiceschanged',vp)}
let vSeq=0,vSrc=null;
export function hush(){vSeq++;try{vSrc?.stop()}catch(e){}vSrc=null;try{speechSynthesis.cancel()}catch(e){}}
export async function say(...ts){if(!profile.sound)return;hush();const q=vSeq;audio();ts.forEach(t=>t&&clipBuf(t));for(const t of ts){if(!t)continue;const b=await clipBuf(t);if(q!==vSeq)return;await(b?playV(b):ttsSay(t));if(q!==vSeq)return}}
function playV(b){return new Promise(res=>{const s=ac.createBufferSource();s.buffer=b;s.connect(vGain);s.onended=()=>{if(vSrc===s)vSrc=null;res()};vSrc=s;s.start()})}
function ttsSay(t){return new Promise(res=>{if(!('speechSynthesis'in window))return res();try{const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';if(tv)u.voice=tv;u.onend=u.onerror=()=>res();speechSynthesis.speak(u);setTimeout(res,9000)}catch(e){res()}})}

/* ---------- confetti ---------- */
let conf=[];
export function burst(x,y,n=70){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cols=['#e2412b','#f2b705','#2463d8','#2f9e5b','#e8679f'];
for(let i=0;i<n;i++){const a=Math.random()*TAU,s=3+Math.random()*9;conf.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-5,r:Math.random()*TAU,vr:(Math.random()-.5)*.4,c:cols[i%5],w:7+Math.random()*6,h:4+Math.random()*4,l:1.6+Math.random()})}}
export const celebrate=()=>{burst(innerWidth/2,innerHeight*0.35,110);play(B.fan,0.35)};
export function drawFx(dt){const fx=document.getElementById('fx');if(!fx)return;const fg=fx.getContext('2d');
if(!conf.length){if(fx.dataset.on){fg.clearRect(0,0,fx.width,fx.height);delete fx.dataset.on}return}
const dpr=Math.min(devicePixelRatio,2);if(fx.width!==Math.round(innerWidth*dpr)){fx.width=Math.round(innerWidth*dpr);fx.height=Math.round(innerHeight*dpr)}
fx.dataset.on=1;fg.setTransform(dpr,0,0,dpr,0,0);fg.clearRect(0,0,innerWidth,innerHeight);const k=dt*60;
conf=conf.filter(p=>{p.vy+=0.32*k;p.vx*=0.985;p.x+=p.vx*k;p.y+=p.vy*k;p.r+=p.vr*k;p.l-=dt;if(p.l<=0||p.y>innerHeight+20)return false;
fg.save();fg.globalAlpha=Math.min(1,p.l);fg.translate(p.x,p.y);fg.rotate(p.r);fg.fillStyle=p.c;fg.fillRect(-p.w/2,-p.h/2,p.w,p.h);fg.restore();return true})}

/* ---------- toasts ---------- */
const tq=[];let tOn=false;
export function toast(t,medal){tq.push([t,medal]);if(!tOn)nextToast()}
function nextToast(){const el=$('#toast'),x=tq.shift();if(!el)return;if(!x){el.hidden=true;tOn=false;return}tOn=true;el.innerHTML=(x[1]==='card'?ICON.CARD:x[1]?ICON.MEDAL:'')+'<span></span>';el.lastChild.textContent=x[0];el.hidden=false;el.style.animation='none';void el.offsetWidth;el.style.animation='';setTimeout(nextToast,2300)}

/* ---------- popovers ---------- */
const pops=[];
export function popovers(list){list.forEach(([b,p])=>{pops.push([b,p]);const bt=$(b);if(bt)bt.addEventListener('click',e=>{e.stopPropagation();const open=$(p).hidden;pops.forEach(([,q])=>$(q).hidden=true);$(p).hidden=!open;if(open)$(p).dispatchEvent(new Event('open'))})})}
addEventListener('pointerdown',e=>{if(!e.target.closest('.pop,.rb,.plc'))pops.forEach(([,q])=>{const el=$(q);if(el)el.hidden=true})});

/* ---------- sound popover: who speaks, sound on/off ---------- */
export function soundPanel(hello){
const ui=()=>{$$('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===profile.voice));const t=$('#tgS');t.textContent=profile.sound?'声音：开':'声音：关';t.classList.toggle('off',!profile.sound);const w=$('#sWave');if(w)w.style.opacity=profile.sound?1:0.15};
$$('[data-v]').forEach(b=>b.onclick=()=>{setVoice(b.dataset.v);setSound(true);ui();say(hello[profile.voice])});
$('#tgS').onclick=()=>{setSound(!profile.sound);ui()};popovers([['#bSound','#pSound']]);ui();return ui}

/* ---------- players & badges inside an exhibit ---------- */
// o: {id, tasks:[[id,name]], allTasks:line, rowInfo:(p,i)=>text, onPlayer:i=>void}
export const taskLine=n=>`完成任务：${n}！`;
export function players(o){const pr=progress(o.id),P=pr.P,T=o.tasks,nm=i=>profile.names[i];
const plUI=()=>{const c=profile.cur;$('#plD').style.background=PCOL[c];$('#plN').textContent=nm(c);$('#plM').textContent=`${P[c].b.length}/${T.length}`;if(!$('#pPl').hidden)render()};
function render(){const c=profile.cur;$('#pls').innerHTML=P.map((p,i)=>`<div class="pr"><button class="ps${i===c?' on':''}" data-p="${i}"><i class="dot" style="background:${PCOL[i]}"></i><span>${esc(nm(i))}</span><small>${o.rowInfo?esc(o.rowInfo(p,i))+' · ':''}${p.b.length}/${T.length}</small></button><button class="ed" data-e="${i}" aria-label="改名字">${ICON.PEN}</button></div>`).join('');
$('#tkN').textContent=`${nm(c)}的任务：${P[c].b.length}/${T.length}`;$('#tks').innerHTML=T.map(([id,n])=>`<li class="${P[c].b.includes(id)?'ok':''}">${ICON.MEDAL}<span>${esc(n)}</span></li>`).join('')}
function setPlayer(i){if(i===profile.cur)return;setCur(i);o.onPlayer?.(i);plUI();play(B.chime,0.2,1.4)}
$('#pls').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p!=null){setPlayer(+b.dataset.p);render();return}
const i=+b.dataset.e,row=b.closest('.pr');row.innerHTML=`<input maxlength="6" value="${esc(nm(i))}" aria-label="名字" enterkeyhint="done">`;const inp=row.querySelector('input');inp.focus();inp.select();
inp.addEventListener('blur',()=>{const v=inp.value.trim();if(v)rename(i,v);plUI();render()},{once:true});inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur()})});
$('#pPl').addEventListener('open',render);popovers([['#bPl','#pPl']]);
function award(id){const p=P[profile.cur];if(p.b.includes(id))return null;const t=T.find(t=>t[0]===id);if(!t)return null;p.b.push(id);pr.save();plUI();toast(`完成任务：${t[1]}`,true);play(B.chime,0.3,1.5);burst(innerWidth/2,innerHeight*0.3,50);
if(p.b.length===T.length)setTimeout(()=>{celebrate();say(o.allTasks)},4000);
CARDS.filter(c=>c.hall===o.id&&c.task===id).forEach(c=>setTimeout(()=>card(c.id),2500));return taskLine(t[1])}
const has=id=>P[profile.cur].b.includes(id);
// a discovery card for whoever is playing: a toast and a sound, no words (the child can listen to it in the book)
function card(id){const p=P[profile.cur],c=CARDS.find(c=>c.id===id&&c.hall===o.id);if(!c||p.c.includes(id))return false;p.c.push(id);pr.save();
toast((c.odd?'奇怪发现：':'发现卡：')+c.f,'card');play(B.chime,0.25,1.2);play(B.chime,0.2,1.6,0.12);return true}
const hasCard=id=>P[profile.cur].c.includes(id);
// stars of a challenge level: keeps the best count and the best time; returns {n, prev, rec}
function stars(lv,n,t){const p=P[profile.cur],prev=+p.s[lv]||0,bt=p.t[lv],rec=t!=null&&(bt==null||t<bt);if(n>prev)p.s[lv]=n;if(rec)p.t[lv]=t;pr.save();plUI();return{n,prev,rec,had:bt!=null}}
plUI();return{P,save:pr.save,award,has,card,hasCard,stars,plUI,setPlayer,name:nm,cur:()=>profile.cur}}

/* ---------- the crank dial: drag round to turn, hold still (or Space) to keep turning ---------- */
export function crankDial(el,{begin,delta,auto,hold}){let dp=null,A=false;const setA=b=>{if(A!==b){A=b;auto(b)}};
el.addEventListener('pointerdown',e=>{if(begin&&begin()===false)return;e.preventDefault();el.setPointerCapture(e.pointerId);const r=el.getBoundingClientRect();
dp={id:e.pointerId,cx:r.left+r.width/2,cy:r.top+r.height/2,a:Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2),mv:0,t:setTimeout(()=>{if(dp&&dp.mv<0.15)setA(true)},260)};el.classList.remove('fresh');hold?.(true)});
el.addEventListener('pointermove',e=>{if(!dp||e.pointerId!==dp.id)return;const a=Math.atan2(e.clientY-dp.cy,e.clientX-dp.cx);let d=mod(a-dp.a+Math.PI,TAU)-Math.PI;dp.a=a;
if(Math.hypot(e.clientX-dp.cx,e.clientY-dp.cy)<14)return;d=clamp(d,-0.7,0.7);dp.mv+=Math.abs(d);if(dp.mv>0.15)setA(false);if(A)return;delta(d)});
const up=e=>{if(dp&&e.pointerId===dp.id){clearTimeout(dp.t);dp=null;setA(false);hold?.(false)}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!/^(INPUT|BUTTON|A|TEXTAREA)$/.test(document.activeElement?.tagName||'')){e.preventDefault();if(begin&&begin()===false)return;el.classList.remove('fresh');setA(true)}});
addEventListener('keyup',e=>{if(e.code==='Space')setA(false)})}

/* ---------- theme ---------- */
export function onTheme(f){f();new MutationObserver(f).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',f)}
