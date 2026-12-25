// Pathfinding, and the movement of a unit along its path.
function lineClear(x0,y0,x1,y1,r){
  const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d/8)||1,ox=d?-(y1-y0)/d*r*.8:0,oy=d?(x1-x0)/d*r*.8:0;
  for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;if(!freeAt(x,y)||!freeAt(x+ox,y+oy)||!freeAt(x-ox,y-oy))return false}
  return true;
}
let gS=new Float32Array(N),par=new Int32Array(N),mark=new Int32Array(N);let stampNo=0;
/* A*: walk toward (gx,gy) until done(px,py); returns waypoints (partial if unreachable) */
function findPath(sx,sy,gx,gy,done){
  stampNo+=2;const open=[],push=(i,f)=>{let k=open.length;open.push([f,i]);while(k){const p=(k-1)>>1;if(open[p][0]<=f)break;open[k]=open[p];k=p}open[k]=[f,i]};
  const pop=()=>{const top=open[0],last=open.pop();if(open.length){let k=0;for(;;){let c=2*k+1;if(c>=open.length)break;if(c+1<open.length&&open[c+1][0]<open[c][0])c++;if(open[c][0]>=last[0])break;open[k]=open[c];k=c}open[k]=last}return top[1]};
  const hx=clamp(tile(gx),0,MW-1),hy=clamp(tile(gy),0,MH-1),heur=(x,y)=>{const a=Math.abs(x-hx),b=Math.abs(y-hy);return Math.max(a,b)+.414*Math.min(a,b)};
  const s=clamp(tile(sy),0,MH-1)*MW+clamp(tile(sx),0,MW-1);
  gS[s]=0;mark[s]=stampNo;par[s]=-1;push(s,0);let best=s,bh=1e9,found=-1,count=0;
  const limit=Math.max(5000,Math.round(5000*mapScale()*mapScale()));
  while(open.length&&count<limit){
    const i=pop();if(mark[i]===stampNo+1)continue;mark[i]=stampNo+1;count++;
    const x=i%MW,y=(i/MW)|0,h=heur(x,y);
    if(done((x+.5)*TS,(y+.5)*TS)){found=i;break}
    if(h<bh){bh=h;best=i}
    for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
      if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;
      if(!free(nx,ny)||(dx&&dy&&(!free(x+dx,y)||!free(x,y+dy))))continue;
      const j=ny*MW+nx,g=gS[i]+(dx&&dy?1.414:1);
      if(mark[j]===stampNo+1||(mark[j]===stampNo&&gS[j]<=g))continue;
      mark[j]=stampNo;gS[j]=g;par[j]=i;push(j,g+heur(nx,ny)*1.05);
    }
  }
  const out=[];for(let i=found>=0?found:best;i!==s&&i>=0;i=par[i])out.push([(i%MW+.5)*TS,(((i/MW)|0)+.5)*TS]);
  return out.reverse();
}
function nearestFree(px,py){
  const x=clamp(tile(px),0,MW-1),y=clamp(tile(py),0,MH-1);
  if(free(x,y))return[clamp(px,2,W-2),clamp(py,2,H-2)];
  for(let r=1;r<30;r++){
    let best=null,bd=1e9;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r||!free(x+dx,y+dy))continue;
      const qx=(x+dx+.5)*TS,qy=(y+dy+.5)*TS,d=Math.hypot(qx-px,qy-py);if(d<bd){bd=d;best=[qx,qy]}
    }
    if(best)return best;
  }
  return[px,py];
}
/* move unit e toward goal; reach(px,py) says when it is close enough */
function travel(e,gx,gy,reach,dt){
  if(reach(e.x,e.y)){e.path=null;return true}
  const u=U[e.type];
  e.repath=(e.repath||0)-dt;
  if(!e.path||e.repath<=0&&(Math.hypot(gx-e.gx,gy-e.gy)>TS||!e.path.length)){
    e.gx=gx;e.gy=gy;e.repath=.6+(e.id%7)*.05;
    e.path=lineClear(e.x,e.y,gx,gy,u.r)?[[gx,gy]]:findPath(e.x,e.y,gx,gy,reach);
  }
  // skip waypoints that are directly reachable
  while(e.path.length>1&&lineClear(e.x,e.y,e.path[1][0],e.path[1][1],u.r))e.path.shift();
  const p=e.path[0];
  if(!p){e.stuck=(e.stuck||0)+dt;return false}
  const dx=p[0]-e.x,dy=p[1]-e.y,d=Math.hypot(dx,dy),s=u.speed*dt;
  e.ang=Math.atan2(dy,dx);
  const ox=e.x,oy=e.y;
  if(d<=s){slide(e,dx,dy);e.path.shift()}else slide(e,dx/d*s,dy/d*s);
  if(Math.hypot(e.x-ox,e.y-oy)<s*.3&&d>s){e.stuck=(e.stuck||0)+dt;if(e.stuck>.7){e.path=null;e.stuck=0}}else e.stuck=0;
  return false;
}
function slide(e,dx,dy){
  const nx=clamp(e.x+dx,4,W-4),ny=clamp(e.y+dy,4,H-4);
  if(freeAt(nx,ny)){e.x=nx;e.y=ny}else if(freeAt(nx,e.y))e.x=nx;else if(freeAt(e.x,ny))e.y=ny;
}

