// Everything made of airborne snow: the avalanche, spray, spindrift, flakes and flare smoke.
import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,n2,rnd,floor,sqrt,exp} from './math.js';
import {R,scene,cam,U,HAZE,BEND,mat,phone,opt,mood} from './gfx.js';
import {H,centre} from './ground.js';
import {SNOWSUN} from './ground.js';
import {rock} from './rock.js';
/* ---------- a sheet of sixteen billows, marched out of a 3D noise volume once at load ---------- */
let n3;export function vol(){return n3||(n3=noise3(phone?40:48))}
function noise3(S){const a=new Uint8Array(S*S*S*2),pts={};const pt=(p,o)=>{const l=new Float32Array(p*p*p*3);for(let i=0;i<l.length;i++)l[i]=rnd();pts[p]=l};[3,7,15].forEach(pt);
  const w=(x,y,z,p)=>{const l=pts[p];x*=p;y*=p;z*=p;const X=x|0,Y=y|0,Z=z|0;let d=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const c=((((Z+k+p)%p)*p+(Y+j+p)%p)*p+(X+i+p)%p)*3,u=X+i+l[c]-x,v=Y+j+l[c+1]-y,t=Z+k+l[c+2]-z,q=u*u+v*v+t*t;if(q<d)d=q}return 1-min(1,sqrt(d))};
  let q=0;for(let k=0;k<S;k++)for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i/S,y=j/S,z=k/S,A=w(x,y,z,3);a[q++]=255*(A*.52+w(x,y,z,7)*.30+w(x,y,z,15)*.18);a[q++]=255*A}
  const t=new T.Data3DTexture(a,S,S,S);t.format=T.RGFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}
export const atlas={value:null};
export function bakeBillows(){const S=opt.puff?+opt.puff:phone?192:256,rt=new T.WebGLRenderTarget(S*4,S*4,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:false}),n=vol(),sc=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1);rt.texture.anisotropy=2;
  const m=new T.ShaderMaterial({uniforms:{n3:{value:n}},depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp sampler3D;varying vec2 u;uniform sampler3D n3;
   float den(vec3 p,vec3 o,float w){vec2 a=texture(n3,p*.30+o).rg;float b=texture(n3,p*.83+o.yzx).r;float r=length(p*vec3(1.,1.08,1.));return (.60-r)+(a.r-.5)*1.05+(a.g-.5)*.42+(b-.5)*.30-w*.10;}
   void main(){vec2 g=u*4.,id=floor(g);vec2 q=(fract(g)*2.-1.)*1.04;float k=id.y*4.+id.x,w=step(10.,k);vec3 o=fract(vec3(k*.37,k*.61+.2,k*.83+.1));float a=0.,cav=0.;vec3 n=vec3(0.);float st=2.1/34.;
    for(int i=0;i<34;i++){vec3 p=vec3(q,1.05-float(i)*st);if(dot(p,p)>1.25)continue;float d=den(p,o,w);if(d>0.){float s=(1.-a)*(1.-exp(-d*mix(k<6.?26.:15.,5.,w)*st*4.));if(s>.004){vec2 e=vec2(.05,0.);vec3 gr=-vec3(den(p+e.xyy,o,w)-d,den(p+e.yxy,o,w)-d,den(p+e.yyx,o,w)-d);n+=s*normalize(gr+1e-5);cav+=s*texture(n3,p*.83+o.yzx).r;}a+=s;if(a>.985)break;}}
    a*=smoothstep(1.,.86,length(q));n=normalize(n+vec3(0.,0.,1e-3));gl_FragColor=vec4(n.xy*.5+.5,cav/max(a,.01),a);}`});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),m);sc.add(q);const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.setRenderTarget(rt);R.render(sc,c);R.setRenderTarget(null);R.toneMapping=tm;m.dispose();atlas.value=rt.texture}
/* ---------- soft billboards, drawn at half size into their own buffer ---------- */
const MAXP=phone?900:1300;export const soft=new T.Scene();
const iA=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(n*k),k);a.setUsage(T.DynamicDrawUsage);return a},P1=iA(MAXP,4),P2=iA(MAXP,4),P3=iA(MAXP,4);
const pg=new T.InstancedBufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));pg.setIndex([0,1,2,0,2,3]);pg.setAttribute('a',P1);pg.setAttribute('b',P2);pg.setAttribute('c',P3);
export const DEPTH={value:null},NF={value:new T.Vector2(.12,900)};
const LIN='uniform highp sampler2D z;uniform vec2 nf;float lz(vec2 q){float d=textureLod(z,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
const pm=new T.ShaderMaterial({uniforms:{...U,at:atlas,z:DEPTH,nf:NF,uRes:{value:new T.Vector2(1,1)}},transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 a,b,c;varying vec2 q;varying vec4 B,D;varying vec3 vW;varying float vZ;varying vec3 sl,ul;${BEND}
   void main(){q=position.xy;B=b;D=c;vec3 w=bend(a.xyz);vec4 m=viewMatrix*vec4(w,1.);float r=b.x,cs=cos(r),sn=sin(r);vec2 k=vec2(position.x*(1.+c.w),position.y);k=vec2(k.x*cs-k.y*sn,k.x*sn+k.y*cs)*a.w;m.xy+=k;vZ=-m.z;vW=a.xyz;
    vec3 S=mat3(viewMatrix)*uSunV,P=mat3(viewMatrix)*uUpV;sl=vec3(S.x*cs+S.y*sn,-S.x*sn+S.y*cs,S.z);ul=vec3(P.x*cs+P.y*sn,-P.x*sn+P.y*cs,P.z);gl_Position=projectionMatrix*m;if(b.y<=.002)gl_Position=vec4(2.,2.,2.,1.);}`.replace('uniform vec3 uEye;','uniform vec3 uEye,uSunV,uUpV;'),
  fragmentShader:HAZE+LIN+`uniform sampler2D at;uniform vec2 uRes;varying vec2 q;varying vec4 B,D;varying vec3 vW;varying float vZ;varying vec3 sl,ul;
   void main(){float k=B.z;vec2 id=vec2(mod(k,4.),floor(k/4.));vec4 t=texture2D(at,(id+clamp(q*.5+.5,.004,.996))/4.);float a=t.a*B.y;float d=lz(gl_FragCoord.xy/uRes);a*=smoothstep(0.,1.,(d-vZ)/(B.w))*smoothstep(.35,1.6,vZ);if(a<.003)discard;
    vec3 n=vec3(t.xy*2.-1.,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));float nl=dot(n,sl),s=max(dot(normalize(vW-cameraPosition),uSun),0.),cv=smoothstep(.18,.78,t.b);
    float lit=smoothstep(-.22,1.,nl)*mix(.35,1.12,cv)*D.x,thin=1.-smoothstep(-.1,1.,t.a),tr=(.12+.88*pow(s,2.5)+.9*pow(s,14.))*(thin*.62+.24*cv+.05)*mix(.4,1.,min(D.x,1.));
    vec3 c=vec3(1.,.66,.38)*(lit*1.95+tr*1.75)+mix(vec3(.15,.22,.44),vec3(.40,.53,.84),dot(n,ul)*.5+.5)*mix(.30,1.05,cv)*(.45+.55*D.x);c=mix(c,vec3(.03,1.15,.40)*(.45+.9*cv),min(D.y,1.)*.88);
    c=haze(c,vW);a*=D.z;gl_FragColor=vec4(c*a,a);}`});
pm.uniforms.uSunV=U.uSun;pm.uniforms.uUpV=U.uUp;
const pmesh=new T.Mesh(pg,pm);pmesh.frustumCulled=false;soft.add(pmesh);export const puffMat=pm;
let list=[],nP=0;const pool=Array.from({length:MAXP},()=>({x:0,y:0,z:0,s:1,r:0,a:1,k:0,f:1,l:1,g:0,o:1,w:0,d:0}));
// queue one billow: size, turn, opacity, tile, softness against solid things, light, flare tint, stretch
export function puff(x,y,z,s,r,a,k,f=1,l=1,g=0,w=0){if(nP>=MAXP||a<=.004)return;const q=pool[nP++];q.x=x;q.y=y;q.z=z;q.s=s;q.r=r;q.a=a;q.k=k;q.f=f;q.l=l;q.g=g;q.w=w}
const fwd=V();function flushPuffs(){cam.getWorldDirection(fwd);const c=cam.position;list.length=0;for(let i=0;i<nP;i++){const q=pool[i];q.d=(q.x-c.x)*fwd.x+(q.y-c.y)*fwd.y+(q.z-c.z)*fwd.z;if(q.d>-q.s*.5)list.push(q)}list.sort((a,b)=>b.d-a.d);const A=P1.array,B=P2.array,C=P3.array;list.forEach((q,i)=>{const k=i*4;A[k]=q.x;A[k+1]=q.y;A[k+2]=q.z;A[k+3]=q.s;B[k]=q.r;B[k+1]=q.a;B[k+2]=q.k;B[k+3]=q.f;C[k]=q.l;C[k+1]=q.g;C[k+2]=1;C[k+3]=q.w});pg.instanceCount=list.length;P1.needsUpdate=P2.needsUpdate=P3.needsUpdate=true;nP=0}

/* ---------- fine grains: streaked by their own speed, like a camera would see them ---------- */
const MAXG=phone?1500:2600,G1=iA(MAXG,4),G2=iA(MAXG,4),gg=new T.InstancedBufferGeometry();gg.setAttribute('position',pg.attributes.position);gg.setIndex(pg.index);gg.setAttribute('a',G1);gg.setAttribute('b',G2);
const uVel={value:V()},gm=new T.ShaderMaterial({uniforms:{...U,uVel},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 a,b;uniform vec3 uVel;varying vec2 q;varying float A;varying vec3 vW;${BEND}void main(){q=position.xy;A=b.w;vW=a.xyz;vec4 m=viewMatrix*vec4(bend(a.xyz),1.);vec3 v=mat3(viewMatrix)*(b.xyz-uVel)*.011;vec2 d=v.xy-m.xy*v.z/min(m.z,-.3);float l=length(d);vec2 e=l>1e-4?d/l:vec2(1.,0.);l=min(l,.5);float s=max(a.w,-m.z*.0011);A*=min(1.,a.w/s)*s/(s+l*.55);m.xy+=e*position.x*(s+l*.5)+vec2(-e.y,e.x)*position.y*s;gl_Position=projectionMatrix*m;if(b.w<=0.)gl_Position=vec4(2.);}`,
  fragmentShader:HAZE+`varying vec2 q;varying float A;varying vec3 vW;void main(){float r=length(q),a=smoothstep(1.,.25,r)*A;vec3 v=normalize(vW-cameraPosition);float s=max(dot(v,uSun),0.);gl_FragColor=vec4(haze(vec3(1.05,.86,.72)*(.75+2.6*pow(s,3.)),vW)*a,a);}`});
const gmesh=new T.Mesh(gg,gm);gmesh.frustumCulled=false;gmesh.renderOrder=5;scene.add(gmesh);
const grains=Array.from({length:MAXG},()=>({x:0,y:0,z:0,u:0,v:0,w:0,t:0,l:0,s:0,dr:1}));let gi=0;
export function grain(x,y,z,u,v,w,l,s,dr=1.6){const g=grains[gi=(gi+1)%MAXG];g.x=x;g.y=y;g.z=z;g.u=u;g.v=v;g.w=w;g.l=g.t=l;g.s=s;g.dr=dr}
// soft puffs with a life of their own: spray, bursts, smoke
const MAXS=phone?170:260,sm_=Array.from({length:MAXS},()=>({t:0,l:1}));let si=0;
export function cloud(x,y,z,u,v,w,l,s0,s1,a,o={}){const g=sm_[si=(si+1)%MAXS];Object.assign(g,{x,y,z,u,v,w,l,t:l,s0,s1,a,k:o.k??(rnd(0,6)|0)+10,r:rnd(0,6.28),rv:rnd(-1,1)*(o.spin??.8),dr:o.dr??1.8,g:o.g||0,li:o.l??1,rise:o.rise||0})}
/* ---------- flakes: a box of snow that travels with you ---------- */
const NF_=phone?420:900,fg=new T.InstancedBufferGeometry();fg.setAttribute('position',pg.attributes.position);fg.setIndex(pg.index);{const a=new Float32Array(NF_*4);for(let i=0;i<a.length;i++)a[i]=rnd();fg.setAttribute('a',new T.InstancedBufferAttribute(a,4))}fg.instanceCount=NF_;
const uDrift={value:V()},uSnow={value:0},fm=new T.ShaderMaterial({uniforms:{...U,uVel,uDrift,uSnow:uSnow},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 a;uniform vec3 uVel,uDrift;varying vec2 q;varying float A;varying vec3 vW;void main(){q=position.xy;vec3 B=vec3(26.,11.,34.),c=cameraPosition+vec3(0.,1.5,-13.);vec3 p=mod(a.xyz*B+uDrift*(.7+.6*a.w)-c,B)-B*.5+c;p.x+=sin(uT*(1.+a.w)+a.x*40.)*.25;vW=p;vec4 m=viewMatrix*vec4(p,1.);vec3 v=mat3(viewMatrix)*(vec3(5.,-.8,2.)-uVel)*.012;vec2 d=v.xy-m.xy*v.z/min(m.z,-.4);float l=length(d);vec2 e=l>1e-4?d/l:vec2(1.,0.);l=min(l,.55);float s=max(.006+.010*a.w*a.w,-m.z*.0010);s*=1.+uSnow*1.5;A=smoothstep(.5,1.8,-m.z)*smoothstep(26.,15.,-m.z)*s/(s+l*.35)*(1.+uSnow*7.);m.xy+=e*position.x*(s+l*.5)+vec2(-e.y,e.x)*position.y*s;gl_Position=projectionMatrix*m;}`.replace('uniform vec3 uVel','uniform float uT,uSnow;uniform vec3 uVel'),
  fragmentShader:'uniform vec3 uSun;varying vec2 q;varying float A;varying vec3 vW;void main(){float a=smoothstep(1.,.2,length(q))*A,s=max(dot(normalize(vW-cameraPosition),uSun),0.);gl_FragColor=vec4(vec3(1.,.82,.62)*(.35+3.2*pow(s,3.))*a,a);}'});
const fmesh=new T.Mesh(fg,fm);fmesh.frustumCulled=false;fmesh.renderOrder=6;scene.add(fmesh);
/* ---------- glows: flares and lamps ---------- */
const MAXL=24,L1=iA(MAXL,4),L2=iA(MAXL,4),lg=new T.InstancedBufferGeometry();lg.setAttribute('position',pg.attributes.position);lg.setIndex(pg.index);lg.setAttribute('a',L1);lg.setAttribute('b',L2);
const lm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:U,vertexShader:`attribute vec4 a,b;varying vec2 q;varying vec4 B;${BEND}void main(){q=position.xy;B=b;vec4 m=viewMatrix*vec4(bend(a.xyz),1.);m.xyz*=1.-.25/max(-m.z,1.);m.xy+=position.xy*a.w*(.42+.58*smoothstep(5.,18.,-m.z)+max(0.,-m.z-18.)*.028);gl_Position=projectionMatrix*m;}`,fragmentShader:'varying vec2 q;varying vec4 B;void main(){float r=length(q),e=max(0.,1.-r);float c=exp(-r*r*190.)*22.+exp(-r*r*18.)*1.9+e*e*.42+(exp(-abs(q.y)*40.)*e*e+exp(-abs(q.x)*60.)*e*e*.5)*.8;vec3 k=mix(B.rgb,vec3(1.),clamp(exp(-r*r*260.)*.9,0.,1.));gl_FragColor=vec4(k*c*B.a,min(.85,(exp(-r*r*14.)*.85+e*e*.30)*min(B.a,1.)));}'});
const lmesh=new T.Mesh(lg,lm);lmesh.frustumCulled=false;lmesh.renderOrder=7;scene.add(lmesh);let nL=0;export function glow(x,y,z,s,r,g,b,i){if(nL>=MAXL||i<=0)return;L1.setXYZW(nL,x,y,z,s);L2.setXYZW(nL,r,g,b,i);nL++}

/* ---------- the avalanche ---------- */
const NA=opt.puffs?+opt.puffs:phone?460:680,puffs=Array.from({length:NA},(_,i)=>({q:rnd(-1,1),p:rnd(),v:rnd(.10,.20),s:rnd(.7,1.35),k:rnd(0,10)|0,r:rnd(0,6.28),rv:rnd(-1,1),l:[0,3,1,0,2,3,1][i%7],o:rnd(0,99)}));
const NB=phone?70:120,blk=mat({color:0xf2f5fa},{fp:'',col:'{float n=tx(vW.xy*1.9+vW.z*1.3).r;diffuseColor.rgb*=.78+.3*n;}',sun:SNOWSUN}),blocks=[0,1,2].map(i=>{const g=rock(3.3+i*4.1,3,{cap:0,beds:3}),m=new T.InstancedMesh(g,blk,NB);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return m}),bl=Array.from({length:NB},(_,i)=>({q:rnd(-1,1),p:rnd(),v:rnd(.5,1.1),s:.12+.62*Math.pow(rnd(),3),k:i%3,ax:V(rnd(-1,1),rnd(-.3,.3),rnd(-1,1)).normalize(),w:rnd(4,11),h:rnd(.4,1.3)}));
export const slab={s:-60,horn:30,on:1,power:1,t:0,calm:0,wide:52,flank:0,in_:26,len:100};
// how far downhill the front has come at x: a wall behind you, and an arm down each bank that runs ahead
export function front(q){const a=abs(q);return slab.s+slab.horn*sm(slab.in_,slab.in_+17,a)+n2(q*.09,slab.t*.35)*6+n2(q*.27+9,slab.t*.6)*2.4}
const D=new T.Object3D(),Q=new T.Quaternion();
function drawSlab(dt,quality){slab.t+=dt;const t=slab.t,A=slab.on*(1-slab.calm),fl=slab.flank;const n=NA*quality|0;for(let i=0;i<n&&A>.01;i++){const p=puffs[i],a=(p.p+t*p.v*(p.l===2?.7:p.l===3?1.5:1))%1,toe=p.l===3;let q,sF,back,tall;
    if(i%20/20<fl){ // the arms: long billowing banks that keep level with you
      const g=p.q<0?-1:1,u=abs(p.q),d=(p.o*7.3+t*(3+p.v*20))%1e4,L=slab.len,e=(d/L+u)%1;sF=slab.s+slab.horn-e*L+2*sin(t*.7+p.o);const lip=slab.in_+12*Math.pow(1-e,2.5)+abs(n2(sF*.05,t*.3+g*7))*5;back=(p.l===2?11:p.l===1?5:0)+1+9*a*a;q=g*(lip+back);tall=(9+6*n2(sF*.06+g*9,t*.12+7)+(p.l===2?7:0))*(.55+.45*sm(0,.25,e))*slab.power;const x=centre(sF)+q,y=toe?.4+1.8*a:tall*Math.pow(a,.8)*(1-.25*a)+(p.l===2?3:0),s=mix(toe?2.2:2,toe?3.4:5.6,Math.pow(a,.7))*p.s*(p.l===2?1.5:p.l===1?1.2:1),al=sm(0,.07,a)*(1-sm(.74,1,a))*A*sm(0,.05,e)*(1-sm(.9,1,e));
      puff(x-(toe?g*a*3:0),H(x,sF)+y+s*.24,-sF,s,p.r+t*p.rv*.5,al,p.k,1.6,p.l===2?.75:mix(.6,1,sm(0,.35,a)));continue}
    const W=slab.wide*(p.l===2?1.15:1);q=p.q*W+sin(t*.7+p.o)*1.5*a;const lead=front(q);tall=(13+7*n2(q*.05+4,t*.12+7)+(p.l===2?9:0))*slab.power;
    // each billow is born at the toe, rolls up the face and falls back over the top
    const y=toe?.2+2.6*a:tall*Math.pow(a,.80)*(1-.25*a)+(p.l===2?4:0);back=toe?1-2.5*a:(p.l===2?13:p.l===1?6:0)+1.5+13*a*a+3*n2(q*.2,a*4+t*.5);const s=mix(toe?2.6:2.2,toe?4.4:6.4,Math.pow(a,.7))*p.s*(p.l===2?1.65:p.l===1?1.25:1),al=sm(0,.07,a)*(1-sm(.74,1,a))*A;sF=lead-back;const x=centre(sF)+q;
    puff(x,H(x,sF)+y+s*.24,-sF,s,p.r+t*p.rv*.55,al,p.k,1.6,p.l===2?.72:mix(.55,1,sm(0,.35,a)))}
  // powder blast running ahead of the toe, and the haze it leaves in the air
  const m=(phone?34:54)*quality|0;for(let i=0;i<m;i++){const p=puffs[i*7%NA],a=(p.p+t*.30)%1,q=p.q*slab.wide,sF=front(q)+1+a*6,x=centre(sF)+q,s=3.2+5*a;puff(x,H(x,sF)+.6+a*1.6,-sF,s,p.r+t*.3,sm(0,.2,a)*(1-a)*.42*(1-slab.calm*.4)*slab.on,10+i%6,2.2,1,0,.5)}
  if(slab.calm>0)for(let i=0;i<46;i++){const p=puffs[(i*11+3)%NA],q=p.q*34,sF=slab.s-8-((p.p*70+t*2.2)%70),x=centre(sF)+q,s=5+6*p.s;puff(x,H(x,sF)+1.2+p.p*6+sin(t*.4+p.o)*.6,-sF,s,p.r+t*.10*p.rv,.30*slab.calm*sm(0,8,(p.p*70+t*2.2)%70),10+i%6,3,1,0,.4)}
  blocks.forEach(b=>b.count=0);const nb=NB*quality|0;for(let i=0;i<nb;i++){const b=bl[i],q=b.q*min(slab.wide,40);let a,sF,x,y,r;if(slab.calm>.5){sF=slab.s-6-b.p*46;x=centre(sF)+q*.8;y=H(x,sF)+b.s*.2;r=b.w}else{a=(b.p+t*b.v)%1;if(i%10/10<fl){const g=b.q<0?-1:1,e=(b.w*3.7+t*(4+b.v*9)/slab.len)%1;sF=slab.s+slab.horn-e*slab.len;x=centre(sF)+g*(slab.in_+12*Math.pow(1-e,2.5)+2-5*a)}else{sF=front(q)-3+6.5*a-2*a*a;x=centre(sF)+q}y=H(x,sF)+abs(sin(a*PI*(b.h>.9?1:2)))*b.h*1.9*(1-a*.35)+b.s*.4-sm(.9,1,a)*b.s*1.4-sm(.1,0,a)*b.s*2;r=t*b.w}
    if(A<.02&&slab.calm<=.5)continue;D.position.set(x,y,-sF);D.quaternion.setFromAxisAngle(b.ax,r);D.scale.setScalar(b.s*(slab.calm>.5?1.5:1));D.updateMatrix();const M=blocks[b.k];M.setMatrixAt(M.count++,D.matrix)}blocks.forEach(b=>b.instanceMatrix.needsUpdate=true)}
const last=V();let first=true;
export function stepFx(dt,rdt,quality=1){ // dt: game time, rdt: what the camera actually lived through
  if(rdt>0){const c=cam.position;if(first||c.distanceTo(last)>12){uVel.value.set(0,0,0);first=false}else uVel.value.copy(c).sub(last).divideScalar(rdt).clampLength(0,60);last.copy(c)}
  uSnow.value=mood.snow;uDrift.value.x+=(5+4*mood.snow)*dt;uDrift.value.y-=.8*dt;uDrift.value.z+=2*dt;
  drawSlab(dt,quality);
  const A=G1.array,B=G2.array;let n=0;for(const g of grains){if(g.t<=0)continue;g.t-=dt;if(g.t<=0)continue;const k=exp(-g.dr*dt);g.u*=k;g.w=g.w*k;g.v=g.v*k-7*dt;g.x+=g.u*dt;g.y+=g.v*dt;g.z+=g.w*dt;const i=n*4;A[i]=g.x;A[i+1]=g.y;A[i+2]=g.z;A[i+3]=g.s;B[i]=g.u;B[i+1]=g.v;B[i+2]=g.w;B[i+3]=min(1,g.t/g.l*2.2);n++}gg.instanceCount=n;G1.needsUpdate=G2.needsUpdate=true;
  for(const g of sm_){if(!(g.t>0))continue;g.t-=dt;if(g.t<=0)continue;const u=1-g.t/g.l,k=exp(-g.dr*dt);g.u=g.u*k+.6*dt;g.v=g.v*k+(g.rise-.25)*dt;g.w*=k;g.x+=g.u*dt;g.y+=g.v*dt;g.z+=g.w*dt;g.r+=g.rv*dt;puff(g.x,g.y,g.z,mix(g.s0,g.s1,1-(1-u)*(1-u)),g.r,g.a*sm(0,.08,u)*Math.pow(1-u,1.4),g.k,.35+g.s1*.3,g.li,g.g)}
  lg.instanceCount=nL;L1.needsUpdate=L2.needsUpdate=true;nL=0;flushPuffs()}
export function burst(x,y,z,n,p,o={}){for(let i=0;i<n;i++){const a=rnd(0,6.28),e=rnd(.2,1.2),v=p*rnd(.3,1);grain(x+rnd(-.4,.4),y+rnd(0,.4),z+rnd(-.4,.4),cos(a)*cos(e)*v+(o.u||0),sin(e)*v,sin(a)*cos(e)*v+(o.w||0),rnd(.5,1.3),rnd(.006,.024),rnd(1.2,2.4))}for(let i=0;i<n/9;i++){const a=rnd(0,6.28),v=p*rnd(.15,.55);cloud(x+rnd(-.5,.5),y+rnd(.1,.5),z+rnd(-.5,.5),cos(a)*v+(o.u||0)*.6,rnd(.2,.7)*p*.5,sin(a)*v+(o.w||0)*.6,rnd(.8,1.8),rnd(.3,.6),rnd(1.2,2.6),rnd(.5,.9))}}
export const clearFx=()=>{for(const g of grains)g.t=0;for(const g of sm_)g.t=0;first=true};
