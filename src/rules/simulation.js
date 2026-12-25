// Simulation: one time step of all units, buildings and shots.
/* true while the healer is busy with a patient, so its order waits */
function healStep(e,dt){
  const u=U[e.type],o=e.order,hold=o&&o.k==='hold';
  if(o&&!hold&&o.k!=='amove'&&o.k!=='patrol')return false;
  e.scan=(e.scan||0)-dt;
  if(e.scan<=0){
    e.scan=.25;e.patient=null;let d=hold?u.range:u.sight*TS*.85;
    for(const f of G.ents)if(f!==e&&f.team===e.team&&isU(f)&&!U[f.type].machine&&f.hp>0&&f.hp<f.maxhp){const q=Math.hypot(f.x-e.x,f.y-e.y);if(q<d){d=q;e.patient=f.id}}
  }
  const p=e.patient&&get(e.patient);if(!p||p.hp<=0||p.hp>=p.maxhp)return false;
  const inRange=(x,y)=>Math.hypot(p.x-x,p.y-y)<=u.range;
  if(!inRange(e.x,e.y)){if(hold)return false;travel(e,p.x,p.y,inRange,dt);return true}
  e.path=null;e.ang=Math.atan2(p.y-e.y,p.x-e.x);
  if(e.cd<=0){e.cd=u.cd;p.hp=Math.min(p.maxhp,p.hp+u.heal);fxs.push({k:'heal',x:p.x,y:p.y,l:.5,m:.5,c:'#8dff7a'})}
  return true;
}
function unitStep(e,dt){
  const u=U[e.type];let o=e.order;
  if(u.heal){
    if(o&&o.k==='attack'){const f=get(o.id);if(!f){next(e);return}o=e.order={k:'amove',x:f.x,y:f.y}} // follows the army instead of fighting
    if(healStep(e,dt))return;
  }
  if(!o){
    if(e.type!=='worker'){e.scan=(e.scan||0)-dt;if(e.scan<=0){e.scan=.3;const f=acquire(e,u.sight*TS*.85);if(f)setOrder(e,{k:'attack',id:f.id,auto:true,hx:e.x,hy:e.y})}}
    return;
  }
  switch(o.k){
    case'move':{
      o.t=(o.t||0)+dt;
      const near=Math.hypot(o.x-e.x,o.y-e.y);
      if(travel(e,o.x,o.y,(x,y)=>Math.hypot(o.x-x,o.y-y)<10,dt)||(near<60&&e.stuck>.4)||(near<40&&o.t>6))next(e);
      else if(o.t>90*mapScale())next(e);
      break}
    case'amove':case'patrol':{
      e.scan=(e.scan||0)-dt;
      if(e.scan<=0){e.scan=.25;const f=acquire(e,Math.max(u.sight*TS*.85,u.range+20));o.foe=f?f.id:null}
      const f=o.foe&&get(o.foe);
      if(f&&f.hp>0){engage(e,f,dt);break}
      if(travel(e,o.x,o.y,(x,y)=>Math.hypot(o.x-x,o.y-y)<30,dt)||(Math.hypot(o.x-e.x,o.y-e.y)<70&&e.stuck>.4)){
        if(o.k==='patrol'){[o.x,o.y,o.ox,o.oy]=[o.ox,o.oy,o.x,o.y];e.path=null}else next(e);
      }
      break}
    case'hold':{
      e.scan=(e.scan||0)-dt;if(e.scan<=0){e.scan=.25;const f=acquire(e,u.range+u.r+4);o.foe=f?f.id:null}
      const f=o.foe&&get(o.foe);if(f&&f.hp>0)engage(e,f,dt,false);
      break}
    case'attack':{
      const f=get(o.id);
      if(!f||f.hp<=0){
        if(o.auto&&o.hx!=null&&!e.q.length)setOrder(e,{k:'amove',x:o.hx,y:o.hy});else next(e);
        break;
      }
      if(o.auto&&o.hx!=null&&Math.hypot(e.x-o.hx,e.y-o.hy)>360){setOrder(e,{k:'move',x:o.hx,y:o.hy});break}
      engage(e,f,dt);
      break}
    case'gather':gatherStep(e,o,dt);break;
    case'build':{
      const b=get(o.id);
      if(!b||(b.prog>=1&&b.hp>=b.maxhp)){
        if(e.q.length)next(e);
        else{const other=G.ents.find(x=>x.team===e.team&&isB(x)&&x.prog<1&&Math.hypot(x.x-e.x,x.y-e.y)<320);
          if(other)setOrder(e,{k:'build',id:other.id});else setOrder(e,gatherOrder(e,b&&b.type==='hq'?nearestMine(e):null)||gatherOrder(e,nearestMine(e)))}
        break;
      }
      const g=nearestEdge(e,b),reach=(x,y)=>edgeDist(x,y,b)<TS*.8;
      if(travel(e,g[0],g[1],reach,dt)){
        const d=B[b.type],inc=dt/d.time;e.ang=Math.atan2(b.y-e.y,b.x-e.x);e.work=(e.work||0)+dt;
        if(b.prog<1){b.prog=Math.min(1,b.prog+inc);b.hp=Math.min(b.maxhp,b.hp+inc*b.maxhp*.9);if(b.prog>=1&&b.team===ME)say(d.name+' complete','done')}
        else b.hp=Math.min(b.maxhp,b.hp+inc*b.maxhp*.5);
      }
      break}
  }
}
function dropOff(e){
  let best=null,d=1e9;
  for(const h of G.ents)if(h.team===e.team&&h.type==='hq'&&h.prog>=1){const q=Math.hypot(h.x-e.x,h.y-e.y);if(q<d){d=q;best=h}}
  return best;
}
function gatherStep(e,o,dt){
  if(e.carry>=10||o.drop&&e.carry>0){
    const h=dropOff(e);if(!h)return;
    const g=nearestEdge(e,h);
    if(travel(e,g[0],g[1],(x,y)=>edgeDist(x,y,h)<TS*.8,dt)){
      const rate=G.mp?1:e.team===1?DIFF[G.diff].rate:G.auto?DEMO.rate:1;
      G.res[e.team][e.ck]+=Math.round(e.carry*rate);e.carry=0;e.path=null;o.drop=false;
    }
    return;
  }
  if(o.res==='gold'){
    let m=get(o.id);
    if(!m||m.gold<=0){m=nearestMine(e);if(!m){next(e);return}o.id=m.id}
    const g=nearestEdge(e,m);
    if(travel(e,g[0],g[1],(x,y)=>edgeDist(x,y,m)<TS*.8,dt)){
      e.work+=dt;e.ang=Math.atan2(m.y-e.y,m.x-e.x);
      if(e.work>2.2){e.work=0;e.ck='gold';e.carry=Math.min(10,m.gold);m.gold-=e.carry;
        if(m.gold<=0){stamp(m,0);m.hp=0}}
    }
  }else{
    let i=o.tile;
    if(G.terr[i]!==3){i=nearestTree((i%MW+.5)*TS,(((i/MW)|0)+.5)*TS);if(i<0){next(e);return}o.tile=i;e.path=null}
    const x=(i%MW+.5)*TS,y=(((i/MW)|0)+.5)*TS;
    if(travel(e,x,y,(px,py)=>Math.hypot(px-x,py-y)<TS*1.5,dt)){
      e.work+=dt;e.ang=Math.atan2(y-e.y,x-e.x);
      if(e.work>2.8){
        e.work=0;e.ck='wood';e.carry=Math.min(10,G.wood[i]);G.wood[i]-=e.carry;
        if(G.wood[i]<=0){G.terr[i]=0;repaint(i%MW,(i/MW)|0)}
      }
    }else if(e.path&&!e.path.length||e.stuck>1){const n=nearestTree(e.x,e.y);if(n>=0)o.tile=n;e.path=null;e.stuck=0}
  }
}
function buildingStep(e,dt){
  if(e.prog<1)return;
  const d=B[e.type];
  if(d.dmg&&e.cd<=0){const f=acquire(e,d.range);if(f){e.cd=d.cd;damage(f,d.dmg,e.team);retaliate(f,e);fxs.push({k:'arrow',x:e.x,y:e.y-12,tx:f.x,ty:f.y,l:.2,m:.2})}}
  if(!e.queue.length)return;
  const q=e.queue[0],up=UP[q],time=up?upCost(G.up[e.team][q]).time:U[q].time;
  e.qp+=dt;if(e.qp<time)return;
  e.qp=0;e.queue.shift();
  if(up){G.up[e.team][q]++;if(e.team===ME)say(`${up.name} level ${G.up[ME][q]} researched`,'done');return}
  const r=e.rally,aim=r?[r.x,r.y]:[e.x,e.y+(e.team?-1:1)*(half(e)+TS)];
  // spawn on the side of the building facing the rally point
  const g=nearestEdge({x:aim[0],y:aim[1]},e),p=nearestFree(g[0],g[1]);
  const n=add(q,e.team,p[0],p[1]);G.stats[e.team].made++;
  if(r){
    const target=r.id&&get(r.id);
    if(q==='worker'&&target&&target.type==='mine')orderGather(n,target);
    else if(q==='worker'&&r.tree!=null)orderGather(n,null,'wood',r.tree);
    else setOrder(n,{k:q==='worker'?'move':'amove',x:r.x,y:r.y});
  }else if(q==='worker'){const m=nearestMine(n);setOrder(n,gatherOrder(n,m&&Math.hypot(m.x-n.x,m.y-n.y)<500?m:null))}
}
function separate(){
  const L=G.ents.filter(isU),grid=new Map();
  const ghost=e=>e.order&&(e.order.k==='gather'&&!(e.work>0));
  for(const a of L){const k=tile(a.x/2)+','+tile(a.y/2);(grid.get(k)||grid.set(k,[]).get(k)).push(a)}
  for(const a of L){
    if(!freeAt(a.x,a.y)){const p=nearestFree(a.x,a.y);a.x=p[0];a.y=p[1];a.path=null}
    if(ghost(a))continue;
    const gx=tile(a.x/2),gy=tile(a.y/2);
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const b of grid.get((gx+i)+','+(gy+j))||[]){
      if(b.id<=a.id||ghost(b))continue;
      const min=U[a.type].r+U[b.type].r,dx=b.x-a.x||.1,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>=min)continue;
      const p=(min-d)*.35,ux=dx/d,uy=dy/d;
      const am=a.order&&a.order.k!=='hold',bm=b.order&&b.order.k!=='hold';
      const wa=am===bm?1:am?.5:1.5,wb=2-wa;
      slide(a,-ux*p*wa,-uy*p*wa);slide(b,ux*p*wb,uy*p*wb);
    }
  }
}
function shotsStep(dt){
  for(const s of G.shots){
    s.t+=dt;const k=Math.min(1,s.t/s.dur);s.x=s.sx+(s.tx-s.sx)*k;s.y=s.sy+(s.ty-s.sy)*k;
    if(k>=1){
      for(const o of G.ents){
        if(o.team<0||o.team===s.team||edgeDist(s.tx,s.ty,o)>s.splash)continue;
        damage(o,s.dmg*(isB(o)?s.vsB:1),s.team);const a=get(s.from);if(a)retaliate(o,a);
      }
      fxs.push({k:'boom',x:s.tx,y:s.ty,l:.4,m:.4,r:s.splash});if(seen(s.tx,s.ty)&&onScreen(s.tx,s.ty))beep('boom');s.dead=true;
    }
  }
  G.shots=G.shots.filter(s=>!s.dead);
}
function update(dt){
  G.t+=dt;
  for(const e of G.ents){e.px=e.x;e.py=e.y}
  for(const e of G.ents){
    if(e.hp<=0)continue;
    e.cd-=dt;
    if(isU(e))unitStep(e,dt);else if(isB(e))buildingStep(e,dt);
  }
  separate();shotsStep(dt);
  if(G.ents.some(e=>e.hp<=0)){
    G.ents=G.ents.filter(e=>{
      if(e.hp>0)return true;
      byId.delete(e.id);if(e.type!=='mine'&&!isU(e))stamp(e,0);
      fxs.push({k:'boom',x:e.x,y:e.y,l:.5,m:.5,r:isU(e)?14:half(e)});
      if(isB(e))rubble(e.x,e.y,half(e));
      return false;
    });
    sel=sel.filter(id=>byId.has(id));
  }
  G.aiT-=dt;
  if(G.aiT<=0&&!G.mp){G.aiT=1;brain(1,DIFF[G.diff]);if(G.auto)brain(0,DEMO)}
  if(!G.ents.some(e=>e.type==='hq'&&e.team===1))finish(ME===0);
  else if(!G.ents.some(e=>e.type==='hq'&&e.team===0))finish(ME===1);
}

