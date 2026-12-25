// Loads the game script of outpost_base.html into a Node sandbox with a stub DOM.
// Tests call the real game functions through the returned object.
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../outpost_base.html', import.meta.url), 'utf8');
const gameScript = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));

const NAMES = `TS U B UP MAPS MAP_SIZES TYPE_IDS NET makeMap newGame setMapSize add addB get update train research trade brain DEMO
  setOrder supplyCap findPath damage strike acquire retaliate pack unpack sendState trees restore readSave autosave
  setSel actions run command BUILD HEIGHT UNIT TEAM Model renderModel`.split(/\s+/);

class ImageData {
  constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); }
}
const context2d = () => new Proxy({}, {
  get(target, key) {
    if (key in target) return target[key];
    if (key === 'createImageData' || key === 'getImageData') return (...a) => new ImageData(a.at(-2) || a[0], a.at(-1) || a[1]);
    if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
    return () => {};
  },
});
function element() {
  const ctx = context2d();
  return {
    style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, width: 0, height: 0,
    getContext: () => ctx, addEventListener() {}, append() {}, blur() {}, setAttribute() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 500 }),
    clientWidth: 800, clientHeight: 500, querySelectorAll: () => [], querySelector: () => null,
  };
}

export function loadGame() {
  const elements = new Map(), storage = new Map();
  const box = {
    console, performance, ImageData, URL, btoa, atob, navigator: {}, devicePixelRatio: 1,
    document: {
      getElementById: id => elements.get(id) || elements.set(id, element()).get(id),
      createElement: element, querySelectorAll: () => [], addEventListener() {}, body: element(),
    },
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    addEventListener() {}, setInterval() {}, setTimeout() {}, clearTimeout() {}, requestAnimationFrame() {},
    matchMedia: () => ({ matches: false }), ResizeObserver: class { observe() {} },
  };
  box.window = box;
  vm.createContext(box);
  vm.runInContext(`${gameScript}
    buildTerrain=repaint=()=>{}; // painting the ground takes 5 s per game and no test reads it
    globalThis.game={${NAMES.join(',')},
      get MW(){return MW},get MH(){return MH},get W(){return W},get H(){return H},get N(){return N},
      get G(){return G},get sel(){return sel},set ME(v){ME=v},set room(v){room=v},Direct};`, box);
  return box.game;
}
