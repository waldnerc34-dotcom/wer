// Everything too far away to move: peaks, valley, a sea of cloud and the sky. Built once, painted once into a wide panorama, then it costs one texture read.
import {T,V,sin,cos,abs,min,max,hypot,exp,PI,cl,sm,mix,n2,fbm,ridge,rnd,sqrt} from './math.js';
import {R,U,SUNR,phone,opt} from './gfx.js';
import {vol} from './fx.js';
const N=phone?420:512,E={x:-9000,z:-13500,w:18000,h:13000},HALF=1.83,LO=-.62,HI=1.12;
const FLOOR=-1150;
function land(x,z){const d=hypot(x,z),a=Math.atan2(x,-z),wx=x+n2(x*.0004,z*.0004)*900,wz=z+n2(x*.0004+9,z*.0004)*900;
  // a far range across the valley, two shoulders closer in, a gap where the sun stands
  const far=sm(3600,6800,d)*(1-.35*sm(9500,13000,d)),sunGap=1-.62*exp(-(((a+.56)/.17)**2)),r=ridge(wx*.00031+3,wz*.00031+1,6),sh=sm(1700,3600,d)*sm(.42,.95,abs(a+.05))*(1-.3*sm(5200,7000,d));
  const big=.72+.5*n2(a*2.6+4,d*.00012)+.45*exp(-(((a-.10)/.13)**2))+.32*exp(-(((a-.62)/.16)**2))+.25*exp(-(((a+1.05)/.2)**2));
  return FLOOR+max(far*sunGap*(520+2450*r*big),sh*sunGap*(260+1950*ridge(wx*.00052+11,wz*.00052+5,6)))+fbm(x*.0012,z*.0012,4)*150}
const F=T.DataUtils.toHalfFloat;let h,er;
export function carve(){ // rain erosion, so the ridges have real gullies
  const n=N,K=1/(E.w/n*1.15);h=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[j*n+i]=land(E.x+(i+.5)/n*E.w,E.z+(j+.5)/n*E.h)*K;const o=h.slice();
  const bo=[],bw=[];let wt=0;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const w=max(0,2.4-hypot(i,j));if(w){bo.push(j*n+i);bw.push(w);wt+=w}}
  for(let d=phone?52000:95000;d--;){let x=rnd(4,n-6),y=rnd(4,n-6),dx=0,dy=0,sp=1,wa=1,se=0;
    for(let t=0;t<44;t++){const X=x|0,Y=y|0;if(X<3||Y<3||X>n-5||Y>n-5)break;const u=x-X,v=y-Y,i=Y*n+X,p=h[i],q=h[i+1],s=h[i+n],w=h[i+n+1],gx=(q-p)*(1-v)+(w-s)*v,gy=(s-p)*(1-u)+(w-q)*u,h0=(p*(1-u)+q*u)*(1-v)+(s*(1-u)+w*u)*v;
      dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=hypot(dx,dy);if(l<1e-9)break;dx/=l;dy/=l;x+=dx;y+=dy;const X2=x|0,Y2=y|0,u2=x-X2,v2=y-Y2,k=Y2*n+X2,h1=(h[k]*(1-u2)+h[k+1]*u2)*(1-v2)+(h[k+n]*(1-u2)+h[k+n+1]*u2)*v2,dh=h1-h0,cap=max(-dh,.006)*sp*wa*5;
      if(se>cap||dh>0){const e=dh>0?min(dh,se):(se-cap)*.25;se-=e;h[i]+=e*(1-u)*(1-v);h[i+1]+=e*u*(1-v);h[i+n]+=e*(1-u)*v;h[i+n+1]+=e*u*v}else{const e=min((cap-se)*.32,-dh);for(let b=0;b<bo.length;b++)h[i+bo[b]]-=e*bw[b]/wt;se+=e}
      sp=min(3.2,sqrt(max(.01,sp*sp-dh*5)));wa*=.985}}
  for(let i=0;i<n*n;i++)h[i]/=K;
  const at=(x,z)=>{const u=cl((x-E.x)/E.w*n-.5,0,n-1.01),v=cl((z-E.z)/E.h*n-.5,0,n-1.01),i=u|0,j=v|0,a=j*n+i;return mix(mix(h[a],h[a+1],u-i),mix(h[a+n],h[a+n+1],u-i),v-j)},sh=hypot(SUNR.x,SUNR.z),D=V(-.80,.36,-.48);// the peaks are lit a little higher and more from the side than the slope, for shape
  const dh=hypot(D.x,D.z),lit=(x,y,z)=>{let o=1;for(let t=70;t<4200;t*=1.24)o=min(o,(y+12+t*D.y/dh-at(x+D.x/dh*t,z+D.z/dh*t))/(26+t*.05)+.5);return cl(o)};
  const bl=h.slice(),tm=new Float32Array(n*n),r0=5;for(let p=0;p<2;p++){for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=0;for(let k=-r0;k<=r0;k++)a+=bl[j*n+cl(i+k,0,n-1)];tm[j*n+i]=a/(2*r0+1)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){let a=0;for(let k=-r0;k<=r0;k++)a+=tm[cl(j+k,0,n-1)*n+i];bl[j*n+i]=a/(2*r0+1)}}
  const A=new Uint16Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,l=max(i-1,0),q=min(i+1,n-1),t=max(j-1,0),b=min(j+1,n-1);A[k*4]=F((h[j*n+q]-h[j*n+l])/((q-l)*E.w/n));A[k*4+1]=F((h[b*n+i]-h[t*n+i])/((b-t)*E.h/n));A[k*4+2]=F(lit(E.x+(i+.5)/n*E.w,h[k],E.z+(j+.5)/n*E.h));A[k*4+3]=F(cl(.5+(h[k]-bl[k])/260))}
  er=new T.DataTexture(A,n,n,T.RGBAFormat,T.HalfFloatType);er.magFilter=T.LinearFilter;er.minFilter=T.LinearMipmapLinearFilter;er.generateMipmaps=true;er.anisotropy=8;er.needsUpdate=true}

// clear gradient, shared by the panorama and by the part of the sky it does not cover
const LITE=`vec3 skyLite(vec3 d,vec3 S){float y=max(d.y,0.),s=max(dot(d,S),0.);float az=dot(normalize(d.xz+1e-5),normalize(S.xz))*.5+.5,a2=az*az;
 vec3 zen=vec3(.075,.150,.335),mid=mix(vec3(.17,.29,.53),vec3(.40,.46,.60),a2),hor=mix(vec3(.46,.47,.62),vec3(1.42,.84,.42),a2*a2);
 vec3 c=mix(hor,mid,smoothstep(0.,.24,y));c=mix(c,zen,smoothstep(.12,.70,y));return c+vec3(1.,.58,.26)*(pow(s,6.)*.42+pow(s,40.)*.8+pow(s,400.)*2.);}`;
const SKY=`uniform sampler2D uN;
#define tn(p) textureLod(uN,p,0.)
float fb(vec2 q){return tn(q).r*.50+tn(q*2.7+.31).r*.25+tn(q*7.9+.6).r*.15+tn(q*22.+.2).r*.10;}`+LITE+`
vec3 sky(vec3 d,vec3 S){float y=max(d.y,0.),s=max(dot(d,S),0.);vec2 sa=normalize(S.xz);float az=dot(normalize(d.xz+1e-5),sa)*.5+.5;vec3 c=skyLite(d,S);
 vec3 gold=mix(vec3(1.35,.86,.62),vec3(2.1,1.22,.60),az),dusk=mix(vec3(.24,.30,.46),vec3(.44,.37,.44),az);
 vec2 p=d.xz/(y+.20);p=mat2(.86,.5,-.5,.86)*p;float ci=smoothstep(.44,.84,tn(p*vec2(.018,.090)+.37).r*.72+tn(p*vec2(.085,.33)).r*.34);c=mix(c,mix(vec3(.86,.78,.80),vec3(1.7,1.1,.66),az),ci*.42*smoothstep(.04,.26,y)); // ice cloud combed by the wind that loaded this slope
 p=d.xz/(y+.12);vec2 q=p*.034+.13;q+=(tn(q*.7+.2).rb-.5)*.05;float n=fb(q)+(tn(p*.31+.1).a-.5)*.09+(tn(p*.93+.5).a-.5)*.055,n1=fb(q+sa*.014),n2=fb(q+sa*.036),cv=smoothstep(.555,.64,n),th=smoothstep(.60,.78,n),l=clamp(.45+(n-n1)*8.+(n-n2)*5.,0.,1.);
 vec3 cc=mix(dusk,gold,l*l*(1.-th*.3)+.12)+gold*(1.-th)*cv*pow(s,3.)*.6;return mix(c,cc,cv*.9*smoothstep(.05,.2,y));}`;
const PV=`varying vec3 p;void proj(vec3 q){p=q;float L=length(q.xz);gl_Position=vec4(atan(q.x,-q.z)/${HALF},(q.y/L-(${LO}))/${(HI-LO).toFixed(3)}*2.-1.,L/24000.*2.-1.,1.);}`;
const AIR=`vec3 airCol(vec3 v,vec3 S){float s=max(dot(v,S),0.);return mix(vec3(.30,.42,.70),vec3(1.55,.90,.46),clamp(pow(s,3.)*.9+pow(s,20.)*.4,0.,1.));}`;
export async function paint(pause){
  const W=opt.pan?+opt.pan:phone?3072:4096,Hh=Math.round(W*.46/16)*16,rt=new T.WebGLRenderTarget(W,Hh,{type:T.HalfFloatType,format:T.RGBAFormat,samples:4,generateMipmaps:false});rt.texture.anisotropy=4;rt.texture.wrapS=T.ClampToEdgeWrapping;
  const sc=new T.Scene(),cm=new T.OrthographicCamera(-1,1,1,-1,0,1),un={uN:U.uN,uR:U.uR,uE:{value:er},S:{value:SUNR},D:{value:V(-.80,.36,-.48).normalize()}},add=(g,m)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;sc.add(o);return o};
  const bg=add(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:un,depthWrite:false,depthTest:false,vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 S;varying vec2 u;'+SKY+`void main(){float a=u.x*${HALF},y=(u.y*.5+.5)*${(HI-LO).toFixed(3)}+(${LO});vec3 d=normalize(vec3(sin(a),y,-cos(a)));gl_FragColor=vec4(sky(vec3(d.x,max(d.y,.002),d.z),S),1.);}`}));bg.renderOrder=-1;
  const g=new T.BufferGeometry(),n=N,P=new Float32Array(n*n*3),I=new Uint32Array((n-1)*(n-1)*6);let k=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){P[k++]=E.x+(i+.5)/n*E.w;P[k++]=h[j*n+i];P[k++]=E.z+(j+.5)/n*E.h}k=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i;I[k++]=a;I[k++]=a+n;I[k++]=a+1;I[k++]=a+1;I[k++]=a+n;I[k++]=a+n+1}g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(I,1));
  add(g,new T.ShaderMaterial({uniforms:un,side:T.DoubleSide,vertexShader:PV+'void main(){proj(position);}',fragmentShader:`varying vec3 p;uniform sampler2D uN,uR,uE;uniform vec3 S,D;
#define tx(q) texture2D(uN,q)
${AIR}
void main(){vec4 e=texture2D(uE,(p.xz-vec2(${E.x}.,${E.z}.))/vec2(${E.w}.,${E.h}.));vec3 n=normalize(vec3(-e.x,1.,-e.y));float y=p.y,L=length(p),st0=1.-n.y;vec3 bw=pow(abs(n),vec3(4.));bw/=bw.x+bw.y+bw.z;
 #define tri(q,k) (tx(p.zy*(k)*vec2(1.,.38)+(q))*bw.x+tx(p.xy*(k)*vec2(1.,.38)+(q))*bw.z+tx(p.xz*(k)+(q))*bw.y)
 vec4 a=tri(0.,.00021),b=tri(.3,.0009),c=tri(.7,.0041),d=tri(.1,.017);
 vec2 rn=texture2D(uR,vec2(p.x*.8+p.z*.6,y*.9)*.0011).xy+.75*texture2D(uR,vec2(p.x*.8+p.z*.6,y*.9)*.0047).xy;vec3 t1=normalize(vec3(-n.z,1e-4,n.x));n=normalize(n+(t1*rn.x+cross(n,t1)*rn.y)*.42);
 float cv=(e.w-.5)*2.,st=1.-n.y;
 float snow=smoothstep(.60,.46,st*.62+st0*.38+(b.r-.5)*.34+(c.r-.5)*.40+(d.g-.55)*.14+cv*.24-.02);snow*=smoothstep(-760.,-420.,y+(a.r-.5)*500.);
 float ml=y+(a.r-.5)*380.+(p.x+p.z)*.07,bd=tx(vec2(.2,ml*.0009)).r*.55+tx(vec2(.6,ml*.0041)).r*.45;
 vec3 rock=mix(vec3(.055,.058,.070),vec3(.235,.215,.195),smoothstep(.32,.68,bd))*(.30+1.05*c.r)*(.42+.72*d.g);
 vec3 wood=mix(vec3(.012,.022,.018),vec3(.035,.050,.034),d.a)*(.5+c.a);rock=mix(wood,rock,smoothstep(-640.,-380.,y+(b.r-.5)*340.+st*300.));
 vec3 col=mix(rock,vec3(.84,.87,.92)*(.80+.30*c.r),snow);col*=.55+.9*e.w;
 float nl=max(dot(n,D),0.),lt=smoothstep(.15,.85,e.z);vec3 o=col*(vec3(1.,.60,.32)*9.2*mix(nl,sqrt(nl)*.8,snow*.5)*lt+vec3(.26,.42,.86)*1.45*(.5+.5*n.y)+vec3(.55,.42,.40)*.30*(1.-n.y))/3.14159;
 vec3 v=p/L;float f=1.-exp(-pow(L/9800.,1.25)*mix(1.25,.55,smoothstep(-500.,1100.,y)));vec3 ac=airCol(v,S);o=mix(o,ac*.92,clamp(f,0.,.96));
 float fogn=tx(p.xz*.00022+.4).r*.6+tx(p.xz*.0011).r*.4,m=smoothstep(-430.,-760.,y+(fogn-.5)*620.);o=mix(o,mix(vec3(.60,.62,.76),vec3(1.65,1.0,.56),clamp(pow(max(dot(v,S),0.),2.)*1.1+.12,0.,1.)),m*.94);
 gl_FragColor=vec4(o,1.);}`}));
  // the sea of cloud that fills the valley: marched through once, with its own shadows, then only ever read back
  const G=grid2(64,48,(u,v)=>{const a=(u*2-1)*1.7,r=700*Math.pow(20,v);return[sin(a)*r,-500-r*r*1.9e-6,-cos(a)*r]});
  add(G,new T.ShaderMaterial({uniforms:{...un,n3:{value:vol()}},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:PV+'void main(){proj(position);}',fragmentShader:`precision highp sampler3D;varying vec3 p;uniform sampler2D uN;uniform sampler3D n3;uniform vec3 S;${AIR}
float top(vec2 q){return textureLod(uN,q*.000043+.21,0.).r*.62+textureLod(uN,q*.00013+.6,0.).r*.38;}
float den(vec3 q,float lo){float dp=-500.-dot(q.xz,q.xz)*1.9e-6-q.y,t=smoothstep(.30,.70,top(q.xz));vec2 a=textureLod(n3,q*vec3(.00068,.00085,.00068),0.).rg;float e=a.r*.62+textureLod(n3,q*.0023+.3,0.).r*.38;if(lo>.5)e=e*.72+textureLod(n3,q*.0079,0.).r*.28;return clamp((dp-(1.-t)*230.-(1.-e)*290.+95.)/80.,0.,1.);}
void main(){vec3 v=normalize(p),q=p;float L=length(p),st=max(16.,L*.0105),a=0.,j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0.);float s=max(dot(v,S),0.),ph=.75+1.5*pow(s,5.);q+=v*st*j;
 for(int i=0;i<52;i++){float d=den(q,1.);if(d>.01){float o=den(q+S*70.,0.)*70.+den(q+S*190.,0.)*150.+den(q+S*430.,0.)*280.,sh=exp(-o*.0058)*.86+.14*exp(-o*.0012),dp=clamp((-500.-dot(q.xz,q.xz)*1.9e-6-q.y)/560.,0.,1.),k=(1.-a)*(1.-exp(-d*st*.028));c+=k*(vec3(1.,.60,.31)*sh*ph*2.0+mix(vec3(.36,.46,.76),vec3(.085,.13,.31),smoothstep(.12,.9,dp)));a+=k;if(a>.985)break;}q+=v*st;if(q.y<-1250.)break;}
 a=max(a,smoothstep(-900.,-1250.,q.y));c/=max(a,.02);float f=1.-exp(-pow(L/10500.,1.35));gl_FragColor=vec4(mix(c,airCol(v,S)*1.02,f),min(1.,a*1.02));}`})).renderOrder=2;
  // painted in strips so the page never freezes
  R.setRenderTarget(rt);const S=phone?6:8;for(let i=0;i<S;i++){R.setScissorTest(true);R.setRenderTarget(rt);rt.scissorTest=true;rt.scissor.set(W/S*i|0,0,Math.ceil(W/S),Hh);rt.viewport.set(0,0,W,Hh);R.setRenderTarget(rt);R.autoClear=true;const tm=R.toneMapping;R.toneMapping=T.NoToneMapping;R.render(sc,cm);R.toneMapping=tm;await pause()}
  R.setScissorTest(false);R.setRenderTarget(null);sc.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose()});er.dispose();U.uPan.value=rt.texture;h=null}
function grid2(nu,nv,f){const p=new Float32Array((nu+1)*(nv+1)*3),ix=new Uint32Array(nu*nv*6);let k=0,q=0;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const c=f(i/nu,j/nv);p[k++]=c[0];p[k++]=c[1];p[k++]=c[2]}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;ix.set([a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1],q);q+=6}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();return g}
export const PANGL=`uniform sampler2D uPan;uniform mat3 uReal;${LITE}
vec3 backdrop(vec3 v,vec3 S){vec3 d=normalize(uReal*v),s=uReal*S;float a=atan(d.x,-d.z)/${HALF},y=d.y/max(length(d.xz),1e-4),t=(y-(${LO}))/${(HI-LO).toFixed(3)};vec3 l=skyLite(d,s);float k=smoothstep(1.,.62,abs(a))*smoothstep(1.,.80,t)*step(0.,-d.z+2.);if(k<=0.)return l;return mix(l,texture2D(uPan,vec2(a*.5+.5,max(t,.002))).rgb,k);}`;
export function skyDome(scene){const m=new T.Mesh(new T.SphereGeometry(10,48,32),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:'uniform vec3 uSun;varying vec3 d;'+PANGL+`void main(){vec3 v=normalize(d);float s=max(dot(v,uSun),0.);vec3 c=backdrop(v,uSun);c+=vec3(1.,.74,.44)*(smoothstep(.99975,.99990,s)*38.+pow(s,900.)*2.2);gl_FragColor=vec4(c,1.);}`}));m.frustumCulled=false;m.renderOrder=-10;scene.add(m);return m}
