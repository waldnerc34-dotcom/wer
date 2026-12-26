import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,rnd,n2,exp} from './math.js';
import {R,scene,cam,U,setPitch,setMood,aimSun,phone,opt,sun,canvas,pitch} from './gfx.js';
import {carve,paint,skyDome} from './backdrop.js';
import {H,setShape,writeTrail,clearTrail} from './ground.js';
import * as stage from './stage.js';
import * as fx from './fx.js';
import {sculpt,makeRider,UKIT} from './rider.js';
import * as post from './post.js';
import * as snd from './audio.js';
import {Run,spec,ridden,pitchAt,gradeOf,RUNS,DIFF,BOARDS} from './core.js';
import * as P_ from './progress.js';
const {store,sel}=P_;
const $=i=>document.getElementById(i),test='test'in opt,wait=()=>new Promise(r=>setTimeout(r,0));

/* ---------- quality ---------- */
const QS=[{px:.75e6,aa:0,sh:1024,shafts:0,blur:0,soft:.34,fx:.45},{px:1.5e6,aa:2,sh:2048,shafts:0,blur:0,soft:.42,fx:.7},{px:2.8e6,aa:4,sh:2048,shafts:1,blur:1,soft:.5,fx:1},{px:5.5e6,aa:4,sh:4096,shafts:1,blur:1,soft:.6,fx:1}];
let ql=opt.q?+opt.q:store.get('quality',2),Q=QS[ql],scale=1,W,Hh;
function size(){const w=innerWidth,h=innerHeight,d=(opt.dpr?+opt.dpr:min(devicePixelRatio||1,Math.sqrt(Q.px/(w*h))))*scale;R.setPixelRatio(d);R.setSize(w,h,false);W=Math.round(w*d);Hh=Math.round(h*d);post.size(W,Hh,Q);cam.aspect=w/h;cam.updateProjectionMatrix()}
function setQ(q,keep=true){ql=q;Q=QS[q];if(keep)store.set('quality',q);if(sun.shadow.mapSize.x!==Q.sh){sun.shadow.mapSize.set(Q.sh,Q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}scale=1;document.querySelectorAll('#qual button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q==q));if(W)size()}

/* ---------- state ---------- */
let lastNow=0,mode='load',n=1,run,gain=null,clock=0,last=0,rider,endT=0,shown=false,paused=false,lastDt=.016,camP=V(0,3,8),camQ=V(),shake=0,fov=62,white=0,spin=null,titleS=-3900,camYaw=0,back_=0;
const pose={crouch:.35,fold:0,turn:0,bend:0,swing:0,tuck:0,grab:0,flail:0,arms:0,hipX:0,hipZ:0,look:0,t:0};let lean=0,yaw=0,roll=0,crouchV=0,shake_=0,pitchB=0,landT=-9;
const TS={s:titleS,x:0,v:21,lat:0,gap:30,t:0,view:60};
const best=()=>({score:store.get('score',0),ms:store.get('ms',0)});
// the next slope is laid out while you are still choosing or reading the results
let ready_=null;const want=()=>spec(sel.run<0?{n,diff:sel.diff}:{run:sel.run,diff:sel.diff}),fresh=(sp,now)=>new Run(sp,opt.seed?+opt.seed:(Math.random()*1e9)|0,now,BOARDS[sel.board]);
function idle(){const sp=want();if(!ready_||ready_.sp.key!==sp.key)ready_=fresh(sp,false);const c=ready_.course;if(c.end<900)c.pump(3)}
function kit(k=sel.board){UKIT.value.setRGB(...BOARDS[k].col);U.uDeck.value.setRGB(...BOARDS[k].deck)}
const SHEETS=['title','map','end','pause'],sheet=id=>{for(const s of SHEETS)$(s).classList.toggle('on',s===id)};
function begin(){const sp=want();run=ready_&&ready_.sp.key===sp.key?ready_.ride(BOARDS[sel.board]):fresh(sp,true);ready_=null;run.course.fill(420);kit();setPitch(sp.pitch);setShape(sp.shape);setMood(...sp.sky);clearTrail();fx.clearFx();stage.reset(run.course);run.extra=stage.solids;Object.assign(fx.slab,{on:1,calm:0,power:1});clock=0;run.view=0;spin=null;endT=0;shown=false;mode='run';lean=yaw=roll=camYaw=back_=0;landT=-9;look.desat.value=0;let_go();
  $('hud').classList.add('on');$('pads').classList.add('on');$('bp').hidden=false;sheet('');way();hud(true);white=1;camP.set(0,3,8);camQ.y=0;stage.update(0,0,run,true);canvas.focus({preventScroll:true});
  const r=sp.r;$('cn').textContent=r?r.name:'The endless face';$('cs').textContent=r?r.goal[2]:'Steeper every time';$('card').classList.add('on');cardT=2.6}
let cardT=0;
function home(id='title'){mode='title';paused=false;let_go();for(const i of['hud','pads'])$(i).classList.remove('on');$('bp').hidden=true;spin=null;shown=false;stage.resetTitle(titleS);setPitch(24);setShape({w:12.5,b:1,r:1});setMood(0,0,0);clearTrail();fx.clearFx();Object.assign(fx.slab,{on:1,calm:0,power:1});white=1;clock=0;landT=-9;$('card').classList.remove('on');menu();sheet(id)}
const look=post.look;

/* ---------- controls: what your hands are doing right now, every change with its own time stamp ---------- */
const KEYS={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'jump',KeyW:'jump',Space:'jump',ArrowDown:'tuck',KeyS:'tuck',ShiftLeft:'tuck',ShiftRight:'tuck',KeyC:'back'};
const down=new Set,ms_={on:false,x:0,jump:false,tuck:false},st={id:null,x:0,y:0,s:0,tuck:false,pop:0,px:0,py:0,pt:0},btn={jump:false,tuck:false},pad={s:0,jump:false,tuck:false};let sent={steer:0,jump:false,tuck:false};
const held=a=>{for(const c of down)if(KEYS[c]===a)return true;return false};
function hands(ts){if(mode!=='run'||paused||!run)return;const k=(held('r')?1:0)-(held('l')?1:0),steer=held('r')||held('l')?k:st.id!==null?st.s:pad.s||(ms_.on?ms_.x:0),I={steer,jump:held('jump')||ms_.jump||btn.jump||pad.jump||st.pop>0,tuck:held('tuck')||ms_.tuck||btn.tuck||pad.tuck||st.tuck};
  if(abs(I.steer-sent.steer)>.004||I.jump!==sent.jump||I.tuck!==sent.tuck){sent=I;run.hands(cl(clock+((ts||performance.now())-lastNow)/1000,run.t,clock+.1),I)}}
function let_go(){down.clear();ms_.on=ms_.jump=ms_.tuck=btn.jump=btn.tuck=st.tuck=false;st.id=null;st.s=st.pop=0;sent={steer:0,jump:false,tuck:false};stick();document.querySelectorAll('#pads button').forEach(b=>b.classList.remove('dn'))}
addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)return toggleMute();if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat)return pause(!paused);if(mode!=='run'){if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&!(document.activeElement instanceof HTMLButtonElement)&&(mode==='title'||mode==='end'&&shown)){e.preventDefault();mode==='end'?$('again').click():go()}if(e.code==='Escape'&&mode==='title'&&$('map').classList.contains('on'))$('back').click();return}if(KEYS[e.code]&&!paused&&!e.metaKey&&!e.ctrlKey){e.preventDefault();if(!e.repeat){down.add(e.code);if(KEYS[e.code]==='l'||KEYS[e.code]==='r')ms_.on=false;hands(e.timeStamp)}}});
addEventListener('keyup',e=>{if(down.delete(e.code))hands(e.timeStamp)});addEventListener('blur',()=>{let_go();hands()});
// mouse: how far from the middle is how hard you lean on the edge
const curve=(u,dead)=>{const a=max(0,abs(u)-dead)/(1-dead);return Math.sign(u)*min(1,a)**1.25};
addEventListener('mousemove',e=>{if(mode!=='run'||tch)return;if(abs(e.movementX)+abs(e.movementY)>0&&!held('l')&&!held('r'))ms_.on=true;ms_.x=curve((e.clientX/innerWidth-.5)*innerWidth/min(330,innerWidth*.34),.07);hands(e.timeStamp)});let tch=false;
canvas.addEventListener('pointerdown',e=>{tch=e.pointerType!=='mouse';if(!tch){e.preventDefault();if(e.button===0)ms_.jump=true;if(e.button===2)ms_.tuck=true;if(e.button===1)down.add('KeyC');return hands(e.timeStamp)}if(st.id!==null)return;Object.assign(st,{id:e.pointerId,x:e.clientX,y:e.clientY,s:0,px:e.clientX,py:e.clientY,pt:e.timeStamp});stick();hands(e.timeStamp)});
// touch: the stick is wherever your thumb lands and comes along if you overshoot, so turning back is instant. Flick up to pop, pull down to tuck
const RAD=36;addEventListener('pointermove',e=>{if(e.pointerId!==st.id)return;const all=e.getCoalescedEvents?.()||[],L=all.length?all:[e];for(const p of L){let dx=p.clientX-st.x;if(abs(dx)>RAD)st.x=p.clientX-Math.sign(dx)*RAD;dx=p.clientX-st.x;st.s=curve(dx/RAD,.10);let dy=p.clientY-st.y;if(dy>62)st.y=p.clientY-62;if(p.timeStamp-st.pt>90){st.pt=p.timeStamp;st.py=p.clientY}
    if(p.clientY-st.py<-24&&abs(p.clientX-st.px)<60&&!st.pop){st.pop=.09;st.y=p.clientY;st.py=p.clientY}else if(dy<-10)st.y=p.clientY+10;st.tuck=p.clientY-st.y>40;st.px=p.clientX}stick();hands(e.timeStamp)});
for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(e.pointerId===st.id){st.id=null;st.s=0;st.tuck=false;stick();hands(e.timeStamp)}else if(e.pointerType==='mouse'){if(e.button===0)ms_.jump=false;if(e.button===2)ms_.tuck=false;if(e.button===1)down.delete('KeyC');hands(e.timeStamp)}});
function stick(){const o=$('stick'),on=st.id!==null;o.classList.toggle('dn',on);o.style.transform=`translate(${on?st.x:innerWidth<360?74:92}px,${on?st.y:innerHeight-118}px)`;o.firstElementChild.style.transform=`translate(${on?cl(st.px-st.x,-RAD,RAD):0}px,${st.tuck?34:0}px)`}
document.querySelectorAll('#pads button').forEach(b=>{const a=b.dataset.a;b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();tch=true;b.setPointerCapture?.(e.pointerId);b.classList.add('dn');btn[a]=true;hands(e.timeStamp)});for(const k of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{b.classList.remove('dn');if(btn[a]){btn[a]=false;hands(e.timeStamp)}})});
function gamepad(){const g=navigator.getGamepads?.().find?.(g=>g&&g.connected);if(!g)return;pad.s=curve((g.buttons[15]?.pressed?1:0)-(g.buttons[14]?.pressed?1:0)||g.axes[0]||0,.12);pad.jump=!!g.buttons[0]?.pressed;pad.tuck=!!(g.buttons[1]?.pressed||g.buttons[7]?.pressed);hands()}
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('touchmove',e=>{if(!e.target.closest?.('.scroll'))e.preventDefault()},{passive:false});
function toggleMute(){snd.mute(!snd.muted);$('bm').setAttribute('aria-pressed',snd.muted);$('mw').setAttribute('d',snd.muted?'m16 9.5 5 5m0-5-5 5':'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11')}
function pause(p){if(mode!=='run'||p===paused||run.mode!=='ride')return;paused=p;if(p)let_go();else{run.hands(run.t,{steer:0,jump:false,tuck:false})}$('pause').classList.toggle('on',p);snd.hush(p);if(!p){last=0;canvas.focus({preventScroll:true})}}
function go(){snd.start();begin()}
$('start').onclick=$('ride').onclick=go;$('again').onclick=()=>{if(sel.run<0)n++;else if(run.why==='won'&&sel.run<RUNS.length-1)sel.run++;else if(run.why==='won')sel.run=-1,n=1;P_.save();go()};$('other').onclick=()=>{if(sel.run<0)n=1;go()};$('runs').onclick=()=>{menu();sheet('map')};$('back').onclick=()=>{menu();sheet('title')};$('tomap').onclick=()=>home('map');
$('resume').onclick=()=>pause(false);$('quit').onclick=()=>{paused=false;snd.hush(false);$('pause').classList.remove('on');run.mode='caught';run.why='quit';finish()};$('bm').onclick=toggleMute;$('bp').onclick=()=>pause(true);document.querySelectorAll('#qual button').forEach(b=>b.onclick=()=>setQ(+b.dataset.q));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});addEventListener('resize',()=>{if(rider){size();stick()}});

/* ---------- choosing: difficulty, run, board ---------- */
const FL=on=>`<svg class="fl${on?' lit':''}" viewBox="0 0 12 24" aria-hidden="true"><path d="M6 10v13"/><circle cx="6" cy="6" r="3.6"/></svg>`,flares=b=>`<span class="fls" role="img" aria-label="${(b&1)+(b>>1&1)+(b>>2&1)} of 3 flares">${FL(b&1)}${FL(b&2)}${FL(b&4)}</span>`;
const tasks=(sp,b,run)=>{const g=sp.r.goal,G=run&&run.goal(),v=[run?run.why==='won'?'':`${run.gates} of ${sp.gates} gates`:'',run?run.rts.length>2?fmt(run.avg)+' ms':'three reactions needed':'',G?G.clean?G.ok?'':run.clips+(run.clips===1?' clip':' clips'):`${G.need>8?G.have.toFixed(1):G.have} of ${G.need}`:''];
  return['Get down in one piece',`Average reaction under ${sp.avg} ms`,g[2]].map((t,k)=>`<li class="${b>>k&1?'lit':''}">${FL(b>>k&1)}<span>${t}${v[k]?` <small>${v[k]}</small>`:''}</span></li>`).join('')};
function menu(){P_.fit();kit();const d=sel.diff,r=RUNS[sel.run],tot=P_.total();
  for(const id of['diffs','diffm'])$(id).innerHTML=DIFF.map((x,k)=>`<button data-d="${k}" aria-pressed="${k===d}">${x.name}</button>`).join('');$('dsay').textContent=DIFF[d].say;
  $('next').textContent=r?`${sel.run+1}. ${r.name}`:'The endless face';$('tot').textContent=`${tot} of 90 flares`;
  $('list').innerHTML=RUNS.map((x,i)=>{const o=P_.open(i,d);return`<li style="--i:${i}"><button data-r="${i}" ${o?'':'disabled'} aria-pressed="${i===sel.run}"><b class="n">${i+1}</b><span>${x.name}</span>${o?flares(P_.bits(i,d)):'<small>locked</small>'}</button></li>`}).join('')+`<li style="--i:10"><button data-r="-1" aria-pressed="${sel.run<0}"><b></b><span>The endless face</span></button></li>`;
  $('rn').textContent=r?r.name:'The endless face';$('rs').textContent=r?r.say:'No finish. Every drop is steeper and faster than the last.';const sp=want();$('rt').innerHTML=r?tasks(sp,P_.bits(sel.run,d)):'';$('rb').textContent=r?`${sp.pitch}° slope, ${Math.round(sp.speed(0)*3.6)} to ${Math.round(sp.speed(1e5)*3.6)} km/h${P_.best(sel.run,d)?', best '+fmt(P_.best(sel.run,d)):''}`:`Best ${fmt(store.get('score',0))}`;
  $('boards').innerHTML=BOARDS.map((b,k)=>`<button data-b="${k}" ${P_.owned(k)?'':'disabled'} aria-pressed="${k===sel.board}" aria-label="${b.name}${P_.owned(k)?'':', needs '+b.need+' flares'}"><i style="background:rgb(${b.deck.map(c=>Math.round(255*Math.pow(c,.4545)))})"></i>${P_.owned(k)?'':`<small>${b.need}</small>`}</button>`).join('');$('bn').textContent=BOARDS[sel.board].name+'. '+BOARDS[sel.board].say}
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;const k=['d','r','b'].find(k=>b.dataset[k]!==undefined);if(!k)return;const v=+b.dataset[k],box=b.closest('.seg,#list,#boards');if(k==='d')sel.diff=v;else if(k==='r'){sel.run=v;n=1}else sel.board=v;P_.save();menu();snd.play.tap();box.querySelector(`[data-${k}="${v}"]`)?.focus({preventScroll:true})}); // the list is drawn afresh, so hand the focus back
// where you are on the run, and where the slab is
const along=s=>{const L=run.course.lines,N=run.sp.seq.length;let i=0;while(i<L.length-1&&L[i].s<s)i++;const a=i?L[i-1].s:0;return cl((i+cl((s-a)/(L[i].s-a)))/(N+1))};
function way(){const N=run.sp.seq.length;$('way').hidden=!N;if(N)$('ticks').innerHTML=[...Array(N)].map((_,i)=>`<i style="top:${(i+1)/(N+1)*100}%"></i>`).join('')}

/* ---------- numbers on screen ---------- */
const fmt=x=>Math.round(x).toLocaleString('en-GB');let hudC={};const set=(i,v)=>{if(hudC[i]!==v){hudC[i]=v;$(i).textContent=v}};
function hud(reset){if(reset){hudC={};$('ms').innerHTML='&nbsp;';set('best','–');set('avg','–');$('streak').style.opacity=0;$('mark').style.opacity=0;$('fill').style.transform='scaleX(0)';$('note').classList.remove('on');stick()}
  set('score',fmt(run.score));set('dist',run.sp.r?`Gate ${min(run.gates+1,run.sp.gates)} of ${run.sp.gates}`:fmt(run.dist)+' m');if(run.sp.r){$('me').style.top=along(run.s)*100+'%';$('sl').style.top=along(max(0,run.slab))*100+'%'}set('kmh',fmt(run.v*3.6));if(noteT&&clock>noteT){noteT=0;$('note').classList.remove('on')}set('gm',fmt(run.gap));$('gap').classList.toggle('near',run.gap<18);
  const c=run.cue;if(c&&c.done!==1)$('fill').style.transform=`scaleX(${cl(1-(run.t-c.t0)*1000/c.W)})`}
let steerOut=1,noteT=0;function note(t,d=1.6){$('note').textContent=t;$('note').classList.add('on');noteT=clock+d}
const knows=store.get('knows',{}),TIP={crack:'Crevasse. Hold jump, let go at the edge',log:'Log. Jump it or go round',beam:'Low trunk. Tuck under, or load a big jump',timber:'Falling tree. Jump it or go round'};
function reacted(e){$('ms').innerHTML=fmt(e.ms)+'<small>ms</small>';set('best',fmt(run.best));set('avg',fmt(run.avg));$('mark').style.left=cl(1-e.ms/run.wins[run.wins.length-1])*100+'%';$('mark').style.opacity=1;$('streak').style.opacity=run.streak?1:0;if(run.streak)$('streak').textContent=run.streak===1?'Under 250':run.streak+' in a row under 250'}
function results(){const r=run,sp=r.sp,won=r.why==='won',ms=store.get('ms',0),nm=r.best&&(!ms||r.best<ms);if(nm)store.set('ms',r.best);let old,top;
  if(sp.r){old=P_.best(sp.run,sp.diff);gain=P_.bank(r);top=gain.top}else{old=store.get('score',0);top=r.score>old;if(top)store.set('score',Math.round(r.score));gain=null}
  const W={tree:'You hit a tree.',rock:'You hit a rock.',timber:'The fallen tree got you. Hop it, or go round.',log:'You caught the log. Jump it, or go round.',beam:'You hit the low trunk. Tuck under, or load a big jump.',crack:'You rode into the crevasse. Let go of jump right before the edge.',caught:'The slab caught you. Carving costs speed, tucking wins it back.',quit:'You stopped here.'};
  $('head').hidden=!won;$('head').textContent=won?sp.r.name:'';$('why').textContent=won?gain.board>0?`New board: ${BOARDS[gain.board].name}. ${BOARDS[gain.board].say}`:gain.opened?`Cleared. ${RUNS[sp.run+1].name} is open.`:`Cleared, with ${fmt(r.left)} m between you and the slab.`:W[r.why]+(r.late&&r.why!=='caught'&&r.why!=='quit'?` You had ${fmt(r.cue.W)} ms.`:'');
  $('tasks').hidden=!sp.r;$('tasks').innerHTML=sp.r?tasks(sp,gain.got,r):'';
  const[g,say]=gradeOf(r);$('grade').textContent=g;$('gsay').textContent=say;$('grade').hidden=!g;const st=(k,v,u='',x='')=>`<div><dt>${k}</dt><dd class="${x}">${v}${u?` <small>${u}</small>`:''}</dd></div>`,o=v=>v?fmt(v):'–';
  $('st').innerHTML=st('Score',fmt(r.score),top?'new best':old?'best '+fmt(old):'',top?'new':'')+st('Best reaction',o(r.best),r.best?nm?'ms, new':'ms':'',nm?'new':'')+st('Average',o(r.avg),r.avg?'ms':'')+st('Gates cleared',r.gates)+st('Distance',fmt(r.dist),'m')+st('Best streak',r.bestStreak);
  const nx=won&&RUNS[sp.run+1];$('again').textContent=won?nx?`Next: ${nx.name}, ${nx.pitch}°`:'The endless face':sp.r?'Try again':pitchAt(n+1)>pitchAt(n)?`Drop in steeper, ${pitchAt(n+1)}°`:'Drop in faster';$('other').hidden=won?false:sp.r?true:n===1;$('other').textContent=won?'Ride it again':'Back to the first slope';if(gain&&gain.board>0)snd.play.good(0);
  // the run as a strip: the closing window above, each answer hanging under it
  const N=r.rts.length,sv=$('trace'),w0=560,h0=130,y=m=>4+(h0-8)*(1-m/1000),x=i=>N<2?w0/2:6+(w0-12)*i/(N-1);sv.setAttribute('viewBox',`0 0 ${w0} ${h0}`);sv.setAttribute('preserveAspectRatio','none');$('tw').hidden=N<2;if(N>1){const wl=r.wins.map((m,i)=>`${x(i)} ${y(m)}`).join('L'),lw=max(1.5,min(4,220/N));
    sv.innerHTML=`<path d="M${wl}L${x(N-1)} ${y(0)}L${x(0)} ${y(0)}Z" fill="rgba(245,241,234,.10)"/><path d="M${wl}" fill="none" stroke="rgba(245,241,234,.55)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`+r.rts.map((m,i)=>`<path d="M${x(i)} ${y(0)}V${y(m)}" stroke="${m<250?'#7dffb4':m/r.wins[i]>.85?'#ffb066':'#f5f1ea'}" stroke-width="${lw}"/>`).join('');$('win').style.top=y(r.wins[N-1])/h0*100+'%'}$('cap').hidden=N<2
  shown=true;$('end').classList.add('on')}
function finish(){mode='end';endT=clock;$('hud').classList.remove('on');$('pads').classList.remove('on');$('bp').hidden=true;let_go()}

/* ---------- one step of the world ---------- */
const root=V(),qy=new T.Quaternion(),qr=new T.Quaternion(),qp=new T.Quaternion(),qz=new T.Quaternion(),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1);
function handle(e){const b=run.b,x=run.x,y=b.y,z=-run.s,v=run.v;switch(e.e){
  case'cue':$('mark').style.opacity=0;snd.play.cue();if(e.L.type==='timber')snd.play.crack();if(TIP[e.L.type]&&(knows[e.L.type]||0)<2)note(TIP[e.L.type],2.4);break;
  case'creak':snd.play.creak();break;
  case'over':note(e.q.m==='log'?'Over the log, +200':'Over the trunk, +200',1.2);snd.play.good(.2);fx.burst(x,y-.2,z,24,3,{w:-v*.6});break;case'under':note('Under it, +120',1);break;
  case'clip':snd.play.bump();shake=max(shake,.6);fx.burst(x,y,z,60,5,{w:-v*.5});note('Caught the trunk',1);break;case'saved':note('That one is forgiven. The next is not',2.2);break;
  case'won':snd.play.win();crouchV=-6;steerOut=b.th>0?-1:1;finish();break;
  case'good':reacted(e);snd.play.good(e.u);break;case'late':$('ms').innerHTML='<small>too late to score</small>';$('streak').style.opacity=0;break;
  case'clear':if(TIP[e.L.type]){knows[e.L.type]=(knows[e.L.type]||0)+1;store.set('knows',knows)}if(e.L.flare)note(e.flare?'Through the flare':'Your own line',1);break;
  case'launch':snd.play.launch();fx.burst(x,y,z,e.big?40:22,3,{w:-v*.6});crouchV=-8;break;
  case'land':landT=clock;crouchV=min(11,2.5+abs(e.hard)*1.1);shake=max(shake,e.big?.45:.18);snd.play.land(e.big);fx.burst(x,y,z,e.big?120:50,e.big?6:4,{w:-v*.72});if(e.pts)note((e.turns?e.turns*360+' and ':'')+e.t.toFixed(1)+' s of air, +'+fmt(e.pts));break;
  case'stumble':shake=max(shake,.7);snd.play.bump();note('Landed sideways');break;
  case'brush':snd.play.brush();fx.burst(e.q.x,y+1.2,-e.q.s,46,3.5,{w:-v*.3});note('Through the branches, +60',1);break;
  case'bump':snd.play.bump();shake=.8;fx.burst(x,y+.5,z,110,6,{w:-v*.4});$('streak').style.opacity=0;note('Clipped it',1);break;
  case'crash':case'fall':snd.play[e.e==='fall'?'thud':'crash']();shake=1.1;fx.burst(x,y+.4,z,170,8,{w:-v*.35});spin={t:0,x,y,z,vx:v*sin(b.th)*.35+rnd(-2,2),vy:e.e==='fall'?1:3.6,vz:-v*(e.e==='fall'?.34:.42),ax:V(rnd(-.4,.4),rnd(-.6,.6),1).normalize(),w:e.e==='fall'?3:-8.5,fall:e.e==='fall'};finish();break;
  case'caught':snd.play.thud();shake=1;spin={t:0,x,y,z,vx:0,vy:2,vz:-v*.7,ax:V(1,0,.3).normalize(),w:-5};finish();break}}
const spray=(dt,x,y,z,e,v,d)=>{const m=e*v/30*dt*(phone?520:1000)*Q.fx;for(let i=m+rnd()|0;i>0;i--){const t=rnd(-.6,.7),u=rnd();fx.grain(x+d*.12+rnd(-.05,.05),y+.05,z+t,d*rnd(1.5,7)*e*(.4+u)+rnd(-.6,.6),(.6+6.2*u)*(.25+.75*e),-v*rnd(.55,.95),rnd(.4,1.1),rnd(.006,.026),1.5)}
  for(let i=dt*(4+130*e*e)*Q.fx+rnd()|0;i>0;i--){const u=rnd();fx.cloud(x+d*rnd(.1,.6),y+.1+u*.3,z+rnd(-.3,.7),d*rnd(1.5,5.5)*e,(.5+4.2*u)*(.2+.8*e),-v*rnd(.62,.92),rnd(.6,1.35),.32,rnd(.8,1.9)*(.35+e),.34+.5*e,{rise:.2,l:1.5,dr:1.5})}};
export function step(dt,now){ // dt: seconds since the last picture
  let S=run,b=run.b,x,s,v;lastNow=now;
  if(mode==='run'){if(st.pop>0&&(st.pop-=dt)<=0){st.pop=0;hands(now)}gamepad();const C=run.course,end=()=>C.lines[C.lines.length-1].s;if(end()<run.s+640)C.pump(1.8);C.fill(run.s+300);if(cardT>0&&(cardT-=dt)<=0)$('card').classList.remove('on');
    clock+=dt;run.step(clock);for(const e of run.ev.splice(0))handle(e);hud();if(run.fxDown){snd.play.thud();shake=max(shake,.7);run.fxDown=0}}else{clock+=dt;if(mode==='title')idle();
    // through the finish: throw the board sideways and let the slab burn out behind you
    if(mode==='end'&&run.why==='won'){if(b.v>1.8||b.air){ridden(b,{steer:clock-endT>.5?steerOut:0,jump:false,tuck:false},dt,run.W);b.ev=null;b.v*=exp(-dt*(clock-endT>.5?1.05:.3))}else b.e*=exp(-dt*5)}}
  const won=mode==='end'&&run.why==='won';
  if(mode==='title'){titleS+=21*dt;if(titleS>-450)titleS=-3900,stage.resetTitle(titleS),clearTrail();S=TS;S.s=titleS;S.x=sin(clock*.55)*3.1+sin(clock*.23)*1.4;S.lat=cos(clock*.55)*3.1*.55+cos(clock*.23)*1.4*.23;S.gap=30+3*sin(clock*.2);S.t=clock;b=null}
  s=S.s;x=S.x;v=S.v;const air=!!(b&&b.air),gy=b?b.g:H(x,s),y=b?b.y:gy,th=b?b.th:Math.atan2(S.lat,21),e=b?b.e:-sin(clock*.55)*.6;
  // ---- body: you lean as hard as the edge bites, the board leads and you follow
  const tk=b&&!air?b.tk:0,ld=b?b.load:0;lean+=((air?-b.sw*.03+e*.15:e*(1+.12*sm(20,40,v)))-lean)*(1-exp(-dt*(air?8:19)));yaw+=(-(th+(air?0:.24*e))-yaw)*(1-exp(-dt*24));
  const ct=air?(b.airT<.16?.12:b.big?(sent.tuck?1:.7):.5):max(tk,ld*.95,.32+.34*abs(lean)+.04*sin(clock*2.3));crouchV+=((ct-pose.crouch)*170-crouchV*18)*dt;pose.crouch=cl(pose.crouch+crouchV*dt,.02,1.1);
  const f=(k,t,r)=>pose[k]+=(t-pose[k])*(1-exp(-dt*r));f('tuck',tk,13);f('bend',cl(lean*.16,-.2,.2),10);f('fold',lean>0?lean*.30:-lean*.06,10);f('turn',cl(-lean*.5,-.5,.5)+(air?cl(b.sw*.14,-.6,.6)+.2:0),10);f('swing',cl(lean*1.1,-1,1),9);f('arms',air?1:max(abs(lean)*.55,.5-(clock-landT)*2,0),10);f('grab',air&&sent.tuck&&b.airT>.12?1:0,13);f('hipX',lean*.05,10);f('hipZ',.03*sin(clock*1.7),5);pose.look=cl(yaw*.5,-.6,.6);pose.t=clock;pose.flail=0;
  root.set(x,y,-s);
  if(spin){spin.t+=dt;const g=spin,gr=()=>H(g.x,-g.z)+(g.fall?-30:.35);g.vy-=9.5*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;if(g.y<gr()){g.y=gr();if(g.vy<-2){fx.burst(g.x,g.y,g.z,46,4.5,{w:g.vz*.4});shake=max(shake,.3)}g.vy=abs(g.vy)*.42;g.vz*=.72;g.vx*=.6;g.w*=.7}g.vz*=exp(-dt*.7);root.set(g.x,g.y,g.z);pose.flail=1;pose.arms=.8;pose.crouch=.5+.3*sin(clock*7)}
  const e1=.6,sl=(H(x+sin(th)*e1,s+cos(th)*e1)-H(x-sin(th)*e1,s-cos(th)*e1))/(2*e1)+(b?b.rs:0),gx=(H(x+.5,s)-H(x-.5,s));pitchB+=((air?cl(b.vy*.05,-.22,.34):Math.atan(sl))-pitchB)*(1-exp(-dt*(air?7:20)));roll+=((air?0:Math.atan(gx)*.85)-roll)*(1-exp(-dt*12));
  rider.root.position.copy(root);qy.setFromAxisAngle(AY,yaw-(b?b.spin:0));qp.setFromAxisAngle(AX,pitchB);qr.setFromAxisAngle(AZ,-lean*.82);qz.setFromAxisAngle(AZ,roll);rider.root.quaternion.copy(qz).multiply(qp).multiply(qy).multiply(qr);
  if(spin){qr.setFromAxisAngle(spin.ax,spin.w*spin.t);rider.root.quaternion.multiply(qr)}rider.board.rotation.z=-lean*.26;rider.pose(pose);rider.frost.value=.45+.4*sm(0,60,clock);
  rider.root.visible=won||!(mode==='end'&&clock-endT>2.2);
  const slip=cl(abs(e)*1.05+abs(th)*.35),edge=air?0:slip,down_=!air&&!spin;if(down_&&(mode!=='end'||won&&b.v>2)){const d=(abs(e)>.08?e:-th)>0?-1:1;spray(dt,x,y,-s,max(.10,edge),v,d);writeTrail(s-.2,x,mix(.15,.32,edge),1)}else writeTrail(s-.2,x,.1,0);
  // ---- the slab
  const sl_=fx.slab;if(won){const t=clock-endT;sl_.s+=(s-13-sl_.s)*(1-exp(-dt*sm(0,1.5,t)*1.1));sl_.horn=mix(sl_.horn,3,1-exp(-dt*1.2));sl_.in_=mix(sl_.in_,26,1-exp(-dt*2));sl_.flank=max(0,sl_.flank-dt*.5);sl_.calm=.45*sm(5,12,t);sl_.power=1.1}
  else if(mode==='end'){const t=clock-endT;sl_.s+=dt*(t<3.4?mix(46,30,cl(t/3.4)):max(0,30-(t-3.4)*13));sl_.horn=mix(sl_.horn,8,1-exp(-dt*1.6));sl_.in_=mix(sl_.in_,24,1-exp(-dt*2));sl_.flank=max(0,sl_.flank-dt*.6);sl_.calm=sm(4.2,9,t);sl_.power=1+.25*sm(0,2,t)}
  else{const g=S.gap;sl_.s=s-(mode==='title'?g:12+g*.82)+1.6*sin(clock*1.3);const c=cl(1-g/60);sl_.flank=mode==='title'?0:.7;sl_.in_=mode==='title'?22:mix(25,14.5,c);sl_.horn=mode==='title'?9:g+mix(58,92,c);sl_.len=sl_.horn+12;sl_.power=mode==='title'?1.08:1}
  U.uT.value=clock;stage.update(dt,clock,S);
  // ---- camera
  const near=mode==='run'?cl(1-S.gap/46):mode==='title'?.55:cl(1-(clock-endT)/9);shake*=exp(-dt*3.2);const sk=(shake*.16+near*near*.028)*(matchMedia('(prefers-reduced-motion:reduce)').matches?.25:1),nz=(a,b)=>n2(clock*a,b)*sk;
  const port=cam.aspect<1,vv=cl((v-22)/30),P=pitch,up=-.005+(P-.42)*.42;let tf;const cp=V(),ct_=V(),back=(port?6.6:5.7)+vv*1.1;
  if(mode==='title'){const sg=sin(clock*.05)*.25;cp.set(x+.4+sg*3,0,-s-(port?6.4:5.6));cp.y=H(cp.x,s+5)+.55;ct_.set(x+(port?.1:2.2),gy+(port?-.9:1.9),-s+1);tf=port?60:48;U.uSun.value.set(-.42,.60,1).normalize()}
  else if(won){const t=clock-endT,e=sm(.1,3.0,t),a=camYaw+e*2.62,r=mix(6.4,port?6.6:5.4,e),sn=sin(a),cs=cos(a);cp.set(x+sn*r,0,-s+cs*r);cp.y=mix(gy+2.5,H(cp.x,-cp.z)+.75,e);const k=(port?0:2.3)*e;ct_.set(x-cs*k,y+mix(1.6,port?-.5:1.7,e),-s+sn*k);tf=mix(64,port?58:50,e)}
  else if(mode==='end'){const t=clock-endT,e=sm(.4,3.4,t),bx=spin?spin.x:x,bz=spin?spin.z:-s;cp.set(bx+2.4+e*3,0,bz+mix(6.5,15,e));cp.y=H(cp.x,-cp.z)+mix(2.3,7.6,e);ct_.set(bx-(port?0:4)*e,H(bx,-bz)+mix(.8,4.8+(P-.42)*9,e),bz-mix(2,22,e));tf=mix(62,port?70:58,e)}
  else{ // behind your shoulder, swinging part of the way round with the board so you look where you are going
    camYaw+=(th*.46-camYaw)*(1-exp(-dt*5));camP.x+=(x-camP.x)*(1-exp(-dt*13));back_+=((held('back')?1:0)-back_)*(1-exp(-dt*14));const cy=camYaw+back_*2.75,sn=sin(cy),cs=cos(cy),d=16;
    cp.set(camP.x-sn*back,0,-s+cs*back);const hc=H(cp.x,-cp.z);cp.y=mix(hc,gy,.45)+2.55+(y-gy)*.6+(port?.35:0)-back_*.7;ct_.set(cp.x+sn*d,cp.y+sin(up)*d*1.02+back_*2.4,cp.z-cs*d);tf=(port?74:62)+vv*15+tk*6;S.view=back_>.02?60:0}
  if(mode!=='run'){camP.x=x;S.view=60}
  // follow smoothly in height, never through the snow
  if(mode==='run'){camQ.y=camQ.y?camQ.y+(cp.y-camQ.y)*(1-exp(-dt*13)):cp.y;const o=camQ.y-cp.y;cp.y+=o;ct_.y+=o}else camQ.y=cp.y;
  cp.y=max(cp.y,H(cp.x,-cp.z)+.35);cam.position.copy(cp).add(V(nz(9,1),nz(11,5),nz(8,9)));cam.up.set(cos(camYaw)*sin(lean*.10),1,0);if(mode!=='run')cam.up.copy(U.uUp.value);cam.lookAt(ct_.x+nz(10,13)*6,ct_.y+nz(12,17)*6,ct_.z);fov+=(tf-fov)*(1-exp(-dt*4));if(mode!=='run'||clock<.1)fov=tf;if(abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld();
  U.uEye.value.set(cam.position.x,0,cam.position.z);
  aimSun(x,gy,-s-(mode==='title'?-14:mode==='end'?6:23));
  const whiteT=mode==='end'&&!won?(()=>{const t=clock-endT;return sm(.35,1.15,t)*sm(3.0,1.5,t)})():0;white+=((mode==='end'?whiteT:0)-white)*(1-exp(-dt*(mode==='end'?14:5)));look.white.value=white;look.frost.value=won?0:mode==='run'?cl(near*1.25-.25):mode==='end'?.35*sm(3,1.6,clock-endT):.0;look.spdT=mode==='run'?.05*vv*vv+.028*tk:0;U.uDust.value+=((won?.35:mode==='end'?1.0:near*.55)-U.uDust.value)*(1-exp(-dt*2));
  fx.stepFx(dt,dt,Q.fx);
  snd.update({v:mode==='end'?max(0,20-(clock-endT)*8):v,air,edge,near,k:mode==='title'?.5:mode==='end'?cl(1-(clock-endT)/2.5):1,r:mode==='title'?.5:mode==='end'?max(.12,1.1-(clock-endT)/7):1});
  if(mode==='end'&&!shown&&clock-endT>(won?3.3:2.5))results()}
/* ---------- keep it smooth: give up pixels before frames, but only if that helps ---------- */
let ft=[];function govern(d){if(test||d>.2)return;ft.push(d);if(ft.length<50||mode==='run'&&run.cue&&!run.cue.done)return;ft.sort((a,b)=>a-b);const m=ft[ft.length*.6|0];ft=[];const lo=.55;if(m>.0195&&scale>lo){scale=max(lo,scale-.1);size()}else if(m>.024&&ql>0)setQ(ql-1,false);else if(m<.0125&&scale<1){scale=min(1,scale+.05);size()}}
function frame(now){requestAnimationFrame(frame);const d=last?(now-last)/1000:.016;last=now;if(paused||document.hidden)return;govern(d);step(min(d,.05),now);post.draw()}

/* ---------- load ---------- */
const slopeLine=$('lp'),slopeB=$('lq');function progress(u,t){const y=x=>180+330*(x/1000)*1.0+14*sin(x*.021)+7*sin(x*.057);let a=`M0 ${y(0)}`,e=1000*u;for(let x=0;x<=e;x+=20)a+=`L${x} ${y(x)}`;slopeLine.setAttribute('d',a+`L${e} 600L0 600Z`);slopeB.setAttribute('d',`M${e-3} ${y(e)}L1000 ${y(1000)+40}L1000 600L${e-3} 600Z`);if(t)$('lt').textContent=t}
async function boot(){try{progress(.03);await wait();setQ(ql);skyDome(scene);progress(.10,'Raising the far range');await wait();carve();progress(.32,'Filling the valley with cloud');await wait();await paint(wait);progress(.48,'Growing the forest');await wait();await stage.buildModels(wait);progress(.70,'Waxing the board');await wait();
    const g=await sculpt(wait);rider=makeRider(g);progress(.86,'Loading the slope');await wait();fx.bakeBillows();await wait();run=new Run(spec(),7);run.view=60;setPitch(24);kit();U.uSun.value.set(-.42,.60,1).normalize();stage.resetTitle(titleS);size();
    mode='title';$('keys').textContent=phone?'Drag anywhere to carve. Hold Jump to load, let go to pop, or just flick up. Hold Tuck, or pull down: faster, lower, less grip.':'Hold left or right to carve. Hold up or space to load a jump, let go to pop. Hold down to tuck: faster, lower, less grip. WASD and the mouse work too, left button jumps and right button tucks. C looks back.';
    stage.update(0,0,run,true);step(.016,0);R.compile(scene,cam);progress(1);post.draw();menu();$('title').classList.add('on');$('load').classList.add('off');setTimeout(()=>$('load').remove(),1000);if(!test)requestAnimationFrame(frame)
  }catch(e){console.error(e);$('lt').textContent='This browser could not start the 3D view. It needs WebGL 2.'}}
if(test)window.G={get run(){return run},drive(I){sent=I;run.hands(run.t,I)},get mode(){return mode},step,draw:post.draw,begin,home,sel,P_,hands,down,stage,fx,R,cam,scene,U,look,set n(v){n=v},get clock(){return clock},set clock(v){clock=v},results,snd,get sent(){return sent},get rider_(){return rider},H,size,setQ,T,V};
boot();
