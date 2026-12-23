/* ---- trees and crags ---- */
const LEAF=['#4f7f35','#5d8c3a','#40702f','#6f9440'].map(c=>mat(c,'leaf')),NEEDLE=['#2f5e38','#386a3c','#28533a'].map(c=>mat(c,'needle'));
const TREES=12,CRAGS=14;
const treeSprite=i=>cached('tree'+i,()=>{
  const M=new Model(),r=n=>hash(i,n,31);
  if(i%2){ // pine
    const h=46+r(1)*14,mt=NEEDLE[i%3];M.tube(MAT.bark,[0,0,0],[0,0,h*.4],2.4,1.8,7);
    for(let q=0;q<7;q++){
      const z=9+q*(h-13)/7,w=(1-q/8)*(14.5+r(2)*3),t=z+h*.2,n=16;
      for(let j=0;j<n;j++){
        const pt=a=>{const w1=w*(a%2?.8:1.06)*(.92+hash(a%n,q,i)*.16),g=(a%n)/n*6.283+q;return[Math.cos(g)*w1,Math.sin(g)*w1,z-(a%2?0:2.8)]};
        const a=pt(j),b=pt(j+1);M.tri(mt,a,b,[0,0,t]);M.tri(mt,a,b,[0,0,z+2]);
      }
    }
  }else{ // broadleaf
    const h=30+r(1)*9;M.tube(MAT.bark,[0,0,0],[0,0,h*.75],3,2,8);for(const s of [-1,1])M.tube(MAT.bark,[0,0,h*.4],[s*7,2,h*.8],1.6,.9,6);
    for(let q=0;q<34;q++){
      const a=q*2.4,e=1-(q+.5)/34*1.55,s=Math.sqrt(Math.max(0,1-e*e)),w=12.5+r(3)*3,size=4.6+hash(q,i,5)*2.6;
      M.ball(LEAF[(i/2+(hash(q,i,6)<.3?1:0))%4|0],Math.cos(a)*s*w,Math.sin(a)*s*w,h+e*10.5,size,size,size*.86,7,.16,q+i);
    }
  }
  return renderModel(M,{ao:4,edge:.72});
});
const cragSprite=i=>cached('crag'+i,()=>{
  const M=new Model(),r=n=>hash(i,n,57);
  M.ball(MAT.rock,r(1)*6-3,-3,3,15+r(7)*8,13+r(8)*6,18+r(2)*27,7+i%3,.26,i*3+1);M.ball(MAT.rock,-11+r(3)*4,7,2,12,10,15+r(4)*8,7,.22,i*3+2);M.ball(MAT.rock,11-r(5)*4,8,2,12,10,11+r(6)*12,7,.22,i*3+3);
  for(let q=0;q<4;q++)M.ball(MAT.rock,-16+hash(q,i)*32,15+hash(q,i,2)*4,1,2.6+hash(q,i,3)*2,2.6,2.6,6,.25,q);
  return renderModel(M,{ao:6,edge:.72});
});

