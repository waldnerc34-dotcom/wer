// The ride itself: board physics, the slope, everything solid on it, and the proof that you can always get through.
// Nothing is drawn here, so all of it can be played and checked without a screen.
// s = metres down the fall line, x = metres to the right, y = height.
const {min,max,abs,exp,hypot,round,sin,cos,sign,PI,floor,ceil,sqrt}=Math;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const K={
  W0:980,W1:460,          // reaction window in ms, slowest and fastest
  V0:21,VW:41,VMAX:45,    // m/s, on medium: where the window starts to close, where it is tightest, and the fastest cruise
  CARVE:22,TURN:2.5,      // sideways grip of a full edge in m/s2, and the tightest turn in rad/s at low speed
  RET:3.3,                // how firmly a flat board swings back to the fall line
  TUCK:1.16,ACC:5.6,SCRUB:.30,
  R:.30,H:1.75,HT:.95,    // rider: radius, standing height, tucked height
  G:8.9,POP:4.4,LOAD:2.0, // an ollie: quick tap, and what a loaded one adds
  GUESS:.1};              // sooner than this after the flare is a guess, not a reaction
export const rng=a=>(lo=0,hi=1)=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return lo+(hi-lo)*((t^t>>>14)>>>0)/4294967296};
export const pitchAt=n=>min(24+2*(n-1),36);

/* ---------- how hard ---------- */
// v: speed, W: reaction window from first to last, dens: loose trees and rocks, hold: how far back the slab settles, push: how fast it makes up ground
export const DIFF=[
  {key:'easy',name:'Easy',say:'Slower, more time, one crash forgiven.',v:.80,W:[1200,700],dens:.60,hold:52,push:.7,saves:1,start:58,avg:520},
  {key:'medium',name:'Medium',say:'Your window closes from 980 to 460 ms.',v:1,W:[K.W0,K.W1],dens:1,hold:42,push:1,saves:0,start:46,avg:430},
  {key:'hard',name:'Hard',say:'Faster, tighter, and the slab sits on your tail.',v:1.08,W:[800,K.W1],dens:1.25,hold:36,push:1.1,saves:0,start:40,avg:360}];
// ten runs, top to bottom of the mountain. seq: g rocks with openings, l log, b low trunk, t falling tree, c crevasse, k kicker
// v: cruise at the top and at the finish, w: half width of the gully, bank and roll: its walls and rollers, sky: dusk, snowfall, fog
export const RUNS=[
  {name:'First Tracks',say:'Wide open and fresh. Find your edges.',seq:'gglgkglggk',v:[18,22],pitch:22,w:12.5,bank:.8,roll:.8,sky:[0,0,0],goal:['lit',3,'Ride through 3 lit openings']},
  {name:'Deadfall',say:'The last storm put half the forest on the ground.',seq:'gltbglktbgtl',v:[20,25],pitch:24,w:12.5,bank:1,roll:1,sky:[.10,0,0],goal:['over',3,'Jump 3 fallen trees']},
  {name:'Windlip',say:'The wind has been building kickers all winter.',seq:'gkkglkgkbkgkk',v:[22,27],pitch:25,w:13.5,bank:1.1,roll:1.5,sky:[.05,0,0],goal:['airT',9,'Spend 9 seconds in the air']},
  {name:'Blue Ice',say:'The glacier is open. Jump late, jump clean.',seq:'gcgckcglcgkcg',v:[24,29],pitch:27,w:12.5,bank:.9,roll:.7,sky:[.0,.35,.5],goal:['left',40,'Finish with the slab 40 m behind']},
  {name:'Black Timber',say:'Tight trees, and some of them are coming down.',seq:'tgbtgltgktbgtg',v:[25,31],pitch:28,w:12.5,bank:1,roll:1,trees:1.5,sky:[.35,.5,.5],goal:['brush',5,'Brush through 5 trees']},
  {name:'The Narrows',say:'High walls, nowhere to run wide.',seq:'gglgtgkgbgglgc',v:[27,33],pitch:29,w:9.5,bank:1.7,roll:1,sky:[.45,0,.2],goal:['clean',1,'Never clip anything']},
  {name:'Bone Garden',say:'Wind-scoured rock from wall to wall.',seq:'ggkgglggcggkgbg',v:[29,36],pitch:31,w:13.5,bank:.9,roll:1.2,rocks:1.35,sky:[.55,0,0],goal:['lit',6,'Ride through 6 lit openings']},
  {name:'Icefall',say:'Ledge, crack, ledge, crack. In a blizzard.',seq:'gckcgkcbckgckcgk',v:[31,39],pitch:33,w:12.5,bank:1.2,roll:1.4,sky:[.55,1,1],goal:['spins',1,'Land a full spin']},
  {name:'Last Light',say:'The sun is gone. The flares are all you have.',seq:'gtgbckgltgkcgbgtg',v:[33,42],pitch:34,w:12.5,bank:1.1,roll:1.1,sky:[.95,0,.3],goal:['tuckT',15,'Hold a tuck for 15 seconds']},
  {name:'Fracture Line',say:'Where it broke. Everything, at full speed.',seq:'gcktgbglkcgtgbkcglgtg',v:[36,45],pitch:36,w:12,bank:1.4,roll:1.2,sky:[1,.6,.4],goal:['clean',1,'Never clip anything']}];
// boards are earned with flares. Every one of them stays inside what the proof allows for
export const BOARDS=[
  {name:'House board',say:'Does everything.',need:0,grip:1,pop:1,top:1,spin:1,col:[.78,.105,.018],deck:[.70,.20,.03]},
  {name:'Carver',say:'Bites hard, turns on a coin.',need:4,grip:1.16,pop:1,top:.99,spin:.9,col:[.02,.20,.52],deck:[.03,.30,.70]},
  {name:'Park twin',say:'Big pop, quick spins, looser edge.',need:10,grip:.95,pop:1.14,top:.98,spin:1.4,col:[.80,.42,.02],deck:[.85,.50,.03]},
  {name:'Race plank',say:'The slab will not enjoy this.',need:18,grip:1.02,pop:1,top:1.035,spin:.8,col:[.42,.012,.05],deck:[.62,.02,.07]},
  {name:'Swallowtail',say:'Grip, pop and speed. You earned it.',need:28,grip:1.10,pop:1.08,top:1.03,spin:1.15,col:[.02,.30,.24],deck:[.04,.55,.42]}];
// everything a course and a run need to know. Without o.run it is the endless face, steeper and faster every time you drop in again
export function spec(o={}){const d=DIFF[o.diff??1],r=o.run===undefined||o.run===null?null:RUNS[o.run],n=o.n||1,v0=(r?r.v[0]:min(K.V0+1.8*(n-1),33))*d.v,v1=(r?r.v[1]:K.VMAX)*d.v,len=r?r.seq.length*120:0;
  const speed=s=>r?v0+(v1-v0)*cl(s/len):v0+(v1-v0)*(1-exp(-max(s,0)/3400));
  return{run:r?o.run:null,diff:o.diff??1,n,d,r,key:[r?o.run:'e',o.diff??1,n].join(),speed,win:v=>d.W[0]+(d.W[1]-d.W[0])*cl((v/d.v-K.V0-1)/(K.VW-K.V0-1))**.85,pitch:r?r.pitch:pitchAt(n),seq:r?r.seq:'',gates:r?[...r.seq].filter(c=>c!=='k').length:0,dens:d.dens,
    shape:r?{w:r.w,b:r.bank,r:r.roll}:{w:12.5,b:1,r:1},trees:r&&r.trees||1,rocks:r&&r.rocks||1,sky:r?r.sky:[min(.12*(n-1),.8),0,0],avg:r?round((d.avg-o.run*4)/10)*10:0}}

/* ---------- the slope ---------- */
export const pathOf=seed=>{const a=seed%6.283,b=seed*.37%6.283;return s=>sm(15,150,s)*(12*sin(s/126+a)+4*sin(s/59+b))};
const FLAT={w:12.5,b:1,r:1};
export function terrain(x,s,c,S=FLAT){const q=x-c,a=abs(q),g=q<0?-1:1,b=max(0,a-S.w),k=1+.35*sin(s*.023+g*2.1)+.22*sin(s*.061+g*.7);
  return S.r*(.55*sin(s*.052+sin(x*.045+1)*1.2)+.30*sin(s*.119+x*.11+2))+.15*sin(x*.37+s*.17+sin(s*.09)*2)+17*S.b*k*(1-exp(-.70*b*b/(b+9)/16))+sm(0,9,b)*(.85*sin(x*.33+s*.21)*sin(s*.27-x*.15)+.3*sin(x*.9+s*.31)*sin(s*.7))}
export const RL=7,RW=2.7;                                    // a kicker: length, half width
const rampY=(r,x,s)=>{const v=(s-r.s+RL)/RL;if(v<0||v>1)return 0;const u=abs(x-r.x)/(RW-.35*v);return u>1?0:r.h*v**1.7*sm(1,.80,u)};
export const lens=(x,x0)=>sqrt(max(0,1-cl(abs(x-x0)/19)**4)),jag=(x,e)=>.36*sin(x*.9+e)+.17*sin(x*2.3+e*1.7)+.07*sin(x*5.7+e*3.1);
// inside a crack, m metres in from its edge
export const inCrack=(q,x,s,m=0)=>{const l=lens(x,q.x0);if(l<.05)return false;const c=(q.s0+q.s1)/2,w=(q.s1-q.s0)/2*l;return s>c-w+jag(x,q.e)*l+m&&s<c+w+jag(x,q.e+4)*l-m};

/* ---------- the board ---------- */
// one small step of riding. b: the rider, I: what your hands are doing {steer -1..1, jump, tuck}, W: the world {h(x,s), B(s), ramps(s)}
export function ridden(b,I,dt,W){
  const tk=I.tuck&&!b.air;b.tk+=((I.tuck?1:0)-b.tk)*(1-exp(-dt*14));b.h=K.H+(K.HT-K.H)*b.tk;
  // the edge follows your hands within a few hundredths of a second, quicker still when you throw it the other way
  const want=I.steer*(tk?.62:1);b.e+=(want-b.e)*(1-exp(-dt*(want*b.e<0?22:15)));
  const v=max(b.v,4),B=W.B(b.s)*b.top*(1+(K.TUCK-1)*b.tk);
  if(!b.air){
    const grip=K.CARVE*b.grip*b.e*(b.e*b.th<0?1.45:1),flat=1-min(1,abs(b.e));
    b.w=cl(grip/v,-K.TURN,K.TURN)-b.th*(.22+K.RET*flat*flat);
    const gx=(W.h(b.x+.5,b.s)-W.h(b.x-.5,b.s)),bank=-K.G*cl(gx,-1.2,1.2)*.95*cos(b.th);b.w+=bank/v;
    b.th=cl(b.th+b.w*dt,-1.32,1.32);b.lat=b.w*v;
    b.v+=(K.ACC*(cos(b.th)-(b.v/B)**2-K.SCRUB*b.e*b.e*min(1,b.v/12)))*dt;if(b.v<1.5)b.v=1.5;
  }else{b.th=cl(b.th+b.e*4.5/v*dt,-1.2,1.2);b.lat=b.e*4.5;b.v+=K.ACC*.25*(cos(b.th)-(b.v/B)**2)*dt;
    // in the air your hands turn you: let go and you settle on the landing
    // only a fresh push spins you: a turn you were still holding at the lip does not. Close to the snow the board lines itself up
    if(abs(I.steer)<.2)b.lock=false;const n=round(b.spin/(2*PI))*2*PI,eta=(b.vy+sqrt(max(0,b.vy*b.vy+2*K.G*max(0,b.y-b.g))))/K.G,settle=b.lock||abs(I.steer)<.2||eta<.38&&abs(n-b.spin)<1.7;
    if(b.big){if(settle)b.sw+=((n-b.spin)*46-b.sw*10)*dt;else b.sw+=(I.steer*5.6*b.tw-b.sw)*(1-exp(-dt*7))}else b.sw=0;b.spin+=b.sw*dt;b.airT+=dt}
  b.x+=sin(b.th)*b.v*dt;const ds=cos(b.th)*b.v*dt,s0=b.s;b.s+=ds;
  const g=W.h(b.x,b.s);let r=0;for(const k of W.ramps)if(b.s>k.s-RL&&s0<k.s+.5)r=max(r,rampY(k,b.x,b.s));
  // loading and popping
  const J=!!I.jump;if(J&&!b.j)b.pressed=0;b.pressed=J?(b.pressed||0)+dt:b.pressed;
  if(!b.air){let vy=0,pop=false;b.load=J?cl(b.load+dt/.30):b.load;
    if(!J&&(b.j||b.buf>0)){vy=(K.POP+K.LOAD*b.load)*b.pop;pop=true}
    const lip=b.ramp>.12&&r<b.ramp*.6;                        // rode off the end of a kicker
    if(lip)vy+=min(9.5,b.v*b.rs)*(1);
    if(pop||lip){b.air=true;b.airT=0;b.vy=vy;b.y=max(g+r,b.g+b.ramp)+.02;b.big=vy>6;b.lock=abs(I.steer)>.2;b.load=0;b.buf=0;b.ev=b.ev||[];b.ev.push({e:'launch',big:b.big,pop})}
    else b.y=g+r;b.vg=0;
    if(!J)b.load=max(0,b.load-dt*6);b.rs=r>.03?max((r-b.ramp)/max(ds,.01),0)*.35+(b.rs||0)*.65:0;b.ramp=r}
  else{if(b.j&&!J)b.buf=.13;b.buf-=dt;b.y+=b.vy*dt-.5*K.G*dt*dt;b.vy-=K.G*dt;
    if(b.y<=g+r){const hard=-b.vy;b.y=g+r;b.air=false;b.ramp=0;b.rs=0;const turns=round(b.spin/(2*PI)),off=abs(b.spin-turns*2*PI);b.ev=b.ev||[];b.ev.push({e:'land',big:b.big,t:b.airT,turns:abs(turns),off,hard});if(off>1.05)b.v*=.62;b.spin=0;b.sw=0;b.big=false;b.vy=0;b.load=0}}
  b.j=J;b.g=g;return b}
export const rider=(o={})=>({x:0,s:0,y:0,v:9,th:0,e:0,w:0,lat:0,air:false,airT:0,vy:0,spin:0,sw:0,big:false,h:K.H,tk:0,load:0,j:false,buf:0,g:0,ramp:0,rs:0,pressed:0,ev:null,grip:1,pop:1,top:1,tw:1,...o});
export const above=b=>b.y-b.g;
// does the body meet this thing? 0 no, 1 a glancing blow, 2 square on
export function meets(q,b,m=0){const y=b.y-b.g;
  if(q.k==='c'){if(y>q.h)return 0;const dx=q.x-b.x,ds=q.s-b.s,R=q.r+K.R+m;if(dx*dx+ds*ds>R*R)return 0;return abs(dx*cos(b.th)-ds*sin(b.th))>R*.74?1:2}
  if(q.k==='b')return !q.up&&b.x>q.x0-K.R-m&&b.x<q.x1+K.R+m&&abs(b.s-q.s)<q.d+.25+m&&y<q.y1&&y+b.h>q.y0?(y>q.y1-.40?1:2):0;
  return !b.air&&inCrack(q,b.x,b.s,.45)?2:0}

/* ---------- the proof ---------- */
// Every way a rider could be moving when a flare lights is a point on a lattice: where across the gully, and how fast sideways.
// Walking it backwards from below the band tells exactly from which of those a way through still exists, using only
// two thirds of the board's real grip. The flare is then lit early enough that all of them have one after the full window.
const DT=.1,DX=.15,NX=103,NW=11,SX=2*NX+1,SW=2*NW+1;           // 1.5 m/s sideways per tenth of a second = 15 m/s2
function* back(col,path,s0,s1,v){const n=ceil((s1-s0)/(v*DT)),near=[],out=Array(n+1);let V=new Uint8Array(SX*SW).fill(1);out[n]=V;
  for(let k=n-1;k>=0;k--){const s=s0+k*v*DT,e=s+v*DT,c=path(s),c1=path(e);near.length=0;let fly=false;for(const q of col){if(q.k==='g'){if(e>q.s0-1&&s<q.s1+3)fly=true}else if(q.k==='b'){if(!q.low&&q.s>s-1.5&&q.s<=e+1.5)near.push(q)}else if(q.s+q.r>s-1&&q.s-q.r<e+1)near.push(q)}
    const N=new Uint8Array(SX*SW);
    for(let i=0;i<SX;i++){const x=(i-NX)*DX+c;for(let j=0;j<SW;j++){const w=j-NW,i1=i+w;if(i1<0||i1>=SX)continue;const p=i1*SW+j;if(fly?!V[p]:!(V[p]||j>0&&V[p-1]||j<SW-1&&V[p+1]))continue;
      let ok=1;if(near.length){const x1=(i1-NX)*DX+c1,dx=x1-x,ds=e-s,L=dx*dx+ds*ds;for(const q of near){if(q.k==='b'){if(q.x1+.75>min(x,x1)&&q.x0-.75<max(x,x1)){const t=cl((q.s-s)/ds),X=x+dx*t;if(X>q.x0-.75&&X<q.x1+.75){ok=0;break}}continue}
        const t=cl(((q.x-x)*dx+(q.s-s)*ds)/L),R=q.r+K.R+.22,a=x+dx*t-q.x,b=s+ds*t-q.s;if(a*a+b*b<R*R){ok=0;break}}}
      if(ok)N[i*SW+j]=1}}
    V=N;out[k]=V;if((n-k)%2===0)yield}
  return{out,n,s0,ds:v*DT}}
// how many seconds before the band everyone who is not already doomed by something else can still make it
function* leadFor(L,field,path,from,v,w){const EDGE=round((w+.9)/DX),s1=L.s+max(9,(L.after||0)),a=yield* back([...field,...L.col],path,from,s1,v),b=yield* back(field,path,from,s1,v);let worst=-1,open=0;yield;
  for(let k=a.n;k>=0;k--){const A=a.out[k],F=b.out[k];let bad=0;for(let i=NX-EDGE;i<=NX+EDGE&&!bad;i++)for(let j=1;j<SW-1;j++){const w=j-NW,i2=i+w*4;if(abs(i2-NX)>EDGE)continue;if(F[i*SW+j]&&!A[i*SW+j]){bad=1;break}}
    if(bad)worst=max(worst,L.s-(a.s0+k*a.ds));if(k%6===0)yield}
  // and from just below the last band there is a way to where this one is revealed
  const A=a.out[0];for(let i=NX-EDGE;i<=NX+EDGE;i++)for(let j=NW-2;j<=NW+2;j++)if(!A[i*SW+j])open++;
  return{T:worst/v+DT,shut:open}}

export class Course{
  constructor(sp,seed){Object.assign(this,{sp,seed,R:rng(seed),lines:[],ramps:[],tried:0,thrown:{},hist:'',done:false,w:sp.shape.w});this.path=pathOf(seed%1e5/1e3+sp.n);this.end=0;this.job=null}
  // build the next band; may be spread over many frames
  *make(){if(this.done)return null;if(this.sp.seq&&this.lines.length===this.sp.seq.length){const s=this.end+this.sp.speed(this.end)*1.5+12,L={i:this.lines.length,s,type:'finish',col:[],field:[],gaps:[],T:0,seed:1};this.lines.push(L);this.end=s+900;this.done=true;return L}
    for(let k=0;;k++){this.tried++;const L=this.draft(k),bad=yield* this.check(L);if(!bad){this.lines.push(L);if(L.ramps)this.ramps.push(...L.ramps);this.end=L.s+(L.after||0);this.hist=(this.hist+L.type[0]).slice(-3);return L}
    const tg=L.type+': '+bad;this.thrown[tg]=(this.thrown[tg]||0)+1;if(k>300)throw Error('no layout: '+bad)}}
  next(){const g=this.job||this.make();this.job=null;let r;do r=g.next();while(!r.done);return r.value}
  // make sure the slope reaches at least this far
  fill(to){while(!this.done&&(!this.lines.length||this.lines[this.lines.length-1].s<to))this.next();return this}
  pump(ms){if(this.done)return true;const t=performance.now();do{this.job??=this.make();if(this.job.next().done){this.job=null;return true}}while(performance.now()-t<ms&&!this.done);return false}
  *check(L){const prev=this.lines[this.lines.length-1],from=(prev?prev.s+max(2,prev.after||0):6),B=this.sp.speed(L.s),W=this.sp.win(B)/1000;let T=0;
    for(const g of L.col)if(g.k==='g'&&g.s1-g.s0+1.2>B*.72*(2*K.POP/K.G))return'gap too wide';
    if(L.type==='kick')return'';
    for(const v of[B*.92,B*K.TUCK*1.03]){const r=yield* leadFor(L,L.field,this.path,from,v,this.w);if(r.shut)return'blocked';T=max(T,r.T)}
    // people are not lattices: a quarter more time than the proof needs, and a beat on top
    L.T=T*1.25+.14;if(L.jumpy)L.T=max(L.T,.80);if(L.T>2.7)return'too far across';
    if(L.s-B*K.TUCK*(W+L.T)-from<B*.25)return'too soon';return''}
  draft(k){const R=this.R,i=this.lines.length,P=this.path,sp=this.sp,hw=this.w,lead=sp.run===0?2:i<2&&!sp.seq?2:1;let type;const early=i<lead;
    if(sp.seq)type={g:'gap',l:'log',b:'beam',t:'timber',c:'crack',k:'kick'}[sp.seq[i]];
    else{const u=R();type=i<2?'gap':u<.50?'gap':u<.64?'crack':u<.76?'beam':u<.86?'log':'timber';if(this.hist.slice(-2)===type[0].repeat(2)&&type!=='gap')type='gap';if(i>1&&!this.hist.includes('k')&&R()<.45)type='kick'}
    if(!sp.seq){if(k%25)type=this.want;else this.want=type}   // a refused layout is redrawn as the same kind, so hard kinds do not die out
    const s0=this.end,vg=sp.speed(s0+90),v=vg*K.TUCK,W=sp.win(vg)/1000,rest=early?1:R(.35,1.5)*(1-.25*sm(0,4000,s0)),s=max(s0+v*(W+(type==='gap'||type==='timber'?1.75:1.0)+rest)+k*.4,i?0:95);
    const L={i,s,type,seed:R()*1e6|0,col:[],field:[],gaps:[],W:0},c=L.col,B=sp.speed(s);
    const rock=(a,q,s,r=R(1,1.55))=>a.push({k:'c',m:'rock',x:P(s)+q,s,r,h:r*R(1.25,1.6),q:R()}),tree=(a,q,s)=>a.push({k:'c',m:'tree',x:P(s)+q,s,r:.30,h:9,q:R(),t:R(6.5,12)});
    // the open slope above the band: trees and rocks you can see coming and ride around as you like
    if(type!=='kick'){const a=s0+B*.5,b=s-B*.42,m=round((b-a)/9*sp.dens*max(sp.trees,sp.rocks)*(early?.45:R(.7,1.2)*(sp.seq?1:.8+.35*sm(0,2500,s))));for(let j=0;j<m;j++){const q=R(-hw-1.5,hw+1.5),ss=R(a,b);if(L.field.some(o=>hypot(o.s-ss,(o.x-P(o.s)-q)*2)<8))continue;R()<.62*sp.trees/sp.rocks?tree(L.field,q,ss):rock(L.field,q,ss,R(.7,1.3))}}
    if(type==='gap'){ // rocks and trees right across, with two or three clear openings in it
      const w=(5.4-1.0*cl((B-K.V0)/22)+(sp.diff?0:.5))/2,m=hw>11&&(early||R()<.6)?3:2,off=R(-1.6,1.6);for(let j=0;j<m;j++)L.gaps.push({q:(j-(m-1)/2)*(m===3?9.6:hw)+off+R(-.9,.9),w});
      for(let q=-hw-3.5;q<hw+3.5;){const big=R()<.6*sp.rocks/sp.trees,r=big?R(.95,1.6):.95,g=L.gaps.find(g=>abs(q+r-g.q)<g.w+r);if(g){const e=g.q+g.w;if(e<=q){q+=.3;continue}q=e;continue}const ss=s+R(-1.4,1.4);if(big)rock(c,q+r,ss,r);else tree(c,q+r,ss);q+=r*2-R(-.2,.45)}
      for(const g of L.gaps)g.x=P(s)+g.q}
    else if(type==='timber'){const d=R()<.5?-1:1,b=P(s)-d*R(8,hw);L.base=b;L.dir=d;const e=b+d*9.6;c.push({k:'b',m:'timber',s,x0:min(b,e),x1:max(b,e),y0:0,y1:.80,d:.4,up:true},{k:'c',m:'tree',x:b,s,r:.34,h:9,bare:true});L.gaps=[{x:e+d*3.1,w:2.4}];L.gaps[0].q=L.gaps[0].x-P(s)}
    else if(type==='crack'){const w=min(R(.45,.98)*B*.68*(2*K.POP/K.G)-1.4,21);c.push({k:'g',s0:s,s1:s+w,x0:P(s+w/2),e:L.seed%31});L.after=w+B*1.25;L.jumpy=1;L.gaps=[-6.5,0,6.5].map(q=>({q,x:P(s)+q,w:3.2}))}
    else if(type==='beam'||type==='log'){const lo=type==='log',half=R(6,8.4),q=R(-4,4),x=P(s)+q,y=lo?0:R(1.03,1.10);c.push({k:'b',m:type,s,x0:x-half,x1:x+half,y0:y,y1:lo?.50:y+.46,d:.3,low:true});L.x0=x;L.jumpy=1;L.gaps=[{q,x,w:half-1.6}];if(!lo)for(const d of[-1,1])rock(c,q+d*(half-.3),s+R(-.3,.3),1.2)}
    else{const m=R()<.5?2:1;L.ramps=[];L.after=B*K.TUCK*2.35;for(let j=0;j<m;j++){const sl=6.4/B,h=sl*RL/1.7;L.ramps.push({x:P(s)+(m>1?(j?5.5:-5.5):0)+R(-3,3),s,h})}}
    return L}
}

/* ---------- one run ---------- */
export class Run{
  constructor(sp,seed=Date.now(),fast=true,board=BOARDS[0]){const c=new Course(sp,seed),v=sp.speed(0);Object.assign(this,{sp,n:sp.n,seed,course:c,t:0,I:{steer:0,jump:false,tuck:false},k:0,cue:null,mode:'ride',slab:-sp.d.start,saves:sp.d.saves,score:0,dist:0,rts:[],wins:[],best:0,avg:0,last:0,streak:0,bestStreak:0,gates:0,air:0,bestAir:0,ev:[],why:'',extra:[],q:[],near:new Set,
      lit:0,over:0,airT:0,cracks:0,brush:0,clips:0,spins:0,tuckT:0,left:0});
    this.W={h:(x,s)=>terrain(x,s,c.path(s),sp.shape),B:s=>sp.speed(s),ramps:c.ramps};this.ride(board);if(fast)c.fill(200)}
  ride(o){this.b=rider({v:this.sp.speed(0)*.45,grip:o.grip,pop:o.pop,top:o.top,tw:o.spin});this.b.y=this.b.g=this.W.h(0,0);return this}
  // what this run asks for besides getting down: how far along you are, and whether it is done
  goal(){const g=this.sp.r&&this.sp.r.goal;if(!g)return null;const have=g[0]==='clean'?this.clips?0:1:this[g[0]];return{have:min(have,g[1]),need:g[1],say:g[2],ok:have>=g[1],clean:g[0]==='clean'}}
  // the three flares: down in one piece, quick enough, and the run's own task
  earned(){const w=this.mode==='won';return[w,w&&this.rts.length>2&&this.avg<=this.sp.avg,w&&this.goal().ok]}
  get line(){return this.course.lines[min(this.k,this.course.lines.length-1)]}get x(){return this.b.x}get s(){return this.b.s}get v(){return this.b.v}get gap(){return this.b.s-this.slab}get lat(){return this.b.lat}
  emit(e,d={}){this.ev.push({e,...d})}
  // your hands, with the moment they moved
  hands(t,I){this.q.push([t,{...I}])}
  answer(t,I){const c=this.cue,p=this.I;if(c&&!c.done&&t>=c.t0){const L=c.L,turned=c.dir?(I.steer-c.steer)*c.dir>=.3:abs(I.steer-c.steer)>=.3,jump=I.jump&&!p.jump,tuck=I.tuck&&!p.tuck;
      if(L.type==='gap'?turned:L.type==='timber'?jump||turned:L.type==='crack'?jump:L.type==='log'?jump||turned:tuck||jump||turned){const r=t-c.t0,ms=round(r*1000);
        if(r<K.GUESS)c.steer=I.steer; // your hands were already on the move, the clock waits for the next one
        else{c.done=1;if(ms>c.W){this.streak=0;this.emit('late')}
          else{this.last=ms;this.rts.push(ms);this.wins.push(c.W);this.best=this.best?min(this.best,ms):ms;this.avg+=(ms-this.avg)/this.rts.length;this.streak=ms<250?this.streak+1:0;this.bestStreak=max(this.bestStreak,this.streak);const u=ms/c.W,pts=round(1000*max(0,1-u*.85)**1.3*(this.v/K.V0)*(1+.1*min(this.streak,10)));this.score+=pts;c.pts=pts;this.emit('good',{ms,pts,u})}}}}
    this.I=I}
  step(t1){const end=t1;while(this.t<end-1e-6&&this.mode==='ride'){let to=min(end,this.t+1/120);if(this.q.length&&this.q[0][0]<=this.t+1e-6){this.answer(max(this.q[0][0],this.t),this.q.shift()[1]);continue}if(this.q.length)to=min(to,max(this.q[0][0],this.t+1e-4));this.sub(to-this.t);this.t=to}
    if(this.mode!=='ride'){this.t=t1;return}const c=this.course,L=this.line,b=this.b;
    if(!this.cue&&L&&L.type!=='kick'&&L.type!=='finish'){const vs=max(b.v*cos(b.th),6),W=this.sp.win(this.sp.speed(this.s)),d=L.s-this.s;
      if(L.type==='timber'&&!L.warned&&d<vs*(W/1000+L.T+1.05)){L.warned=t1;this.emit('creak',{L})}
      if(d<=vs*(W/1000+L.T+.02)){ // light the opening that asks something of you, and that you can reach
        const px=b.x+sin(b.th)*b.v*.35,h=this.I.steer;let g=null,far=1e9;for(const o of L.gaps){const a=abs(o.x-px),k=a+(a<o.w*.6?6:h*(o.x-px)>0&&abs(h)>.5?3:0)+(a>5*L.T?40:0);if(k<far){far=k;g=o}}
        const steer=L.type==='gap'||L.type==='timber',dir=!steer?0:abs(g.x-px)<g.w*.6||h*(g.x-px)>0&&abs(h)>.7?9:sign(g.x-px);L.flare=L.type==='gap'?g:null;L.lit=t1;L.W=W;L.d=d;this.cue={L,t0:t1,W,steer:h,dir,done:dir===9?2:0};this.emit('cue',{L,W})}}}
  sub(dt){const b=this.b,s0=b.s,T=this.line;if(T&&T.type==='timber')this.fall(T);ridden(b,this.I,dt,this.W);this.dist+=max(0,b.s-s0);this.score+=max(0,b.s-s0)*(.4+.9*b.tk);if(b.air){this.air+=dt;this.airT+=dt}else this.air=0;if(this.I.tuck&&!b.air)this.tuckT+=dt;
    if(b.ev){for(const e of b.ev){if(e.e==='land'){if(e.off>1.05){this.clips++;this.emit('stumble',{})}else{const p=e.big||e.turns?round(140*e.t*e.t+500*e.turns*(e.turns+1)/2):0;this.score+=p;this.bestAir=max(this.bestAir,e.t);this.spins+=e.turns;e.pts=p}}this.emit(e.e,e)}b.ev=null}
    const L=this.line;for(let i=max(0,this.k-1);i<min(this.course.lines.length,this.k+2);i++){const l=this.course.lines[i];if(this.hit(l.col)||this.hit(l.field))return;for(const q of l.col)if(q.k==='b'&&!q.up&&!q.done&&s0<q.s&&b.s>=q.s&&b.x>q.x0&&b.x<q.x1){const y=b.y-b.g;if(y>=q.y1){this.over++;this.score+=200;this.emit('over',{q})}else if(q.m==='beam'){this.score+=120;this.emit('under',{q})}}}if(this.hit(this.extra))return;
    if(L&&L.type==='finish'){if(b.s>L.s){this.score+=1000;this.left=b.s-this.slab;this.mode='won';this.why='won';this.emit('won')}return this.chase(dt)}
    if(L&&b.s>L.s+(L.type==='kick'?1:.8)&&(L.type!=='crack'||b.s>L.col[0].s1)){const c=this.cue;if(L.type!=='kick'){this.gates++;const f=L.flare&&abs(b.x-L.flare.x)<L.flare.w+.4;if(f){this.lit++;this.score+=round(250*b.v/K.V0)}if(L.type==='crack')this.cracks++;this.emit('clear',{L,flare:!!f,free:c&&!c.done})}this.k++;this.cue=null}
    this.chase(dt)}
  chase(dt){const b=this.b,d=this.sp.d,g=b.s-this.slab,B=this.sp.speed(b.s);this.slab+=(B*Math.tanh(4.9*this.t/B+.485)+cl((g-d.hold)*.11,-3.6/d.push,9)*(g>d.hold?d.push:1))*dt;if(b.s-this.slab<=1.5){this.mode='caught';this.why='caught';this.emit('caught')}}
  // a tree that was leaning comes down: it only blocks the way once it lies there, and then it is low enough to jump
  fall(L){if(!L.lit||L.down)return;L.u=cl((this.t-L.lit)/(L.W/1000+min(.75,L.T*.42)));if(L.u>=.86){L.col[0].up=false;L.col[1].h=.80}if(L.u>=1)L.down=true}
  hit(list){const b=this.b;for(const q of list){const ds=q.k==='g'?0:q.s-b.s;if(ds>4||ds<-4)continue;const m=meets(q,b);
      if(!m){if(q.k==='c'&&q.m==='tree'&&!q.bare&&!q.brush&&abs(ds)<1&&abs(q.x-b.x)<1.55&&!b.air){q.brush=1;this.brush++;this.score+=60;this.emit('brush',{q})}continue}
      if(q.done)continue;if(q.k==='g'){this.mode='fall';this.why='crack'}
      else if(q.k==='b'&&m===1){q.done=1;b.air=true;b.airT=0;b.vy=2.4;b.y=max(b.y,b.g+q.y1);b.v*=.70;this.clips++;this.streak=0;this.emit('clip',{q});continue}
      else if((m===1||this.saves>0&&q.k!=='g')&&!q.hurt){if(m===2){this.saves--;this.emit('saved',{q})}q.hurt=q.done=1;this.clips++;if(q.k==='b'){b.v*=.45;b.e=0;this.streak=0;this.emit('bump',{q});continue}const d=sign(b.x-q.x)||1;b.x=q.x+d*(q.r+K.R+.05);b.th=cl(b.th+d*.30,-1.2,1.2);b.v*=.66;b.e=0;this.streak=0;this.emit('bump',{q});continue}
      else{this.mode='crash';this.why=q.m}
      this.killer=q;this.late=this.cue&&!this.cue.done&&(this.t-this.cue.t0)*1000>this.cue.W;this.emit(this.mode,{q});return true}return false}
}
export const GRADES=[[255,'S','Elite. Fighter-pilot fast.'],[300,'A','Sharper than almost everyone.'],[350,'B','Quick. Quicker than average.'],[410,'C','Solid human reflexes.'],[490,'D','A step behind the snow.'],[1e9,'E','The mountain saw you coming.']];
export const gradeOf=r=>r.rts.length<3?['','React to three flares for a grade.']:GRADES.find(g=>r.avg<g[0]).slice(1);
