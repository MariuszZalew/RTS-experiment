// Helpers that all parts use: entity lookup, tiles, distances, supply and costs.
const get=id=>byId.get(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const tile=v=>Math.floor(v/TS);
const inMap=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
const free=(x,y)=>inMap(x,y)&&!G.terr[y*MW+x]&&!occ[y*MW+x];
const freeAt=(px,py)=>free(tile(px),tile(py));
const half=e=>def(e).size*TS/2;
/* distance from a point to the edge of an entity */
function edgeDist(x,y,o){
  if(isU(o))return Math.hypot(o.x-x,o.y-y)-U[o.type].r;
  const h=half(o);return Math.hypot(Math.max(Math.abs(x-o.x)-h,0),Math.max(Math.abs(y-o.y)-h,0));
}
const own=(team,type)=>G.ents.filter(e=>e.team===team&&(!type||e.type===type));
/* the artifact channel drops packets above 4096 bytes, and two armies of 100 do not fit */
const maxSupply=()=>G.mp&&room!==Direct?80:100;
const supplyCap=t=>Math.min(maxSupply(),own(t).reduce((n,e)=>n+(isB(e)&&e.prog>=1?B[e.type].sup||0:0),0));
const supplyUsed=t=>own(t).reduce((n,e)=>n+(isU(e)?U[e.type].sup:0)+(e.queue?e.queue.reduce((a,q)=>a+(U[q]?U[q].sup:0),0):0),0);
const hasDone=(t,type)=>G.ents.some(e=>e.team===t&&e.type===type&&e.prog>=1);
const afford=(t,c)=>G.res[t].gold>=c.gold&&G.res[t].wood>=c.wood;
const pay=(t,c,s=-1)=>{G.res[t].gold+=s*c.gold;G.res[t].wood+=s*c.wood};

