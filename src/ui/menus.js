// Menus: start, pause and result cards, autosave, game speed and the buttons in the top bar.
const clock=()=>Math.floor(G.t/60)+':'+String(Math.floor(G.t%60)).padStart(2,'0');
let menuOpen=false;
function card(html){$('card').innerHTML=html;$('over').style.display='flex';menuOpen=true;drag=null;keys={}}
function closeCard(){$('over').style.display='none';menuOpen=false;sync()}
const mapLabel=()=>'Map: '+MAPS[mapNo].name,sizeLabel=()=>'Size: '+MAP_SIZES[sizeNo].name+' ('+MAP_SIZES[sizeNo].w+'×'+MAP_SIZES[sizeNo].h+')',tempoLabel=()=>'Speed: '+NET.speed+'×';
const startButtons=()=>`${readSave()?'<button data-a="continue">Continue saved game</button>':''}<button data-a="map">${mapLabel()}</button><button data-a="size">${sizeLabel()}</button><br><button data-a="mp">Two players</button><button data-a="easy">Easy</button><button data-a="normal">Normal</button><button data-a="hard">Hard</button><button data-a="demo">Watch demo</button>`;
const help=`<h3>Goal</h3>Destroy the enemy headquarters. Workers gather 🪙 and 🪵, houses raise your supply, a Forge unlocks knights, healers, catapults and rams.
<h3>Mouse</h3>Drag to box-select · double-click or Ctrl-click selects all of a type · Shift adds<br>Right-click does the smart thing (move, attack, mine, chop, repair, rally) · Shift queues orders<br>Wheel zooms · middle-drag or Space+drag scrolls · minimap left = look, right = order
<h3>Keys</h3>Arrows scroll · <b>A</b> attack-move · <b>M</b> move · <b>P</b> patrol · <b>H</b> hold · <b>S</b> stop<br><b>Q W E R T Y U</b> build or train · <b>X</b> cancel · <b>Delete</b> demolish<br><b>F</b> army · <b>.</b> idle worker · <b>Space</b> jump to alert · <b>Tab</b> next type · <b>Pause</b> button or <b>Enter</b><br>Ctrl/Alt+1–9 saves a group, 1–9 recalls (twice to center)
<h3>Touch</h3>Tap to select or order · drag to scroll · pinch to zoom · <b>Box</b> button to drag-select`;
function intro(){card(`<h1>Outpost</h1><h3>Start a game</h3>${startButtons()}${help}`)}
function menu(){if(G.mp){card(`<h1>Match in progress</h1><button data-a="resume">Resume</button><button data-a="back">Leave match</button>${help}`);return}card(`<h1>Paused</h1><button data-a="resume">Resume</button><h3>New game</h3>${startButtons()}${help}`)}
function finish(win){
  if(G.over)return;G.over=win?'win':'lose';beep(win?'win':'alert');
  const s=G.stats[ME];
  card(`<h1>${win?'Victory!':'Defeat'}</h1><p>${win?'The enemy headquarters lies in ruins.':'Your headquarters has fallen.'}<br>Time ${clock()} · ${G.mp?'two players':G.diff} · ${MAP_SIZES[G.size||0].name}<br>Units trained: ${s.made} · Enemies destroyed: ${s.killed}</p><h3>Play again</h3>${G.mp?'<button data-a="mp">Two players</button><button data-a="back">Main menu</button>':startButtons()}<button data-a="look">Look around</button>`);
}
$('card').onclick=ev=>{
  const a=ev.target.dataset.a;if(!a)return;
  if(a==='resume'||a==='look'){closeCard();return}
  if(a==='map'){mapNo=(mapNo+1)%MAPS.length;ev.target.textContent=mapLabel();return}
  if(a==='size'){sizeNo=(sizeNo+1)%MAP_SIZES.length;ev.target.textContent=sizeLabel();return}
  if(a==='tempo'){NET.speed=speeds[(speeds.indexOf(NET.speed)+1)%speeds.length];ev.target.textContent=tempoLabel();return}
  if(a==='continue'){const s=readSave();if(s){leaveMatch();lobbyOpen=false;restore(s);G.paused=false;closeCard()}return}
  if(a==='mp'){if(G.mp){leaveMatch();newGame(difficulty);G.paused=true}lobby();return}
  if(a==='host'){room===Direct?Direct.host():hostGame();return}
  if(a==='connect'){Direct.join($('code').value);return}
  if(a==='copy'){const b=ev.target;navigator.clipboard&&navigator.clipboard.writeText(Direct.code).then(()=>b.textContent='Copied',()=>{});return}
  if(a==='join'){joinGame(ev.target.dataset.p);return}
  if(a==='back'){const was=NET.role||G.mp;leaveMatch();if(room===Direct)Direct.close();lobbyOpen=false;if(was){newGame(difficulty);G.paused=true}intro();return}
  leaveMatch();lobbyOpen=false;
  newGame(a==='demo'?difficulty:a);
  if(a==='demo'){G.demo=G.auto=true;G.speed=2;fogT=0}else difficulty=a;
  closeCard();
  if(a!=='demo')say('Your workers are busy. Start with a Barracks (select a worker).');
};
function sync(){
  $('bAuto').classList.toggle('on',G.auto);$('bSpeed').textContent=G.speed+'×';
  $('bPause').textContent=G.paused?'Resume':'Pause';$('bPause').classList.toggle('on',G.paused);
  $('bBox').classList.toggle('on',boxMode);$('bSound').textContent=muted?'🔇':'🔊';
}
const speeds=[.5,1,2,4];
/* one autosave of the game against the computer; storage can be blocked, so failures are ignored */
const SAVE='outpost-save';
function readSave(){try{const s=JSON.parse(localStorage.getItem(SAVE)),sz=s&&s.G&&MAP_SIZES[s.G.size||0];return s&&s.G&&sz&&s.G.terr&&s.G.terr.length===sz.w*sz.h&&MAPS[s.G.map]?s:null}catch(e){return null}}
function autosave(){
  if(G.mp||G.demo||!G.t)return;
  try{if(G.over)localStorage.removeItem(SAVE);else localStorage.setItem(SAVE,JSON.stringify({G,cam,groups}))}catch(e){}
}
setInterval(autosave,10000);addEventListener('pagehide',autosave);
const speed=d=>{if(G.mp)return;G.speed=speeds[clamp(speeds.indexOf(G.speed)+d,0,3)];sync()};
const togglePause=()=>{if(NET.role==='guest'){if(!G.over)act({a:'pause',on:!G.paused});return}if(!G.over){G.paused=!G.paused;sync()}};
$('bIdle').onclick=nextIdle;$('bArmy').onclick=selectArmy;
$('bBox').onclick=()=>{boxMode=!boxMode;sync()};
$('bAuto').onclick=()=>{if(G.mp)return;G.auto=!G.auto;fogT=0;sync()};
$('bSpeed').onclick=()=>{if(G.mp)return;G.speed=speeds[(speeds.indexOf(G.speed)+1)%4];sync()};
$('bPause').onclick=togglePause;
$('bSound').onclick=()=>{muted=!muted;sync()};
$('bMenu').onclick=()=>{menuOpen&&!G.over?closeCard():menu()};
for(const b of document.querySelectorAll('header button'))b.addEventListener('click',()=>b.blur());

