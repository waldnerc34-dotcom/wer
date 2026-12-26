// Bedded rock with real ledges, broken corners and a thick cap of snow.
import {T,V,sin,cos,abs,min,max,cl,sm,mix,n2,rnd,floor} from './math.js';
import {mat,BUMP} from './gfx.js';
export function rock(sd,det=13,o={}){const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,n=p.count,pl=[],q=V();
  for(let i=0;i<12;i++){const a=i*2.4+sd,y=1-2*(i+.5)/12;pl.push([V(cos(a)*Math.sqrt(1-y*y),y*.8,sin(a)*Math.sqrt(1-y*y)).normalize(),.60+.32*abs(n2(i*3.7+sd,sd*1.9))*1.8])}
  const dip=V(sin(sd)*.22,1,cos(sd*1.7)*.22).normalize(),pos=new Float32Array(n*3),beds=o.beds||7;
  const at=v=>{let r=9;for(const[d,k]of pl){const c=v.dot(d);if(c>.05)r=min(r,k/c)}r=min(r,1.25);q.copy(v).multiplyScalar(r);const h=q.dot(dip)*beds+n2(q.x*1.7+sd,q.z*1.7)*.5,i=floor(h),f=h-i,j=n2(i*5.3+sd,i*2.1)*.13+n2(i*9.1,sd)*.05,j2=n2((i+1)*5.3+sd,(i+1)*2.1)*.13+n2((i+1)*9.1,sd)*.05,led=mix(j,j2,sm(.80,1,f))-.05*sm(.14,0,f);
    const jn=abs(n2(q.x*2.3+q.z*1.9+sd,i*1.3+sd))*1.6;q.multiplyScalar(1+led*(1-.6*abs(v.y))-.07*sm(.16,0,jn)+n2(q.x*4+sd,q.y*4+q.z*3)*.05+n2(q.x*11,q.y*11+q.z*9+sd)*.009);return q};
  const N=V(),a=V(),b=V(),c=V(),t1=V(),t2=V(),v=V();
  for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).normalize();c.copy(at(v));t1.crossVectors(v,abs(v.y)<.9?V(0,1,0):V(1,0,0)).normalize();t2.crossVectors(v,t1);const e=.15;a.copy(at(q.copy(v).addScaledVector(t1,e).normalize().clone())).sub(c);b.copy(at(q.copy(v).addScaledVector(t2,e).normalize().clone())).sub(c);N.crossVectors(a,b).normalize();if(N.dot(v)<0)N.negate();
    const k=sm(.42,.92,N.y+n2(c.x*2.1+sd,c.z*2.1)*.14)*sm(-.5,.1,c.y);c.y+=k*(o.cap??.13)*(1+.4*n2(c.x*1.3,c.z*1.3+sd));c.toArray(pos,i*3)}
  p.array.set(pos);p.needsUpdate=true;
  // weld for smooth shading
  const key=new Map,ix=[],P=[];for(let i=0;i<n;i++){const k=(pos[i*3]*2e3|0)+'_'+(pos[i*3+1]*2e3|0)+'_'+(pos[i*3+2]*2e3|0);let j=key.get(k);if(j===undefined){j=P.length/3;P.push(pos[i*3],pos[i*3+1],pos[i*3+2]);key.set(k,j)}ix.push(j)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(P,3));G.setIndex(ix);G.computeVertexNormals();G.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(P.length).fill(1),3));return G}
export const ROCK=mat({color:0xffffff},{fp:'float bH,sno;',
 col:`{vec3 n=normalize(vWN),U0=uUp;float hu=dot(vW,U0),up=dot(n,U0);vec3 bw=pow(abs(n),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 w=vW;
 vec4 r1=tx(w.zy*vec2(.16,.10))*bw.x+tx(w.xy*vec2(.16,.10))*bw.z+tx(w.xz*.16)*bw.y,r2=tx(w.zy*vec2(.71,.50))*bw.x+tx(w.xy*vec2(.71,.50))*bw.z+tx(w.xz*.71)*bw.y;float sx=w.x+w.z*.6,fw=1./(1.+length(fwidth(vW))*70.);
 float ly=hu+(tx(vec2(sx*.02,.7)).r-.5)*1.2+w.x*.10+(r1.r-.5)*.22,fy=1./(1.+fwidth(ly)*6.),s1=tx(vec2(sx*.010,ly*.21)).r,s2=tx(vec2(sx*.03+.4,ly*.93)).r,s3=tx(vec2(sx*.05,ly*3.1)).b;
 vec3 lay=mix(vec3(.040,.046,.060),vec3(.33,.305,.28),smoothstep(.36,.64,s1*.45+s2*.55));lay=mix(lay,vec3(.24,.155,.085),smoothstep(.56,.76,tx(vec2(sx*.011+.3,ly*.13)).r)*.75);
 float bed=(1.-smoothstep(0.,.07,abs(s2-.5)))*fy,crk=(1.-smoothstep(.10,.26,r1.g))*.8+(1.-smoothstep(.10,.3,tx(vec2(sx*.31,hu*.06)).g))*.6;
 vec3 c=lay*(.52+.60*r1.g*(.55+.45*r2.g))*(.84+.32*s3*fy);c*=1.-.5*bed*smoothstep(.3,.7,r2.b);c*=1.-.6*clamp(crk,0.,1.)*fw;float sk=tx(vec2(sx*.33,hu*.018)).r;c*=mix(vec3(1.),vec3(.42,.46,.52),smoothstep(.50,.66,sk)*.8); // meltwater streaks
 float ln=smoothstep(.62,.86,tx(w.xy*.9+w.z*.6).a+r2.r*.3);c=mix(c,vec3(.20,.20,.13),ln*.35*(1.-smoothstep(.5,.9,-up)));
 sno=smoothstep(.52,.66,up+(r2.r-.5)*.30+(r1.r-.5)*.34);sno=max(sno,smoothstep(.60,.80,r2.b+up*.5-.05)*.45*smoothstep(-.1,.4,up)*step(.0,bed+.5));
 bH=(r1.g*.040+r2.g*.016+s2*.085*fy-crk*.02)*fw*(1.-sno)+r2.r*.006*sno*fw;diffuseColor.rgb=mix(c,vec3(.87,.90,.95),sno);}`,nor:BUMP(),
 sun:'float w=mix(saturate(nl),saturate(nl*.84+.16),sno);r.directDiffuse+=L.color*w*BRDF_Lambert(k);'});
// broken-off slab ice for the crack walls
export const ICE=mat({vertexColors:true,side:T.DoubleSide},{cf:'',fp:'float bH;',col:`{float d=vColor.r;vec4 a=tx(vec2(vW.x*.13,vW.y*.42)),b=tx(vec2(vW.x*.6,vW.y*1.7));float l=smoothstep(.42,.58,tx(vec2(vW.x*.01,vW.y*.9)).r);bH=(a.g*.07+b.g*.012)/(1.+length(fwidth(vW))*50.);vec3 c=mix(vec3(.72,.86,.96),vec3(.05,.24,.44),smoothstep(0.,.55,d));c=mix(c,vec3(.004,.018,.045),smoothstep(.40,1.,d));diffuseColor.rgb=c*(.55+.6*a.r+.25*b.g)*(.86+.22*l);}`,nor:BUMP(),out:'outgoingLight+=vec3(.04,.22,.42)*smoothstep(.75,.0,vColor.r)*.55;'});
