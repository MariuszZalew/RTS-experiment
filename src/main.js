// Main loop: one frame, window size, load of a saved game, and the start of the page.
let last=performance.now(),acc=0;
function frame(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!menuOpen){
    const sp=800*dt/cam.z;
    let dx=(keys.arrowright?1:0)-(keys.arrowleft?1:0),dy=(keys.arrowdown?1:0)-(keys.arrowup?1:0);
    if(mouse.in&&!drag&&matchMedia('(pointer:fine)').matches){
      if(mouse.x<12)dx=-1;if(mouse.x>VW-12)dx=1;if(mouse.y<12)dy=-1;if(mouse.y>VH-12)dy=1;
    }
    if(dx||dy){cam.x+=dx*sp;cam.y+=dy*sp;clampCam()}
  }
  if(NET.role==='guest'&&G.mp){guestStep(dt);for(const f of fxs)f.l-=dt;fxs=fxs.filter(f=>f.l>0)}
  else if(G.mp){hostStep();for(const f of fxs)f.l-=dt;fxs=fxs.filter(f=>f.l>0)}
  else if(!G.paused&&!menuOpen){
    acc+=dt*G.speed;let n=0;
    while(acc>=1/30&&!G.over&&n++<16){update(1/30);acc-=1/30}
    acc=Math.min(acc,.1);
    for(const f of fxs)f.l-=dt;fxs=fxs.filter(f=>f.l>0);
  }
  if((fogT-=dt)<=0){fogT=.2;updateFog()}
  if((msgT-=dt)<=0)$('msg').style.opacity=0;
  if(NET.role==='guest')draw();else drawBetween(clamp((G.mp?owed:acc)*30,0,1));
  ui();warmUp(menuOpen||G.paused?9:3);
  requestAnimationFrame(frame);
}
function resize(){
  const r=$('stage').getBoundingClientRect(),d=devicePixelRatio||1;
  VW=r.width;VH=r.height;cv.width=VW*d;cv.height=VH*d;clampCam();
}
function restore(saved){
  const sz=saved.G.size||0;
  newGame(saved.G.diff,saved.G.map||0,saved.G.seed,sz);
  G=saved.G;G.map=G.map||0;G.size=sz;sizeNo=sz;byId=new Map(G.ents.map(e=>[e.id,e]));occ=new Int32Array(N);
  for(const e of G.ents)if(!isU(e))stamp(e,e.id);
  cam=saved.cam;groups=saved.groups||{};clampCam();buildTerrain();updateFog();
}
function start(saved){
  resize();newGame('normal');
  if(saved&&saved.G&&saved.G.terr){
    restore(saved);G.paused=true;
    $('over').style.display='none';menuOpen=false;if(G.over){const w=G.over==='win';G.over=null;finish(w)}
  }else intro();
  new ResizeObserver(resize).observe($('stage'));
  if(!saved||!saved.G){centerOn(11*TS,(MH-12)*TS)}
  sync();requestAnimationFrame(frame);
}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>G.t>0&&!G.mp?{G,cam,groups}:{});
if(hot&&hot.ready)hot.ready(start);else start((hot&&hot.data)||{});
