// Two players: connection, lobby, start and end of a match, and the time steps of the host.
function leaveMatch(keepLink){
  if(NET.role)publish({mp:null,s:null,cmds:null});
  if(!keepLink&&room===Direct&&(NET.role||Direct.peer))Direct.close();
  NET.role=NET.peer=null;NET.cmds=[];NET.wait=0;ME=0;
}
function lobby(){
  lobbyOpen=true;
  if(room===Direct)return Direct.lobbyCard();
  if(!room){card(`<h1>Two players</h1><p>${roomTried?'The live channel is not available here. Open the shared artifact page while signed in; a downloaded copy of the file cannot connect.':'Connecting…'}</p><button data-a="back">Back</button>`);return}
  if(NET.role==='host'){card(`<h1>Waiting for a player…</h1><p>Your friend opens this same page, chooses <b>Two players</b> and joins game <b>#${String(myPeer()).slice(0,4)}</b>.<br>Keep this tab open: the game runs in your browser.</p><button data-a="back">Cancel</button>`);return}
  if(NET.role==='guest'){card(`<h1>Joining…</h1><button data-a="back">Cancel</button>`);return}
  const open=room.peers().filter(p=>!p.sameTab&&p.presence.mp&&p.presence.mp.h&&!p.presence.mp.g);
  card(`<h1>Two players</h1><p>One of you hosts (blue), the other joins (red). The host picks the map and speed.</p><button data-a="map">${mapLabel()}</button><button data-a="tempo">${tempoLabel()}</button><br><button data-a="host">Host a game</button><h3>Open games</h3><div id="games">${open.length?'':'None yet.'}</div><button data-a="back">Back</button>`);
  for(const p of open){
    const b=document.createElement('button');b.textContent='Join game #'+String(p.peer).slice(0,4);b.dataset.a='join';b.dataset.p=p.peer;$('games').append(b);
  }
}
function hostGame(){leaveMatch(true);NET.role='host';publish({mp:{h:1},s:null,cmds:null});lobby()}
function joinGame(p){leaveMatch(true);NET.role='guest';NET.peer=p;NET.match=0;NET.seq=0;publish({mp:{j:p},s:null,cmds:[]});lobby()}
function lost(why){
  leaveMatch();lobbyOpen=false;G.paused=true;G.over=G.over||'left';
  card(`<h1>Match ended</h1><p>${why}</p><button data-a="mp">Two players</button><button data-a="back">Main menu</button>`);
}
function onPeers(){
  const me=myPeer(),all=room.peers(),them=all.find(p=>p.peer===NET.peer),mp=them&&them.presence.mp;
  if(NET.role==='host'){
    if(!NET.peer){
      const g=all.find(p=>!p.sameTab&&p.presence.mp&&p.presence.mp.j===me);
      if(g){NET.peer=g.peer;NET.match=Date.now();NET.ack=0;NET.msg=[0,''];ME=0;newGame('normal',mapNo,randomSeed(),room===Direct?sizeNo:0);G.mp=true;G.speed=NET.speed;owed=0;lobbyOpen=false;closeCard();say('Player joined. You are BLUE.','done');sendState()}
    }else if(!mp||mp.j!==me){if(!G.over)lost('The other player left.')}
    else for(const c of Array.isArray(them.presence.cmds)?them.presence.cmds:[])if(c&&c.n>NET.ack){NET.ack=c.n;if(!G.over)applyRemote(c)}
  }else if(NET.role==='guest'){
    if(!mp||!mp.h){if(!(G.mp&&G.over))lost('The host left.')}
    else if(mp.g===me&&them.presence.s){try{unpack(them.presence.s)}catch(err){console.warn('bad packet',err)}}
    else if(mp.g&&mp.g!==me)lost('Someone else joined that game first.');
  }
  if(lobbyOpen&&menuOpen&&!NET.role&&room!==Direct)lobby();
}
if(window.claude&&window.claude.use)window.claude.use('room').then(r=>{
  room=r;roomTried=true;if(r)r.onPeers(onPeers,()=>{room=null;if(NET.role)lost('The connection was closed.')});if(lobbyOpen&&menuOpen)lobby();
});else{roomTried=true;if(typeof Peer==='function'){room=Direct;Direct.onPeers(onPeers)}}
/* frame() steps the host's game smoothly; the timer keeps it going in a hidden tab, where drawing stops */
let tickAt=performance.now(),owed=0;
function hostStep(){
  const now=performance.now(),dt=Math.min(1.5,(now-tickAt)/1000);tickAt=now;
  if(NET.role!=='host'||!NET.peer||!G.mp||NET.wait)return;
  if(!G.paused&&!G.over){owed+=dt*G.speed;while(owed>=1/30&&!G.over){update(1/30);owed-=1/30}}
}
setInterval(()=>{
  hostStep();
  if(NET.role==='host'&&NET.peer&&G.mp&&!NET.wait)sendState();
},125);

