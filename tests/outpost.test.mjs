// Tests of the Outpost rules: random maps, resources, limits, upgrades, new units and two-player sync.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadGame } from './load-game.mjs';

const g = loadGame();
const RANDOM = 3;
const seeds = Array.from({ length: 200 }, (_, i) => 1 + i * 10737418);
const run = seconds => { for (let i = 0; i < seconds * 30; i++) g.update(1 / 30); };
const plain = v => JSON.parse(JSON.stringify(v));
const newGame = (map = 0, seed, size = 0) => { g.room = null; g.ME = 0; g.newGame('normal', map, seed, size); g.G.aiT = 1e9; };
// leaves only the headquarters, so that units meet nobody by accident
const emptyField = () => { newGame(); for (const e of g.G.ents) if (g.U[e.type]) e.hp = 0; run(0.1); };
const mines = () => g.G.ents.filter(e => e.type === 'mine');
const count = (team, type) => g.G.ents.filter(e => e.team === team && e.type === type).length;

test('Random is the fourth map', () => assert.deepEqual(plain(g.MAPS.map(m => m.name)), ['Lake', 'River', 'Highlands', 'Random']));

test('a random map depends only on its seed', () => {
  assert.deepEqual(g.makeMap(RANDOM, 77).t, g.makeMap(RANDOM, 77).t);
  assert.notDeepEqual(g.makeMap(RANDOM, 77).t, g.makeMap(RANDOM, 78).t);
});

test('each new random game gets a new seed', () => {
  newGame(RANDOM); const first = g.G.seed;
  newGame(RANDOM); assert.notEqual(g.G.seed, first);
});

test('200 random maps give both sides the same terrain', () => {
  for (const seed of seeds) {
    const t = g.makeMap(RANDOM, seed).t;
    assert.ok(t.every((v, i) => v === t[g.N - 1 - i]), `seed ${seed}`);
  }
});

test('200 random maps have forest, and an obstacle of water or rock', () => {
  for (const seed of seeds) {
    const t = g.makeMap(RANDOM, seed).t, tiles = v => t.filter(q => q === v).length;
    assert.ok(tiles(3) > 500 && tiles(3) < 2400, `seed ${seed}: forest ${tiles(3)}`);
    assert.ok(tiles(1) + tiles(2) > 60, `seed ${seed}: obstacles ${tiles(1) + tiles(2)}`);
  }
});

function assertReachable(label) {
  const [hq, foe] = [0, 1].map(team => g.G.ents.find(e => e.type === 'hq' && e.team === team));
  for (const target of [foe, ...mines()]) {
    const close = (x, y) => Math.max(Math.abs(x - target.x), Math.abs(y - target.y)) < 3.1 * g.TS;
    const path = g.findPath(hq.x, hq.y + 2.5 * g.TS, target.x, target.y, close), end = path.at(-1);
    assert.ok(end && close(...end), `${label}: no path to ${target.type}`);
  }
}
test('units can walk to the enemy and to each mine on fixed maps', () => {
  for (const map of [0, 1, 2]) { newGame(map); assertReachable(g.MAPS[map].name); }
});
test('units can walk to the enemy and to each mine on random maps', () => {
  for (const seed of seeds) { newGame(RANDOM, seed); assertReachable('seed ' + seed); }
});

test('a game starts with more resources', () => {
  newGame();
  assert.deepEqual(plain(g.G.res), [{ gold: 400, wood: 250 }, { gold: 400, wood: 250 }]);
  assert.equal(mines().length, 6);
  assert.ok(mines().every(m => m.gold === 9000));
  assert.equal(Math.max(...g.G.wood), 90);
});

test('supply stops at 100, and at 80 on the artifact channel', () => {
  newGame();
  for (let i = 0; i < 15; i++) g.add('house', 0, (50 + i * 2) * g.TS, 60 * g.TS);
  assert.equal(g.supplyCap(0), 100);
  g.G.mp = true; assert.equal(g.supplyCap(0), 80);
  g.room = g.Direct; assert.equal(g.supplyCap(0), 100);
});

test('100 units can be selected', () => {
  g.setSel(Array.from({ length: 120 }, (_, i) => i)); assert.equal(g.sel.length, 100);
});

test('weapons stop at level 5 and armor at level 3', () => {
  emptyField(); g.G.res[0] = { gold: 1e5, wood: 1e5 };
  const forge = g.add('forge', 0, 30 * g.TS, 55 * g.TS);
  for (const [k, max] of [['weapons', 5], ['armor', 3]]) {
    let done = 0; while (done < 9 && g.research(forge, k)) { run(70); done++; }
    assert.equal(g.G.up[0][k], max);
  }
});

test('the computer researches weapons to level 5', () => {
  emptyField(); g.G.up[0] = { weapons: 4, armor: 3 }; g.G.res[0] = { gold: 5000, wood: 5000 };
  const forge = g.add('forge', 0, 30 * g.TS, 55 * g.TS);
  for (let i = 0; i < 7; i++) g.add('footman', 0, 20 * g.TS, (50 + i) * g.TS);
  g.brain(0, g.DEMO); assert.deepEqual(plain(forge.queue), ['weapons']);
});

test('barracks train the new infantry and the workshop trains rams', () => {
  emptyField(); g.G.res[0] = { gold: 5000, wood: 5000 };
  const barracks = g.add('barracks', 0, 30 * g.TS, 55 * g.TS), workshop = g.add('workshop', 0, 36 * g.TS, 55 * g.TS);
  assert.ok(g.B.barracks.trains.includes('crossbowman') && g.B.barracks.trains.includes('healer') && g.B.workshop.trains.includes('ram'));
  assert.equal(g.train(barracks, 'crossbowman'), true);
  assert.equal(g.train(barracks, 'healer'), false, 'healer needs a forge');
  assert.equal(g.train(workshop, 'ram'), true);
  g.add('forge', 0, 42 * g.TS, 55 * g.TS); assert.equal(g.train(barracks, 'healer'), true);
});

test('each trained unit has its own key on the command card', () => {
  emptyField(); const barracks = g.add('barracks', 0, 30 * g.TS, 55 * g.TS); g.setSel([barracks.id]);
  assert.deepEqual(plain(g.actions().map(a => a.k)), ['Q', 'W', 'E', 'R', 'T']);
});

const hit = (attacker, target) => {
  emptyField(); const a = g.add(attacker, 0, 700, 700), o = g.add(target, 1, 730, 700);
  g.strike(a, o); return o.maxhp - o.hp;
};
test('a crossbowman hits knights harder', () => {
  assert.equal(hit('crossbowman', 'footman'), 22);
  assert.ok(Math.abs(hit('crossbowman', 'knight') - 39.6) < 1e-9);
});
test('a ram wrecks buildings and barely hurts units', () => {
  assert.equal(hit('ram', 'footman'), 12); assert.equal(hit('ram', 'house'), 60);
});
test('a ram picks a building before a closer unit', () => {
  emptyField(); const ram = g.add('ram', 0, 700, 700); g.add('footman', 1, 740, 700); const house = g.add('house', 1, 850, 700);
  assert.equal(g.acquire(ram, 250), house);
});

test('a healer walks to a wounded friend and heals it', () => {
  emptyField(); const healer = g.add('healer', 0, 600, 1000), hurt = g.add('footman', 0, 760, 1000);
  hurt.hp = 50; run(6); assert.ok(hurt.hp >= 74, `hp ${hurt.hp}`); run(20); assert.equal(hurt.hp, hurt.maxhp);
  assert.equal(healer.hp, healer.maxhp);
});
test('a healer skips enemies', () => {
  emptyField(); g.add('healer', 0, 600, 1000); const foe = g.add('worker', 1, 640, 1000); foe.hp = 20; run(3); assert.equal(foe.hp, 20);
});
test('a healer skips machines and itself', () => {
  emptyField(); const healer = g.add('healer', 0, 600, 1000); healer.hp = 30;
  const others = [g.add('ram', 0, 640, 1000), g.add('catapult', 0, 640, 1040)];
  others.forEach(e => e.hp = 20); run(3);
  assert.deepEqual([healer, ...others].map(e => e.hp), [30, 20, 20]);
});
test('a healer on attack-move heals first and then goes on', () => {
  emptyField(); const healer = g.add('healer', 0, 600, 1000), hurt = g.add('footman', 0, 650, 1000); hurt.hp = 114;
  g.setOrder(healer, { k: 'amove', x: 1000, y: 1000 }); run(1.5); assert.ok(healer.x < 700); run(8);
  assert.equal(hurt.hp, hurt.maxhp); assert.ok(Math.abs(healer.x - 1000) < 60, `x ${healer.x}`);
});
test('a healer never fights', () => {
  emptyField(); const healer = g.add('healer', 0, 600, 1000), foe = g.add('worker', 1, 640, 1000);
  g.retaliate(healer, foe); assert.equal(healer.order, null);
  g.setOrder(healer, { k: 'attack', id: foe.id }); run(5); assert.equal(foe.hp, foe.maxhp);
});

test('the computer trains each new unit type', () => {
  emptyField(); g.G.res[0] = { gold: 1e5, wood: 1e5 };
  g.add('barracks', 0, 30 * g.TS, 55 * g.TS); g.add('forge', 0, 42 * g.TS, 55 * g.TS); g.add('workshop', 0, 36 * g.TS, 55 * g.TS);
  for (let i = 0; i < 6; i++) g.add('house', 0, (50 + i * 2) * g.TS, 60 * g.TS);
  for (let i = 0; i < 9; i++) g.add('footman', 0, 20 * g.TS, (48 + i) * g.TS);
  for (let i = 0; i < 2; i++) { const k = g.add('knight', 1, 85 * g.TS, (8 + i) * g.TS); g.setOrder(k, { k: 'hold' }); }
  for (let i = 0; i < 100; i++) { g.brain(0, { ...g.DEMO, first: 1e9 }); g.G.ai[0].next = 1e9; run(2); }
  for (const type of ['crossbowman', 'healer', 'ram', 'catapult', 'knight']) assert.ok(count(0, type) > 0, type);
});

test('each unit type has a model in each pose', () => {
  for (const type of Object.keys(g.U)) for (const pose of ['idle', 'walk', 'hit']) {
    const M = new g.Model(); g.UNIT[type](M, g.TEAM[0], pose, 0, '');
    assert.ok(M.p.length > 0 && M.p.every(Number.isFinite), type + ' ' + pose);
  }
});

test('a saved random game loads with the same terrain and seed', () => {
  newGame(RANDOM, 4242); run(1); g.autosave(); const terr = plain(g.G.terr), saved = g.readSave();
  newGame(0); g.restore(saved);
  assert.deepEqual([g.G.map, g.G.seed, plain(g.G.terr)], [RANDOM, 4242, terr]);
});

test('the guest rebuilds a random map and all unit types from a packet', () => {
  newGame(RANDOM, 4242); g.G.mp = true; g.NET.match = 1;
  for (const type of Object.keys(g.U)) g.add(type, 0, 600, 1000);
  const terr = plain(g.G.terr), ids = plain(g.G.ents.map(e => [e.id, e.type])), packet = plain(g.pack());
  newGame(0); g.NET.match = 0; g.unpack(packet);
  assert.deepEqual(plain(g.G.terr), terr); assert.deepEqual(plain(g.G.ents.map(e => [e.id, e.type])), ids);
});
test('a packet with a bad seed does not hang the guest', () => {
  for (const sd of [0, -5, 2147483647, 'x', 1e300]) {
    newGame(RANDOM, 5); g.G.mp = true; g.NET.match = 1; const packet = { ...plain(g.pack()), sd };
    g.NET.match = 0; g.unpack(packet); assert.ok(g.G.seed >= 1 && g.G.seed <= 2147483646, String(sd));
  }
});
test('two full armies fit in one packet of the artifact channel', () => {
  const forest = seed => g.makeMap(RANDOM, seed).t.filter(v => v === 3).length;
  const seed = seeds.reduce((a, b) => forest(b) > forest(a) ? b : a);
  newGame(RANDOM, seed); g.G.mp = true; g.NET.match = 1766500000000; g.NET.peer = 'x'.repeat(36);
  g.G.ents.length = 0;
  for (let i = 0; i < 160; i++) g.add('crossbowman', i % 2, 1500 + i, 1000);
  for (let i = 0; i < 54; i++) g.add('house', i % 2, 1500, 1000);
  for (let i = 0; i < 6; i++) { const b = g.add('barracks', 1, 1500, 1000); b.rally = { x: 1500, y: 1500 }; }
  const size = JSON.stringify({ mp: { h: 1, g: g.NET.peer }, s: { ...g.pack(), ar: [], sh: [] } }).length;
  assert.ok(size <= 4090, `packet ${size}`);
});

test('larger map sizes have balanced terrain, symmetry, and mines', () => {
  assert.deepEqual(plain(g.MAP_SIZES.map(s => [s.name, s.w, s.h])), [['Small', 96, 64], ['Medium', 144, 96], ['Large', 192, 128]]);
  const smallSample = seeds.slice(0, 40);
  const density = (sz, v) => {
    g.setMapSize(sz);
    return smallSample.reduce((sum, seed) => sum + g.makeMap(RANDOM, seed).t.filter(q => q === v).length / g.N, 0) / smallSample.length;
  };
  const smallForest = density(0, 3), smallObs = density(0, 1) + density(0, 2);
  for (const [sz, expectedMines, expectedGold] of [[1, 12, 121500], [2, 24, 216000]]) {
    const f = density(sz, 3), o = density(sz, 1) + density(sz, 2);
    assert.ok(Math.abs(f - smallForest) < 0.05, `size ${sz} forest ${f.toFixed(3)} vs ${smallForest.toFixed(3)}`);
    assert.ok(Math.abs(o - smallObs) < 0.06, `size ${sz} obstacles ${o.toFixed(3)} vs ${smallObs.toFixed(3)}`);
    for (const seed of smallSample) {
      const t = g.makeMap(RANDOM, seed).t;
      assert.ok(t.every((v, i) => v === t[g.N - 1 - i]), `size ${sz} seed ${seed} not symmetric`);
    }
    newGame(0, 1, sz);
    assert.equal(mines().length, expectedMines, `size ${sz} mines`);
    assert.equal(mines().reduce((sum, m) => sum + m.gold, 0), expectedGold, `size ${sz} total gold`);
  }
  newGame(0, 1, 0);
});

test('units can walk to the enemy and to each mine on Medium and Large maps', () => {
  for (const sz of [1, 2]) {
    for (const map of [0, 1, 2]) { newGame(map, 1, sz); assertReachable(`${g.MAP_SIZES[sz].name} ${g.MAPS[map].name}`); }
    for (const seed of seeds.slice(0, 30)) { newGame(RANDOM, seed, sz); assertReachable(`${g.MAP_SIZES[sz].name} seed ${seed}`); }
  }
  newGame(0, 1, 0);
});

test('a saved Large game loads properly from a Small session', () => {
  newGame(RANDOM, 4242, 2); run(1); g.autosave();
  const terr = plain(g.G.terr), saved = g.readSave();
  assert.ok(saved, 'readSave should accept Large save');
  newGame(0, 1, 0);
  assert.equal(g.MW, 96);
  g.restore(saved);
  assert.deepEqual([g.G.size, g.MW, g.MH, g.G.map, g.G.seed, plain(g.G.terr)], [2, 192, 128, RANDOM, 4242, terr]);
  newGame(0, 1, 0);
});

test('two-player Direct sync supports Large maps and sanitizes bad sizes', () => {
  newGame(RANDOM, 4242, 2); g.room = g.Direct; g.G.mp = true; g.NET.match = 1766500000000; g.NET.peer = 'x'.repeat(36);
  const terr = plain(g.G.terr);
  const packet = plain(g.pack());
  assert.equal(packet.sz, 2);
  newGame(0, 1, 0); g.NET.match = 0; g.unpack(packet);
  assert.deepEqual([g.G.size, g.MW, g.MH, plain(g.G.terr)], [2, 192, 128, terr]);
  for (const sz of [-1, 99, 'x', null]) {
    newGame(0, 1, 0); g.NET.match = 0; g.unpack({ ...packet, sz });
    assert.equal(g.G.size, 0); assert.equal(g.MW, 96);
  }
  newGame(RANDOM, seeds[0], 2); g.room = g.Direct; g.G.mp = true; g.NET.match = 1766500000000; g.NET.peer = 'x'.repeat(36);
  g.G.ents.length = 0;
  for (let i = 0; i < 160; i++) g.add('crossbowman', i % 2, 1500 + i, 1000);
  for (let i = 0; i < 54; i++) g.add('house', i % 2, 1500, 1000);
  for (let i = 0; i < 6; i++) { const b = g.add('barracks', 1, 1500, 1000); b.rally = { x: 1500, y: 1500 }; }
  const size = JSON.stringify({ mp: { h: 1, g: g.NET.peer }, s: { ...g.pack(), ar: [], sh: [] } }).length;
  assert.ok(size <= 15000, `Direct Large packet ${size}`);
  newGame(0, 1, 0);
});

test('market trades 100 of one resource for 50 of the other and validates rules', () => {
  emptyField();
  const site = g.add('market', 0, 30 * g.TS, 55 * g.TS, false);
  g.G.res[0] = { gold: 150, wood: 50 };
  assert.equal(g.trade(site, 'gold'), false, 'cannot trade while building');
  site.prog = 1; site.hp = site.maxhp;
  assert.equal(g.trade(site, 'gold'), true);
  assert.deepEqual(plain(g.G.res[0]), { gold: 50, wood: 100 });
  assert.equal(g.trade(site, 'gold'), false, 'not enough gold');
  assert.equal(g.trade(site, 'stone'), false, 'invalid resource');
  assert.equal(g.trade(site, 'wood'), true);
  assert.deepEqual(plain(g.G.res[0]), { gold: 100, wood: 0 });
  assert.deepEqual(plain(g.G.res[1]), { gold: 400, wood: 250 });
});

test('market command card, worker build key, model and multiplayer sync', () => {
  emptyField();
  const worker = g.add('worker', 0, 24 * g.TS, 55 * g.TS);
  g.setSel([worker.id]);
  const buildBtn = g.actions().find(a => a.n === 'Market');
  assert.ok(buildBtn && buildBtn.k === 'U');

  const mkt = g.add('market', 0, 30 * g.TS, 55 * g.TS);
  g.setSel([mkt.id]);
  assert.deepEqual(plain(g.actions().map(a => a.k)), ['Q', 'W']);

  const M = new g.Model();
  g.BUILD.market(M, g.TEAM[0]);
  assert.ok(M.p.length > 0 && M.p.every(Number.isFinite));
  let maxZ = -Infinity;
  for (let i = 2; i < M.p.length; i += 3) if (M.p[i] > maxZ) maxZ = M.p[i];
  assert.ok(maxZ <= g.HEIGHT.market, `market maxZ ${maxZ} > HEIGHT.market ${g.HEIGHT.market}`);

  // multiplayer packet round-trip + trade command
  assert.equal(g.TYPE_IDS.indexOf('market'), 15);
  assert.equal(g.TYPE_IDS.length, 16);
  g.G.res[0] = { gold: 200, wood: 0 };
  g.run({ a: 'trade', id: mkt.id, from: 'gold' });
  assert.deepEqual(plain(g.G.res[0]), { gold: 100, wood: 50 });
  g.G.mp = true; g.NET.match = 1;
  const packet = plain(g.pack());
  newGame(0); g.NET.match = 0; g.unpack(packet);
  assert.ok(g.G.ents.some(e => e.id === mkt.id && e.type === 'market'));
});
