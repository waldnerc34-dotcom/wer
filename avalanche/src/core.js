// The rules of the run. Nothing is drawn here, so the whole game can be played and proven without a screen.
// Slope space: s = metres down the fall line, x = metres to the right, y = height above the snow.
const {min,max,abs,exp,hypot,round}=Math,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const K={
  W0:980,W1:460,       // reaction window in ms, slowest and fastest
  V0:24,VW:47,VMAX:51, // m/s: first drop, speed at which the window is tightest, top speed
  A:.40,               // seconds the move itself needs after the last legal reaction
  M:.50,LANE:4.8,      // a carve moves you one line across in M seconds
  R:.42,H:1.75,HT:.95, // rider: radius, standing height, tucked height
  OFF:.5,OPEN:1.9,     // free sideways play inside a line; half width kept clear
  TUCK:1.13,           // speed in a tuck
  G:9,AIR:.95,BIG:1.6, // snow-normal gravity, airtime of an ollie and of a kicker
  GUESS:.1};           // faster than this after the flare is a guess, not a reaction
export const rng=a=>(lo=0,hi=1)=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return lo+(hi-lo)*((t^t>>>14)>>>0)/4294967296};
export const speedAt=(n,s)=>{const v0=min(K.V0+1.7*(n-1),35);return v0+(K.VMAX-v0)*(1-exp(-max(s,0)/3000))};
export const windowAt=v=>K.W0+(K.W1-K.W0)*cl((v-K.V0-1)/(K.VW-K.V0-1))**.85;
export const pitchAt=n=>min(24+2*(n-1),36);
export const clearLen=v=>v*K.AIR*.9,clearBig=v=>v*K.BIG*.9; // metres of gap a jump clears, with a tenth in hand

/* ---------- where the rider is, t seconds after the flare, having answered `act` after r seconds ---------- */
const ease=u=>{u=cl(u);return u*u*(3-2*u)};
const arc=(t,T)=>t<=0||t>=T?0:K.G*.5*t*(T-t);
export function pose(L,c,act,r,o,t,out={}){
  const s=c.s+c.v*t;let x=L.x0+o,y=0,h=K.H,air=0;
  if(act==='L'||act==='R')x+=(act==='L'?-1:1)*K.LANE*ease((t-r)/K.M);
  else if(act==='J'){const J=L.type==='J',T=J&&L.big?K.BIG:K.AIR,t0=J?max(r,(launchAt(L,c.v)-c.s)/c.v):r;y=arc(t-t0,T);air=t>t0&&t<t0+T?(t-t0)/T:0;out.load=t<t0?cl((t-r)/.12):0}
  else if(act==='T'){const u=cl((t-r)/.16),e=cl((s-L.s-3)/(c.v*.22));h=K.H+(K.HT-K.H)*max(0,u-e)}
  out.x=x;out.y=y;out.s=s;out.h=h;out.air=air;return out}
// an ollie leaves the snow so that its top is over the log; at a crack you leave from the lip
export const launchAt=(L,v)=>L.log?L.s-v*.37:L.s-.3;
export const doneAt=(L,c,r=0)=>{const T=L.type==='J'?(launchAt(L,c.v)-c.s)/c.v+(L.big?K.BIG:K.AIR):0;return max((L.s-c.s)/c.v+(L.type==='T'?.35:.12),T,r+K.M)+.02};
export function touches(q,p,m=0){
  if(q.k==='c')return p.y<q.h&&hypot(p.x-q.x,p.s-q.s)<q.r+K.R+m;
  if(q.k==='b')return p.x>q.x0-K.R&&p.x<q.x1+K.R&&abs(p.s-q.s)<q.d+.3&&p.y<q.y1&&p.y+p.h>q.y0;
  return p.x>q.x0&&p.x<q.x1&&p.s>q.s0+.35&&p.s<q.s1-.25&&p.y<=.02}

/* ---------- the proof, run on every layout long before the rider can see it ---------- */
const P={};
export function ride(L,near,c,act,r,o,m=0){const T=doneAt(L,c,r),dt=.3/c.v;let f=1e9;for(const q of near)f=min(f,q.k==='c'?q.s-q.r-1:q.k==='b'?q.s-q.d-1:q.s0-1);if(f>1e8)return null;for(let t=max(0,(f-c.s)/c.v);t<T+dt;t+=dt){pose(L,c,act,r,o,t,P);for(const q of near)if(touches(q,P,m))return q}return null}
export function verify(L,course){
  const near=[];for(const l of course.lines.slice(-3))near.push(...l.col);near.push(...L.col);
  const B=speedAt(course.n,L.s),W=windowAt(B)/1000,e=K.LANE+K.OFF,prev=course.lines[course.lines.length-1],side=K.R+K.OFF+.1;
  const reach={L:[-e,K.OFF],R:[-K.OFF,e],J:[-K.OFF,K.OFF],T:[-K.OFF,K.OFF],0:[-K.OFF,K.OFF]},meets={};
  for(const a in reach){const lo=L.x0+reach[a][0]-K.R-.1,hi=L.x0+reach[a][1]+K.R+.1;meets[a]=near.filter(q=>q.s0!==undefined?q.s0>L.s-9:q.s>L.s-60&&(q.k==='c'?q.x+q.r>lo&&q.x-q.r<hi:q.x1>lo&&q.x0<hi))}
  // riding straight before the flare and after the move must be clear too
  for(const q of near)if(q.k==='c'){if(q.s>(prev?prev.s+1:0)&&q.s<L.s-9&&abs(q.x-L.x0)<q.r+side)return'blocked';if(q.s>L.s+1&&abs(q.x-L.x1)<q.r+side)return'blocked'}
  for(const q of L.col)if(q.k==='c'&&q.s-q.r<course.free)return'crowded';
  for(const f of[.97,K.TUCK,1.06]){const v=B*f,c={v,s:L.s-v*(W+K.A)};
    if(c.s<course.free+v*.3)return'too soon';                                   // the last move is over before this flare
    if(L.type==='J'){const g=L.col.find(q=>q.k==='g');if(g&&g.s1-g.s0>(L.big?clearBig(v):clearLen(v)))return'gap too wide'}
    // no blind corners: a straight look from the rider to both gate poles
    for(const px of[L.x1-1.75,L.x1+1.75])for(const q of near)if(q.k==='c'&&q.h>1.2){const dx=px-L.x0,ds=L.s-1.2-c.s,u=cl(((q.x-L.x0)*dx+(q.s-c.s)*ds)/(dx*dx+ds*ds));if(q.s>c.s+1&&hypot(L.x0+dx*u-q.x,c.s+ds*u-q.s)<q.r+.1)return'blind'}
    // every legal reaction, from instant to the last millisecond, from anywhere in the line, must get through
    if(meets[L.type].length)for(let i=0;i<=14;i++)for(const o of[-K.OFF,0,K.OFF])if(ride(L,meets[L.type],c,L.type,W*i/14,o,.12))return'blocked';
    // and nothing else may: a wrong or missing answer has to meet something solid, or the flare would mean nothing
    if(f!==1.06)for(const o of[-K.OFF,K.OFF])for(const a of[null,'L','R','J','T'])if(a!==L.type)for(const r of a?[.1,W]:[0])if(!ride(L,meets[a||0],c,a,r,o))return'no answer needed'}
  return''}

export class Course{
  constructor(n,seed){this.n=n;this.R=rng(seed);this.lines=[];this.x=0;this.free=0;this.tried=0;this.thrown={};this.big=9;this.hist=''}
  next(){for(let k=0;;k++){this.tried++;const L=this.make(k),bad=verify(L,this);
    if(!bad){this.lines.push(L);this.x=L.x1;const v=speedAt(this.n,L.s)*K.TUCK,W=windowAt(speedAt(this.n,L.s))/1000,c={v,s:L.s-v*(W+K.A)};this.free=c.s+v*doneAt(L,c,W);this.hist=(this.hist+L.type).slice(-3);this.big=L.big?9+(this.R(0,4)|0):this.big-1;return L}
    this.thrown[bad]=(this.thrown[bad]||0)+1;if(k>400)throw Error('no layout: '+bad)}}
  make(k){const R=this.R,i=this.lines.length,x0=this.x;let u=R(),type=u<.31?'L':u<.62?'R':u<.81?'J':'T';
    // drift back towards the middle of the gully, never three of a kind
    if((type==='L'||type==='R')&&abs(x0)>14&&R()<.8)type=x0>0?'L':'R';if(this.hist===type.repeat(3))type=type==='J'?'T':type==='T'?'J':type==='L'?'R':'L';
    if(i<2)type=i?'R':'L';const big=i>5&&this.big<=0;if(big)type='J';
    const wait=i<2?.7:.32+R()**1.6*1.25,g=this.free,vh=speedAt(this.n,g+160)*K.TUCK,W=windowAt(speedAt(this.n,g+60))/1000,s=max(g+vh*(wait+W+K.A)+(big?vh*.5:0),i?0:speedAt(this.n,0)*4.2),vl=speedAt(this.n,s)*.97;
    const L={i,s,x0,x1:x0,type,big,seed:R()*1e6|0,col:[]},c=L.col,e=K.LANE;
    const solid=(x,s,m)=>{m??=R()<.55?'rock':'tree';c.push(m==='rock'?{k:'c',m,x,s,r:R(1.1,1.5),h:R(1.9,2.7),q:R()}:{k:'c',m:'tree',x,s,r:.75,h:9,q:R(),t:R(7.5,11.5)})};
    if(type==='L'||type==='R'){const d=type==='L'?-1:1;L.x1=x0+d*e;L.timber=i>3&&R()<.2;
      if(L.timber){const b=x0-d*7.6;L.base=b;L.dir=d;c.push({k:'b',m:'timber',s,x0:min(b,x0+d*1.3),x1:max(b,x0+d*1.3),y0:0,y1:1.7,d:.55})}
      else{solid(x0+R(-.25,.25),s+R(-.6,.6));solid(x0-d*e+R(-.4,.4),s+R(-1.5,1.5));if(R()<.6)solid(x0-d*e*1.75+R(-.6,.6),s+R(-3,3));solid(x0+d*e*1.95+R(-.5,.8),s+R(-2,3))}}
    else if(type==='J'){if(big||R()<.62){const w=(big?R(.5,.8)*clearBig(vl):R(.4,.75)*clearLen(vl));c.push({k:'g',s0:s,s1:s+w,x0:x0-19,x1:x0+19})}else{L.log=true;c.push({k:'b',m:'log',s,x0:x0-6.6,x1:x0+6.6,y0:0,y1:.55,d:.3})}}
    else{const y=R(1.14,1.26);c.push({k:'b',m:'beam',s,x0:x0-6.8,x1:x0+6.8,y0:y,y1:y+.55,d:.3});for(const d of[-1,1])c.push({k:'c',m:'rock',x:x0+d*7.6,s:s+R(-.4,.4),r:1.35,h:R(1.9,2.3),q:R()})}
    // loose clutter thrown anywhere, even across the way through: the proof above decides whether it may stay
    if(k<60)for(let j=R(0,i<2?2:4.6)|0;j--;)solid(x0+R(-15,15),s+R(-13,9)*(type==='J'?.6:1));
    return L}
}

/* ---------- one run ---------- */
export const START_GAP=42;
export class Run{
  constructor(n=1,seed=Date.now()){Object.assign(this,{n,seed,course:new Course(n,seed),t:0,s:0,x:0,y:0,h:K.H,o:0,oT:0,v:speedAt(n,0)*.45,k:0,cue:null,mode:'ride',gap:START_GAP,tuck:0,hop:null,score:0,dist:0,rts:[],wins:[],best:0,avg:0,last:0,streak:0,bestStreak:0,gates:0,lat:0,air:0,load:0,ev:[],late:false,why:'',lastPress:-9,p:{}});this.fill()}
  fill(){const c=this.course;while(!c.lines.length||c.lines[c.lines.length-1].s<this.s+520)c.next()}
  get line(){return this.course.lines[this.k]}
  emit(e,d={}){this.ev.push({e,...d})}
  press(a,t){if(this.mode!=='ride')return;const c=this.cue;
    if(c&&!c.act&&!this.late&&t>=c.t0){const r=t-c.t0,ok=a===this.line.type;if(r*1000>c.W)return;
      if(r<K.GUESS&&!ok)return; // too soon to be an answer: not held against you
      c.act=a;c.r=r;if(!ok){this.why='wrong';c.wrong=a;this.emit('wrong',{a});return}
      const ms=round(r*1000),free=r<K.GUESS||c.spoilt;if(free){this.streak=0;this.gates++;this.emit('early')}
      else{this.last=ms;this.rts.push(ms);this.wins.push(c.W);this.gates++;this.best=this.best?min(this.best,ms):ms;this.avg+=(ms-this.avg)/this.rts.length;this.streak=ms<250?this.streak+1:0;this.bestStreak=max(this.bestStreak,this.streak);
        const u=ms/c.W,pts=round(1000*max(0,1-u*.85)**1.3*(c.v/24)*(1+.1*min(this.streak,10)));this.score+=pts;this.gap=min(64,this.gap+6*(.72-u));this.emit('good',{ms,pts})}
      return}
    if(c)return;
    this.lastPress=t;this.lastAct=a;
    if(a==='T'){this.tuck=1;this.emit('tuck')}else if(a==='J'){if(!this.hop){this.hop=t;this.emit('hop')}}else{this.oT=a==='L'?-K.OFF:K.OFF;this.oEnd=t+.3;this.emit('nudge',{a})}}
  step(t1){const dtF=min(t1-this.t,.05);if(dtF<=0)return;const n=Math.ceil(dtF/.006),dt=dtF/n;for(let i=0;i<n&&this.mode==='ride';i++)this.sub(dt);
    this.t=t1;if(this.mode!=='ride')return;const L=this.line;
    if(!this.cue){const B=speedAt(this.n,this.s),W=windowAt(B);
      if(L.timber&&!L.warned&&L.s-this.s<this.v*(W/1000+K.A+1)){L.warned=t1;this.emit('creak',{L})}
      // the flare is lit on a frame that is about to be shown, early enough that the whole window still fits
      if(L.s-this.s<=this.v*(W/1000+K.A+dtF*1.05)){const sp=t1-this.lastPress<.3&&(this.lastAct!=='T'||L.type==='T');this.cue={t0:t1,s:this.s,v:this.v,W,act:null,r:0,spoilt:sp};this.tuck=0;this.oT=0;this.late=false;this.emit('cue',{L,W})}}}
  sub(dt){this.t+=dt;const t=this.t,B=speedAt(this.n,this.s),c=this.cue,L=this.line,x=this.x,p=this.p;
    if(!c)this.v+=(B*(this.tuck?K.TUCK:1)-this.v)*(1-exp(-dt*(this.tuck?2.2:1.8)));
    if(this.oEnd&&t>this.oEnd){this.oT=0;this.oEnd=0}this.o+=(this.oT-this.o)*(1-exp(-dt*(c?9:6)));
    if(c){if(!c.act&&t-c.t0>c.W/1000&&!this.late){this.late=true;this.why='late';this.emit('late')}
      pose(L,c,c.act,c.r,this.o,t-c.t0,p);this.load=c.act==='J'?p.load:0}
    else{p.x=L.x0+this.o;p.y=0;p.s=this.s+this.v*dt;p.h=K.H;p.air=0;this.load=0}
    if(this.hop){const u=(t-this.hop)/.45;if(u>=1)this.hop=null;else if(!p.y)p.y=1.1*u*(1-u)}
    if(p.air&&!this.air)this.emit('launch',{big:L.big&&L.type==='J'});if(!p.air&&this.air)this.emit('land',{big:L.big&&L.type==='J'});
    this.lat=(p.x-x)/dt;this.dist+=p.s-this.s;this.score+=(p.s-this.s)*(this.tuck?1.5:.5);this.x=p.x;this.y=p.y;this.s=p.s;this.h=p.h;this.air=p.air;
    for(let i=max(0,this.k-1);i<this.k+2;i++)for(const q of this.course.lines[i].col)if(touches(q,p)&&!(q.m==='timber'&&i!==this.k)){this.hit=q;this.mode=q.k==='g'?'fall':'crash';this.why||='late';this.emit(this.mode,{q});return}
    if(c&&!c.passed&&this.s>L.s){c.passed=true;this.emit('clear',{L})}
    if(c&&t-c.t0>=doneAt(L,c,c.r)){this.x0=L.x1;this.k++;this.cue=null;this.fill()}
    // the slab: always a little faster than you; quick answers and tucking buy it back
    this.gap=min(64,this.gap+(this.tuck?4.4:0)*dt-.62*dt);if(this.gap<=0){this.gap=0;this.mode='caught';this.why='caught';this.emit('caught')}}
}
export const GRADES=[[255,'S','Elite. Fighter-pilot fast.'],[300,'A','Sharper than almost everyone.'],[350,'B','Quick. Quicker than average.'],[410,'C','Solid human reflexes.'],[490,'D','A step behind the snow.'],[1e9,'E','The mountain saw you coming.']];
export const gradeOf=r=>r.rts.length<3?['–','Clear three gates for a grade.']:GRADES.find(g=>r.avg<g[0]).slice(1);
