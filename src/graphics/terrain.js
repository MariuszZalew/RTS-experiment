// Terrain art: the painted ground with stumps and rubble, and the noise that all graphics use.
const hash=(x,y,n=0)=>{let h=(x*374761393+y*668265263+n*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
function noise(x,y){
  const xi=Math.floor(x),yi=Math.floor(y),a=x-xi,b=y-yi,u=a*a*(3-2*a),v=b*b*(3-2*b);
  return (hash(xi,yi)*(1-u)+hash(xi+1,yi)*u)*(1-v)+(hash(xi,yi+1)*(1-u)+hash(xi+1,yi+1)*u)*v;
}
const terrAt=(x,y)=>inMap(x,y)?G.terr[y*MW+x]:-1;
function disc(c,x,y,r,f,ry){c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,ry||r,0,0,7);c.fill()}
function shape(c,f,p){c.fillStyle=f;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fill()}
const GR=16; // ground pixels per tile, before scaling up
const SAND=[201,181,126],WET=[142,124,82],SHALLOW=[92,168,166],MID=[44,112,142],DEEP=[27,72,106];
let depthAt=new Float32Array(N),stumps=new Set();
const mix3=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1);
/* tiles x0..x1, y0..y1 (end excluded): grass, forest floor, gravel, beach and water in one pass */
function paintGround(x0,y0,x1,y1){
  const w=(x1-x0)*GR,h=(y1-y0)*GR,cv_=mk(w,h),c=cv_.getContext('2d'),img=c.createImageData(w,h);
  const at=(x,y)=>clamp(y,0,MH-1)*MW+clamp(x,0,MW-1);
  for(let j=0;j<h;j++){
    const gy=y0+(j+.5)/GR,ty=Math.floor(gy-.5),v=gy-.5-ty;
    for(let i=0;i<w;i++){
      const gx=x0+(i+.5)/GR,tx=Math.floor(gx-.5),u=gx-.5-tx,I=[at(tx,ty),at(tx+1,ty),at(tx,ty+1),at(tx+1,ty+1)],K=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
      let water=0,wood=0,rock=0,deep=0;
      for(let q=0;q<4;q++){const t=G.terr[I[q]];if(t===1)water+=K[q];else if(t===2)rock+=K[q];else if(t===3)wood+=K[q];deep+=depthAt[I[q]]*K[q]}
      const n0=noise(gx/6+3,gy/6+3),n1=noise(gx*.9,gy*.9),n2=noise(gx*4,gy*4),grain=hash(x0*GR+i,y0*GR+j,3)-.5,slope=(n2-noise(gx*4+.3,gy*4-.3))*34;
      let p=mix3([70,96,42],[118,140,62],n1*.6+n2*.25+n0*.15);
      p=mix3(p,[146,138,78],ramp(n0,.58,.95)*.5);p=mix3(p,[52,84,44],ramp(n0,.4,.1)*.4);
      p=mix3(p,[112,92,58],ramp(n1*.7+n2*.3,.74,.86)*.55);
      p=mix3(p,[48,52,28],ramp(wood+(n2-.5)*.5,.15,.75)*.85);
      p=mix3(p,[106,100,86],ramp(rock+(n2-.5)*.5,.12,.6)*.9);
      let bump=slope+grain*13;
      const s=water+(n2-.5)*.2+(n1-.5)*.26;
      if(water>0){
        p=mix3(p,SAND,ramp(s,.1,.24));p=mix3(p,WET,ramp(s,.33,.44));
        if(s>.45){const d=ramp(s,.45,.8)*.45+deep*.55;p=d<.5?mix3(SHALLOW,MID,d*2):mix3(MID,DEEP,d*2-1);bump=slope*.35+grain*5;if(s<.485)p=[164,200,190]}
      }
      const o=(j*w+i)*4;for(let q=0;q<3;q++)img.data[o+q]=p[q]+bump;img.data[o+3]=255;
    }
  }
  c.putImageData(img,0,0);tx_.imageSmoothingQuality='high';tx_.drawImage(cv_,x0*TS,y0*TS,(x1-x0)*TS,(y1-y0)*TS);
}
/* grass blades, flowers and pebbles, drawn at full sharpness */
function paintDetail(x,y){
  const c=tx_,px=x*TS,py=y*TS,t=terrAt(x,y),key=y*MW+x;
  if(t===1||t===2)return;
  const beach=[[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([a,b])=>terrAt(x+a,y+b)===1);
  const pebble=(a,b,r,col='#8f897b')=>{disc(c,a+r*.5,b+r*.35,r*1.15,'#0004',r*.7);disc(c,a,b,r,'#5f5a4e',r*.75);disc(c,a-r*.1,b-r*.15,r*.85,col,r*.58);disc(c,a-r*.3,b-r*.3,r*.4,'#c0baa8',r*.24)};
  if(beach){for(let i=0;i<3;i++)if(hash(x,y,i+80)<.4)pebble(px+4+hash(x,y,i+81)*24,py+4+hash(x,y,i+82)*24,1.4+hash(x,y,i+83)*1.4,'#a89c80');return}
  const lush=noise(x/3+7,y/3+7),count=t===3?3:2+Math.floor(lush*7);
  for(let i=0;i<count;i++){
    const a=px+hash(x,y,i)*28+2,b=py+hash(x,y,i+20)*26+5,q=hash(x,y,i+40),tall=3+q*4;
    c.lineWidth=1;
    for(let s=-2;s<=2;s++){c.strokeStyle=['#40602a','#52762f','#7fa048','#5f8236','#93ad58'][(s+2+i)%5];c.beginPath();c.moveTo(a+s*.6,b);c.quadraticCurveTo(a+s*.8,b-tall*.6,a+s*(1.2+q),b-tall+Math.abs(s));c.stroke()}
  }
  const h=hash(x,y,99);
  if(h<.07&&t!==3){
    const col=['#f1ecd2','#edc84f','#cf93bd','#8fa9e0'][Math.floor(h*400)%4];
    for(let i=0;i<6;i++){const a=px+6+hash(x,y,i+60)*20,b=py+7+hash(x,y,i+70)*19;c.fillStyle='#4a6b2c';c.fillRect(a-.4,b,1,4);for(let q=0;q<4;q++)disc(c,a+Math.cos(q*1.57)*1.1,b+Math.sin(q*1.57)*1.1,.95,col);disc(c,a,b,.7,'#d99a2b')}
  }else if(h<.13&&t!==3){pebble(px+15,py+18,3+h*14);if(h<.1)pebble(px+22,py+21,2)}
  else if(h<.16&&t!==3){disc(c,px+17,py+20,7,'#0003',4);for(let i=0;i<9;i++)disc(c,px+16+Math.cos(i*2.4)*i*.6,py+17+Math.sin(i*2.4)*i*.38,2.7,['#3e6129','#4f7630','#6d9440'][i%3],2.3)}
  if(stumps.has(key)){const a=px+16,b=py+19;disc(c,a+4,b+1,9,'#0005',5);c.fillStyle='#4d3520';c.fillRect(a-5,b-5,10,6);disc(c,a,b+1,5,'#4d3520',3);disc(c,a,b-5,5,'#6b4b2d',3.4);disc(c,a,b-5,4.2,'#c89f66',2.8);disc(c,a,b-5,2.6,'#a87d48',1.7);disc(c,a,b-5,1.4,'#c89f66',.9);for(let i=0;i<4;i++)disc(c,a-9+hash(x,y,i+11)*20,b+1+hash(x,y,i+12)*5,1.3,'#d2ad76',.7)}
}
function buildTerrain(){
  stumps=new Set();
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){let n=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)n+=G.terr[clamp(y+b,0,MH-1)*MW+clamp(x+a,0,MW-1)]===1?1:0;depthAt[y*MW+x]=ramp(n,9,25)}
  paintGround(0,0,MW,MH);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)paintDetail(x,y);
}
/* a tree was felled: repaint the neighbourhood and leave a stump */
function repaint(x,y){
  const c=tx_,x0=Math.max(0,x-2),y0=Math.max(0,y-2),x1=Math.min(MW,x+3),y1=Math.min(MH,y+3);
  stumps.add(y*MW+x);
  c.save();c.beginPath();c.rect((x-1)*TS,(y-1)*TS,TS*3,TS*3);c.clip();
  paintGround(x0,y0,x1,y1);for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++)paintDetail(i,j);
  c.restore();
}
function rubble(x,y,r){
  const c=tx_;for(let i=0;i<9;i++)disc(c,x+Math.cos(i*2.4)*r*.5,y+Math.sin(i*2.4)*r*.4,r*(.4+Math.random()*.25),'#231c1433',r*.38);
  for(let i=0;i<r*1.8;i++){const a=Math.random()*6.28,q=Math.random()*r,s=1.6+Math.random()*4,px=x+Math.cos(a)*q,py=y+Math.sin(a)*q*.8;
    disc(c,px+s*.5,py+1.4,s*1.1,'#0004',s*.5);
    if(i%4===3){c.strokeStyle=i%8===3?'#3a2818':'#5d4128';c.lineWidth=2.2;c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a*3)*s*2.4,py+Math.sin(a*3)*s*1.4);c.stroke()}
    else{shape(c,['#5c574c','#4a453c','#6a6050'][i%3],[px-s,py,px-s*.6,py-s*.7,px+s*.5,py-s*.8,px+s,py,px+s*.4,py+s*.5,px-s*.6,py+s*.5]);shape(c,['#918a7a','#7d7667','#a0967f'][i%3],[px-s*.8,py-s*.1,px-s*.6,py-s*.7,px+s*.5,py-s*.8,px+s*.6,py-s*.2])}}
}

