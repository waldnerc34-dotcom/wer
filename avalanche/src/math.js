import * as T from 'three';
export {T};
export const {sin,cos,abs,min,max,hypot,exp,PI,sqrt,floor,sign,atan2}=Math;
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let seed=7;export const reseed=s=>{seed=s>>>0},rnd=(a=0,b=1)=>{seed=seed*1664525+1013904223>>>0;return a+(b-a)*seed/4294967296};
const PM=new Uint8Array(512),GX=[],GY=[];
{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=rnd(0,i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PM[i]=p[i&255];for(let i=0;i<256;i++){GX.push(cos(i*2.399));GY.push(sin(i*2.399))}}
export function n2(x,y,per=256){const X=floor(x),Y=floor(y),u=x-X,v=y-Y,w=n=>((n%per)+per)%per,x0=w(X),x1=w(X+1),y0=w(Y),y1=w(Y+1);
  const a=PM[PM[x0]+y0],b=PM[PM[x1]+y0],c=PM[PM[x0]+y1],d=PM[PM[x1]+y1],s=u*u*u*(u*(u*6-15)+10),t=v*v*v*(v*(v*6-15)+10);
  return 1.5*mix(mix(GX[a]*u+GY[a]*v,GX[b]*(u-1)+GY[b]*v,s),mix(GX[c]*u+GY[c]*(v-1),GX[d]*(u-1)+GY[d]*(v-1),s),t)}
export const fbm=(x,y,o)=>{let s=0,a=.5;for(;o--;a*=.5,x=x*2.03+17.1,y=y*2.03+9.2)s+=a*n2(x,y);return s};
export const ridge=(x,y,o)=>{let s=0,a=.55,w=1;for(;o--;a*=.48,x=x*2.07+31.7,y=y*2.07+11.3){let n=1-abs(n2(x,y));n*=n*w;w=cl(n*1.7);s+=a*n}return s};
export const tf=(u,v,p,o)=>{let s=0,a=.5;for(;o--;a*=.52,p*=2)s+=a*n2(u*p+p*.37,v*p+p*.71,p);return s};
export function noiseTex(S,f,type=T.HalfFloatType){const a=new Uint16Array(S*S*4);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const c=f(i/S,j/S);for(let k=0;k<4;k++)a[(j*S+i)*4+k]=T.DataUtils.toHalfFloat(c[k])}
  const t=new T.DataTexture(a,S,S,T.RGBAFormat,type);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const cellP=[];for(let i=0;i<1024;i++)cellP.push(rnd(),rnd());
export const cells=(u,v,p)=>{const x=u*p,y=v*p,X=floor(x),Y=floor(y);let a=9,b=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const c=(((Y+j+p)%p)*p+(X+i+p)%p)%1024,d=hypot(X+i+cellP[c*2]-x,Y+j+cellP[c*2+1]-y);if(d<a){b=a;a=d}else if(d<b)b=d}return[a,b-a]};
export function grid(nu,nv,f,flip){const p=new Float32Array((nu+1)*(nv+1)*3),ix=new Uint32Array(nu*nv*6);let k=0,q=0;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const c=f(i/nu,j/nv);p[k++]=c[0];p[k++]=c[1];p[k++]=c[2]}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.set(flip?[a,b,c,b,d,c]:[a,c,b,b,c,d],q);q+=6}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();return g}
// a small mesh builder
export class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[]}
  v(p,n,c,u=0,w=-1){this.p.push(...p);this.n.push(...n);this.c.push(...c);this.u.push(u,w);return this.p.length/3-1}
  t(...a){this.i.push(...a)}
  add(g){const b=this.p.length/3;for(const k of['p','n','c','u'])for(const v of g[k])this[k].push(v);for(const i of g.i)this.i.push(i+b);return this}
  done(norm){const g=new T.BufferGeometry(),f=(k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('uv',this.u,2);g.setIndex(this.i);if(norm)g.computeVertexNormals();return g}}
