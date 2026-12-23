// Maps and world: the map list, the map generator, new entities and the start of a new game.
const MAPS=[
  {name:'Lake',draw(blob){
    blob(47.5,31.5,8,6,1);                    // central lake
    blob(27,38,3,10,2);blob(37,13,11,2.6,2);  // ridges
    blob(3,42,6,6,3);blob(20,60,9,5,3);blob(2,61,7,5,3);blob(22,47,3,3,3);
    blob(12,23,6,5,3);blob(33,55,5,4,3);blob(55,60,8,4,3);blob(34,27,3,4,3);
    blob(4,4,9,6,3);blob(48,3,7,4,3);
  }},
  {name:'River',draw(blob){
    blob(47.5,7,3,10,1);blob(47.5,31.5,3,7,1); // river with two fords
    blob(29,33,7,2.5,2);blob(20,12,3,6,2);
    blob(3,42,6,6,3);blob(20,60,9,5,3);blob(2,61,7,5,3);blob(22,47,3,3,3);
    blob(8,28,6,5,3);blob(36,54,4,5,3);blob(37,20,4,4,3);blob(30,4,8,4,3);blob(5,5,7,6,3);
  }},
  {name:'Highlands',draw(blob){
    blob(47.5,31.5,3,11,2);blob(26,34,8,2.4,2);blob(36,10,2.6,8,2); // rock walls with passes
    blob(16,20,5,3,1);
    blob(3,42,6,6,3);blob(20,60,9,5,3);blob(2,61,7,5,3);blob(22,47,3,3,3);
    blob(38,30,4,4,3);blob(34,56,5,4,3);blob(54,58,6,4,3);blob(5,8,7,7,3);blob(24,5,6,4,3);
  }},
  {name:'Random',draw(blob,rnd){
    const between=(a,b)=>a+rnd()*(b-a),scatter=(n,v,rx0,rx1,ry0,ry1)=>{for(let i=0;i<n;i++)blob(between(0,MW),between(0,MH),between(rx0,rx1),between(ry0,ry1),v)};
    scatter(between(2,4),1,3,8,3,7);                                          // lakes
    scatter(between(1,3),2,7,11,2,3);scatter(between(1,3),2,2,3,7,10);        // ridges across and down
    scatter(between(4,7),3,3,7,3,5);
    blob(3,42,6,6,3);blob(20,60,9,5,3);blob(2,61,7,5,3);blob(22,47,3,3,3);    // the same first forests as on the other maps
  }}
];
const RANDOM_MAP=MAPS.length-1,MAX_SEED=2147483646;
const randomSeed=()=>1+Math.floor(Math.random()*MAX_SEED);
/* walkable from the base to the enemy and to both outer mines over lanes two tiles wide, without felling trees */
function allConnected(t){
  const open=i=>i%MW<MW-1&&i<N-MW&&!t[i]&&!t[i+1]&&!t[i+MW]&&!t[i+MW+1],start=52*MW+15,goals=[11*MW+80,42*MW+33,31*MW+35],seenAt=new Uint8Array(N),todo=[start];
  while(todo.length){
    const i=todo.pop();
    for(const j of [i-1,i+1,i-MW,i+MW])if(j>=0&&j<N&&!seenAt[j]&&open(j)){seenAt[j]=1;todo.push(j)}
  }
  return goals.every(i=>seenAt[i]);
}
function makeMap(map,seed){
  const t=Array(N).fill(0),wood=Array(N).fill(0);
  let s=map===RANDOM_MAP?seed:12345;const rnd=()=>(s=s*16807%2147483647)/2147483647;
  const put=(x,y,v)=>{for(const [a,b] of [[x,y],[MW-1-x,MH-1-y]])if(inMap(a,b)){t[b*MW+a]=v;wood[b*MW+a]=v===3?90:0}};
  const blob=(cx_,cy_,rx,ry,v)=>{for(let y=Math.floor(cy_-ry);y<=cy_+ry;y++)for(let x=Math.floor(cx_-rx);x<=cx_+rx;x++){const d=((x-cx_)/rx)**2+((y-cy_)/ry)**2;if(d<.75+rnd()*.35)put(x,y,v)}};
  const clear=(x0,y0,w,h)=>{for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)put(x,y,0)};
  do{
    t.fill(0);wood.fill(0);MAPS[map].draw(blob,rnd);
    clear(5,46,16,13);clear(33,42,9,8);clear(35,31,5,5); // the base and the two outer mines
  }while(map===RANDOM_MAP&&!allConnected(t)); // rnd continues, so each try differs and the seed still fixes the result
  return{t,wood};
}
function add(type,team,x,y,done=true){
  const d=U[type]||B[type]||MINE;
  const e={id:G.nid++,type,team,x,y,hp:done?d.hp:d.hp*.1,maxhp:d.hp,prog:done?1:0,cd:0,order:null,q:[],ang:0,carry:0,ck:null,path:null};
  if(!U[type]){e.queue=[];e.qp=0;e.rally=null;e.tx=Math.round(x/TS-d.size/2);e.ty=Math.round(y/TS-d.size/2);stamp(e,e.id)}
  if(type==='mine')e.gold=9000;
  G.ents.push(e);byId.set(e.id,e);return e;
}
function stamp(e,v){const s=def(e).size;for(let y=0;y<s;y++)for(let x=0;x<s;x++)occ[(e.ty+y)*MW+e.tx+x]=v}
const addB=(type,team,tx,ty,done)=>add(type,team,(tx+B_SIZE(type)/2)*TS,(ty+B_SIZE(type)/2)*TS,done);
const B_SIZE=t=>(B[t]||MINE).size;
function newGame(diff,map=mapNo,seed=randomSeed()){
  const m=makeMap(map,seed);
  G={map,seed,ents:[],nid:1,res:[{gold:400,wood:250},{gold:400,wood:250}],up:[{weapons:0,armor:0},{weapons:0,armor:0}],terr:m.t,wood:m.wood,explored:Array(N).fill(0),
    t:0,over:null,auto:false,speed:1,paused:false,diff,aiT:0,shots:[],stats:[{made:0,killed:0},{made:0,killed:0}],ai:[{wave:0,next:0},{wave:0,next:DIFF[diff].first}]};
  byId=new Map();occ=new Int32Array(N);sel=[];groups={};fxs=[];mode=null;lastAlert=null;
  for(const team of [0,1]){
    const P=(x,y,s)=>team?[MW-x-s,MH-y-s]:[x,y];
    addB('hq',team,...P(9,50,4),true);
    addB('mine',-1,...P(6,45,3),true);
    addB('mine',-1,...P(35,44,3),true);
    addB('mine',-1,...P(36,32,3),true);
    for(let i=0;i<5;i++){
      const p=P(14+i%2,49+i,1),w=add('worker',team,(p[0]+.5)*TS,(p[1]+.5)*TS);
      if(i<3)orderGather(w,nearestMine(w));else orderGather(w,null,'wood');
    }
  }
  cam={x:11*TS,y:52*TS,z:1};centerOn(11*TS,52*TS);
  fogT=0;uiKey='';unitsKey='';buildTerrain();updateFog();
}

