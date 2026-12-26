// Turns the course (positions only) into things: trees, rocks, gates, cracks, logs. Nothing here ever moves, except a felled tree.
import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,n2,rnd,reseed,exp} from './math.js';
import {scene,U,mat,tilt,phone,BUMP} from './gfx.js';
import {H,centre,writePath,jag,lens,SNOWSUN} from './ground.js';
import {fir,bole,KIND,leafMats} from './forest.js';
import {rock,ROCK,ICE} from './rock.js';
import {puff,glow,cloud,burst,grain} from './fx.js';
import {RL,inCrack as crackAt} from './core.js';
const D=new T.Object3D(),q1=new T.Quaternion(),UP=V(0,1,0),C=new T.Color();
// instanced sets that are refilled as you travel
class Set_{constructor(g,m,n,o={}){const I=this.I=new T.InstancedMesh(g,m,n);I.count=0;I.frustumCulled=false;I.castShadow=!!o.cast;I.receiveShadow=o.recv!==false;if(o.dep)I.customDepthMaterial=o.dep;I.setColorAt(0,C.set(1,1,1));I.instanceColor.setUsage(T.DynamicDrawUsage);I.instanceMatrix.setUsage(T.DynamicDrawUsage);this.n=n;scene.add(I)}
  begin(){this.I.count=0}put(m,c){const I=this.I;if(I.count>=this.n)return;const k=I.count++;I.instanceMatrix.array.set(m.elements,k*16);I.instanceColor.array.set(c,k*3)}end(){this.I.instanceMatrix.needsUpdate=this.I.instanceColor.needsUpdate=true}}
let lod=[],bol=[],rocks=[],LM,timberG=[];
export async function buildModels(pause){LM=leafMats();const{LEAF,BARK,LDEP}=LM,P=phone?[[24,7,4.2,2],[19,6,1.6,1],[12,5,0,0]]:[[27,8,5,2],[21,7,2,1],[13,5,0,0]];
  for(let l=0;l<3;l++){lod.push([]);bol.push([]);for(let k=0;k<3;k++){const o={...KIND[k],big:[1,1.35,1.5][l]};lod[l].push(new Set_(fir(...P[l],o),LEAF,[26,130,700][l],{cast:l<2,dep:LDEP,recv:l<2}));if(l<2)bol[l].push(new Set_(bole(KIND[k],KIND[k].sd,l),BARK,[26,130][l],{cast:true}));if(l===0)timberG.push([lod[0][k].I.geometry,bol[0][k].I.geometry])}await pause()}
  for(let k=0;k<6;k++){rocks.push([new Set_(rock(k*3.17+.6,phone?11:15),ROCK,40,{cast:true}),new Set_(rock(k*3.17+.6,5),ROCK,90,{cast:true})]);if(k%2)await pause()}
  makeProps()}

/* ---------- scenery, laid out in 24 m bands ahead of the rider ---------- */
let trees=[],stones=[],bandTo=0,pathTo=0,course=null,seedB=1;const M=()=>new T.Matrix4();
const inCrack=(x,s)=>course.lines.some(l=>l.type==='crack'&&s>l.s-3&&s<l.s+l.after&&abs(x-l.col[0].x0)<21&&s<l.col[0].s1+3);
export const solids=[]; // whatever stands on the banks is just as hard as what stands in the gully
const treeAt=(x,s,h,k)=>{const y=H(x,s)-.18;D.position.set(x,y,-s);D.quaternion.copy(tilt).multiply(q1.setFromAxisAngle(UP,rnd(0,6.28)));q1.setFromAxisAngle(V(rnd(-1,1),0,rnd(-1,1)).normalize(),rnd(0,.05));D.quaternion.multiply(q1);const w=h*rnd(.86,1.22);D.scale.set(w,h,w);D.updateMatrix();const g=rnd(.75,1.15);trees.push({x,s,m:M().copy(D.matrix),k:k??(rnd(0,3)|0),c:[g*rnd(.95,1.15),g,g*rnd(.85,1.05)]})};
const rockAt=(x,s,rx,ry,k,sink=.28)=>{const y=H(x,s)-ry*sink;D.position.set(x,y,-s);D.quaternion.copy(tilt).multiply(q1.setFromAxisAngle(UP,rnd(0,6.28)));D.scale.set(rx,ry,rx);D.updateMatrix();stones.push({x,s,r:rx,m:M().copy(D.matrix),k:k??(rnd(0,6)|0),c:[1,1,1]})};
let shown=[];
export function reset(c){course=c;trees=[];stones=[];solids.length=0;for(const l of live)l.free();live=[];bandTo=-120;pathTo=-160;reseed(c.seed%1e6+5)}
export function resetTitle(s0){course={lines:[],path:s=>9*sin(s/126),w:12.5};trees=[];stones=[];for(const l of live)l.free();live=[];bandTo=s0-150;pathTo=s0-200;reseed(99)}
function extend(s){const w4=course.w+4.1,to=s+430,know=course.end===undefined?1e9:course.end-30;while(pathTo<to+40){writePath(pathTo,course.path(pathTo));pathTo++}
  while(bandTo+30<min(to,know)){const s0=bandTo;bandTo+=24;
    for(let i=0;i<(phone?24:34);i++){const g=rnd()<.5?-1:1,q=w4+Math.pow(rnd(),1.25)*50,ss=s0+rnd(0,24),x=centre(ss)+g*q;if(inCrack(x,ss)||n2(x*.045,ss*.035)<-.20-.25*sm(28,18,q))continue;
      if(trees.some(t=>abs(t.s-ss)<2.6&&abs(t.x-x)<2.6))continue;treeAt(x,ss,rnd(6.5,15)*(rnd()<.2?.5:1)*(1-.2*sm(40,66,q)));if(q<34)solids.push({k:'c',m:'tree',x,s:ss,r:.30,h:9})}
    if(rnd()<.62){const g=rnd()<.5?-1:1,ss=s0+rnd(4,20),r=rnd(3,6.2),x=centre(ss)+g*(w4-.6+r+rnd(0,12));if(!inCrack(x,ss-3)&&!inCrack(x,ss+3)){rockAt(x,ss,r,r*rnd(.8,1.25),undefined,.30);solids.push({k:'c',m:'rock',x,s:ss,r:r*.84,h:r*.7});for(let i=0;i<3;i++){const a=rnd(0,6.28),w=rnd(.6,1.6),xx=x+cos(a)*r*1.2,s2=ss+sin(a)*r*1.2;if(abs(xx-centre(s2))>w4&&!inCrack(xx,s2)){rockAt(xx,s2,w,w*.8);solids.push({k:'c',m:'rock',x:xx,s:s2,r:w*.8,h:w*.6})}}}}
    for(let i=0;i<3;i++){const g=rnd()<.5?-1:1,ss=s0+rnd(0,24),x=centre(ss)+g*rnd(w4,w4+14),w=rnd(.4,1.3);if(!inCrack(x,ss)){rockAt(x,ss,w,w*.75);if(w>.7)solids.push({k:'c',m:'rock',x,s:ss,r:w*.8,h:w*.5})}}}}

/* ---------- props that belong to one line ---------- */
let finish,gates=[],cracks=[],beams=[],timbers=[],ramps=[],live=[];
const WOOD=()=>mat({color:0x8a765c},{fp:'float bH;',col:'{float n=tx(vec2(dot(vW,uUp)*.4,(vW.x+vW.z)*3.)).r;bH=n*.01;diffuseColor.rgb*=.6+.7*n;}',nor:BUMP()});
function pipe(pts,rad,n,cr=1){const p=[],ix=[],col=[];pts.forEach((c,i)=>{const t=V().subVectors(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]).normalize(),u=V().crossVectors(abs(t.y)>.9?V(1,0,0):UP,t).normalize(),w=V().crossVectors(t,u);for(let k=0;k<=n;k++){const a=k%n/n*6.283,r=rad(i/(pts.length-1),a);p.push(c.x+u.x*cos(a)*r+w.x*sin(a)*r,c.y+u.y*cos(a)*r+w.y*sin(a)*r,c.z+u.z*cos(a)*r+w.z*sin(a)*r);col.push(cr,cr,cr)}});const m=n+1;for(let i=0;i<pts.length-1;i++)for(let k=0;k<n;k++){const a=i*m+k;ix.push(a,a+1,a+m,a+1,a+m+1,a+m)}
  for(const e of[0,pts.length-1]){const c=pts[e],b=p.length/3;p.push(c.x,c.y,c.z);col.push(cr,cr,cr);for(let k=0;k<n;k++)e?ix.push(b,e*m+k,e*m+k+1):ix.push(b,k+1,k)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals();return g}
const PACKED=mat({color:0xe4eaf4},{fp:'float bH;',col:'{vec2 q=vW.xz;float n=tx(q*.35).r,g=tx(q*1.7+.3).a,w=(q.x+n*.10)*42.;bH=(sin(w)*.5+.5)*.009*smoothstep(.75,.95,vWN.y)/(1.+length(fwidth(vW))*40.)+g*.006+tx(q*vec2(.8,.3)).b*.02;diffuseColor.rgb*=.74+.34*n+.10*g;float e=fract(vW.z*.5);}',nor:BUMP(),sun:SNOWSUN});
const SNOWCAP=mat({color:0xe6ecf5},{fp:'',col:'{float n=tx(vW.xz*.9+vW.y*.5).r;diffuseColor.rgb*=.86+.22*n;}',sun:SNOWSUN});
function makeProps(){const pole=WOOD(),{BARK}=LM,mk=(g,m,p)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o};
  const cloth=mat({color:0xffffff,side:T.DoubleSide},{vp:'uniform float uT;',vt:'transformed.y+=sin(position.x*9.-uT*13.+modelMatrix[3].z)*.05*smoothstep(0.,.5,position.x);transformed.z+=sin(position.x*7.-uT*11.)*.10*position.x;',fp:'',col:'diffuseColor.rgb=vec3(.70,.105,.018)*(.8+.4*tx(vW.xy*2.).r);',sun:'r.directDiffuse+=L.color*(saturate(nl)+saturate(-nl)*.55)*BRDF_Lambert(k);'}),flagG=new T.PlaneGeometry(.62,.36,10,3).translate(.31,0,0);
  const tube=mat({color:0x9fb8a6},{});
  for(let i=0;i<7;i++){const g=new T.Group();g.visible=false;scene.add(g);const st=[];for(let k=0;k<6;k++){const s=new T.Group();g.add(s);const p=mk(new T.CylinderGeometry(.021,.027,1,8).translate(0,.5,0),pole,s),t=mk(new T.CylinderGeometry(.034,.034,.26,10),tube,s),f=mk(flagG,cloth,s);st.push({s,p,t,f,tip:V()})}gates.push({g,st})}
  // the finish: a banner between two masts, and the end of the slab's reach
  {const g=finish=new T.Group();g.visible=false;scene.add(g);for(const d of[-1,1]){mk(new T.CylinderGeometry(.07,.10,6.6,12).translate(d*7.1,2.9,0),pole,g);mk(new T.CylinderGeometry(.012,.012,5.6,5).rotateX(.95).translate(d*7.1,3.6,2.2),pole,g)}
    const ban=mat({color:0xffffff,side:T.DoubleSide},{vp:'uniform float uT;varying vec2 vB;',vt:'vB=position.xy;float wv=cos(position.x*.2213);transformed.z+=(sin(position.x*1.7-uT*5.)*.10+sin(position.x*.8+position.y*2.-uT*3.1)*.16)*wv;transformed.y-=wv*.22;',fp:'varying vec2 vB;',col:'{vec2 c=floor(vec2(vB.x,vB.y-4.58)/.29);float k=mod(c.x+c.y,2.),e=step(5.66,abs(vB.x)),z=abs(fract(vB.x*.23+.1)-.5)*1.5-.375+(abs(fract(vB.x*.71)-.5)-.25)*.5,w=fwidth(vB.y),ln=1.-smoothstep(.055,.055+w,abs(vB.y-5.16-z));diffuseColor.rgb=mix(mix(vec3(.74,.10,.018),vec3(.78,.76,.72),k),mix(vec3(.74,.10,.018),vec3(.80,.78,.74),ln),1.-e)*(.82+.3*tx(vB*.7).r);}',sun:'r.directDiffuse+=L.color*(saturate(nl)+saturate(-nl)*.6)*BRDF_Lambert(k);'});
    mk(new T.PlaneGeometry(14,1.16,90,6).translate(0,5.16,0),ban,g).receiveShadow=false;}
  for(let i=0;i<3;i++){const g=new T.Group();g.visible=false;scene.add(g);const a=mk(new T.BufferGeometry(),ICE,g),b=mk(new T.BufferGeometry(),ICE,g);a.castShadow=b.castShadow=false;a.receiveShadow=b.receiveShadow=true;cracks.push({g,a,b,i})}
  for(let i=0;i<4;i++){const g=new T.Group();g.visible=false;scene.add(g);const sd=i*3.1,L=[...Array(16)].map((_,k)=>{const u=k/15*2-1;return V(u*8.2,.07*sin(u*4+sd)+.05*sin(u*9+sd),.10*sin(u*3+sd*2))}),R0=(t,a)=>mix(.31,.21,t)*(1+.10*sin(a*3+t*9+sd)+.05*n2(a*2,t*24+sd));mk(pipe(L,R0,14),BARK,g);
    // the snow that lies along it, and a few broken limbs
    const cap=[],ix=[];for(let k=0;k<=60;k++){const u=k/60,f=u*15,j=min(14,f|0),c=L[j].clone().lerp(L[j+1],f-j),r=mix(.31,.21,u),h=(.13+.10*n2(u*14+sd,sd))*sm(0,.05,u)*sm(1,.95,u)*sm(-.42,-.12,n2(u*9+sd*2,3));for(let e=0;e<=6;e++){const a=e/6*2-1;const rk=r*mix(.80,1.09,sm(.01,.06,h));cap.push(c.x,c.y+rk*cos(a*.95)+h*Math.sqrt(max(0,1-a*a)),c.z+rk*sin(a*.95))}}for(let k=0;k<60;k++)for(let e=0;e<6;e++){const a=k*7+e;ix.push(a,a+1,a+7,a+1,a+8,a+7)}const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cap,3));cg.setIndex(ix);cg.computeVertexNormals();mk(cg,SNOWCAP,g);
    for(let k=0;k<13;k++){const j=1+k%14,p=L[j],a=k*2.4+sd,l=.25+.65*abs(n2(k*1.7,sd)),d=V(.35*sin(k*3.),cos(a),sin(a)).normalize();mk(pipe([p.clone().addScaledVector(d,.15),p.clone().addScaledVector(d,.2+l*.5).add(V(.05*k%.2,.02,0)),p.clone().addScaledVector(d,.2+l).add(V(.12,.05,.04))],t=>.045*(1-t*.8),5),BARK,g)}
    beams.push({g})}
  for(let i=0;i<2;i++){const g=new T.Group();g.visible=false;scene.add(g);const l=mk(timberG[i][0],LM.LEAF,g),b=mk(timberG[i][1],LM.BARK,g);l.customDepthMaterial=LM.LDEP;l.frustumCulled=b.frustumCulled=false;const n=l.geometry.attributes.position.count;timbers.push({g})}
  for(let i=0;i<5;i++){const nx=22,nz=22,p=[],ix=[];for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){const u=k/nx*2-1,v=j/nz,w=2.9-.5*v,e=sm(1,.76,abs(u))*sm(0,.05,v+.02),y=rampY(v)*e+.03*n2(u*4,v*6+i);p.push(u*w*(1+.10*(1-e)),j===nz?y:y,-v*RL)}for(let j=0;j<nz;j++)for(let k=0;k<nx;k++){const a=j*(nx+1)+k;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
    const b=p.length/3;for(let k=0;k<=nx;k++){const a=(nz*(nx+1)+k)*3;p.push(p[a],p[a+1],p[a+2],p[a]*1.02,-.6,p[a+2]+.35)}for(let k=0;k<nx;k++){const a=b+k*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,PACKED);o.castShadow=o.receiveShadow=true;o.visible=false;scene.add(o);ramps.push(o)}}
const rampY=v=>1.15*Math.pow(cl(v),1.7);
const take=p=>p.find(o=>!(o.g||o).visible);
class Live{constructor(L){this.L=L;this.puffs=[];const P=course.path,c0=P(L.s);
    for(const q of[...L.col,...L.field]){if(q.m==='rock')rockAt(q.x,q.s,q.r*1.10,q.h*.86,(q.q*6)|0,.18);else if(q.m==='tree'&&!q.bare)treeAt(q.x,q.s,q.t,(q.q*3)|0)}
    const g=L.col.find(q=>q.k==='g'),b=L.col.find(q=>q.k==='b');
    if(L.type==='finish'){this.G=take(gates);const o=this.E=finish,y=H(c0,L.s);o.visible=true;o.position.set(c0,y,-L.s);o.quaternion.copy(tilt)}
    if(L.type!=='kick'&&this.G!==null&&(this.G=this.G||take(gates))){const G=this.G;G.g.visible=true;const at=[];
      if(L.type==='finish')for(const q of[-11,-8.6,-7,7,8.6,11])at.push([c0+q,L.s-.6,.55,0]);else if(L.type==='crack')for(const q of[-10,-6,-2,2,6,10])at.push([P(L.s)+q,L.s-1.5,.55,0]);else if(L.type==='log')for(const d of[-4.2,-1.4,1.4,4.2])at.push([L.x0+d,L.s+.9,.55,0]);else if(L.type==='beam')for(const d of[-1.9,-.65,.65,1.9])at.push([L.x0+d,L.s+.06,0,0]);
      else L.gaps.forEach(o=>{for(const d of[-1,1])at.push([o.x+d*(o.w-.25),L.s,2.7,o])});
      G.st.forEach((o,i)=>{const a=at[i];o.s.visible=!!a;if(!a)return;const[x,s,h,gp]=a,y=H(x,s);o.gap=gp;o.s.position.set(x,y,-s);o.s.quaternion.copy(tilt);if(L.type==='beam'){o.s.quaternion.identity();o.p.visible=o.f.visible=false;o.t.position.set(0,b.y0-.02,.36);o.t.rotation.z=PI/2;o.tip.set(x,y+b.y0-.02,-s+.40)}
        else{o.p.visible=true;o.p.position.y=-.35;o.p.scale.y=h+.35;o.t.rotation.z=0;o.t.position.set(0,h+.1,0);o.f.visible=h>1;o.f.position.set(.03,h-.32,0);o.f.rotation.y=.35;o.tip.set(0,h+.27,0).applyQuaternion(tilt).add(o.s.position)}})}
    if(g&&(this.K=take(cracks)))this.crack(g);
    if(b&&b.m!=='timber'&&(this.B=take(beams))){const o=this.B.g;o.visible=true;const mid=(b.y0+b.y1)/2,x=L.x0,ya=H(x-6,L.s),yb=H(x+6,L.s);o.position.set(x,(ya+yb)/2+(b.m==='log'?.14:mid),-L.s);o.rotation.set(0,0,Math.atan2(yb-ya,12));o.scale.set((b.x1-b.x0)/16.4,1,1)}
    if(L.type==='timber'&&(this.F=take(timbers))){const o=this.F.g;o.visible=true;this.h=10.2;o.scale.setScalar(this.h);o.position.set(L.base,H(L.base,L.s)-.15,-L.s);o.quaternion.copy(tilt)}
    this.Rp=(L.ramps||[]).map(r=>{const o=ramps.find(r=>!r.visible);if(o){o.visible=true;o.scale.set(1,r.h/1.15,1);o.position.set(r.x,H(r.x,r.s-RL/2)-.04,-(r.s-RL));o.rotation.set(Math.atan2(H(r.x,r.s)-H(r.x,r.s-RL),RL),0,Math.atan2(H(r.x+2,r.s-3)-H(r.x-2,r.s-3),4))}return o}).filter(Boolean);
    if(L.type!=='kick'&&L.type!=='finish'){const n=phone?11:16,W=L.type==='gap'?course.w+3.5:L.type==='crack'?13:L.type==='timber'?9:8,cx=L.type==='gap'||L.type==='crack'?c0:L.type==='timber'?L.base+L.dir*6:L.x0;for(let i=0;i<n;i++)this.puffs.push({x:cx+(i/(n-1)*2-1)*W+rnd(-1,1),s:L.s-rnd(.5,3.5),y:rnd(.7,2.5),r:rnd(0,6.28),k:10+(rnd(0,6)|0),z:rnd(3,4.6),o:rnd(0,9)})}}
  crack(g){const L=this.L,k=this.K;k.g.visible=true;const e=g.e;U.uGap.value[k.i].set(g.s0,g.s1,g.x0,e);const nx=90,ny=9,dep=9.5;
    [[k.a,-1],[k.b,1]].forEach(([m,sd])=>{const p=[],c=[],ix=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=g.x0+19*sin(PI/2*(2*i/nx-1)),l=i%nx?lens(x,g.x0):0,mid=(g.s0+g.s1)/2,w=(g.s1-g.s0)/2*l,s=mid+sd*w+jag(x,e+(sd>0?4:0))*l,v=j/ny,dd=dep*(.45+.55*l)*min(v*1.12,1),y=H(x,s)+(j?0:.0)-dd,in_=-sd*(.30*v*w+.35*n2(x*.8+sd*9,v*5)*sm(0,.2,v)*l-.10*l*sm(0,.1,v));const sF=j===ny?mid-sd*.05:s+in_;p.push(x,y,-sF);c.push(v,1,1)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
      const q=m.geometry;q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('color',new T.Float32BufferAttribute(c,3));q.setIndex(ix);q.computeVertexNormals();m.frustumCulled=false})}
  // the flare: lit at the cue, burning until you are past
  update(dt,t,run){const L=this.L,rem=L.s-run.s,lit=L.type==='finish'?(rem<190?L.lit=L.lit||t:0):L.lit,wide=L.type==='gap'||L.type==='timber';
    if(this.G){const a0=lit?min(1,(t-lit)/.05)*(.82+.18*sin(t*47+L.s)*sin(t*31)):0;let n=0;this.G.st.forEach(o=>{if(!o.s.visible)return;const p=o.tip,a=L.flare&&o.gap!==L.flare?0:a0;if(a>0){glow(p.x,p.y,p.z,wide?3.2:2.2,.05,1,.36,a*1.6);if(rnd()<dt*26)cloud(p.x,p.y+.1,p.z,rnd(.3,1.6),rnd(1.2,2.6),rnd(-.4,.8),rnd(1.,1.9),.14,rnd(.8,1.7),.62,{g:1,rise:1.6,dr:1.1});if(rnd()<dt*40)grain(p.x,p.y,p.z,rnd(-1.5,2.4),rnd(.2,2.6),rnd(-1,1.6),rnd(.2,.5),.010);if(n<2){U.uFl.value[n].set(p.x,p.y-.2,p.z+.3,a*(wide?5.5:3.2));n++}}
        else if(rem<90&&rem>-5)glow(p.x,p.y,p.z,.35,.10,.8,.35,.10)})}
    // spindrift hides what is at the line until the flare; then a gust takes it away
    const near=lit?1-sm(0,.32,t-lit):1,far=1-sm(150,230,rem),op=near*far;if(op>.01)for(const p of this.puffs){const sw=sin(t*1.1+p.o)*.7,x=p.x+sw+(1-near)*5,s=p.s+cos(t*.8+p.o)*.5;puff(x,H(x,s)+p.y+(1-near)*1.2,-s,p.z*(1+.35*(1-near)),p.r+t*.35,op*.62,p.k,1.6,1.7,0,.35)}
    if(this.F)this.fell(dt,t,run)}
  // crack, lean, shake, fall. It is down before you get there, whatever you do
  fell(dt,t,run){const L=this.L,o=this.F.g;let a=0;if(L.warned){const lead=t-L.warned;a=.17*sm(0,.95,lead)+(.010+.02*exp(-lead*3))*sin(t*34);if(lead<1.3&&rnd()<dt*150){const h=rnd(2,8);cloud(L.base+rnd(-1,1),o.position.y+h,-L.s+h*.4+rnd(-1,1),rnd(-.5,.5),-1,rnd(-.4,.4),rnd(.8,1.5),.5,rnd(1.4,2.8),.95);for(let i=0;i<9;i++)grain(L.base+rnd(-1.3,1.3),o.position.y+h+rnd(-1,1),-L.s+h*.4+rnd(-1.3,1.3),rnd(-1,1),rnd(-1,0),rnd(-1,1),rnd(.6,1.4),rnd(.012,.045))}}
    if(L.lit){const u=L.u||0;a=mix(.17,this.rest??=PI/2-Math.atan2(H(L.base+L.dir*8.5,L.s)-H(L.base,L.s)+.15,8.5),u*u*(.35+.65*u));if(u<1&&rnd()<dt*60)cloud(L.base+L.dir*rnd(1,7)*sin(a),o.position.y+rnd(2,8)*cos(a)+.6,-L.s+rnd(-.6,.6),L.dir*rnd(0,2),rnd(-.5,1),rnd(-1,1),.9,.3,1.5,.7);
      if(u>=1&&!this.down){this.down=true;run.fxDown=L;for(let i=1;i<9;i++){const x=L.base+L.dir*i*1.05;burst(x,H(x,L.s)+.2,-L.s+rnd(-.4,.4),16,4.5)}}}
    q1.setFromAxisAngle(V(0,0,1),-L.dir*a);o.quaternion.copy(tilt).slerp(new T.Quaternion(),sm(.2,1.4,a)).premultiply(q1);const c=L.lit?sm(.78,1,L.u||0):0;o.scale.set(this.h*(1-.40*c),this.h,this.h*(1-.12*c));o.position.y=H(L.base,L.s)-.15+.42*c}
  free(){for(const o of[this.G,this.K,this.B,this.F])if(o)o.g.visible=false;if(this.K)U.uGap.value[this.K.i].set(1e9,1e9,0,0);if(this.E)this.E.visible=false;for(const r of this.Rp)r.visible=false}}
let tick=0;const near0=V();
export function update(dt,t,run,force){const s=run.s;extend(s);
  for(const L of course.lines){if(L.shown||L.s<s)continue;if(L.s>s+390||L.type==='crack'&&!take(cracks)||L.type!=='kick'&&!take(gates))break;L.shown=true;live.push(new Live(L));force=true}
  while(live.length&&live[0].L.s<s-34){live.shift().free()}while(solids.length&&solids[0].s<s-60)solids.shift()
  U.uFl.value.forEach(v=>v.w*=.8);for(const l of live)l.update(dt,t,run);
  if(force||tick++%4===0){trees=trees.filter(o=>o.s>s-70);stones=stones.filter(o=>o.s>s-70);for(const a of[...lod,...bol])for(const o of a)o.begin();for(const r of rocks)r.forEach(o=>o.begin());
    const back=run.view||0,d0=phone?20:26,d1=phone?66:84;for(const o of trees){const ds=o.s-s,d=hypot(o.x-run.x,ds);if(ds<-14-back||d>430)continue;const l=d<d0?0:d<d1?1:2;lod[l][o.k].put(o.m,o.c);if(l<2)bol[l][o.k].put(o.m,o.c)}
    for(const o of stones){const ds=o.s-s;if(ds<-14-back||ds>300)continue;rocks[o.k][ds<34&&ds>-12&&o.r*1.>.55||o.r>2.8&&ds<90?0:1].put(o.m,o.c)}for(const a of[...lod,...bol])for(const o of a)o.end();for(const r of rocks)r.forEach(o=>o.end())}}
export const counts=()=>({trees:lod.map(l=>l.map(o=>o.I.count+'x'+o.I.geometry.index.count/3)),rocks:rocks.map(r=>r.map(o=>o.I.count)),tri:rocks[0].map(o=>o.I.geometry.index.count/3)});
