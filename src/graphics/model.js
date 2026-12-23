// Models: triangle lists, lit and rasterized once into sprites. Holds the materials and the sprite cache.
const VIEW_Y=.8,VIEW_Z=.6;      // camera tilt: ground depth keeps 80%, height shows 60%
const SUN=[-.52,.4,.755],SUN_U=[.61,.793,0],SUN_V=[-.598,.46,-.656]; // light direction and its shadow plane
const RES=2,SS=2;               // sprite pixels per map pixel, samples per sprite pixel
const mat=(hex,kind='',shine=0,glow=0)=>({c:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),kind,shine,glow});
const MAT={
  stone:mat('#b9b09a','brick'),dark:mat('#857d6d','brick'),pale:mat('#cfc7b1','brick'),cobble:mat('#8d8573','cobble'),
  plaster:mat('#e2d2ac','plaster'),timber:mat('#6a4527','wood'),oak:mat('#4a2f1a','wood'),plank:mat('#a87f4e','plank'),pine:mat('#c49a62','wood'),
  thatch:mat('#c4a355','thatch'),hole:mat('#17110c'),iron:mat('#565d67','',.5),steel:mat('#c3cbd6','',.9),gold:mat('#eab632','',.9),
  glass:mat('#ffc65c','',0,.75),ember:mat('#ff7a1c','',0,1),coal:mat('#2a2826','rock'),rock:mat('#8f897b','rock'),ore:mat('#8a7a60','rock'),
  leather:mat('#7a5232'),dirt:mat('#6d5636','rock'),water:mat('#4d8fa8','',.8),hay:mat('#d8b85c','thatch'),bone:mat('#eee6d2'),
  skin:mat('#e6b78a'),hair:mat('#5a3a20'),boot:mat('#3a281a'),cloth:mat('#b59a6c'),rope:mat('#cdb583'),
  horse:mat('#8b5c34'),mane:mat('#2c1b10'),green:mat('#5b7d3a'),bark:mat('#5b4128','wood')
};
class Model{
  constructor(){this.p=[];this.n=[];this.m=[];this.mats=[]}
  tri(mt,a,b,c,na,nb,nc){
    if(!na){
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],l=Math.hypot(...n);
      if(l<1e-9)return;
      na=nb=nc=n.map(v=>v/l);
    }
    let i=this.mats.indexOf(mt);if(i<0)i=this.mats.push(mt)-1;
    this.p.push(...a,...b,...c);this.n.push(...na,...nb,...nc);this.m.push(i);
  }
  quad(mt,a,b,c,d){this.tri(mt,a,b,c);this.tri(mt,a,c,d)}
  fan(mt,pts){for(let i=2;i<pts.length;i++)this.tri(mt,pts[0],pts[i-1],pts[i])}
  /* x,y centre, z bottom; tw,td size of the top face */
  box(mt,x,y,z,w,d,h,tw=w,td=d){
    const q=(z_,w_,d_)=>[[x-w_/2,y-d_/2,z_],[x+w_/2,y-d_/2,z_],[x+w_/2,y+d_/2,z_],[x-w_/2,y+d_/2,z_]],a=q(z,w,d),b=q(z+h,tw,td);
    for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(mt,a[i],a[j],b[j],b[i])}
    this.quad(mt,...b);
  }
  tube(mt,a,b,r0,r1=r0,n=8){
    const ax=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...ax)||1,d=ax.map(v=>v/l);
    const s=Math.abs(d[2])<.9?[0,0,1]:[1,0,0];
    let u=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];const ul=Math.hypot(...u);u=u.map(v=>v/ul);
    const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],A=[],B_=[],R=[];
    for(let i=0;i<n;i++){
      const t=i/n*2*Math.PI,r=[0,1,2].map(k=>u[k]*Math.cos(t)+v[k]*Math.sin(t));
      R.push(r);A.push(r.map((q,k)=>a[k]+q*r0));B_.push(r.map((q,k)=>b[k]+q*r1));
    }
    for(let i=0;i<n;i++){const j=(i+1)%n;this.tri(mt,A[i],A[j],B_[j],R[i],R[j],R[j]);this.tri(mt,A[i],B_[j],B_[i],R[i],R[j],R[i])}
    if(r0>.3)this.fan(mt,A);if(r1>.3)this.fan(mt,B_);
  }
  /* rough>0 pushes corners in and out and keeps flat faces, which makes a boulder */
  ball(mt,x,y,z,rx,ry=rx,rz=rx,n=8,rough=0,seed=0){
    const rows=Math.max(3,n>>1),at=(i,j)=>{
      const f=j/rows*Math.PI,t=(i%n)/n*2*Math.PI,q=[Math.sin(f)*Math.cos(t),Math.sin(f)*Math.sin(t),Math.cos(f)];
      const s=rough?1+rough*(hash(j===0||j===rows?0:i%n,j,seed)-.5)*2:1;
      const nn=[q[0]/rx,q[1]/ry,q[2]/rz],l=Math.hypot(...nn);
      return[[x+q[0]*rx*s,y+q[1]*ry*s,z+q[2]*rz*s],nn.map(v=>v/l)];
    };
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
      if(rough){this.tri(mt,a[0],b[0],c[0]);this.tri(mt,a[0],c[0],d[0])}
      else{if(j)this.tri(mt,a[0],b[0],c[0],a[1],b[1],c[1]);if(j<rows-1)this.tri(mt,a[0],c[0],d[0],a[1],c[1],d[1])}
    }
  }
  /* roof with a ridge along x or y, eaves at z, and gable walls set back by over */
  gable(roof,wall,x,y,z,w,d,h,axis='x',over=3){
    const P=axis==='x'?(a,b,c)=>[x+a,y+b,c]:(a,b,c)=>[x+b,y+a,c],L=(axis==='x'?w:d)/2,D=(axis==='x'?d:w)/2;
    for(const s of [-1,1]){
      this.quad(roof,P(-L,s*D,z),P(L,s*D,z),P(L,0,z+h),P(-L,0,z+h));
      this.quad(MAT.oak,P(-L,s*D,z),P(L,s*D,z),P(L,s*D,z-1.6),P(-L,s*D,z-1.6));
      this.tri(wall,P(s*(L-over),-D+2,z),P(s*(L-over),D-2,z),P(s*(L-over),0,z+h-2));
      for(const q of [-1,1])this.quad(MAT.oak,P(s*L,q*D,z),P(s*L,0,z+h),P(s*L,0,z+h-2.2),P(s*L,q*D,z-2.2));
    }
    this.tube(MAT.oak,P(-L,0,z+h),P(L,0,z+h),1,1,6);
  }
  spin(ang,s=1){
    const c=Math.cos(ang),k=Math.sin(ang);
    for(const [v,m] of [[this.p,s],[this.n,1]])for(let i=0;i<v.length;i+=3){const x=v[i],y=v[i+1];v[i]=(x*c-y*k)*m;v[i+1]=(x*k+y*c)*m;v[i+2]*=m}
    return this;
  }
}
function raster(M,ax,ay,ad,k,ox,oy,w,h,depth,normal,ids,cut){
  const P=M.p,Q=M.n;
  for(let t=0,i=0;i<P.length;t++,i+=9){
    const x0=(P[i]*ax[0]+P[i+1]*ax[1]+P[i+2]*ax[2]-ox)*k,x1=(P[i+3]*ax[0]+P[i+4]*ax[1]+P[i+5]*ax[2]-ox)*k,x2=(P[i+6]*ax[0]+P[i+7]*ax[1]+P[i+8]*ax[2]-ox)*k;
    const y0=(P[i]*ay[0]+P[i+1]*ay[1]+P[i+2]*ay[2]-oy)*k,y1=(P[i+3]*ay[0]+P[i+4]*ay[1]+P[i+5]*ay[2]-oy)*k,y2=(P[i+6]*ay[0]+P[i+7]*ay[1]+P[i+8]*ay[2]-oy)*k;
    const d0=P[i]*ad[0]+P[i+1]*ad[1]+P[i+2]*ad[2],d1=P[i+3]*ad[0]+P[i+4]*ad[1]+P[i+5]*ad[2],d2=P[i+6]*ad[0]+P[i+7]*ad[1]+P[i+8]*ad[2];
    const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<1e-6)continue;
    const xa=Math.max(0,Math.floor(Math.min(x0,x1,x2))),xb=Math.min(w-1,Math.ceil(Math.max(x0,x1,x2)));
    const ya=Math.max(0,Math.floor(Math.min(y0,y1,y2))),yb=Math.min(h-1,Math.ceil(Math.max(y0,y1,y2)));
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){
      const px=x+.5,py=y+.5,a=((x1-px)*(y2-py)-(x2-px)*(y1-py))/area;if(a<0)continue;
      const b=((x2-px)*(y0-py)-(x0-px)*(y2-py))/area;if(b<0)continue;
      const c=1-a-b;if(c<0)continue;
      const d=a*d0+b*d1+c*d2,o=y*w+x;if(d<=depth[o])continue;
      if(cut&&a*P[i+2]+b*P[i+5]+c*P[i+8]>cut)continue;
      depth[o]=d;
      if(ids){ids[o]=M.m[t]+1;for(let q=0;q<3;q++)normal[o*3+q]=a*Q[i+q]+b*Q[i+3+q]+c*Q[i+6+q]}
    }
  }
}
/* brightness of a material at a point of the model */
function texture(kind,x,y,z,nx,ny,nz){
  const u=Math.abs(nx)>Math.abs(ny)?y:x;
  const tiles=(a,b,tw,th,gap,vary)=>{const r=Math.floor(b/th),q=a/tw+(r&1)*.5,c=Math.floor(q),fa=(q-c)*tw,fb=b-r*th;
    return fa<gap||fb<gap?.66:1-vary/2+hash(c,r,7)*vary+(fb>th-gap?.07:0)};
  switch(kind){
    case'brick':return(nz>.8?tiles(x,y,9,6,.7,.22):tiles(u,z,8,4.4,.7,.26))*(.92+noise(u/9+40,z/9+y/9)*.16);
    case'cobble':return tiles(x,y,5,4,.8,.34);
    case'shingle':{const r=Math.floor(z/3.1),q=u/4.4+(r&1)*.5,c=Math.floor(q),f=z/3.1-r;return(.84+hash(c,r,3)*.26)*(q-c<.12?.72:1)*(f<.22?1.12:f>.82?.62:1)}
    case'plank':{const c=Math.floor(u/4.6),f=u/4.6-c;return(f<.13?.55:.88+hash(c,1,5)*.2)*(.9+noise(u*1.3,z/7+c*9+y/7)*.2)}
    case'wood':return .84+noise((x+y)*.9+50,z*.35+(x-y)*.12+50)*.32;
    case'thatch':return .72+noise(u*1.6+90,z*.22+90)*.55;
    case'plaster':return .9+noise(u/5+20,z/5+20)*.18;
    case'rock':return .72+noise((x+y*.5)/5+60,(z-y*.6)/4+60)*.36+(hash(x*2|0,(y+z)*2|0,4)-.5)*.13;
    case'leaf':return .62+hash(Math.floor(x*.9),Math.floor((y-z)*.9),2)*.72;
    case'needle':return .68+hash(Math.floor(x*1.1),Math.floor(z*.75+y*.3),2)*.62;
  }
  return 1;
}
const MOSS=[.36,.45,.22];
let zBuf=new Float32Array(0),nBuf,idBuf,sunBuf=new Float32Array(0);
function renderModel(M,opt={}){
  const P=M.p,k=RES*SS,ao=opt.ao||6,edge=opt.edge||.62;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
  for(let i=0;i<P.length;i+=3){
    const x=P[i],y=P[i+1],z=P[i+2],sx=x-z*SUN[0]/SUN[2],sy=(y-z*SUN[1]/SUN[2])*VIEW_Y,u=x*SUN_U[0]+y*SUN_U[1],v=x*SUN_V[0]+y*SUN_V[1]+z*SUN_V[2],yy=y*VIEW_Y-z*VIEW_Z;
    x0=Math.min(x0,x,sx);x1=Math.max(x1,x,sx);y0=Math.min(y0,yy,sy);y1=Math.max(y1,yy,sy);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);
  }
  x0=Math.floor(x0)-3;y0=Math.floor(y0)-3;const W1=Math.ceil(x1)+3-x0,H1=Math.ceil(y1)+3-y0,w=W1*k,h=H1*k,n=w*h;
  if(zBuf.length<n){zBuf=new Float32Array(n);nBuf=new Float32Array(n*3);idBuf=new Uint8Array(n)}
  idBuf.fill(0,0,n);
  for(let y=0;y<h;y++)zBuf.fill(((y+.5)/k+y0)*VIEW_Z/VIEW_Y,y*w,y*w+w); // ground plane
  raster(M,[1,0,0],[0,VIEW_Y,-VIEW_Z],[0,VIEW_Z,VIEW_Y],k,x0,y0,w,h,zBuf,nBuf,idBuf,opt.cut);
  const sk=3,sw=Math.ceil((u1-u0)*sk)+4,sh=Math.ceil((v1-v0)*sk)+4;
  if(sunBuf.length<sw*sh)sunBuf=new Float32Array(sw*sh);
  sunBuf.fill(-1e9,0,sw*sh);
  raster(M,SUN_U,SUN_V,SUN,sk,u0-1/sk,v0-1/sk,sw,sh,sunBuf,null,null,opt.cut);
  const img=new ImageData(W1*RES,H1*RES),out=img.data,part=1/(SS*SS),acc=new Float32Array(W1*RES*4),[ux,uy]=SUN_U,[vx,vy,vz]=SUN_V,[lx,ly,lz]=SUN;
  const ringX=[],ringY=[];for(let q=0;q<8;q++){const r=ao*k*(q&1?1:.35);ringX.push(Math.cos(q*.785)*r|0);ringY.push(Math.sin(q*.785)*r|0)} // contact darkening looks at two rings
  for(let y=0;y<h;y++){
    if(y%SS===0)acc.fill(0);
    const sy=(y+.5)/k+y0;
    for(let x=0;x<w;x++){
      const o=y*w+x,id=idBuf[o],d=zBuf[o],X=(x+.5)/k+x0,Y=VIEW_Y*sy+VIEW_Z*d,Z=-VIEW_Z*sy+VIEW_Y*d;
      let nx=0,ny=0,nz=1;
      if(id){nx=nBuf[o*3];ny=nBuf[o*3+1];nz=nBuf[o*3+2];const l=Math.sqrt(nx*nx+ny*ny+nz*nz)*(ny*VIEW_Z+nz*VIEW_Y<0?-1:1)||1;nx/=l;ny/=l;nz/=l}
      else if(opt.flat)continue;
      const bx=X+nx*.7,by=Y+ny*.7,bz=Z+nz*.7,su=((bx*ux+by*uy-u0)*sk+1)|0,sv=((bx*vx+by*vy+bz*vz-v0)*sk+1)|0,sd=bx*lx+by*ly+bz*lz+.4;
      let lit=1;
      if(su>0&&sv>0&&su<sw-1&&sv<sh-1){const a=(sv-1)*sw+su,b=(sv+1)*sw+su;lit=((sunBuf[a-1]<sd)+(sunBuf[a+1]<sd)+(sunBuf[b-1]<sd)+(sunBuf[b+1]<sd))/4}
      let hid=0;
      for(let q=0;q<8;q++){
        const a=x+ringX[q],b=y+ringY[q];if(a<0||b<0||a>=w||b>=h)continue;
        const g=zBuf[b*w+a]-d-ringY[q]/k*(id?0:VIEW_Z/VIEW_Y);if(g>.6&&g<ao*3)hid+=g<ao?g/ao/8:.125;
      }
      const p=((x/SS)|0)*4;
      if(!id){acc[p+3]+=(1-(1-.46*(1-lit))*(1-hid*.75))*part;continue}
      const m=M.mats[id-1],f=m.kind?texture(m.kind,X,Y,Z,nx,ny,nz):1,sun=Math.max(0,nx*lx+ny*ly+nz*lz)*lit,sky=(.5+nz*.16+ny*.08)*(1-hid*.95);
      const hi=m.shine?m.shine*Math.pow(Math.max(0,nx*-.32+ny*.45+nz*.84),18)*lit*.7:0,c=m.kind==='rock'&&nz>.72&&noise(X/6+9,Y/6+9)>.56?MOSS:m.c;
      const rim=((x&&d-zBuf[o-1]>3)||(x<w-1&&d-zBuf[o+1]>3)||(y&&d-zBuf[o-w]>3)?edge:1)*part,dim=1-m.glow,own_=m.glow*1.15;
      acc[p]+=Math.min(1,c[0]*f*((sky*.86+sun*.86)*dim+own_)+hi)*rim;
      acc[p+1]+=Math.min(1,c[1]*f*((sky*.94+sun*.78)*dim+own_)+hi)*rim;
      acc[p+2]+=Math.min(1,c[2]*f*((sky*1.12+sun*.62)*dim+own_)+hi)*rim;
      acc[p+3]+=part;
    }
    if(y%SS===SS-1){
      const row=((y/SS)|0)*W1*RES*4;
      for(let i=0;i<acc.length;i+=4){const a=acc[i+3];if(!a)continue;out[row+i]=acc[i]/a*255;out[row+i+1]=acc[i+1]/a*255;out[row+i+2]=acc[i+2]/a*255;out[row+i+3]=a*255}
    }
  }
  const c=mk(W1*RES,H1*RES);c.getContext('2d').putImageData(img,0,0);
  const lo=mk(W1,H1),g=lo.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,W1,H1); // half size, for normal zoom
  return{cv:c,lo,x:x0,y:y0,w:W1,h:H1};
}
let sharp=true; // draw() sets it: true when the screen shows more than one pixel per map pixel
const put=(S,x,y)=>cx.drawImage(sharp?S.cv:S.lo,x+S.x,y+S.y,S.w,S.h);
const sprites=new Map();
function cached(key,make){let s=sprites.get(key);if(!s)sprites.set(key,s=make());return s}

