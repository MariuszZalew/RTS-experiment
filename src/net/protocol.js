/* =============== two players =============== */
/* The host runs the whole game. Each side only writes its own "presence" on the
   artifact's live channel: the host a packed copy of the game, the guest a list
   of orders (re-sent until the host has confirmed them). */
let room=null,roomTried=false,lobbyOpen=false;
const NET={role:null,peer:null,match:0,seq:0,ack:0,cmds:[],applying:false,msg:[0,''],seenMsg:0,last:0,speed:1,wait:0};
/* PeerJS refuses messages of 16300 bytes, the artifact channel stops at 4096 */
const maxPacket=()=>room===Direct?15000:4090;
const TYPE_IDS=['worker','footman','archer','knight','catapult','hq','house','barracks','tower','forge','workshop','mine','crossbowman','healer','ram'];
let treeList=[],treeMap='';
function trees(){
  const map=G.map+':'+G.seed;
  if(map!==treeMap){treeMap=map;treeList=makeMap(G.map,G.seed).t.reduce((a,v,i)=>(v===3&&a.push(i),a),[])}
  return treeList;
}
const b64=a=>btoa(String.fromCharCode(...a)),unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const myPeer=()=>{const p=room&&room.peers().find(p=>p.sameTab);return p&&p.peer};
const publish=o=>{if(room)room.presence(o).catch(()=>{})};

/* orders go through act(): run here, or send to the host */
function act(c){
  if(NET.role!=='guest')return run(c);
  if(JSON.stringify([...NET.cmds,c]).length>maxPacket()-490)return say('Connection is slow, order not sent','no');
  c.n=++NET.seq;NET.cmds.push(c);
  publish({cmds:NET.cmds.slice()});
}
function run(c){
  const b=c.id&&get(c.id),mineB=b&&b.team===ME&&isB(b),units=commandable().filter(isU);
  if(c.a==='cmd')command(c.x,c.y,{kind:c.kind,queue:c.queue,hit:c.hit,tree:c.tree});
  else if(c.a==='pause'){G.paused=!!c.on;sync()}
  else if(c.a==='hold')units.forEach(u=>give(u,{k:'hold'}));
  else if(c.a==='stop')units.forEach(u=>{u.q=[];setOrder(u,null)});
  else if(c.a==='place'){const w=units.filter(u=>u.type==='worker');if(w.length&&B[c.type])place(c.type,ME,c.tx|0,c.ty|0,[w[0]],c.queue)}
  else if(c.a==='train'){if(mineB&&(B[b.type].trains||[]).includes(c.u))train(b,c.u)}
  else if(c.a==='research'){if(mineB&&b.type==='forge'&&UP[c.k])research(b,c.k)}
  else if(c.a==='cancel'){if(mineB)cancel(b)}
  else if(c.a==='scrap'){const e=get(c.id);if(e&&e.team===ME)scrap(e)}
}
function applyRemote(c){
  const keep=[sel,mode],n=fxs.length;
  ME=1;sel=Array.isArray(c.ids)?c.ids:[];NET.applying=true;
  try{run(c)}catch(err){console.warn('bad order',err)}
  finally{ME=0;[sel,mode]=keep;NET.applying=false;fxs.length=n}
  if(c.a==='pause')say(G.paused?'The other player paused the game':'The other player resumed the game');
}

/* ---- host: pack and publish ---- */
function pack(){
  const bytes=[],two=v=>bytes.push(v>>8&255,v&255),q=[];
  for(const e of G.ents){
    const t=TYPE_IDS.indexOf(e.type),u=isU(e);
    two(e.id);bytes.push(t|(e.team<0?2:e.team)<<4);two(Math.round(e.x));two(Math.round(e.y));
    two(e.type==='mine'?e.gold:Math.max(0,Math.ceil(e.hp)));
    bytes.push(u?Math.round((e.ang+Math.PI)/(2*Math.PI)*255)&255:Math.floor(e.prog*255));
    bytes.push(u?(e.cd>U[e.type].cd-.25?1:0)|(e.work>0?2:0)|(e.carry?4:0)|(e.ck==='gold'?8:0)|(e.order?0:16):0);
    if(e.team===1&&isB(e)&&(e.queue.length||e.rally))q.push([e.id,Math.round(e.qp*10),e.queue,e.rally?Math.round(e.rally.x):0,e.rally?Math.round(e.rally.y):0]);
  }
  const list=trees(),bits=new Uint8Array(Math.ceil(list.length/8));
  list.forEach((i,k)=>{if(G.terr[i]!==3)bits[k>>3]|=1<<(k&7)});
  const arrows=fxs.filter(f=>f.k==='arrow'&&!f.sent).slice(-10).map(f=>(f.sent=true,[f.x,f.y,f.tx,f.ty].map(Math.round)));
  return{m:NET.match,map:G.map,sd:G.seed,sp:G.speed,ack:NET.ack,t:Math.round(G.t*10)/10,r:[G.res[1].gold,G.res[1].wood],up:G.up,pz:G.paused,
    w:G.over?(G.over==='win'?0:1):null,st:G.stats[1],mg:NET.msg,e:b64(bytes),q,tr:b64(bits),ar:arrows,
    sh:G.shots.slice(-8).map(s=>[s.sx,s.sy,s.tx,s.ty,s.t*100].map(Math.round))};
}
function sendState(){
  const p={mp:{h:1,g:NET.peer},s:pack()};
  if(JSON.stringify(p).length>maxPacket()-90){p.s.ar=[];p.s.sh=[]}
  if(JSON.stringify(p).length>maxPacket()){NET.tooBig=true;say('Too many units and buildings to sync');return}
  publish(p);
}

/* ---- guest: unpack ---- */
/* values from the other player end up in the page's HTML, so they must be numbers */
const int=v=>Math.floor(Number(v))||0;
const levels=u=>({weapons:int(u.weapons),armor:int(u.armor)});
function unpack(s){
  if(s.m!==NET.match){ // first packet of a match
    NET.match=s.m;NET.seenMsg=s.mg[0];ME=1;newGame('normal',MAPS[s.map]?s.map:0,clamp(int(s.sd),1,MAX_SEED));G.mp=true;G.speed=speeds.includes(s.sp)?s.sp:1;G.ents=[];byId=new Map();occ=new Int32Array(N);lobbyOpen=false;closeCard();
    NET.fresh=true;say('You are RED, starting top right. Destroy the blue headquarters.');
  }
  NET.last=performance.now();
  NET.cmds=NET.cmds.filter(c=>c.n>s.ack);
  if(G.paused!==!!s.pz){G.paused=!!s.pz;sync();say(G.paused?'Game paused':'Game resumed')}
  G.t=Number(s.t)||0;G.res[1]={gold:int(s.r[0]),wood:int(s.r[1])};G.stats[1]={made:int(s.st.made),killed:int(s.st.killed)};
  if(s.up[1].weapons>G.up[1].weapons||s.up[1].armor>G.up[1].armor)say('Upgrade researched','done');
  G.up=[levels(s.up[0]),levels(s.up[1])];
  const d=unb64(s.e),alive=new Set(),extra=new Map(s.q.map(q=>[q[0],q]));
  for(let o=0;o+10<d.length;o+=11){
    const two=i=>d[o+i]<<8|d[o+i+1],id=two(0),type=TYPE_IDS[d[o+2]&15],team=d[o+2]>>4,x=two(3),y=two(5),hp=two(7),b=d[o+9],f=d[o+10];
    alive.add(id);let e=byId.get(id);
    if(!e){
      e=add(type,team===2?-1:team,x,y);byId.delete(e.id);e.id=id;byId.set(id,e);if(!isU(e))stamp(e,id);
      e.nx=x;e.ny=y;e.hp=hp;e.prog=U[type]||type==='mine'?1:b/255;
    }
    if(type==='mine'){e.gold=hp;continue}
    if(isU(e)){
      e.nx=x;e.ny=y;e.ang=b/255*2*Math.PI-Math.PI;
      if(f&1&&!(e.atk&1))e.cd=U[type].cd;
      e.atk=f;e.work=f&2?e.work||.01:0;e.carry=f&4?10:0;e.ck=f&8?'gold':'wood';e.order=f&16?null:{k:'busy'};
    }else{
      const p=b/255;
      if(e.prog<1&&p>=1&&e.team===1)say(def(e).name+' complete','done');
      e.prog=p;
      const q=extra.get(id);e.queue=q?q[2].filter(k=>Object.hasOwn(U,k)||Object.hasOwn(UP,k)):[];e.qp=q?q[1]/10:0;e.rally=q&&q[3]?{x:q[3],y:q[4]}:null;
    }
    if(hp<e.hp){e.hurt=G.t;if(e.team===1){if(G.t-(G.warned||-99)>12&&!onScreen(e.x,e.y)){G.warned=G.t;say('You are under attack! (Space to look)','alert')}lastAlert={x:e.x,y:e.y,t:G.t}}}
    e.hp=hp;
  }
  G.ents=G.ents.filter(e=>{
    if(alive.has(e.id))return true;
    byId.delete(e.id);if(!isU(e)){stamp(e,0);if(isB(e))rubble(e.x,e.y,half(e))}
    fxs.push({k:'boom',x:e.x,y:e.y,l:.5,m:.5,r:isU(e)?14:half(e)});return false;
  });
  sel=sel.filter(id=>byId.has(id));
  const bits=unb64(s.tr);
  trees().forEach((i,k)=>{if(bits[k>>3]&1<<(k&7)&&G.terr[i]===3){G.terr[i]=0;repaint(i%MW,(i/MW)|0)}});
  G.shots=s.sh.map(a=>({sx:a[0],sy:a[1],tx:a[2],ty:a[3],t:a[4]/100,dur:.9,x:a[0],y:a[1]}));
  for(const a of s.ar)fxs.push({k:'arrow',x:a[0],y:a[1],tx:a[2],ty:a[3],l:.18,m:.18});
  if(NET.fresh){NET.fresh=false;const h=own(1,'hq')[0];if(h)centerOn(h.x,h.y);updateFog()}
  if(s.mg[0]>NET.seenMsg){NET.seenMsg=s.mg[0];say(String(s.mg[1]),'no')}
  if(s.w!=null&&!G.over)finish(s.w===1);
}
/* smooth movement between packets */
function guestStep(dt){
  if(!G.paused&&!G.over&&!NET.wait){
    const real=dt;dt*=G.speed;G.t+=dt;const k=Math.min(1,real*12);
    for(const e of G.ents){if(!isU(e))continue;e.x+=(e.nx-e.x)*k;e.y+=(e.ny-e.y)*k;e.cd-=dt;if(e.work>0)e.work+=dt}
    for(const s of G.shots){s.t+=dt;const p=Math.min(1,s.t/s.dur);s.x=s.sx+(s.tx-s.sx)*p;s.y=s.sy+(s.ty-s.sy)*p;if(p>=1){s.dead=true;fxs.push({k:'boom',x:s.tx,y:s.ty,l:.4,m:.4,r:48})}}
    G.shots=G.shots.filter(s=>!s.dead);
    if(performance.now()-NET.last>3000){say('Waiting for the host…')}
  }
}

