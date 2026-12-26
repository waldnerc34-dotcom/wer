// Snow-laden spruces: every bough is a curved limb hung with sprays of needles and a pad of snow.
import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,n2,rnd,Geo} from './math.js';
import {mat,phone,BUMP,U} from './gfx.js';
export function branchTex(){const W=phone?512:1024,A=document.createElement('canvas');A.width=A.height=W*2;const X2=A.getContext('2d',{willReadFrequently:true}),U0=W/1024;
 [[9,1,0,.0,1],[7,.86,.34,.10,.8],[10,1.08,.06,.02,1.08],[8,.94,.2,.22,.9]].forEach(([NS,LN,gap,dead,full],V0)=>{const c=document.createElement('canvas');c.width=c.height=W;const x=c.getContext('2d');x.lineCap='round';x.scale(U0,U0);{const W=1024,Hh=1024;
  const path=(x0,y0,a,len,bend)=>{const n=max(3,len/16|0),o=[];let X=x0,Y=y0;for(let i=0;i<=n;i++){o.push([X,Y,a]);X+=cos(a)*len/n;Y+=sin(a)*len/n;a+=bend/n}return o},at=(P,t)=>{const f=t*(P.length-1),i=min(P.length-2,f|0),u=f-i;return[mix(P[i][0],P[i+1][0],u),mix(P[i][1],P[i+1][1],u),P[i][2]]};
  const twig=(P,w)=>{x.strokeStyle='#3d2d20';for(let i=1;i<P.length;i++){x.lineWidth=max(1.5,w*(1-i/P.length*.7));x.beginPath();x.moveTo(P[i-1][0],P[i-1][1]);x.lineTo(P[i][0],P[i][1]);x.stroke()}};
  const needles=(P,len,k,pass)=>{const n=len*[.40,.40,.20][pass]*full,D=rnd()<dead,h0=D?rnd(28,42):rnd(108,146)-V0*4;if(D&&rnd()<.45)return;for(let i=0;i<n;i++){const t=rnd(.02,1),[X,Y,a]=at(P,t),l=rnd(17,29)*k*(pass===2?.6:1)*(1-.45*t*t),b=a+(rnd()<.5?-1:1)*rnd(pass===2?.1:.45,pass===2?.7:1.15)*(1-.5*t),L=[rnd(5,11),rnd(10,18),rnd(17,28)][pass];
    x.strokeStyle=`hsl(${h0+rnd(-14,14)|0},${rnd(16,32)|0}%,${L|0}%)`;x.lineWidth=[3.1,2.5,1.5][pass]*rnd(.8,1.15);x.beginPath();x.moveTo(X,Y);x.lineTo(X+cos(b)*l,Y+sin(b)*l);x.stroke()}
    if(pass===2)for(let i=0;i<len*.035;i++){const[X,Y,a]=at(P,rnd(.1,1));x.fillStyle=`rgba(${222+rnd(0,20)|0},${230+rnd(0,16)|0},245,${rnd(.35,.9).toFixed(2)})`;x.beginPath();x.ellipse(X+rnd(-7,7),Y+rnd(-7,7),rnd(5,15),rnd(3,8),a,0,7);x.fill()}}; // hoar and clinging snow
  const main=path(6,Hh/2,0,W-90,rnd(-.12,.12)),sh=[[main,W-90,.95]];
  for(let i=0;i<NS;i++)for(const s of[-1,1]){if(rnd()<gap)continue;const t=.03+(i+rnd(-.2,.2)+(s>0?.5:0))*.9/NS,[X,Y,a]=at(main,cl(t,.01,.95)),len=(Math.pow(1-t,.8)*400+80)*rnd(.62,1.12)*LN,P=path(X,Y,a+s*rnd(.68,1),len,-s*rnd(.1,.6));sh.push([P,len,1]);for(let k=0,n=len/120|0;k<n;k++){const e=k%2?1:-1,q=(k+.7)/(n+.8),[u,v,b]=at(P,q),l=((1-q)*90+40)*rnd(.7,1.2);sh.push([path(u,v,b+e*rnd(.55,.9),l,-e*.3),l,.88])}}
  for(let p=0;p<3;p++){if(p===1)sh.forEach(q=>twig(q[0],q[0]===main?11:5));sh.forEach(q=>needles(q[0],q[1],q[2],p))}
  if(!V0){x.fillStyle='#6a5644';x.fillRect(0,0,56,56)}}X2.drawImage(c,V0%2*W,(V0>>1)*W)});
  const d=X2.getImageData(0,0,W*2,W*2),p=d.data;for(let i=0;i<p.length;i+=4)if(p[i+3]<8){p[i]=30;p[i+1]=44;p[i+2]=30}
  const t=new T.DataTexture(new Uint8Array(p.buffer),W*2,W*2);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const WU=[.006,.006],cell=()=>{const k=rnd(0,4)|0;return(u,v)=>[(k%2+u)/2,((k>>1)+v)/2]},SN=[9,9,9];
const axis=(o,sd)=>{const b=o.bend||.006;return y=>[b*(sin(y*3.1+sd)-sin(sd))+b*.5*sin(y*7.3+sd*2)*y,b*(cos(y*2.6+sd*1.7)-cos(sd*1.7))]};
const crownW=(t,a,o,sd)=>(.175*Math.pow(1-t,.74)*(t<.08?.8:1)+.014)*(o.wide||1)*(1+(.22+(o.rag||0)*.5)*n2(t*6+sd,sd*.7))*(1+(.30+(o.rag||0)*.5)*n2(cos(a)*1.4+sd,sin(a)*1.4+t*5));
// one tree, one unit tall. seg 2 = beside you, 1 = across the gully, 0 = far off
export function fir(rings,per,dens,seg,o={}){const g=new Geo(),UP=V(0,1,0),sd=o.sd||0,ax=axis(o,sd),top=o.top||1,b0=o.b0||0;
  const wood=(P,r0,r1,c)=>{let l;P.forEach((p,i)=>{const r=mix(r0,r1,i/(P.length-1)),row=[];for(let k=0;k<=3;k++){const e=k*2.094;row.push(g.v([p.x+cos(e)*r*.8,p.y+sin(e)*r,p.z+sin(e+.8)*r*.8],[cos(e)*.6,.6+sin(e)*.4,sin(e)*.6],[c,c*.95,c*.9],...WU))}if(l)for(let k=0;k<3;k++)g.t(l[k],l[k+1],row[k],l[k+1],row[k+1],row[k]);l=row})};
  const card=(p,d,side,len,wid,ao,droop,out)=>{let l;const ce=cell(),N=V().crossVectors(side,d).normalize(),S=max(1,seg);if(N.y<0)N.negate();for(let s=0;s<=S;s++){const q=s/S,c=p.clone().addScaledVector(d,len*q);c.y-=droop*len*q*q;const nn=N.clone().multiplyScalar(.62).addScaledVector(out,.5).add(V(0,.32,0)).normalize(),k=ao*mix(.62,1.2,q),b=[];
    for(const e of[-1,1])b.push(g.v([c.x+side.x*wid*e,c.y+side.y*wid*e,c.z+side.z*wid*e],[nn.x+side.x*e*.35,nn.y,nn.z+side.z*e*.35],[k,k,k],...ce(mix(.015,.985,q),e*.5+.5)));if(l)g.t(l[0],b[0],l[1],l[1],b[0],b[1]);l=b}};
  // a pad of snow lying along the bough, thick in the middle, broken at the edge
  const pad=(at,l,w0,q0,q1)=>{const m=seg>1?6:seg?3:2,c=seg>1?4:2;let prev;for(let i=0;i<=m;i++){const q=mix(q0,q1,i/m),p=at(q),T0=at(min(1,q+.05)).sub(at(q-.05)).normalize(),sd2=V().crossVectors(UP,T0).normalize(),e0=sin(PI*(.06+.90*i/m)),w=w0*Math.pow(max(e0,.05),.6)*rnd(.78,1.2),hh=w0*.62*e0,row=[];
      for(let k=0;k<=c;k++){const u=k/c*2-1,y=hh*sqrt1(u)+(abs(u)>.95?-w0*.16:0);row.push(g.v([p.x+sd2.x*w*u,p.y+y+.0016,p.z+sd2.z*w*u],V(sd2.x*u*.75+T0.x*(q>.85?.4:0),1-.35*abs(u),sd2.z*u*.75+T0.z*(q>.85?.4:0)).normalize().toArray(),[9,u,i/m],...WU))}
      if(prev)for(let k=0;k<c;k++)g.t(prev[k],prev[k+1],row[k],prev[k+1],row[k+1],row[k]);prev=row}};
  const sqrt1=u=>Math.sqrt(max(0,1-u*u));
  for(let r=0;r<rings;r++){const t=r/(rings-1);if(t>top)break;const y0=.05+b0+(.91-b0)*Math.pow(t,.94)+rnd(-.009,.009),n=max(seg?5:4,Math.round(per*(1-t*.3)*rnd(.8,1.15))),off=rnd(0,6.28);
    for(let k=0;k<n;k++){const a=off+k/n*6.283+rnd(-.34,.34);if(rnd()<.05+(o.gap||0)*(.35+1.3*cl(n2(cos(a)*1.8+sd,sin(a)*1.8+t*6)+.4)))continue;const l=crownW(t,a,o,sd)*rnd(.66,1.18),pitch=mix(-.62-(o.droop||0),.62,Math.pow(t,1.7))+rnd(-.13,.13),sag=mix(.52+(o.droop||0)*.4,.08,t),yaw=rnd(-.45,.45),out=V(cos(a),0,sin(a)),yj=y0+rnd(-.010,.010),[bx,bz]=ax(yj);
      const at=q=>{const b=a+yaw*q*q,h=q*l;return V(bx+cos(b)*h*cos(pitch),yj+sin(pitch)*h-sag*l*q*q+.36*l*q*q*q*(1-t*.6),bz+sin(b)*h*cos(pitch))};if(seg>1){const P=[];for(let i=0;i<5;i++)P.push(at(i/4*.93));wood(P,.0021*(1-t*.6),.0004,.34)}
      const m=seg?max(seg>1?3:2,Math.round(dens*(.5+l*3.6))):0;for(let j=0;j<=m;j++){const tip=j===m,q=seg?(tip?.72:.05+.86*(j+rnd(.1,.9))/m):0,p=at(q),T0=at(min(1,q+.06)).sub(at(max(0,q-.06))).normalize(),s=j%2?1:-1,H0=V().crossVectors(UP,T0).normalize(),sp=tip?rnd(-.2,.2):s*rnd(.45,1.1),d=T0.clone().multiplyScalar(cos(sp)).addScaledVector(H0,sin(sp));
        d.y-=tip?0:mix(.55,.05,t)*rnd(.3,1.6);if(!seg)d.y-=.28;d.normalize();const roll=tip?rnd(-.7,.7):s*rnd(-.3,1.05),sd2=V().crossVectors(UP,d).normalize(),nn=V().crossVectors(d,sd2);sd2.multiplyScalar(cos(roll)).addScaledVector(nn,sin(roll));
        const L=(o.big||1)*(seg?tip?max(.024,l*.46):max(.022,l*(.42*(1-q)+.27)):l*1.12)*rnd(.7,1.22),ao=mix(.22,1.05,seg?Math.pow(q,1.1):.7)*mix(.66,1.1,t)*rnd(.74,1.16);card(p,d,sd2,L,L*rnd(.36,.52),ao,rnd(.08,.42),out)}
      if(rnd()<(seg?.86:.8)-t*.15)pad(at,l,l*mix(.17,.33,t)*rnd(.65,1.25)*(seg?1:1.4),rnd(.12,.34),rnd(.84,1.0))}}
  for(let i=0,m=seg>1?90:seg?36:0;i<m;i++){const t=i/m;if(t>top)break;const a=i*2.4,u=rnd(-.3,.7),d=V(cos(a)*cos(u),sin(u),sin(a)*cos(u)),L=mix(.052,.026,t)*rnd(.7,1.25)*(o.big||1),y=.09+b0+(.86-b0)*t,[bx,bz]=ax(y);card(V(bx,y,bz),d,V(-sin(a),0,cos(a)),L,L*.46,mix(.5,1.,t*t),.2,V(cos(a),0,sin(a)))}
  for(let i=0,m=seg?12:3;i<m;i++){const a=i*2.4,y=.905+i*(seg?.0068:.02),u=i>m-4?1.42:rnd(.7,1.25),d=V(cos(a)*cos(u),sin(u),sin(a)*cos(u)),[bx,bz]=ax(y);card(V(bx,y,bz),d,V(-sin(a),0,cos(a)),(.036-i*.0013)*rnd(.8,1.2)*(seg?1:1.5),.0115,1.1,0,V(cos(a),0,sin(a)))}
  if(seg)for(let i=0;i<5;i++){const y=.90+i*.017,[bx,bz]=ax(y),a=i*2.1;pad(q=>V(bx+cos(a)*(q-.5)*.02,y+.004*sin(q*3),bz+sin(a)*(q-.5)*.02),.02,.0085-i*.001,0,1)}
  return g.done()}
export function bole(o,sd,k){const ax=axis(o,sd),n=[14,8,3][k]+2,m=[10,7,4][k],g=new Geo();let l;for(let i=0;i<n;i++){const t=i/(n-1),y=-.03+.98*Math.pow(t,1.5),[x,z]=ax(y),row=[];for(let e=0;e<=m;e++){const a=(e%m)/m*6.283,r=(.0150*Math.pow(1-max(y,0),.8)+.0010)+.012*Math.exp(-max(y,0)*42)*(1+.5*cos(a*3+sd))+.0011*sin(a*5+y*9)*(1-y);row.push(g.v([x+cos(a)*r,y,z+sin(a)*r],[0,1,0],[1,1,1]))}if(l)for(let e=0;e<m;e++)g.t(l[e],row[e],l[e+1],l[e+1],row[e],row[e+1]);l=row}return g.done(true)}
export const KIND=[{sd:1.3},{bend:.016,gap:.14,sd:8.8,rag:.2},{b0:.10,gap:.12,droop:.22,bend:.012,rag:.35,sd:15.1}];
let LEAF,BARK,LDEP;
export function leafMats(){if(LEAF)return{LEAF,BARK,LDEP};const map=branchTex();
  // needles let some light through; snow keeps its own soft shading
  LEAF=mat({map,vertexColors:true,side:T.DoubleSide,alphaTest:.36,alphaToCoverage:true},{cf:'if(gSn<.5)diffuseColor.rgb*=vColor.rgb;',fp:'float gSn=0.;',
   col:`{gSn=step(4.,vColor.r);vec2 s=vMapUv*${phone?'1024.':'2048.'};float l=max(0.,.5*log2(max(dot(dFdx(s),dFdx(s)),dot(dFdy(s),dFdy(s)))));diffuseColor.a*=1.+l*.26;if(gSn>.5){float e=abs(vColor.g),n0=tx(vW.xy*1.3+vW.z*1.1).r,n1=tx(vW.zy*3.7+vW.x*2.3).a,ed=e+(n0-.5)*1.1+(n1-.5)*.5*step(l,2.5);diffuseColor=vec4(mix(vec3(.93,.94,.96),vec3(.60,.68,.82),smoothstep(.25,1.05,ed))*(.74+.30*n0+.16*n1),1.-smoothstep(.86,1.02,ed));}
    else{float f=smoothstep(.42,.86,dot(normalize(vWN),uUp)+(tx(vW.xy*.9+vW.z*.7).r-.5)*1.3);diffuseColor.rgb=mix(diffuseColor.rgb*1.15,vec3(.80,.85,.93),f*.62);}}`,
   nor:'if(gSn>.5){float n=tx(vW.xy*2.3+vW.z*1.7).r-.5;normal=normalize(normal+mat3(viewMatrix)*vec3(n*1.1+(tx(vW.xy*7.+vW.z*5.).a-.5)*.7,0.,(tx(vW.zy*2.9).b-.5)*1.2));}',
   sun:`float fw=pow(saturate(dot(-E,L.direction)),3.);if(gSn>.5){float w=saturate(nl*.8+.2);r.directDiffuse+=L.color*(w*BRDF_Lambert(k)+(saturate(-nl)*.35+.25)*fw*vec3(.21,.165,.12));}else r.directDiffuse+=L.color*(saturate(nl*.75+.25)*BRDF_Lambert(k)+(saturate(-nl)*.5+fw*.9)*BRDF_Lambert(k*vec3(1.02,1.12,.50)+vec3(.006,.008,.0)));`});
  LDEP=new T.MeshDepthMaterial({map,alphaTest:.4,side:T.DoubleSide});
  BARK=mat({color:0x544a42},{fp:'float bH;',col:`{vec2 q=vec2((vW.x+vW.z)*1.5+vW.x*.4,dot(vW,uUp)*.34);float g=tx(q).g,f=g*.72+tx(q*2.7).b*.55;bH=g*.03/(1.+pow(length(fwidth(vW))*18.,2.));diffuseColor.rgb*=.16+.95*f*f;float w=smoothstep(.35,.75,dot(normalize(vWN),uUp)+(tx(vW.xy*.8+vW.z).r-.5)*1.6)+smoothstep(.35,.9,dot(normalize(vWN),normalize(vec3(.8,.2,.4)))+(tx(vW.zy*.7).r-.5)*1.7)*.8;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95),clamp(w,0.,1.)*.9);}`,nor:BUMP()});
  return{LEAF,BARK,LDEP}}
