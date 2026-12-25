// Unit orders: set, queue and finish an order, and choose a mine or a tree.
function setOrder(e,o){e.order=o;e.path=null;e.work=0;e.stuck=0}
function give(e,o,queue){if(queue&&e.order&&e.order.k!=='hold'){if(e.q.length<12)e.q.push(o)}else{e.q=[];setOrder(e,o)}}
function next(e){setOrder(e,e.q.shift()||null)}
function nearestMine(e){
  let best=null,d=1e9;
  for(const m of G.ents)if(m.type==='mine'&&m.gold>0){const q=Math.hypot(m.x-e.x,m.y-e.y);if(q<d){d=q;best=m}}
  return best;
}
function nearestTree(px,py){
  const x=tile(px),y=tile(py);
  for(let r=0;r<Math.max(50,Math.ceil(MW*.6));r++){
    let best=-1,bd=1e9;
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const a=x+dx,b=y+dy;
      if(!inMap(a,b)||G.terr[b*MW+a]!==3)continue;
      if(!(free(a+1,b)||free(a-1,b)||free(a,b+1)||free(a,b-1)))continue;
      const d=Math.hypot(dx,dy);if(d<bd){bd=d;best=b*MW+a}
    }
    if(best>=0)return best;
  }
  return -1;
}
const gatherOrder=(e,m,kind,at)=>{
  if(m)return{k:'gather',res:'gold',id:m.id};
  const t=at!=null?at:nearestTree(e.x,e.y);return t<0?null:{k:'gather',res:'wood',tile:t};
};
function orderGather(e,m,kind,at){setOrder(e,gatherOrder(e,m,kind,at))}

