// Production and building: train, research, cancel, demolish and place.
function train(b,type){
  const u=U[type],t=b.team,no=m=>{if(t===ME&&!G.auto)say(m,'no');return false};
  if(b.prog<1)return no('Still under construction');
  if(u.req&&!hasDone(t,u.req))return no(`${u.name}s need a ${B[u.req].name}`);
  if(b.queue.length>=5)return no('Queue is full');
  if(!afford(t,u))return no(G.res[t].gold<u.gold?'Not enough gold':'Not enough wood');
  if(supplyUsed(t)+u.sup>supplyCap(t))return no(supplyCap(t)>=maxSupply()?'Supply limit reached':'Build more houses');
  pay(t,u);b.queue.push(type);return true;
}
function research(b,k){
  const t=b.team,l=G.up[t][k],c=upCost(l);
  if(b.prog<1||l>=UP[k].max||G.ents.some(e=>e.team===t&&e.queue&&e.queue.includes(k)))return false;
  if(!afford(t,c)||b.queue.length>=5){if(t===ME&&!G.auto)say('Not enough resources','no');return false}
  pay(t,c);b.queue.push(k);return true;
}
function trade(b,from){
  const t=b.team,to=from==='gold'?'wood':from==='wood'?'gold':null;
  if(!to||b.prog<1)return false;
  if(G.res[t][from]<TRADE_COST){if(t===ME&&!G.auto)say('Not enough '+from,'no');return false}
  G.res[t][from]-=TRADE_COST;G.res[t][to]+=TRADE_GAIN;
  return true;
}
function cancel(b){
  if(!b.queue.length)return;
  const q=b.queue.pop();pay(b.team,UP[q]?upCost(G.up[b.team][q]):U[q],1);if(!b.queue.length)b.qp=0;
}
function scrap(e){
  if(isB(e)&&e.prog<1)pay(e.team,{gold:Math.round(B[e.type].gold*.75),wood:Math.round(B[e.type].wood*.75)},1);
  if(e.queue)while(e.queue.length)cancel(e);
  e.hp=0;
}
function canPlace(type,tx,ty,team){
  const s=B[type].size;
  for(let y=ty-0;y<ty+s;y++)for(let x=tx;x<tx+s;x++){
    if(!free(x,y))return false;
    if(team===ME&&!G.auto&&!NET.applying&&!G.explored[y*MW+x])return false;
  }
  const c={type,x:(tx+s/2)*TS,y:(ty+s/2)*TS};
  return !G.ents.some(o=>isU(o)&&o.team!==team&&edgeDist(o.x,o.y,c)<4);
}
function place(type,team,tx,ty,builders,queue){
  const d=B[type],no=m=>{if(team===ME&&!G.auto)say(m,'no');return null};
  if(d.req&&!hasDone(team,d.req))return no(d.name+' needs a '+B[d.req].name);
  if(!afford(team,d))return no(G.res[team].gold<d.gold?'Not enough gold':'Not enough wood');
  if(!canPlace(type,tx,ty,team))return no("Can't build there");
  pay(team,d);const b=addB(type,team,tx,ty,false);
  for(const w of builders)give(w,{k:'build',id:b.id},queue);
  return b;
}

