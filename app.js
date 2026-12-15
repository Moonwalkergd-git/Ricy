'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const LS='ricy-v1',OLD='bentodoro-clone-v1';
const THEMES={lacquer:['Lacquer','#1b1512','#271e19','#f5ebe3','#a8978b','#ff6b35','#1b1512'],matcha:['Matcha','#e4ead8','#f3f6ea','#233021','#6b7a62','#5a8a3c','#ffffff'],sakura:['Sakura','#fbe9ef','#fff6f9','#4a2433','#9c6b7c','#e0568a','#ffffff'],midnight:['Midnight','#0d1224','#161d38','#e8ecff','#8c95c2','#7b8cff','#0d1224'],ocean:['Ocean','#0b2a35','#12394a','#e3f6fb','#86b5c4','#2ec4b6','#0b2a35'],mocha:['Mocha','#2a211c','#3a2e27','#f1e4d6','#b09b88','#d9a066','#2a211c'],nord:['Nord','#2e3440','#3b4252','#eceff4','#a3acbd','#88c0d0','#2e3440'],lavender:['Lavender','#ece8f7','#f8f6fd','#2d2547','#7c72a0','#7a5af8','#ffffff'],sunset:['Sunset','#2b1230','#40194a','#ffe9dc','#c79ab5','#ff7a59','#2b1230'],paper:['Paper','#f2f2f0','#ffffff','#1d1d1b','#777770','#1d1d1b','#ffffff'],terminal:['Terminal','#050b05','#0b160b','#b6ffb6','#5f9f5f','#39ff6a','#050b05'],rice:['Rice','#f7f4ec','#ffffff','#2a2a24','#807b6c','#2f5d50','#ffffff'],nori:['Nori','#10201b','#183029','#e8f3ec','#8fb3a3','#f2c14e','#10201b'],mono:['Mono dark','#111111','#1b1b1b','#eeeeee','#888888','#ffffff','#111111']};
const DEF={theme:'lacquer',mode:'classic',cycle:0,active:null,tasks:[],hist:[],notes:'',order:[],syncId:'',amb:{type:'off',vol:.4},s:{focus:25,short:5,long:15,every:4,maxWork:60,breakMode:'ratio',ratio:5,goal:8,vol:.6,sound:true,autoStart:false,lock:false,notify:false,autoSync:false}};
let D=structuredClone(DEF);
try{const r=JSON.parse(localStorage.getItem(LS)||localStorage.getItem(OLD));if(r){D={...D,...r,s:{...DEF.s,...r.s},amb:{...DEF.amb,...r.amb}}}}catch{}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(D))}catch{}};
const S=()=>D.s;
let T={phase:'focus',running:false,base:0,started:0,earned:0};
const el=()=>T.base+(T.running?Date.now()-T.started:0);
const total=()=>{const s=S();if(T.phase==='break'&&D.mode==='reverse')return T.earned*60000;return(D.mode==='reverse'?s.maxWork:s[T.phase])*60000};
const countUp=()=>D.mode==='reverse'&&T.phase==='focus';
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};
const mmss=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return(h?h+':'+String(m).padStart(2,'0'):String(m).padStart(2,'0'))+':'+String(s).padStart(2,'0')};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2400)}
// ---- audio
let AC,AMB,ALARM,CAMB,VIEW='timer';const ac=()=>AC||(AC=new (window.AudioContext||window.webkitAudioContext)());
function chime(notes,gap=.16){if(!S().sound)return;const c=ac();if(ALARM&&notes!==SND.play&&notes!==SND.pause){playBuf(ALARM);return}notes.forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*gap;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25*S().vol,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.7);o.connect(g).connect(c.destination);o.start(t);o.stop(t+.75)})}
const SND={play:[660,880],pause:[520,390],brk:[523,659,784],done:[784,659,523,659,784],long:[523,659,784,1047,784]};
function noise(type){const c=ac(),n=c.sampleRate*3,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let l=0,b0=0,b1=0,b2=0;
 for(let i=0;i<n;i++){const w=Math.random()*2-1;if(type==='white'||type==='rain')d[i]=w*.5;else if(type==='brown'||type==='ocean'){l=(l+.02*w)/1.02;d[i]=l*3.5}else{b0=.99765*b0+w*.099;b1=.963*b1+w*.296;b2=.57*b2+w*1.05;d[i]=(b0+b1+b2+w*.18)*.12}}
 const s=c.createBufferSource();s.buffer=b;s.loop=true;return s}
function ambient(){if(AMB){AMB.stop();AMB=null}const{type,vol}=D.amb;if(type==='off')return;if(type==='custom'&&!CAMB){toast('Upload an ambience file in Settings.');return}const c=ac(),s=type==='custom'?cust():noise(type),g=c.createGain();g.gain.value=vol*.6;let n=s;
 if(type==='rain'){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=3200;f.Q.value=.4;s.connect(f);n=f}
 if(type==='ocean'){const o=c.createOscillator(),lg=c.createGain();o.frequency.value=.09;lg.gain.value=vol*.35;o.connect(lg).connect(g.gain);o.start()}
 n.connect(g).connect(c.destination);s.start();AMB={stop(){s.stop();g.disconnect()},g}}
// ---- timer core
function start(){if(T.running)return;ac().resume();T.started=Date.now();T.running=true;chime(SND.play);if(S().lock&&T.phase==='focus')lock(true);if(S().notify&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission();render()}
function pause(){if(!T.running)return;T.base=el();T.running=false;chime(SND.pause);render()}
function reset(){T.running=false;T.base=0;lock(false);render()}
function notify(t,b){if(S().notify&&'Notification'in window&&Notification.permission==='granted')new Notification(t,{body:b})}
function earnedFor(m){const s=S();if(m<5)return 0;if(s.breakMode==='tiers')return m<20?2:m<40?5:m<60?10:15;return Math.min(30,Math.max(1,Math.round(m/s.ratio)))}
function log(ms){const m=ms/60000;const a=D.tasks.find(x=>x.id===D.active);D.hist.push({t:Date.now(),mode:D.mode,m:+m.toFixed(2),task:a?a.t:''});if(a)a.n=(a.n||0)+1}
function go(phase,auto){T={phase,running:false,base:0,started:0,earned:T.earned};lock(false);render();if(auto&&S().autoStart)start()}
function finish(skip){const m=el()/60000;
 if(D.mode==='classic'){
  if(T.phase==='focus'){if(!skip){log(total());D.cycle++}const long=D.cycle>0&&D.cycle%S().every===0;const p=skip?'short':long?'long':'short';chime(skip?SND.pause:p==='long'?SND.long:SND.brk);notify(skip?'Skipped':'Focus complete','Time for a '+p+' break.');go(p,true)}
  else{chime(SND.done);notify('Break over','Back to focus.');go('focus',true)}
 }else{
  if(T.phase==='focus'){if(m<1&&skip){toast('Work at least 1 minute first.');return}log(el());T.earned=earnedFor(m);if(!T.earned){toast('Under 5 min: no break earned.');go('focus');return}
   chime(SND.brk);notify('Break earned',T.earned+' minutes.');go('break',true)}
  else{chime(SND.done);go('focus',true)}
 }save();if(S().autoSync)push(true)}
setInterval(()=>{if(T.running&&el()>=total())finish(false);else if(T.running)render(true)},250);
// ---- render
const C=2*Math.PI*90,G=2*Math.PI*34;
function render(light){
 const t=total(),e=Math.min(el(),t),up=countUp(),shown=up?e:t-e;
 $('#time').textContent=mmss(shown);
 $('#ring').style.strokeDasharray=C;$('#ring').style.strokeDashoffset=C*(1-(t?e/t:0));
 const lbl={focus:'Focus',short:'Short break',long:'Long break',break:'Earned break'}[T.phase];
 document.title=(T.running?mmss(shown)+' · ':'')+lbl+' — Ricy';
 $('#hint').textContent=up?'Earning '+earnedFor(e/60000)+' min break':(T.running?'':'Ready');
 $('#bGo').textContent=T.running?'Pause':(el()>0?'Resume':'Start');
 $('#bSkip').textContent=up?'Take break':'Skip';
 if(light)return;
 $$('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===D.mode));
 $('#phases').innerHTML=(D.mode==='classic'?[['focus','Focus'],['short','Short'],['long','Long']]:[['focus','Work'],['break','Break']]).map(([k,n])=>`<span class="${k===T.phase?'on':''}">${n}</span>`).join('');
 const a=D.tasks.find(x=>x.id===D.active);$('#cur').textContent=a?'Working on: '+a.t:(D.mode==='classic'?'Session '+(D.cycle%S().every+1)+' of '+S().every:'Reverse: the longer you work, the longer your break.');
 tasks();stats();if(VIEW==='stats')statsPage();
}
function tasks(){$('#tl').innerHTML=D.tasks.length?D.tasks.map(x=>`<li data-id="${x.id}" class="${x.id===D.active?'act':''} ${x.d?'done':''}"><input type="checkbox" ${x.d?'checked':''} aria-label="Done"><span></span><small class="mute">${x.n?'🍅'+x.n:''}</small><button aria-label="Delete">✕</button></li>`).join(''):'<li class="empty">No tasks yet. Add one and tap it to focus on it.</li>';
 $$('#tl li[data-id]').forEach((li,i)=>li.querySelector('span').textContent=D.tasks[i].t)}
function stats(){const now=Date.now(),td=D.hist.filter(h=>day(h.t)===day(now)),min=Math.round(td.reduce((a,h)=>a+h.m,0));
 $('#sMin').textContent=min>=60?Math.floor(min/60)+'h '+min%60+'m':min+'m';
 const days=new Set(D.hist.map(h=>day(h.t)));let st=0,d=new Date();if(!days.has(day(d)))d.setDate(d.getDate()-1);while(days.has(day(d))){st++;d.setDate(d.getDate()-1)}
 $('#sStreak').textContent=st+(st===1?' day':' days');$('#sC').textContent=td.filter(h=>h.mode==='classic').length;$('#sR').textContent=td.filter(h=>h.mode==='reverse').length;
 $('#sAll').textContent=(D.hist.reduce((a,h)=>a+h.m,0)/60).toFixed(1)+'h';
 $('#gtxt').textContent=td.length+'/'+S().goal;$('#gring').style.strokeDasharray=G;$('#gring').style.strokeDashoffset=G*(1-Math.min(1,td.length/S().goal));
 const w=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return{l:x.toLocaleDateString(undefined,{weekday:'short'}),m:D.hist.filter(h=>day(h.t)===day(x)).reduce((a,h)=>a+h.m,0)}}),mx=Math.max(30,...w.map(x=>x.m));
 $('#bars').innerHTML=w.map(x=>`<div title="${Math.round(x.m)} min"><i style="height:${x.m/mx*100}%"></i>${x.l}</div>`).join('');
 $('#hl').innerHTML=D.hist.length?D.hist.slice(-10).reverse().map(h=>`<li>${new Date(h.t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} · ${h.mode} · ${Math.round(h.m)} min</li>`).join(''):'<li class="empty">Finish a session and it shows up here.</li>'}
function lock(on){if(on&&VIEW!=='timer')location.hash='#timer';document.body.classList.toggle('lock',on);if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function theme(k){const t=THEMES[k]||THEMES.lacquer;D.theme=k;const r=document.documentElement.style;['bg','card','ink','mute','acc','on'].forEach((v,i)=>r.setProperty('--'+v,t[i+1]));r.setProperty('--line',t[3]+'22');document.querySelector('meta[name=theme-color]').content=t[1];$$('#tg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));save()}
// ---- wire up
$$('#modes button').forEach(b=>b.onclick=()=>{if(D.mode===b.dataset.mode)return;D.mode=b.dataset.mode;T={phase:'focus',running:false,base:0,started:0,earned:0};lock(false);save();render()});
$('#bGo').onclick=()=>T.running?pause():start();$('#bReset').onclick=reset;$('#bSkip').onclick=()=>finish(true);
$('#bLock').onclick=()=>lock(true);$('#unlock').onclick=()=>lock(false);
$('#tf').onsubmit=e=>{e.preventDefault();const v=$('#ti').value.trim();if(!v)return;const id=Date.now();D.tasks.push({id,t:v,d:false,n:0});if(!D.active)D.active=id;$('#ti').value='';save();render()};
$('#tl').onclick=e=>{const li=e.target.closest('li[data-id]');if(!li)return;const id=+li.dataset.id,i=D.tasks.findIndex(x=>x.id===id);
 if(e.target.tagName==='BUTTON'){D.tasks.splice(i,1);if(D.active===id)D.active=null}else if(e.target.type==='checkbox'){D.tasks[i].d=e.target.checked;if(e.target.checked&&D.active===id)D.active=null}else D.active=D.active===id?null:id;save();render()};
$('#notes').value=D.notes;$('#notes').oninput=e=>{D.notes=e.target.value;save()};
$('#amb').innerHTML=['off','rain','ocean','white','pink','brown','custom'].map(k=>`<button data-k="${k}">${k==='off'?'Off':k==='custom'?'Yours':k[0].toUpperCase()+k.slice(1)}</button>`).join('');
const ambUI=()=>$$('#amb button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===D.amb.type));
$('#amb').onclick=e=>{const k=e.target.dataset.k;if(!k)return;D.amb.type=k;ambient();ambUI();save()};
$('#avol').value=D.amb.vol;$('#avol').oninput=e=>{D.amb.vol=+e.target.value;if(AMB)AMB.g.gain.value=D.amb.vol*.6;save()};ambUI();
$('#tg').innerHTML=Object.entries(THEMES).map(([k,t])=>`<button data-k="${k}"><i>${[1,2,5].map(i=>`<b style="background:${t[i]}"></b>`).join('')}</i><span>${t[0]}</span></button>`).join('');
$('#tg').onclick=e=>{const b=e.target.closest('button');if(b)theme(b.dataset.k)};
$('#bTheme').onclick=()=>$('#dTheme').showModal();
function bind(){$$('[data-s]').forEach(i=>{const k=i.dataset.s,v=S()[k];if(i.type==='checkbox')i.checked=v;else i.value=v;i.onchange=i.oninput=()=>{const x=i.type==='checkbox'?i.checked:i.type==='number'||i.type==='range'?+i.value:i.value;if(i.type==='number'&&!(x>0))return;D.s[k]=x;if(k==='notify'&&x&&'Notification'in window)Notification.requestPermission();save();render()}})}
$('#bSet').onclick=()=>{bind();$('#dSet').showModal()};
$('#bExp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(D,null,2)],{type:'application/json'}));a.download='ricy-backup.json';a.click()};
$('#bImp').onclick=()=>$('#fImp').click();
$('#fImp').onchange=async e=>{try{const r=JSON.parse(await e.target.files[0].text());D={...structuredClone(DEF),...r,s:{...DEF.s,...r.s},amb:{...DEF.amb,...r.amb}};save();location.reload()}catch{toast('That file is not a Ricy backup.')}};
$('#bWipe').onclick=()=>{if(confirm('Delete all tasks, history and settings?')){localStorage.removeItem(LS);location.reload()}};
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,dialog')||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();
 if(e.key===' '){e.preventDefault();T.running?pause():start()}else if(k==='r')reset();else if(k==='n')finish(true);else if(k==='m')$('#modes button:not([aria-pressed=true])').click();
 else if(k==='l')lock(!document.body.classList.contains('lock'));else if(k==='s')$('#bSet').click();
 else if(k==='t'){const ks=Object.keys(THEMES);theme(ks[(ks.indexOf(D.theme)+1)%ks.length])}else if(e.key==='Escape')lock(false)});
theme(D.theme);render();
// ---- views + stats page
const dn=t=>{const d=new Date(t);return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
function route(){VIEW=location.hash==='#stats'?'stats':'timer';$('#home').hidden=VIEW!=='timer';$('#statsView').hidden=VIEW!=='stats';$('#modes').style.visibility=VIEW==='timer'?'visible':'hidden';$$('#views a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+VIEW));if(VIEW==='stats')statsPage()}
addEventListener('hashchange',route);
function statsPage(){const H=D.hist,today=dn(Date.now()),by={};H.forEach(h=>{const k=dn(h.t);by[k]=(by[k]||0)+h.m});
 const start=today-(new Date().getDay()+6)%7-77;
 $('#heat').innerHTML=[...Array(84)].map((_,i)=>{const k=start+i,m=by[k]||0;return k>today?'<i style="background:transparent"></i>':`<i title="${Math.round(m)} min" style="opacity:${m?.25+Math.min(1,m/120)*.75:.12}"></i>`}).join('');
 const hr=Array(24).fill(0);H.forEach(h=>hr[new Date(h.t).getHours()]+=h.m);const mh=Math.max(30,...hr);
 $('#hbars').innerHTML=hr.map((m,i)=>`<div title="${Math.round(m)} min"><i style="height:${m/mh*100}%"></i>${i%6===0?i:'&nbsp;'}</div>`).join('');
 const tk={};H.forEach(h=>{const n=h.task||'No task';tk[n]=(tk[n]||0)+h.m});const top=Object.entries(tk).sort((a,b)=>b[1]-a[1]).slice(0,6),mt=top[0]?top[0][1]:1;
 $('#tbars').innerHTML=top.length?top.map(([n,m])=>`<li><span></span><i style="width:${m/mt*100}%"></i><b>${Math.round(m)}m</b></li>`).join(''):'<li class="empty">Sessions you finish will be grouped by task here.</li>';
 $$('#tbars li span').forEach((s,i)=>s.textContent=top[i][0]);
 const days=[...new Set(H.map(h=>dn(h.t)))].sort((a,b)=>a-b);let best=0,run=0;days.forEach((d,i)=>{run=i&&d===days[i-1]+1?run+1:1;best=Math.max(best,run)});
 const tot=H.reduce((a,h)=>a+h.m,0),bd=Math.max(0,...Object.values(by)),cl=H.filter(h=>h.mode==='classic').length;
 const it=[['Sessions',H.length],['Focus time',(tot/60).toFixed(1)+'h'],['Average session',H.length?Math.round(tot/H.length)+'m':'0m'],['Best day',Math.round(bd)+'m'],['Longest streak',best+(best===1?' day':' days')],['Classic / Reverse',cl+' / '+(H.length-cl)]];
 $('#tot').innerHTML=it.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
document.addEventListener('keydown',e=>{if(e.target.closest('input,textarea,select,dialog')||e.ctrlKey||e.metaKey)return;if(e.key.toLowerCase()==='g')location.hash=VIEW==='stats'?'#timer':'#stats'});
// ---- draggable layout
function ids(){const all=$$('#home>.card').map(c=>c.dataset.id),o=D.order.filter(i=>all.includes(i));return[...o,...all.filter(i=>!o.includes(i))]}
function applyOrder(){ids().forEach((id,i)=>$(`#home>[data-id=${id}]`).style.order=i)}
function setOrder(a){D.order=a;applyOrder();save()}
$$('#home>.card').forEach(c=>{c.insertAdjacentHTML('afterbegin','<div class="mv"><button data-d="-1" aria-label="Move earlier">◀</button><button data-d="1" aria-label="Move later">▶</button></div>');
 c.querySelector('.mv').onclick=e=>{const d=+e.target.dataset.d;if(!d)return;const a=ids(),i=a.indexOf(c.dataset.id),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];setOrder(a)};
 c.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',c.dataset.id));
 c.addEventListener('dragover',e=>{if(document.body.classList.contains('edit'))e.preventDefault()});
 c.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.getData('text/plain');if(!f||f===c.dataset.id)return;const a=ids().filter(x=>x!==f);a.splice(a.indexOf(c.dataset.id),0,f);setOrder(a)})});
$('#bLay').onclick=()=>{const on=document.body.classList.toggle('edit');$('#bLay').setAttribute('aria-pressed',on);$$('#home>.card').forEach(c=>c.draggable=on);if(on)toast('Drag cards, or use the arrows.')};
$('#bLayReset').onclick=()=>{setOrder([]);toast('Layout reset.')};
// ---- custom sounds (IndexedDB)
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('ricy',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const kv=async(m,k,v)=>{const db=await idb();return new Promise((res,rej)=>{const s=db.transaction('f',m==='get'?'readonly':'readwrite').objectStore('f'),q=m==='get'?s.get(k):m==='put'?s.put(v,k):s.delete(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})};
const decode=async b=>ac().decodeAudioData(await b.arrayBuffer());
async function loadSounds(){try{const a=await kv('get','alarm'),b=await kv('get','amb');ALARM=a?await decode(a):null;CAMB=b?await decode(b):null}catch{}}
async function upload(key,file){if(!file)return;if(file.size>8e6){toast('Pick a file under 8 MB.');return}try{const buf=await decode(file);await kv('put',key,file);if(key==='alarm')ALARM=buf;else CAMB=buf;toast('Sound saved.')}catch{toast('Could not read that audio file.')}}
function playBuf(b){const c=ac(),s=c.createBufferSource(),g=c.createGain();g.gain.value=S().vol;s.buffer=b;s.connect(g).connect(c.destination);s.start()}
function cust(){const s=ac().createBufferSource();s.buffer=CAMB;s.loop=true;return s}
$('#fAlarm').onchange=e=>upload('alarm',e.target.files[0]);$('#fAmb').onchange=e=>upload('amb',e.target.files[0]);
$('#cAlarm').onclick=async()=>{await kv('del','alarm');ALARM=null;toast('Alarm cleared.')};
$('#cAmb').onclick=async()=>{await kv('del','amb');CAMB=null;if(D.amb.type==='custom'){D.amb.type='off';ambient();ambUI();save()}toast('Ambience cleared.')};
// ---- cloud sync (GitHub Gist)
const GH='ricy-gh',gh=()=>localStorage.getItem(GH)||'';
async function api(p,o={}){const r=await fetch('https://api.github.com'+p,{...o,headers:{Authorization:'Bearer '+gh(),Accept:'application/vnd.github+json','Content-Type':'application/json'}});if(!r.ok)throw new Error(r.status);return r.json()}
async function push(quiet){if(!gh()){if(!quiet)toast('Add a GitHub token in Settings first.');return}
 try{const body=JSON.stringify({description:'Ricy backup',public:false,files:{'ricy-backup.json':{content:JSON.stringify(D)}}}),g=await api(D.syncId?'/gists/'+D.syncId:'/gists',{method:D.syncId?'PATCH':'POST',body});if(!D.syncId){D.syncId=g.id;save()}if(!quiet)toast('Pushed to your gist.')}catch(e){toast('Sync failed ('+e.message+'). Check the token.')}}
async function pull(){if(!gh()||!D.syncId){toast('Add a token and gist ID in Settings first.');return}
 try{const g=await api('/gists/'+D.syncId),r=JSON.parse(g.files['ricy-backup.json'].content),hs=new Map([...D.hist,...(r.hist||[])].map(h=>[h.t,h])),ts=new Map([...(r.tasks||[]),...D.tasks].map(t=>[t.id,t]));
  D={...D,...r,syncId:D.syncId,hist:[...hs.values()].sort((a,b)=>a.t-b.t),tasks:[...ts.values()],s:{...DEF.s,...r.s}};save();location.reload()}catch(e){toast('Pull failed ('+e.message+').')}}
$('#bPush').onclick=()=>push(false);$('#bPull').onclick=pull;
$('#gtok').onchange=e=>localStorage.setItem(GH,e.target.value.trim());$('#gid').onchange=e=>{D.syncId=e.target.value.trim();save()};
{const o=$('#bSet').onclick;$('#bSet').onclick=()=>{o();$('#gtok').value=gh();$('#gid').value=D.syncId}}
// ---- PWA + boot
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
applyOrder();route();loadSounds();
