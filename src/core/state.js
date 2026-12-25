// Shared state: canvases, the current game, camera, selection, input state and interface flags.
const $=id=>document.getElementById(id);
const cv=$('game'),cx=cv.getContext('2d'),mm=$('mini'),mx=mm.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const terrCv=mk(W,H),tx_=terrCv.getContext('2d'),fogCv=mk(MW,MH),fx=fogCv.getContext('2d');
let G,byId=new Map(),occ=new Int32Array(N);
let VW=800,VH=500,cam={x:0,y:0,z:1},sel=[],groups={},mode=null,drag=null,mouse={x:0,y:0,in:false},keys={},pointers=new Map(),pinch=null;
let vis=new Uint8Array(N);
let ME=0,fogT=0,uiKey='',unitsKey='',msgT=0,fxs=[],lastAlert=null,boxMode=false,muted=false,difficulty='normal',mapNo=0,sizeNo=0,lastGroup={k:0,t:0},idleIx=0;

