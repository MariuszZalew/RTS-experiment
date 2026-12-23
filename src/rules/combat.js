// Combat: choice of a target, strikes, damage and retaliation.
function acquire(e,range,unitsFirst=true){
  let best=null,score=1e9;if(def(e).heal)return null;
  for(const o of G.ents){
    if(o.team<0||o.team===e.team||o.hp<=0)continue;
    const d=edgeDist(e.x,e.y,o);if(d>range)continue;
    const s=d+(unitsFirst&&isB(o)&&o.type!=='tower'&&!def(e).vsB?400:0)+(e.type==='ram'&&isU(o)?400:0)+(o.type==='worker'?30:0);
    if(s<score){score=s;best=o}
  }
  return best;
}
function damage(o,amount,from){
  if(o.hp<=0)return;
  if(isU(o))amount=Math.max(1,amount-G.up[o.team].armor*2);
  o.hp-=amount;o.hurt=G.t;
  if(o.hp<=0&&from!=null)G.stats[from].killed++;
  if(o.team===ME){
    if(G.t-(G.warned||-99)>12&&!onScreen(o.x,o.y)){G.warned=G.t;say(isB(o)?'Your base is under attack! (Space to look)':'Your forces are under attack! (Space to look)','alert')}
    lastAlert={x:o.x,y:o.y,t:G.t};
  }
}
function retaliate(o,a){
  if(!a||!isU(o)||o.type==='worker'||o.type==='healer'||o.hp<=0)return;
  const k=o.order&&o.order.k,cur=k==='attack'&&get(o.order.id);
  if(!o.order)o.order={k:'attack',id:a.id,auto:true,hx:o.x,hy:o.y};
  else if(cur&&isB(cur)&&isU(a)&&o.order.auto)o.order.id=a.id;
}
function strike(a,o){
  const t=def(a);a.cd=t.cd;a.ang=Math.atan2(o.y-a.y,o.x-a.x);
  let dmg=t.dmg+(isU(a)?G.up[a.team].weapons*2:0);
  if(t.splash){G.shots.push({x:a.x,y:a.y,sx:a.x,sy:a.y,tx:o.x,ty:o.y,t:0,dur:.9,splash:t.splash,dmg,vsB:t.vsB,team:a.team,from:a.id});beep('shot');return}
  if(t.bonus&&t.bonus[o.type])dmg*=t.bonus[o.type];
  if(isB(o)&&(a.type==='archer'||a.type==='crossbowman'))dmg*=.6;
  if(isB(o)&&t.vsB)dmg*=t.vsB;
  damage(o,dmg,a.team);retaliate(o,a);
  if(t.range>30)fxs.push({k:'arrow',x:a.x,y:a.y,tx:o.x,ty:o.y,l:.18,m:.18});else fxs.push({k:'spark',x:o.x+(a.x-o.x)*.25,y:o.y+(a.y-o.y)*.25,l:.15,m:.15});
  if(onScreen(a.x,a.y)&&seen(a.x,a.y))beep(t.range>30?'shot':'hit');
}
function engage(e,o,dt,canMove=true){
  const t=U[e.type],d=edgeDist(e.x,e.y,o)-t.r,range=t.range;
  if(t.minRange&&d<t.minRange&&isU(o)){
    if(canMove){const a=Math.atan2(e.y-o.y,e.x-o.x);slide(e,Math.cos(a)*t.speed*dt,Math.sin(a)*t.speed*dt)}
    return;
  }
  if(d<=range+2){e.path=null;e.ang=Math.atan2(o.y-e.y,o.x-e.x);if(e.cd<=0)strike(e,o)}
  else if(canMove){
    const goal=isU(o)?[o.x,o.y]:nearestEdge(e,o);
    travel(e,goal[0],goal[1],(x,y)=>edgeDist(x,y,o)-t.r<=range,dt);
  }
}
const nearestEdge=(e,o)=>{const h=half(o)+TS*.5;return[clamp(e.x,o.x-h,o.x+h),clamp(e.y,o.y-h,o.y+h)]};

