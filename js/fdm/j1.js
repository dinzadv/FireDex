const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const uid = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (v) => {
  const n = Math.round(v * 1e3) / 1e3;
  return Object.is(n, -0) ? 0 : n;
};
const icon = (n, c) => '<svg class="ic' + (c ? " " + c : "") + '"><use href="#i-' + n + '"/></svg>';
function hexRgb(h) {
  h = String(h || "#000").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16) || 0;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgbHex(r, g, b) {
  return "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
}
function darken(h, f) {
  const [r, g, b] = hexRgb(h);
  return rgbHex(r * f, g * f, b * f);
}
function hsv2rgb(h, s, v) {
  const f = (n, k = (n + h / 60) % 6) => v - v * s * Math.max(Math.min(k, 4 - k, 1), 0);
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}
function rgb2hsv(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = (g - b) / d % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}
let toastT;
function toast(m) {
  const t = $("#toast");
  t.textContent = m;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2300);
}
const DIRS = ["north", "east", "south", "west", "up", "down"];
const DIRLBL = { north: "N", east: "E", south: "S", west: "O", up: "\u2191", down: "\u2193" };
const DIRNAME = { north: "Norte (\u2212Z)", east: "Este (+X)", south: "Sur (+Z)", west: "Oeste (\u2212X)", up: "Arriba (+Y)", down: "Abajo (\u2212Y)" };
const SHADE = { up: 1, down: 0.56, north: 0.84, south: 0.84, east: 0.7, west: 0.7 };
const PASTEL = ["#7dffa3", "#72c8ff", "#ff9f9b", "#ffe17d", "#c8a8ff", "#ffb976", "#9ff0e0", "#ffa8d8"];
const FC = {
  /* esquinas [TL,TR,BR,BL] vistas desde fuera; 0=mín 1=máx en x,y,z */
  north: [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]],
  south: [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]],
  east: [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]],
  west: [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]],
  up: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]],
  down: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]]
};
const S = {
  name: "Modelo nuevo",
  elements: {},
  groups: {},
  outliner: [],
  textures: [],
  anims: [],
  mode: "edit",
  tool: "move",
  pose: {},
  uvOpen: false,
  sel: [],
  face: "north",
  curTex: null,
  curLayer: null,
  curAnim: null,
  time: 0,
  playing: false,
  selKf: null,
  set: { snapPos: 1, snapRot: 1, autoColor: true, grid: true, wire: false, edges: true, autokey: false, fps: 20, loop: true, uvGrid: true }
};
const PT = { color: "#4db3ff", size: 1, opacity: 100, shape: "square", tool: "brush", fillMode: "contiguous", filled: false, recent: [] };
const VIEW = { ortho: false, nav: false };
let colorCursor = 0;
function walk(arr, fn, parent) {
  for (const n of arr) {
    fn(n, parent, arr);
    if (n.kids) walk(n.kids, fn, n);
  }
}
function findNode(id) {
  let r = null;
  walk(S.outliner, (n, p, a) => {
    if (n.id === id) r = { node: n, parent: p, arr: a };
  });
  return r;
}
const isGroup = (id) => !!S.groups[id];
const nodeData = (id) => S.groups[id] || S.elements[id];
function parentId(id) {
  const f = findNode(id);
  return f && f.parent ? f.parent.id : null;
}
function cubesUnder(id) {
  const f = findNode(id), o = [];
  if (!f) return o;
  const r = (n) => {
    if (S.elements[n.id]) o.push(n.id);
    (n.kids || []).forEach(r);
  };
  r(f.node);
  return o;
}
function allIds() {
  const r = [];
  walk(S.outliner, (n) => r.push(n.id));
  return r;
}
function isAncestor(a, b) {
  let p = parentId(b);
  while (p) {
    if (p === a) return true;
    p = parentId(p);
  }
  return false;
}
function nodeVisible(id) {
  let c = id;
  while (c) {
    const d = nodeData(c);
    if (d && d.visible === false) return false;
    c = parentId(c);
  }
  return true;
}
function nodeLocked(id) {
  let c = id;
  while (c) {
    const d = nodeData(c);
    if (d && d.locked) return true;
    c = parentId(c);
  }
  return false;
}
function rootSel() {
  return S.sel.filter((id) => !S.sel.some((o) => o !== id && isAncestor(o, id)));
}
function nodeCenter(id) {
  const d = nodeData(id);
  if (S.elements[id]) return [0, 1, 2].map((i) => (d.from[i] + d.to[i]) / 2);
  return d.origin.slice();
}
function uniqueName(base) {
  const names = new Set(Object.values(S.elements).map((e) => e.name).concat(Object.values(S.groups).map((g) => g.name)));
  if (!names.has(base)) return base;
  let i = 2;
  const m = base.match(/^(.*?)(\d+)$/);
  let b = base;
  if (m) {
    b = m[1];
    i = +m[2] + 1;
  }
  while (names.has(b + i)) i++;
  return b + i;
}
function autoColors() {
  const k = colorCursor++, n = PASTEL.length, P = PASTEL;
  return { north: P[k % n], east: P[(k + 1) % n], south: P[(k + 2) % n], west: P[(k + 3) % n], up: "#eef6ff", down: P[(k + 4) % n] };
}
function uniformColors(c) {
  const o = {};
  DIRS.forEach((d) => o[d] = c);
  return o;
}
function makeFaceSet(col) {
  const f = {};
  DIRS.forEach((d) => f[d] = { uv: [0, 0, 4, 4], tex: null, rot: 0, color: col[d], enabled: true });
  return f;
}
function makeCube(o = {}) {
  const from = (o.from || [-4, 0, -4]).slice(), to = (o.to || [4, 8, 4]).slice();
  const col = o.colors || (S.set.autoColor ? autoColors() : uniformColors("#c9d4e8"));
  const el = {
    uuid: o.uuid || uid(),
    name: o.name || uniqueName("cubo"),
    from,
    to,
    origin: o.origin ? o.origin.slice() : [0, 1, 2].map((i) => (from[i] + to[i]) / 2),
    rotation: (o.rotation || [0, 0, 0]).slice(),
    inflate: o.inflate || 0,
    boxUv: o.boxUv !== false,
    uvOffset: (o.uvOffset || [0, 0]).slice(),
    mirrorUv: !!o.mirrorUv,
    color: col.north,
    faces: makeFaceSet(col),
    visible: true,
    locked: false
  };
  syncBox(el);
  return el;
}
function makeGroup(o = {}) {
  const g = { uuid: o.uuid || uid(), name: o.name || uniqueName("grupo"), origin: (o.origin || [0, 0, 0]).slice(), rotation: (o.rotation || [0, 0, 0]).slice(), visible: true, locked: false, open: true };
  return g;
}
function addElement(el, parent) {
  S.elements[el.uuid] = el;
  const node = { id: el.uuid };
  insertNode(node, parent);
  return el;
}
function addGroup(g, parent) {
  S.groups[g.uuid] = g;
  const node = { id: g.uuid, kids: [] };
  insertNode(node, parent);
  return g;
}
function insertNode(node, parent, index) {
  const arr = parent ? findNode(parent).node.kids : S.outliner;
  if (index == null || index > arr.length) arr.push(node);
  else arr.splice(index, 0, node);
}
function removeNodeTree(id) {
  const f = findNode(id);
  if (!f) return;
  const ids = [];
  walk([f.node], (n) => ids.push(n.id));
  f.arr.splice(f.arr.indexOf(f.node), 1);
  ids.forEach((i) => {
    delete S.elements[i];
    delete S.groups[i];
  });
  S.anims.forEach((a) => ids.forEach((i) => delete a.animators[i]));
  S.sel = S.sel.filter((i) => !ids.includes(i));
}
function boxFaceRects(el) {
  const w = Math.abs(el.to[0] - el.from[0]), h = Math.abs(el.to[1] - el.from[1]), d = Math.abs(el.to[2] - el.from[2]), [u, v] = el.uvOffset;
  let r = { east: [u, v + d, u + d, v + d + h], north: [u + d, v + d, u + d + w, v + d + h], west: [u + d + w, v + d, u + 2 * d + w, v + d + h], south: [u + 2 * d + w, v + d, u + 2 * d + 2 * w, v + d + h], up: [u + d, v, u + d + w, v + d], down: [u + d + w, v + d, u + d + 2 * w, v] };
  if (el.mirrorUv) {
    const e = r.east;
    r.east = r.west;
    r.west = e;
    for (const k in r) {
      const q = r[k];
      r[k] = [q[2], q[1], q[0], q[3]];
    }
  }
  return r;
}
function syncBox(el) {
  if (!el.boxUv) return;
  const r = boxFaceRects(el);
  DIRS.forEach((d) => el.faces[d].uv = r[d].slice());
}
function footprint(el) {
  const w = Math.ceil(Math.abs(el.to[0] - el.from[0])), h = Math.ceil(Math.abs(el.to[1] - el.from[1])), d = Math.ceil(Math.abs(el.to[2] - el.from[2]));
  return [2 * (d + w), d + h];
}
function elTex(el) {
  for (const d of DIRS) {
    const f = el.faces[d];
    if (f.tex && texById(f.tex)) return f.tex;
  }
  return null;
}
const texById = (id) => S.textures.find((t) => t.id === id) || null;
const dirtyTex = new Set();
function newCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function setupTexObj(t) {
  t.comp = newCanvas(t.w, t.h);
  if (t.tex) t.tex.dispose();
  t.tex = new THREE.CanvasTexture(t.comp);
  t.tex.magFilter = THREE.NearestFilter;
  t.tex.minFilter = THREE.NearestFilter;
  t.tex.generateMipmaps = false;
  compose(t);
  return t;
}
function makeTexture(name, w, h) {
  const t = { id: uid(), name: name || "textura" + (S.textures.length + 1), w, h, layers: [] };
  addLayer(t, "Base");
  return setupTexObj(t);
}
function addLayer(t, name) {
  const l = { id: uid(), name: name || "Capa " + (t.layers.length + 1), canvas: newCanvas(t.w, t.h), visible: true, opacity: 1 };
  t.layers.push(l);
  return l;
}
function compose(t) {
  const x = t.comp.getContext("2d");
  x.clearRect(0, 0, t.w, t.h);
  for (const l of t.layers) {
    if (!l.visible) continue;
    x.globalAlpha = l.opacity;
    x.drawImage(l.canvas, 0, 0);
  }
  x.globalAlpha = 1;
  t.tex.needsUpdate = true;
}
function texDirty(t) {
  dirtyTex.add(t);
  invalidate();
}
function flushTex() {
  if (!dirtyTex.size) return;
  for (const t of dirtyTex) {
    compose(t);
  }
  dirtyTex.clear();
  drawUV();
  updateTexThumbs();
}
function resizeTexture(t, w, h) {
  w = clamp(w, 1, 1024);
  h = clamp(h, 1, 1024);
  t.layers.forEach((l) => {
    const c = newCanvas(w, h);
    c.getContext("2d").drawImage(l.canvas, 0, 0);
    l.canvas = c;
  });
  t.w = w;
  t.h = h;
  setupTexObj(t);
  clearMats();
  rebuildScene();
}
function paintRect(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  if (w >= 3 && h >= 3) {
    ctx.fillStyle = darken(color, 0.8);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  } else {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
}
function allocUV(el, tex) {
  const [fw, fh] = footprint(el);
  const others = Object.values(S.elements).filter((e) => e !== el && e.boxUv && elTex(e) === tex.id).map((e) => {
    const f = footprint(e);
    return [e.uvOffset[0], e.uvOffset[1], f[0], f[1]];
  });
  const fits = (x, y) => others.every(([ox, oy, ow, oh]) => x + fw <= ox || ox + ow <= x || y + fh <= oy || oy + oh <= y);
  for (let k = 0; k < 7; k++) {
    for (let y = 0; y + fh <= tex.h; y++) for (let x = 0; x + fw <= tex.w; x++) if (fits(x, y)) {
      el.uvOffset = [x, y];
      return true;
    }
    if (fw > tex.w) resizeTexture(tex, Math.min(1024, Math.max(tex.w * 2, fw)), tex.h);
    else resizeTexture(tex, tex.w, Math.min(1024, tex.h * 2));
  }
  return false;
}
function pixelHistory(canvas, fn) {
  const x = canvas.getContext("2d"), before = x.getImageData(0, 0, canvas.width, canvas.height);
  fn();
  const after = x.getImageData(0, 0, canvas.width, canvas.height);
  pushEntry({ undo: () => putPx(canvas, before), redo: () => putPx(canvas, after) });
}
function putPx(canvas, img) {
  canvas.getContext("2d").putImageData(img, 0, 0);
  for (const t of S.textures) if (t.layers.some((l) => l.canvas === canvas)) texDirty(t);
}
function assignTexture(el, tex) {
  if (el.boxUv && !(elTex(el) === tex.id)) allocUV(el, tex);
  DIRS.forEach((d) => el.faces[d].tex = tex.id);
  syncBox(el);
  const base = tex.layers[0], ctx = base.canvas.getContext("2d");
  if (!tex.noBake) DIRS.forEach((d) => {
    const f = el.faces[d];
    if (f.enabled === false) return;
    const [x1, y1, x2, y2] = f.uv;
    paintRect(ctx, Math.round(Math.min(x1, x2)), Math.round(Math.min(y1, y2)), Math.round(Math.abs(x2 - x1)), Math.round(Math.abs(y2 - y1)), f.color);
  });
  texDirty(tex);
}
function ensureTexture() {
  if (!S.textures.length) {
    const t2 = makeTexture("textura", 64, 64);
    S.textures.push(t2);
  }
  let t = texById(S.curTex) || S.textures[0];
  S.curTex = t.id;
  if (!t.layers.some((l) => l.id === S.curLayer)) S.curLayer = t.layers[t.layers.length - 1].id;
  return t;
}
const curTexObj = () => texById(S.curTex);
function curLayerObj() {
  const t = curTexObj();
  return t ? t.layers.find((l) => l.id === S.curLayer) || t.layers[t.layers.length - 1] : null;
}
const H = { undo: [], redo: [], cur: null, collect: null };
function snapshot() {
  const meta = S.textures.map((t) => ({ id: t.id, name: t.name, w: t.w, h: t.h, layers: t.layers.map((l) => ({ id: l.id, name: l.name, visible: l.visible, opacity: l.opacity })) }));
  return {
    json: JSON.stringify({ name: S.name, elements: S.elements, groups: S.groups, outliner: S.outliner, anims: S.anims, meta }),
    tex: S.textures.map((t) => ({ id: t.id, name: t.name, w: t.w, h: t.h, layers: t.layers.map((l) => ({ id: l.id, name: l.name, canvas: l.canvas, visible: l.visible, opacity: l.opacity })) }))
  };
}
function restore(s) {
  const o = JSON.parse(s.json);
  S.name = o.name;
  S.elements = o.elements;
  S.groups = o.groups;
  S.outliner = o.outliner;
  S.anims = o.anims;
  S.textures = s.tex.map((sh) => setupTexObj({ id: sh.id, name: sh.name, w: sh.w, h: sh.h, layers: sh.layers.map((l) => ({ ...l })) }));
  S.sel = S.sel.filter((id) => S.elements[id] || S.groups[id]);
  S.pose = {};
  if (!texById(S.curTex)) S.curTex = S.textures[0] ? S.textures[0].id : null;
  const t = curTexObj();
  if (t && !t.layers.some((l) => l.id === S.curLayer)) S.curLayer = t.layers[t.layers.length - 1].id;
  if (!S.anims.some((a) => a.id === S.curAnim)) S.curAnim = S.anims[0] ? S.anims[0].id : null;
  clearMats();
  rebuildScene();
}
function pushEntry(e) {
  if (H.collect) {
    H.collect.push(e);
    return;
  }
  H.undo.push(e);
  if (H.undo.length > 200) H.undo.shift();
  H.redo.length = 0;
  updateUndoUI();
}
function commit() {
  const s = snapshot();
  if (H.cur && s.json === H.cur.json) {
    H.cur = s;
    return false;
  }
  const b = H.cur;
  H.cur = s;
  pushEntry({ undo: () => {
    restore(b);
    H.cur = b;
  }, redo: () => {
    restore(s);
    H.cur = s;
  } });
  scheduleSave();
  return true;
}
function compound(fn) {
  H.collect = [];
  try {
    fn();
  } finally {
    const c = H.collect;
    H.collect = null;
    if (c.length) pushEntry({ undo: () => {
      for (let i = c.length - 1; i >= 0; i--) c[i].undo();
    }, redo: () => {
      c.forEach((e) => e.redo());
    } });
  }
}
function undo() {
  const e = H.undo.pop();
  if (!e) return;
  e.undo();
  H.redo.push(e);
  afterHistory();
}
function redo() {
  const e = H.redo.pop();
  if (!e) return;
  e.redo();
  H.undo.push(e);
  afterHistory();
}
function afterHistory() {
  refreshAll();
  invalidate();
  scheduleSave();
  updateUndoUI();
}
function resetHistory() {
  H.undo = [];
  H.redo = [];
  H.cur = snapshot();
  updateUndoUI();
}
let renderer, scene, camP, camO, cam, modelRoot, gridGroup, pivotMark, dirty = true;
const objs = {}, meshes = {};
let meshList = [];
const orbit = { target: null, dist: 4.6, yaw: -0.75, pitch: 0.42 };
const invisMat = { visible: false };
let edgeMat, thinMat, invisM;
const matCache = {};
function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  const g = (n) => cs.getPropertyValue(n).trim() || "#888";
  return { vp: g("--vp2"), gridc: g("--gridc"), gridm: g("--gridm"), ac: g("--ac") };
}
function initGL() {
  const canvas = $("#gl");
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  orbit.target = new THREE.Vector3(0, 1, 0);
  camP = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
  camO = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200);
  cam = camP;
  modelRoot = new THREE.Group();
  scene.add(modelRoot);
  edgeMat = new THREE.LineBasicMaterial({ color: 5092351, depthTest: false, transparent: true });
  thinMat = new THREE.LineBasicMaterial({ color: 0, transparent: true, opacity: 0.28 });
  invisM = new THREE.MeshBasicMaterial({ visible: false });
  pivotMark = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 16777215, depthTest: false, transparent: true, opacity: 0.95 }));
  pivotMark.renderOrder = 998;
  pivotMark.visible = false;
  scene.add(pivotMark);
  applyTheme3D();
  const ro = new ResizeObserver(() => resizeGL());
  ro.observe($("#view"));
  resizeGL();
  requestAnimationFrame(loop);
}
function applyTheme3D() {
  const C = themeColors();
  edgeMat.color.set(C.ac);
  pivotMark.material.color.set(C.ac);
  buildGrid(C);
  invalidate();
}
function buildGrid(C) {
  if (gridGroup) {
    scene.remove(gridGroup);
    gridGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }
  gridGroup = new THREE.Group();
  const R = 3, N = R * 16;
  const minor = [], major = [];
  for (let i = -N; i <= N; i++) {
    const a = i / 16, tgt = i % 16 === 0 ? major : minor;
    tgt.push(a, 0, -R, a, 0, R, -R, 0, a, R, 0, a);
  }
  const mk = (arr, color, op) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }));
  };
  gridGroup.add(mk(minor, C.gridc, 0.5));
  gridGroup.add(mk(major, C.gridm, 0.9));
  const ax = (a, b, c) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: c }));
  };
  gridGroup.add(ax([-R, 0, 0, R, 0, 0], 16743291));
  gridGroup.add(ax([0, 0, -R, 0, 0, R], 7522559));
  gridGroup.visible = S.set.grid;
  scene.add(gridGroup);
}
function resizeGL() {
  const v = $("#view");
  const w = v.clientWidth, h = v.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  invalidate();
}
function invalidate() {
  dirty = true;
}
function updateCamera() {
  const v = $("#view"), w = v.clientWidth || 1, h = v.clientHeight || 1, asp = w / h, o = orbit, cp = Math.cos(o.pitch);
  const dir = new THREE.Vector3(cp * Math.sin(o.yaw), Math.sin(o.pitch), cp * Math.cos(o.yaw));
  camP.aspect = asp;
  camP.position.copy(o.target).addScaledVector(dir, o.dist);
  camP.up.set(0, 1, 0);
  camP.lookAt(o.target);
  camP.updateProjectionMatrix();
  const hh = o.dist * Math.tan(camP.fov * D2R / 2);
  camO.left = -hh * asp;
  camO.right = hh * asp;
  camO.top = hh;
  camO.bottom = -hh;
  camO.position.copy(o.target).addScaledVector(dir, 60);
  camO.up.set(0, 1, 0);
  camO.lookAt(o.target);
  camO.updateProjectionMatrix();
  cam = VIEW.ortho ? camO : camP;
  cam.updateMatrixWorld(true);
}
let lastT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (t - lastT) / 1e3);
  lastT = t;
  if (S.playing) tickPlay(dt);
  flushTex();
  if (dirty) {
    dirty = false;
    updateCamera();
    updateGizmo();
    renderer.render(scene, cam);
  }
}
function setView(name) {
  const P = { front: [0, 0], back: [Math.PI, 0], left: [-Math.PI / 2, 0], right: [Math.PI / 2, 0], top: [orbit.yaw, 1.5], bottom: [orbit.yaw, -1.5], iso: [-0.75, 0.5] };
  const p = P[name];
  if (!p) return;
  orbit.yaw = p[0];
  orbit.pitch = p[1];
  if (name !== "iso" && name !== "persp") VIEW.ortho = true;
  syncViewUI();
  invalidate();
}
function frameAll() {
  const box = new THREE.Box3();
  let any = false;
  const ids = S.sel.length ? S.sel.flatMap((id) => S.elements[id] ? [id] : cubesUnder(id)) : Object.keys(S.elements);
  modelRoot.updateMatrixWorld(true);
  ids.forEach((id) => {
    const m = meshes[id];
    if (m && m.visible) {
      box.expandByObject(m);
      any = true;
    }
  });
  if (!any) {
    orbit.target.set(0, 1, 0);
    orbit.dist = 4.6;
  } else {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    orbit.target.copy(c);
    orbit.dist = clamp(Math.max(s.x, s.y, s.z) * 2.3 + 0.6, 1.2, 40);
  }
  invalidate();
}
const flatTexCache = {};
function flatMap(color) {
  if (!flatTexCache[color]) {
    const c = newCanvas(16, 16), x = c.getContext("2d");
    x.fillStyle = darken(color, 0.78);
    x.fillRect(0, 0, 16, 16);
    x.fillStyle = color;
    x.fillRect(2, 2, 12, 12);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    flatTexCache[color] = t;
  }
  return flatTexCache[color];
}
function faceMat(face) {
  const t = face.tex ? texById(face.tex) : null;
  const key = t ? "t" + t.tex.uuid : "f" + (face.color || "#ccc");
  let m = matCache[key];
  if (!m) {
    m = t ? new THREE.MeshBasicMaterial({ map: t.tex, vertexColors: true, transparent: true, alphaTest: 0.02 }) : new THREE.MeshBasicMaterial({ map: flatMap(face.color || "#ccc"), vertexColors: true });
    m.polygonOffset = true;
    m.polygonOffsetFactor = 1;
    m.polygonOffsetUnits = 1;
    m.wireframe = S.set.wire;
    matCache[key] = m;
  }
  return m;
}
function clearMats() {
  for (const k in matCache) matCache[k].dispose();
  for (const k in matCache) delete matCache[k];
}
function setWire(on) {
  S.set.wire = on;
  for (const k in matCache) matCache[k].wireframe = on;
  invalidate();
}
function cubeGeometry(el) {
  const inf = el.inflate || 0, f = el.from.map((v) => v - inf), t = el.to.map((v) => v + inf), o = el.origin;
  const P = [], U = [], C = [], I = [], g = new THREE.BufferGeometry();
  DIRS.forEach((d, fi) => {
    const face = el.faces[d], tex = face.tex ? texById(face.tex) : null;
    const cs = FC[d].map(([a, b2, c]) => [((a ? t[0] : f[0]) - o[0]) / 16, ((b2 ? t[1] : f[1]) - o[1]) / 16, ((c ? t[2] : f[2]) - o[2]) / 16]);
    let uvs;
    if (tex) {
      const [x1, y1, x2, y2] = face.uv;
      uvs = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([u, v]) => [u / tex.w, 1 - v / tex.h]);
      const r = Math.round((face.rot || 0) / 90) % 4;
      if (r) {
        const src = uvs;
        uvs = src.map((_, i) => src[(i + r) % 4]);
      }
    } else uvs = [[0, 1], [1, 1], [1, 0], [0, 0]];
    const sh = SHADE[d];
    cs.forEach((p, i) => {
      P.push(p[0], p[1], p[2]);
      U.push(uvs[i][0], uvs[i][1]);
      C.push(sh, sh, sh);
    });
    const b = fi * 4;
    I.push(b, b + 3, b + 2, b, b + 2, b + 1);
    g.addGroup(fi * 6, 6, fi);
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
function edgeGeometry(el) {
  const inf = el.inflate || 0, f = el.from.map((v) => v - inf), t = el.to.map((v) => v + inf), o = el.origin;
  const c = (a, b, d) => [((a ? t[0] : f[0]) - o[0]) / 16, ((b ? t[1] : f[1]) - o[1]) / 16, ((d ? t[2] : f[2]) - o[2]) / 16];
  const E = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  const P = [];
  E.forEach((e) => {
    P.push(...c(e[0], e[1], e[2]), ...c(e[3], e[4], e[5]));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  return g;
}
function makeMesh(el) {
  const geo = cubeGeometry(el), mats = DIRS.map((d) => el.faces[d].enabled === false ? invisM : faceMat(el.faces[d]));
  const mesh = new THREE.Mesh(geo, mats);
  mesh.userData.id = el.uuid;
  const eg = edgeGeometry(el);
  const thin = new THREE.LineSegments(eg, thinMat);
  thin.name = "thin";
  thin.visible = S.set.edges;
  mesh.add(thin);
  const sel = new THREE.LineSegments(eg.clone(), edgeMat);
  sel.name = "edge";
  sel.visible = false;
  sel.renderOrder = 6;
  mesh.add(sel);
  return mesh;
}
function disposeMesh(m) {
  m.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
  });
}
function rebuildScene() {
  modelRoot.traverse((o) => {
    if (o.isMesh || o.isLineSegments) {
      if (o.geometry) o.geometry.dispose();
    }
  });
  modelRoot.clear();
  for (const k in objs) delete objs[k];
  for (const k in meshes) delete meshes[k];
  meshList = [];
  const rec = (arr, parent) => {
    for (const n of arr) {
      const o = new THREE.Object3D();
      o.userData.id = n.id;
      objs[n.id] = o;
      parent.add(o);
      if (S.groups[n.id]) {
        rec(n.kids || [], o);
      } else if (S.elements[n.id]) {
        const m = makeMesh(S.elements[n.id]);
        o.add(m);
        meshes[n.id] = m;
        meshList.push(m);
      }
    }
  };
  rec(S.outliner, modelRoot);
  applyTransforms();
  updateSelVis();
  invalidate();
}
function refreshCube(id) {
  const el = S.elements[id], o = objs[id];
  if (!el || !o) return;
  const old = meshes[id];
  if (old) {
    o.remove(old);
    disposeMesh(old);
    meshList = meshList.filter((m2) => m2 !== old);
  }
  const m = makeMesh(el);
  o.add(m);
  meshes[id] = m;
  meshList.push(m);
  m.visible = el.visible !== false;
  applyTransforms();
  updateSelVis();
  invalidate();
}
function refreshMeshesUsing(texId) {
  for (const id in S.elements) {
    if (DIRS.some((d) => S.elements[id].faces[d].tex === texId)) refreshCube(id);
  }
}
function applyTransforms() {
  const anim = S.mode === "animate" ? curAnimObj() : null;
  const rec = (arr, po) => {
    for (const n of arr) {
      const o = objs[n.id];
      if (!o) continue;
      const d = nodeData(n.id);
      if (!d) continue;
      let p = [d.origin[0] - po[0], d.origin[1] - po[1], d.origin[2] - po[2]], r = d.rotation.slice(), sc = [1, 1, 1];
      if (anim && (anim.animators[n.id] || S.pose && S.pose[n.id])) {
        const a = anim.animators[n.id] || { pos: [], rot: [], scl: [] }, ps = S.pose && S.pose[n.id] || {}, pp = ps.pos || evalTrack(a.pos, S.time, [0, 0, 0]), rr = ps.rot || evalTrack(a.rot, S.time, [0, 0, 0]);
        sc = ps.scl || evalTrack(a.scl, S.time, [1, 1, 1]);
        for (let i = 0; i < 3; i++) {
          p[i] += pp[i];
          r[i] += rr[i];
        }
      }
      o.position.set(p[0] / 16, p[1] / 16, p[2] / 16);
      o.rotation.set(r[0] * D2R, r[1] * D2R, r[2] * D2R, "ZYX");
      o.scale.set(sc[0], sc[1], sc[2]);
      o.visible = d.visible !== false;
      if (n.kids) rec(n.kids, d.origin);
    }
  };
  rec(S.outliner, [0, 0, 0]);
  modelRoot.updateMatrixWorld(true);
  invalidate();
}
function updateSelVis() {
  const hi = new Set();
  S.sel.forEach((id) => {
    if (S.elements[id]) hi.add(id);
    else cubesUnder(id).forEach((x) => hi.add(x));
  });
  for (const id in meshes) {
    const e = meshes[id].getObjectByName("edge");
    if (e) e.visible = hi.has(id);
    const t = meshes[id].getObjectByName("thin");
    if (t) t.visible = S.set.edges;
  }
  invalidate();
}
function setEdges(on) {
  S.set.edges = on;
  updateSelVis();
}
