/* GLSL sources for the hall and the particle swirl (ported unchanged from the single-file build). */
export const SHADERS={
  quadvs:`
attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}
`,
  common:`
precision highp float;
uniform vec2 R;
uniform vec3 RO,TA;uniform float FOC;
const vec3 LA=vec3(11.75,60.,30.);const vec3 LB=vec3(6.,0.,-7.5);   /* shaft: an opening above and in front of the camera (never in frame) -> floor */
const vec3 LSRC=vec3(8.3,24.,7.5);
void cam(out vec3 fw,out vec3 rt,out vec3 up){fw=normalize(TA-RO);rt=normalize(cross(fw,vec3(0,1,0)));up=cross(rt,fw);}
vec3 LD(){return normalize(LB-LA);}
float beam(vec3 p){vec3 d=LD();float L=length(LB-LA),t=dot(p-LA,d);vec3 c=LA+d*t;
  float rad=mix(1.9,4.6,clamp(t/L,0.,1.));float x=length(p-c)/rad;return (smoothstep(1.,.62,x)*.75+smoothstep(.6,.1,x)*.25)*smoothstep(-2.,8.,t);}
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
vec3 pal(float h){h=fract(h)*4.;vec3 a=vec3(.56,.80,.74),b=vec3(.60,.78,.88),c=vec3(.72,.70,.90),d=vec3(.86,.70,.80);
  vec3 k=h<1.?mix(a,b,smoothstep(0.,1.,h)):h<2.?mix(b,c,smoothstep(1.,2.,h)):h<3.?mix(c,d,smoothstep(2.,3.,h)):mix(d,a,smoothstep(3.,4.,h));return k;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
`,
  envfs:`
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
const vec3 GATE=vec3(2.,4.,-52.);
const vec3 POOL=vec3(6.,.35,-7.5);
float scene(vec3 p,out float m){
  vec3 q;float d,a;m=1.;
  /* leaning monolith, left, with shallow horizontal grooves */
  q=p-vec3(-13.5,11.,-11.);q.xy=rot(.38)*q.xy;a=box(q,vec3(3.,18.,3.4));
  vec3 g=q;g.y=mod(q.y+.5,2.6)-1.3;a=max(a,-max(box(g,vec3(3.4,.05,3.8)),-box(q,vec3(2.88,18.,3.28))));d=a;
  /* tall slab behind it, with a lit slit */
  q=p-vec3(-7.5,15.,-23.);q.xy=rot(.06)*q.xy;a=box(q,vec3(1.6,17.,1.8));a=max(a,-box(q-vec3(0.,2.,1.8),vec3(.16,12.,.4)));d=min(d,a);
  /* colonnade receding on the left */
  q=p-vec3(-6.,0.,-34.);float cz=clamp(floor(q.z/7.+.5),-2.,2.);q.z-=cz*7.;d=min(d,box(q-vec3(0.,10.,0.),vec3(.45,10.,.45)));
  /* foreground wedges, left */
  q=p-vec3(-10.5,1.,-1.);q.xy=rot(-.52)*q.xy;q.xz=rot(.28)*q.xz;d=min(d,box(q,vec3(3.9,2.7,2.9)));
  q=p-vec3(-5.8,.55,-4.);q.xy=rot(-.40)*q.xy;q.xz=rot(-.22)*q.xz;d=min(d,box(q,vec3(2.6,1.5,2.2)));
  q=p-vec3(-3.,.15,-6.6);q.xy=rot(-.30)*q.xy;d=min(d,box(q,vec3(1.4,.8,1.1)));
  /* giant pillar, right, with recessed panels */
  q=p-vec3(14.5,26.,-13.);a=box(q,vec3(4.,28.,4.2));vec3 pq=q;pq.y=mod(q.y,5.)-2.5;a=max(a,-box(pq-vec3(0.,0.,4.2),vec3(2.8,2.,.22)));d=min(d,a);
  d=min(d,box(p-vec3(9.2,3.,-8.),vec3(1.3,3.,1.4)));                                   /* block before it */
  d=min(d,box(p-vec3(3.6,21.,-36.),vec3(2.2,23.,2.4)));                                 /* mid tower framing the gap */
  /* plinth steps under the shaft */
  q=p-vec3(1.,0.,-17.);d=min(d,box(q-vec3(0.,.25,0.),vec3(7.,.25,3.2)));d=min(d,box(q-vec3(0.,.75,-.6),vec3(5.5,.25,2.6)));d=min(d,box(q-vec3(0.,1.25,-1.2),vec3(4.,.25,2.)));
  /* low back wall with a gate opening */
  d=min(d,box(p-vec3(-18.,8.,-50.),vec3(17.,8.,1.5)));d=min(d,box(p-vec3(23.,8.,-50.),vec3(17.,8.,1.5)));
  /* distant tower rows */
  q=p-vec3(0.,0.,-68.);float id=clamp(floor(q.x/8.+.5),-9.,9.);q.x-=id*8.;float hh=9.+h11(id)*38.,ww=1.4+h11(id+7.)*2.2;
  q.z-=(h11(id+3.)-.5)*12.;q.xy=rot((h11(id+11.)-.5)*.12)*q.xy;d=min(d,box(q-vec3(0.,hh,0.),vec3(ww,hh,ww*1.2)));
  q=p-vec3(4.,0.,-104.);id=clamp(floor(q.x/13.+.5),-7.,7.);q.x-=id*13.;hh=22.+h11(id+20.)*52.;ww=2.5+h11(id+27.)*3.;d=min(d,box(q-vec3(0.,hh,0.),vec3(ww,hh,ww)));
  /* beams under the ceiling that stripe the shaft */
  d=min(d,box(p-vec3(-4.,22.4,-16.),vec3(.6,.55,20.)));
  /* ceiling with the opening the light pours through */
  d=min(d,max(box(p-vec3(0.,25.,-12.),vec3(70.,1.,34.)),-box(p-LSRC,vec3(3.3,3.,3.5))));
  return d;}
float sceneD(vec3 p){float m;return scene(p,m);}
vec3 sN(vec3 p){vec2 e=vec2(.003,-.003);return normalize(e.xyy*sceneD(p+e.xyy)+e.yyx*sceneD(p+e.yyx)+e.yxy*sceneD(p+e.yxy)+e.xxx*sceneD(p+e.xxx));}
vec2 march(vec3 ro,vec3 rd,float tmax){float t=.02,m=0.;for(int i=0;i<120;i++){float d=scene(ro+rd*t,m);
  if(abs(d)<.0012*t)return vec2(t,m);t+=d*.92;if(t>tmax)break;}return vec2(-1.,0.);}
float shadow(vec3 ro,vec3 rd,float k){float r=1.,t=.08;for(int i=0;i<30;i++){float h=sceneD(ro+rd*t);r=min(r,k*h/t);t+=clamp(h,.05,2.);if(r<.002||t>52.)break;}return clamp(r,0.,1.);}
float hardSh(vec3 ro,vec3 rd){float t=.3;for(int i=0;i<12;i++){float h=sceneD(ro+rd*t);if(h<.02)return 0.;t+=max(h,.6);if(t>50.)break;}return 1.;}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.14*float(i);o+=(h-sceneD(p+n*h))*s;s*=.7;}return clamp(1.-o*1.3,0.,1.);}
float opening(vec3 p){vec3 L=-LD();float t=(24.-p.y)/max(L.y,.05);vec2 h=(p+L*t).xz-LSRC.xz;float pe=.12+t*.022;
  return smoothstep(3.3+pe,3.3-pe,abs(h.x))*smoothstep(3.5+pe,3.5-pe,abs(h.y))*step(p.y,24.);}
float hg(float c){const float g=.38;return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5);}
float gateG(vec3 p){vec3 d=p-GATE;return 1./(1.+dot(d,d)*.012);}
vec3 lit(vec3 p,vec3 n,vec3 rd,float m){
  float tex=fbm(p*vec3(.5,.22,.5))*.8+fbm(p*3.1)*.3+.15*vn(vec3(p.x*9.,p.y*.25,p.z*9.));
  float crack=smoothstep(.02,0.,abs(vn(p*vec3(1.2,.35,1.2))-.5))*.3*smoothstep(.55,.72,vn(p*.7+9.));
  vec3 alb=vec3(.15+.17*tex)*(1.-crack)*(m>1.5?.7:1.);
  vec3 gn=vec3(vn(p*6.),vn(p*6.+3.1),vn(p*6.+7.7))-.5;n=normalize(n+gn*.2);
  vec3 L=-LD();float o=ao(p,n);
  float dir=opening(p)*max(dot(n,L),0.);if(dir>.001)dir*=shadow(p+n*.02,L,12.);
  vec3 c=alb*dir*vec3(6.2,6.1,5.95);
  vec3 pl=POOL-p;float pd=length(pl);c+=alb*max(dot(n,pl/pd),0.)*1.5/(1.+pd*pd*.035)*o;
  vec3 gl=GATE-p;c+=alb*max(dot(n,normalize(gl)),0.)*gateG(p)*1.6*o;
  c+=alb*.032*(.5+.5*n.y)*o;
  c+=vec3(pow(max(dot(reflect(rd,n),L),0.),26.)*opening(p)*.5)*(1.-tex*.6);
  return c;}
vec3 sky(vec3 rd){vec3 L=-LD();float s=pow(max(dot(rd,L),0.),10.)*3.;
  float g=pow(max(dot(rd,normalize(GATE-RO)),0.),60.);return vec3(.006)+vec3(1.3,1.27,1.22)*s+vec3(.4)*g;}
vec4 volume(vec3 ro,vec3 rd,float tmax,float jit){
  vec3 acc=vec3(0.);float tr=1.,t=jit*.3;vec3 L=-LD();float ph=hg(dot(LD(),-rd));
  for(int i=0;i<64;i++){float dt=.28+t*.045;vec3 p=ro+rd*(t+dt*.5);
    float plume=smoothstep(.36,.86,fbm(p*vec3(.12,.26,.12)+2.*fbm(p*.06+vec3(0.,0.,3.7))));
    float dens=.002+.004*exp(-max(p.y,0.)*.07)+.11*exp(-max(p.y,0.)*1.)*plume+.012*exp(-abs(p.y-9.)*.6)*plume;
    float b=beam(p);float li=.008;
    if(b>.02)li+=b*8.*opening(p)*ph;
    vec3 pl=POOL-p;li+=.6/(1.+dot(pl,pl)*.07);li+=gateG(p)*.7;
    float a=exp(-dens*dt);acc+=tr*(1.-a)*li;tr*=a;t+=dt;if(t>tmax||tr<.01)break;}
  return vec4(acc,tr);}
uniform float SS;
vec4 shade(vec2 fc,float jit){
  vec3 fw,rt,up;cam(fw,rt,up);vec2 uv=(fc*2.-R)/min(R.x,R.y);vec3 rd=normalize(uv.x*rt+uv.y*up+FOC*fw);
  float tf=rd.y<0.?-RO.y/rd.y:1e9;vec2 h=march(RO,rd,170.);float th=h.x<0.?1e9:h.x;
  vec3 col;float refl=0.,tend;
  if(tf<th){vec3 p=RO+rd*tf;tend=tf;
    float pud=smoothstep(.4,.62,fbm(vec3(p.xz*.2,1.)));float rough=1.-pud;
    vec2 tl=abs(fract(p.xz/4.)-.5);float joint=smoothstep(.012,0.,min(.5-tl.x,.5-tl.y)*4.);
    vec3 n=normalize(vec3(0,1,0)+(vec3(vn(p*5.),0.,vn(p*5.+5.))-.5)*(.006+.09*rough*rough));
    vec3 r=reflect(rd,n);float F=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
    vec2 h2=march(p+n*.01,r,90.);vec3 rc;
    if(h2.x>0.){vec3 q=p+r*h2.x;rc=lit(q,sN(q),r,h2.y);vec4 v2=volume(p,r,h2.x,jit);rc=rc*v2.w+v2.rgb;}
    else{vec4 v2=volume(p,r,120.,jit);rc=sky(r)*v2.w+v2.rgb;}
    vec3 alb=vec3(.03+.03*fbm(vec3(p.xz*.9,3.)))*(1.-joint*.6);
    vec3 L=-LD();float dir=opening(p)*max(n.y*L.y,0.);if(dir>.001)dir*=shadow(p+vec3(0,.02,0),L,12.);
    vec3 pl=POOL-p;vec3 dif=alb*(dir*vec3(5.6)+vec3(1.3)/(1.+dot(pl,pl)*.04)+gateG(p)*1.2+.01);
    float k=mix(.9,.16,rough)*(1.-joint*.5);col=mix(dif,rc,F*k)+dif*(1.-F)*.2;refl=F*k;
  }else if(h.x>0.){vec3 p=RO+rd*h.x;tend=h.x;col=lit(p,sN(p),rd,h.y);}
  else{tend=170.;col=sky(rd);}
  vec4 v=volume(RO,rd,tend,jit);col=col*v.w+v.rgb;refl*=v.w;
  col=aces(col*.95);col=pow(col,vec3(.4545));col=pow(col,vec3(1.18))*1.04;
  return vec4(col,clamp(refl,0.,1.));}
void main(){float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  /* SS>1: two rotated-grid samples per texel, so silhouettes come out anti-aliased in the bake */
  if(SS>1.5)gl_FragColor=.5*(shade(gl_FragCoord.xy+vec2(.25),jit)+shade(gl_FragCoord.xy-vec2(.25),fract(jit+.5)));
  else gl_FragColor=shade(gl_FragCoord.xy,jit);}
`,
  decayfs:`
precision highp float;uniform sampler2D S;uniform vec2 R;uniform float K;
void main(){vec4 c=texture2D(S,gl_FragCoord.xy/R);gl_FragColor=max(c*K-2./255.,0.);}
`,
  ptvs:`
attribute vec4 a0;attribute vec4 a1;
uniform float MODE,T,FD,PX,GLOW;
varying vec4 vC;varying float vE;
void main(){
  vec3 p=a0.xyz;float ty=a0.w;if(MODE>1.5)p.y=-p.y;
  vec3 fw,rt,up;cam(fw,rt,up);vec3 d=p-RO;float z=dot(d,fw);
  vec2 uv=vec2(dot(d,rt),dot(d,up))/z*FOC;gl_Position=vec4(uv*min(R.x,R.y)/R,0.,1.);
  if(ty>3.5||z<.5){gl_Position=vec4(9.,9.,9.,1.);gl_PointSize=0.;vC=vec4(0.);vE=0.;return;}
  float base=min(a1.y*.02*PX/z,.06*min(R.x,R.y));
  float coc=7.*abs(z-FD)/z*PX/840.;
  float sz=max(base,.9)+coc;
  vE=clamp(coc/sz,0.,1.);
  float energy=clamp((max(base,.9)*max(base,.9)+.4)/(sz*sz),.05,1.);
  float bm=beam(p),fog=exp(-max(z-7.,0.)*.03);
  float tw=.88+.12*sin(T*1.6+a1.w*6.283);
  float lum=a1.z*(.55+.8*bm+.4*clamp(a1.x,0.,1.6))*fog*tw*energy;
  vec3 c;
  if(ty<.5)c=vec3(.98,.99,1.)*lum*.8;
  else if(ty<1.5)c=pal(a1.w*.35+T*.02+dot(p,vec3(.06,.04,.05)))*lum*1.25;
  else if(ty<2.5)c=mix(vec3(1.),pal(a1.w*.35+T*.02),.4)*lum;
  else c=vec3(.97,.98,1.)*a1.z*bm*1.1*tw*energy*fog;
  vC=vec4(c,0.);
  if(MODE<.5){vC*=.42;gl_PointSize=sz;}
  else if(MODE>1.5){vC=vec4(0.,0.,0.,ty<2.5?lum*.3:0.);gl_PointSize=sz*1.5;}
  else gl_PointSize=sz*(ty>2.5?1.4:GLOW);
}
`,
  ptfs:`
precision highp float;uniform float MODE,GLOW;varying vec4 vC;varying float vE;
void main(){
  float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
  float k=MODE>.5&&MODE<1.5?GLOW:1.;float rr=r*k;
  float core=1.-smoothstep(mix(.55,.85,vE),1.,rr);
  float halo=exp(-r*r*7.)*(1.-vE*.6)*.32;
  if(MODE<.5)gl_FragColor=vC*core;
  else if(MODE>1.5)gl_FragColor=vec4(0.,0.,0.,vC.a*(core+halo));
  else gl_FragColor=vec4(vC.rgb*(core+halo),0.);
}
`,
  lnvs:`
attribute vec4 a0;attribute vec4 a1;uniform float FD,T;varying vec4 vC;
void main(){vec3 p=a0.xyz;float ty=a0.w;vec3 fw,rt,up;cam(fw,rt,up);vec3 d=p-RO;float z=dot(d,fw);
  vec2 uv=vec2(dot(d,rt),dot(d,up))/z*FOC;gl_Position=vec4(uv*min(R.x,R.y)/R,0.,1.);
  float fog=exp(-max(z-7.,0.)*.03)*(1.-clamp(abs(z-FD)*.08,0.,.6))*(.75+.6*beam(p));
  vec3 c=ty<.5?vec3(.11):ty<1.5?pal(a1.w*.35+T*.02+dot(p,vec3(.06,.04,.05)))*.12:vec3(.09);
  vC=vec4(c*fog,0.);}
`,
  lnfs:`
precision highp float;varying vec4 vC;void main(){gl_FragColor=vC;}
`,
  compfs:`
uniform sampler2D ENV,TR,NW,NZ,RF;uniform float T,HASENV,FADE,EF;uniform vec3 SW,LS,EO,ET;uniform vec2 EB;
float f2(vec2 p){return texture2D(NZ,p*.0625).r*.62+texture2D(NZ,p*.137+.31).r*.38;}
void main(){
  vec2 q=gl_FragCoord.xy/R,px=1./R;
  vec3 fw,rt,up;cam(fw,rt,up);vec2 uv=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);vec3 rd=normalize(uv.x*rt+uv.y*up+FOC*fw);
  vec2 drift=vec2(sin(T*.07),cos(T*.053))*.0016;
  vec3 bf=normalize(ET-EO),br=normalize(cross(bf,vec3(0,1,0))),bu=cross(br,bf);
  vec2 be=vec2(dot(rd,br),dot(rd,bu))/max(dot(rd,bf),.05)*EF;vec2 bq=be*min(EB.x,EB.y)/EB*.5+.5;
  vec4 env=texture2D(ENV,bq+drift);vec3 col=env.rgb;
  float refl=HASENV>.5?texture2D(RF,bq+drift).r:(rd.y<0.?.5*pow(1.-max(-rd.y,0.),3.):0.);
  if(rd.y<-.005){for(int i=0;i<2;i++){float hgt=i==0?.55:1.7;float t=(hgt-RO.y)/rd.y;vec3 p=RO+rd*t;
      float n=f2(p.xz*vec2(.16,.24)*(i==0?1.:.7)+vec2(T*.028*(i==0?1.:-.7),T*.01));
      float m=smoothstep(.42,.86,n)*exp(-t*.03)*smoothstep(1.,4.,t);
      col+=vec3(.05,.049,.047)*m*(.6+3.2*beam(p)+.8/(1.+dot(p.xz-vec2(4.2,-10.),p.xz-vec2(4.2,-10.))*.03));}}
  vec2 sd=(gl_FragCoord.xy-SW.xy)/SW.z;col+=vec3(.05,.049,.048)*exp(-dot(sd,sd)*1.2);
  /* the light source: bloom and a faint anamorphic streak */
  if(LS.z>0.){vec2 d=(gl_FragCoord.xy-LS.xy)/R.y;col+=vec3(1.,.97,.92)*(exp(-dot(d,d)*90.)*.5+exp(-abs(d.y)*260.)*exp(-abs(d.x)*4.)*.16)*LS.z;}
  vec4 tr=texture2D(TR,q),nw=texture2D(NW,q);
  vec3 gl=vec3(0.);vec2 o1=px*3.,o2=px*8.;
  gl+=texture2D(NW,q+vec2(o1.x,0.)).rgb+texture2D(NW,q-vec2(o1.x,0.)).rgb+texture2D(NW,q+vec2(0.,o1.y)).rgb+texture2D(NW,q-vec2(0.,o1.y)).rgb;
#if BLOOM>4
  gl+=.6*(texture2D(NW,q+o2).rgb+texture2D(NW,q-o2).rgb+texture2D(NW,q+vec2(o2.x,-o2.y)).rgb+texture2D(NW,q+vec2(-o2.x,o2.y)).rgb);
#endif
  col+=nw.rgb+tr.rgb*.42+gl*.06;
  col+=nw.a*refl*vec3(.8);
#if CA>0
  vec2 ca=(q-.5)*px*2.;col.r+=(texture2D(NW,q+ca).r-nw.r)*.15;col.b+=(texture2D(NW,q-ca).b-nw.b)*.15;
#endif
  float lu=dot(col,vec3(.2126,.7152,.0722));col*=mix(vec3(.965,.99,1.035),vec3(1.),smoothstep(.08,.6,lu));
  vec3 hi=max(col-.82,0.);col=min(col,.82)+(1.-exp(-hi*5.))*.18;
  vec2 vq=q*(1.-q);col*=.18+.82*pow(16.*vq.x*vq.y,.3);
  col+=(fract(sin(dot(gl_FragCoord.xy+fract(T*.71)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.024;
  gl_FragColor=vec4(mix(col,vec3(.043),FADE),1.);}
`,
};
