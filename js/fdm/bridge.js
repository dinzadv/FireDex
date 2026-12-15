const FDP = { project: null, node: null, texNode: null, animNode: null, geoId: null, texId: null, gi: 0, standalone: false, dirty: false, warn: [] };
const QS = new URLSearchParams(location.search);
const DB_NAME = "devstudio_db", ST_INDEX = "projects_index", ST_DATA = "projects_data";
let _dbp = null;
const dbOpen = () => _dbp || (_dbp = new Promise((ok, ko) => {
  const r = indexedDB.open(DB_NAME, 1);
  r.onupgradeneeded = (e) => {
    const d = e.target.result;
    [ST_INDEX, ST_DATA].forEach((s) => {
      if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: "id" });
    });
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
}));
const idbGet = (s, k) => dbOpen().then((d) => new Promise((ok, ko) => {
  const q = d.transaction(s).objectStore(s).get(k);
  q.onsuccess = () => ok(q.result || null);
  q.onerror = () => ko(q.error);
}));
const idbPut = (s, v) => dbOpen().then((d) => new Promise((ok, ko) => {
  const t = d.transaction(s, "readwrite");
  t.objectStore(s).put(v);
  t.oncomplete = ok;
  t.onerror = () => ko(t.error);
}));
const hashStr = (s) => {
  s = String(s || "");
  let x = 0;
  for (let i = 0; i < s.length; i++) x = x * 31 + s.charCodeAt(i) | 0;
  return s.length + ":" + x;
};
const nid = () => "n" + Math.random().toString(36).slice(2, 10);
function chainTo(id, n, ch) {
  ch = (ch || []).concat(n);
  if (n.id === id) return ch;
  for (const c of n.children || []) {
    const r = chainTo(id, c, ch);
    if (r) return r;
  }
  return null;
}
function treeFiles(n, path, out) {
  out = out || [];
  path = path || "";
  for (const c of n.children || []) {
    if (c.type === "folder") treeFiles(c, path + c.name + "/", out);
    else out.push({ node: c, path: path + c.name });
  }
  return out;
}
function rpRoot() {
  const ch = chainTo(FDP.node.id, FDP.project.root) || [FDP.project.root];
  for (let i = ch.length - 2; i >= 0; i--) if ((ch[i].children || []).some((c) => c.type === "file" && c.name === "manifest.json")) return ch[i];
  return FDP.project.root;
}
function ensureDir(root, path) {
  let cur = root;
  path.split("/").filter(Boolean).forEach((seg) => {
    let f = (cur.children = cur.children || []).find((c) => c.type === "folder" && c.name === seg);
    if (!f) {
      f = { id: nid(), type: "folder", name: seg, children: [], open: false };
      cur.children.push(f);
    }
    cur = f;
  });
  return cur;
}
function putFile(dir, name, content) {
  let f = (dir.children = dir.children || []).find((c) => c.type === "file" && c.name === name);
  if (!f) {
    f = { id: nid(), type: "file", name, content: "" };
    dir.children.push(f);
  }
  f.content = content;
  return f;
}
function relPath(node) {
  const root = rpRoot(), ch = chainTo(node.id, root);
  return ch ? ch.slice(1).map((c) => c.name).join("/") : node.name;
}
const bedNum = (x, d) => {
  if (typeof x === "number" && isFinite(x)) return x;
  if (typeof x === "string") {
    const f = parseFloat(x);
    if (isFinite(f) && /^\s*[-+]?[\d.]+\s*$/.test(x)) return f;
    FDP.molang = (FDP.molang || 0) + 1;
  }
  return d || 0;
};
function geoList(j) {
  const out = [];
  if (Array.isArray(j["minecraft:geometry"])) j["minecraft:geometry"].forEach((g, i) => {
    const d = g.description || {};
    out.push({ id: d.identifier || "geometry.modelo" + (i || ""), tw: d.texture_width, th: d.texture_height, bones: g.bones || [], poly: (g.bones || []).some((b) => b.poly_mesh) });
  });
  Object.keys(j).forEach((k) => {
    if (/^geometry\./.test(k) && j[k] && typeof j[k] === "object" && !Array.isArray(j[k])) {
      const g = j[k];
      out.push({ id: k.split(":")[0], tw: g.texturewidth || g.description && g.description.texture_width, th: g.textureheight || g.description && g.description.texture_height, bones: g.bones || [], legacy: true, parent: k.split(":")[1] });
    }
  });
  if (!out.length && Array.isArray(j.bones)) out.push({ id: "geometry." + (j.name || "modelo"), tw: j.texture_width || j.texturewidth, th: j.texture_height || j.textureheight, bones: j.bones });
  return out;
}
function geoFromEntry(g, opt) {
  opt = opt || {};
  const groups = {}, els = {}, byName = {}, outliner = [];
  const bones = g.bones || [];
  bones.forEach((b) => {
    const id = uid();
    byName[b.name] = id;
    const r = b.rotation || b.bind_pose_rotation || [0, 0, 0], p = b.pivot || [0, 0, 0];
    groups[id] = { uuid: id, name: b.name, origin: [-bedNum(p[0]), bedNum(p[1]), bedNum(p[2])], rotation: [-bedNum(r[0]), -bedNum(r[1]), bedNum(r[2])], visible: !b.neverRender, locked: false, open: true };
  });
  const nodes = {};
  bones.forEach((b) => nodes[b.name] = { id: byName[b.name], kids: [] });
  const sw = { east: "west", west: "east" };
  bones.forEach((b) => {
    const n = nodes[b.name];
    (b.cubes || []).forEach((c, ci) => {
      if (!c.origin || !c.size) return;
      const o = c.origin.map((v) => bedNum(v)), s = c.size.map((v) => bedNum(v)), rot = (c.rotation || [0, 0, 0]).map((v) => bedNum(v)), pv = (c.pivot || [0, 0, 0]).map((v) => bedNum(v));
      const boxUv = !c.uv || Array.isArray(c.uv);
      const el = makeCube({ name: b.name + "_" + (ci + 1), from: [-(o[0] + s[0]), o[1], o[2]], to: [-o[0], o[1] + s[1], o[2] + s[2]], origin: c.rotation ? [-pv[0], pv[1], pv[2]] : void 0, rotation: [-rot[0], -rot[1], rot[2]], inflate: bedNum(c.inflate), boxUv, uvOffset: Array.isArray(c.uv) ? c.uv.map((v) => bedNum(v)) : [0, 0], mirrorUv: c.mirror === void 0 ? !!b.mirror : !!c.mirror });
      if (!boxUv && c.uv && typeof c.uv === "object") {
        DIRS.forEach((d) => {
          el.faces[d].enabled = false;
        });
        Object.keys(c.uv).forEach((k) => {
          const f = c.uv[k], d = sw[k] || k;
          if (!el.faces[d] || !f || !f.uv) return;
          const sz = f.uv_size || [0, 0];
          el.faces[d].enabled = true;
          el.faces[d].uv = [bedNum(f.uv[0]), bedNum(f.uv[1]), bedNum(f.uv[0]) + bedNum(sz[0]), bedNum(f.uv[1]) + bedNum(sz[1])];
        });
      }
      els[el.uuid] = el;
      n.kids.push({ id: el.uuid });
    });
  });
  bones.forEach((b) => {
    const n = nodes[b.name];
    if (b.parent && nodes[b.parent]) nodes[b.parent].kids.push(n);
    else outliner.push(n);
  });
  return { groups, els, outliner };
}
async function geoToScene(g, mode, texImg, texName) {
  const { groups, els, outliner } = geoFromEntry(g);
  const tw = texImg && texImg.naturalWidth || +g.tw || 64, th = texImg && texImg.naturalHeight || +g.th || 64;
  const t = { id: uid(), name: texName || (g.id || "textura").replace(/^geometry\./, ""), w: tw, h: th, layers: [], noBake: true };
  addLayer(t, "Base");
  if (texImg) t.layers[0].canvas.getContext("2d").drawImage(texImg, 0, 0, tw, th);
  setupTexObj(t);
  const gw = +g.tw || 64, gh = +g.th || 64, sx = texImg ? tw / gw : 1, sy = texImg ? th / gh : 1;
  FDP.texScale = [sx, sy];
  Object.values(els).forEach((e) => {
    DIRS.forEach((d) => {
      e.faces[d].tex = t.id;
    });
    if (e.boxUv) syncBox(e);
    if ((Math.abs(sx - 1) > 1e-6 || Math.abs(sy - 1) > 1e-6)) {
      DIRS.forEach((d) => {
        const u = e.faces[d].uv;
        if (u) e.faces[d].uv = [u[0] * sx, u[1] * sy, u[2] * sx, u[3] * sy];
      });
      e.boxUv = false;
    }
  });
  FDP.geoId = g.id;
  FDP.texId = t.id;
  installModel({ name: (g.id || "geometry.importada").replace(/^geometry\./, ""), elements: els, groups, outliner, anims: [], texObjs: [t] }, mode || "replace");
  if (mode !== "add") selectIds(Object.keys(S.elements));
}
function pickGeo(list, label) {
  return new Promise((res) => {
    if (list.length === 1) return res(list[0]);
    openModal("Elige una geometr\xEDa", '<p class="hint" style="margin:0 0 8px">' + esc(label || "El archivo") + " trae " + list.length + " geometr\xEDas.</p>" + list.map((g, i) => '<button class="card" style="width:100%;margin-bottom:6px;text-align:left" data-gpick="' + i + '"><b>' + esc(g.id) + "</b><span>" + g.bones.length + " huesos</span></button>").join(""), '<button class="btn ghost" data-close>Cancelar</button>');
    $("#modal").addEventListener("click", function h(e) {
      const x = e.target.closest("[data-gpick]");
      if (x) {
        $("#modal").removeEventListener("click", h);
        closeModal();
        res(list[+x.dataset.gpick]);
      } else if (e.target.id === "modal" || e.target.closest("[data-close]")) {
        $("#modal").removeEventListener("click", h);
        res(null);
      }
    });
  });
}
async function importGeo(j, mode, opt) {
  opt = opt || {};
  const list = geoList(j);
  if (!list.length) throw new Error("no hay geometr\xEDas");
  const g = opt.index != null ? list[opt.index] : await pickGeo(list, opt.label);
  if (!g) return;
  FDP.gi = list.indexOf(g);
  const warn = [];
  if (g.poly) warn.push("poly_mesh no se importa");
  if (g.parent) warn.push("herencia \xAB" + g.parent + "\xBB ignorada");
  await geoToScene(g, mode, opt.img, opt.texName);
  const cubes = Object.keys(S.elements).length;
  toast("Geometr\xEDa \xAB" + g.id + "\xBB importada: " + cubes + " cubos" + (warn.length ? " \xB7 " + warn.join(", ") : "") + (opt.img ? "" : ". Importa un PNG para texturizarla."));
}
function animSig(list) {
  return list.map((k) => k.t + ":" + k.v.join(",") + k.interp).join("|");
}
function bakeMolang(val, ch, len, conv) {
  const dflt = ch === "scl" ? 1 : 0;
  const pick = (e) => e && typeof e === "object" && !Array.isArray(e) ? e.post !== void 0 ? e.post : e.vector !== void 0 ? e.vector : e.pre : e;
  const single = Array.isArray(val) || typeof val !== "object" || !Object.keys(val).some((k) => /^[-\d.]+$/.test(k));
  const frames = single ? [{ t: 0, e: pick(val) }] : Object.keys(val).map((k) => ({ t: parseFloat(k), e: pick(val[k]) })).filter((f) => isFinite(f.t)).sort((p, q) => p.t - q.t);
  const comp = (e, ctx) => Array.isArray(e) ? [0, 1, 2].map((i) => FDMolang.value(e[i], ctx, dflt)) : (() => {
    const n = FDMolang.value(e, ctx, dflt);
    return [n, n, n];
  })();
  const n = Math.min(120, Math.max(2, Math.ceil(len * 20))), out = [];
  for (let k = 0; k <= n; k++) {
    const t = len * k / n, ctx = { t, len, vars: {} };
    let v;
    if (frames.length === 1 || t <= frames[0].t) v = comp(frames[0].e, ctx);
    else if (t >= frames[frames.length - 1].t) v = comp(frames[frames.length - 1].e, ctx);
    else {
      let i = 0;
      while (i < frames.length - 2 && frames[i + 1].t < t) i++;
      const f0 = frames[i], f1 = frames[i + 1], u = (t - f0.t) / ((f1.t - f0.t) || 1), a = comp(f0.e, ctx), b = comp(f1.e, ctx);
      v = a.map((x, q) => x + (b[q] - x) * u);
    }
    out.push({ t: Math.round(t * 1e3) / 1e3, v: conv(v).map(num), interp: "linear" });
  }
  return out;
}
function importAnimJSON(j, quiet, only, srcId) {
  const anims = j.animations || {};
  const byName = {};
  Object.values(S.groups).forEach((g) => {
    byName[g.name] = g.uuid;
    byName[safeId(g.name)] = g.uuid;
    byName[g.name.toLowerCase()] = g.uuid;
  });
  const toId = (n) => byName[n] || byName[safeId(n)] || byName[String(n).toLowerCase()];
  const CH = { pos: "position", rot: "rotation", scl: "scale" };
  const conv = { pos: (v) => [-v[0], v[1], v[2]], rot: (v) => [-v[0], -v[1], v[2]], scl: (v) => v };
  const vec = (x, ch) => {
    const dflt = ch === "scl" ? 1 : 0;
    if (Array.isArray(x)) return [0, 1, 2].map((i) => bedNum(x[i], dflt));
    const n = bedNum(x, dflt);
    return [n, n, n];
  };
  let count = 0, missing = 0;
  FDP.molang = 0;
  Object.keys(anims).forEach((key) => {
    const A = anims[key];
    if (!A || typeof A !== "object") return;
    if (only && !only.has(key)) return;
    const a = { id: uid(), name: key, src: srcId || null, length: 1, loop: A.loop === true ? "loop" : A.loop === "hold_on_last_frame" ? "hold" : "once", animators: {}, raw: {}, rawBones: {} };
    Object.keys(A).forEach((k) => {
      if (!["bones", "loop", "animation_length"].includes(k)) a.raw[k] = A[k];
    });
    let maxT = 0;
    let len0 = +A.animation_length > 0 ? +A.animation_length : 0;
    if (!len0) {
      Object.values(A.bones || {}).forEach((d) => Object.values(d || {}).forEach((v) => {
        if (v && typeof v === "object" && !Array.isArray(v)) Object.keys(v).forEach((k) => {
          const f = parseFloat(k);
          if (isFinite(f) && /^[-\d.]+$/.test(k)) len0 = Math.max(len0, f);
        });
      }));
    }
    if (!len0) len0 = 1;
    Object.keys(A.bones || {}).forEach((bn) => {
      const gid = toId(bn), def = A.bones[bn];
      if (!gid) {
        a.rawBones[bn] = def;
        missing++;
        return;
      }
      const tr = { pos: [], rot: [], scl: [] };
      Object.keys(CH).forEach((ch) => {
        const val = def && def[CH[ch]];
        if (val === void 0) return;
        if (FDMolang.hasMolang(val)) {
          tr[ch] = bakeMolang(val, ch, len0, conv[ch]);
          tr.mol = tr.mol || {};
          tr.sig = tr.sig || {};
          tr.mol[ch] = val;
          tr.sig[ch] = animSig(tr[ch]);
          FDP.molangBaked = (FDP.molangBaked || 0) + 1;
          maxT = Math.max(maxT, len0);
          return;
        }
        const push = (t, x, interp) => {
          tr[ch].push({ t: Math.round(t * 1e3) / 1e3, v: conv[ch](vec(x, ch)).map(num), interp });
          maxT = Math.max(maxT, t);
        };
        const single = Array.isArray(val) || typeof val !== "object" || !Object.keys(val).some((k) => /^[-\d.]+$/.test(k)) && ("vector" in val || "post" in val || "pre" in val);
        if (single) {
          const e = typeof val === "object" && !Array.isArray(val) ? val.post !== void 0 ? val.post : val.vector !== void 0 ? val.vector : val.pre : val;
          push(0, e, "linear");
          return;
        }
        Object.keys(val).forEach((tk) => {
          const e = val[tk], t = parseFloat(tk);
          if (!isFinite(t)) return;
          if (e && typeof e === "object" && !Array.isArray(e)) {
            const v = e.post !== void 0 ? e.post : e.vector !== void 0 ? e.vector : e.pre;
            push(t, v, e.lerp_mode === "catmullrom" ? "smooth" : "linear");
          } else push(t, e, "linear");
        });
        tr[ch].sort((p, q) => p.t - q.t);
      });
      if (tr.pos.length + tr.rot.length + tr.scl.length) a.animators[gid] = tr;
    });
    a.length = +A.animation_length > 0 ? +A.animation_length : Math.max(maxT, 1);
    const old = S.anims.findIndex((x) => x.name === key);
    if (old >= 0) S.anims.splice(old, 1);
    S.anims.push(a);
    S.curAnim = a.id;
    count++;
  });
  if (count) {
    S.time = 0;
    commit();
    refreshAll();
    if (!quiet && S.mode !== "animate") setMode("animate");
  }
  const molang = FDP.molang, baked = FDP.molangBaked || 0;
  FDP.molang = 0;
  FDP.molangBaked = 0;
  if (!quiet) toast(count ? count + " animaciones importadas" + (missing ? " \xB7 " + missing + " huesos sin coincidencia (se conservan al guardar)" : "") + (baked ? " \xB7 " + baked + " pistas con Molang calculadas (se conserva la f\xF3rmula al guardar)" : "") + (molang ? " \xB7 " + molang + " valores se leyeron como 0" : "") : "No se encontraron animaciones");
  return { count, missing, molang };
}
async function importText(txt, mode, label) {
  let j;
  try {
    j = JSON.parse(txt.replace(/^﻿/, ""));
  } catch (e) {
    try {
      j = JSON.parse(txt.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/,\s*([}\]])/g, "$1"));
    } catch (e2) {
      toast("Eso no es un JSON v\xE1lido");
      return;
    }
  }
  if (!mode && Object.keys(S.elements).length && !(j.animations && !j["minecraft:geometry"])) {
    askImportMode(j, label);
    return;
  }
  await importJSONObj(j, mode || "replace", label);
}
async function importJSONObj(j, mode, label) {
  try {
    if (j.firedex) {
      await loadFromObject(j, mode);
      toast(mode === "add" ? "Modelo a\xF1adido" : "Proyecto abierto");
    } else if (j.elements && (j.meta || j.outliner)) {
      await importBB(j, mode);
      toast("Proyecto Blockbench importado");
    } else if (j["minecraft:client_entity"]) await importEntityClient(j);
    else if (j["minecraft:geometry"] || Object.keys(j).some((k) => /^geometry\./.test(k))) await importGeo(j, mode, { label });
    else if (j.animations && typeof j.animations === "object") {
      if (!Object.keys(S.groups).length) {
        toast("Primero abre o crea un modelo con huesos y luego importa la animaci\xF3n");
        return;
      }
      importAnimJSON(j);
      setMode("animate");
    } else if (Array.isArray(j.bones)) {
      const c = ((j.bones[0] || {}).cubes || [])[0];
      if (c && c.from) {
        const n = buildFromSpec(j, mode);
        toast("Modelo creado: " + n + " cubos");
      } else await importGeo(j, mode, { label });
    } else toast("Formato no reconocido (claves: " + Object.keys(j).slice(0, 4).join(", ") + ")");
  } catch (err) {
    toast("No se pudo importar: " + (err.message || "error"));
  }
}
async function importEntityClient(j) {
  const d = j["minecraft:client_entity"].description || {};
  const geo = d.geometry && (d.geometry.default || Object.values(d.geometry)[0]);
  if (FDP.project && geo) {
    const f = treeFiles(FDP.project.root).find((x) => /\.json$/i.test(x.node.name) && (x.node.content || "").includes('"' + geo + '"') && /minecraft:geometry|geometry\./.test(x.node.content || ""));
    if (f) {
      await openGeoNode(f.node);
      return;
    }
  }
  toast("Entidad cliente: usa " + (geo || "su geometr\xEDa") + (d.textures ? " con " + Object.values(d.textures)[0] : "") + ". Abre ese .geo.json para editarlo.");
}
function buildGeoObj(id) {
  const tex = curTexObj() || S.textures[0], tw = tex ? tex.w : 64, th = tex ? tex.h : 64;
  const used = new Set(), bones = [], rootCubes = [];
  const uname = (n) => {
    const b = safeId(n);
    let k = b, i = 2;
    while (used.has(k)) k = b + "_" + i++;
    used.add(k);
    return k;
  };
  const cubeObj = (el) => {
    const o = { origin: [num(-Math.max(el.from[0], el.to[0])), num(Math.min(el.from[1], el.to[1])), num(Math.min(el.from[2], el.to[2]))], size: [0, 1, 2].map((i) => num(Math.abs(el.to[i] - el.from[i]))) };
    if (el.rotation.some((v) => v)) {
      o.pivot = [num(-el.origin[0]), num(el.origin[1]), num(el.origin[2])];
      o.rotation = [num(-el.rotation[0]), num(-el.rotation[1]), num(el.rotation[2])];
    }
    if (el.inflate) o.inflate = el.inflate;
    if (el.boxUv) {
      o.uv = [el.uvOffset[0], el.uvOffset[1]];
      if (el.mirrorUv) o.mirror = true;
    } else {
      const sw = { east: "west", west: "east" };
      o.uv = {};
      DIRS.forEach((d) => {
        const f = el.faces[d];
        if (f.enabled === false) return;
        const [x1, y1, x2, y2] = f.uv;
        o.uv[sw[d] || d] = { uv: [x1, y1], uv_size: [x2 - x1, y2 - y1] };
      });
    }
    return o;
  };
  const rec = (arr, parent) => arr.forEach((n) => {
    if (S.groups[n.id]) {
      const g = S.groups[n.id], b = { name: uname(g.name), pivot: [num(-g.origin[0]), num(g.origin[1]), num(g.origin[2])] };
      if (parent) b.parent = parent;
      if (g.rotation.some((v) => v)) b.rotation = [num(-g.rotation[0]), num(-g.rotation[1]), num(g.rotation[2])];
      const cubes = (n.kids || []).filter((k) => S.elements[k.id]).map((k) => cubeObj(S.elements[k.id]));
      if (cubes.length) b.cubes = cubes;
      bones.push(b);
      rec((n.kids || []).filter((k) => S.groups[k.id]), b.name);
    } else if (!parent && S.elements[n.id]) rootCubes.push(cubeObj(S.elements[n.id]));
  });
  rec(S.outliner, null);
  if (rootCubes.length) bones.unshift({ name: uname("raiz"), pivot: [0, 0, 0], cubes: rootCubes });
  return { description: { identifier: id, texture_width: tw, texture_height: th, visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1, 0] }, bones };
}
function buildAnimObj(list) {
  const used = new Set(), names = {};
  const uname = (n) => {
    const b = safeId(n);
    let k = b, i = 2;
    while (used.has(k)) k = b + "_" + i++;
    used.add(k);
    return k;
  };
  walk(S.outliner, (n) => {
    if (S.groups[n.id]) names[n.id] = uname(S.groups[n.id].name);
  });
  const out = {};
  let skipped = 0;
  (list || S.anims).forEach((a) => {
    const bones = {};
    for (const id in a.animators) {
      const an = a.animators[id];
      if (!names[id]) {
        if (an.pos.length + an.rot.length + an.scl.length) skipped++;
        continue;
      }
      const b = {}, conv = { pos: (v) => [num(-v[0]), num(v[1]), num(v[2])], rot: (v) => [num(-v[0]), num(-v[1]), num(v[2])], scl: (v) => v.map(num) };
      [["pos", "position"], ["rot", "rotation"], ["scl", "scale"]].forEach(([ch, nm]) => {
        if (!an[ch].length) return;
        if (an.mol && an.mol[ch] !== void 0 && an.sig && an.sig[ch] === animSig(an[ch])) {
          b[nm] = an.mol[ch];
          return;
        }
        b[nm] = {};
        an[ch].forEach((k) => {
          const key2 = (Math.round(k.t * 1e3) / 1e3).toFixed(3).replace(/0+$/, "").replace(/\.$/, ".0");
          const val = conv[ch](k.v);
          b[nm][key2] = k.interp === "smooth" ? { post: val, lerp_mode: "catmullrom" } : val;
        });
      });
      if (Object.keys(b).length) bones[names[id]] = b;
    }
    Object.keys(a.rawBones || {}).forEach((bn) => {
      if (!bones[bn]) bones[bn] = a.rawBones[bn];
    });
    const key = /^animation\./.test(a.name) ? a.name : "animation." + fileBase() + "." + safeId(a.name);
    out[key] = Object.assign({}, a.raw || {}, { loop: a.loop === "loop" ? true : a.loop === "hold" ? "hold_on_last_frame" : false, animation_length: a.length, bones });
  });
  return { anims: out, skipped };
}
function exportGeo() {
  if (!Object.keys(S.elements).length) {
    toast("No hay cubos que exportar");
    return;
  }
  saveFile(fileBase() + ".geo.json", JSON.stringify({ format_version: "1.12.0", "minecraft:geometry": [buildGeoObj(FDP.geoId || "geometry." + fileBase())] }, null, 2));
}
function exportAnim() {
  if (!S.anims.length) {
    toast("No hay animaciones");
    return;
  }
  const r = buildAnimObj();
  saveFile(fileBase() + ".animation.json", JSON.stringify({ format_version: "1.8.0", animations: r.anims }, null, 2));
  if (r.skipped) toast("Solo se exportan animaciones de huesos; " + r.skipped + " pistas de cubos se omitieron");
}
function setSaveState(t, dirty) {
  const s = $("#saveState");
  if (s) {
    s.textContent = t;
    s.classList.toggle("dirty", !!dirty);
  }
  const b = $("#bSave");
  if (b) b.classList.toggle("pending", !!dirty);
}
const _libList = null;
scheduleSave = function() {
  FDP.dirty = true;
  setSaveState("Sin guardar", true);
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (FDP.project) doSave(true);
    else {
      try {
        localStorage.setItem("firedex.autosave", JSON.stringify(serialize()));
      } catch (e) {
      }
      setSaveState("Copia autom\xE1tica", false);
    }
  }, FDP.project ? 2500 : 900);
};
async function doSave(silent) {
  if (!FDP.project) {
    saveProjectFile();
    return;
  }
  try {
    clearTimeout(saveT);
    const P = FDP.project, root = rpRoot(), slug = fileBase();
    flushTex();
    let cur = {};
    try {
      cur = JSON.parse(FDP.node.content || "{}");
    } catch (e) {
    }
    const id = FDP.geoId || "geometry." + slug;
    FDP.geoId = id;
    const mine = buildGeoObj(id);
    const list = geoList(cur);
    const geos = list.map((g) => g.id === id ? mine : g.legacy ? { description: { identifier: g.id, texture_width: g.tw || 64, texture_height: g.th || 64 }, bones: g.bones } : (cur["minecraft:geometry"] || []).find((x) => x.description && x.description.identifier === g.id));
    if (!list.some((g) => g.id === id)) geos.push(mine);
    const fv = typeof cur.format_version === "string" && /^1\.(1[2-9]|2\d)/.test(cur.format_version) ? cur.format_version : "1.12.0";
    FDP.node.content = JSON.stringify({ format_version: fv, "minecraft:geometry": geos.filter(Boolean) }, null, 2);
    const t = texById(FDP.texId) || curTexObj() || S.textures[0];
    if (t) {
      const url = t.comp.toDataURL("image/png");
      if (!FDP.texNode) FDP.texNode = putFile(ensureDir(root, "textures/entity"), slug + ".png", url);
      else FDP.texNode.content = url;
      FDP.texId = t.id;
    }
    if (S.anims.length) {
      const groups = {};
      S.anims.forEach((a) => {
        const k = a.src || FDP.animNode && FDP.animNode.id || "_new";
        (groups[k] = groups[k] || []).push(a);
      });
      Object.keys(groups).forEach((k) => {
        const r = buildAnimObj(groups[k]);
        let node = k === "_new" ? null : (treeFiles(P.root).find((f) => f.node.id === k) || {}).node || null;
        let ex = {};
        if (node) {
          try {
            ex = JSON.parse(node.content || "{}");
          } catch (e) {
          }
        }
        const body = JSON.stringify({ format_version: ex.format_version || "1.8.0", animations: Object.assign({}, ex.animations || {}, r.anims) }, null, 2);
        if (node) node.content = body;
        else {
          node = putFile(ensureDir(root, "animations"), slug + ".animation.json", body);
          if (!FDP.animNode) FDP.animNode = node;
          groups[k].forEach((a) => {
            a.src = node.id;
          });
        }
      });
    }
    P.meta = P.meta || {};
    P.meta[FDP.node.id] = { fdx: serialize(), gh: hashStr(FDP.node.content), th: hashStr(FDP.texNode && FDP.texNode.content), ah: hashStr(FDP.animNode && FDP.animNode.content), gi: FDP.gi, geoId: id, texId: FDP.texId, texNode: FDP.texNode && FDP.texNode.id, animNode: FDP.animNode && FDP.animNode.id, manual: FDP.manual, animLinks: animLinksNow(), colors: (P.meta[FDP.node.id] || {}).colors };
    await idbPut(ST_DATA, P);
    const ix = await idbGet(ST_INDEX, P.id);
    if (ix) {
      ix.updatedAt = Date.now();
      await idbPut(ST_INDEX, ix);
    }
    FDP.dirty = false;
    setSaveState("Guardado", false);
    if (!silent) toast("Guardado en el proyecto");
  } catch (e) {
    setSaveState("Error al guardar", true);
    toast("No se pudo guardar: " + (e.message || e));
  }
}
function goBack() {
  location.href = FDP.standalone ? "../" : "../edit/";
}
async function loadImgSafe(src) {
  try {
    return await loadImg(src);
  } catch (e) {
    return null;
  }
}
function findLinks(geoId, base) {
  const files = treeFiles(FDP.project.root), out = { tex: [], anims: {}, entity: null, files: [] };
  const byPath = (p) => {
    const q = p.replace(/\\/g, "/").replace(/\.\w+$/, "").toLowerCase();
    return files.filter((f) => /\.(png|jpe?g|webp|tga)$/i.test(f.node.name) && /^data:image/.test(f.node.content || "")).find((f) => {
      const x = f.path.replace(/\.\w+$/, "").toLowerCase();
      return x === q || x.endsWith("/" + q);
    });
  };
  files.forEach((f) => {
    if (!/\.json$/i.test(f.node.name) || !/minecraft:(client_entity|attachable)/.test(f.node.content || "")) return;
    let d, kind;
    try {
      const j = JSON.parse(f.node.content);
      kind = j["minecraft:client_entity"] ? "entidad" : "attachable";
      d = (j["minecraft:client_entity"] || j["minecraft:attachable"]).description;
    } catch (e) {
      return;
    }
    const norm = (g) => String(g).split(":")[0].trim();
    const geos = Object.values(d.geometry || {}).map(norm);
    if (!geos.includes(norm(geoId))) return;
    out.entity = out.entity || { node: f.node, id: d.identifier, kind };
    out.files.push(f.node);
    Object.values(d.textures || {}).forEach((t) => {
      const m = byPath(t);
      if (m && !out.tex.includes(m.node)) out.tex.push(m.node);
    });
    Object.values(d.animations || {}).forEach((n) => {
      out.anims[n] = true;
    });
  });
  return out;
}
function guessTex(base) {
  const c = treeFiles(FDP.project.root).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.node.name) && /^data:image/.test(f.node.content || ""));
  const nm = (f) => f.node.name.toLowerCase().replace(/\.\w+$/, "");
  return (c.find((f) => nm(f) === base) || c.find((f) => nm(f).includes(base) || base.includes(nm(f))) || {}).node || null;
}
function guessAnimNode(base) {
  const c = treeFiles(FDP.project.root).filter((f) => /\.json$/i.test(f.node.name) && /"animations"\s*:/.test(f.node.content || "") && !/minecraft:(client_)?entity"/.test(f.node.content || ""));
  const ok = c.filter((f) => {
    try {
      const a = JSON.parse(f.node.content).animations;
      return a && typeof a === "object" && Object.keys(a).length;
    } catch (e) {
      return false;
    }
  });
  return (ok.find((f) => f.node.name.toLowerCase().includes(base)) || ok.find((f) => Object.keys(JSON.parse(f.node.content).animations).some((k) => k.toLowerCase().includes(base))) || {}).node || null;
}
async function openGeoNode(node) {
  FDP.node = node;
  FDP.texNode = null;
  FDP.animNode = null;
  const P = FDP.project, meta = (P.meta || {})[node.id] || {};
  let j = null;
  try {
    j = node.content ? JSON.parse(node.content) : null;
  } catch (e) {
    toast("El JSON de este archivo tiene errores; se abre vac\xEDo");
  }
  const base = node.name.replace(/\.(geo|model)?\.?json$/i, "").toLowerCase();
  const byId = (id) => id ? (treeFiles(P.root).find((f) => f.node.id === id) || {}).node || null : null;
  const glist = j ? geoList(j) : [];
  let idx = meta.gi != null && glist[meta.gi] ? meta.gi : 0;
  const gid = glist[idx] ? glist[idx].id : "geometry." + base;
  const L = j ? findLinks(gid, base) : { tex: [], anims: {}, entity: null };
  FDP.links = L;
  FDP.manual = Object.assign({ tex: false, anim: false }, meta.manual || {});
  FDP.animLinks = meta.animLinks || null;
  FDP.texNode = byId(meta.texNode) || L.tex[0] || guessTex(base);
  FDP.animNode = byId(meta.animNode) || guessAnimNode(base);
  FDP.detected = { tex: !!L.tex.length, anim: !!Object.keys(L.anims).length, guessTex: !L.tex.length && !!FDP.texNode, guessAnim: !Object.keys(L.anims).length && !!FDP.animNode };
  const same = meta.fdx && meta.gh === hashStr(node.content) && meta.th === hashStr(FDP.texNode && FDP.texNode.content) && meta.ah === hashStr(FDP.animNode && FDP.animNode.content);
  $("#pName").textContent = P.name + " \xB7 " + node.name;
  if (same) {
    await loadFromObject(meta.fdx, "replace");
    FDP.geoId = meta.geoId;
    FDP.texId = meta.texId;
    FDP.gi = meta.gi || 0;
    return;
  }
  if (!j || !geoList(j).length) {
    resetScene(base || "modelo");
    FDP.geoId = "geometry." + fileBase();
    rebuildScene();
    resetHistory();
    refreshAll();
    if (!Object.keys(S.elements).length) setTimeout(() => openLibrary("tpl"), 200);
    return;
  }
  const img = FDP.texNode ? await loadImgSafe(FDP.texNode.content) : null;
  if (glist.length > 1 && meta.gi == null) {
    const g = await pickGeo(glist, node.name);
    idx = g ? glist.indexOf(g) : 0;
  }
  await importGeo(j, "replace", { index: idx, img, texName: FDP.texNode ? FDP.texNode.name.replace(/\.\w+$/, "") : null });
  const wanted = new Set(Object.keys(L.anims));
  if (FDP.animLinks) Object.values(FDP.animLinks).forEach((l) => l.forEach((n) => wanted.add(n)));
  const files = treeFiles(P.root).filter((f) => /\.json$/i.test(f.node.name) && /"animations"\s*:/.test(f.node.content || ""));
  let got = 0;
  files.forEach((f) => {
    let a;
    try {
      a = JSON.parse(f.node.content);
    } catch (e) {
      return;
    }
    if (!a.animations || typeof a.animations !== "object" || a["minecraft:client_entity"]) return;
    const keys = Object.keys(a.animations), pick = new Set(keys.filter((k) => wanted.has(k)));
    if (pick.size) {
      importAnimJSON(a, true, pick, f.node.id);
      got += pick.size;
      if (!FDP.animNode) FDP.animNode = f.node;
    }
  });
  if (!got && FDP.animNode && !FDP.manual.anim) {
    try {
      importAnimJSON(JSON.parse(FDP.animNode.content), true, null, FDP.animNode.id);
    } catch (e) {
    }
  }
  S.curAnim = S.anims[0] && S.anims[0].id;
  resetHistory();
  refreshAll();
  FDP.dirty = false;
  setSaveState("Guardado", false);
  if (S.anims.length) {
    S.curAnim = S.anims[0].id;
    S.time = 0;
    setMode("animate");
    if (!S.playing) togglePlay();
  }
  setTimeout(() => askLinks(L, got), 500);
}
function animLinksNow() {
  const m = {};
  S.anims.forEach((a) => {
    if (a.src) (m[a.src] = m[a.src] || []).push(a.name);
  });
  return Object.keys(m).length ? m : null;
}
function entityId() {
  const m = FDP.project.meta = FDP.project.meta || {};
  return m.entityId || "fd:" + fileBase();
}
function clientEntities() {
  return treeFiles(FDP.project.root).filter((f) => /\.json$/i.test(f.node.name) && /minecraft:client_entity/.test(f.node.content || ""));
}
function openIntegration() {
  if (!FDP.project) {
    openModal("Integraci\xF3n", '<div class="empty"><b>Sin proyecto</b>Abre el modelador desde un archivo .geo.json de un proyecto del editor para integrarlo en el Add-On.</div>', '<button class="btn pri" data-close>Cerrar</button>');
    return;
  }
  const ce = clientEntities(), id = entityId(), tex = FDP.texNode ? relPath(FDP.texNode) : "textures/entity/" + fileBase() + ".png";
  const anims = Object.keys(buildAnimObj().anims), first = anims[0] || "animation." + fileBase() + ".idle";
  const ok = (v, t) => '<div class="row" style="gap:8px"><span style="color:var(--' + (v ? "ok" : "wr") + ')">' + icon(v ? "check" : "help", "sm") + "</span><span>" + t + "</span></div>";
  openModal(
    "Integraci\xF3n con el Add-On",
    ok(true, "Geometr\xEDa <b>" + esc(FDP.geoId || "geometry." + fileBase()) + "</b> en " + esc(FDP.node.name)) + ok(!!FDP.texNode, FDP.texNode ? "Textura <b>" + esc(tex) + "</b>" : "Sin textura en el proyecto: se crear\xE1 <b>" + esc(tex) + "</b> al guardar") + ok(!!FDP.animNode || !S.anims.length, FDP.animNode ? "Animaciones: <b>" + anims.length + "</b> en " + esc(FDP.animNode.name) : S.anims.length ? "Se crear\xE1 un archivo de animaciones al guardar" : "Sin animaciones") + ok(ce.length > 0, ce.length ? "Entidad cliente: <b>" + esc(ce[0].path) + "</b>" : "A\xFAn no hay una entidad cliente que use este modelo") + '<div class="sec" style="margin-top:12px"><h4>Identificador de la entidad</h4><input class="txt" id="inEnt" value="' + esc(id) + '" placeholder="espacio:nombre"></div><div class="row wrap"><button class="btn pri" id="inSave">' + icon("save", "sm") + 'Guardar en el proyecto</button><button class="btn" id="inClient">' + icon("link", "sm") + (ce.length ? "Actualizar entidad cliente" : "Crear entidad cliente") + '</button><button class="btn" id="inPack">' + icon("download", "sm") + 'Exportar .mcpack</button></div><div class="sec" style="margin-top:14px"><h4>Probar en el juego</h4><p class="hint" style="margin:0 0 6px">La entidad debe existir en el Behavior Pack. Luego:</p><pre class="code">/summon ' + esc(id) + "\n/playanimation @e[type=" + esc(id) + "] " + esc(first) + "</pre></div>",
    '<button class="btn pri" data-close>Listo</button>'
  );
  $("#inEnt").onchange = (e) => {
    FDP.project.meta.entityId = e.target.value.trim();
  };
  $("#inSave").onclick = async () => {
    await doSave();
    closeModal();
  };
  $("#inClient").onclick = async () => {
    FDP.project.meta.entityId = $("#inEnt").value.trim() || id;
    await doSave(true);
    upsertClient();
    await doSave(true);
    toast("Entidad cliente lista");
    openIntegration();
  };
  $("#inPack").onclick = () => exportPack();
}
function clientJSON(id, existing) {
  const j = existing || { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: id, materials: { default: "entity_alpha" }, textures: {}, geometry: {}, render_controllers: ["controller.render.default"], spawn_egg: { base_color: "#0a84d6", overlay_color: "#ffffff" } } } };
  const d = j["minecraft:client_entity"].description;
  d.textures = d.textures || {};
  d.geometry = d.geometry || {};
  d.textures.default = (FDP.texNode ? relPath(FDP.texNode) : "textures/entity/" + fileBase()).replace(/\.\w+$/, "");
  d.geometry.default = FDP.geoId;
  const an = Object.keys(buildAnimObj().anims);
  if (an.length) {
    d.animations = d.animations || {};
    an.forEach((a) => {
      if (!Object.values(d.animations).includes(a)) {
        const short = a.split(".").pop();
        d.animations[d.animations[short] ? short + "_" + Object.keys(d.animations).length : short] = a;
      }
    });
    const idle = Object.keys(d.animations).find((k) => /idle/i.test(k));
    d.scripts = d.scripts || {};
    if (idle && !(d.scripts.animate || []).includes(idle)) d.scripts.animate = (d.scripts.animate || []).concat(idle);
  }
  return j;
}
function upsertClient() {
  const id = entityId(), ce = clientEntities().find((f) => {
    try {
      return JSON.parse(f.node.content)["minecraft:client_entity"].description.identifier === id;
    } catch (e) {
      return false;
    }
  }) || clientEntities()[0];
  if (ce && (() => {
    try {
      return JSON.parse(ce.node.content)["minecraft:client_entity"].description.identifier === id;
    } catch (e) {
      return false;
    }
  })()) {
    ce.node.content = JSON.stringify(clientJSON(id, JSON.parse(ce.node.content)), null, 2);
  } else putFile(ensureDir(rpRoot(), "entity"), fileBase() + ".entity.json", JSON.stringify(clientJSON(id), null, 2));
}
async function exportPack() {
  if (!window.JSZip) await new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = "../js/vendor/jszip.min.js";
    s.onload = ok;
    s.onerror = ko;
    document.head.appendChild(s);
  }).catch(() => {
  });
  if (!window.JSZip) {
    toast("No se pudo cargar JSZip");
    return;
  }
  await doSave(true);
  const z = new JSZip(), root = rpRoot(), add = (n, path) => {
    (n.children || []).forEach((c) => {
      if (c.type === "folder") add(c, path + c.name + "/");
      else {
        const co = c.content || "";
        if (/^data:[^;]+;base64,/.test(co)) z.file(path + c.name, co.split(",")[1], { base64: true });
        else z.file(path + c.name, co);
      }
    });
  };
  add(root, "");
  const blob = await z.generateAsync({ type: "blob" });
  saveFile(fileBase() + ".mcpack", blob);
}
async function boot() {
  document.documentElement.dataset.theme = "dark";
  MENUS.view = MENUS.view.filter((x) => x[2] !== "theme");
  MENUS.file.unshift(["save", "Guardar en el proyecto", "saveProj", "Ctrl+S"], ["image", "Textura del modelo\u2026", "texdlg"], ["play", "Animaciones del modelo\u2026", "animdlg"], ["link", "Integraci\xF3n con el Add-On\u2026", "integ"], "-");
  initGL();
  buildGizmo();
  initPointer();
  initMenus();
  initPanels();
  initOutliner();
  initProps();
  initPaintPanel();
  initAnimPanel();
  initTimeline();
  uvEvents();
  initModal();
  initKeys();
  initDrop();
  initSample();
  $("#bProj").onclick = () => {
    VIEW.ortho = !VIEW.ortho;
    syncViewUI();
  };
  $("#bNav").onclick = () => {
    VIEW.nav = !VIEW.nav;
    syncViewUI();
    updateHint();
  };
  $("#bGrid").onclick = () => {
    S.set.grid = !S.set.grid;
    syncViewUI();
  };
  $("#bWire").onclick = () => {
    setWire(!S.set.wire);
    syncViewUI();
  };
  $("#bFrame").onclick = frameAll;
  $("#bSettings").onclick = openSettings;
  $("#bHelp").onclick = openHelp;
  window.addEventListener("beforeunload", (e) => {
    if (FDP.dirty && FDP.project) {
      doSave(true);
      e.preventDefault();
      e.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && FDP.dirty && FDP.project) doSave(true);
  });
  const pid = QS.get("id") || localStorage.getItem("devstudio_active_project"), fid = QS.get("file");
  let opened = false;
  if (pid && fid) {
    try {
      FDP.project = await idbGet(ST_DATA, pid);
      const ch = FDP.project && chainTo(fid, FDP.project.root);
      if (ch) {
        FDP.standalone = FDP.project.root.kind === "model";
        await openGeoNode(ch[ch.length - 1]);
        opened = true;
        $("#bBack").href = FDP.standalone ? "../" : "../edit/";
        if (FDP.standalone) $("#bBack").title = "Volver al inicio";
      } else FDP.project = null;
    } catch (e) {
      FDP.project = null;
    }
  }
  if (!opened) {
    $("#pName").textContent = "Modelo suelto";
    $("#bBack").href = "../edit/";
    $("#bInteg").hidden = false;
    let restored = false;
    try {
      const raw = localStorage.getItem("firedex.autosave");
      if (raw) {
        const o = JSON.parse(raw);
        if (o && o.firedex && Object.keys(o.elements || {}).length) {
          await loadFromObject(o);
          restored = true;
        }
      }
    } catch (e) {
    }
    if (!restored) loadTemplate("humano", "replace");
    FDP.geoId = FDP.geoId || "geometry." + fileBase();
  }
  if (S.mode !== "animate") setMode("edit");
  renderNav();
  refreshAll();
  frameAll();
  setSaveState(opened ? "Guardado" : "Copia autom\xE1tica", false);
  window.__firedex = { S, FDP, loadTemplate, buildFromSpec, exportGeo, serialize, openLibrary, importJSONObj, importAnimJSON, doSave };
}
boot();
