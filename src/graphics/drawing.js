// Drawing of a frame: fog, water, scenery, units, effects, selection marks and minimap.
function updateFog(){
  vis.fill(0);
  for(const e of G.ents){
    if(e.team!==ME)continue;
    const r=def(e).sight,gx=e.x/TS,gy=e.y/TS,r2=r*r;
    for(let y=Math.max(0,Math.floor(gy-r));y<=Math.min(MH-1,gy+r);y++)for(let x=Math.max(0,Math.floor(gx-r));x<=Math.min(MW-1,gx+r);x++)
      if((x+.5-gx)**2+(y+.5-gy)**2<r2)vis[y*MW+x]=G.explored[y*MW+x]=1;
  }
  const img=fx.createImageData(MW,MH);
  for(let i=0;i<N;i++)img.data[i*4+3]=G.auto?0:vis[i]?0:G.explored[i]?105:240;
  fx.putImageData(img,0,0);
  if(G.auto)vis.fill(1);
}
function circle(x,y,r,fill,stroke,lw=2){
  cx.beginPath();cx.arc(x,y,r,0,7);if(fill){cx.fillStyle=fill;cx.fill()}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw;cx.stroke()}
}
const rect=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(x,y,w,h)};
function poly(c,...p){cx.fillStyle=c;cx.beginPath();cx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)cx.lineTo(p[i],p[i+1]);cx.fill()}
function line(x0,y0,x1,y1,c,w){cx.strokeStyle=c;cx.lineWidth=w;cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke()}
function bar(x,y,w,p,col){rect(x-w/2,y,w,4,'#000a');rect(x-w/2,y,w*clamp(p,0,1),4,col||(p>.5?'#6fdc5b':p>.25?'#e8c33a':'#e8564a'))}
/* ---- light and smoke: soft round sprites, scaled when drawn ---- */
const soft=rgb=>cached('soft'+rgb,()=>{const c=mk(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,`rgba(${rgb},1)`);r.addColorStop(.4,`rgba(${rgb},.55)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);return c});
function puff(x,y,r,rgb,a){cx.globalAlpha=clamp(a,0,1);cx.drawImage(soft(rgb),x-r,y-r,r*2,r*2);cx.globalAlpha=1}
function glow(x,y,r,rgb,a){cx.globalCompositeOperation='lighter';puff(x,y,r,rgb,a);cx.globalCompositeOperation='source-over'}
function flag(x,y,T,t,len=22){
  line(x,y,x,y-26,'#4b3421',2);circle(x,y-27,1.8,'#e6c35a');
  const top=[],low=[],n=8;for(let i=0;i<=n;i++){const k=i/n,w=Math.sin(t*5-k*5+x)*2.6*k;top.push([x+1+k*len,y-25+w+k*2]);low.push([x+1+k*len,y-13+w-k*2])}
  poly(T.c,...top.flat(),...low.reverse().flat());low.reverse();
  for(let i=1;i<n;i++){const s=Math.cos(t*5-i/n*5+x);poly(s>0?'#ffffff2e':'#0000002e',...top[i],...top[i+1],...low[i+1],...low[i])}
  poly('#f3e7b0',...top[2],...top[4],...low[4],...low[2]);poly(T.d,...top[3],...top[4],...low[4],...low[3]);
}
function smoke(x,y,t,col='200,200,200'){
  for(let i=0;i<6;i++){const k=(t*.3+i/6)%1;puff(x+Math.sin(k*5+i*2)*4*k+k*14,y-k*40,4+k*12,col,Math.min(k*5,1)*(1-k)*.5)}
}
function fire(x,y,s,t){
  glow(x,y-s*.4,s*3.2,'255,110,30',.2+Math.sin(t*17+x)*.05);
  for(let i=0;i<9;i++){const k=(t*1.5+i/9+hash(i,3))%1,a=x+Math.sin(i*2.4)*s*.7*(1-k*.6)+Math.sin(t*9+i)*1.5*k;puff(a,y-k*s*2.3,s*(1.25-k*.75),k<.18?'255,226,120':k<.55?'255,128,30':'176,40,16',1.15-k)}
  for(let i=0;i<3;i++){const k=(t*.8+i/3)%1;circle(x+Math.sin(i*4+t*3)*s,y-k*s*3.4,.9,`rgba(255,200,90,${1-k})`)}
}
/* map point of a spot on a building model */
const spot=(e,x,y,z)=>[e.x+x,e.y+half(e)*.2+y*VIEW_Y-z*VIEW_Z];
/* worn earth around a building, with a ragged edge */
const yard=size=>cached('yard'+size,()=>{
  const r=size*TS/2+26,c=mk(r*2,r*2),g=c.getContext('2d'),img=g.createImageData(r*2,r*2); // 14 px of margin for the ragged edge
  for(let y=0;y<r*2;y++)for(let x=0;x<r*2;x++){
    const d=Math.max(Math.abs(x-r),Math.abs(y-r))*.55+Math.hypot(x-r,y-r)*.42,n=noise(x/7,y/7)*.7+noise(x/2.5,y/2.5)*.3,o=(y*r*2+x)*4,s=(hash(x,y)-.5)*16+n*26-13;
    img.data[o]=118+s;img.data[o+1]=98+s;img.data[o+2]=66+s;img.data[o+3]=ramp((r-14-d)/12+n*.9,.35,1.3)*205;
  }
  g.putImageData(img,0,0);return c;
});
function drawMine(e,t){
  put(cached('mine',()=>{const M=new Model();BUILD.mine(M);return renderModel(M)}),e.x,e.y+half(e)*.2);
  [[-26,18,17],[-16,10,34],[9,2,53],[31,16,23],[28,36,15]].forEach(([a,b,c],i)=>{
    const k=Math.sin(t*2+i*1.7);if(k<.8)return;
    const s=(k-.8)*32,[x,y]=spot(e,a,b,c);glow(x,y,s*1.6,'255,230,140',.7);poly('#fffbe6',x-s,y,x,y-.9,x+s,y,x,y+.9);poly('#fffbe6',x,y-s,x+.9,y,x,y+s,x-.9,y);
  });
  const [lx,ly]=spot(e,-20,31,14);glow(lx,ly,16,'255,180,80',.35+Math.sin(t*7)*.06);
}
function drawBuilding(e){
  const t=G.t+e.id,x=e.x,y=e.y,h=half(e),T=TEAM[e.team],Y=y+h*.2;
  if(e.type==='mine')return drawMine(e,t);
  if(e.prog<1){const S=buildingSprite(e.type,e.team,Math.min(3,Math.floor(e.prog*4)));put(S,x,Y);put(S.front,x,Y);return}
  put(buildingSprite(e.type,e.team),x,Y);
  const busy=e.queue.length>0;
  if(e.type==='hq'){const [a,b]=spot(e,0,-8,72);flag(a,b,T,t,28)}
  else if(e.type==='house'){if(e.id%3)smoke(...spot(e,17,-6,54),t)}
  else if(e.type==='barracks'){const [a,b]=spot(e,34,-13,60);flag(a,b,T,t,18)}
  else if(e.type==='tower'){
    put(unitSprite('archer',e.team,e.team?6:2,e.cd>def(e).cd-.2?'hit':'draw',0),...spot(e,0,0,57)); // lookout
    const [a,b]=spot(e,-9,24,19);glow(a,b,13,'255,150,50',.4+Math.sin(t*11)*.1);
  }else if(e.type==='forge'){
    smoke(...spot(e,27,-20,82),t*(busy?1.8:1),busy?'80,74,70':'165,165,165');
    const [a,b]=spot(e,27,-2,9),g=.38+Math.sin(t*9)*.08+(busy?.25:0);glow(a,b,30,'255,120,30',g);
    if(busy)for(let i=0;i<5;i++){const k=(t*1.6+i/5)%1,[p,q]=spot(e,27,34,11);circle(p+Math.cos(i*2.1+2)*k*14,q-Math.sin(k*3)*9*(.5+hash(i,1)),1.1,`rgba(255,225,130,${1-k})`)}
  }else if(e.type==='workshop'){
    const turn=busy?Math.floor(t*12)%8:0,S=cached('gear'+turn,()=>{const M=new Model(),a=turn/8*Math.PI/5;M.tube(MAT.iron,[0,0,0],[0,2.4,0],7.4,7.4,20);for(let i=0;i<10;i++){const q=a+i*Math.PI/5;M.tube(MAT.steel,[Math.cos(q)*6.5,1.2,Math.sin(q)*6.5],[Math.cos(q)*10,1.2,Math.sin(q)*10],1.7,1.4,4)}
      M.tube(MAT.steel,[0,2.4,0],[0,3,0],6,6,18);for(let i=0;i<5;i++){const q=a+i*Math.PI/2.5;M.tube(MAT.hole,[Math.cos(q)*3.7,3,Math.sin(q)*3.7],[Math.cos(q)*3.7,3.2,Math.sin(q)*3.7],1.3,1.3,7)}M.tube(MAT.gold,[0,2,0],[0,5,0],1.8,1.8,8);for(let i=0;i<M.p.length;i+=3)M.p[i+2]+=60;return renderModel(M,{ao:3,flat:true})});
    put(S,...spot(e,0,17.6,-17.4));
  }else if(e.type==='market'){
    const [fx_,fy_]=spot(e,-13,-15,45);flag(fx_,fy_,T,t,16);
    const [lx,ly]=spot(e,6,23,16);glow(lx,ly,14,'255,180,80',.35+Math.sin(t*7)*.06);
  }
  const hurt=e.hp/e.maxhp;
  if(hurt<.6){smoke(x-h*.45,y-16,t,'45,40,38');fire(x-h*.45,y+2,8,t)}
  if(hurt<.3){smoke(x+h*.4,y-h*.5,t+2,'45,40,38');fire(x+h*.4,y-h*.3,10,t+3);fire(x+h*.15,y+h*.6,7,t+5)}
}
/* ---- units ---- */
const gait=new Map();
let drawStart=0; // when the current frame began; late in a frame a unit keeps its last sprite instead of rendering a new one
const unitSprite=(type,team,dir,pose,f=0,load='')=>cached(unitKey(type,team,dir,pose,f,load),()=>makeUnit(type,team,dir,pose,f,load));
function drawUnit(e){
  const u=U[e.type],x=e.x,y=e.y;
  let a=gait.get(e);if(!a)gait.set(e,a={x,y,p:e.id,m:0,ang:e.ang});
  const d=Math.hypot(x-a.x,y-a.y);a.p+=d*.19;a.m=d>.05?8:a.m-1;a.x=x;a.y=y;
  a.ang+=Math.atan2(Math.sin(e.ang-a.ang),Math.cos(e.ang-a.ang))*.35; // turn smoothly
  const dir=((Math.round(a.ang/(2*Math.PI)*DIRS)%DIRS)+DIRS)%DIRS,since=u.cd-e.cd,cycle=Math.floor(a.p/(2*Math.PI)*6)%6;
  let pose='idle',f=0,load='';
  if(e.type==='worker'&&e.carry&&!(e.work>0))load=e.ck==='gold'?'gold':'wood';
  if(e.cd>0&&since<.4){pose='hit';f=Math.min(4,Math.floor(since/.08));if(e.type==='worker'){pose='chop';f=Math.min(5,f+1);load=''}}
  else if(e.type==='worker'&&e.work>0){pose=e.order&&e.order.res==='gold'?'pick':'chop';f=Math.floor(e.work*8.5)%6}
  else if(a.m>0){pose='walk';f=cycle}
  else if(e.type==='archer'&&e.cd>0&&e.cd<.4)pose='draw';
  if(e.type==='archer'&&pose==='hit')f=0;
  if(pose==='idle'&&load){pose='walk';f=0}
  if(!a.S||performance.now()-drawStart<10||sprites.has(unitKey(e.type,e.team,dir,pose,f,load)))a.S=unitSprite(e.type,e.team,dir,pose,f,load);
  put(a.S,x,y+(U[e.type].machine?4:6));
  if(G.t-(e.hurt||-9)<.12)glow(x,y-4,u.r*1.5,'255,220,200',.3);
}
/* two drifting layers of light ripples over open water */
const ripples=()=>cached('ripples',()=>{
  const c=mk(288,288),g=c.getContext('2d'),img=g.createImageData(288,288),L=(x,y,n)=>hash(((x%n)+n)%n,((y%n)+n)%n,n);
  const wrap=(x,y,n)=>{const a=x/256*n,b=y/256*n,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v);return(L(i,j,n)*(1-s)+L(i+1,j,n)*s)*(1-t)+(L(i,j+1,n)*(1-s)+L(i+1,j+1,n)*s)*t};
  for(let y=0;y<288;y++)for(let x=0;x<288;x++){const v=wrap(x,y,16)*.7+wrap(x,y,32)*.3,o=(y*288+x)*4;img.data[o]=196;img.data[o+1]=232;img.data[o+2]=240;img.data[o+3]=Math.pow(1-Math.abs(v*2-1),9)*110}
  g.putImageData(img,0,0);return c;
});
function drawWater(){
  const x0=Math.max(0,tile(cam.x)),x1=Math.min(MW-1,tile(cam.x+VW/cam.z)),y0=Math.max(0,tile(cam.y)),y1=Math.min(MH-1,tile(cam.y+VH/cam.z)),R=ripples();
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(G.terr[y*MW+x]!==1)continue;
    const w=v=>((v%256)+256)%256;cx.globalAlpha=depthAt[y*MW+x]*.42; // ripples fade out towards the shore
    cx.drawImage(R,w(x*TS+G.t*7),w(y*TS+G.t*3),TS,TS,x*TS,y*TS,TS,TS);cx.drawImage(R,w(x*TS-G.t*5+90),w(y*TS+G.t*4+40),TS,TS,x*TS,y*TS,TS,TS);cx.globalAlpha=1;
    if(hash(x,y,5)>.3)continue;
    const k=(G.t*.35+hash(x,y,6))%1,a=x*TS+8+hash(x,y,7)*10,b=y*TS+10+hash(x,y,8)*12;puff(a,b,4,'255,255,255',Math.pow(Math.sin(k*3.14),6)*.8);
  }
}
function debris(f,k){
  for(let i=0;i<16;i++){const a=i*2.4+f.x,q=f.r*(.3+k*1.3)*(.5+hash(i,f.r|0)*.8),s=1.4+hash(i,8)*2.2,x=f.x+Math.cos(a)*q,y=f.y+Math.sin(a)*q*.7,up=Math.sin(k*3.14)*26*hash(i,3);
    circle(x,y,s*.8,'#0004');cx.save();cx.translate(x,y-up);cx.rotate(a+k*7);rect(-s,-s*.7,s*2,s*1.4,['#5f5a4e','#3a2818','#4c473d'][i%3]);rect(-s,-s*.7,s*1.6,s*.7,['#a59d8a','#7d5a38','#8a8372'][i%3]);cx.restore()}
}
function explosion(f,k){
  puff(f.x,f.y,f.r*(1+k),'40,34,28',(1-k)*.6);
  for(let i=0;i<7;i++){const a=i*.9+f.x,q=f.r*k*.9;puff(f.x+Math.cos(a)*q,f.y+Math.sin(a)*q*.7-k*12,f.r*(.35+k*.4),k<.4?'255,170,70':'110,98,86',(1-k)*.8)}
  glow(f.x,f.y,f.r*(.7+k*.9),'255,150,50',(1-k)*.9);glow(f.x,f.y,f.r*(.5+k*.3),'255,240,190',Math.max(0,1-k*2));debris(f,k);
}
function arrowAt(x,y,ang){
  cx.save();cx.translate(x,y);cx.rotate(ang);line(-14,0,0,0,'#caa56a',1.5);poly('#e9eef4',0,-2,5,0,0,2);poly('#f4efe0',-14,0,-17,-2.6,-12,-2.2,-9,0,-12,2.2,-17,2.6);cx.restore();
}
/* trees, crags and buildings, back to front */
function drawScenery(buildings){
  const x0=Math.max(0,tile(cam.x)-2),x1=Math.min(MW-1,tile(cam.x+VW/cam.z)+1),y0=Math.max(0,tile(cam.y)-1),y1=Math.min(MH-1,tile(cam.y+VH/cam.z)+2);
  const order=buildings.map(e=>[e.y+half(e),e]).sort((a,b)=>a[0]-b[0]);let next_=0;
  for(const e of buildings){const Q=yard(def(e).size);cx.drawImage(Q,e.x-Q.width/2,e.y-Q.height/2)}
  for(let y=y0;y<=y1;y++){
    while(next_<order.length&&order[next_][0]<=y*TS+TS/2)drawBuilding(order[next_++][1]);
    for(let x=x0;x<=x1;x++){
      const i=y*MW+x,t=G.terr[i];if(t<2||!(G.explored[i]||G.auto))continue;
      if(t===3)put(treeSprite(Math.floor(hash(x,y,3)*TREES)),x*TS+16+hash(x,y,1)*10-5,y*TS+21+hash(x,y,2)*7);
      else put(cragSprite(Math.floor(hash(x,y,3)*CRAGS)),x*TS+16+hash(x,y,1)*14-7,y*TS+13+hash(x,y,2)*9);
    }
  }
  while(next_<order.length)drawBuilding(order[next_++][1]);
}
function draw(){
  const d=devicePixelRatio||1,z=cam.z;
  cx.setTransform(d,0,0,d,0,0);rect(0,0,VW,VH,'#0d100c');
  cx.setTransform(d*z,0,0,d*z,-cam.x*d*z,-cam.y*d*z);
  sharp=d*z>1.05;drawStart=performance.now();cx.drawImage(terrCv,0,0);
  drawWater();
  const S=new Set(sel);
  for(const e of G.ents){
    if(!S.has(e.id))continue;
    const col=e.team===ME?'#8dff7a':e.team>=0?'#ff7b6b':'#ffe27a';
    if(isU(e))circle(e.x,e.y+1,U[e.type].r+5,null,col);else{const h=half(e)+3;cx.strokeStyle=col;cx.lineWidth=2;cx.strokeRect(e.x-h,e.y-h,h*2,h*2)}
    if(e.team!==ME)continue;
    if(e.rally){cx.setLineDash([6,5]);line(e.x,e.y,e.rally.x,e.rally.y,'#ffe27a99',2);cx.setLineDash([]);line(e.rally.x,e.rally.y,e.rally.x,e.rally.y-20,'#fff',2);poly('#ffe27a',e.rally.x,e.rally.y-20,e.rally.x+13,e.rally.y-15,e.rally.x,e.rally.y-10)}
    if(isU(e)){ // show queued waypoints
      let px=e.x,py=e.y;
      for(const o of [e.order,...e.q]){
        if(!o||o.x==null&&o.k!=='build'&&o.k!=='attack')continue;
        const t=o.id?get(o.id):o;if(!t||o.k==='gather')continue;
        line(px,py,t.x,t.y,o.k==='attack'||o.k==='amove'?'#ff8a5a55':'#8dff7a55',1.5);circle(t.x,t.y,3,'#8dff7a88');px=t.x;py=t.y;
      }
      if(U[e.type].range>100&&sel.length<4)circle(e.x,e.y,U[e.type].range+U[e.type].r,null,'#ffffff22',1);
    }else if(e.type==='tower')circle(e.x,e.y,B.tower.range,null,'#ffffff33',1);
  }
  const x0=cam.x-80,x1=cam.x+VW/z+80,y0=cam.y-80,y1=cam.y+VH/z+80;
  const list=G.ents.filter(e=>e.x>x0&&e.x<x1&&e.y>y0&&e.y<y1&&shown(e));
  list.sort((a,b)=>a.y-b.y);
  drawScenery(list.filter(e=>!isU(e)));
  for(const e of list)if(isU(e))drawUnit(e);
  for(const e of list){
    if(e.type==='mine')continue;
    const top=isU(e)?e.y-U[e.type].r-(e.type==='knight'?18:13):e.y-half(e)-18,w=isU(e)?U[e.type].r*2+2:half(e)*1.6;
    if(S.has(e.id)||e.hp<e.maxhp)bar(e.x,top,w,e.hp/e.maxhp);
    if(e.queue&&e.queue.length&&e.team===ME){const q=e.queue[0];bar(e.x,top+6,w,e.qp/(UP[q]?upCost(G.up[ME][q]).time:U[q].time),'#7ad7ff')}
  }
  for(const s of G.shots){if(!seen(s.x,s.y))continue;const k=s.t/s.dur,lift=Math.sin(k*Math.PI)*60;puff(s.x,s.y,8,'0,0,0',.5);put(cached('shot'+(Math.floor(s.t*14)%4),()=>{const M=new Model();M.ball(MAT.rock,0,0,40,6,6,6,8,.14,4);return renderModel(M.spin(Math.floor(s.t*14)%4*.8),{ao:3,flat:true})}),s.x,s.y-lift+24)}
  for(const f of fxs){
    const k=1-f.l/f.m;
    if(f.k!=='ping'&&!seen(f.tx??f.x,f.ty??f.y))continue;
    if(f.k==='arrow')arrowAt(f.x+(f.tx-f.x)*k,f.y-8+(f.ty-f.y)*k-Math.sin(k*3.14)*10,Math.atan2(f.ty-f.y,f.tx-f.x));
    else if(f.k==='spark'){glow(f.x,f.y-6,7+k*6,'255,220,150',1-k);for(let i=0;i<5;i++){const a=i*1.26+f.x;line(f.x+Math.cos(a)*k*6,f.y-6+Math.sin(a)*k*6,f.x+Math.cos(a)*(3+k*9),f.y-6+Math.sin(a)*(3+k*9),`rgba(255,245,210,${1-k})`,1.2)}}
    else if(f.k==='boom')explosion(f,k);
    else circle(f.x,f.y,18*(1-k)+4,null,f.c,3);
  }
  cx.drawImage(fogCv,0,0,W,H);
  if(mode&&mode.build&&mouse.in){
    const s=B[mode.build].size,w=toWorld(mouse),tx=Math.round(w.x/TS-s/2),ty=Math.round(w.y/TS-s/2);
    for(let j=0;j<s;j++)for(let i=0;i<s;i++)rect((tx+i)*TS+1,(ty+j)*TS+1,TS-2,TS-2,free(tx+i,ty+j)&&(G.auto||G.explored[(ty+j)*MW+tx+i])?'#6dff6d55':'#ff4a4a77');
    if(B[mode.build].range)circle((tx+s/2)*TS,(ty+s/2)*TS,B[mode.build].range,null,'#ffffff66',1);
  }
  if(drag&&drag.box){
    const a=toWorld(drag),b=toWorld(mouse);rect(a.x,a.y,b.x-a.x,b.y-a.y,'#8dff7a22');cx.strokeStyle='#8dff7a';cx.lineWidth=1/z;cx.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
  }
  drawMini();
}
/* the game steps 30 times a second; draw units part of the way between the last two steps */
function drawBetween(part){
  const moved=G.ents.filter(e=>isU(e)&&e.px!=null).map(e=>[e,e.x,e.y]);
  for(const [e,x,y] of moved){e.x=e.px+(x-e.px)*part;e.y=e.py+(y-e.py)*part}
  draw();
  for(const [e,x,y] of moved){e.x=x;e.y=y}
}
function drawMini(){
  const k=mm.width/W;
  mx.drawImage(terrCv,0,0,mm.width,mm.height);
  for(const e of G.ents){
    if(!shown(e))continue;
    mx.fillStyle=e.type==='mine'?'#ffd84d':e.team===0?'#7cc4ff':'#ff5a4a';
    const s=isU(e)?3:def(e).size*TS*k;mx.fillRect(e.x*k-s/2,e.y*k-s/2,s,s);
  }
  mx.drawImage(fogCv,0,0,mm.width,mm.height);
  if(lastAlert&&G.t-lastAlert.t<3){mx.strokeStyle='#ff4';mx.lineWidth=2;mx.beginPath();mx.arc(lastAlert.x*k,lastAlert.y*k,4+(G.t*14)%9,0,7);mx.stroke()}
  mx.strokeStyle='#fff';mx.lineWidth=1;mx.strokeRect(cam.x*k,cam.y*k,VW/cam.z*k,VH/cam.z*k);
}

