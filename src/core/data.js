// Game data: map size, units, buildings, upgrades and difficulty levels.
const TS=32;
const MAP_SIZES=[
  {name:'Small',w:96,h:64,mineGold:9000,mines:[],gap:1},
  {name:'Medium',w:144,h:96,mineGold:10125,mines:[[18,42],[86,78],[20,14]],gap:1.15},
  {name:'Large',w:192,h:128,mineGold:9000,mines:[[18,76],[14,42],[28,18],[46,108],[84,110],[126,108],[46,74],[48,38],[98,86]],gap:1.3}
];
let MW=MAP_SIZES[0].w,MH=MAP_SIZES[0].h,W=MW*TS,H=MH*TS,N=MW*MH;
const mapScale=()=>(MW/96+MH/64)/2;
const U={
  worker:{name:'Worker',icon:'⛏️',hp:55,r:9,speed:88,dmg:4,range:8,cd:1.1,sight:7,gold:50,wood:0,sup:1,time:9,info:'Gathers, builds and repairs.'},
  footman:{name:'Footman',icon:'⚔️',hp:130,r:11,speed:78,dmg:13,range:8,cd:1,sight:7,gold:80,wood:0,sup:1,time:11,bonus:{knight:1.8},info:'Tough melee. Strong against knights.'},
  archer:{name:'Archer',icon:'🏹',hp:70,r:10,speed:84,dmg:10,range:150,cd:1.15,sight:8,gold:60,wood:35,sup:1,time:12,bonus:{footman:1.4},info:'Ranged. Strong against footmen.'},
  knight:{name:'Knight',icon:'🐎',hp:185,r:13,speed:128,dmg:18,range:10,cd:1.1,sight:8,gold:140,wood:20,sup:2,time:16,req:'forge',bonus:{archer:1.7,catapult:2,ram:2},info:'Fast. Crushes archers and catapults. Needs a Forge.'},
  catapult:{name:'Catapult',icon:'🪨',hp:100,r:14,speed:48,dmg:36,range:270,minRange:70,cd:3.2,sight:8,gold:140,wood:110,sup:3,time:22,machine:true,splash:48,vsB:2.6,info:'Siege. Splash damage, wrecks buildings. Weak up close.'},
  crossbowman:{name:'Crossbowman',icon:'🔩',hp:75,r:10,speed:78,dmg:22,range:140,cd:2.2,sight:8,gold:90,wood:45,sup:1,time:14,bonus:{knight:1.8},info:'Slow, heavy shots. Strong against knights.'},
  healer:{name:'Healer',icon:'✨',hp:60,r:10,speed:84,dmg:0,heal:8,range:110,cd:1,sight:8,gold:90,wood:40,sup:1,time:14,req:'forge',info:'Heals nearby units, but not rams and catapults. Does not fight. Needs a Forge.'},
  ram:{name:'Ram',icon:'🐏',hp:320,r:14,speed:52,dmg:12,range:8,cd:1.6,sight:7,gold:120,wood:140,sup:3,time:22,machine:true,vsB:5,info:'Wrecks buildings up close. Weak against units.'}
};
const B={
  hq:{name:'Headquarters',icon:'🏰',hp:1500,size:4,sight:11,gold:350,wood:250,time:50,sup:10,trains:['worker'],info:'Trains workers. Drop-off for gold and wood.'},
  house:{name:'House',icon:'🏠',hp:350,size:2,sight:5,gold:0,wood:70,time:14,sup:8,info:'+8 supply.'},
  barracks:{name:'Barracks',icon:'🛡️',hp:700,size:3,sight:7,gold:110,wood:80,time:24,trains:['footman','archer','knight','crossbowman','healer'],info:'Trains footmen, archers, knights, crossbowmen and healers.'},
  tower:{name:'Tower',icon:'🗼',hp:500,size:2,sight:10,gold:80,wood:90,time:20,dmg:14,range:230,cd:1,info:'Shoots enemies in range.'},
  forge:{name:'Forge',icon:'⚒️',hp:600,size:3,sight:6,gold:140,wood:90,time:25,info:'Upgrades. Unlocks knights, healers and the workshop.'},
  workshop:{name:'Workshop',icon:'⚙️',hp:600,size:3,sight:6,gold:150,wood:140,time:28,trains:['catapult','ram'],req:'forge',info:'Trains catapults and rams. Needs a Forge.'},
  market:{name:'Market',icon:'🏪',hp:500,size:3,sight:6,gold:80,wood:100,time:20,info:'Trade resources: 100 gold for 50 wood, or 100 wood for 50 gold.'}
};
const TRADE_COST=100,TRADE_GAIN=50;
const MINE={name:'Gold mine',icon:'🪙',size:3,hp:1,sight:0};
const UP={weapons:{name:'Weapons',max:5,icon:'🗡️',info:'+2 damage to all units'},armor:{name:'Armor',max:3,icon:'🥋',info:'-2 damage taken by units'}};
const upCost=l=>({gold:100+l*75,wood:50+l*50,time:28+l*8});
const DIFF={
  easy:{workers:8,first:330,wave:6,grow:2,rate:.8,towers:1,barracks:1,gap:110},
  normal:{workers:12,first:240,wave:9,grow:4,rate:1,towers:2,barracks:2,gap:90},
  hard:{workers:15,first:190,wave:12,grow:5,rate:1.25,towers:3,barracks:3,gap:70}
};
const DEMO={workers:16,first:0,wave:24,grow:4,rate:1.6,towers:3,barracks:3,gap:40};
const def=e=>U[e.type]||B[e.type]||MINE;
const isU=e=>!!U[e.type], isB=e=>!!B[e.type];

