// The rider: a clothed figure sculpted from distance fields, skinned to fifteen bones and posed by hand every frame.
import {T,V,sin,cos,abs,min,max,hypot,PI,cl,sm,mix,n2,sqrt,floor,exp,atan2} from './math.js';
import {mat,scene,U,BUMP,phone} from './gfx.js';
import {PANGL} from './backdrop.js';
// rest pose, metres. The board points along -z; a regular rider faces +x and looks down the hill.
const J={pel:V(-.02,.86,0),chest:V(0,1.20,0),neck:V(0,1.43,0),head:V(.005,1.60,-.01),hipF:V(-.01,.84,-.10),hipB:V(-.01,.84,.10),kneeF:V(.07,.49,-.23),kneeB:V(.07,.49,.23),ankF:V(0,.135,-.27),ankB:V(0,.135,.27),
 shF:V(0,1.36,-.185),shB:V(0,1.36,.185),elF:V(.02,1.12,-.36),elB:V(.02,1.12,.36),wrF:V(.10,.92,-.50),wrB:V(.10,.92,.50),hdF:V(.135,.845,-.555),hdB:V(.135,.845,.555),toeF:V(.17,.06,-.27),toeB:V(.17,.06,.27)};
const BN=[['pel','chest'],['chest','neck'],['neck','head'],['hipF','kneeF'],['kneeF','ankF'],['ankF','toeF'],['hipB','kneeB'],['kneeB','ankB'],['ankB','toeB'],['shF','elF'],['elF','wrF'],['wrF','hdF'],['shB','elB'],['elB','wrB'],['wrB','hdB']];
const cone=(x,y,z,a,b,ra,rb)=>{const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,px=x-a.x,py=y-a.y,pz=z-a.z,t=cl((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return hypot(px-bx*t,py-by*t,pz-bz*t)-mix(ra,rb,t)};
const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz,k=hypot(a,b,c);return(k-1)*min(rx,ry,rz)*(k<1?1:mix(1,k/hypot(a/rx,b/ry,c/rz)/min(rx,ry,rz)/k,.6))};
const box=(x,y,z,cx,cy,cz,hx,hy,hz,r)=>{const a=abs(x-cx)-hx+r,b=abs(y-cy)-hy+r,c=abs(z-cz)-hz+r;return hypot(max(a,0),max(b,0),max(c,0))+min(0,max(a,b,c))-r};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
// materials: 0 jacket 1 trousers 2 boot/glove 3 helmet 4 lens 5 pack 6 neck warmer 7 strap 8 goggle frame
let matId=0;const hood=V(-.085,1.41,0);
function sdf(x,y,z){let s=z<0?-1:1,az=abs(z),d,b=9;const set=(v,m)=>{if(v<b){b=v;matId=m}};const F=s<0;
  const fold=sin(y*58+sin(z*19+x*15)*2.3+sin(x*31+z*7)*1.2),fold2=n2(x*13+y*4+5,z*13-y*17);
  // trousers
  if(y<1.0){d=ell(x,y,z,-.02,.87,0,.150,.135,.190);d=smin(d,cone(x,y,z,F?J.hipF:J.hipB,F?J.kneeF:J.kneeB,.108,.088),.07);const c=cone(x,y,z,F?J.kneeF:J.kneeB,F?J.ankF:J.ankB,.088,.104);d=smin(d,c,.035);d+=fold*.0042*(1+sm(.62,.30,y)*1.1+sm(.75,.9,y)*.4)+fold2*.008;d=max(d,.165-y+fold2*.01);d=max(d,y-.96);set(d,1)}
  // jacket: body, hem, sleeves
  if(y>.68){const tx=x*1.28+.012;d=cone(tx,y,z,V(-.02,.86,0),V(0,1.30,0),.186,.196);d=smin(d,cone(tx,y,z,V(0,1.36,-.13),V(0,1.36,.13),.112,.112),.09);d=smin(d,cone(x,y,z,V(-.02,1.36,0),V(.005,1.455,0),.10,.082),.05);d=max(d,.765+x*.05-y+fold2*.006);d=smin(d,cone(x,y,z,V(-.02,.80,-.03),V(-.02,.80,.03),.172,.172)+max(0,.775-y)*2+max(0,y-.86)*.8,.05);
    d=smin(d,cone(x,y,z,F?J.shF:J.shB,F?J.elF:J.elB,.083,.071),.055);d=smin(d,cone(x,y,z,F?J.elF:J.elB,F?J.wrF:J.wrB,.071,.058),.03);
    const wr=F?J.wrF:J.wrB,cu=hypot(x-wr.x,y-wr.y,z-wr.z)-.066;d=smin(d,cu,.02);d+=fold*.0036*(.5+sm(.12,.3,az)*.9)+fold2*.0068+sin(y*84+z*30)*.0012;
    d=smin(d,ell(x,y,z,hood.x,hood.y,0,.085,.075,.125)+fold2*.012,.035);d=max(d,-(ell(x,y,z,-.02,1.52,0,.095,.09,.098)));set(d,0)}
  // boots and gloves
  if(y<.36){const an=F?J.ankF:J.ankB,zz=z-an.z;d=box(x,y,z,.035,.062,an.z,.150,.052,.056,.045);d=smin(d,box(x,y,z,-.02,.17,an.z,.075,.12,.062,.05),.05);d=min(d,box(x,y,z,.035,.016,an.z,.156,.014,.060,.012));set(d+sin(x*70)*.0012*sm(.1,.0,y),2)}
  if(az>.38&&y<1.05){const w=F?J.wrF:J.wrB,h=F?J.hdF:J.hdB;d=cone(x,y,z,w,h,.047,.050);d=smin(d,hypot(x-h.x-.018,y-h.y+.030,z-h.z-s*.020)-.040,.03);d=smin(d,cone(x,y,z,V(w.x+.03,w.y-.01,w.z),V(h.x+.055,h.y+.03,h.z-s*.02),.020,.018),.018);set(d,2)}
  // pack with two straps and a shovel shaft
  if(x<.02&&y>.85){d=box(x,y,z,-.215,1.19,0,.072,.205,.130,.055);d=smin(d,box(x,y,z,-.292,1.13,0,.030,.120,.095,.028),.02);d+=n2(y*9,z*9)*.006+abs(sin(y*24))*.0014;set(d,5);set(cone(x,y,z,V(-.315,.98,-.052),V(-.300,1.47,-.052),.0125,.0125),7);set(box(x,y,z,-.303,1.49,-.052,.013,.018,.045,.01),7)}
  if(y>.98&&y<1.46){const sz=abs(az-.105),front=x>0;d=abs(cone(x*1.28+.012,y,z,V(-.02,.86,0),V(0,1.30,0),.186,.196)-.007)-.006;d=max(d,sz-.021);if(y>1.33)d=max(d,.0);set(d+(front?0:.004),7)}
  // neck warmer, helmet, goggles; the face looks down the hill (-z)
  if(y>1.38){const hx=x-J.head.x,hy=y-J.head.y,hz=z-J.head.z;d=cone(x,y,z,V(0,1.40,0),V(.004,1.525,-.02),.078,.074);d=smin(d,ell(x,y,z,.004,1.535,-.052,.066,.062,.066),.04)+n2(y*40,atan2(z,x)*2)*.004;set(d,6);
    let hm=ell(x,y,z,J.head.x,1.632,.012,.116,.128,.138);hm=max(hm,-(hy+.105+max(0,-hz-.01)*1.0));const open=max(-hz-.02<0?9:0,0);const cut=box(x,y,z,J.head.x,1.565,-.135,.092,.074,.105,.035);hm=max(hm,-cut);hm=smin(hm,box(x,y,z,J.head.x,1.662,-.118,.080,.010,.026,.008),.012);set(hm+(abs(hx)<.016&&hy>.09?.004:0)*1,3);
    d=ell(x,y,z,J.head.x,1.592,-.048,.094,.052,.088);d=max(d,hz+.055);const lens=ell(x,y,z,J.head.x,1.593,-.052,.086,.0435,.094);set(max(d,-0-.0),8);set(max(lens,hz+.072),4);set(max(abs(hypot(hx*1.02,(hz-.022)*.86)-.1225)-.004,abs(hy+.004)-.018),7)}
  return b}
export async function sculpt(pause){const c=phone?.0165:.0140,ox=-.36,oy=-.01,oz=-.68,nx=Math.ceil(.72/c),ny=Math.ceil(1.80/c),nz=Math.ceil(1.36/c),D=new Float32Array((nx+1)*(ny+1)*(nz+1)),id=(i,j,k)=>(k*(ny+1)+j)*(nx+1)+i;
  // coarse pass first: skip cells that are nowhere near the surface
  for(let k=0;k<=nz;k++){for(let j=0;j<=ny;j++)for(let i=0;i<=nx;){const d=sdf(ox+i*c,oy+j*c,oz+k*c),sk=max(1,min(6,floor(d*.55/c)));for(let q=0;q<sk&&i<=nx;q++,i++)D[id(i,j,k)]=max(d-q*c,.001*(d>0?1:-1)+(d<0?d:0))}if(k%16===15)await pause()}
  const cellV=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],cid=(i,j,k)=>(k*ny+j)*nx+i;
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let m=0,sx=0,sy=0,sz=0,w=0;const v=[];for(let q=0;q<8;q++){const d=D[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(d);if(d<0)m|=1<<q}if(m===0||m===255)continue;
    for(let q=0;q<8;q++)for(const b of[1,2,4])if(!(q&b)){const a=v[q],e=v[q|b];if(a<0!==e<0){const t=a/(a-e);sx+=(q&1)+(b===1?t:0);sy+=(q>>1&1)+(b===2?t:0);sz+=(q>>2)+(b===4?t:0);w++}}
    cellV[cid(i,j,k)]=P.length/3;P.push(ox+(i+sx/w)*c,oy+(j+sy/w)*c,oz+(k+sz/w)*c)}
  for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){const a=D[id(i,j,k)]<0;const quad=(b,p,q,r,s)=>{if(a===b)return;p=cellV[p];q=cellV[q];r=cellV[r];s=cellV[s];if(p<0||q<0||r<0||s<0)return;a?I.push(p,q,r,p,r,s):I.push(p,r,q,p,s,r)};
    quad(D[id(i+1,j,k)]<0,cid(i,j-1,k-1),cid(i,j,k-1),cid(i,j,k),cid(i,j-1,k));quad(D[id(i,j+1,k)]<0,cid(i-1,j,k-1),cid(i-1,j,k),cid(i,j,k),cid(i,j,k-1));quad(D[id(i,j,k+1)]<0,cid(i-1,j-1,k),cid(i,j-1,k),cid(i,j,k),cid(i-1,j,k))}
  await pause();const n=P.length/3,NN=new Float32Array(n*3),M=new Float32Array(n),SI=new Uint16Array(n*4),SW=new Float32Array(n*4),e=.0045;
  for(let i=0;i<n;i++){let x=P[i*3],y=P[i*3+1],z=P[i*3+2];for(let q=0;q<2;q++){const d=sdf(x,y,z),gx=sdf(x+e,y,z)-sdf(x-e,y,z),gy=sdf(x,y+e,z)-sdf(x,y-e,z),gz=sdf(x,y,z+e)-sdf(x,y,z-e),l=hypot(gx,gy,gz)||1;if(q===0){const k=cl(d,-c*.6,c*.6)/l;x-=gx*k;y-=gy*k;z-=gz*k}else NN.set([gx/l,gy/l,gz/l],i*3)}
    P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z;sdf(x,y,z);const m=M[i]=matId;
    // bones: the four nearest, limbs never borrow from the other side
    const w=BN.map(([a,b],k)=>{const A=J[a],B=J[b],bx=B.x-A.x,by=B.y-A.y,bz=B.z-A.z,t=cl(((x-A.x)*bx+(y-A.y)*by+(z-A.z)*bz)/(bx*bx+by*by+bz*bz)),d=hypot(x-A.x-bx*t,y-A.y-by*t,z-A.z-bz*t);let v=exp(-d*(k<3?26:34));if((k>=3&&k<=5||k>=9&&k<=11)&&z>.02)v=0;if((k>=6&&k<=8||k>=12)&&z<-.02)v=0;
      if(m===5||(m===7&&x<-.2)||k!==1&&m===7&&y<1.5)v=k===1?1:0;if(m===3||m===4||m===8||m===7&&y>1.5)v=k===2?1:0;if(m===2&&y<.4)v=(k===5||k===8)?v:k===4||k===7?v*sm(.12,.34,y)*2:0;if(m===2&&y>.6)v=k===11||k===14?v:k===10||k===13?v*.6:0;if((k===5||k===8)&&m!==2)v*=.1;if(m===6)v=k===2?.7:k===1?sm(1.52,1.40,y):0;if(k>=9&&m===0)v*=sm(.10,.20,abs(z)+max(0,1.2-y)*.12);if(k>=3&&k<9&&m===0)v*=.35;return v});
    const o=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4),s=o.reduce((a,q)=>a+w[q],0)||1;o.forEach((q,k)=>{SI[i*4+k]=q;SW[i*4+k]=w[q]/s});if(i%4000===3999)await pause()}
  const g=new T.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(a,s));f('position',new Float32Array(P),3);f('normal',NN,3);f('aM',M,1);f('skinIndex',SI,4);f('skinWeight',SW,4);f('aR',new Float32Array(P),3);g.setIndex(I);return g}
const CLOTH=()=>mat({color:0xffffff},{vp:'attribute float aM;attribute vec3 aR;varying float vM;varying vec3 vR;',vt:'vM=aM;vR=aR;',fp:`varying float vM;varying vec3 vR;uniform float uFrost;uniform vec3 uKit;float bH,gls,mm;${PANGL}`,
 col:`{mm=floor(vM+.5);vec3 r=vR;vec2 q=vec2(atan(r.z,r.x+.02)*.2+r.z,r.y);float n=tx(q*3.1).r,m=tx(q*11.).b,fd=tx(vec2(r.z*1.7+r.x*2.3,r.y*1.1)).g;float fw=1./(1.+length(fwidth(r))*300.),wv=sin(r.y*1900.)*sin((r.z+r.x)*1900.)*fw;gls=.05;bH=(fd*.0035+n*.004)*(mm<2.?1.:.2);vec3 c;
 if(mm<.5){float yoke=smoothstep(.004,-.004,r.y-1.255-abs(r.z)*.10+sin(r.z*9.)*.004);c=mix(uKit*.42,uKit,yoke);c=mix(c,vec3(.055,.058,.066),step(r.y,.90)*step(.862,r.y)*0.+smoothstep(.40,.41,abs(r.z))*step(.0,1.)*.92);
  float zip=smoothstep(.0055,.003,abs(r.z+.004))*step(.02,r.x);c=mix(c,vec3(.03),zip);float seam=smoothstep(.0035,.0015,abs(r.y-1.255-abs(r.z)*.10+sin(r.z*9.)*.004));seam=max(seam,smoothstep(.003,.001,abs(abs(r.z)-.198))*step(r.y,1.4)*step(1.,r.y));c*=1.-.45*seam;bH-=seam*.0025;c*=.86+.26*n+.05*wv;}
 else if(mm<1.5){c=vec3(.060,.064,.074)*(.80+.5*n+.10*wv);float kp=smoothstep(.09,.07,length(vec2((r.y-.49)*.75,abs(r.z)-.235)))*step(.05,r.x);c=mix(c,vec3(.030),kp*.7);float sd=smoothstep(.004,.002,abs(r.x+.035))*step(r.y,.86);c*=1.-.4*sd;bH-=sd*.002;}
 else if(mm<2.5){c=r.y<.045?vec3(.40,.36,.30):vec3(.030,.030,.034)*(.8+.6*n);gls=.18;if(r.y<.36&&r.y>.045){float lc=smoothstep(.35,.7,sin(r.y*210.))*smoothstep(.030,.022,abs(abs(r.z)-.27))*step(.02,r.x);c=mix(c,vec3(.42,.40,.37),lc);bH+=lc*.003;}}
 else if(mm<3.5){vec2 h=vec2(r.x,r.z);c=vec3(.050,.053,.060);float vt=smoothstep(.010,.006,abs(abs(r.x-.005)-.042))*smoothstep(.03,.05,r.y-1.66)*smoothstep(.055,.045,abs(r.z-.03));c=mix(c,vec3(.006),vt);bH-=vt*.004;gls=.42;}
 else if(mm<4.5){c=vec3(.02,.012,.010);gls=1.;}
 else if(mm<5.5){c=vec3(.115,.120,.130)*(.78+.45*n+.12*wv);float t=smoothstep(.006,.004,abs(r.y-1.075))+smoothstep(.006,.004,abs(r.y-1.305));c=mix(c,vec3(.70,.24,.035),clamp(t,0.,1.));float zp=smoothstep(.004,.002,abs(abs(r.z)-.098));c*=1.-.5*zp;}
 else if(mm<6.5){float s=sin(r.y*260.+sin(atan(r.z,r.x)*9.)*1.2);c=mix(vec3(.045,.05,.06),vec3(.45,.43,.40),smoothstep(.55,.8,s)*.5);}
 else if(mm<7.5){c=r.y>1.5&&r.x>-.2?mix(vec3(.035),vec3(.72,.25,.04),smoothstep(.006,.004,abs(r.y-1.596))):r.x<-.28?vec3(.34,.35,.37):vec3(.03,.031,.035);gls=r.x<-.28?.6:.1;}else{c=vec3(.022);gls=.3;}
 // powder that has stuck to boots, shins, seams and the upwind side
 float sn=smoothstep(.62,.12,r.y)*.65+smoothstep(.35,.95,dot(normalize(vWN),uUp))*.35;sn=smoothstep(.52,.80,sn*uFrost+tx(q*2.3+.4).r*.55+m*.16-.12)*(mm>3.5&&mm<4.5?0.:1.);c=mix(c,vec3(.86,.89,.94),sn*.85);gls*=1.-sn;bH+=sn*.004;diffuseColor.rgb=c;}`,
 nor:BUMP('.8'),sun:'float w=saturate(nl*.90+.10);r.directDiffuse+=L.color*(w*BRDF_Lambert(k)+pow(1.-saturate(dot(N,E)),3.5)*pow(saturate(dot(-E,L.direction)*.7+.3),2.)*vec3(.030));',
 out:`{vec3 E=normalize(vViewPosition),nn=normalize(normal);vec3 rv=normalize((vec4(reflect(-E,nn),0.)*viewMatrix).xyz);float fr=pow(1.-saturate(dot(E,nn)),4.);vec3 env=dot(rv,uUp)<-.05?vec3(.40,.45,.58):min(backdrop(rv,uSun),vec3(6.));float lt=reflectedLight.directDiffuse.r>.02?1.:.3;float sp=pow(max(dot(rv,uSun),0.),mix(12.,240.,gls))*lt;
 outgoingLight+=mm>3.5&&mm<4.5?env*mix(vec3(1.05,.50,.20),vec3(.62,.85,1.),pow(1.-saturate(nn.y*.5+.5),1.5))*(.42+.58*fr)+vec3(1.,.7,.4)*sp*14.:env*(gls*.16*(.12+fr))+vec3(1.,.66,.38)*sp*gls*2.2;}`,u:{uFrost:{value:.6},uKit:{value:new T.Color(.78,.105,.018)}}});
export const UFR={value:.6},UKIT={value:new T.Color(.80,.115,.020)};
function boardGeo(){const L=.79,nu=60,nv=8,P=[],top=(u,v)=>{const z=u*L,e=abs(u),w=e>.80?.146*sqrt(max(0,1-((e-.80)/.2)**2)):mix(.124,.148,sm(0,.80,e)),y=.016+.075*Math.pow(max(0,(e-.74)/.26),1.8)+.004*(1-e*e);return[v*max(w,.004),y,z]};
  const mk=(dy,flip)=>grid3(nu,nv,(a,b)=>{const p=top(a*2-1,b*2-1);return[p[0]*(dy?1:.985),p[1]+dy,p[2]]},flip),t=mk(0,true),b=mk(-.012,false),ed=[];
  const E=grid3(nu*2,1,(a,b)=>{const s=a<.5?1:-1,u=a<.5?a*4-1:3-a*4,p=top(u,s);return[p[0],p[1]-b*.012,p[2]]},true);return[t,b,E]}
function grid3(nu,nv,f,flip){const p=[],uv=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...f(i/nu,j/nv));uv.push(i/nu,j/nv)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
const HARD=(col,g)=>mat({color:0xffffff},{vp:'varying vec3 vL;',vt:'vL=position;',fp:`varying vec3 vL;uniform vec3 uDeck;float bH=0.,gls=${g};${PANGL}`,col,out:`{vec3 E=normalize(vViewPosition),nn=normalize(normal),rv=normalize((vec4(reflect(-E,nn),0.)*viewMatrix).xyz);float fr=pow(1.-saturate(dot(E,nn)),4.);vec3 env=dot(rv,uUp)<-.05?vec3(.40,.45,.58):min(backdrop(rv,uSun),vec3(5.));outgoingLight+=env*gls*(.05+.6*fr)+vec3(1.,.66,.38)*pow(max(dot(rv,uSun),0.),180.)*gls*5.;}`});
export function makeRider(geo){const root=new T.Group(),bones=[],inv=[],A=V(),B=V(),X=V(),Y=V(),Z=V(),m=new T.Matrix4();
  // a frame along the bone, turned by a pole so nothing twists on its own
  const frame=(a,b,pole,out)=>{Y.subVectors(b,a).normalize();Z.crossVectors(pole,Y).normalize();X.crossVectors(Y,Z);return out.makeBasis(X,Y,Z).setPosition(a)},FX=V(1,0,0),FY=V(0,1,0);
  const poles=k=>k===5||k===8?FY:FX;BN.forEach(([a,b],k)=>{const o=new T.Bone();o.matrixAutoUpdate=false;bones.push(o);inv.push(frame(J[a],J[b],poles(k),new T.Matrix4()).invert())});
  const cm=CLOTH();const ob=cm.onBeforeCompile;cm.onBeforeCompile=(s,r)=>{ob(s,r);s.uniforms.uFrost=UFR;s.uniforms.uKit=UKIT};
  const mesh=new T.SkinnedMesh(geo,cm);bones.forEach(b=>mesh.add(b));mesh.bind(new T.Skeleton(bones,inv),new T.Matrix4());mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  const bd=new T.Group(),[t,b,e]=boardGeo(),top=new T.Mesh(t,HARD(`{vec2 q=vL.xz;float n=tx(q*vec2(1.1,.55)+.2).r,h=n*9.,l=smoothstep(.10,.03,abs(fract(h)-.5)/fwidth(h)*.35);vec3 c=mix(vec3(.018,.020,.026),uDeck,smoothstep(.55,.60,n+q.y*.12));c=mix(c,vec3(.75,.72,.66),l*.55);float sn=smoothstep(.55,.75,tx(q*3.+.7).r+abs(q.y)*.12);diffuseColor.rgb=mix(c,vec3(.86,.89,.94),sn*.8);gls*=1.-sn;}`,.9)),base=new T.Mesh(b,HARD(`{float s=step(.5,fract(vL.z*1.6+vL.x*1.2));diffuseColor.rgb=mix(uDeck,vec3(.045,.05,.06),s);}`,.7)),edge=new T.Mesh(e,HARD('diffuseColor.rgb=vec3(.38,.39,.41);',.8));
  const blk=HARD('diffuseColor.rgb=vec3(.028,.029,.033);',.3),org=HARD('diffuseColor.rgb=vec3(.66,.20,.03);',.4);
  for(const z of[-.27,.27]){const g=new T.Group();g.position.set(.02,.024,z);g.rotation.y=z<0?-.22:.10;const p=(ge,mt,x,y,zz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(ge,mt);o.position.set(x,y,zz);o.rotation.set(rx,ry,rz);g.add(o)};
    p(new T.BoxGeometry(.235,.014,.105),blk,0,.0,0);const hb=grid3(12,10,(u,v)=>{const a=(u-.5)*2.0,r=.066;return[-.105-.008-cos(a)*r*.62+.05-v*.012,v*.235*(1-.22*abs(a)*v),sin(a)*r]},true);const h=new T.Mesh(hb,blk);h.material.side=T.DoubleSide;g.add(h);
    for(const[x,y,r,w]of[[.045,.115,.071,.020],[.115,.082,.066,.015]]){const s=grid3(14,2,(u,v)=>{const a=PI*(u*1.0);return[x+(v-.5)*w*2,.012+sin(a)*(y-.0),cos(a)*r]},true);const q=new T.Mesh(s,x<.1?org:blk);q.material.side=T.DoubleSide;g.add(q)}bd.add(g)}
  bd.add(top,base,edge);bd.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});root.add(bd);root.traverse(o=>o.frustumCulled=false);scene.add(root);
  const P={},LU=hypot(J.hipF.x-J.kneeF.x,J.hipF.y-J.kneeF.y,J.hipF.z-J.kneeF.z),LL=J.kneeF.distanceTo(J.ankF),AU=J.shF.distanceTo(J.elF),AL=J.elF.distanceTo(J.wrF);for(const k in J)P[k]=J[k].clone();
  const ik=(a,c,l1,l2,pole,mid)=>{const d=A.subVectors(c,a),L=min(d.length(),(l1+l2)*.998);d.normalize();const x=(L*L+l1*l1-l2*l2)/(2*L),h=sqrt(max(0,l1*l1-x*x));B.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();mid.copy(a).addScaledVector(d,x).addScaledVector(B,h);c.copy(a).addScaledVector(d,L)};
  const f=V(),side=V(),up=V(),t1=V(),t2=V(),q=new T.Quaternion(),qa=new T.Quaternion(),sB=V();
  // s: crouch 0..1, fold (chest over knees), turn (shoulders open to the hill), lean counter-bend, swing, tuck, grab, flail
  function pose(s){const cr=s.crouch,fl=s.flail||0,tm=s.t;P.pel.set(-.03-.10*cr+s.hipX,.865-.36*cr,.02*s.tuck+s.hipZ);const psi=mix(.35,.95,s.tuck)+s.turn;f.set(cos(psi),0,-sin(psi));side.set(-sin(psi),0,-cos(psi));// side points to the front shoulder
    const a=.12+.62*cr*.8+s.fold+s.tuck*.42;up.set(0,cos(a),0).addScaledVector(f,sin(a));up.addScaledVector(side,s.bend).normalize();
    P.chest.copy(P.pel).addScaledVector(up,.34);t1.copy(up).addScaledVector(f,.10*s.tuck).normalize();P.neck.copy(P.chest).addScaledVector(t1,.23);
    P.head.copy(P.neck).add(t2.set(.02,.155,-.045-.05*s.tuck));
    sB.copy(side).addScaledVector(f,0).normalize();P.shF.copy(P.chest).addScaledVector(up,.155).addScaledVector(sB,.185);P.shB.copy(P.chest).addScaledVector(up,.155).addScaledVector(sB,-.185);
    const hs=.10;P.hipF.copy(P.pel).add(t1.set(.01,-.02,-hs));P.hipB.copy(P.pel).add(t1.set(.01,-.02,hs));P.ankF.copy(J.ankF);P.ankB.copy(J.ankB);P.toeF.copy(J.toeF);P.toeB.copy(J.toeB);
    t1.set(1,.15,-.35);ik(P.hipF,P.ankF,LU,LL,t1,P.kneeF);t1.set(1,.15,.30);ik(P.hipB,P.ankB,LU,LL,t1,P.kneeB);
    // hands: low and forward when riding, wide for balance in the air, by the chin in a tuck
    const w1=sin(tm*7.3)*fl,w2=sin(tm*9.1+1)*fl,tk=s.tuck,ar=s.arms;
    P.wrF.copy(P.chest).add(t1.set(mix(.20,.30,tk)+ar*-.05,mix(-.20,-.10,tk)+ar*.30+s.swing*.10+w1*.5,mix(-.46,-.34,tk)-ar*.12+w2*.2));P.wrB.copy(P.chest).add(t1.set(mix(.18,.26,tk)-ar*.10+s.swing*.12,mix(-.22,-.17,tk)+ar*.34-s.swing*.12+w2*.5,mix(.38,.02,tk)+ar*.16));
    if(s.grab>0)P.wrB.lerp(t1.set(.17,.10,.04),s.grab);
    t1.copy(f).multiplyScalar(-.55).add(t2.set(0,-.75,-.45));ik(P.shF,P.wrF,AU,AL,t1,P.elF);t1.copy(f).multiplyScalar(-.65).add(t2.set(0,-.7,.55));ik(P.shB,P.wrB,AU,AL,t1,P.elB);
    t1.subVectors(P.wrF,P.elF).normalize();P.hdF.copy(P.wrF).addScaledVector(t1,.10);t1.subVectors(P.wrB,P.elB).normalize();P.hdB.copy(P.wrB).addScaledVector(t1,.10);
    BN.forEach(([a,b],k)=>{const pole=k===5||k===8?FY:k<3?(k===2?FX:t2.copy(f)):k<9?FX:t2.copy(f);
      if(k===2){// the head turns with the eyes, not with the neck
        Y.subVectors(P.head,P.neck).normalize();t1.set(cos(s.look),0,sin(s.look));Z.crossVectors(t1,Y).normalize();X.crossVectors(Y,Z);bones[k].matrix.makeBasis(X,Y,Z).setPosition(P.neck)}else frame(P[a],P[b],pole,bones[k].matrix);bones[k].matrixWorldNeedsUpdate=true})}
  return{root,mesh,board:bd,pose,frost:UFR,P}}
