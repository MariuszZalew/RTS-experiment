/* ---- direct connection for the downloaded file (no artifact channel) ----
   Same shape as the artifact's channel, carried over a WebRTC data link.
   A public PeerJS server only introduces the two browsers by game code. */
const Direct={peer:null,conn:null,me:'HOST',mine:{},theirs:null,cb:null,code:'',status:'',heard:0,friend:null,tried:0,
  peers(){const l=[{peer:this.me,sameTab:true,presence:this.mine}];if(this.theirs)l.push({peer:this.me==='HOST'?'GUEST':'HOST',sameTab:false,presence:this.theirs});return l},
  onPeers(f){this.cb=f},
  presence(patch){
    for(const k in patch){if(patch[k]===null)delete this.mine[k];else this.mine[k]=patch[k]}
    const c=this.conn;
    if(c&&c.open&&!(c.dataChannel&&c.dataChannel.bufferedAmount>60000&&patch.s))c.send({p:this.mine});
    return Promise.resolve();
  },
  fire(){if(this.cb)this.cb()},
  close(){
    const p=this.peer;this.peer=this.conn=this.theirs=this.friend=null;this.mine={};this.code=this.status='';
    if(p)setTimeout(()=>p.destroy(),300); // let the goodbye go out first
  },
  wire(c){
    this.conn=c;
    c.on('open',()=>{if(this.conn!==c)return;this.heard=Date.now();this.status='';if(NET.wait)this.resumed();else if(this.me==='GUEST')joinGame('HOST');else this.friend=c.peer;c.send({p:this.mine})});
    c.on('data',d=>{if(this.conn!==c||!d||typeof d!=='object')return;this.heard=Date.now();if(d.p&&typeof d.p==='object'){this.theirs=d.p;this.fire()}});
    const gone=()=>{if(this.conn===c)this.dropped()};
    c.on('close',gone);c.on('error',gone);
  },
  /* a goodbye clears the friend's presence first, so a drop during a match means a broken link */
  dropped(){
    this.conn=null;
    if(!NET.role||!NET.peer||!G.mp||G.over){this.theirs=null;this.fire();return}
    if(NET.wait)return;
    NET.wait=Date.now();this.tried=0;
    card('<h1>Connection lost</h1><p>The game is on hold while it reconnects. It gives up after a minute.</p><button data-a="back">Leave match</button>');
  },
  resumed(){NET.wait=0;NET.last=performance.now();closeCard();say('Reconnected','done')},
  /* the guest calls again, the host only has to stay reachable */
  retry(){
    if(Date.now()-NET.wait>60000){NET.wait=0;this.theirs=null;this.fire();return}
    const p=this.peer,old=this.conn;
    if(p.disconnected&&!p.destroyed){p.reconnect();return}
    if(this.me!=='GUEST'||!p.open||Date.now()-this.tried<8000)return;
    this.tried=Date.now();this.wire(p.connect('outpost-rts-'+this.code,{reliable:true,serialization:'json'}));
    if(old)old.close();
  },
  fail(text){this.close();NET.role=NET.peer=null;this.status=text;if(G.mp){G.mp=false;lost(text)}else if(lobbyOpen)lobby()},
  host(){
    leaveMatch();
    const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',code=Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>A[v%A.length]).join('');
    this.me='HOST';this.code=code;this.status='Getting a game code…';
    const p=this.peer=new Peer('outpost-rts-'+code);
    p.on('open',()=>{if(this.peer!==p)return;this.status='';hostGame();if(lobbyOpen)lobby()});
    p.on('connection',c=>{
      if(this.peer!==p)return;
      if(G.mp&&NET.peer){ // only the same friend may come back into a running match
        if(c.peer!==this.friend){c.on('open',()=>c.close());return}
        const old=this.conn;this.wire(c);if(old)old.close();return;
      }
      if(this.conn&&this.conn.open){c.on('open',()=>c.close());return}this.wire(c)});
    p.on('disconnected',()=>{if(this.peer===p&&!this.conn&&!p.destroyed)p.reconnect()});
    p.on('error',e=>{if(this.peer===p&&!NET.wait&&!(this.conn&&this.conn.open))this.fail('Could not create a game ('+e.type+'). Check your internet connection.')});
    lobby();
  },
  join(text){
    const code=String(text).toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(code.length!==6){this.status='A game code has 6 characters.';return lobby()}
    leaveMatch();
    this.me='GUEST';this.code=code;this.status='Connecting…';
    const p=this.peer=new Peer();
    p.on('open',()=>{if(this.peer===p)this.wire(p.connect('outpost-rts-'+code,{reliable:true,serialization:'json'}))});
    p.on('error',e=>{if(this.peer===p&&!NET.wait&&!(this.conn&&this.conn.open))this.fail(e.type==='peer-unavailable'?'No game with that code. Check it and make sure the host is still waiting.':'Could not connect ('+e.type+').')});
    setTimeout(()=>{if(this.peer===p&&!NET.wait&&!(this.conn&&this.conn.open))this.fail('Could not reach the host. A firewall or strict network may be blocking the connection.')},25000);
    lobby();
  },
  lobbyCard(){
    if(NET.role==='host')return card(`<h1>Waiting for your friend…</h1><p>Send them this code:</p><p style="font:700 34px monospace;letter-spacing:6px;user-select:all;-webkit-user-select:all">${this.code}</p><button data-a="copy">Copy code</button><button data-a="back">Cancel</button><p>Keep this window open: the game runs in your browser.</p>`);
    if(this.peer)return card(`<h1>${this.me==='HOST'?'Hosting':'Joining'}…</h1><p>${this.status||'Starting the match…'}</p><button data-a="back">Cancel</button>`);
    card(`<h1>Two players</h1><p>You both open this file. One hosts and sends the code, the other types it in. The host picks the map and speed.</p><button data-a="map">${mapLabel()}</button><button data-a="tempo">${tempoLabel()}</button><br><button data-a="host">Host a game</button><h3>Join a game</h3><input id="code" maxlength="8" placeholder="CODE" autocomplete="off" spellcheck="false" style="font:20px monospace;text-transform:uppercase;width:130px;padding:6px;background:#0d100c;color:#ece7d5;border:1px solid #57634a;border-radius:5px;user-select:text;-webkit-user-select:text"> <button data-a="connect">Join</button><p style="color:#ffb4a8">${this.status}</p><button data-a="back">Back</button>`);
    $('code').onkeydown=e=>{if(e.key==='Enter')this.join(e.target.value)};
  }
};
/* notice a friend who vanished without saying goodbye */
setInterval(()=>{
  if(NET.wait)return Direct.retry();
  const c=Direct.conn;if(!c||!c.open)return;
  c.send({ping:1});
  if(Date.now()-Direct.heard>15000){Direct.conn=null;c.close();Direct.dropped()}
},2000);

