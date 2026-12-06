/* The hall + particle engine. Plain WebGL and typed arrays on purpose: React never touches per-frame work.
   createHall() mounts it on a canvas and returns { ok, progress(), setPaused(), destroy() }. */
import { SHADERS } from './shaders.js';

export function createHall({ canvas, stageEl, copyEl, live }) {
const cv=canvas;const AC=new AbortController(),sig={signal:AC.signal};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');let paused=reduce.matches;
const gl=cv.getContext('webgl',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});
if(!gl){return{ok:false,progress:()=>1,destroy(){}};}
/* ---------------- quality tiers: chosen from the GPU, stepped down live, remembered ---------------- */
const TIERS=[
  {n:2400,dust:200,dpr:1.5, bloom:4,refl:false,decay:.84,ca:0},
  {n:4000,dust:360,dpr:1.25,bloom:4,refl:true, decay:.86,ca:0},
  {n:6000,dust:600,dpr:1.5, bloom:8,refl:true, decay:.87,ca:1}];
let tier=2;
try{const ext=gl.getExtension('WEBGL_debug_renderer_info');const g=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
  if(/NVIDIA|GeForce|RTX|Radeon RX|Apple M\d (Pro|Max|Ultra)/i.test(g))tier=2;else if(/Mali|Adreno|PowerVR|Apple GPU|SwiftShader|llvmpipe/i.test(g))tier=0;else if(/Intel|UHD|Iris/i.test(g))tier=1;
  window.__gpu=g;}catch(e){}
if(matchMedia('(pointer: coarse)').matches)tier=0;if(window.__forceTier!=null)tier=window.__forceTier;   /* test hook */
try{const s=localStorage.getItem('kHeroTier2');if(s!==null)tier=Math.min(tier,+s);}catch(e){}
let Q=TIERS[tier];

/* ---------------- GL helpers ---------------- */
const src=id=>SHADERS[id];
function prog(vs,fs){const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));
  gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,0,'a0');gl.bindAttribLocation(p,1,'a1');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}return{p,u};}
const C=src('common');
/* the environment raymarch (envfs) is never compiled here: it is rendered offline by tools/render-hall.mjs */
const decP=prog(src('quadvs'),src('decayfs'));
const ptP=prog(C+src('ptvs'),src('ptfs')),lnP=prog(C+src('lnvs'),src('lnfs'));
const compP=prog(src('quadvs'),`#define BLOOM ${Q.bloom}\n#define CA ${Q.ca}\n`+C+src('compfs'));
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
function drawQuad(){gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.disableVertexAttribArray(1);gl.drawArrays(gl.TRIANGLES,0,3);}
function tex(w,h,data){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  if(data)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;}
function target(w,h){const t=tex(w,h),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{t,f,w,h};}
function freeTarget(o){if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);}

/* tiling fog noise, built once so the composite does 2 texture reads instead of 12 hashes per pixel */
const noiseTex=(()=>{const N=256,d=new Uint8Array(N*N*4),g=(o)=>{const a=new Float32Array(o*o);for(let i=0;i<a.length;i++)a[i]=Math.random();return a;};
  const oct=[[8,.5],[16,.3],[32,.2]].map(([o,w])=>({o,w,a:g(o)}));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const{o,w,a}of oct){const fx=x/N*o,fy=y/N*o,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,
      sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),A=a[(iy%o)*o+ix%o],B=a[(iy%o)*o+(ix+1)%o],Cc=a[((iy+1)%o)*o+ix%o],D=a[((iy+1)%o)*o+(ix+1)%o];
      v+=w*((A*(1-sx)+B*sx)*(1-sy)+(Cc*(1-sx)+D*sx)*sy);}const k=(y*N+x)*4;d[k]=d[k+1]=d[k+2]=Math.round(v*255);d[k+3]=255;}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);return t;})();

/* ---------------- camera, mirrored in JS ---------------- */
const BRO=[0,1.1,9.5],BTA=[0,3.2,0],RO=[0,1.1,9.5],TA=[0,3.2,0],BFOC=1.55;let FOC=1.55;
/* the hall is baked once, wide, from the camera's own eye: every direction the scroll camera can look is inside it */
const BAKE={ta:[.8,5.,-.5],f:.9,aspect:1.6},PLATE={ta:[0,3.82,0],f:1.25};let ENVCAM={o:BRO,t:BAKE.ta,f:BAKE.f,w:1,h:1};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=v=>Math.hypot(v[0],v[1],v[2]),norm=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
let FW=norm(sub(TA,RO)),RTv=norm(cross(FW,[0,1,0])),UPv=cross(RTv,FW);
function camBasis(){FW=norm(sub(TA,RO));RTv=norm(cross(FW,[0,1,0]));UPv=cross(RTv,FW);}
const rect=()=>cv.getBoundingClientRect();
function ray(sx,sy){const r=rect(),m=Math.min(r.width,r.height),u=(sx-r.width/2)/(m/2),v=-(sy-r.height/2)/(m/2);return norm([0,1,2].map(i=>u*RTv[i]+v*UPv[i]+FOC*FW[i]));}
function onPlaneZ(sx,sy,z){const rd=ray(sx,sy),t=(z-RO[2])/rd[2];return[RO[0]+rd[0]*t,RO[1]+rd[1]*t,z];}

/* ---------------- environment: a pre-rendered image of the hall ----------------
   Landscape screens get the wide bake (rendered from the camera's own eye, wide enough for every angle the scroll
   camera reaches); portrait screens get the tall plate. Both are reprojected exactly in the composite, so the
   camera can still tilt and push in. Progress is real: bytes downloaded, then decode, then upload. */
let progress=0,W=1,H=1,envTex=null,reflTex=null,TR=[null,null],NW=null,envKind='',loadingKind='';
const SRC={
  wide:{url:()=>{const r=rect(),d=Math.min(devicePixelRatio||1,2)*Math.min(r.width,r.height);
      return tier>0&&d>1100&&(gl.getParameter(gl.MAX_TEXTURE_SIZE)||0)>=4400?'hall-wide.webp':'hall-wide-s.webp';},cam:BAKE,refl:'hall-refl.webp'},
  tall:{url:()=>'plate-lite.webp',cam:PLATE,refl:null}};
async function fetchImage(url,onBytes){
  try{const res=await fetch(url);if(!res.ok||!res.body)throw 0;const total=+res.headers.get('content-length')||0,rd=res.body.getReader(),parts=[];let got=0;
    for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(total)onBytes(got/total);}
    const img=new Image();img.src=URL.createObjectURL(new Blob(parts));await img.decode();URL.revokeObjectURL(img.src);return img;}
  catch(e){const img=new Image();img.src=url;await img.decode();return img;}}
function uploadImg(img,old){gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);if(old)gl.deleteTexture(old);const t=tex(0,0,img);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);return t;}
async function loadEnv(){const r=rect(),kind=r.width>=r.height*.9?'wide':'tall';if(kind===envKind||kind===loadingKind)return;loadingKind=kind;
  const s=SRC[kind],first=!envTex;
  try{const[img,ref]=await Promise.all([fetchImage(s.url(),f=>{if(first)progress=Math.max(progress,f*.85);}),s.refl?fetchImage(s.refl,()=>{}):null]);
    if(killed||loadingKind!==kind)return;if(first)progress=.95;
    envTex=uploadImg(img,envTex);reflTex=ref?uploadImg(ref,reflTex):(reflTex&&gl.deleteTexture(reflTex),null);
    ENVCAM={o:BRO,t:s.cam.ta,f:s.cam.f,w:img.naturalWidth,h:img.naturalHeight};envKind=kind;}
  catch(e){/* no image: the composite still draws fog, light and particles over black */if(!envTex)envTex=tex(1,1,null);}
  loadingKind='';cv.classList.add('on');progress=1;}

/* ---------------- particle simulation (CPU, typed arrays, hashed grid) ----------------
   type 0 = logic (white): a precise trefoil knot, thin tube, tight springs.
   type 1 = imagination (colour): a looser (3,5) knot weaving through it, wide tube, more drift.
   type 2 = mixed: born where the two touch; parts back into one of each after a while.
   type 3 = dust in the light shaft. */
const NMAX=TIERS[2].n+TIERS[2].dust;
const X=new Float32Array(NMAX),Y=new Float32Array(NMAX),Z=new Float32Array(NMAX),VX=new Float32Array(NMAX),VY=new Float32Array(NMAX),VZ=new Float32Array(NMAX);
const KP=new Float32Array(NMAX),OX=new Float32Array(NMAX),OY=new Float32Array(NMAX),OZ=new Float32Array(NMAX);
const TY=new Uint8Array(NMAX),AGE=new Float32Array(NMAX),SZ=new Float32Array(NMAX),SZ0=new Float32Array(NMAX),BR=new Float32Array(NMAX),PH=new Float32Array(NMAX);
const BD=new Int32Array(NMAX*3).fill(-1);
const HS=1<<15,head=new Int32Array(HS),nxt=new Int32Array(NMAX);let CS=.22,RB=.22,REST=.11,SNAP=.09,FUSE=.04;
let NP=Q.n,ND=Q.dust,dead=[];
let CEN=[2.4,4.7,0],AX=norm([.22,1,.12]),U1=norm(cross(AX,[0,0,1])),U2=cross(AX,U1),R0=2.5;
const rnd=Math.random;
function gauss(){return(rnd()+rnd()+rnd()+rnd()-2)*.87;}
const KN=[{p:2,q:3,r:.42,tube:.055,flow:.05,spin:.05,k:3.2,noise:.1},{p:3,q:5,r:.5,tube:.15,flow:-.065,spin:-.035,k:1.5,noise:.42}];
const tgt=[0,0,0];
function knot(ty,phi,tt){const K=KN[ty===1?1:0],a=phi,sp=tt*K.spin,br=1+.06*Math.sin(tt*.4+ty*2.);
  const rr=R0*(1+K.r*br*Math.cos(K.q*a)),ang=K.p*a+sp,h=R0*K.r*br*Math.sin(K.q*a);
  const c=Math.cos(ang),sn=Math.sin(ang);
  tgt[0]=CEN[0]+(U1[0]*c+U2[0]*sn)*rr+AX[0]*h;tgt[1]=CEN[1]+(U1[1]*c+U2[1]*sn)*rr+AX[1]*h;tgt[2]=CEN[2]+(U1[2]*c+U2[2]*sn)*rr+AX[2]*h;}
function seedParticle(i,type){const K=KN[type];KP[i]=rnd()*6.2832;const g=[gauss(),gauss(),gauss()];
  OX[i]=g[0]*K.tube;OY[i]=g[1]*K.tube;OZ[i]=g[2]*K.tube;knot(type,KP[i],0);
  X[i]=tgt[0]+OX[i]*R0;Y[i]=tgt[1]+OY[i]*R0;Z[i]=tgt[2]+OZ[i]*R0;VX[i]=VY[i]=VZ[i]=0;TY[i]=type;AGE[i]=0;}
function look(i){SZ[i]=SZ0[i]=.5+2.3*Math.pow(rnd(),7);BR[i]=.55+.45*rnd();PH[i]=rnd();}
function seedAll(){dead=[];for(let i=0;i<NP;i++){seedParticle(i,i%3===0?1:0);look(i);}   /* ~1/3 imagination, so colour stays an accent */
  for(let i=NP;i<NP+ND;i++){TY[i]=3;X[i]=rnd()*12-2;Y[i]=.3+rnd()*13;Z[i]=-13+rnd()*15;VX[i]=VY[i]=VZ[i]=0;SZ[i]=.5+rnd()*.8;BR[i]=.4+.6*rnd();PH[i]=rnd();}
  for(let i=NP+ND;i<NMAX;i++)TY[i]=4;BD.fill(-1);}
const key=(ix,iy,iz)=>((ix*73856093)^(iy*19349663)^(iz*83492791))&(HS-1);
function buildGrid(){head.fill(-1);for(let i=0;i<NP;i++){if(TY[i]>2)continue;const k=key(Math.floor(X[i]/CS),Math.floor(Y[i]/CS),Math.floor(Z[i]/CS));nxt[i]=head[k];head[k]=i;}}
const cand=new Float32Array(3),candI=new Int32Array(3);
function rebondRange(a,b){for(let i=a;i<b;i++){if(TY[i]>2)continue;cand.fill(1e9);candI.fill(-1);
    const ix=Math.floor(X[i]/CS),iy=Math.floor(Y[i]/CS),iz=Math.floor(Z[i]/CS),t=TY[i];
    for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){for(let j=head[key(ix+dx,iy+dy,iz+dz)];j!==-1;j=nxt[j]){
      if(j===i||TY[j]!==t)continue;const ex=X[j]-X[i],ey=Y[j]-Y[i],ez=Z[j]-Z[i],d=ex*ex+ey*ey+ez*ez;if(d>RB*RB)continue;
      if(d<cand[2]){if(d<cand[1]){if(d<cand[0]){cand[2]=cand[1];candI[2]=candI[1];cand[1]=cand[0];candI[1]=candI[0];cand[0]=d;candI[0]=j;}
        else{cand[2]=cand[1];candI[2]=candI[1];cand[1]=d;candI[1]=j;}}else{cand[2]=d;candI[2]=j;}}}}
    BD[i*3]=candI[0];BD[i*3+1]=candI[1];BD[i*3+2]=candI[2];}}
function collideRange(a,b){for(let i=a;i<b;i++){const t=TY[i];if(t>1)continue;
    const ix=Math.floor(X[i]/CS),iy=Math.floor(Y[i]/CS),iz=Math.floor(Z[i]/CS);
    for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){for(let j=head[key(ix+dx,iy+dy,iz+dz)];j!==-1;j=nxt[j]){
      if(TY[i]!==t)return;if(TY[j]>1||TY[j]===t)continue;const ex=X[j]-X[i],ey=Y[j]-Y[i],ez=Z[j]-Z[i],d=ex*ex+ey*ey+ez*ez;
      if(d<SNAP*SNAP){for(const s of[i,j])for(let k=0;k<3;k++)if(BD[s*3+k]!==-1){BD[s*3+k]=-1;break;}}       /* a bond breaks, silently */
      if(d<FUSE*FUSE){X[i]=(X[i]+X[j])/2;Y[i]=(Y[i]+Y[j])/2;Z[i]=(Z[i]+Z[j])/2;VX[i]=(VX[i]+VX[j])/2;VY[i]=(VY[i]+VY[j])/2;VZ[i]=(VZ[i]+VZ[j])/2;
        TY[i]=2;AGE[i]=0;SZ[i]=Math.max(SZ0[i],SZ0[j])*1.1;PH[i]=t===1?PH[i]:PH[j];TY[j]=4;dead.push(j);BD.fill(-1,i*3,i*3+3);BD.fill(-1,j*3,j*3+3);return;}}}}}
let t=0,frame=0;const ptr={x:0,y:0,on:false,down:false,vx:0,vy:0,vz:0};let pulse=0;
function step(dt){t+=dt;frame++;
  const SC=R0/2.5,damp=Math.exp(-2.1*dt),PR=.9*SC*SC;
  let pD=null;if(ptr.on)pD=ray(ptr.x,ptr.y);
  for(let i=0;i<NP;i++){const ty=TY[i];if(ty>2)continue;AGE[i]+=dt;const K=KN[ty===1?1:0];
    KP[i]=(KP[i]+K.flow*dt+6.2832)%6.2832;knot(ty===2?0:ty,KP[i],t);
    const x=X[i],y=Y[i],z=Z[i];
    let ax=(tgt[0]+OX[i]*R0-x)*K.k,ay=(tgt[1]+OY[i]*R0-y)*K.k,az=(tgt[2]+OZ[i]*R0-z)*K.k;
    if(ty===2){ax*=.5;ay*=.5;az*=.5;}
    const x0=x/SC,y0=y/SC,z0=z/SC,ns=K.noise*SC;
    ax+=ns*(Math.sin(y0*1.7+t*.4)*Math.cos(z0*1.3-t*.31)+.5*Math.sin(z0*3.7+y0*2.9-t*.7));
    ay+=ns*(Math.sin(z0*1.5-t*.35)*Math.cos(x0*1.8+t*.26)+.5*Math.sin(x0*3.3-z0*2.6+t*.6));
    az+=ns*(Math.sin(x0*1.4+t*.33)*Math.cos(y0*1.6-t*.37)+.5*Math.sin(y0*3.9+x0*2.1-t*.5));
    for(let k=0;k<3;k++){const j=BD[i*3+k];if(j<0||TY[j]!==ty)continue;const ex=X[j]-x,ey=Y[j]-y,ez=Z[j]-z,l=Math.hypot(ex,ey,ez)+1e-4,f=(l-REST)*2.4/l;ax+=ex*f;ay+=ey*f;az+=ez*f;}
    if(pD){const ex=x-RO[0],ey=y-RO[1],ez=z-RO[2],pr=ex*pD[0]+ey*pD[1]+ez*pD[2],cx=ex-pD[0]*pr,cy=ey-pD[1]*pr,cz=ez-pD[2]*pr,dd=cx*cx+cy*cy+cz*cz;
      if(dd<PR){const f=(PR-dd)/PR,st=ptr.down?3.4:1.2,ps=ptr.down?1.8:.5;ax+=ptr.vx*f*st+cx*f*ps;ay+=ptr.vy*f*st+cy*f*ps;az+=ptr.vz*f*st+cz*f*ps;}}
    if(pulse>0){const rx=x-CEN[0],ry=y-CEN[1],rz=z-CEN[2],l=Math.hypot(rx,ry,rz)+1e-3;ax+=rx/l*pulse*3;ay+=ry/l*pulse*3;az+=rz/l*pulse*3;}
    if(!Number.isFinite(ax+ay+az)){seedParticle(i,ty===1?1:0);continue;}
    VX[i]=(VX[i]+ax*dt)*damp;VY[i]=(VY[i]+ay*dt)*damp;VZ[i]=(VZ[i]+az*dt)*damp;}
  for(let i=0;i<NP;i++){if(TY[i]>2)continue;X[i]+=VX[i]*dt;Y[i]+=VY[i]*dt;Z[i]+=VZ[i]*dt;}
  for(let i=NP;i<NP+ND;i++){const x=X[i],y=Y[i];VX[i]=(VX[i]+(Math.sin(y*.7+t*.2+PH[i]*6)*.05)*dt)*.995;VY[i]=(VY[i]+(Math.cos(x*.6-t*.17)*.04+.006)*dt)*.995;VZ[i]=(VZ[i]+Math.sin(x*.5+y*.4+t*.15)*.04*dt)*.995;
    X[i]+=VX[i]*dt;Y[i]+=VY[i]*dt;Z[i]+=VZ[i]*dt;if(Y[i]>13.5){Y[i]=.3;X[i]=rnd()*12-2;Z[i]=-13+rnd()*15;}}
  buildGrid();
  const cs=Math.ceil(NP/4),rs=Math.ceil(NP/10);collideRange((frame%4)*cs,Math.min(NP,(frame%4+1)*cs));rebondRange((frame%10)*rs,Math.min(NP,(frame%10+1)*rs));
  /* a mixed particle parts back into one logic and one imagination particle, each returning to its own knot */
  for(let i=0;i<NP;i++){if(TY[i]===2&&AGE[i]>7&&dead.length&&rnd()<.006){const j=dead.pop();
      TY[i]=0;AGE[i]=0;SZ[i]=SZ0[i];{const h=[gauss(),gauss(),gauss()];OX[i]=h[0]*KN[0].tube;OY[i]=h[1]*KN[0].tube;OZ[i]=h[2]*KN[0].tube;}TY[j]=1;AGE[j]=0;KP[j]=KP[i];X[j]=X[i];Y[j]=Y[i];Z[j]=Z[i];VX[j]=-VX[i];VY[j]=-VY[i];VZ[j]=-VZ[i];
      const g=[gauss(),gauss(),gauss()];OX[j]=g[0]*KN[1].tube;OY[j]=g[1]*KN[1].tube;OZ[j]=g[2]*KN[1].tube;look(j);}}
  pulse=Math.max(0,pulse-dt*1.5);ptr.vx*=.9;ptr.vy*=.9;ptr.vz*=.9;}

/* ---------------- GPU buffers ---------------- */
const pbuf=gl.createBuffer(),ibuf=gl.createBuffer(),PD=new Float32Array(NMAX*8),IDX=new Uint16Array(NMAX*6);let nIdx=0;
gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,PD.byteLength,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IDX.byteLength,gl.DYNAMIC_DRAW);
function upload(){const N=NP+ND;for(let i=0;i<N;i++){const o=i*8;PD[o]=X[i];PD[o+1]=Y[i];PD[o+2]=Z[i];PD[o+3]=TY[i];
    PD[o+4]=Math.hypot(VX[i],VY[i],VZ[i])/.6;PD[o+5]=SZ[i];PD[o+6]=BR[i];PD[o+7]=PH[i];}
  gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,PD.subarray(0,N*8));
  nIdx=0;for(let i=0;i<NP;i++){const ty=TY[i];if(ty>2)continue;for(let k=0;k<3;k++){const j=BD[i*3+k];if(j<0||TY[j]!==ty)continue;
      if(j<i&&(BD[j*3]===i||BD[j*3+1]===i||BD[j*3+2]===i))continue;IDX[nIdx++]=i;IDX[nIdx++]=j;}}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,IDX.subarray(0,nIdx));}
function bindParticles(){gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);}

/* ---------------- composition: swirl on the golden point ---------------- */
function compose(){const sv=[RO.slice(),TA.slice(),FOC];RO.splice(0,3,...BRO);TA.splice(0,3,...BTA);FOC=BFOC;camBasis();const r=rect(),land=r.width>=r.height;
  const gx=land?.665:.5,gy=land?.42:.31;const c=onPlaneZ(r.width*gx,r.height*gy,land?1:2.2);
  R0=land?2.45:2.25;CS=RB=.22*R0/2.35;REST=RB*.5;SNAP=RB*.42;FUSE=RB*.18;
  AX=land?norm([.35,1,.55]):norm([.15,1,.75]);U1=norm(cross(AX,[0,0,1]));U2=cross(AX,U1);RO.splice(0,3,...sv[0]);TA.splice(0,3,...sv[1]);FOC=sv[2];camBasis();
  CEN=c;}

/* ---------------- frame ---------------- */
let simMs=0,scale=1,slow=0,running=true,last=performance.now(),cur=0,FD=10;
function resize(){const r=rect(),d=Math.min(devicePixelRatio||1,Q.dpr,Math.sqrt(2.6e6/(r.width*r.height||1)))*scale;const nw=Math.max(1,Math.round(r.width*d)),nh=Math.max(1,Math.round(r.height*d));
  if(nw===W&&nh===H)return;W=nw;H=nh;cv.width=W;cv.height=H;freeTarget(TR[0]);freeTarget(TR[1]);freeTarget(NW);const tw=Math.max(1,W>>1),th=Math.max(1,H>>1);TR=[target(tw,th),target(tw,th)];NW=target(W,H);
  for(const o of TR){gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);}
  compose();FD=dot(sub(CEN,RO),FW);loadEnv();}
function stepDown(){if(scale>.75){scale-=.125;W=0;resize();return;}
  if(tier>0){tier--;Q=TIERS[tier];NP=Math.min(NP,Q.n);ND=Math.min(ND,Q.dust);for(let i=NP;i<NP+ND;i++){TY[i]=3;}try{localStorage.setItem('kHeroTier2',tier);}catch(e){}}}
const stage=stageEl,copy=copyEl;
let scrollS=0,camS=0;
function readScroll(){const r=stage.getBoundingClientRect(),span=Math.max(1,r.height-innerHeight);scrollS=Math.min(1,Math.max(0,-r.top/span));}
addEventListener('scroll',()=>{readScroll();if(paused||!running)wake();},{passive:true,signal:AC.signal});
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
/* the entrance: the camera starts back in the dark doorway and walks in to where the hero sits.
   intro(ms) arms it; the clock starts on the first frame the hall image is ready, so it never plays to an empty room */
let introMs=0,introT0=-1,introK=0;
function intro(ms){if(reduce.matches)return;introMs=ms;introT0=-1;introK=1;wake();}
function stepIntro(){if(!introMs)return;
  if(introT0<0){if(!envTex)return;if(paused){introMs=0;introK=0;return;}introT0=performance.now();}
  const p=Math.min(1,(performance.now()-introT0)/introMs);introK=Math.pow(1-p,3);if(p>=1){introMs=0;introK=0;}}
function applyCamera(dt){camS+=(scrollS-camS)*(reduce.matches?1:Math.min(1,dt*(window.__lenis?12:4.5)));const e=ease(camS);
  stepIntro();const q=introK;
  /* scroll walks you into the hall: a dolly forward and up toward the beam, with a slight push-in, while the next section rises over it */
  RO[0]=BRO[0]+.5*e;RO[1]=BRO[1]+.55*e-.35*q;RO[2]=BRO[2]-1.6*e+3.4*q;
  TA[0]=BTA[0]+1.7*e;TA[1]=BTA[1]+2.6*e-.6*q;TA[2]=BTA[2]-1.1*e;FOC=BFOC+.75*e-.3*q;camBasis();FD=dot(sub(CEN,RO),FW);
  copy.style.transform=`translate3d(0,${-camS*110}px,0)`;copy.style.opacity=String(Math.max(0,1-camS*1.7));}
let killed=false;
function render(now){if(killed){loopOn=false;return;}
  const dt=Math.min((now-last)/1000,1/24);last=now;
  if(!document.documentElement.classList.contains('loading')){if(dt>1/40){if(++slow>45){slow=0;stepDown();}}else slow=Math.max(0,slow-1);}
  applyCamera(dt);const s0=performance.now();step(paused?0:dt);simMs=simMs*.95+(performance.now()-s0)*.05;
  upload();
  if(envTex){
    const a=TR[cur],b=TR[1-cur];gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.useProgram(decP.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,a.t);
    gl.uniform1i(decP.u.S,0);gl.uniform2f(decP.u.R,b.w,b.h);gl.uniform1f(decP.u.K,paused?0:Q.decay);drawQuad();
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const PX=FOC*Math.min(W,H)/2;
    gl.useProgram(ptP.p);gl.uniform1f(ptP.u.FOC,FOC);gl.uniform3fv(ptP.u.RO,RO);gl.uniform3fv(ptP.u.TA,TA);gl.uniform2f(ptP.u.R,b.w,b.h);gl.uniform1f(ptP.u.T,t);gl.uniform1f(ptP.u.FD,FD);gl.uniform1f(ptP.u.PX,PX*b.w/W);gl.uniform1f(ptP.u.GLOW,3.2);
    bindParticles();gl.uniform1f(ptP.u.MODE,0);gl.drawArrays(gl.POINTS,0,NP);
    gl.bindFramebuffer(gl.FRAMEBUFFER,NW.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(ptP.u.R,W,H);gl.uniform1f(ptP.u.PX,PX);
    gl.useProgram(lnP.p);gl.uniform1f(lnP.u.FOC,FOC);gl.uniform3fv(lnP.u.RO,RO);gl.uniform3fv(lnP.u.TA,TA);gl.uniform2f(lnP.u.R,W,H);gl.uniform1f(lnP.u.FD,FD);gl.uniform1f(lnP.u.T,t);bindParticles();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.drawElements(gl.LINES,nIdx,gl.UNSIGNED_SHORT,0);
    gl.useProgram(ptP.p);bindParticles();gl.uniform1f(ptP.u.MODE,1);gl.drawArrays(gl.POINTS,0,NP+ND);
    if(Q.refl){gl.uniform1f(ptP.u.MODE,2);gl.drawArrays(gl.POINTS,0,NP);}
    gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.useProgram(compP.p);
    [[envTex,'ENV'],[b.t,'TR'],[NW.t,'NW'],[noiseTex,'NZ'],[reflTex||noiseTex,'RF']].forEach(([tx,n],k)=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(compP.u[n],k);});
    const sc=toScreen(CEN),rr=rect(),k=W/rr.width;gl.uniform3f(compP.u.SW,sc[0]*k,H-sc[1]*k,R0*FOC*Math.min(W,H)/2/FD*1.4);
    gl.uniform3f(compP.u.LS,0,0,0);gl.uniform3fv(compP.u.RO,RO);gl.uniform3fv(compP.u.TA,TA);gl.uniform1f(compP.u.FADE,Math.max(.55*Math.min(1,Math.max(0,(camS-.6)/.4)),Math.pow(introK,1.4)));gl.uniform3fv(compP.u.EO,ENVCAM.o);gl.uniform3fv(compP.u.ET,ENVCAM.t);gl.uniform1f(compP.u.EF,ENVCAM.f);gl.uniform2f(compP.u.EB,ENVCAM.w,ENVCAM.h);gl.uniform1f(compP.u.FOC,FOC);gl.uniform2f(compP.u.R,W,H);gl.uniform1f(compP.u.T,t);gl.uniform1f(compP.u.HASENV,reflTex?1:0);drawQuad();cur=1-cur;}
  if(!killed&&running&&(!paused||introK>0||Math.abs(scrollS-camS)>.001))requestAnimationFrame(render);else loopOn=false;}

/* ---------------- input: hover stirs gently, drag stirs hard ---------------- */
const local=e=>{const r=rect();return[e.clientX-r.left,e.clientY-r.top]};
function move(x,y){const a=onPlaneZ(ptr.x,ptr.y,CEN[2]),b=onPlaneZ(x,y,CEN[2]);ptr.vx=ptr.vx*.5+(b[0]-a[0])*12;ptr.vy=ptr.vy*.5+(b[1]-a[1])*12;ptr.vz=0;ptr.x=x;ptr.y=y;}
cv.addEventListener('pointermove',e=>{const[x,y]=local(e);if(!ptr.on){ptr.x=x;ptr.y=y;}ptr.on=true;move(x,y);},sig);
cv.addEventListener('pointerleave',()=>{if(!ptr.down)ptr.on=false;},sig);
cv.addEventListener('pointerdown',e=>{const[x,y]=local(e);ptr.on=ptr.down=true;ptr.x=x;ptr.y=y;if(e.pointerType==='mouse')cv.setPointerCapture(e.pointerId);},sig);
const up=()=>{ptr.down=false;};cv.addEventListener('pointerup',up,sig);cv.addEventListener('pointercancel',()=>{ptr.down=false;ptr.on=false;},sig);
cv.addEventListener('keydown',e=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(m){e.preventDefault();const s=toScreen(CEN);ptr.on=true;ptr.down=true;ptr.x=s[0];ptr.y=s[1];ptr.vx=m[0]*2.4;ptr.vy=m[1]*2.4;setTimeout(()=>{ptr.down=false;ptr.on=false;},350);if(live)live.textContent='Stirred';}
  if(e.key===' '){e.preventDefault();pulse=1;if(live)live.textContent='Pulsed';}},sig);
function toScreen(p){const r=rect(),m=Math.min(r.width,r.height),d=sub(p,RO),z=dot(d,FW);return[r.width/2+dot(d,RTv)/z*FOC*m/2,r.height/2-dot(d,UPv)/z*FOC*m/2];}

let loopOn=false;function wake(){if(running&&!loopOn){loopOn=true;last=performance.now();requestAnimationFrame(render);}}
const io=new IntersectionObserver(([en])=>{const was=running;running=en.isIntersecting&&!document.hidden;if(running&&!was)wake();});io.observe(cv);
document.addEventListener('visibilitychange',()=>{if(killed)return;const was=running;running=!document.hidden;if(running&&!was)wake();},sig);
let rz=0;const rob=new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(resize,180);});rob.observe(cv);

resize();seedAll();for(let i=0;i<40;i++)step(1/60);readScroll();wake();
return{ok:true,progress:()=>progress,intro,setPaused(v){paused=!!v||reduce.matches;wake();},destroy(){killed=true;running=false;AC.abort();io.disconnect();rob.disconnect();clearTimeout(rz);
  const ext=gl.getExtension('WEBGL_lose_context');if(ext)ext.loseContext();}};
}
