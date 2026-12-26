// The camera: bloom, light shafts, half-size powder, speed blur, frost on the lens, ACES.
import {T,V,min,max,abs} from './math.js';
import {R,cam,scene,U,sun} from './gfx.js';
import {soft,DEPTH,NF,puffMat} from './fx.js';
const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.PlaneGeometry(2,2));q.frustumCulled=false;s.add(q);
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(un,f)=>new T.ShaderMaterial({uniforms:un,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:'varying vec2 u;'+f}),v=x=>({value:x}),v2=()=>v(new T.Vector2);
const rt=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});let main,W=4,Hh=4,Q={};
const b=[rt(),rt(),rt(),rt()],y=[rt(),rt()],pf=rt(),g=[rt(),rt()];
const LIN='uniform highp sampler2D z;uniform vec2 nf;float lz(vec2 q){float d=textureLod(z,q,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
const J='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
const pick=M({a:v(null),p:v(pf.texture),d:v2()},'uniform sampler2D a,p;uniform vec2 d;void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 q=texture2D(a,u+(vec2(i&1,i>>1)-.5)*d).rgb;float m=max(q.r,max(q.g,q.b));s+=q*max(m-1.9,0.)/max(m,.01);}vec4 k=texture2D(p,u);s=min(s*.25,vec3(7.))*(1.-k.a);gl_FragColor=vec4(s,1.);}');
const blur=M({a:v(null),d:v2()},'uniform sampler2D a;uniform vec2 d;void main(){vec4 s=texture2D(a,u)*.204;s+=(texture2D(a,u+d*1.41)+texture2D(a,u-d*1.41))*.304;s+=(texture2D(a,u+d*3.29)+texture2D(a,u-d*3.29))*.094;gl_FragColor=s;}');
// shafts between the trees: march the air against the shadow map
const beam=M({uS:v(null),uSM:v(new T.Matrix4()),uIV:v(new T.Matrix4()),uC:v(V()),z:DEPTH,nf:NF,uN:U.uN,uSun:U.uSun,uT:U.uT,uDust:U.uDust},J+`uniform highp sampler2D z;uniform highp sampler2DShadow uS;uniform mat4 uSM,uIV;uniform vec3 uC,uSun;uniform sampler2D uN;uniform float uT,uDust;
 void main(){vec4 w=uIV*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);vec3 p=w.xyz/w.w-uC;float L=length(p);vec3 v=p/L;float e=min(L,74.),s0=2.5,dt=max(e-s0,0.)/18.,S=0.,A=0.,j=ign(gl_FragCoord.xy);
  for(int i=0;i<18;i++){float t=s0+(float(i)+j)*dt;vec3 q=uC+v*t;float n=textureLod(uN,q.xz*.021+vec2(uT*.05,q.y*.03),0.).r,g=exp(-max(q.y+1.,0.)/7.)*(.35+1.6*smoothstep(.38,.68,n));vec4 c=uSM*vec4(q,1.);float l=1.;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)l=texture(uS,vec3(c.xy,c.z-.0015));S+=g*l;A+=g;}
  S*=dt;A*=dt;float m=dot(v,uSun)*.5+.5,k=.0065*(1.+uDust*2.5);gl_FragColor=vec4(vec3(1.,.62,.33)*S*k*(.10+2.3*pow(m,5.))+vec3(.24,.36,.60)*A*k*.16,1.-exp(-A*k*.55));}`);
const blurZ=M({a:v(null),z:DEPTH,nf:NF,d:v2()},LIN+'uniform sampler2D a;uniform vec2 d;void main(){float o=lz(u),w=.0;vec4 s=vec4(0.);for(int i=-3;i<4;i++){vec2 q=u+d*float(i);float k=exp(-float(i*i)*.16)*exp(-abs(lz(q)-o)/(o*.08+.08));s+=texture2D(a,q)*k;w+=k;}gl_FragColor=s/w;}');
// god rays: what the sun gets past ridges, trees and powder, smeared outwards from it
const ray0=M({a:v(null),p:v(pf.texture),z:DEPTH,uP:v2(),as:v(1)},'uniform sampler2D a,p;uniform highp sampler2D z;uniform vec2 uP;uniform float as;void main(){float sky=step(.99999,texture2D(z,u).r);vec3 c=texture2D(a,u).rgb;vec4 k=texture2D(p,u);c=c*sky*(1.-k.a)+k.rgb*.55;vec2 d=(u-uP)*vec2(as,1.);float f=exp(-dot(d,d)*7.);gl_FragColor=vec4(min(max(c-.55,0.),vec3(5.))*f,1.);}');
const ray1=M({a:v(null),uP:v2(),k:v(.3)},J+'uniform sampler2D a;uniform vec2 uP;uniform float k;void main(){vec2 d=(uP-u)*k/10.;vec3 s=vec3(0.);float w=1.,t=0.,j=ign(gl_FragCoord.xy);for(int i=0;i<10;i++){s+=texture2D(a,u+d*(float(i)+j)).rgb*w;t+=w;w*=.93;}gl_FragColor=vec4(s/t,1.);}');
const fin=M({a:v(null),p:v(pf.texture),b:v(b[0].texture),c:v(b[2].texture),y:v(y[0].texture),g:v(g[0].texture),z:DEPTH,nf:NF,d:v2(),uN:U.uN,uT:U.uT,spd:v(0),cen:v(new T.Vector2(.5,.55)),white:v(0),frost:v(0),shaft:v(1),rays:v(0),tone:v(0),as:v(1),desat:v(0),uDusk:U.uDusk,uFog:U.uFog},LIN+J+`uniform float uDusk,uFog;uniform sampler2D a,p,b,c,y,g,uN;uniform vec2 d,cen;uniform float spd,white,frost,shaft,rays,uT,as,desat;
 vec3 tm(vec3 k){return k/(1.+k);}
 void main(){vec2 r=u-cen;float e=smoothstep(.16,.75,length(r*vec2(as,1.)/max(as,1.)));vec3 k;
  if(spd*e>.002){float j=ign(gl_FragCoord.xy)-.5;k=vec3(0.);for(int i=0;i<7;i++)k+=texture2D(a,u-r*spd*e*((float(i)+j)/6.-.5)).rgb;k/=7.;}
  else{k=tm(texture2D(a,u).rgb);vec3 o=vec3(0.),lo=k,hi=k;for(int i=0;i<4;i++){vec2 w=i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.);vec3 q=tm(texture2D(a,u+w*d).rgb);o+=q;lo=min(lo,q);hi=max(hi,q);}k=clamp(k+(k-o*.25)*.8,lo*.88,min(hi*1.08+.004,vec3(.99)));k=k/(1.-k);}
  if(shaft>.0){vec2 ys=vec2(textureSize(y,0)),yf=fract(u*ys-.5),yb=(floor(u*ys-.5)+.5)/ys;float o0=lz(u),yw=1e-5;vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 j=vec2(i&1,i>>1),q=yb+j/ys;vec2 bl=mix(1.-yf,yf,j);float w=(bl.x*bl.y+.002)*exp(-min(abs(lz(q)-o0)/(o0*.06+.05),9.));s+=textureLod(y,q,0.)*w;yw+=w;}s/=yw;k=k*(1.-s.a)+s.rgb;}
  vec4 m=texture2D(p,u);k=k*(1.-m.a)+m.rgb;k+=texture2D(b,u).rgb*.42+texture2D(c,u).rgb*.50+texture2D(g,u).rgb*rays*vec3(1.,.80,.58);
  // frost creeping in from the edges of the lens, and the white-out
  vec4 n=texture2D(uN,u*vec2(as,1.)*1.7),n2=texture2D(uN,u*vec2(as,1.)*6.1+n.r*.1);float ed=length((u-.5)*vec2(1.05,1.15)),fr=smoothstep(.86-frost*.40,1.12-frost*.26,ed+(n.r-.5)*.34+(n2.r-.5)*.16)*frost;k=mix(k,vec3(.80,.84,.95)*(.72+.5*n2.r),fr*.75);
  k=mix(k,vec3(1.15,1.08,1.02)*(.82+.35*n.r),clamp(white*(1.+(n.a-.5)*.8*(1.-white)),0.,1.));
  // the day running out: rose in the light, violet in the shade; whatever burns green is left alone
  float l=dot(k,vec3(.2126,.7152,.0722)),gr=smoothstep(.04,.35,k.g-max(k.r,k.b));k=mix(k,k*mix(vec3(.34,.40,.86),vec3(.98,.55,.56),smoothstep(.02,1.0,l)),uDusk*.86*(1.-gr));
  l=dot(k,vec3(.2126,.7152,.0722));k=mix(k,vec3(l)*vec3(.90,.97,1.08),uFog*.34*(1.-gr));k=mix(vec3(l),k,1.12-desat);k=.22*pow(max(k,0.)/.22,vec3(1.15));l=dot(k,vec3(.2126,.7152,.0722));k*=mix(vec3(.84,.95,1.18),vec3(1.06,1.,.92),smoothstep(.015,.6,l));vec2 q=u-.5;k*=1.-dot(q,q)*.62;
  gl_FragColor=vec4(k,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;}`);
fin.toneMapped=true;R.toneMappingExposure=.50;export const look=fin.uniforms;
export function size(w,h,quality){Q=quality;W=w;Hh=h;if(main){main.dispose();main.depthTexture.dispose()}main=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:Q.aa});main.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
  const w4=max(2,w>>2),h4=max(2,h>>2);b[0].setSize(w4,h4);b[1].setSize(w4,h4);b[2].setSize(max(1,w4>>2),max(1,h4>>2));b[3].setSize(max(1,w4>>2),max(1,h4>>2));g.forEach(t=>t.setSize(w4,h4));y.forEach(t=>t.setSize(max(2,w/3|0),max(2,h/3|0)));const k=Q.soft;pf.setSize(max(2,w*k|0),max(2,h*k|0));puffMat.uniforms.uRes.value.set(pf.width,pf.height);
  DEPTH.value=main.depthTexture;fin.uniforms.a.value=pick.uniforms.a.value=ray0.uniforms.a.value=main.texture;pick.uniforms.d.value.set(2/w,2/h);fin.uniforms.d.value.set(1/w,1/h);fin.uniforms.as.value=ray0.uniforms.as.value=w/h}
const run=(m,t)=>{q.material=m;R.setRenderTarget(t);R.render(s,c)},sp=V(),fw=V(),bl=(a,d,x,yy,m=blur)=>{m.uniforms.a.value=a.texture;m.uniforms.d.value.set(x/a.width,yy/a.height);run(m,d)};
export function draw(){R.info.reset();NF.value.set(cam.near,cam.far);R.setRenderTarget(main);R.setClearColor(0,1);R.clear();R.render(scene,cam);R.setRenderTarget(pf);R.setClearColor(0,0);R.clear();R.render(soft,cam);
  run(pick,b[0]);bl(b[0],b[1],1,0);bl(b[1],b[0],0,1);bl(b[0],b[3],1,0);bl(b[3],b[2],0,1);bl(b[2],b[3],1,0);bl(b[3],b[2],0,1);
  fin.uniforms.shaft.value=0;if(Q.shafts&&sun.shadow.map){const m=beam.uniforms;m.uS.value=sun.shadow.map.depthTexture;m.uSM.value.copy(sun.shadow.matrix);m.uIV.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);m.uC.value.copy(cam.position);run(beam,y[0]);bl(y[0],y[1],1,0,blurZ);bl(y[1],y[0],0,1,blurZ);fin.uniforms.shaft.value=1}
  cam.getWorldDirection(fw);const f=fw.dot(U.uSun.value);let k=0;if(f>.05){sp.copy(cam.position).addScaledVector(U.uSun.value,300).project(cam);const o=max(abs(sp.x),abs(sp.y));k=max(0,1-max(0,o-1)/.9);const x=sp.x*.5+.5,yy=sp.y*.5+.5;for(const m of[ray0,ray1])m.uniforms.uP.value.set(x,yy)}fin.uniforms.rays.value=k*.95;
  if(k>0){run(ray0,g[0]);ray1.uniforms.k.value=.22;ray1.uniforms.a.value=g[0].texture;run(ray1,g[1]);ray1.uniforms.k.value=.55;ray1.uniforms.a.value=g[1].texture;run(ray1,g[0])}
  fin.uniforms.spd.value=Q.blur?look.spdT||0:0;run(fin,null)}
