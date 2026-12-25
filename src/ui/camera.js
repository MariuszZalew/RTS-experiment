// Camera and selection: scroll, zoom, click, box, army and idle workers.
const toWorld=p=>({x:cam.x+p.x/cam.z,y:cam.y+p.y/cam.z});
function clampCam(){
  const w=VW/cam.z,h=VH/cam.z;
  cam.x=W<w?(W-w)/2:clamp(cam.x,0,W-w);cam.y=H<h?(H-h)/2:clamp(cam.y,0,H-h);
}
function centerOn(x,y){cam.x=x-VW/cam.z/2;cam.y=y-VH/cam.z/2;clampCam()}
const minZoom=()=>Math.max(.25,.45/mapScale());
function zoomAt(z,p){const w=toWorld(p);cam.z=clamp(z,minZoom(),1.8);cam.x=w.x-p.x/cam.z;cam.y=w.y-p.y/cam.z;clampCam()}
const onScreen=(x,y)=>x>cam.x&&x<cam.x+VW/cam.z&&y>cam.y&&y<cam.y+VH/cam.z;
function setSel(ids){sel=ids.slice(0,100);mode=null;if(ids.length)beep('select')}
const sameOnScreen=e=>G.ents.filter(o=>o.team===ME&&o.type===e.type&&onScreen(o.x,o.y)).map(o=>o.id);
let lastClick={t:0,id:0};
function pick(p,shift,ctrl,touch){
  const w=toWorld(p),e=entAt(w.x,w.y,touch?14:6),now=performance.now();
  if(!e){if(!shift)setSel([]);return}
  if(e.team===ME&&(ctrl||lastClick.id===e.id&&now-lastClick.t<350))setSel(sameOnScreen(e));
  else if(shift&&e.team===ME){const mineSel=commandable().map(u=>u.id);setSel(mineSel.includes(e.id)?mineSel.filter(i=>i!==e.id):[...mineSel,e.id])}
  else setSel([e.id]);
  lastClick={t:now,id:e.id};
}
function boxSelect(a,b,shift){
  const p=toWorld(a),q=toWorld(b),x0=Math.min(p.x,q.x),x1=Math.max(p.x,q.x),y0=Math.min(p.y,q.y),y1=Math.max(p.y,q.y);
  let got=G.ents.filter(e=>e.team===ME&&e.x>=x0&&e.x<=x1&&e.y>=y0&&e.y<=y1);
  const units=got.filter(isU),mil=units.filter(u=>u.type!=='worker');
  got=mil.length?mil:units.length?units:got.slice(0,1);
  const ids=got.map(e=>e.id);
  setSel(shift?[...new Set([...commandable().map(e=>e.id),...ids])]:ids);
}
function selectArmy(){const a=G.ents.filter(e=>e.team===ME&&isU(e)&&e.type!=='worker').map(e=>e.id);if(a.length)setSel(a);else say('No army yet','no')}
const idleWorkers=()=>G.ents.filter(e=>e.team===ME&&e.type==='worker'&&!e.order);
function nextIdle(){const l=idleWorkers();if(!l.length){say('No idle workers');return}const w=l[idleIx++%l.length];setSel([w.id]);centerOn(w.x,w.y)}
function jump(){
  if(lastAlert&&G.t-lastAlert.t<20)centerOn(lastAlert.x,lastAlert.y);
  else{const s=selected()[0]||own(ME,'hq')[0];if(s)centerOn(s.x,s.y)}
}

