// Computer player: economy, construction, army, defense and attack.
function findSpot(type,hq,team){
  const s=B[type].size,dir=team?-1:1,bx=hq.tx+(type==='tower'?3*dir+1:0),by=hq.ty+(type==='tower'?-3*dir+1:0);
  for(let r=type==='tower'?2:5;r<20;r++){
    const c=[];
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
      const x=bx+dx,y=by+dy;let ok=true;
      // keep a one-tile lane around every building
      for(let j=-1;j<=s&&ok;j++)for(let i=-1;i<=s;i++)if(!free(x+i,y+j)){ok=false;break}
      if(ok&&canPlace(type,x,y,team))c.push([x,y,dx*dir*-1+dy*dir+Math.random()*3]);
    }
    if(c.length){c.sort((a,b)=>a[2]-b[2]);return c[0]}
  }
  return null;
}
function brain(t,p){
  const mineE=own(t),hq=mineE.find(e=>e.type==='hq');if(!hq)return;
  const S=G.ai[t],R=G.res[t],W_=mineE.filter(e=>e.type==='worker'),count=k=>mineE.filter(e=>e.type===k).length,done=k=>mineE.filter(e=>e.type===k&&e.prog>=1);
  const army=mineE.filter(e=>isU(e)&&e.type!=='worker');
  // economy: keep a healthy split between gold and wood
  let onGold=W_.filter(w=>w.order&&w.order.res==='gold').length,onWood=W_.filter(w=>w.order&&w.order.res==='wood').length;
  const wantWood=R.wood<R.gold*.8;
  for(const w of W_){
    if(w.order)continue;
    const m=nearestMine(w);
    if(m&&onGold<=onWood+(wantWood?-1:2)){orderGather(w,m);onGold++}else{orderGather(w,null,'wood');onWood++}
  }
  const move=(from,to)=>{const w=W_.find(w=>w.order&&w.order.res===from);if(w){to==='gold'?orderGather(w,nearestMine(w)):orderGather(w,null,'wood')}};
  if(R.wood>R.gold+250&&onWood>3&&nearestMine(hq))move('wood','gold');
  else if(R.gold>R.wood+250&&onGold>3)move('gold','wood');
  if(W_.length<p.workers&&!hq.queue.length&&hq.prog>=1)train(hq,'worker');
  // construction
  const pending=mineE.filter(e=>isB(e)&&e.prog<1);
  for(const b of pending)if(!W_.some(w=>w.order&&w.order.id===b.id)){const w=W_.find(w=>!w.order||w.order.k==='gather');if(w)setOrder(w,{k:'build',id:b.id})}
  const builder=W_.find(w=>w.order&&w.order.k==='gather');
  if(builder&&pending.length<2){
    const cap=supplyCap(t),need=type=>{const s=findSpot(type,hq,t);if(s)place(type,t,s[0],s[1],[builder],false)};
    let want=null;
    if(cap-supplyUsed(t)<=4&&cap<maxSupply()&&!pending.some(e=>e.type==='house'))want='house';
    else if(count('barracks')<1)want='barracks';
    else if(count('tower')<Math.min(1,p.towers)&&G.t>90)want='tower';
    else if(count('forge')<1&&army.length>=4)want='forge';
    else if(count('barracks')<p.barracks&&R.gold>220)want='barracks';
    else if(count('tower')<p.towers&&G.t>200)want='tower';
    else if(count('workshop')<1&&done('forge').length&&army.length>=7)want='workshop';
    else if(count('market')<1&&done('forge').length&&(R.gold>500&&R.wood<150||R.wood>500&&R.gold<150))want='market';
    if(want&&afford(t,B[want]))need(want);
  }
  // army
  const queued=type=>mineE.reduce((n,e)=>n+(e.queue?e.queue.filter(q=>q===type).length:0),0);
  for(const b of done('workshop'))if(!b.queue.length){
    const c=count('catapult')+queued('catapult'),m=count('ram')+queued('ram');
    if(m<2&&c>m)train(b,'ram');else if(c<4)train(b,'catapult');
  }
  const saving=(!count('forge')&&army.length>=6)||(done('forge').length&&!count('workshop')&&army.length>=9);
  if(!saving)for(const b of done('barracks')){
    if(b.queue.length>=2)continue;
    const f=count('footman')+queued('footman'),a=count('archer')+queued('archer'),k=count('knight')+queued('knight');
    let type=a<f?'archer':'footman';
    if(done('forge').length&&k<(f+a)*.4&&afford(t,U.knight))type='knight';
    if(count('crossbowman')+queued('crossbowman')<G.ents.filter(e=>e.team===1-t&&e.type==='knight').length)type='crossbowman';
    if(done('forge').length&&count('healer')+queued('healer')<Math.floor(army.length/8))type='healer';
    if(!afford(t,U[type]))type='footman';
    if(afford(t,U[type])&&supplyUsed(t)+U[type].sup<=supplyCap(t))train(b,type);
  }
  for(const b of done('forge'))if(!b.queue.length&&army.length>=6){
    const k=G.up[t].weapons<=G.up[t].armor||G.up[t].armor>=UP.armor.max?'weapons':'armor';
    if(G.up[t][k]<UP[k].max&&afford(t,upCost(G.up[t][k]))&&R.gold>200)research(b,k);
  }
  const mkt=done('market')[0];
  if(mkt){if(R.gold>600&&R.wood<150)trade(mkt,'gold');else if(R.wood>600&&R.gold<150)trade(mkt,'wood')}
  // defend, then attack
  const bases=mineE.filter(isB);
  const threat=G.ents.find(e=>e.team===1-t&&isU(e)&&bases.some(b=>edgeDist(e.x,e.y,b)<260));
  if(threat){
    for(const u of army)if(!u.order||u.order.k==='move'||(u.order.wave&&Math.hypot(u.x-hq.x,u.y-hq.y)<900))setOrder(u,{k:'amove',x:threat.x,y:threat.y});
    return;
  }
  const foe=G.ents.find(e=>e.team===1-t&&e.type==='hq');if(!foe)return;
  const rally=nearestFree(hq.x+(t?-7:7)*TS,hq.y+(t?5:-5)*TS);
  const idle=army.filter(u=>!u.order),sup=idle.reduce((n,u)=>n+U[u.type].sup,0);
  const size=Math.min(p.wave+S.wave*p.grow,34);
  if(G.t>=S.next&&(sup>=size||supplyUsed(t)>=maxSupply()-3&&sup>10)){
    for(const u of idle)setOrder(u,{k:'amove',x:foe.x,y:foe.y,wave:true});
    S.wave++;S.next=G.t+p.gap*MAP_SIZES[G.size||0].gap;
    if(t===1&&!G.auto)say('The enemy army is on the march!','alert');
  }else for(const u of army){
    if(!u.order&&Math.hypot(u.x-rally[0],u.y-rally[1])>180)setOrder(u,{k:'amove',x:rally[0]+(u.id%5-2)*26,y:rally[1]+(u.id%3-1)*26});
  }
  // stragglers that reached an empty spot keep pushing
  for(const u of idle)if(Math.hypot(u.x-foe.x,u.y-foe.y)<700)setOrder(u,{k:'amove',x:foe.x,y:foe.y,wave:true});
}

