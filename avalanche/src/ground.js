// The slope: one height function, written twice (here and in the shader) and kept identical.
import {T,V,sin,cos,abs,min,max,exp,sign,cl,sm,mix,hypot,grid} from './math.js';
import {U,mat,scene,PATH,TRAIL,BUMP} from './gfx.js';
const pa=PATH.a,PN=2048;export const centre=s=>{const i=Math.floor(s),f=s-i,a=pa[((i%PN+PN)%PN)*4],b=pa[(((i+1)%PN+PN)%PN)*4];return a+(b-a)*f};
export function H(x,s){const q=x-centre(s),a=abs(q),g=q<0?-1:1,b=max(0,a-12.5),k=1+.35*sin(s*.023+g*2.1)+.22*sin(s*.061+g*.7);
  return .55*sin(s*.052+sin(x*.045+1)*1.2)+.30*sin(s*.119+x*.11+2)+.15*sin(x*.37+s*.17+sin(s*.09)*2)+17*k*(1-exp(-.40*b*b/(b+9)/16))+sm(0,9,b)*(.85*sin(x*.33+s*.21)*sin(s*.27-x*.15)+.3*sin(x*.9+s*.31)*sin(s*.7))}
export const HGL=`uniform sampler2D uPath,uTrail;
float ctr(float s){float i=floor(s);vec2 q=vec2(texelFetch(uPath,ivec2(int(mod(i,2048.)),0),0).r,texelFetch(uPath,ivec2(int(mod(i+1.,2048.)),0),0).r);return mix(q.x,q.y,s-i);}
float hgt(float x,float s,float c){float q=x-c,a=abs(q),g=q<0.?-1.:1.,b=max(0.,a-12.5),k=1.+.35*sin(s*.023+g*2.1)+.22*sin(s*.061+g*.7);
 return .55*sin(s*.052+sin(x*.045+1.)*1.2)+.30*sin(s*.119+x*.11+2.)+.15*sin(x*.37+s*.17+sin(s*.09)*2.)+17.*k*(1.-exp(-.40*b*b/(b+9.)/16.))+smoothstep(0.,9.,b)*(.85*sin(x*.33+s*.21)*sin(s*.27-x*.15)+.3*sin(x*.9+s*.31)*sin(s*.7));}`;
// ragged edge of a crack, shared by the snow that ends there and the ice wall below
export const jag=(x,e)=>.36*sin(x*.9+e)+.17*sin(x*2.3+e*1.7)+.07*sin(x*5.7+e*3.1),lens=(x,x0)=>Math.sqrt(max(0,1-Math.pow(cl(abs(x-x0)/19),4)));
const CRACK=`uniform vec4 uGap[3];float jag(float x,float e){return .36*sin(x*.9+e)+.17*sin(x*2.3+e*1.7)+.07*sin(x*5.7+e*3.1);}
// metres outside the nearest crack, negative inside it
float crack(vec2 p){float s=-p.y,d=1e3;for(int i=0;i<3;i++){vec4 g=uGap[i];float l=sqrt(max(0.,1.-pow(min(abs(p.x-g.z)/19.,1.),4.))),m=(g.x+g.y)*.5,w=(g.y-g.x)*.5*l,a=m-w+jag(p.x,g.w)*l,b=m+w+jag(p.x,g.w+4.)*l;d=min(d,l<=.01?1e3:max(a-s,s-b));}return d;}`;
export const SPARK=`// loose crystals: each cell holds one tiny mirror, and the cells grow with distance so they stay about a pixel wide
float glint(vec2 p,vec3 h,float px){float l=log2(max(px*1.15,.006)/.006),a=floor(l),r=0.;for(int i=0;i<2;i++){float c=.006*exp2(a+float(i));vec2 q=p/c,id=floor(q),f=fract(q)-.5;float u=hh(id+float(i)*17.3),v=hh(id.yx+41.7),w=hh(id+vec2(7.1,93.4));
  vec3 n=normalize(vec3((u-.5)*1.7,1.,(v-.5)*1.7));float g=smoothstep(.9965,.9995,dot(n,h))*smoothstep(.55,.15,length(f+(vec2(w,u)-.5)*.5));r+=g*(i==0?1.-fract(l):fract(l));}return r;}`;
// snow takes light a little way in: a soft terminator, warm where the sun just grazes, and a sheen towards the sun
export const SNOWSUN=`float w=saturate(nl*.86+.14);w*=w*.35+.65;vec3 hv=normalize(L.direction+E);float sh=pow(saturate(dot(N,hv)),22.)*.30+pow(1.-saturate(dot(N,E)),4.)*pow(saturate(dot(-E,L.direction)),3.)*.55;r.directDiffuse+=L.color*(w*mix(vec3(1.),vec3(1.10,.94,.88),smoothstep(.45,.0,nl))*BRDF_Lambert(k)+sh*.12*saturate(nl*4.+.2));`;
export const SNOW=mat({color:0xffffff},{u:{},vp:HGL+'varying float vC;varying vec2 vS;',
 vb:`float gs=-(position.z+uEye.z),gx=position.x+uEye.x,ge=max(.18,abs(position.z)*.012),gc=ctr(gs),gh=hgt(gx,gs,gc);vec3 objectNormal=normalize(vec3(gh-hgt(gx+ge,gs,gc),ge,hgt(gx,gs+ge,ctr(gs+ge))-gh));vC=gx-gc;vS=vec2(gx,-gs);`,
 vt:'transformed=vec3(gx,gh,-gs);',sun:SNOWSUN,
 fp:`uniform sampler2D uR,uTrail;uniform vec4 uFl[2];uniform float uTS;varying float vC;varying vec2 vS;${CRACK}${SPARK}float gl,cr,tr,tb;`,
 col:`cr=crack(vS);if(cr<0.)discard;vec2 p=vS;float px=max(length(dFdx(vW)),length(dFdy(vW)))*.6,dist=length(vW-cameraPosition);
 vec2 wd=vec2(.93,-.37),wp=vec2(.37,.93);vec2 q=vec2(dot(p,wd),dot(p,wp));
 vec4 a=texture2D(uR,q*vec2(.021,.058)),b=texture2D(uR,q*vec2(.083,.19)+a.b*.05),c=texture2D(uR,p*.62),n1=tx(p*.017),n2=tx(p*.11);
 vec2 sl=(wd*a.x+wp*a.y*2.4)*.30+(wd*b.x+wp*b.y*2.)*.17*smoothstep(.30,.62,n1.r)+c.xy*.10/(1.+dist*.05);
 // the track the board has cut
 tr=0.;tb=0.;{float s=-p.y;if(s<uTS&&s>uTS-120.){float i=floor(s*8.),f=s*8.-i;vec4 t=mix(texelFetch(uTrail,ivec2(int(mod(i,1024.)),0),0),texelFetch(uTrail,ivec2(int(mod(i+1.,1024.)),0),0),f);if(t.y>.01){float d=(p.x-t.x+(n2.b-.5)*.05)/t.y,e=abs(d);tr=smoothstep(1.,.72,e)*t.z;tb=smoothstep(1.,1.25,e)*smoothstep(2.1,1.3,e)*t.z;sl.x+=sign(d)*(smoothstep(.55,.9,e)*smoothstep(1.1,.95,e)*1.5-smoothstep(1.3,1.6,e)*smoothstep(2.2,1.7,e)*.8)*t.z;sl+=(texture2D(uR,p*3.1).xy)*.35*max(tr,tb);}}}
 gl=1.;float hv=b.b*.5+c.b*.3+.3;vec3 col=mix(vec3(.80,.845,.91),vec3(.92,.925,.93),smoothstep(.2,.8,hv))*(.94+.12*n1.r);
 col*=1.-.24*tr;col*=mix(vec3(.45,.62,.84),vec3(1.),smoothstep(-.05,.55,cr));sl.y+=smoothstep(.9,.0,cr)*.0;
 // spindrift: thin sheets of snow streaming over the surface
 float st=texture2D(uN,vec2(q.x*.011-uT*.42,q.y*.15+a.b*.10)).r*.6+texture2D(uN,vec2(q.x*.027-uT*.95,q.y*.41+n1.r*.2)).b*.4;st=smoothstep(.50,.72,st)*smoothstep(.35,.65,tx(p*.006+vec2(-uT*.03,0.)).r+.08);
 diffuseColor.rgb=mix(col,vec3(.96),st*.5);sl*=1.-st*.75;gl=1.-st*.6;`,
 nor:`{vec3 wn=normalize(vWN);wn=normalize(wn+vec3(-sl.x,0.,-sl.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`,
 out:`{vec3 E=normalize(cameraPosition-vW),h=normalize(E+uSun);float lit=reflectedLight.directDiffuse.r/max(diffuseColor.r*3.,.01);
 outgoingLight+=vec3(1.,.80,.58)*glint(vS,normalize(h+vec3(0.,.0,0.)),px)*gl*smoothstep(.12,.7,lit)*26.;outgoingLight+=vec3(1.,.72,.46)*st*lit*.55;
 for(int i=0;i<2;i++){vec3 d=uFl[i].xyz-vW;float r2=dot(d,d);outgoingLight+=diffuseColor.rgb*vec3(.10,1.,.42)*uFl[i].w*(saturate(d.y/sqrt(r2)*.8+.35))/(r2+.7)*(1.+.35*(a.b-.5));}}`});
export const ground=(()=>{const nu=150,nv=250,g=grid(nu,nv,(u,v)=>{const a=(u*2-1),x=sign(a)*(abs(a)*26+Math.pow(abs(a),3.2)*96),t=v*1.0,z=22-(t*46+Math.pow(t,3.1)*430);return[x*(1+max(0,-z)*.0032),0,z]},true);
  const m=new T.Mesh(g,SNOW);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;scene.add(m);return m})();
export function writePath(s,x){const i=((s%PN)+PN)%PN;pa[i*4]=x;PATH.needsUpdate=true}
const ta=TRAIL.a;let lastT=-1;export const clearTrail=()=>{ta.fill(0);lastT=-1;TRAIL.needsUpdate=true};
export function writeTrail(s,x,w,d){const j=Math.floor(s*8);if(lastT<0||j-lastT>200)lastT=j-1;const px=ta[((lastT%1024+1024)%1024)*4]||x;for(let k=lastT+1;k<=j;k++){const f=(k-lastT)/(j-lastT),i=((k%1024)+1024)%1024*4;ta[i]=px+(x-px)*f;ta[i+1]=w;ta[i+2]=d}if(j>lastT){lastT=j;TRAIL.needsUpdate=true}U.uTS.value=j/8}
