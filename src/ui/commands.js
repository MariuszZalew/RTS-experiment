// Player commands: what a click on the map orders, and which entities the player sees.
const selected=()=>sel.map(get).filter(Boolean);
const commandable=()=>selected().filter(e=>e.team===ME);
function formation(units,x,y){
  const n=units.length,cols=Math.ceil(Math.sqrt(n)),cx_=units.reduce((a,u)=>a+u.x,0)/n,cy_=units.reduce((a,u)=>a+u.y,0)/n;
  const ang=Math.atan2(y-cy_,x-cx_),c=Math.cos(ang),s=Math.sin(ang);
  // melee in front, ranged and siege behind
  const rank=u=>({knight:0,footman:1,worker:2,archer:3,catapult:4})[u.type];
  return [...units].sort((a,b)=>rank(a)-rank(b)).map((u,i)=>{
    const row=Math.floor(i/cols),rows=Math.ceil(n/cols),across=(i%cols-(Math.min(cols,n-row*cols)-1)/2)*30,back=(row-(rows-1)/2)*30;
    return[u,nearestFree(clamp(x-c*back-s*across,4,W-4),clamp(y-s*back+c*across,4,H-4))];
  });
}
/* right-click / tap: do the sensible thing for whatever is under the cursor */
function command(wx,wy,opt={}){
  const list=commandable();if(!list.length)return;
  const under=opt.hit!==undefined?get(opt.hit)||null:entAt(wx,wy),hit=opt.kind?null:under,ti=clamp(tile(wy),0,MH-1)*MW+clamp(tile(wx),0,MW-1);
  const tree=opt.tree!==undefined?opt.tree:G.terr[ti]===3&&G.explored[ti]?ti:null;
  if(NET.role==='guest'){
    act({a:'cmd',ids:list.map(e=>e.id),x:Math.round(wx),y:Math.round(wy),kind:opt.kind,queue:opt.queue,hit:under?under.id:0,tree});
    fxs.push({k:'ping',x:wx,y:wy,l:.5,m:.5,c:under&&under.team===1-ME?'#ff6a5a':'#8dff7a'});beep('order');return;
  }
  for(const b of list.filter(isB)){b.rally={x:wx,y:wy,id:hit?hit.id:null,tree};fxs.push({k:'ping',x:wx,y:wy,l:.5,m:.5,c:'#ffe27a'})}
  const units=list.filter(isU);if(!units.length){beep('order');return}
  const q=opt.queue,movers=[];let color='#8dff7a';
  const forced=opt.kind;
  if(forced==='amove'){const h=under;if(h&&h.team===1-ME){units.forEach(u=>give(u,{k:'attack',id:h.id},q));color='#ff6a5a'}else movers.push(...units)}
  else if(forced)movers.push(...units);
  else for(const u of units){
    if(hit&&hit.team===1-ME){give(u,{k:'attack',id:hit.id},q);color='#ff6a5a'}
    else if(u.type==='worker'&&hit&&hit.type==='mine'){give(u,gatherOrder(u,hit),q);color='#ffe27a'}
    else if(u.type==='worker'&&tree!=null&&!hit){const o=gatherOrder(u,null,'wood',tree);give(u,o,q);color='#ffe27a'}
    else if(u.type==='worker'&&hit&&hit.team===ME&&isB(hit)&&(hit.prog<1||hit.hp<hit.maxhp)){give(u,{k:'build',id:hit.id},q);color='#ffe27a'}
    else if(u.type==='worker'&&hit&&hit.type==='hq'&&hit.team===ME&&u.carry){const o=gatherOrder(u,u.ck==='gold'?nearestMine(u):null);if(o){o.drop=true;give(u,o,q)}}
    else movers.push(u);
  }
  if(movers.length){
    const k=forced||'move';if(k==='amove'||k==='patrol')color='#ff9a5a';
    for(const [u,p] of formation(movers,wx,wy))give(u,{k,x:p[0],y:p[1],ox:u.x,oy:u.y},q);
  }
  fxs.push({k:'ping',x:wx,y:wy,l:.5,m:.5,c:color});beep('order');
}
const seen=(x,y)=>vis[clamp(tile(y),0,MH-1)*MW+clamp(tile(x),0,MW-1)];
function shown(e){
  if(e.team===ME||G.auto)return true;
  if(isU(e))return seen(e.x,e.y);
  const s=def(e).size;for(let y=0;y<s;y++)for(let x=0;x<s;x++)if(G.explored[(e.ty+y)*MW+e.tx+x])return true;
  return false;
}
function entAt(x,y,slop=5){
  let best=null,d=1e9;
  for(const e of G.ents){
    if(!shown(e))continue;
    const q=isU(e)?Math.hypot(e.x-x,e.y-y)-U[e.type].r:edgeDist(x,y,e)+1;
    if(q<slop&&q<d){d=q;best=e}
  }
  return best;
}

