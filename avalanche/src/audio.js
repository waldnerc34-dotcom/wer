// All sound is made on the spot from noise and a few oscillators.
let A,out,ws,rum,carve,air,noiseB,brownB,on=false;export let muted=false;
const buf=(s,f)=>{const b=A.createBuffer(1,A.sampleRate*s|0,A.sampleRate),d=b.getChannelData(0);f(d);return b};
const loop=(b,r=1)=>{const n=A.createBufferSource();n.buffer=b;n.loop=true;n.playbackRate.value=r;n.start(0,Math.random()*2);return n},G=v=>{const g=A.createGain();g.gain.value=v;return g},F=(t,f,q=.7)=>{const n=A.createBiquadFilter();n.type=t;n.frequency.value=f;n.Q.value=q;return n};
const to=(p,v,k=.08)=>p.setTargetAtTime(v,A.currentTime,k);
export function start(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C({latencyHint:'interactive'});on=true;out=G(muted?0:.9);const cp=A.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;cp.attack.value=.003;out.connect(cp).connect(A.destination);
  noiseB=buf(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1});brownB=buf(4,d=>{let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.4}const n=d.length,m=4000;for(let i=0;i<m;i++)d[n-m+i]=d[n-m+i]*(1-i/m)+d[i]*(i/m)});
  // wind: two bands that open up with speed
  {const a=F('bandpass',420,.6),b=F('bandpass',1500,.9),g=G(0),g2=G(0);loop(noiseB).connect(a).connect(g).connect(out);loop(noiseB,.83).connect(b).connect(g2).connect(out);ws={a,b,g,g2}}
  // slab: brown noise through a low shelf, a sub you feel, and slow heaving
  {const f=F('lowpass',90,.8),g=G(0),h=G(1),l=A.createOscillator(),lg=G(.35);l.frequency.value=.9;l.connect(lg).connect(h.gain);l.start();loop(brownB).connect(f).connect(h).connect(g).connect(out);const s=A.createOscillator(),sg=G(0);s.frequency.value=34;s.connect(sg).connect(out);s.start();const f2=F('bandpass',300,.5),g2=G(0);loop(brownB,1.7).connect(f2).connect(g2).connect(out);rum={f,g,sg,f2,g2}}
  // edge on snow: bright hiss with grit
  {const f=F('bandpass',2600,.55),f2=F('highpass',900),g=G(0),h=G(1),n=loop(brownB,6),ng=G(1.3);n.connect(ng).connect(h.gain);loop(noiseB,1.3).connect(f).connect(f2).connect(h).connect(g).connect(out);carve={f,g}}}
export const probe=()=>{const a=A.createAnalyser();a.fftSize=8192;out.connect(a);return()=>{const d=new Float32Array(8192);a.getFloatTimeDomainData(d);let p=0,r=0;for(const x of d){p=Math.max(p,Math.abs(x));r+=x*x}return[+p.toFixed(3),+Math.sqrt(r/8192).toFixed(3)]}};
export function mute(m){muted=m;if(A)to(out.gain,m?0:.9,.02)}
export function hush(h){if(A)h?A.suspend():A.resume()}
export function update(s){if(!on)return;const u=Math.min(1.3,s.v/48);to(ws.a.frequency,260+620*u);to(ws.g.gain,(.05+.34*u*u)*(s.air?1.25:1)*s.k);to(ws.b.frequency,900+2100*u);to(ws.g2.gain,(.01+.13*u*u*u)*(s.air?1.5:1)*s.k);
  const n=s.near;to(rum.f.frequency,60+190*n);to(rum.g.gain,(.10+1.5*n*n)*s.r);to(rum.sg.gain,.26*n*n*n*s.r);to(rum.g2.gain,.42*n*n*s.r);
  const c=s.air?0:s.edge;to(carve.f.frequency,1500+2600*c+800*u,.03);to(carve.g.gain,(.018+.20*c)*u*s.k,.03)}
const hit=(b,r,fl,f0,f1,v,d,del=0)=>{if(!on)return;const t=A.currentTime+del,n=A.createBufferSource(),f=F(fl,f0,.8),g=G(0);n.buffer=b;n.playbackRate.value=r;n.loop=true;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0004,t+d);n.connect(f).connect(g).connect(out);n.start(t,Math.random()*2);n.stop(t+d+.05)};
const tone=(f0,f1,v,d,type='sine',del=0)=>{if(!on)return;const t=A.currentTime+del,o=A.createOscillator(),g=G(0);o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.05)};
export const play={
  cue(){hit(noiseB,1,'highpass',2400,5200,.30,.16);hit(noiseB,.8,'bandpass',900,2600,.22,.42);tone(1180,1220,.10,.12,'triangle')},      // a flare catching
  good(u){tone(620+420*(1-u),700+520*(1-u),.055,.11);hit(noiseB,1.2,'bandpass',3000,900,.20*(1.2-u),.30)},
  creak(){for(let i=0;i<7;i++){const d=i*.11+Math.random()*.06;tone(190+Math.random()*120,120,.05+i*.012,.07,'sawtooth',d);hit(brownB,3,'bandpass',700,380,.22,.06,d)}},
  crack(){hit(noiseB,1,'lowpass',7000,300,1.1,.16);hit(noiseB,.7,'bandpass',1700,500,.8,.07,.035);hit(noiseB,.9,'bandpass',2400,600,.6,.06,.09);tone(160,48,.7,.30,'triangle')},
  thud(){hit(brownB,1.2,'lowpass',420,50,1.7,.7);tone(74,30,.8,.55);hit(noiseB,.6,'lowpass',2600,200,.40,.9,.03)},
  land(b){hit(brownB,1.4,'lowpass',b?520:340,60,b?1.3:.7,.35);hit(noiseB,.8,'bandpass',1800,600,b?.45:.25,.5)},
  launch(){hit(noiseB,1.1,'bandpass',900,3400,.20,.4)},tuck(){hit(noiseB,.9,'bandpass',500,1500,.18,.35)},
  crash(){hit(brownB,1,'lowpass',900,40,2.1,1.1);hit(noiseB,.7,'lowpass',5200,200,.8,.9);tone(90,26,1,.8)},win(){[392,523.25,659.25,784,1046.5].forEach((f,i)=>{tone(f,f*1.003,.085,1.5-i*.12,'triangle',.05+i*.085);tone(f*2,f*2.004,.02,.8,'sine',.05+i*.085)});hit(noiseB,1,'highpass',2400,5600,.22,.7);hit(brownB,.8,'lowpass',300,40,.9,1.6,.5)},brush(){hit(noiseB,.9,'bandpass',2600,700,.34,.35);hit(noiseB,.6,'lowpass',900,200,.3,.3)},bump(){hit(brownB,1.6,'lowpass',900,80,1.5,.4);tone(120,44,.6,.25);hit(noiseB,.8,'bandpass',1500,500,.4,.4)},tap(){tone(880,900,.03,.05)}};
