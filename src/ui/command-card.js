// Command card: the buttons for the selection, its information, and the numbers in the top bar.
const price=c=>[c.gold?'🪙'+c.gold:'',c.wood?'🪵'+c.wood:''].filter(Boolean).join(' ');
function actions(){
  const list=commandable(),a=[];if(!list.length)return a;
  const units=list.filter(isU);
  if(units.length){
    if(units.some(u=>u.type==='worker'))[['Q','house'],['W','barracks'],['E','tower'],['R','forge'],['T','workshop'],['Y','hq'],['U','market']].forEach(([k,t])=>{
      const d=B[t];a.push({k,n:d.name,i:d.icon,cost:d,tip:d.info,lock:d.req&&!hasDone(ME,d.req),on:mode&&mode.build===t,f:()=>{if(d.req&&!hasDone(ME,d.req))return say(d.name+' needs a '+B[d.req].name,'no');mode={build:t}}});
    });
    a.push({k:'A',n:'Attack',i:'🎯',tip:'Attack-move: fight anything on the way. Click a target or a spot.',on:mode&&mode.order==='amove',f:()=>mode={order:'amove'}},
      {k:'M',n:'Move',i:'👣',tip:'Move and ignore enemies.',on:mode&&mode.order==='move',f:()=>mode={order:'move'}},
      {k:'P',n:'Patrol',i:'🔁',tip:'Walk back and forth, engaging enemies.',on:mode&&mode.order==='patrol',f:()=>mode={order:'patrol'}},
      {k:'H',n:'Hold',i:'✋',tip:'Stand still and only hit what is in range.',f:()=>act({a:'hold',ids:units.map(u=>u.id)})},
      {k:'S',n:'Stop',i:'⛔',tip:'Cancel all orders.',f:()=>act({a:'stop',ids:units.map(u=>u.id)})});
  }else{
    const e=list[0],same=list.filter(b=>b.type===e.type&&b.prog>=1),d=B[e.type];
    const best=()=>[...same].sort((x,y)=>x.queue.length-y.queue.length)[0];
    if(same.length&&d.trains)d.trains.forEach((t,i)=>{const u=U[t],lock=u.req&&!hasDone(ME,u.req);a.push({k:'QWERT'[i],n:u.name,i:u.icon,cost:u,lock,tip:u.info+` Supply ${u.sup}.`,f:()=>act({a:'train',id:best().id,u:t})})});
    if(same.length&&e.type==='forge')Object.keys(UP).forEach((k,i)=>{const l=G.up[ME][k];if(l<UP[k].max)a.push({k:'QW'[i],n:UP[k].name+' '+(l+1),i:UP[k].icon,cost:upCost(l),tip:UP[k].info,f:()=>act({a:'research',id:best().id,k})})});
    if(same.length&&e.type==='market')[['Q','gold','wood','Wood','🪵'],['W','wood','gold','Gold','🪙']].forEach(([k,from,to,name,i])=>{
      a.push({k,n:`+${TRADE_GAIN} ${name}`,i,cost:{gold:from==='gold'?TRADE_COST:0,wood:from==='wood'?TRADE_COST:0},tip:`Trade ${TRADE_COST} ${from} for ${TRADE_GAIN} ${to}.`,f:()=>act({a:'trade',id:best().id,from})});
    });
    if(e.queue&&e.queue.length)a.push({k:'X',n:'Cancel',i:'↩️',tip:'Cancel the last queued item (full refund).',f:()=>act({a:'cancel',id:e.id})});
    if(e.prog<1)a.push({k:'X',n:'Cancel',i:'✖️',tip:'Cancel construction (75% refund).',f:()=>act({a:'scrap',id:e.id})});
  }
  return a;
}
function showTip(q){
  const t=$('tip');if(!q){t.style.display='none';return}
  t.innerHTML=`<b>${q.n}</b> [${q.k}]<br>${q.cost?price(q.cost)+'<br>':''}${q.tip||''}`;t.style.display='block';
}
function ui(){
  const R=G.res[ME];
  $('gold').textContent=Math.floor(R.gold);$('wood').textContent=Math.floor(R.wood);$('pop').textContent=supplyUsed(ME)+'/'+supplyCap(ME);
  $('clock').textContent=clock()+' · '+(G.mp?(ME?'you are red':'you are blue'):G.diff);$('bIdle').textContent='Idle: '+idleWorkers().length;
  const list=selected(),e=list[0];let h='';
  if(!e)h='<b>Nothing selected</b><br><span style="opacity:.7">Drag a box over your units, or press F for the army and . for idle workers.</span>';
  else if(list.length===1){
    const d=def(e);
    h=`<b>${d.icon} ${d.name}</b>${e.team===1-ME?' <span style="color:#ff7b6b">(enemy)</span>':''}<br>`;
    if(e.type==='mine')h+=`${e.gold} gold left`;
    else{
      h+=`HP ${Math.ceil(e.hp)}/${e.maxhp}`;
      if(isU(e))h+=` · ${d.heal?'Heals '+d.heal:'Damage '+(d.dmg+G.up[e.team].weapons*2)} · Armor ${G.up[e.team].armor*2}${e.carry?` · carrying ${e.carry} ${e.ck}`:''}`;
      if(e.prog<1)h+=`<br>Building ${Math.floor(e.prog*100)}% (right-click it with a worker to help)`;
      if(e.queue&&e.queue.length){const q=e.queue[0],time=UP[q]?upCost(G.up[e.team][q]).time:U[q].time;h+=`<br>${(U[q]||UP[q]).name} ${Math.floor(e.qp/time*100)}% · queued: ${e.queue.map(x=>(U[x]||UP[x]).icon).join('')}`}
      else if(isB(e)&&e.team===ME&&d.trains&&e.prog>=1)h+='<br>Right-click the map to set a rally point';
    }
  }else h=`<b>${list.length} selected</b> <span style="opacity:.7">(Tab: next type, click: only that one)</span>`;
  if(h!==uiKey){
    uiKey=h;let box=$('stats');
    if(!box){$('info').innerHTML='<div id="stats"></div><div id="units"></div>';box=$('stats')}
    box.innerHTML=h;
  }
  const uk=list.length>1?list.map(u=>u.id+':'+Math.ceil(u.hp/u.maxhp*10)).join():'';
  if(uk!==unitsKey){
    unitsKey=uk;$('units').replaceChildren(...(uk?list:[]).map(u=>{
      const b=document.createElement('button');b.innerHTML=`${def(u).icon}<i style="width:${Math.max(0,u.hp/u.maxhp)*26}px"></i>`;
      b.title=def(u).name;b.dataset.id=u.id;return b;
    }));
  }
  const a=actions(),key=a.map(q=>q.k+q.n+!!q.lock+!!q.on+!!(q.cost&&!afford(ME,q.cost))).join()+sel.join();
  if(key!==ui.k){
    ui.k=key;showTip(null);
    $('acts').replaceChildren(...a.map(q=>{
      const b=document.createElement('button');
      b.innerHTML=`${q.i} ${q.n}<kbd>${q.k}${q.cost?' · '+price(q.cost):''}</kbd>`;
      b.className=(q.on?'on':'')+(q.lock||q.cost&&!afford(ME,q.cost)?' no':'');
      b.onclick=()=>{q.f();b.blur()};
      b.onpointerenter=ev=>{if(ev.pointerType==='mouse')showTip(q)};b.onpointerleave=()=>showTip(null);
      return b;
    }));
  }
}
$('info').addEventListener('click',ev=>{const b=ev.target.closest('[data-id]');if(b)setSel([+b.dataset.id])});

