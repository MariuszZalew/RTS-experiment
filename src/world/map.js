// Maps and world: the map list, the map generator, new entities and the start of a new game.
const MAPS=[
  {name:'Lake',draw(blob){
    const sx=MW/96,sy=MH/64,by=MH-64,b=(x,y,rx,ry,v)=>blob((x+.5)*sx-.5,(y+.5)*sy-.5,rx*sx,ry*sy,v);
    b(47.5,31.5,8,6,1);                       // central lake
    b(27,38,3,10,2);b(37,13,11,2.6,2);        // ridges
    b(3,42,6,6,3);b(20,60,9,5,3);b(2,61,7,5,3);b(22,47,3,3,3);
    if(by){blob(3,42+by,6,6,3);blob(20,60+by,9,5,3);blob(2,61+by,7,5,3);blob(22,47+by,3,3,3)}
    b(12,23,6,5,3);b(33,55,5,4,3);b(55,60,8,4,3);b(34,27,3,4,3);
    b(4,4,9,6,3);b(48,3,7,4,3);
  }},
  {name:'River',draw(blob){
    const sx=MW/96,sy=MH/64,by=MH-64,b=(x,y,rx,ry,v)=>blob((x+.5)*sx-.5,(y+.5)*sy-.5,rx*sx,ry*sy,v);
    b(47.5,7,3,10,1);b(47.5,31.5,3,7,1);      // river with two fords
    b(29,33,7,2.5,2);b(20,12,3,6,2);
    b(3,42,6,6,3);b(20,60,9,5,3);b(2,61,7,5,3);b(22,47,3,3,3);
    if(by){blob(3,42+by,6,6,3);blob(20,60+by,9,5,3);blob(2,61+by,7,5,3);blob(22,47+by,3,3,3)}
    b(8,28,6,5,3);b(36,54,4,5,3);b(37,20,4,4,3);b(30,4,8,4,3);b(5,5,7,6,3);
  }},
  {name:'Highlands',draw(blob){
    const sx=MW/96,sy=MH/64,by=MH-64,b=(x,y,rx,ry,v)=>blob((x+.5)*sx-.5,(y+.5)*sy-.5,rx*sx,ry*sy,v);
    b(47.5,31.5,3,11,2);b(26,34,8,2.4,2);b(36,10,2.6,8,2); // rock walls with passes
    b(16,20,5,3,1);
    b(3,42,6,6,3);b(20,60,9,5,3);b(2,61,7,5,3);b(22,47,3,3,3);
    if(by){blob(3,42+by,6,6,3);blob(20,60+by,9,5,3);blob(2,61+by,7,5,3);blob(22,47+by,3,3,3)}
    b(38,30,4,4,3);b(34,56,5,4,3);b(54,58,6,4,3);b(5,8,7,7,3);b(24,5,6,4,3);
  }},
  {name:'Random',draw(blob,rnd){
    const s=mapScale(),rs=Math.sqrt(s),by=MH-64,between=(a,b)=>a+rnd()*(b-a);
    const scatter=(n,v,rx0,rx1,ry0,ry1)=>{for(let i=0;i<n;i++)blob(between(0,MW),between(0,MH),between(rx0*rs,rx1*rs),between(ry0*rs,ry1*rs),v)};
    scatter(between(2,4)*s,1,3,8,3,7);                                        // lakes
    scatter(between(1,3)*s,2,7,11,2,3);scatter(between(1,3)*s,2,2,3,7,10);    // ridges across and down
    scatter(between(4,7)*s+(s-1)*6,3,3,7,3,5);
    blob(3,42+by,6,6,3);blob(20,60+by,9,5,3);blob(2,61+by,7,5,3);blob(22,47+by,3,3,3); // the same first forests as on the other maps
  }}
];
const RANDOM_MAP=MAPS.length-1,MAX_SEED=2147483646;
const randomSeed=()=>1+Math.floor(Math.random()*MAX_SEED);
const currentSize=()=>{const i=MAP_SIZES.findIndex(s=>s.w===MW&&s.h===MH);return i>=0?i:0};
function setMapSize(size){
  const s=MAP_SIZES[size]?size:0,cfg=MAP_SIZES[s];
  if(MW===cfg.w&&MH===cfg.h)return s;
  MW=cfg.w;MH=cfg.h;W=MW*TS;H=MH*TS;N=MW*MH;
  terrCv.width=W;terrCv.height=H;fogCv.width=MW;fogCv.height=MH;
  vis=new Uint8Array(N);depthAt=new Float32Array(N);
  gS=new Float32Array(N);par=new Int32Array(N);mark=new Int32Array(N);stampNo=0;
  return s;
}
/* mine top-left tiles for team 0; team 1 mirrors them */
function mapMines(size=currentSize()){
  const sx=MW/96,sy=MH/64,by=MH-64,cfg=MAP_SIZES[size]||MAP_SIZES[0];
  return[[6,45+by],[Math.round(35*sx),Math.round(44*sy)],[Math.round(36*sx),Math.round(32*sy)],...cfg.mines];
}
/* walkable from the base to the enemy and to all outer mines over lanes two tiles wide, without felling trees */
function allConnected(t){
  const open=i=>i%MW<MW-1&&i<N-MW&&!t[i]&&!t[i+1]&&!t[i+MW]&&!t[i+MW+1],start=(MH-12)*MW+15;
  const mines=mapMines(),goals=[11*MW+(MW-16),...mines.slice(1).map(([x,y],k)=>(y-(k===1?1:2))*MW+(x-(k===1?1:2)))];
  const seenAt=new Uint8Array(N),todo=[start];
  while(todo.length){
    const i=todo.pop();
    for(const j of [i-1,i+1,i-MW,i+MW])if(j>=0&&j<N&&!seenAt[j]&&open(j)){seenAt[j]=1;todo.push(j)}
  }
  return goals.every(i=>seenAt[i]);
}
function makeMap(map,seed){
  const t=Array(N).fill(0),wood=Array(N).fill(0),by=MH-64,mines=mapMines();
  let s=map===RANDOM_MAP?seed:12345;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const put=(x,y,v)=>{for(const [a,b] of [[x,y],[MW-1-x,MH-1-y]])if(inMap(a,b)){t[b*MW+a]=v;wood[b*MW+a]=v===3?90:0}};
  const blob=(cx_,cy_,rx,ry,v)=>{for(let y=Math.floor(cy_-ry);y<=cy_+ry;y++)for(let x=Math.floor(cx_-rx);x<=cx_+rx;x++){const d=((x-cx_)/rx)**2+((y-cy_)/ry)**2;if(d<.75+rnd()*.35)put(x,y,v)}};
  const clear=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)put(x,y,0)};
  do{
    t.fill(0);wood.fill(0);MAPS[map].draw(blob,rnd);
    clear(5,46+by,16,13);clear(mines[1][0]-2,mines[1][1]-2,9,8);clear(mines[2][0]-1,mines[2][1]-1,5,5); // the base and the two outer mines
    for(const [mx,my] of mines.slice(3))clear(mx-2,my-2,7,7); // extra expansion mines on larger maps
  }while(map===RANDOM_MAP&&!allConnected(t)); // rnd continues, so each try differs and the seed still fixes the result
  return{t,wood};
}
function add(type,team,x,y,done=true){
  const d=U[type]||B[type]||MINE;
  const e={id:G.nid++,type,team,x,y,hp:done?d.hp:d.hp*.1,maxhp:d.hp,prog:done?1:0,cd:0,order:null,q:[],ang:0,carry:0,ck:null,path:null};
  if(!U[type]){e.queue=[];e.qp=0;e.rally=null;e.tx=Math.round(x/TS-d.size/2);e.ty=Math.round(y/TS-d.size/2);stamp(e,e.id)}
  if(type==='mine')e.gold=(MAP_SIZES[G.size||0]||MAP_SIZES[0]).mineGold;
  G.ents.push(e);byId.set(e.id,e);return e;
}
function stamp(e,v){const s=def(e).size;for(let y=0;y<s;y++)for(let x=0;x<s;x++)occ[(e.ty+y)*MW+e.tx+x]=v}
const addB=(type,team,tx,ty,done)=>add(type,team,(tx+B_SIZE(type)/2)*TS,(ty+B_SIZE(type)/2)*TS,done);
const B_SIZE=t=>(B[t]||MINE).size;
function newGame(diff,map=mapNo,seed=randomSeed(),size=sizeNo){
  size=setMapSize(size);
  const m=makeMap(map,seed),by=MH-64,mines=mapMines(size);
  G={map,seed,size,ents:[],nid:1,res:[{gold:400,wood:250},{gold:400,wood:250}],up:[{weapons:0,armor:0},{weapons:0,armor:0}],terr:m.t,wood:m.wood,explored:Array(N).fill(0),
    t:0,over:null,auto:false,speed:1,paused:false,diff,aiT:0,shots:[],stats:[{made:0,killed:0},{made:0,killed:0}],ai:[{wave:0,next:0},{wave:0,next:DIFF[diff].first}]};
  byId=new Map();occ=new Int32Array(N);sel=[];groups={};fxs=[];mode=null;lastAlert=null;
  for(const team of [0,1]){
    const P=(x,y,s)=>team?[MW-x-s,MH-y-s]:[x,y];
    addB('hq',team,...P(9,50+by,4),true);
    for(const [mx,my] of mines)addB('mine',-1,...P(mx,my,3),true);
    for(let i=0;i<5;i++){
      const p=P(14+i%2,49+by+i,1),w=add('worker',team,(p[0]+.5)*TS,(p[1]+.5)*TS);
      if(i<3)orderGather(w,nearestMine(w));else orderGather(w,null,'wood');
    }
  }
  cam={x:11*TS,y:(52+by)*TS,z:1};centerOn(11*TS,(52+by)*TS);
  fogT=0;uiKey='';unitsKey='';buildTerrain();updateFog();
}

