// Input: mouse, touch, minimap and keyboard.
const pos=ev=>{const r=cv.getBoundingClientRect();return{x:ev.clientX-r.left,y:ev.clientY-r.top}};
function clickOrder(p,shift){
  const w=toWorld(p);
  if(mode.order){command(w.x,w.y,{kind:mode.order,queue:shift});if(!shift)mode=null;return}
  const s=B[mode.build].size,workers=commandable().filter(u=>u.type==='worker');
  if(!workers.length){mode=null;return}
  const best=[...workers].sort((a,b)=>(a.q.length-b.q.length)||Math.hypot(a.x-w.x,a.y-w.y)-Math.hypot(b.x-w.x,b.y-w.y))[0];
  const tx=Math.round(w.x/TS-s/2),ty=Math.round(w.y/TS-s/2);
  if(NET.role==='guest'){
    if(!afford(ME,B[mode.build]))return say('Not enough resources','no');
    if(!canPlace(mode.build,tx,ty,ME))return say("Can't build there",'no');
    act({a:'place',type:mode.build,tx,ty,ids:[best.id],queue:shift});beep('order');if(!shift)mode=null;
  }else if(place(mode.build,ME,tx,ty,[best],shift)){beep('order');if(!shift)mode=null}
}
cv.onpointerdown=ev=>{
  const p=pos(ev);Object.assign(mouse,p,{in:true});try{cv.setPointerCapture(ev.pointerId)}catch(e){}
  const touch=ev.pointerType!=='mouse';
  if(touch){
    pointers.set(ev.pointerId,p);
    if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:cam.z};drag=null;return}
  }
  if(ev.button===2){if(mode)mode=null;else{const w=toWorld(p);command(w.x,w.y,{queue:ev.shiftKey})}return}
  if(ev.button===1||keys[' ']||touch&&!boxMode){ev.preventDefault();drag={...p,pan:true,cx:cam.x,cy:cam.y,touch,moved:false};return}
  if(mode){clickOrder(p,ev.shiftKey);return}
  drag={...p,box:true,touch};
};
cv.onpointermove=ev=>{
  const p=pos(ev);Object.assign(mouse,p,{in:true});
  if(pointers.has(ev.pointerId)){
    pointers.set(ev.pointerId,p);
    if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];zoomAt(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,{x:(a.x+b.x)/2,y:(a.y+b.y)/2});return}
  }
  if(drag&&drag.pan){
    const dx=p.x-drag.x,dy=p.y-drag.y;if(Math.hypot(dx,dy)>8)drag.moved=true;
    if(drag.moved){cam.x=drag.cx-dx/cam.z;cam.y=drag.cy-dy/cam.z;clampCam()}
  }else if(!drag){
    const w=toWorld(p),h=entAt(w.x,w.y),mineSel=commandable().some(isU);
    cv.style.cursor=mode?'crosshair':h&&h.team===1-ME&&mineSel?'crosshair':h?'pointer':'default';
  }
};
function endPointer(ev){
  pointers.delete(ev.pointerId);
  if(pinch){if(pointers.size<2){pinch=null;pointers.clear()}drag=null;return}
  if(!drag)return;const p=pos(ev),d=drag;drag=null;
  if(ev.type==='pointercancel')return;
  if(d.pan){
    if(!d.touch||d.moved)return;
    if(mode){clickOrder(p);return}
    const w=toWorld(p),e=entAt(w.x,w.y,14),units=commandable().filter(isU),rallying=commandable().some(isB)&&!units.length;
    const work=e&&e.team===ME&&isB(e)&&(e.prog<1||e.hp<e.maxhp)&&units.some(u=>u.type==='worker');
    if(units.length&&(!e||e.team!==ME||work)||rallying&&(!e||e.type==='mine'))command(w.x,w.y);else pick(p,false,false,true);
    return;
  }
  if(Math.hypot(p.x-d.x,p.y-d.y)<6)pick(p,ev.shiftKey,ev.ctrlKey||ev.metaKey,d.touch);
  else{boxSelect(d,p,ev.shiftKey);if(d.touch){boxMode=false;sync()}}
}
cv.onpointerup=cv.onpointercancel=endPointer;
cv.onpointerleave=ev=>{if(ev.pointerType==='mouse')mouse.in=false};
cv.oncontextmenu=ev=>ev.preventDefault();
cv.addEventListener('wheel',ev=>{ev.preventDefault();zoomAt(cam.z*Math.exp(-ev.deltaY*.0012),pos(ev))},{passive:false});
function miniGo(ev){
  const r=mm.getBoundingClientRect(),x=clamp((ev.clientX-r.left)/r.width,0,1)*W,y=clamp((ev.clientY-r.top)/r.height,0,1)*H;
  if(ev.type==='pointerdown'){try{mm.setPointerCapture(ev.pointerId)}catch(e){}
    if(ev.button===2){command(x,y,{kind:mode&&mode.order||'move',queue:ev.shiftKey});mode=null;return}
    if(mode&&mode.order){command(x,y,{kind:mode.order,queue:ev.shiftKey});mode=null;return}}
  if(ev.buttons&1)centerOn(x,y);
}
mm.onpointerdown=mm.onpointermove=miniGo;mm.oncontextmenu=ev=>ev.preventDefault();
addEventListener('keydown',ev=>{
  const k=ev.key.toLowerCase();
  if(k==='escape'){ev.preventDefault();if(menuOpen){if(!G.over&&G.t>0&&!lobbyOpen)closeCard()}else if(mode)mode=null;else if(sel.length)sel=[];else menu();return}
  if(menuOpen)return;
  if(k.startsWith('arrow')||k===' '){ev.preventDefault();if(k===' '&&!ev.repeat)jump();keys[k]=true;return}
  const digit=/^Digit([1-9])$/.exec(ev.code);
  if(digit){
    const n=digit[1];ev.preventDefault();
    if(ev.ctrlKey||ev.metaKey||ev.altKey){groups[n]=commandable().map(e=>e.id);say('Group '+n+' saved')}
    else if(ev.shiftKey)groups[n]=[...new Set([...(groups[n]||[]),...commandable().map(e=>e.id)])];
    else{
      const g=(groups[n]||[]).filter(i=>byId.has(i));if(!g.length)return;
      const now=performance.now();if(lastGroup.k===n&&now-lastGroup.t<400)centerOn(get(g[0]).x,get(g[0]).y);
      lastGroup={k:n,t:now};setSel(g);
    }
    return;
  }
  if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
  if(k==='tab'){
    ev.preventDefault();const types=[...new Set(selected().map(e=>e.type))];
    if(types.length>1){const first=selected()[0].type,nx=types[(types.indexOf(first)+1)%types.length];
      sel.sort((a,b)=>(get(b).type===nx)-(get(a).type===nx));
      setSel(sel.filter(i=>get(i).type===nx))}
  }
  else if(k==='enter')togglePause();
  else if(k==='f')selectArmy();
  else if(k==='.')nextIdle();
  else if(k==='+'||k==='=')speed(1);
  else if(k==='-')speed(-1);
  else if(k==='delete'||k==='backspace'){const l=commandable();if(l.length&&!ev.repeat){act({a:'scrap',id:l[0].id});say(def(l[0]).name+' demolished')}}
  else{const a=actions().find(q=>q.k.toLowerCase()===k);if(a){ev.preventDefault();a.f()}}
});
addEventListener('keyup',ev=>delete keys[ev.key.toLowerCase()]);
addEventListener('blur',()=>{keys={};mouse.in=false});
document.addEventListener('mouseleave',()=>mouse.in=false);

