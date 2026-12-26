import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,rnd,n2,exp} from './math.js';
import {R,scene,cam,U,setPitch,aimSun,phone,opt,tilt,sun,canvas,pitch} from './gfx.js';
import {carve,paint,skyDome} from './backdrop.js';
import {H,writePath,writeTrail,clearTrail,centre} from './ground.js';
import * as stage from './stage.js';
import * as fx from './fx.js';
import {sculpt,makeRider} from './rider.js';
import * as post from './post.js';
import * as snd from './audio.js';
import {Run,K,pitchAt,speedAt,windowAt,gradeOf,START_GAP} from './core.js';
const $=i=>document.getElementById(i),test='test'in opt,wait=()=>new Promise(r=>setTimeout(r,0));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('fracture.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('fracture.'+k,JSON.stringify(v))}catch{}}};

/* ---------- quality ---------- */
const QS=[{px:.75e6,aa:0,sh:1024,shafts:0,blur:0,soft:.34,fx:.45},{px:1.5e6,aa:2,sh:2048,shafts:0,blur:0,soft:.42,fx:.7},{px:2.8e6,aa:4,sh:2048,shafts:1,blur:1,soft:.5,fx:1},{px:5.5e6,aa:4,sh:4096,shafts:1,blur:1,soft:.6,fx:1}];
let ql=opt.q?+opt.q:store.get('quality',2),Q=QS[ql],scale=1,W,Hh;
function size(){const w=innerWidth,h=innerHeight,d=(opt.dpr?+opt.dpr:min(devicePixelRatio||1,Math.sqrt(Q.px/(w*h))))*scale;R.setPixelRatio(d);R.setSize(w,h,false);W=Math.round(w*d);Hh=Math.round(h*d);post.size(W,Hh,Q);cam.aspect=w/h;cam.updateProjectionMatrix()}
function setQ(q,keep=true){ql=q;Q=QS[q];if(keep)store.set('quality',q);if(sun.shadow.mapSize.x!==Q.sh){sun.shadow.mapSize.set(Q.sh,Q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}scale=1;document.querySelectorAll('#qual button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q==q));if(W)size()}

/* ---------- state ---------- */
let mode='load',n=1,run,clock=0,last=0,slow=1,slowT=1,rider,endT=0,shown=false,paused=false,lastDt=.016,camP=V(0,3,8),camQ=V(),shake=0,fov=62,cine=0,white=0,wT=0,spin=null,titleS=-3900,queue=[];
const pose={crouch:.35,fold:0,turn:0,bend:0,swing:0,tuck:0,grab:0,flail:0,arms:0,hipX:0,hipZ:0,look:0,t:0},vel={lean:0,yaw:0,cr:0};let lean=0,yaw=0,crouchV=0,imp=0,latS=0,pitchB=0,landT=-9;
const best=()=>({score:store.get('score',0),ms:store.get('ms',0)});
function begin(){run=new Run(n,opt.seed?+opt.seed:(Math.random()*1e9)|0);setPitch(pitchAt(n));clearTrail();fx.clearFx();stage.reset(run.course);Object.assign(fx.slab,{on:1,calm:0,power:1});clock=0;run.view=0;spin=null;endT=0;shown=false;queue.length=0;slowT=slow=1;cine=0;mode='run';lean=yaw=imp=0;look.desat.value=0;$('hud').classList.add('on');$('pads').classList.add('on');$('bp').hidden=false;for(const s of['title','end','pause'])$(s).classList.remove('on');hud(true);white=1;wT=0;camP.set(0,3,8);stage.update(0,0,run,true);canvas.focus({preventScroll:true})}
const look=post.look;

/* ---------- controls: every press keeps its own time stamp ---------- */
const act=(a,ts)=>{if(mode==='run'&&!paused)queue.push([a,ts||performance.now()])};
const KEYS={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'J',KeyW:'J',Space:'J',ArrowDown:'T',KeyS:'T',ShiftLeft:'T',ShiftRight:'T'};
addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)return toggleMute();if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat)return pause(!paused);if(mode!=='run'){if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&!(document.activeElement instanceof HTMLButtonElement)&&(mode==='title'||mode==='end'&&shown)){e.preventDefault();go()}return}const a=KEYS[e.code];if(a){e.preventDefault();if(!e.repeat)act(a,e.timeStamp)}});
let tp=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){e.preventDefault();if(e.button===0)act('L',e.timeStamp);else if(e.button===2)act('R',e.timeStamp);return}tp={x:e.clientX,y:e.clientY,id:e.pointerId}});
canvas.addEventListener('pointermove',e=>{if(!tp||e.pointerId!==tp.id)return;const x=e.clientX-tp.x,y=e.clientY-tp.y;if(hypot(x,y)<16)return;act(abs(x)>abs(y)?x<0?'L':'R':y<0?'J':'T',e.timeStamp);tp=null});
addEventListener('pointerup',()=>tp=null);addEventListener('contextmenu',e=>e.preventDefault());let wheelT=0;canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.timeStamp-wheelT>180&&abs(e.deltaY)>8)act(e.deltaY<0?'J':'T',e.timeStamp);wheelT=e.timeStamp},{passive:false});
document.querySelectorAll('#pads button').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('dn');act(b.dataset.a,e.timeStamp)});for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,()=>b.classList.remove('dn'))});
addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
function toggleMute(){snd.mute(!snd.muted);$('bm').setAttribute('aria-pressed',snd.muted);$('mw').setAttribute('d',snd.muted?'m16 9.5 5 5m0-5-5 5':'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11')}
function pause(p){if(mode!=='run'||p===paused||run.mode!=='ride')return;paused=p;$('pause').classList.toggle('on',p);snd.hush(p);if(!p){last=0;canvas.focus({preventScroll:true})}}
function go(){snd.start();begin()}
$('start').onclick=go;$('again').onclick=()=>{n++;go()};$('easy').onclick=()=>{n=1;go()};$('resume').onclick=()=>pause(false);$('quit').onclick=()=>{paused=false;snd.hush(false);$('pause').classList.remove('on');run.mode='caught';run.why='quit';finish()};$('bm').onclick=toggleMute;$('bp').onclick=()=>pause(true);document.querySelectorAll('#qual button').forEach(b=>b.onclick=()=>setQ(+b.dataset.q));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});addEventListener('resize',()=>{if(rider)size()});

/* ---------- numbers on screen ---------- */
const fmt=x=>Math.round(x).toLocaleString('en-GB'),ARROW={L:'M62 18 30 50l32 32',R:'m38 18 32 32-32 32',J:'m18 62 32-32 32 32',T:'m18 38 32 32 32-32'};let hudC={};const set=(i,v)=>{if(hudC[i]!==v){hudC[i]=v;$(i).textContent=v}};
function hud(reset){if(reset){hudC={};$('ms').innerHTML='–';set('best','–');set('avg','–');$('streak').style.opacity=0;$('mark').style.opacity=0;$('fill').style.transform='scaleX(0)';$('call').setAttribute('class','')}
  set('score',fmt(run.score));set('dist',fmt(run.dist)+' m');set('gm',fmt(run.gap));$('gap').classList.toggle('near',run.gap<18);
  const c=run.cue;if(c&&!c.act&&!run.late)$('fill').style.transform=`scaleX(${cl(1-(run.t-c.t0)*1000/c.W)})`}
function reacted(e){$('ms').innerHTML=fmt(e.ms)+'<small>ms</small>';set('best',fmt(run.best));set('avg',fmt(run.avg));$('mark').style.left=cl(1-e.ms/run.cue.W)*100+'%';$('mark').style.opacity=1;$('streak').style.opacity=run.streak?1:0;if(run.streak)$('streak').textContent=run.streak===1?'Under 250':run.streak+' in a row under 250'}
function results(){const b=best(),r=run,ns=r.score>b.score,nm=r.best&&(!b.ms||r.best<b.ms);if(ns)store.set('score',Math.round(r.score));if(nm)store.set('ms',r.best);
  const nm_={L:'left',R:'right',J:'jump',T:'tuck'},L=r.line,w=r.cue?fmt(r.cue.W):'';$('why').textContent=r.why==='late'?`Too slow. The flare gave you ${w} ms to ${({L:'go left',R:'go right',J:'jump',T:'tuck'})[L.type]}.`:r.why==='wrong'?`Wrong way. The flare said ${nm_[L.type]}, you answered ${nm_[r.cue.wrong]}.`:r.why==='quit'?'You stopped here.':'The slab caught you. Fast answers and tucking between gates keep it back.';
  const[g,say]=gradeOf(r);$('grade').textContent=g;$('gsay').textContent=say;const st=(k,v,u='',x='')=>`<div><dt>${k}</dt><dd class="${x}">${v}${u?` <small>${u}</small>`:''}</dd></div>`,o=v=>v?fmt(v):'–';
  $('st').innerHTML=st('Score',fmt(r.score),ns?'new':'',ns?'new':'')+st('Gates cleared',r.gates)+st('Distance',fmt(r.dist),'m')+st('Best reaction',o(r.best),r.best?'ms':'',nm?'new':'')+st('Average',o(r.avg),r.avg?'ms':'')+st('Best streak',r.bestStreak)+st('Best score',fmt(max(b.score,r.score)))+st('Fastest ever',o(nm?r.best:b.ms),'ms')+st('Slope',pitchAt(r.n)+'°');
  $('again').textContent=pitchAt(n+1)>pitchAt(n)?`Drop in steeper, ${pitchAt(n+1)}°`:'Drop in faster';$('easy').hidden=n===1;
  // the run as a strip: the closing window above, each answer hanging under it
  const N=r.rts.length,sv=$('trace'),w0=560,h0=130,y=m=>4+(h0-8)*(1-m/1000),x=i=>N<2?w0/2:6+(w0-12)*i/(N-1);sv.setAttribute('viewBox',`0 0 ${w0} ${h0}`);sv.setAttribute('preserveAspectRatio','none');$('tw').hidden=N<2;if(N>1){const wl=r.wins.map((m,i)=>`${x(i)} ${y(m)}`).join('L'),lw=max(1.5,min(4,220/N));
    sv.innerHTML=`<path d="M${wl}L${x(N-1)} ${y(0)}L${x(0)} ${y(0)}Z" fill="rgba(245,241,234,.10)"/><path d="M${wl}" fill="none" stroke="rgba(245,241,234,.55)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`+r.rts.map((m,i)=>`<path d="M${x(i)} ${y(0)}V${y(m)}" stroke="${m<250?'#7dffb4':m/r.wins[i]>.85?'#ffb066':'#f5f1ea'}" stroke-width="${lw}"/>`).join('');$('win').style.top=y(r.wins[N-1])/h0*100+'%'}$('cap').hidden=N<2
  shown=true;$('end').classList.add('on')}
function finish(){mode='end';endT=clock;$('hud').classList.remove('on');$('pads').classList.remove('on');$('bp').hidden=true;$('call').setAttribute('class','')}

/* ---------- one step of the world ---------- */
const root=V(),qy=new T.Quaternion(),qr=new T.Quaternion(),qp=new T.Quaternion(),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1);
function handle(e){const x=run.x,y=H(run.x,run.s)+run.y,z=-run.s,v=run.v;switch(e.e){
  case'cue':e.L.lit=run.cue.t0;e.L.W=e.W;$('call').firstElementChild.setAttribute('d',ARROW[e.L.type]);$('call').setAttribute('class','lit');$('mark').style.opacity=0;snd.play.cue();if(e.L.timber)snd.play.crack();break;
  case'creak':snd.play.creak();break;
  case'good':$('call').setAttribute('class','hit');reacted(e);snd.play.good(e.ms/run.cue.W);break;case'early':$('call').setAttribute('class','hit');$('ms').innerHTML='<small>early, no score</small>';$('streak').style.opacity=0;break;
  case'wrong':case'late':$('call').setAttribute('class','hit');break;case'tuck':snd.play.tuck();break;case'hop':crouchV=-5;break;
  case'launch':snd.play.launch();fx.burst(x,y,z,26,3,{w:-v*.6});crouchV=-7;if(e.big){cine=1;slowT=.42}break;
  case'land':landT=clock;imp=e.big?1:.6;crouchV=e.big?9:5;shake=max(shake,e.big?.5:.25);snd.play.land(e.big);fx.burst(x,y,z,e.big?120:60,e.big?6:4,{w:-v*.72});slowT=1;cine=0;break;
  case'crash':case'fall':snd.play[e.e==='fall'?'thud':'crash']();shake=1.1;fx.burst(x,y+.4,z,170,8,{w:-v*.35});spin={t:0,x,y,z,vx:run.lat*.35+rnd(-2,2),vy:e.e==='fall'?1:3.6,vz:-v*(e.e==='fall'?.34:.42),ax:V(rnd(-.4,.4),rnd(-.6,.6),1).normalize(),w:e.e==='fall'?3:-8.5,fall:e.e==='fall'};finish();break;
  case'caught':snd.play.thud();shake=1;spin={t:0,x,y,z,vx:0,vy:2,vz:-v*.7,ax:V(1,0,.3).normalize(),w:-5};finish();break}}
const spray=(dt,x,y,z,e,v,d)=>{const m=e*v/30*dt*(phone?520:1000)*Q.fx;for(let i=m+rnd()|0;i>0;i--){const t=rnd(-.6,.7),u=rnd();fx.grain(x+d*.12+rnd(-.05,.05),y+.05,z+t,d*rnd(1.5,7)*e*(.4+u)+rnd(-.6,.6),(.6+6.2*u)*(.25+.75*e),-v*rnd(.55,.95),rnd(.4,1.1),rnd(.006,.026),1.5)}
  for(let i=dt*(4+130*e*e)*Q.fx+rnd()|0;i>0;i--){const u=rnd();fx.cloud(x+d*rnd(.1,.6),y+.1+u*.3,z+rnd(-.3,.7),d*rnd(1.5,5.5)*e,(.5+4.2*u)*(.2+.8*e),-v*rnd(.62,.92),rnd(.6,1.35),.32,rnd(.8,1.9)*(.35+e),.34+.5*e,{rise:.2,l:1.5,dr:1.5})}};
export function step(rdt,now){ // rdt: seconds since the last picture
  slow+=(slowT-slow)*(1-exp(-rdt*(slowT<slow?9:7)));const dt=rdt*slow;let S=run,x,y,s,v,airY=0;
  if(mode==='run'){const c0=clock;clock+=dt;if(queue.length){for(const[a,ts]of queue)run.press(a,cl(clock-(now-ts)/1000*slow,c0,clock));queue.length=0}
    run.step(clock);const ev=run.ev.splice(0);for(const e of ev)handle(e);hud();if(run.fxDown){snd.play.thud();shake=max(shake,.7);run.fxDown=0}}
  else clock+=dt;
  if(mode==='title'){titleS+=21*dt;if(titleS>-450)titleS=-3900,stage.resetTitle(titleS),clearTrail();S=run;S.s=titleS;S.x=sin(clock*.55)*3.1+sin(clock*.23)*1.4;S.lat=cos(clock*.55)*3.1*.55+cos(clock*.23)*1.4*.23;S.v=21;S.y=0;S.gap=30+3*sin(clock*.2);S.t=clock}
  s=S.s;x=S.x;v=S.v;y=S.y;const L=mode==='run'?S.line:null;y+=stage.rampAt(L,s);if(S.air&&L)y+=stage.lift(L,s);const gy=H(x,s);
  // ---- body
  const tk=mode==='run'?max(S.tuck,S.cue&&S.cue.act==='T'?1:0):0,ld=S.load||0,lat=S.lat||0;latS+=(lat-latS)*(1-exp(-dt*14));
  const tl=cl(latS/11,-1,1)*.86+(mode==='title'?sin(clock*.55+PI)*.36:0)*-1*0;lean+=((mode==='title'?-sin(clock*.55)*.52:tl)-lean)*(1-exp(-dt*13));yaw+=(cl(-Math.atan2(latS*1.25,v),-.8,.8)-yaw)*(1-exp(-dt*12));
  const ct=S.air?(S.air<.2?.18:S.air<.75?.72:.35):S.hop?.5:tk?1:ld?.95:.34+.22*abs(lean)+.05*sin(clock*2.3);crouchV+=((ct-pose.crouch)*150-crouchV*17)*dt;pose.crouch=cl(pose.crouch+crouchV*dt,.02,1.1);
  const f=(k,t,r)=>pose[k]+=(t-pose[k])*(1-exp(-dt*r));f('tuck',tk,13);f('bend',-lean*0+cl(latS*.02,-.2,.2),10);f('fold',lean>0?lean*.26:lean*.10,9);f('turn',cl(-latS*.05,-.45,.45)+(S.air?.35:0),9);f('swing',cl(latS*.09,-1,1),8);f('arms',S.air?1:max(0,.5-(clock-landT)*2),9);f('grab',S.big_||(S.air>.18&&S.air<.72&&L&&L.big)?1:0,11);f('hipX',-lean*.10,10);f('hipZ',.03*sin(clock*1.7),5);pose.look=cl(-latS*.02,-.3,.3);pose.t=clock;pose.flail=0;
  root.set(x,gy+y,-s);
  if(spin){spin.t+=dt;const g=spin,gr=()=>H(g.x,-g.z)+(g.fall?-30:.35);g.vy-=9.5*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.z+=g.vz*dt;if(g.y<gr()){g.y=gr();if(g.vy<-2){fx.burst(g.x,g.y,g.z,46,4.5,{w:g.vz*.4});shake=max(shake,.3)}g.vy=abs(g.vy)*.42;g.vz*=.72;g.vx*=.6;g.w*=.7}g.vz*=exp(-dt*.7);root.set(g.x,g.y,g.z);pose.flail=1;pose.arms=.8;pose.crouch=.5+.3*sin(clock*7)}
  const e1=.6,sl=(H(x,s+e1)-H(x,s-e1))/(2*e1)+(stage.rampAt(L,s+.3)-stage.rampAt(L,s-.3))/.6,ptT=S.air?mix(.22,-.12,S.air):Math.atan(sl);pitchB+=(ptT-pitchB)*(1-exp(-dt*(S.air?6:18)));
  rider.root.position.copy(root);qy.setFromAxisAngle(AY,yaw+(S.air&&L&&L.big?sin(S.air*PI)*.5:0));qp.setFromAxisAngle(AX,pitchB);qr.setFromAxisAngle(AZ,-lean*.72);rider.root.quaternion.copy(qp).multiply(qy).multiply(qr);
  if(spin){qr.setFromAxisAngle(spin.ax,spin.w*spin.t);rider.root.quaternion.multiply(qr)}rider.board.rotation.z=-lean*.30;pose.look+=yaw*-.0;rider.pose(pose);rider.frost.value=.45+.4*sm(0,60,clock);
  rider.root.visible=!(mode==='end'&&clock-endT>2.2);
  const edge=cl(abs(lean)*1.15,0,1),down=!S.air&&!S.hop&&!spin;if(down&&mode!=='end'){const d=lean>0?-1:1;spray(dt,x,gy+y,-s,max(.10,edge),v,d);writeTrail(s-.2,x,mix(.15,.30,edge),1)}else writeTrail(s-.2,x,.1,0);
  // ---- the slab
  const sl_=fx.slab;if(mode==='end'){const t=clock-endT;sl_.s+=dt*(t<3.4?mix(46,30,cl(t/3.4)):max(0,30-(t-3.4)*13));sl_.horn=mix(sl_.horn,8,1-exp(-dt*1.6));sl_.in_=mix(sl_.in_,24,1-exp(-dt*2));sl_.flank=max(0,sl_.flank-dt*.6);sl_.calm=sm(4.2,9,t);sl_.power=1+.25*sm(0,2,t)}
  else{const g=S.gap;sl_.s=s-(mode==='title'?g:12+g*.82)+1.6*sin(clock*1.3);const c=cl(1-g/60);sl_.flank=mode==='title'?0:.7;sl_.in_=mode==='title'?22:mix(25,14.5,c);sl_.horn=mode==='title'?9:g+mix(58,92,c);sl_.len=sl_.horn+12;sl_.power=mode==='title'?1.08:1}
  U.uT.value=clock;stage.update(dt,clock,S);
  // ---- camera
  const near=mode==='run'?cl(1-S.gap/46):mode==='title'?.55:cl(1-(clock-endT)/9);shake*=exp(-dt*3.2);const sk=(shake*.16+near*near*.028)*(matchMedia('(prefers-reduced-motion:reduce)').matches?.25:1),nz=(a,b)=>n2(clock*a,b)*sk;
  const port=cam.aspect<1,vv=cl((v-22)/30),P=pitch,up=-.005+(P-.42)*.42;let tf;const cp=V(),ct_=V(),back=(port?7.0:6.3)+vv*.9;
  if(mode==='title'){const sg=sin(clock*.05)*.25;cp.set(x+.4+sg*3,0,-s-(port?6.4:5.6));cp.y=H(cp.x,s+5)+.55;ct_.set(x+(port?.1:2.2),gy+(port?-.9:1.9),-s+1);tf=port?60:48;U.uSun.value.set(-.42,.60,1).normalize()}
  else if(mode==='end'){const t=clock-endT,e=sm(.4,3.4,t),bx=spin?spin.x:x,bz=spin?spin.z:-s;cp.set(bx+2.4+e*3,0,bz+mix(6.5,15,e));cp.y=H(cp.x,-cp.z)+mix(2.3,7.6,e);ct_.set(bx-(port?0:4)*e,H(bx,-bz)+mix(.8,4.8+(P-.42)*9,e),bz-mix(2,22,e));tf=mix(62,port?70:58,e)}
  else{cp.set(x*.0+camP.x,0,-s+back);cp.y=H(cp.x,s-back)+2.75+y*.55+(port?.3:0);const d=16;ct_.set(mix(x,camP.x,.35)+latS*.16,cp.y+sin(up)*d*1.02,-s+back-d);tf=(port?74:60)+vv*13+tk*5+(1-slow)*-6}
  if(mode==='run'){camP.x+=(x-camP.x)*(1-exp(-dt*7.5));
    if(cine>0){const u=S.air||0,k=sm(.02,.30,u)*sm(.99,.72,u),th=k*2.40,rr=mix(back,6.2,k);cp.set(mix(cp.x,x,sm(0,.3,k))+sin(th)*rr,mix(cp.y,gy+y+.5,k),-s+cos(th)*rr);ct_.lerp(V(x-.5,gy+y+1.8,-s+1),sm(0,.45,k));tf=mix(tf,port?66:52,k);S.view=k>.01?60:0}else S.view=0}else{camP.x=x;S.view=60}
  // follow smoothly in height, never through the snow
  if(mode==='run'&&!cine){camQ.y=camQ.y?camQ.y+(cp.y-camQ.y)*(1-exp(-dt*11)):cp.y;const o=camQ.y-cp.y;cp.y+=o;ct_.y+=o}else camQ.y=cp.y;
  cp.y=max(cp.y,H(cp.x,-cp.z)+.35);cam.position.copy(cp).add(V(nz(9,1),nz(11,5),nz(8,9)));cam.up.set(sin(-(mode==='run'?lean*.055+latS*.003:0)),1,0);if(mode!=='run')cam.up.copy(U.uUp.value);else if(cine>0)cam.up.lerp(U.uUp.value,sm(.02,.30,S.air||0)*sm(.99,.72,S.air||0)).normalize();cam.lookAt(ct_.x+nz(10,13)*6,ct_.y+nz(12,17)*6,ct_.z);fov+=(tf-fov)*(1-exp(-dt*4));if(mode!=='run'||clock<.1)fov=tf;if(abs(cam.fov-fov)>.02){cam.fov=fov;cam.updateProjectionMatrix()}cam.updateMatrixWorld();
  U.uEye.value.set(cam.position.x,0,cam.position.z);if(mode==='title'||cine>0||mode==='end')U.uEye.value.z+=0;
  aimSun(x,gy,-s-(mode==='title'?-14:mode==='end'?6:23));
  const whiteT=mode==='end'?(()=>{const t=clock-endT;return sm(.35,1.15,t)*sm(3.0,1.5,t)})():0;white+=((mode==='end'?whiteT:0)-white)*(1-exp(-rdt*(mode==='end'?14:5)));look.white.value=white;look.frost.value=mode==='run'?cl(near*1.25-.25):mode==='end'?.35*sm(3,1.6,clock-endT):.0;look.spdT=mode==='run'&&!cine?.05*vv*vv+.028*tk:0;U.uDust.value+=((mode==='end'?1.0:near*.55)-U.uDust.value)*(1-exp(-dt*2));
  fx.stepFx(dt,dt,Q.fx);
  snd.update({v:mode==='end'?max(0,20-(clock-endT)*8):v,air:!!S.air,edge,near,k:mode==='title'?.5:mode==='end'?cl(1-(clock-endT)/2.5):1,r:mode==='title'?.5:mode==='end'?max(.12,1.1-(clock-endT)/7):1});
  if(mode==='end'&&!shown&&clock-endT>2.5)results()}
/* ---------- keep it smooth: give up pixels before frames, but only if that helps ---------- */
let ft=[];function govern(d){if(test||d>.2)return;ft.push(d);if(ft.length<50||mode==='run'&&run.cue&&!run.cue.act)return;ft.sort((a,b)=>a-b);const m=ft[ft.length*.6|0];ft=[];const lo=.55;if(m>.0195&&scale>lo){scale=max(lo,scale-.1);size()}else if(m>.024&&ql>0)setQ(ql-1,false);else if(m<.0125&&scale<1){scale=min(1,scale+.05);size()}}
function frame(now){requestAnimationFrame(frame);const d=last?(now-last)/1000:.016;last=now;if(paused||document.hidden)return;govern(d);step(min(d,.05),now);post.draw()}

/* ---------- load ---------- */
const slopeLine=$('lp'),slopeB=$('lq');function progress(u,t){const y=x=>180+330*(x/1000)*1.0+14*sin(x*.021)+7*sin(x*.057);let a=`M0 ${y(0)}`,e=1000*u;for(let x=0;x<=e;x+=20)a+=`L${x} ${y(x)}`;slopeLine.setAttribute('d',a+`L${e} 600L0 600Z`);slopeB.setAttribute('d',`M${e-3} ${y(e)}L1000 ${y(1000)+40}L1000 600L${e-3} 600Z`);if(t)$('lt').textContent=t}
async function boot(){try{progress(.03);await wait();setQ(ql);skyDome(scene);progress(.10,'Raising the far range');await wait();carve();progress(.32,'Filling the valley with cloud');await wait();await paint(wait);progress(.48,'Growing the forest');await wait();await stage.buildModels(wait);progress(.70,'Waxing the board');await wait();
    const g=await sculpt(wait);rider=makeRider(g);progress(.86,'Loading the slope');await wait();fx.bakeBillows();await wait();run=new Run(1,7);run.view=60;setPitch(pitchAt(1));U.uSun.value.set(-.42,.60,1).normalize();stage.resetTitle(titleS);size();
    mode='title';$('keys').textContent=phone?'Swipe anywhere or use the buttons. Up jumps, down tucks. Tuck between gates to pull away from the slab.':'Arrow keys or WASD, up jumps, down tucks. With a mouse, the two buttons steer and the wheel jumps or tucks. Tuck between gates to pull away from the slab.';
    stage.update(0,0,run,true);step(.016,0);R.compile(scene,cam);progress(1);post.draw();$('title').classList.add('on');$('load').classList.add('off');setTimeout(()=>$('load').remove(),1000);if(!test)requestAnimationFrame(frame)
  }catch(e){console.error(e);$('lt').textContent='This browser could not start the 3D view. It needs WebGL 2.'}}
if(test)window.G={get run(){return run},get mode(){return mode},step,draw:post.draw,begin,act,stage,fx,R,cam,scene,U,look,set n(v){n=v},get clock(){return clock},set clock(v){clock=v},results,snd,get rider_(){return rider},H,size,setQ,T,V};
boot();
