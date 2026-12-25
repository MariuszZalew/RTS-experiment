// Colors of the two sides, the models and sprites of the buildings, and the model of the gold mine.
const TEAM=[{c:'#4a9cf0',l:'#86c2ff',d:'#215a93',x:'#143a60'},{c:'#de5145',l:'#ff8d7f',d:'#8f2c23',x:'#5a1a15'}];
TEAM[0].roof=mat('#336ba6','shingle');TEAM[1].roof=mat('#a63a2f','shingle');
for(const T of TEAM){T.cloth=mat(T.c);T.deep=mat(T.d);T.light=mat(T.l)}

/* ---- building parts ---- */
function door(M,x,y,z,w,h,leaf=MAT.oak){
  const arch=(mt,r,top,off)=>{const p=[[x-r,y+off,z],[x+r,y+off,z]];for(let i=0;i<=8;i++){const a=i/8*Math.PI;p.push([x+Math.cos(a)*r,y+off,z+top+Math.sin(a)*r*.8])}M.fan(mt,p)};
  arch(MAT.pale,w/2+1.8,h-w/2,.3);arch(leaf,w/2,h-w/2,.6);
  if(leaf===MAT.hole)return;
  M.box(MAT.iron,x,y+.8,z+h*.25,w*.9,.6,1);M.box(MAT.iron,x,y+.8,z+h*.6,w*.9,.6,1);M.ball(MAT.gold,x+w*.28,y+1.4,z+h*.42,.9,.9,.9,6);
  M.box(MAT.pale,x,y+1.6,0,w+5,3.4,Math.max(1,z));
}
function windowAt(M,x,y,z,w=5,h=7){
  M.box(MAT.oak,x,y,z-1,w+2.4,1,h+2.4);M.box(MAT.glass,x,y+.4,z,w,1,h);M.box(MAT.oak,x,y+.8,z,.8,1,h);M.box(MAT.oak,x,y+.8,z+h*.5,w,1,.8);M.box(MAT.pale,x,y+1,z-2,w+4,2.2,1.2);
}
function battlement(M,mt,x,y,z,w,d,step=6){
  for(const s of [-1,1]){
    const n=Math.round(w/step);for(let i=0;i<=n;i+=2)M.box(mt,x-w/2+i/n*w,y+s*d/2,z,step*.86,2.6,4.6);
    const m=Math.round(d/step);for(let i=0;i<=m;i+=2)M.box(mt,x+s*w/2,y-d/2+i/m*d,z,2.6,step*.86,4.6);
  }
}
function bannerAt(M,T,x,y,z,w=6,h=15){
  M.box(MAT.oak,x,y+.8,z+h,w+3,1.2,1.2);
  M.fan(T.cloth,[[x-w/2,y+1.1,z+h],[x+w/2,y+1.1,z+h],[x+w/2,y+1.1,z+2],[x,y+1.1,z-1.5],[x-w/2,y+1.1,z+2]]);
  M.ball(MAT.gold,x,y+1.2,z+h*.55,1.7,.5,2.2,8);
}
function barrel(M,x,y,z=0){M.tube(MAT.plank,[x,y,z],[x,y,z+4],2.6,3.2,9);M.tube(MAT.plank,[x,y,z+4],[x,y,z+8],3.2,2.6,9);M.tube(MAT.iron,[x,y,z+1.6],[x,y,z+2.5],3.1,3.2,9);M.tube(MAT.iron,[x,y,z+5.6],[x,y,z+6.5],3.2,3.1,9)}
function crate(M,x,y,z,s){M.box(MAT.plank,x,y,z,s,s,s);for(const q of [-1,1]){M.box(MAT.timber,x+q*(s/2-.6),y+.4,z,1.2,s,s+.3);M.box(MAT.timber,x,y+.4,z+(q>0?s-1:0),s,s,1.2)}}
function logs(M,x,y,n,len=14){for(let r=0;r<n;r++)for(let i=0;i<n-r;i++){const px=x+(i-(n-r-1)/2)*4.2,z=2.1+r*3.6;M.tube(MAT.bark,[px,y-len/2,z],[px,y+len/2,z],2.1,2.1,8);M.tube(MAT.pine,[px,y+len/2,z],[px,y+len/2+.3,z],1.6,1.6,8)}}
function wheel(M,x,y,z,r,turn=0,wide=2.2){
  M.tube(MAT.oak,[x,y-wide/2,z],[x,y+wide/2,z],r,r,14);M.tube(MAT.plank,[x,y+wide/2,z],[x,y+wide/2+.3,z],r*.74,r*.74,12);M.tube(MAT.plank,[x,y-wide/2-.3,z],[x,y-wide/2,z],r*.74,r*.74,12);
  for(const s of [-1,1])for(let i=0;i<3;i++){const a=turn+i*Math.PI/3,q=y+s*(wide/2+.5);M.tube(MAT.oak,[x-Math.cos(a)*r*.8,q,z-Math.sin(a)*r*.8],[x+Math.cos(a)*r*.8,q,z+Math.sin(a)*r*.8],.6,.6,4)}
  M.tube(MAT.iron,[x,y-wide/2-1.2,z],[x,y+wide/2+1.2,z],r*.24,r*.24,8);
}
/* walls of beams and plaster, front face at y */
function beams(M,x0,x1,y,z,h,n){
  for(let i=0;i<=n;i++)M.box(MAT.timber,x0+(x1-x0)*i/n,y+.4,z,1.8,1.4,h);
  M.box(MAT.timber,(x0+x1)/2,y+.4,z+h-1.8,x1-x0,1.4,1.8);M.box(MAT.timber,(x0+x1)/2,y+.4,z,x1-x0,1.4,1.8);
  const w=(x1-x0)/n;for(const [a,b] of [[x0,x0+w],[x1,x1-w]])M.tube(MAT.timber,[a,y+.8,z+1],[b,y+.8,z+h-1],.8,.8,4);
}
const BUILD={
  hq(M,T){
    M.box(MAT.cobble,0,2,0,122,118,2.5,119,115);
    M.box(MAT.stone,0,-46,2,84,7,26);battlement(M,MAT.stone,0,-46,28,84,5);
    for(const s of [-1,1]){M.box(MAT.stone,s*46,0,2,7,84,26);battlement(M,MAT.stone,s*46,0,28,5,84)}
    M.box(MAT.stone,0,46,2,84,8,26);battlement(M,MAT.stone,0,46,28,84,6);
    M.box(MAT.dark,0,-8,2,58,50,6,55,47);M.box(MAT.stone,0,-8,8,54,46,38);
    for(const s of [-1,1])for(const q of [-1,1])M.box(MAT.pale,s*27,-8+q*23,2,6,6,46);
    M.box(MAT.pale,0,-8,45,60,52,3);M.gable(T.roof,MAT.stone,0,-8,48,62,54,25,'x',4);
    for(const s of [-1,1]){M.gable(T.roof,MAT.plaster,s*14,10,50,13,20,11,'y',2);windowAt(M,s*14,18.4,46,5,7);windowAt(M,s*9,15.2,32,6,9);windowAt(M,s*20,15.2,32,5,8)}
    M.box(MAT.dark,20,-22,60,7,7,20);M.box(MAT.pale,20,-22,79,9,9,2.4);
    for(const x of [-46,46])for(const y of [-46,46]){
      M.tube(MAT.dark,[x,y,0],[x,y,6],14.5,13,14);M.tube(MAT.stone,[x,y,6],[x,y,42],12,11.4,14);M.tube(MAT.pale,[x,y,42],[x,y,48],13.4,14,14);
      M.tube(T.roof,[x,y,48],[x,y,74],15.6,.4,14);M.ball(MAT.gold,x,y,75,1.7,1.7,2.4,7);
      windowAt(M,x,y+11.6,26,4,8);M.box(MAT.hole,x,y+13.2,43.4,3,1,3.4);
    }
    M.box(MAT.stone,0,47,2,34,16,36);M.box(MAT.pale,0,47,37,37,19,3);battlement(M,MAT.pale,0,47,40,34,16);
    door(M,0,55,2,17,25,MAT.hole);for(let i=-3;i<=3;i++)M.box(MAT.iron,i*2.4,55.7,7,.8,.6,i%2?17:19);for(let i=0;i<3;i++)M.box(MAT.iron,0,55.8,10+i*5,16,.6,.8);
    M.box(MAT.plank,0,60,0,17,9,2);bannerAt(M,T,-27,50,8);bannerAt(M,T,27,50,8);
    M.box(MAT.pale,0,55.6,31,9,1,6);M.ball(T.cloth,0,56,34,3,1,3,8);
    barrel(M,-20,57);barrel(M,-26,59);crate(M,22,58,0,7);crate(M,30,59,0,5);crate(M,23,58,7,5);
  },
  house(M,T){
    M.box(MAT.dark,0,2,0,52,42,4);M.box(MAT.plaster,0,2,4,48,38,20);
    beams(M,-24,24,21,4,19,4);for(const s of [-1,1])for(const y of [-16,2,20])M.box(MAT.timber,s*24,y,4,1.6,2,19);
    M.gable(T.roof,MAT.plaster,0,2,23,58,48,23,'x',5);
    M.box(MAT.plaster,0,20,4,18,10,22);M.gable(T.roof,MAT.plaster,0,14,26,23,26,14,'y',3);beams(M,-9,9,25,4,22,2);
    M.box(MAT.oak,0,25.8,4,11,.8,17);door(M,0,26,2,8,15);windowAt(M,0,24.6,26,4,5);
    for(const s of [-1,1]){windowAt(M,s*16.5,21.4,11,6,7);M.box(T.deep,s*16.5-4.6,22,10,2,1,9);M.box(T.deep,s*16.5+4.6,22,10,2,1,9);
      M.box(MAT.timber,s*16.5,23.4,7.4,9,2.6,2);for(let i=0;i<4;i++)M.ball(i%2?T.light:MAT.green,s*16.5-3.2+i*2.1,23.8,10,1.4,1.4,1.3,6)}
    M.box(MAT.dark,17,-6,24,8,8,26);M.box(MAT.pale,17,-6,49,10,10,2);M.tube(MAT.hole,[17,-6,51],[17,-6,51.4],2.4,2.4,8);
    logs(M,-25,29,2,8);barrel(M,25,28);
  },
  barracks(M,T){
    M.box(MAT.cobble,0,4,0,92,86,1.6);
    M.box(MAT.dark,0,-13,1,80,46,5);M.box(MAT.stone,0,-13,6,76,42,16);M.box(MAT.plaster,0,-13,22,76,42,13);beams(M,-38,38,8,22,13,8);
    M.gable(T.roof,MAT.plaster,0,-13,35,88,54,27,'x',5);
    M.box(MAT.stone,0,9,1,26,14,34);M.gable(T.roof,MAT.stone,0,4,35,33,32,17,'y',3);
    door(M,0,16,1,14,23);M.ball(MAT.gold,0,16.6,37,6,1,6,14);M.ball(T.cloth,0,17.2,37,4.8,1,4.8,14);
    for(const s of [-1,1])M.tube(MAT.steel,[-s*7,18.6,31],[s*7,18.6,44],.7,.7,5);
    for(const s of [-1,1]){windowAt(M,s*23,8.4,9,6,8);windowAt(M,s*33,8.4,9,5,8);bannerAt(M,T,s*16.6,9,14,5,14)}
    for(const x of [-28,28]){M.box(MAT.dark,x,-22,44,8,8,20);M.box(MAT.pale,x,-22,63,10,10,2)}
    for(let i=0;i<8;i++)if(i!==3&&i!==4){M.box(MAT.timber,-42+i*12,45,0,2,2,8)}
    for(const s of [-1,1])for(const z of [3,6])M.box(MAT.pine,s*28.5,45,z,28,1,1.2);
    M.box(MAT.timber,-30,24,9,20,1.6,1.4);for(const x of [-39,-21])M.box(MAT.timber,x,24,0,1.6,1.6,11);
    for(let i=0;i<4;i++){const x=-37+i*4.6;M.tube(MAT.pine,[x,26,1],[x,23,20],.6,.6,5);M.tube(MAT.steel,[x,23,20],[x,22.6,25],1.3,.1,5)}
    M.tube(MAT.timber,[28,30,0],[28,30,14],1,1,6);M.tube(MAT.timber,[21,30,12],[35,30,12],.8,.8,6);M.ball(MAT.hay,28,30,11,3.6,3,5,8);M.ball(MAT.cloth,28,30,18,2.6,2.6,2.8,8);
    M.ball(MAT.pine,36,34,12,3.4,1,3.4,10);M.ball(T.cloth,36,34.6,12,2.2,1,2.2,10);barrel(M,16,24);barrel(M,41,14);
  },
  tower(M,T){
    for(const s of [-1,1])bannerAt(M,T,s*15.5,20.2,22,6,24);M.box(T.cloth,0,22.6,55.6,34,.8,4);for(const s of [-1,1])M.box(T.cloth,s*22.6,2,55.6,.8,32,4);
    M.box(MAT.cobble,0,3,0,56,52,1.6);M.box(MAT.dark,0,2,1,46,42,8,42,38);M.box(MAT.stone,0,2,9,39,35,43,34,30);
    for(const s of [-1,1])for(const q of [-1,1])M.box(MAT.pale,s*18.4,2+q*16.4,1,6,6,50,4,4);
    M.box(MAT.pale,0,2,28,38,34,2.4);
    for(let i=0;i<5;i++)M.box(MAT.dark,-15+i*7.5,19,47,3,5,5);
    M.box(MAT.dark,0,2,52,44,40,3);M.box(MAT.plank,0,2,55,42,38,2);
    for(const s of [-1,1]){M.box(MAT.stone,0,2+s*19,55,44,3,5);M.box(MAT.stone,s*21,2,55,3,38,5)}battlement(M,MAT.pale,0,2,60,42,38,7);
    door(M,0,20.4,1,10,17);for(const s of [-1,1])M.box(MAT.hole,s*10,18.4,32,2.2,1,10);M.box(MAT.glass,0,18.4,34,3.4,1,9);
    M.tube(MAT.iron,[-9,21,14],[-9,24,16],.6,.6,5);M.ball(MAT.ember,-9,24,18.4,1.5,1.5,2.4,7);
    crate(M,18,27,0,6);barrel(M,-20,27);
  },
  forge(M,T){
    M.box(MAT.cobble,0,4,0,92,86,1.6);
    M.box(MAT.dark,-14,-10,1,56,50,5);M.box(MAT.stone,-14,-10,6,52,46,26);M.gable(T.roof,MAT.stone,-14,-10,32,64,58,26,'x',5);
    door(M,-16,13.4,1,12,20);windowAt(M,-32,13.4,12,6,8);windowAt(M,1,13.4,12,6,8);
    M.box(MAT.dark,27,-20,1,30,26,34);M.box(MAT.dark,27,-20,35,20,18,44,14,13);M.box(MAT.pale,27,-20,76,18,17,3);M.box(MAT.hole,27,-20,79,9,9,.4);
    M.box(MAT.pale,27,-6,5,20,3,17);M.box(MAT.hole,27,-4.8,6,15,2,13);M.ball(MAT.ember,27,-4,8,6,2,4,9);M.ball(MAT.glass,27,-3,7.6,3.6,1.6,2.8,8);
    for(const x of [14,43])M.box(MAT.timber,x,1,1,2.6,2.6,29);M.box(MAT.timber,28.5,1,28.6,32,3,2.4);
    M.quad(T.roof,[11,4,30],[46,4,30],[46,-10,38],[11,-10,38]);M.quad(MAT.oak,[11,4,30],[46,4,30],[46,4,28],[11,4,28]);
    M.tube(MAT.bark,[27,34,1],[27,34,7],4.4,4,9);M.box(MAT.iron,27,34,7,6,4,3,10,5);M.tube(MAT.iron,[32,34,9.2],[38,34,9.8],1.8,.3,6);
    M.tube(MAT.pine,[25,35,11],[33,37,12],.6,.6,5);M.box(MAT.steel,25,35,10.4,3,3,3);
    for(let i=0;i<9;i++)M.ball(MAT.coal,-2+hash(i,1)*11,29+hash(i,2)*8,1.6+hash(i,3)*3,2.6,2.4,2,6,.3,i);
    M.box(MAT.plank,-24,32,1,18,8,5);M.box(MAT.water,-24,32,5.6,15.6,5.6,.6);barrel(M,-39,28);
    M.box(MAT.timber,-8,15,8,1.4,1.4,1.4);for(let i=0;i<3;i++)M.tube(MAT.steel,[-42+i*3,17,1],[-41+i*3,14,16],.8,.8,5);
  },
  workshop(M,T){
    M.box(MAT.cobble,0,4,0,92,86,1.4);
    M.box(MAT.dark,0,-10,1,82,52,4);M.box(MAT.plank,0,-10,5,78,48,29);
    for(const x of [-39,-22,22,39])M.box(MAT.timber,x,14.4,1,3.4,2.4,33);M.box(MAT.timber,0,14.6,31,80,2.4,3);
    M.gable(T.roof,MAT.plank,0,-10,34,90,58,28,'x',5);M.box(MAT.plank,0,8,34,30,16,14);M.gable(T.roof,MAT.plank,0,4,47,36,32,14,'y',3);
    M.box(MAT.hole,0,14.4,2,38,1,26);M.box(MAT.timber,0,15,27,42,2.4,3);
    for(const s of [-1,1]){M.box(MAT.plank,s*25,17,2,14,1.6,25);M.tube(MAT.timber,[s*31,18.2,4],[s*19,18.2,25],.8,.8,4);windowAt(M,s*33,14.8,16,5,6)}
    M.box(MAT.timber,-5,30,6,30,2.4,2.4);M.box(MAT.timber,-5,20,6,30,2.4,2.4);for(const x of [-16,6])M.box(MAT.timber,x,25,6,2.4,12,2.4);
    wheel(M,-15,33,6,5.6,.4);wheel(M,7,33,6,5.6,.9);M.tube(MAT.pine,[8,25,9],[-18,25,17],1.2,1.2,6);
    wheel(M,31,30,8,7.4,.2);logs(M,-36,33,3,16);crate(M,39,24,1,7);barrel(M,22,38);
    M.tube(MAT.timber,[36,-8,60],[36,-8,30],1.4,1.4,6);
  },
  market(M,T){
    // cobble courtyard (barracks/forge/workshop), guild house (house), striped stalls (forge canopy), goods (mine/workshop)
    M.box(MAT.cobble,0,4,0,92,86,1.6);
    M.box(MAT.dark,-13,-15,1,50,40,4);M.box(MAT.plaster,-13,-15,5,46,36,19);
    beams(M,-36,10,3,5,19,4);for(const s of [-1,1])for(const y of [-31,-15,1])M.box(MAT.timber,-13+s*23,y,5,1.6,2,19);
    M.gable(T.roof,MAT.plaster,-13,-15,24,54,44,21,'x',4);
    door(M,-13,3.6,1,10,16);windowAt(M,-28,3.4,10,5,7);windowAt(M,2,3.4,10,5,7);
    M.ball(MAT.gold,-13,4.2,20.5,2.6,.7,2.6,10);M.ball(T.cloth,-13,4.6,20.5,1.7,.6,1.7,10);
    // right stall: open shed canopy with striped awning and gold counter
    for(const x of [17,41]){M.box(MAT.timber,x,-24,1,2.4,2.4,29);M.box(MAT.timber,x,2,1,2.4,2.4,20)}
    M.box(MAT.timber,29,2,19.5,26,2.4,2.2);
    for(let i=0;i<3;i++){const x0=14+i*10,x1=x0+10,mt=i%2?MAT.plaster:T.roof;
      M.quad(mt,[x0,4,21],[x1,4,21],[x1,-26,30],[x0,-26,30]);M.quad(MAT.oak,[x0,4,21],[x1,4,21],[x1,4,19],[x0,4,19])}
    M.box(MAT.plank,29,-8,1,22,10,9);crate(M,22,-8,10,5.5);
    for(let i=0;i<7;i++)M.ball(MAT.gold,30+hash(i,4)*8,-11+hash(i,5)*6,10.6+hash(i,6)*2,2.1,1.9,1.8,6,.28,i);
    // front-left stall: striped awning with crates, barrels and logs
    for(const x of [-41,-21]){M.box(MAT.timber,x,16,1,2.2,2.2,18);M.box(MAT.timber,x,30,1,2.2,2.2,13)}
    for(let i=0;i<3;i++){const x0=-43+i*8,x1=x0+8,mt=i%2?MAT.plaster:T.roof;
      M.quad(mt,[x0,32,14],[x1,32,14],[x1,14,19],[x0,14,19]);M.quad(MAT.oak,[x0,32,14],[x1,32,14],[x1,32,12.5],[x0,32,12.5])}
    M.box(MAT.plank,-31,23,1,18,8,7.5);crate(M,-36,23,8.5,4.5);crate(M,-26,23,8.5,4.5);
    barrel(M,-16,22);barrel(M,-19,36);logs(M,-31,39,2,10);
    // front-right trade cart reusing workshop wheels, crate and mine gold
    M.box(MAT.plank,23,27,5,20,12,2.5);for(const y of [21.5,32.5])M.box(MAT.timber,23,y,7.5,20,1.4,4);
    for(const y of [20.5,33.5]){wheel(M,17,y,5,5,.3);wheel(M,29,y,5,5,.8)}
    crate(M,18,27,7.5,5.5);for(let i=0;i<5;i++)M.ball(MAT.gold,26+hash(i,1)*5,24+hash(i,2)*5,8.2+hash(i,3)*1.6,1.9,1.8,1.6,6,.28,i);
    for(const y of [24,30])M.tube(MAT.pine,[33,y,6],[43,y,3],.9,.9,5);
    // courtyard lantern post (mine)
    M.tube(MAT.timber,[6,22,1],[6,22,17],.8,.8,6);M.ball(MAT.glass,6,23,15,1.8,1.8,2.4,7);
  },
  mine(M){
    M.ball(MAT.dirt,0,10,-3,48,36,8,16,.12,2);
    M.ball(MAT.ore,-2,-12,6,35,27,46,9,.17,5);M.ball(MAT.ore,-25,-3,3,21,22,30,8,.2,8);M.ball(MAT.ore,24,-5,3,23,23,33,8,.2,13);
    M.ball(MAT.ore,7,-20,16,20,16,42,7,.22,21);M.ball(MAT.ore,-37,14,2,10,9,11,7,.24,3);M.ball(MAT.ore,36,16,2,8,8,9,7,.24,4);
    M.box(MAT.ore,0,12,0,40,20,27,32,16);
    M.box(MAT.hole,0,22.4,0,22,1,21);for(const s of [-1,1]){M.box(MAT.timber,s*12.5,25,0,4,5,22);M.tube(MAT.timber,[s*12,27,14],[s*5,27,21],1,1,5)}
    M.box(MAT.pine,0,25,21,33,6,4);M.box(MAT.oak,0,28.2,22,9,.8,3);
    for(let i=0;i<5;i++)M.box(MAT.oak,3+i*1.5,25+i*4,0,15,1.8,1);for(const s of [-1,1])M.tube(MAT.iron,[3+s*4.4,24,1.6],[10+s*4.4,45,1.6],.6,.6,5);
    for(const x of [22,34])for(const y of [29,38])M.tube(MAT.iron,[x,y,2.4],[x,y+1.4,2.4],2.4,2.4,9);
    M.box(MAT.plank,28,34,3.4,16,9,7,20,11);M.box(MAT.iron,28,34,9.6,20.6,11.6,1);
    for(let i=0;i<11;i++)M.ball(MAT.gold,20.6+hash(i,4)*15,30.6+hash(i,5)*7,11.4+hash(i,6)*2,2.4,2.2,2,6,.28,i);
    for(const [x,y,z,r] of [[-26,18,14,3.4],[-17,10,31,3],[8,2,50,3.4],[30,16,20,3.6],[20,10,34,2.8],[-33,22,4,3],[-6,9,38,2.6]])for(let i=0;i<3;i++)M.ball(MAT.gold,x+hash(i,x)*5-2,y,z+hash(i,y,2)*4,r*(1-i*.2),r*.9,r*(1-i*.2),6,.25,i);
    M.tube(MAT.timber,[-20,30,0],[-20,30,15],.8,.8,6);M.ball(MAT.glass,-20,31,13,1.8,1.8,2.4,7);barrel(M,-29,33);
  }
};
const HEIGHT={hq:88,house:52,barracks:66,tower:66,forge:80,workshop:63,market:48};
function scaffold(M,h,top){
  for(const x of [-h+5,0,h-5])for(const y of [-h+10,h-4])M.tube(MAT.pine,[x,y,0],[x,y,top],1.1,1.1,5);
  for(let z=12;z<top;z+=14){
    for(const y of [-h+10,h-4])M.tube(MAT.pine,[-h+3,y,z],[h-3,y,z],.9,.9,5);
    M.box(MAT.plank,0,h-6,z+1,h*2-8,5,1);M.tube(MAT.pine,[-h+5,h-3,z-11],[0,h-3,z],.7,.7,5);
  }
}
/* stage 0..3 while under construction, 4 when complete */
function buildingSprite(type,team,stage=4){
  return cached(type+team+stage,()=>{
    const M=new Model(),T=TEAM[team]||TEAM[0],h=B_SIZE(type)*TS/2;BUILD[type](M,T);
    if(stage===4)return renderModel(M);
    const cut=HEIGHT[type]*[.08,.28,.5,.78][stage];
    const S=renderModel(M,{cut}),F=new Model();scaffold(F,h,Math.max(14,cut+9));
    S.front=renderModel(F,{ao:3});return S;
  });
}

