// A rider with human limits: it sees what you see, reacts late, and only has the same three controls.
import {K,ridden,meets} from './src/core.js';
const {abs,sin,cos,hypot,min,max}=Math,PLANS=[];for(const a of[0,-1,1,-.5,.5])for(const t1 of a?[.12,.3,.55,.9]:[.3])for(const b of[0,-1,1])for(const t2 of b?[.2,.5]:[0])if(b!==a||!b)PLANS.push([a,t1,b,t2]);
export class Bot{
  constructor(run,o={}){Object.assign(this,{run,delay:.23,tuck:.5,rng:Math.random,next:0,cur:{steer:0,jump:false,tuck:false},pend:[]},o);this.W={h:(x,s)=>{const S=run.sp.shape,b=max(0,abs(x-run.course.path(s))-S.w);return 17*S.b*(1-Math.exp(-.7*b*b/(b+9)/16))},B:run.W.B,ramps:[]}}
  solids(){const r=this.run,o=[];for(let i=max(0,r.k-1);i<min(r.course.lines.length,r.k+3);i++){const l=r.course.lines[i];o.push(...l.field);if(i<r.k||l.lit)o.push(...l.col.filter(q=>q.k==='c'||q.m==='timber').map(q=>q.m==='timber'?{...q,up:false}:q))}o.push(...r.extra);return o.filter(q=>q.s>r.s-1&&q.s<r.s+r.v*2.6+8)}
  plan(){const r=this.run,b0={...r.b,ev:null},near=this.solids(),L=r.line;{let c=this.cur,k=0;for(let t=0;t<this.delay;t+=1/30){while(k<this.pend.length&&this.pend[k][0]<=r.t+t)c=this.pend[k++][1];ridden(b0,c,1/30,this.W);b0.ev=null}} // where you will be by the time your hands move
    let best=null,bs=-1e9;const goal=L&&L.lit&&(L.type==='gap'||L.type==='timber')&&L.s>b0.s?(L.flare||L.gaps[0]).x:null;
    for(const p of PLANS){const b={...b0,ev:null};let live=0,close=9,cost=0;const I={steer:0,jump:false,tuck:this.cur.tuck},dt=1/30;
      for(let t=0;t<2.3;t+=dt){I.steer=t<p[1]?p[0]:t<p[1]+p[3]?p[2]:0;ridden(b,I,dt,this.W);b.ev=null;let hit=0;for(const q of near){const ds=q.s-b.s;if(ds>2.2||ds<-2.2)continue;if(q.k==='c')close=min(close,hypot(q.x-b.x,ds)-q.r-K.R);if(meets(q,b,.12)&&!(b0.air&&t<.2)){hit=1;break}}
        const q=abs(b.x-r.course.path(b.s));if(q>r.course.w+3)cost+=dt*8;if(hit){cost+=200*(2.4-t);break}live=t}
      cost+=min(0,close-.5)*-6+abs(b.x-r.course.path(b.s))*.25+abs(b.th)*3+(abs(p[0])+abs(p[2]))*.3;if(goal!==null)cost+=abs(b.x-goal)*.12;if(-cost>bs){bs=-cost;best=p}}
    return best}
  // called before every step, returns what the hands do now
  act(t){const r=this.run,L=r.line,b=r.b,c=r.cue;
    if(t>=this.next){this.next=t+.1;const p=this.plan(),I={steer:p[0]||(p[1]<=.12?p[2]:0),jump:false,tuck:false};
      if(L&&c){const d=L.s-b.s;if(L.type==='crack')I.jump=!this.popped&&d>b.v*.10+1.4;if(L.type==='log')I.jump=d>b.v*.34+.6;I.tuck=L.type==='beam'||r.gap<32&&abs(I.steer)<.3} // the slab is close and the way ahead is straight: tuck, like anyone would

      else{this.popped=false;I.tuck=this.tuck>0&&(r.gap<26||(t%5)/5<this.tuck)}
      this.pend.push([t+this.delay*(.8+.4*this.rng()),I])}
    while(this.pend.length&&this.pend[0][0]<=t){const I=this.pend.shift()[1];this.cur={...I,jump:I.jump}}
    // letting go at the lip is a matter of eye, not of reaction
    if(L&&c&&(L.type==='crack'||L.type==='log')){const d=L.s-b.s;if(this.cur.jump&&d<(L.type==='crack'?1.5+b.v*.03:b.v*.33+.5))this.cur={...this.cur,jump:false}}
    return this.cur}
}
export function play(run,bot,until){const dt=1/60;while(run.mode==='ride'&&!until(run)){const t=run.t,o=bot.act(t);if(o!==bot.sent){bot.sent=o;run.hands(t,o)}run.step(t+dt);bot.seen?.(run);run.ev.length=0;run.course.fill(run.s+420)}return run}
