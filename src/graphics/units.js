// Models and sprites of people, horses and machines. Forward is +x.
const lerp=(a,b,k)=>a+(b-a)*k;
function limb(M,mt,a,b,r0,r1,bend=[0,0,0]){const m=[0,1,2].map(i=>(a[i]+b[i])/2+bend[i]);M.tube(mt,a,m,r0,(r0+r1)/2,7);M.tube(mt,m,b,(r0+r1)/2,r1,7)}
function legs(M,mt,step,lift=0){
  for(const s of [-1,1]){const f=step*s*4.6,up=Math.max(0,-step*s)*1.6;limb(M,mt,[0,s*2.3,11],[f,s*2.6,2.4+up],2.4,1.9,[1.2,0,0]);M.ball(MAT.boot,f+1.1,s*2.6,1.7+up,3.1,1.9,1.9,7)}
}
function arm(M,sleeve,s,hand,z=19.5){limb(M,sleeve,[0,s*5.2,z],hand,2.1,1.6,[-1.2,s*1.1,-1]);M.ball(MAT.skin,...hand,1.7,1.7,1.7,7)}
function face(M,z=25.5){M.tube(MAT.skin,[0,0,z-6],[0,0,z-2],1.7,1.7,7);M.ball(MAT.skin,.4,0,z,3.6,3.5,4,10);M.ball(MAT.skin,4,0,z-.4,.8,.7,.9,5);for(const s of [-1,1])M.ball(MAT.boot,3.5,s*1.4,z+.8,.55,.55,.7,5)}
/* cloth in folds, narrow at the shoulders, with an uneven hem */
function cape(M,T,step,top,hem){
  const at=(i,k)=>[-3.2-k*(2.6+step)-(i%2)*k*1.5,(i/6-.5)*lerp(5.6,8.4,k),lerp(top,hem+(i%2)*1.4+Math.abs(i-3)*.5,k)];
  for(let i=0;i<6;i++)M.quad(i%2?T.cloth:T.deep,at(i,0),at(i+1,0),at(i+1,1),at(i,1));
}
const swingTo=(k,from,to)=>lerp(from,to,k)*Math.PI/180;
const HIT=[.1,.55,1,.8,.35]; // how far the blow has gone in each attack frame
function sword(M,hand,th){
  const at=(d,q=0)=>[hand[0]+Math.cos(th)*d-Math.sin(th)*q,hand[1],hand[2]+Math.sin(th)*d+Math.cos(th)*q];
  M.tube(MAT.leather,at(-2.4),at(1.4),.8,.8,6);M.tube(MAT.gold,at(1.6,-2.8),at(1.6,2.8),.8,.8,5);M.tube(MAT.steel,at(2),at(14),1.25,1,4);M.tube(MAT.steel,at(14),at(17),1,.1,4);
}
function shieldAt(M,T,x,y,z){M.ball(MAT.gold,x,y,z,5.4,1.5,7.2,12);M.ball(T.cloth,x+.1,y-.5,z,4.6,1.6,6.3,12);M.ball(MAT.gold,x,y-2,z+.6,1.7,1,1.7,8)}
const UNIT={
  worker(M,T,p,f,load){
    const step=p==='walk'?Math.sin(f/6*2*Math.PI):0;legs(M,MAT.leather,step);
    M.ball(T.cloth,0,0,15.4,4,5,6.4,10);M.tube(T.deep,[0,0,8],[0,0,13],5.2,4.4,10);M.tube(MAT.leather,[0,0,12],[0,0,13.8],4.7,4.7,10);M.ball(MAT.gold,4.6,0,13,.8,1,.9,5);
    M.box(MAT.cloth,3.6,0,8.4,1.2,4.6,9);
    face(M);M.ball(MAT.hair,-1,0,25.2,3.5,3.6,3.6,8);M.tube(MAT.hay,[0,0,27.4],[0,0,28.2],6.6,6.2,12);M.ball(MAT.hay,0,0,28,3.7,3.7,3.2,9);M.tube(T.deep,[0,0,28],[0,0,29],3.9,3.8,10);
    const tool=(hand,th,kind)=>{
      const at=(d,q=0)=>[hand[0]+Math.cos(th)*d-Math.sin(th)*q,hand[1],hand[2]+Math.sin(th)*d+Math.cos(th)*q];
      M.tube(MAT.pine,at(-4),at(10),.8,.8,6);
      if(kind==='pick'){M.tube(MAT.steel,at(9.6),at(7.6,-6),1.2,.2,5);M.tube(MAT.steel,at(9.6),at(7.6,6),1.2,.2,5)}
      else{const [a,b,c,d]=[at(6.6,-1),at(5.4,-6),at(11.6,-6),at(10,-1)];for(const y of [-.7,.7])M.quad(MAT.steel,...[a,b,c,d].map(q=>[q[0],q[1]+y,q[2]]));M.quad(MAT.steel,[b[0],b[1]-.7,b[2]],[b[0],b[1]+.7,b[2]],[c[0],c[1]+.7,c[2]],[c[0],c[1]-.7,c[2]]);M.box(MAT.iron,at(9)[0],hand[1],at(9)[2]-1,2,2.2,2)}
    };
    if(p==='chop'||p==='pick'){
      const th=swingTo([0,.15,.5,1,.75,.35][f],115,-15),h=[Math.cos(th)*7+1,1.5,19+Math.sin(th)*6];
      arm(M,T.cloth,1,h);arm(M,T.cloth,-1,[h[0]-Math.cos(th)*2.5,.2,h[2]-Math.sin(th)*2.5]);tool(h,th,p);
    }else if(load==='gold'){
      arm(M,T.cloth,1,[3,4.4,18]);arm(M,T.cloth,-1,[3,-4.4,18]);M.ball(MAT.cloth,-5.6,0,18.6,4.8,5.8,6,9);M.tube(MAT.rope,[-4.6,0,23.4],[-4.2,0,24.6],2.8,2.8,8);
      for(let i=0;i<6;i++)M.ball(MAT.gold,-6.6+hash(i,1)*4.4,hash(i,2)*6-3,25+hash(i,3)*1.6,1.7,1.6,1.4,6);
    }else if(load==='wood'){
      arm(M,T.cloth,1,[2,6.4,24]);arm(M,T.cloth,-1,[3-step*3,-6,12.6]);
      for(const [y,z] of [[5,23.4],[8.6,23.4],[6.8,26.6]]){M.tube(MAT.bark,[-10,y,z],[9,y,z],1.9,1.9,8);M.tube(MAT.pine,[9,y,z],[9.3,y,z],1.5,1.5,8);M.tube(MAT.pine,[-10.3,y,z],[-10,y,z],1.5,1.5,8)}
    }else{arm(M,T.cloth,-1,[-step*4+1,-6.2,12.4]);const h=[step*3+3,6.2,13.4];arm(M,T.cloth,1,h);tool(h,1.15,'axe')}
  },
  footman(M,T,p,f){
    const step=p==='walk'?Math.sin(f/6*2*Math.PI):0;legs(M,MAT.iron,step);
    M.ball(MAT.steel,0,0,16,4.4,5.4,6.2,10);M.tube(MAT.iron,[0,0,8.4],[0,0,13],5.4,4.6,10);
    M.box(T.cloth,3.9,0,7,1.4,5.2,13);M.box(T.light,4.6,0,7,.6,1.3,13);M.tube(MAT.leather,[0,0,12],[0,0,13.6],4.9,4.9,10);M.ball(MAT.gold,5,0,12.8,.8,1.1,1,5);
    cape(M,T,step,21,8);
    for(const s of [-1,1])M.ball(MAT.steel,0,s*6,20,3.3,2.9,2.8,8);
    M.ball(MAT.skin,.8,0,25,3.2,3,3.6,8);M.ball(MAT.steel,-.2,0,26,4.1,4.1,4.8,10);M.box(MAT.hole,3.9,0,25.4,.8,4.6,1);M.box(MAT.steel,4.2,0,22.4,.8,1,4.4);
    M.tube(MAT.gold,[-.2,0,24],[-.2,0,24.8],4.4,4.4,10);M.tube(T.cloth,[0,0,30.6],[-3.4,0,33],1.4,1.9,6);M.tube(T.cloth,[-3.4,0,33],[-6.4,0,28.6],1.9,.5,6);
    let th=1.1,hand=[3+step*2,6.8,14];
    if(p==='hit'){const k=HIT[f];th=swingTo(k,125,-12);hand=[1+Math.cos(th)*6,lerp(7,2.6,k),20+Math.sin(th)*5]}
    limb(M,MAT.steel,[0,6,19.6],hand,2.2,1.7,[-1.2,1,-1]);M.ball(MAT.iron,...hand,1.9,1.9,1.9,7);sword(M,hand,th);
    limb(M,MAT.steel,[0,-6,19.6],[4,-6.4,15],2.2,1.7);shieldAt(M,T,4.6,-8,15.4);
  },
  archer(M,T,p,f){
    const step=p==='walk'?Math.sin(f/6*2*Math.PI):0;legs(M,MAT.leather,step);
    M.ball(MAT.green,0,0,15.6,3.9,4.7,6.4,10);M.tube(MAT.green,[0,0,7.6],[0,0,13],5.3,4.2,10);M.tube(MAT.leather,[0,0,12],[0,0,13.4],4.5,4.5,10);M.tube(MAT.leather,[2.6,-4,20],[2.6,3.6,13],.9,.9,5);
    cape(M,T,step,21.4,11);
    face(M);M.ball(T.cloth,-1,0,26.2,4.2,4.3,4.8,10);M.tube(T.cloth,[-2.6,0,28.6],[-7,0,27],3,.4,8);M.tube(T.deep,[0,0,19.6],[0,0,22.4],4.9,3.4,10);
    M.tube(MAT.leather,[-5.6,2,12],[-5.2,-2.4,23],1.8,2.2,8);for(let i=0;i<4;i++){const y=-3.4+i*.8;M.tube(MAT.pine,[-5.2,y,22],[-5,y-1,27],.35,.35,4);M.ball(i%2?T.light:MAT.bone,-5,y-1,27,.7,.5,1.5,5)}
    const X=9,Z=18.5,nock=p==='draw'?[1.4,1,Z]:[X-2.6,0,Z],tilt=p==='walk'?.45:0,B0=[];
    for(let i=0;i<=8;i++){const a=(i/8-.5)*2,c=Math.cos(a*1.25);B0.push([X-3+c*3.4+tilt*a*6,-tilt*2,Z+a*11])}
    for(let i=0;i<8;i++)M.tube(MAT.timber,B0[i],B0[i+1],i===3||i===4?1.3:.95,i===3||i===4?1.3:.95,6);
    M.tube(MAT.bone,B0[0],nock,.3,.3,3);M.tube(MAT.bone,nock,B0[8],.3,.3,3);
    if(p==='draw'){M.tube(MAT.pine,nock,[15,0,Z],.5,.5,4);M.tube(MAT.steel,[15,0,Z],[18,0,Z],1.2,.1,5)}
    arm(M,MAT.green,-1,[X+.2,-.6,Z]);arm(M,MAT.green,1,p==='draw'?nock:p==='hit'?[-2,5,20]:[4-step*3,5.6,13.4]);
  },
  knight(M,T,p,f){
    const run=p==='walk',ph=f/6*2*Math.PI,hop=run?Math.abs(Math.sin(ph))*1.6:0;
    for(const [x,s,o] of [[8,-1,0],[8,1,.9],[-8,-1,3.1],[-8,1,4]]){
      const q=run?Math.sin(ph+o):0,up=run?Math.max(0,Math.cos(ph+o))*3:0;
      limb(M,MAT.horse,[x,s*3.2,12+hop],[x+q*6,s*3.4,2.6+up],2.6,1.5,[x>0?1:-1.4,0,0]);M.tube(MAT.mane,[x+q*6,s*3.4,.4+up],[x+q*6,s*3.4,3+up],2,1.7,7);
    }
    const z=hop;M.ball(MAT.horse,0,0,14.5+z,12.6,5,5.6,12);M.ball(MAT.horse,8,0,15.5+z,5.4,4.6,5.6,9);M.ball(MAT.horse,-8.4,0,15+z,5.2,4.9,5.6,9);
    M.tube(MAT.horse,[8.6,0,17+z],[15,0,26+z],4.2,2.8,9);M.ball(MAT.horse,15.6,0,26.4+z,3.4,2.6,3.2,8);M.tube(MAT.horse,[16,0,26.4+z],[21.6,0,22.8+z],2.7,1.9,8);M.ball(MAT.mane,21.8,0,22.7+z,1.7,1.8,1.7,7);
    for(const s of [-1,1]){M.tube(MAT.horse,[14.6,s*1.6,28.4+z],[14.4,s*2.2,31.6+z],1.1,.2,5);M.ball(MAT.boot,17.4,s*2.2,26.4+z,.7,.5,.7,5)}
    for(let i=0;i<5;i++)M.ball(MAT.mane,6.6+i*1.7,0,21+i*2.1+z,2,1.1,2.4,6);M.tube(MAT.steel,[16.6,0,28.4+z],[21,0,25+z],1.5,1,6);
    limb(M,MAT.mane,[-12.6,0,17+z],[-17-(run?2:0),run?Math.sin(ph)*2:0,(run?10:6)+z],2,.6,[-2,0,1]);
    M.ball(T.cloth,-4.6,0,14.8+z,8.2,5.7,6.2,12);M.ball(T.cloth,8.4,0,14.8+z,4.8,5.3,6.1,10);
    for(const s of [-1,1]){M.quad(T.cloth,[-12,s*5,14+z],[3,s*5.4,14+z],[3.6,s*6.2,5.4+z],[-13,s*6,5.4+z]);M.box(MAT.gold,-4.6,s*6.1,5+z,16.4,.9,1.3);M.quad(T.cloth,[5.4,s*4.8,14+z],[12,s*4.6,14+z],[12.4,s*5.4,6+z],[5.4,s*5.6,6+z])}
    M.ball(MAT.leather,-2,0,20.4+z,5.6,4,1.8,9);
    for(const s of [-1,1]){limb(M,MAT.steel,[-1,s*3,21+z],[2,s*6.4,11+z],2.4,1.8,[2.4,s*1.2,1]);M.ball(MAT.iron,3.2,s*6.4,10+z,2.8,1.6,1.6,7)}
    M.ball(MAT.steel,-1.4,0,26+z,4.2,5.2,5.8,10);M.box(T.cloth,2.4,0,21+z,1.2,4.6,8);for(const s of [-1,1])M.ball(MAT.steel,-1.4,s*5.6,29+z,3.1,2.8,2.7,8);
    M.ball(MAT.steel,-1,0,35+z,3.9,3.8,4.5,10);M.box(MAT.hole,2.7,0,34.6+z,.8,4.4,1);M.tube(T.cloth,[-1,0,39+z],[-4.6,0,41.6+z],1.3,2,6);M.tube(T.cloth,[-4.6,0,41.6+z],[-8,0,36+z],2,.4,6);
    const k=p==='hit'?HIT[f]:0,h=[1+k*7,7,25+z],d=p==='hit'?[.99,-.1*k,.02]:run?[.93,0,.36]:[.55,0,.83];
    const at=q=>[h[0]+d[0]*q,h[1]+d[1]*q,h[2]+d[2]*q];
    limb(M,MAT.steel,[-1.4,5.8,28.6+z],h,2,1.6,[-1,1,-1]);M.tube(MAT.pine,at(-9),at(22),1,.8,6);M.tube(T.cloth,at(2),at(3.4),2.4,1,8);M.tube(MAT.steel,at(22),at(27),1.5,.1,6);
    M.tri(T.light,at(20),at(14),[at(14)[0]-3,at(14)[1]+.4,at(14)[2]-4]);
    limb(M,MAT.steel,[-1.4,-5.8,28.6+z],[3.4,-6.4,23+z],2,1.6);shieldAt(M,T,2.6,-8.2,23+z);
  },
  catapult(M,T,p,f){
    const turn=p==='walk'?f/6*Math.PI/3:0,k=p==='hit'?[.55,1,.8,.45,.15][f]:0;
    for(const s of [-1,1]){M.box(MAT.plank,0,s*6.6,6,34,2.8,3.4);for(const x of [-11,11])wheel(M,x,s*10.4,6,6,turn,2.6);
      M.box(MAT.timber,4,s*6.6,9,3,2.6,14);M.tube(MAT.timber,[-7,s*6.6,9],[4,s*6.6,20],1.1,1.1,5);M.tube(MAT.timber,[13,s*6.6,9],[4,s*6.6,18],1.1,1.1,5);
      M.box(T.cloth,0,s*6.6,9.5,24,3.2,.8);M.box(T.cloth,0,s*8.4,6.8,30,.8,2.8);M.quad(T.cloth,[-6,s*8.2,9.4],[4,s*8.2,9.4],[4,s*8.2,20],[1,s*8.2,17.4])}
    M.box(T.cloth,4,0,17.5,1,11,5.5);M.box(T.light,4,0,17.5,1.4,2.4,5.5);
    for(const x of [-15,-4,14])M.box(MAT.timber,x,0,6.4,2.8,14,2.6);for(const x of [-11,11])M.tube(MAT.iron,[x,-10,6],[x,10,6],1,1,6);
    M.tube(MAT.timber,[4,-8.4,23],[4,8.4,23],1.6,1.6,7);M.tube(MAT.rope,[3,-5,11],[3,5,11],2.4,2.4,8);for(const s of [-1,1])M.tube(MAT.gold,[3,s*8,11],[3,s*8.8,11],2,2,8);
    const th=swingTo(k,166,97),at=q=>[3+Math.cos(th)*q,0,11+Math.sin(th)*q],e=at(21);
    M.tube(MAT.pine,at(-2),at(20),1.8,1.3,7);M.tube(MAT.rope,at(12),at(14),1.8,1.8,7);M.ball(MAT.leather,e[0],0,e[2]+.4,4.6,4.6,2.8,10);
    if(p!=='hit')M.ball(MAT.rock,e[0],0,e[2]+2.8,3.7,3.6,3.4,8,.14,4);
    M.box(MAT.rope,-10,0,8.6,1.2,1.2,6);M.tube(MAT.timber,[14,-5,9],[14,-5,27],.6,.6,5);M.tri(T.cloth,[14,-5,27],[14,-5,20],[5,-5,23.6]);
    for(const [x,y] of [[10.6,-1],[10,3],[8,0]])M.ball(MAT.rock,x,y,10,2.4,2.4,2.2,7,.14,x|0);
  },
  crossbowman(M,T,p,f){
    const step=p==='walk'?Math.sin(f/6*2*Math.PI):0,X=p==='hit'?9-[3,2,1,.5,0][f]:9,Z=p==='hit'?20:16.5;legs(M,MAT.leather,step);
    M.ball(T.cloth,0,0,15.6,4.3,5.2,6.4,10);M.tube(T.deep,[0,0,7.4],[0,0,13],5.6,4.4,10);M.tube(MAT.leather,[0,0,12],[0,0,13.6],4.8,4.8,10);
    M.box(MAT.leather,-5.4,0,12,2.6,5,8);for(let i=0;i<3;i++)M.tube(MAT.pine,[-5.4,i*1.4-1.4,20],[-5.4,i*1.4-1.4,23],.4,.4,4);
    face(M);M.ball(MAT.steel,-.3,0,27,4.1,4.1,3.6,10);M.tube(MAT.steel,[0,0,26.6],[0,0,27.3],6,5.6,12);
    M.box(MAT.timber,X-1,0,Z-1,15,1.8,2);M.box(MAT.iron,X+5.4,0,Z-.6,1.4,2.6,2.2);
    for(const s of [-1,1]){M.tube(MAT.steel,[X+5.6,0,Z+.6],[X+3,s*8,Z+.6],1,.6,6);M.tube(MAT.bone,[X+3,s*8,Z+.8],[p==='hit'?X+3:X-3,0,Z+1.2],.3,.3,3)}
    if(p!=='hit'){M.tube(MAT.pine,[X-3,0,Z+1.6],[X+7,0,Z+1.6],.5,.5,5);M.tube(MAT.steel,[X+7,0,Z+1.6],[X+9.4,0,Z+1.6],.9,.1,5)}
    arm(M,T.cloth,1,[X-4,1.6,Z-1]);arm(M,T.cloth,-1,[X+1.5,-1.4,Z-1]);
  },
  healer(M,T,p,f){
    const step=p==='walk'?Math.sin(f/6*2*Math.PI):0,lift=p==='hit'?[3,6,7,5,2][f]:0,x=6+step,y=6.6;
    for(const s of [-1,1])M.ball(MAT.boot,1+step*s*3,s*2.4,1.4,3,1.8,1.6,7);
    M.tube(MAT.bone,[0,0,1.6],[0,0,14],6.6,4.4,12);M.ball(MAT.bone,0,0,16,4.2,5,5.6,10);M.tube(T.cloth,[0,0,12],[0,0,13.6],5,4.9,10);
    M.box(T.cloth,5.2,0,4,1,3,9);M.box(T.cloth,4,0,14,1.4,3,6);cape(M,T,step,21.4,5);
    face(M);M.ball(T.cloth,-1.4,0,26.4,4.1,4.3,4.8,10);M.tube(T.cloth,[0,0,19.4],[0,0,22.2],4.8,3.4,10);
    M.tube(MAT.pine,[x,y,2+lift],[x,y,31+lift],.9,.8,6);M.tube(MAT.gold,[x,y,30+lift],[x,y,32+lift],1.2,2.2,8);M.ball(p==='hit'?MAT.glass:MAT.gold,x,y,34+lift,2.6,2.6,2.6,8);
    arm(M,MAT.bone,1,[x,y,17+lift]);arm(M,MAT.bone,-1,p==='hit'?[8,-4,19+lift*.4]:[3-step*3,-6,12.6]);
  },
  ram(M,T,p,f){
    const turn=p==='walk'?f/6*Math.PI/3:0,push=p==='hit'?[9,7,4,2,0][f]:0;
    for(const s of [-1,1]){M.box(MAT.plank,0,s*7,6,34,2.6,3.2);for(const x of [-11,11])wheel(M,x,s*10.4,6,6,turn,2.6);
      for(const x of [-14,0,14])M.box(MAT.timber,x,s*7,9,2.4,2.4,13);M.box(T.cloth,0,s*8.6,15,30,.8,4)}
    for(const x of [-14,14])M.box(MAT.timber,x,0,6.4,2.6,14,2.4);
    M.gable(T.roof,MAT.plank,0,0,22,38,24,10,'x',3);
    M.tube(MAT.bark,[-15+push,0,13],[19+push,0,13],2.9,2.9,10);M.tube(MAT.iron,[19+push,0,13],[23+push,0,13],3.8,3.4,10);M.tube(MAT.steel,[23+push,0,13],[27+push,0,13],3.4,.6,10);
    for(const x of [-9,9])M.tube(MAT.rope,[x+push,0,16],[x,0,24],.6,.6,5);
  }
};
const DIRS=16,FRAMES={idle:1,walk:6,hit:5,draw:1,chop:6,pick:6};
const unitKey=(type,team,dir,pose,f,load='')=>type+team+'|'+dir+'|'+pose+f+load;
function makeUnit(type,team,dir,pose,f,load){
  const M=new Model();UNIT[type](M,TEAM[team],pose,f,load);
  return renderModel(M.spin(dir/DIRS*2*Math.PI,U[type].machine?1.05:type==='knight'?.92:1.08),{ao:2.6,edge:.5});
}
/* sprites are made ahead of need, a few milliseconds per frame */
let warmList=null;
function warmUp(ms){
  if(!warmList){
    warmList=[];
    const poses={worker:[['walk','gold'],['walk','wood'],['chop'],['pick'],['walk'],['idle']],archer:[['hit'],['draw'],['walk'],['idle']]};
    for(const type of ['ram','healer','crossbowman','catapult','knight','archer','footman','worker'])for(const [pose,load=''] of poses[type]||[['hit'],['walk'],['idle']])
      for(let f=0;f<FRAMES[pose];f++)for(let dir=0;dir<DIRS;dir++)for(const team of [1,0])warmList.push([type,team,dir,pose,f,load]);
  }
  const end=performance.now()+ms;
  while(warmList.length&&performance.now()<end){const a=warmList.pop();cached(unitKey(...a),()=>makeUnit(...a))}
}

