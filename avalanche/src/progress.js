// What you have earned, kept in this browser: three flares a run on each difficulty, best scores, the boards they unlock.
import {RUNS,DIFF,BOARDS} from './core.js';
export const store={get(k,d){try{return JSON.parse(localStorage.getItem('fracture.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('fracture.'+k,JSON.stringify(v))}catch{}}};
const grid=k=>{const g=store.get(k,null);return DIFF.map((_,d)=>RUNS.map((_,i)=>+(g&&g[d]&&g[d][i])||0))};
const flares=grid('flares'),scores=grid('scores');
export const sel=Object.assign({run:0,diff:1,board:0},store.get('sel',{}));
export const bits=(i,d)=>flares[d][i],best=(i,d)=>scores[d][i],lit=(b,k)=>b>>k&1;
export const total=()=>flares.flat().reduce((a,b)=>a+(b&1)+(b>>1&1)+(b>>2&1),0);
// a run opens once the one above it is finished on this setting or a harder one; the endless face (run -1) is always there
export const open=(i,d)=>i<=0||flares.some((f,k)=>k>=d&&f[i-1]&1);
export const owned=k=>total()>=BOARDS[k].need;
export const save=()=>store.set('sel',sel);
if(!(sel.run>=-1&&sel.run<RUNS.length))sel.run=0;if(!DIFF[sel.diff])sel.diff=1;if(!BOARDS[sel.board]||!owned(sel.board))sel.board=0;
export function fit(){while(sel.run>0&&!open(sel.run,sel.diff))sel.run--;save()}fit();
// bank a finished run; tells what is new
export function bank(run){const{run:i,diff:d}=run.sp,had=flares[d][i],n0=total(),got=run.earned().reduce((a,x,k)=>a|(x?1<<k:0),0),opened=i<RUNS.length-1&&!open(i+1,d)&&(got&1),top=run.score>scores[d][i]&&run.mode==='won';
  flares[d][i]=had|got;if(top)scores[d][i]=Math.round(run.score);store.set('flares',flares);store.set('scores',scores);const n1=total();return{got,had,fresh:got&~had,opened:!!opened,top,board:BOARDS.findIndex(b=>b.need>n0&&b.need<=n1)}}
