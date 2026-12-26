// Renderer, light, haze, and the one patched material everything solid is made of.
import {T,V,sin,cos,abs,min,max,hypot,exp,PI,cl,mix,sm,tf,cells,noiseTex} from './math.js';
export const phone=matchMedia('(pointer:coarse)').matches,opt=Object.fromEntries(location.hash.slice(1).split('&').map(s=>s.split('=')));
export const canvas=document.getElementById('c');
export const R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=false;R.toneMapping=T.ACESFilmicToneMapping;R.outputColorSpace=T.SRGBColorSpace;
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.12,900);scene.fog=new T.Fog(0,1,2);
// real space has gravity straight down; the slope is drawn flat and the rest of the world is tilted around it
const AZ=.56,EL=.135;export const SUNR=V(-sin(AZ)*cos(EL),sin(EL),-cos(AZ)*cos(EL)),SUNC=new T.Color(1,.63,.34);
// r soft fractal, g cracks, b grain, a blobs
export const NOISE=noiseTex(phone?256:512,(u,v)=>{const wu=u+tf(u,v,4,3)*.05,wv=v+tf(v,u,4,3)*.05,c=cells((wu+1)%1,(wv+1)%1,11),q=abs(tf(wu,wv,5,5)),e=abs(tf(wv,wu,13,4));
  return[.5+tf(u,v,4,6)*.75,cl(min(.12+q*5.5,.4+e*4.5)),.5+tf(u,v,32,4)*.8,1-c[0]]});
// r,g slope of wind-carved snow, b its height, a a finer height
const rip=(u,v)=>{const w=u+tf(v,u,3,3)*.10;return(1-abs(tf(w,v,6,4))*2.4)*.5+tf(u,v,12,4)*.55};
export const DRIFT=noiseTex(256,(u,v)=>{const e=1/256,h=rip(u,v);return[(rip((u+e)%1,v)-h)*20,(rip(u,(v+e)%1)-h)*20,h,.5+tf(u,v,24,3)]});
const pathA=new Float32Array(2048*4),trailA=new Float32Array(1024*4);const lineTex=(a,n)=>{const t=new T.DataTexture(a,n,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t};
export const PATH=lineTex(pathA,2048),TRAIL=lineTex(trailA,1024);PATH.a=pathA;TRAIL.a=trailA;
export const U={uT:{value:0},uSun:{value:V()},uUp:{value:V(0,1,0)},uSunC:{value:SUNC},uN:{value:NOISE},uR:{value:DRIFT},uEye:{value:V()},uPath:{value:PATH},uTrail:{value:TRAIL},uReal:{value:new T.Matrix3()},uPan:{value:null},uDust:{value:0},uFog:{value:0},uDusk:{value:0},uShape:{value:V(12.5,1,1)},uDeck:{value:new T.Color(.70,.20,.03)},uTS:{value:0},
  uGap:{value:[0,1,2].map(()=>new T.Vector4(1e9,1e9,0,0))},uFl:{value:[0,1].map(()=>new T.Vector4(0,0,0,0))}};
export let pitch=0;export const tilt=new T.Quaternion();
export function setPitch(deg){pitch=deg*PI/180;tilt.setFromAxisAngle(V(1,0,0),pitch);U.uSun.value.copy(SUNR).applyQuaternion(tilt).normalize();U.uUp.value.set(0,1,0).applyQuaternion(tilt);const m=new T.Matrix4().makeRotationX(-pitch);U.uReal.value.setFromMatrix4(m);
  hemi.position.copy(U.uUp.value)}

/* ---------- haze ---------- */
export const HAZE=`uniform vec3 uSun,uUp;uniform sampler2D uN;uniform float uT,uDust,uFog,uDusk;
vec3 hazeCol(vec3 v){float s=max(dot(v,uSun),0.);return mix(mix(vec3(.25,.36,.60),vec3(.42,.47,.60),uFog),mix(vec3(1.30,.76,.40),vec3(.86,.72,.62),uFog*.7),clamp(pow(s,2.6)*.85+pow(s,22.)*.35,0.,1.));}
vec3 haze(vec3 c,vec3 p){vec3 d=p-cameraPosition;float L=length(d);vec3 v=d/L;
  float f=1.-exp(-pow(L*(1.+uFog*1.5)/520.,1.35)-L*uDust*.010);float g=textureLod(uN,p.xz*.006+vec2(uT*.01,uT*.004),1.).r;
  f=max(f,(1.-exp(-max(L-26.,0.)*.0065*smoothstep(.40,.72,g)))*.55*exp(-max(p.y-1.,0.)*.16)); // snow blowing low over the ground
  return mix(c,hazeCol(v),clamp(f,0.,.94));}`;
const C=T.ShaderChunk;C.fog_pars_vertex='varying vec3 vW;';C.fog_vertex='';C.fog_pars_fragment='varying vec3 vW;\n'+HAZE;C.fog_fragment='gl_FragColor.rgb=haze(gl_FragColor.rgb,vW);';
export const BEND=`uniform vec3 uEye;vec3 bend(vec3 p){vec2 d=p.xz-uEye.xz;p.y-=dot(d,d)*8.e-5;return p;}`;
const PROJ=`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition;vW=mvPosition.xyz;mvPosition=viewMatrix*vec4(bend(vW),1.);gl_Position=projectionMatrix*mvPosition;`;

/* a Lambert material with hooks: vp/vb/vt vertex code, fp/col/nor/out fragment code, sun = how it meets the light */
export function mat(p,o={}){const m=new T.MeshLambertMaterial(p);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.u||{});let v=s.vertexShader,f=s.fragmentShader;
    v=v.replace('#include <common>','#include <common>\n'+BEND+'\nvarying vec3 vWN;\n'+(o.vp||'')).replace('#include <project_vertex>',PROJ+'\n{vec3 on=objectNormal;\n#ifdef USE_INSTANCING\non=mat3(instanceMatrix)*on;\n#endif\nvWN=normalize(mat3(modelMatrix)*on);}');
    if(o.vb)v=v.replace('#include <beginnormal_vertex>',o.vb);if(o.vt)v=v.replace('#include <begin_vertex>','#include <begin_vertex>\n'+o.vt);
    if(o.fp)f=f.replace('#include <lights_lambert_pars_fragment>',()=>o.fp+'\n#include <lights_lambert_pars_fragment>');
    if(o.sun)f=f.replace('#include <lights_lambert_pars_fragment>',C.lights_lambert_pars_fragment.replace(/void RE_Direct_Lambert[\s\S]*?\n}/,()=>`void RE_Direct_Lambert(const in IncidentLight L,const in vec3 P,const in vec3 N,const in vec3 E,const in vec3 K,const in LambertMaterial m,inout ReflectedLight r){float nl=dot(N,L.direction);vec3 k=m.diffuseColor;${o.sun}}`));
    if(o.fp!==undefined||o.col||o.nor)f=f.replace('#include <common>','#include <common>\nvarying vec3 vWN;\n#define tx(p) texture2D(uN,p)\nfloat hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\n');
    if(o.col)f=f.replace('#include <map_fragment>','#include <map_fragment>\n'+o.col);if(o.nor)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+o.nor);
    if(o.cf!==undefined)f=f.replace('#include <color_fragment>',o.cf);if(o.out)f=f.replace('#include <opaque_fragment>',o.out+'\n#include <opaque_fragment>');s.vertexShader=v;s.fragmentShader=f};
  m.customProgramCacheKey=()=>JSON.stringify([o.vp,o.vb,o.vt,o.fp,o.col,o.nor,o.out,o.sun,o.cf]);return m}
// bump from a height bH, measured on screen
export const BUMP=(k='1.')=>`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),q1=cross(dy,normal),q2=cross(normal,dx);float det=dot(dx,q1);vec2 dB=vec2(dFdx(bH),dFdy(bH))*${k};dB/=1.+1.6*length(dB)/max(max(length(dx),length(dy)),1e-5);normal=normalize(abs(det)*normal-sign(det)*(dB.x*q1+dB.y*q2));}`;

/* ---------- lights ---------- */
export const hemi=new T.HemisphereLight(new T.Color(.40,.56,.98),new T.Color(.62,.60,.72),1.75),sun=new T.DirectionalLight(SUNC,10.5);
sun.castShadow=true;sun.shadow.bias=-.0007;sun.shadow.normalBias=.06;sun.shadow.radius=1.6;{const c=sun.shadow.camera;c.left=-44;c.right=44;c.top=44;c.bottom=-44;c.near=10;c.far=330}
scene.add(hemi,sun,sun.target);
// the evening moves on as you get further down the mountain: dusk 0 golden hour, 1 last light; snowfall and fog 0..1
const DAY=new T.Color(1,.63,.34),LATE=new T.Color(1,.40,.24),SKY0=new T.Color(.40,.56,.98),SKY1=new T.Color(.42,.44,1.05);
export const mood={dusk:0,snow:0,fog:0};export function setMood(d=0,snow=0,fog=0){Object.assign(mood,{dusk:d,snow,fog});SUNC.copy(DAY).lerp(LATE,d);sun.color.copy(SUNC);sun.intensity=10.5*(1-.42*d)*(1-.45*snow);hemi.color.copy(SKY0).lerp(SKY1,d);hemi.intensity=1.75*(1+.25*snow)*(1-.12*d);U.uFog.value=fog;U.uDusk.value=d}
const sr=V(),su=V(),sf=V();export function aimSun(x,y,z){ // follow the rider, moving in whole shadow texels so edges do not crawl
  const S=U.uSun.value,k=88/sun.shadow.mapSize.x;sr.crossVectors(V(0,1,0),S).normalize();su.crossVectors(S,sr);sf.set(x,y,z);const a=Math.round(sf.dot(sr)/k)*k,b=Math.round(sf.dot(su)/k)*k,c=sf.dot(S);
  sun.target.position.set(0,0,0).addScaledVector(sr,a).addScaledVector(su,b).addScaledVector(S,c);sun.position.copy(sun.target.position).addScaledVector(S,170)}
export const depthMat=(p={})=>new T.MeshDepthMaterial({...p});
setPitch(24);
