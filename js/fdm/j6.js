function openModal(title, body, footer) {
  const m = $("#modal");
  m.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><header><h2>' + esc(title) + '</h2><button class="ibtn" data-close aria-label="Cerrar">' + icon("x") + '</button></header><div class="db" id="dlgBody">' + body + "</div>" + (footer ? "<footer>" + footer + "</footer>" : "") + "</div>";
  m.hidden = false;
}
function closeModal() {
  const m = $("#modal");
  m.hidden = true;
  m.innerHTML = "";
  if (LIB.ctl && LIB.busy) {
    try {
      LIB.ctl.abort();
    } catch (e) {
    }
  }
}
let dlCap;
async function saveFile(name, data) {
  try {
    if (dlCap === void 0) {
      dlCap = window.claude && claude.use ? await claude.use("downloads") : null;
    }
    if (dlCap) {
      await dlCap.save({ filename: name, data });
      toast("Guardado: " + name);
      return;
    }
  } catch (err) {
    if (err && err.code === "declined") return;
    if (err && err.code === "host_unavailable") {
      toast("Este dispositivo no puede guardar archivos aqu\xED");
      return;
    }
  }
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: "application/octet-stream" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4e3);
    toast("Descargando " + name);
  } catch (e) {
    toast("No se pudo guardar el archivo");
  }
}
const fileBase = () => (S.name || "modelo").toLowerCase().replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "modelo";
const safeId = (n) => String(n).replace(/[^A-Za-z0-9_]/g, "_").replace(/^(\d)/, "_$1") || "x";
function serialize() {
  return {
    firedex: 1,
    name: S.name,
    elements: S.elements,
    groups: S.groups,
    outliner: S.outliner,
    anims: S.anims,
    textures: S.textures.map((t) => ({ id: t.id, name: t.name, w: t.w, h: t.h, noBake: !!t.noBake, layers: t.layers.map((l) => ({ id: l.id, name: l.name, visible: l.visible, opacity: l.opacity, data: l.canvas.toDataURL("image/png") })) }))
  };
}
function loadImg(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}
function resetScene(name) {
  S.name = name;
  S.elements = {};
  S.groups = {};
  S.outliner = [];
  S.anims = [];
  S.textures = [];
  S.sel = [];
  S.curTex = null;
  S.curLayer = null;
  S.curAnim = null;
  S.time = 0;
  S.playing = false;
  S.selKf = null;
  S.pose = {};
  colorCursor = 0;
  clearMats();
}
function remapIds(o) {
  const map = {}, nid = (id) => map[id] || (map[id] = uid());
  (o.texObjs || []).forEach((t) => {
    t.id = nid(t.id);
  });
  const els = {}, grs = {};
  for (const id in o.elements) {
    const e = o.elements[id];
    e.uuid = nid(id);
    DIRS.forEach((d) => {
      const f = e.faces[d];
      if (f && f.tex) f.tex = map[f.tex] || null;
    });
    els[e.uuid] = e;
  }
  for (const id in o.groups) {
    const g = o.groups[id];
    g.uuid = nid(id);
    grs[g.uuid] = g;
  }
  const rn = (n) => ({ id: nid(n.id), kids: n.kids ? n.kids.map(rn) : void 0 });
  const outliner = o.outliner.map(rn);
  (function strip(a) {
    a.forEach((n) => {
      if (n.kids === void 0) delete n.kids;
      else strip(n.kids);
    });
  })(outliner);
  const anims = (o.anims || []).map((a) => {
    const an = {};
    for (const id in a.animators) an[map[id] || id] = a.animators[id];
    return { ...a, id: uid(), animators: an };
  });
  return { ...o, elements: els, groups: grs, outliner, anims };
}
function installModel(o, mode) {
  if (mode === "add") {
    o = remapIds(o);
    Object.assign(S.elements, o.elements);
    Object.assign(S.groups, o.groups);
    S.outliner.push(...o.outliner);
    o.texObjs.forEach((t) => S.textures.push(t));
    o.anims.forEach((a) => S.anims.push(a));
    if (!S.curAnim && S.anims[0]) S.curAnim = S.anims[0].id;
    if (!curTexObj() && S.textures[0]) {
      S.curTex = S.textures[0].id;
      S.curLayer = S.textures[0].layers[S.textures[0].layers.length - 1].id;
    }
    clearMats();
    rebuildScene();
    S.sel = o.outliner.map((n) => n.id);
    updateSelVis();
    commit();
  } else {
    S.name = o.name || "Modelo";
    S.elements = o.elements;
    S.groups = o.groups;
    S.outliner = o.outliner;
    S.anims = o.anims || [];
    S.textures = o.texObjs || [];
    Object.values(S.elements).forEach((e) => {
      if (!e.faces) e.faces = makeFaceSet(uniformColors("#c9d4e8"));
    });
    S.sel = [];
    S.curTex = S.textures[0] ? S.textures[0].id : null;
    S.curLayer = S.textures[0] ? S.textures[0].layers[S.textures[0].layers.length - 1].id : null;
    S.curAnim = S.anims[0] ? S.anims[0].id : null;
    S.time = 0;
    S.playing = false;
    S.selKf = null;
    S.pose = {};
    clearMats();
    rebuildScene();
    resetHistory();
  }
  UV.fitted = false;
  refreshAll();
  frameAll();
}
async function loadFromObject(o, mode) {
  const texObjs = [];
  for (const t of o.textures || []) {
    const tex = { id: t.id, name: t.name, w: t.w, h: t.h, noBake: !!t.noBake, layers: [] };
    for (const l of t.layers) {
      const c = newCanvas(t.w, t.h);
      if (l.data) {
        try {
          c.getContext("2d").drawImage(await loadImg(l.data), 0, 0);
        } catch (e) {
        }
      }
      tex.layers.push({ id: l.id, name: l.name, canvas: c, visible: l.visible !== false, opacity: l.opacity == null ? 1 : l.opacity });
    }
    if (!tex.layers.length) addLayer(tex, "Base");
    texObjs.push(setupTexObj(tex));
  }
  installModel({ name: o.name, elements: o.elements || {}, groups: o.groups || {}, outliner: o.outliner || [], anims: o.anims || [], texObjs }, mode || "replace");
}
function saveProjectFile() {
  saveFile(fileBase() + ".firedex.json", JSON.stringify(serialize()));
}
let saveT;
function scheduleSave() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try {
      localStorage.setItem("firedex.autosave", JSON.stringify(serialize()));
    } catch (e) {
    }
  }, 900);
}
function libList() {
  try {
    return JSON.parse(localStorage.getItem("firedex.library") || "[]");
  } catch (e) {
    return [];
  }
}
function libWrite(a) {
  try {
    localStorage.setItem("firedex.library", JSON.stringify(a));
    return true;
  } catch (e) {
    toast("No hay espacio en este navegador. Guarda un archivo con Archivo \u25B8 Guardar.");
    return false;
  }
}
function libSave(name) {
  if (!Object.keys(S.elements).length) {
    toast("No hay nada que guardar");
    return false;
  }
  const a = libList();
  a.unshift({ id: uid(), name: name || S.name || "Modelo", ts: Date.now(), cubes: Object.keys(S.elements).length, json: JSON.stringify(serialize()) });
  if (a.length > 20) a.length = 20;
  if (libWrite(a)) {
    toast("Guardado en \xABMis modelos\xBB");
    return true;
  }
  return false;
}
async function libOpen(id, mode) {
  const it = libList().find((x) => x.id === id);
  if (!it) return;
  await loadFromObject(JSON.parse(it.json), mode);
  toast(mode === "add" ? "Modelo a\xF1adido" : "Modelo abierto");
}
function exportGeo() {
  if (!Object.keys(S.elements).length) {
    toast("No hay cubos que exportar");
    return;
  }
  const tex = curTexObj() || S.textures[0], tw = tex ? tex.w : 64, th = tex ? tex.h : 64;
  const used = new Set(), bones = [];
  const uname = (n) => {
    let b = safeId(n), k = b, i = 2;
    while (used.has(k)) k = b + "_" + i++;
    used.add(k);
    return k;
  };
  const names = {};
  const cubeObj = (el) => {
    const sz = [0, 1, 2].map((i) => num(Math.abs(el.to[i] - el.from[i])));
    const o = { origin: [num(-Math.max(el.from[0], el.to[0])), num(Math.min(el.from[1], el.to[1])), num(Math.min(el.from[2], el.to[2]))], size: sz };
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
  const rootCubes = [];
  const rec = (arr, parent) => {
    arr.forEach((n) => {
      if (S.groups[n.id]) {
        const g = S.groups[n.id], b = { name: uname(g.name), pivot: [num(-g.origin[0]), num(g.origin[1]), num(g.origin[2])] };
        names[n.id] = b.name;
        if (parent) b.parent = parent;
        if (g.rotation.some((v) => v)) b.rotation = [num(-g.rotation[0]), num(-g.rotation[1]), num(g.rotation[2])];
        const cubes = (n.kids || []).filter((k) => S.elements[k.id]).map((k) => cubeObj(S.elements[k.id]));
        if (cubes.length) b.cubes = cubes;
        bones.push(b);
        rec((n.kids || []).filter((k) => S.groups[k.id]), b.name);
      } else if (!parent && S.elements[n.id]) rootCubes.push(cubeObj(S.elements[n.id]));
    });
  };
  rec(S.outliner, null);
  if (rootCubes.length) bones.unshift({ name: uname("raiz"), pivot: [0, 0, 0], cubes: rootCubes });
  const id = "geometry." + fileBase();
  const out = { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: id, texture_width: tw, texture_height: th, visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1, 0] }, bones }] };
  saveFile(fileBase() + ".geo.json", JSON.stringify(out, null, 2));
}
function exportAnim() {
  if (!S.anims.length) {
    toast("No hay animaciones");
    return;
  }
  const used = new Set(), names = {};
  const uname = (n) => {
    let b = safeId(n), k = b, i = 2;
    while (used.has(k)) k = b + "_" + i++;
    used.add(k);
    return k;
  };
  walk(S.outliner, (n) => {
    if (S.groups[n.id]) names[n.id] = uname(S.groups[n.id].name);
  });
  const out = { format_version: "1.8.0", animations: {} };
  let skipped = 0;
  S.anims.forEach((a) => {
    const bones = {};
    for (const id in a.animators) {
      if (!names[id]) {
        if (a.animators[id].pos.length + a.animators[id].rot.length + a.animators[id].scl.length) skipped++;
        continue;
      }
      const an = a.animators[id], b = {};
      const conv = { pos: (v) => [num(-v[0]), num(v[1]), num(v[2])], rot: (v) => [num(-v[0]), num(-v[1]), num(v[2])], scl: (v) => v.map(num) };
      [["pos", "position"], ["rot", "rotation"], ["scl", "scale"]].forEach(([ch, nm]) => {
        if (!an[ch].length) return;
        b[nm] = {};
        an[ch].forEach((k) => {
          const key = (Math.round(k.t * 1e3) / 1e3).toFixed(2).replace(/0$/, "");
          const val = conv[ch](k.v);
          b[nm][key] = k.interp === "smooth" ? { post: val, lerp_mode: "catmullrom" } : val;
        });
      });
      if (Object.keys(b).length) bones[names[id]] = b;
    }
    out.animations["animation." + fileBase() + "." + safeId(a.name.replace(/^animation\./, ""))] = { loop: a.loop === "loop" ? true : a.loop === "hold" ? "hold_on_last_frame" : false, animation_length: a.length, bones };
  });
  saveFile(fileBase() + ".animation.json", JSON.stringify(out, null, 2));
  if (skipped) toast("Solo se exportan animaciones de grupos (huesos); " + skipped + " pistas de cubos se omitieron");
}
function exportBB() {
  const texs = S.textures.map((t) => ({ name: t.name + ".png", id: S.textures.indexOf(t), width: t.w, height: t.h, uv_width: t.w, uv_height: t.h, source: t.comp.toDataURL("image/png") }));
  const ti = (id) => {
    const i = S.textures.findIndex((t) => t.id === id);
    return i < 0 ? null : i;
  };
  const elements = Object.values(S.elements).map((e) => {
    const f = {};
    DIRS.forEach((d) => {
      const q = e.faces[d];
      f[d] = q.enabled === false ? { uv: [0, 0, 0, 0], texture: null } : { uv: q.uv.slice(), texture: ti(q.tex), rotation: q.rot || 0 };
    });
    return { name: e.name, uuid: e.uuid, type: "cube", from: e.from, to: e.to, origin: e.origin, rotation: e.rotation, inflate: e.inflate || 0, box_uv: !!e.boxUv, uv_offset: e.uvOffset, mirror_uv: !!e.mirrorUv, faces: f, color: 0, visibility: e.visible !== false, locked: !!e.locked };
  });
  const mapN = (n) => S.groups[n.id] ? { name: S.groups[n.id].name, uuid: n.id, origin: S.groups[n.id].origin, rotation: S.groups[n.id].rotation, color: 0, visibility: S.groups[n.id].visible !== false, children: (n.kids || []).map(mapN) } : n.id;
  const anims = S.anims.map((a) => ({ uuid: a.id, name: a.name, loop: a.loop, length: a.length, snapping: S.set.fps, animators: Object.fromEntries(Object.entries(a.animators).map(([id, an]) => [id, { name: (nodeData(id) || {}).name || "", type: S.groups[id] ? "bone" : "cube", keyframes: [["pos", "position"], ["rot", "rotation"], ["scl", "scale"]].flatMap(([ch, nm]) => an[ch].map((k) => ({ channel: nm, data_points: [{ x: k.v[0], y: k.v[1], z: k.v[2] }], uuid: uid(), time: k.t, interpolation: k.interp === "smooth" ? "catmullrom" : k.interp === "step" ? "step" : "linear" }))) }])) }));
  const out = { meta: { format_version: "4.10", model_format: "bedrock", box_uv: true }, name: S.name, model_identifier: fileBase(), visible_box: [1, 1, 0], variable_placeholders: "", resolution: { width: S.textures[0] ? S.textures[0].w : 64, height: S.textures[0] ? S.textures[0].h : 64 }, elements, outliner: S.outliner.map(mapN), textures: texs, animations: anims };
  saveFile(fileBase() + ".bbmodel", JSON.stringify(out));
}
function exportPng() {
  const t = curTexObj();
  if (!t) {
    toast("No hay textura");
    return;
  }
  t.comp.toBlob((b) => {
    if (b) saveFile(fileBase() + "_" + safeId(t.name) + ".png", b);
    else toast("No se pudo crear el PNG");
  }, "image/png");
}
function openFileDialog(mode) {
  const f = $("#fileIn");
  f.accept = ".json,.bbmodel,.png,image/png";
  f.onchange = () => handleFile(f.files[0], mode);
  f.value = "";
  f.click();
}
function importPngDialog() {
  const f = $("#fileIn");
  f.accept = ".png,image/png,image/*";
  f.onchange = () => handleFile(f.files[0], "replace", true);
  f.value = "";
  f.click();
}
async function handleFile(file, mode, pngOnly) {
  if (!file) return;
  try {
    if (/\.(png|jpe?g|webp|gif)$/i.test(file.name) || (file.type || "").startsWith("image/")) {
      const url = URL.createObjectURL(file);
      const img = await loadImg(url);
      URL.revokeObjectURL(url);
      importTexture(img, file.name.replace(/\.[^.]+$/, ""));
      return;
    }
    if (pngOnly) {
      toast("Elige una imagen PNG");
      return;
    }
    await importText(await file.text(), mode, file.name);
  } catch (err) {
    toast("No se pudo abrir el archivo: " + (err.message || "error"));
  }
}
async function importText(txt, mode, label) {
  let j;
  try {
    j = JSON.parse(txt);
  } catch (e) {
    toast("Eso no es un JSON v\xE1lido");
    return;
  }
  if (!mode && Object.keys(S.elements).length) {
    askImportMode(j, label);
    return;
  }
  await importJSONObj(j, mode || "replace");
}
async function importJSONObj(j, mode) {
  try {
    if (j.firedex) {
      await loadFromObject(j, mode);
      toast(mode === "add" ? "Modelo a\xF1adido" : "Proyecto abierto");
    } else if (j.elements && (j.meta || j.outliner)) {
      await importBB(j, mode);
      toast("Proyecto Blockbench importado");
    } else if (j["minecraft:geometry"]) {
      await importGeo(j, mode);
      toast("Geometr\xEDa Bedrock importada. Importa un PNG para texturizarla.");
    } else if (j.bones && Array.isArray(j.bones)) {
      const n = buildFromSpec(j, mode);
      toast("Modelo creado: " + n + " cubos");
    } else toast("Formato no reconocido");
  } catch (err) {
    toast("No se pudo importar: " + (err.message || "error"));
  }
}
function askImportMode(j, label) {
  openModal("\xBFC\xF3mo cargar el modelo?", '<p class="hint" style="margin:0">' + (label ? "\xAB" + esc(label) + "\xBB. " : "") + "Puedes reemplazar la escena o sumarlo a lo que ya tienes.</p>", '<button class="btn ghost" data-close>Cancelar</button><button class="btn" id="imAdd">' + icon("plus", "sm") + 'A\xF1adir a la escena</button><button class="btn pri" id="imRep">Reemplazar escena</button>');
  $("#imAdd").onclick = () => {
    closeModal();
    importJSONObj(j, "add");
  };
  $("#imRep").onclick = () => {
    closeModal();
    importJSONObj(j, "replace");
  };
}
function importTexture(img, name) {
  const w = clamp(img.naturalWidth || img.width, 1, 1024), h = clamp(img.naturalHeight || img.height, 1, 1024);
  const t = { id: uid(), name: name || "importada", w, h, layers: [], noBake: true };
  addLayer(t, "Imagen");
  t.layers[0].canvas.getContext("2d").drawImage(img, 0, 0, w, h);
  setupTexObj(t);
  S.textures.push(t);
  S.curTex = t.id;
  S.curLayer = t.layers[0].id;
  const els = S.sel.flatMap((i) => S.elements[i] ? [i] : cubesUnder(i));
  if (els.length) {
    els.forEach((i) => {
      const e = S.elements[i];
      DIRS.forEach((d) => e.faces[d].tex = t.id);
    });
    rebuildScene();
  }
  commit();
  refreshAll();
  toast("Textura \xAB" + t.name + "\xBB importada" + (els.length ? " y aplicada a la selecci\xF3n" : ". Selecciona cubos y usa \xABAplicar textura\xBB"));
}
async function importBB(j, mode) {
  const texs = [];
  const res = j.resolution || {};
  for (const bt of j.textures || []) {
    let img = null;
    if (bt.source && /^data:image/.test(bt.source)) {
      try {
        img = await loadImg(bt.source);
      } catch (e) {
      }
    }
    const w = img ? img.naturalWidth : bt.width || 16, h = img ? img.naturalHeight : bt.height || 16;
    const t = { id: uid(), name: (bt.name || "textura").replace(/\.png$/i, ""), w, h, layers: [], noBake: true, uvw: bt.uv_width || res.width || w, uvh: bt.uv_height || res.height || h };
    addLayer(t, "Base");
    if (img) t.layers[0].canvas.getContext("2d").drawImage(img, 0, 0);
    setupTexObj(t);
    texs.push(t);
  }
  const els = {};
  (j.elements || []).forEach((e) => {
    if (e.type && e.type !== "cube") return;
    const el = makeCube({ uuid: e.uuid || uid(), name: e.name || "cubo", from: e.from, to: e.to, origin: e.origin, rotation: e.rotation, inflate: e.inflate, boxUv: !!e.box_uv, uvOffset: e.uv_offset, mirrorUv: !!e.mirror_uv });
    el.visible = e.visibility !== false;
    el.locked = !!e.locked;
    DIRS.forEach((d) => {
      const f = e.faces && e.faces[d];
      if (!f) return;
      const ti = typeof f.texture === "number" ? texs[f.texture] : null;
      if (f.uv && !el.boxUv) {
        const sx = ti ? ti.w / ti.uvw : 1, sy = ti ? ti.h / ti.uvh : 1;
        el.faces[d].uv = [f.uv[0] * sx, f.uv[1] * sy, f.uv[2] * sx, f.uv[3] * sy];
      }
      el.faces[d].tex = ti ? ti.id : null;
      el.faces[d].rot = f.rotation || 0;
      if (f.texture === null && f.uv && f.uv.every((v) => v === 0) && !el.boxUv) el.faces[d].enabled = false;
    });
    if (el.boxUv) syncBox(el);
    els[el.uuid] = el;
  });
  const groups = {}, gById = {};
  (j.groups || []).forEach((g) => gById[g.uuid] = g);
  const conv = (o) => {
    if (typeof o === "string") return els[o] ? { id: o } : null;
    const g = Object.assign({}, gById[o.uuid] || {}, o);
    if (!g.children && !g.name && els[o.uuid]) return { id: o.uuid };
    const id = g.uuid || uid();
    groups[id] = { uuid: id, name: g.name || "grupo", origin: (g.origin || [0, 0, 0]).slice(), rotation: (g.rotation || [0, 0, 0]).slice(), visible: g.visibility !== false, locked: false, open: true };
    return { id, kids: (g.children || []).map(conv).filter(Boolean) };
  };
  const outliner = (j.outliner || []).map(conv).filter(Boolean);
  const inTree = new Set();
  walk(outliner, (n) => inTree.add(n.id));
  Object.keys(els).forEach((id) => {
    if (!inTree.has(id)) outliner.push({ id });
  });
  const anims = (j.animations || []).map((a) => {
    const o = { id: a.uuid || uid(), name: a.name || "animacion", length: a.length || 1, loop: a.loop === "once" || a.loop === "hold" ? a.loop : "loop", animators: {} };
    for (const id in a.animators || {}) {
      const an = a.animators[id], t = { pos: [], rot: [], scl: [] };
      (an.keyframes || []).forEach((k) => {
        const ch = { position: "pos", rotation: "rot", scale: "scl" }[k.channel];
        if (!ch || !k.data_points || !k.data_points[0]) return;
        const p = k.data_points[0], v = [parseFloat(p.x) || (ch === "scl" ? 1 : 0), parseFloat(p.y) || (ch === "scl" ? 1 : 0), parseFloat(p.z) || (ch === "scl" ? 1 : 0)];
        t[ch].push({ t: Math.round((parseFloat(k.time) || 0) * 1e3) / 1e3, v, interp: k.interpolation === "catmullrom" || k.interpolation === "bezier" ? "smooth" : k.interpolation === "step" ? "step" : "linear" });
      });
      TK.forEach((c) => t[c].sort((p, q) => p.t - q.t));
      o.animators[id] = t;
    }
    return o;
  });
  installModel({ name: j.name || "Modelo importado", elements: els, groups, outliner, anims, texObjs: texs }, mode || "replace");
}
async function importGeo(j, mode) {
  const g = j["minecraft:geometry"][0], d = g.description || {};
  const groups = {}, els = {}, byName = {}, outliner = [];
  (g.bones || []).forEach((b) => {
    const id = uid();
    byName[b.name] = id;
    const r = b.rotation || [0, 0, 0], p = b.pivot || [0, 0, 0];
    groups[id] = { uuid: id, name: b.name, origin: [-p[0], p[1], p[2]], rotation: [-r[0], -r[1], r[2]], visible: true, locked: false, open: true };
  });
  const nodes = {};
  (g.bones || []).forEach((b) => nodes[b.name] = { id: byName[b.name], kids: [] });
  (g.bones || []).forEach((b) => {
    const n = nodes[b.name];
    (b.cubes || []).forEach((c) => {
      const o = c.origin, s = c.size, from = [-(o[0] + s[0]), o[1], o[2]], to = [-o[0], o[1] + s[1], o[2] + s[2]], rot = c.rotation || [0, 0, 0], pv = c.pivot || [0, 0, 0];
      const el = makeCube({ name: "cubo", from, to, origin: c.rotation ? [-pv[0], pv[1], pv[2]] : void 0, rotation: [-rot[0], -rot[1], rot[2]], inflate: c.inflate || 0, boxUv: Array.isArray(c.uv), uvOffset: Array.isArray(c.uv) ? c.uv : [0, 0], mirrorUv: !!c.mirror });
      els[el.uuid] = el;
      n.kids.push({ id: el.uuid });
    });
  });
  (g.bones || []).forEach((b) => {
    const n = nodes[b.name];
    if (b.parent && nodes[b.parent]) nodes[b.parent].kids.push(n);
    else outliner.push(n);
  });
  installModel({ name: (d.identifier || "geometry.importada").replace(/^geometry\./, ""), elements: els, groups, outliner, anims: [], texObjs: [] }, mode || "replace");
  if (mode !== "add") selectIds(Object.keys(S.elements));
}
function G(name, origin, parent) {
  return addGroup(makeGroup({ name, origin }), parent || null).uuid;
}
function C(name, from, to, parent, opts) {
  return addElement(makeCube(Object.assign({ name, from, to }, opts || {})), parent || null).uuid;
}
const U = (hex) => ({ colors: uniformColors(hex) });
function bakeNew(before, size) {
  const ids = Object.keys(S.elements).filter((id) => !before.has(id));
  if (!ids.length) return;
  const tex = makeTexture(uniqueTexName(), size || 32, size || 32);
  S.textures.push(tex);
  S.curTex = tex.id;
  S.curLayer = tex.layers[0].id;
  ids.forEach((id) => {
    const e = S.elements[id];
    if (e.boxUv) allocUV(e, tex);
    assignTexture(e, tex);
  });
}
function uniqueTexName() {
  let i = S.textures.length + 1;
  while (S.textures.some((t) => t.name === "textura" + i)) i++;
  return "textura" + i;
}
function finishBuild(mode, before) {
  rebuildScene();
  flushTex();
  if (mode === "add") {
    S.sel = Object.keys(S.elements).filter((id) => !before.has(id));
    updateSelVis();
    commit();
  } else {
    S.sel = [];
    resetHistory();
  }
  UV.fitted = false;
  refreshAll();
  frameAll();
}
const TEMPLATES = {
  humano: { name: "Humanoide", tex: 64, desc: "Cabeza, cuerpo, brazos y piernas con huesos listos para animar.", icon: "bone", build() {
    const cab = G("cabeza", [0, 24, 0]);
    C("cabeza", [-4, 24, -4], [4, 32, 4], cab);
    const cue = G("cuerpo", [0, 24, 0]);
    C("cuerpo", [-4, 12, -2], [4, 24, 2], cue);
    const bd = G("brazo_der", [-5, 22, 0]);
    C("brazo_der", [-8, 12, -2], [-4, 24, 2], bd);
    const bi = G("brazo_izq", [5, 22, 0]);
    C("brazo_izq", [4, 12, -2], [8, 24, 2], bi);
    const pd = G("pierna_der", [-2, 12, 0]);
    C("pierna_der", [-4, 0, -2], [0, 12, 2], pd);
    const pi = G("pierna_izq", [2, 12, 0]);
    C("pierna_izq", [0, 0, -2], [4, 12, 2], pi);
  } },
  cuadrupedo: { name: "Cuadr\xFApedo", tex: 64, desc: "Cuerpo, cabeza con hocico y cuatro patas (cerdo, vaca, perro).", icon: "bone", build() {
    const cu = G("cuerpo", [0, 13, 0]);
    C("cuerpo", [-5, 9, -9], [5, 19, 9], cu, U("#e9a9b8"));
    const ca = G("cabeza", [0, 17, -9]);
    C("cabeza", [-4, 13, -17], [4, 21, -9], ca, U("#f0b8c5"));
    C("hocico", [-2, 13, -19], [2, 17, -17], ca, U("#d98ea0"));
    [["pata_del_izq", 2, -9], ["pata_del_der", -5, -9], ["pata_tra_izq", 2, 6], ["pata_tra_der", -5, 6]].forEach(([n, x, z]) => {
      const g = G(n, [x + 1.5, 9, z + 1.5]);
      C(n, [x, 0, z], [x + 3, 9, z + 3], g, U("#e0a0b0"));
    });
  } },
  ave: { name: "Ave", tex: 32, desc: "Cuerpo redondo, pico, cola, alas y patas.", icon: "wand", build() {
    const cu = G("cuerpo", [0, 8, 0]);
    C("cuerpo", [-3, 5, -4], [3, 11, 4], cu, U("#f4f1e8"));
    C("cola", [-1, 8, 4], [1, 13, 5], cu, U("#e3ddcb"));
    const ca = G("cabeza", [0, 11, -4]);
    C("cabeza", [-2, 11, -6], [2, 16, -2], ca, U("#f4f1e8"));
    C("pico", [-1, 12, -8], [1, 14, -6], ca, U("#f0a830"));
    C("cresta", [-0.5, 16, -5], [0.5, 18, -3], ca, U("#e04040"));
    const ai = G("ala_izq", [3, 10, 0]);
    C("ala_izq", [3, 6, -3], [4, 10, 3], ai, U("#e3ddcb"));
    const ad = G("ala_der", [-3, 10, 0]);
    C("ala_der", [-4, 6, -3], [-3, 10, 3], ad, U("#e3ddcb"));
    const pi = G("pata_izq", [1.5, 5, 0]);
    C("pata_izq", [1, 0, -0.5], [2, 5, 0.5], pi, U("#f0a830"));
    const pd = G("pata_der", [-1.5, 5, 0]);
    C("pata_der", [-2, 0, -0.5], [-1, 5, 0.5], pd, U("#f0a830"));
  } },
  pez: { name: "Pez", tex: 32, desc: "Cuerpo, aletas y cola con hueso propio.", icon: "wand", build() {
    const cu = G("cuerpo", [0, 5, 0]);
    C("cuerpo", [-2, 3, -3], [2, 8, 5], cu, U("#5aa86a"));
    C("cabeza", [-2, 3, -6], [2, 8, -3], cu, U("#6fbd7e"));
    C("aleta_dorsal", [-0.5, 8, -2], [0.5, 11, 4], cu, U("#3f7f50"));
    const co = G("cola", [0, 5, 5]);
    C("cola", [-0.5, 3, 5], [0.5, 9, 10], co, U("#3f7f50"));
    const al = G("aleta_izq", [2, 4, -1]);
    C("aleta_izq", [2, 3, -2], [5, 4, 1], al, U("#3f7f50"));
    const ar = G("aleta_der", [-2, 4, -1]);
    C("aleta_der", [-5, 3, -2], [-2, 4, 1], ar, U("#3f7f50"));
  } },
  arbol: { name: "\xC1rbol", tex: 32, desc: "Tronco y copa escalonada.", icon: "cube", build() {
    C("tronco", [-2, 0, -2], [2, 12, 2], null, U("#7a5538"));
    C("copa_baja", [-6, 12, -6], [6, 18, 6], null, U("#4d9a45"));
    C("copa_media", [-4, 18, -4], [4, 23, 4], null, U("#5db053"));
    C("copa_alta", [-2, 23, -2], [2, 26, 2], null, U("#6cc462"));
  } },
  casa: { name: "Casa", tex: 64, desc: "Paredes, techo escalonado, puerta y ventanas.", icon: "box", build() {
    C("paredes", [-12, 0, -12], [12, 14, 12], null, U("#e4d3b0"));
    C("techo_1", [-14, 14, -14], [14, 18, 14], null, U("#b8483a"));
    C("techo_2", [-10, 18, -10], [10, 22, 10], null, U("#a63f32"));
    C("techo_3", [-6, 22, -6], [6, 26, 6], null, U("#923629"));
    C("puerta", [-3, 0, -12.5], [3, 10, -12], null, U("#6b4a2f"));
    C("ventana_izq", [-9, 6, -12.5], [-5, 10, -12], null, U("#9fd3ea"));
    C("ventana_der", [5, 6, -12.5], [9, 10, -12], null, U("#9fd3ea"));
  } },
  espada: { name: "Espada", tex: 32, desc: "Hoja, guarda, empu\xF1adura y pomo.", icon: "line", build() {
    C("hoja", [-1, 10, -0.5], [1, 30, 0.5], null, U("#c9d4e2"));
    C("guarda", [-4, 8, -1], [4, 10, 1], null, U("#e0b040"));
    C("empunadura", [-0.75, 2, -0.75], [0.75, 8, 0.75], null, U("#6b4a2f"));
    C("pomo", [-1.5, 0, -1.5], [1.5, 2, 1.5], null, U("#e0b040"));
  } },
  mochila: { name: "Mochila", tex: 32, desc: "Cuerpo, solapa, bolsillo frontal y tirantes.", icon: "box", build() {
    C("cuerpo", [-5, 0, -3], [5, 14, 3], null, U("#7aa86a"));
    C("solapa", [-5.5, 10, -3.5], [5.5, 16, 3.5], null, U("#5f8a52"));
    C("bolsillo", [-4, 1, -4.5], [4, 7, -3], null, U("#e4c26e"));
    C("tirante_izq", [2.5, 2, 3], [3.5, 14, 4.5], null, U("#3d5a35"));
    C("tirante_der", [-3.5, 2, 3], [-2.5, 14, 4.5], null, U("#3d5a35"));
  } },
  cofre: { name: "Cofre", tex: 32, desc: "Base, tapa con bisagra y cerradura.", icon: "box", build() {
    C("base", [-7, 0, -7], [7, 10, 7], null, U("#a8743c"));
    const tp = G("tapa", [0, 10, 7]);
    C("tapa", [-7, 10, -7], [7, 15, 7], tp, U("#b98448"));
    C("cerradura", [-1, 8, -8], [1, 12, -7], tp, U("#e0b040"));
  } },
  cubo: { name: "Cubo suelto", tex: 16, desc: "Un solo cubo de 8\xD78\xD78 para empezar de cero.", icon: "cube", build() {
    C("cubo", [-4, 0, -4], [4, 8, 4], null);
  } },
  vacio: { name: "Proyecto vac\xEDo", desc: "Escena sin nada.", icon: "file", build() {
  } }
};
function loadTemplate(key, mode) {
  const T = TEMPLATES[key];
  if (!T) return;
  mode = mode || "replace";
  if (mode !== "add") resetScene(T.name);
  const before = new Set(Object.keys(S.elements));
  T.build();
  if (key !== "vacio") bakeNew(before, T.tex);
  finishBuild(mode, before);
}
function buildFromSpec(spec, mode) {
  if (!spec || !Array.isArray(spec.bones)) throw new Error("el modelo no trae huesos (\xABbones\xBB)");
  mode = mode || "replace";
  const num3 = (a) => Array.isArray(a) && a.length === 3 && a.every((v) => Number.isFinite(+v)) ? a.map((v) => clamp(+v, -512, 512)) : null;
  const hexOk = (h) => typeof h === "string" && /^#[0-9a-f]{6}$/i.test(h);
  if (mode !== "add") resetScene(String(spec.name || "Modelo IA").slice(0, 40));
  const before = new Set(Object.keys(S.elements));
  const created = {};
  let count = 0;
  const addCubes = (list, gid) => (list || []).forEach((c) => {
    if (count >= 120) return;
    const f = num3(c.from), t = num3(c.to);
    if (!f || !t) return;
    const from = [0, 1, 2].map((i) => Math.min(f[i], t[i])), to = [0, 1, 2].map((i) => Math.max(f[i], t[i]));
    const base = hexOk(c.color) ? c.color : "#c9d4e8", cols = uniformColors(base);
    if (c.faces && typeof c.faces === "object") DIRS.forEach((d) => {
      if (hexOk(c.faces[d])) cols[d] = c.faces[d];
    });
    C(String(c.name || "cubo").slice(0, 32), from, to, gid, { colors: cols });
    count++;
  });
  let pending = spec.bones.slice(0, 60), guard = 0;
  while (pending.length && guard++ < 80) {
    const rest = [];
    for (const b of pending) {
      const pn = b.parent || null;
      if (pn && !created[pn] && pending.some((x) => x.name === pn && x !== b)) {
        rest.push(b);
        continue;
      }
      const gid = G(uniqueName(String(b.name || "hueso").slice(0, 32).replace(/\s+/g, "_")), num3(b.pivot) || [0, 0, 0], pn && created[pn] || null);
      created[b.name] = gid;
      addCubes(b.cubes, gid);
    }
    if (rest.length === pending.length) {
      rest.forEach((b) => {
        b.parent = null;
      });
    }
    pending = rest;
  }
  addCubes(spec.cubes, null);
  if (!count) {
    if (mode !== "add") resetScene("Modelo");
    throw new Error("no se cre\xF3 ning\xFAn cubo");
  }
  bakeNew(before, spec.texture && [16, 32, 64, 128].includes(+spec.texture) ? +spec.texture : 32);
  finishBuild(mode, before);
  return count;
}
let SAMPLE = null, SAMPLE_IMG = false;
async function initSample() {
  try {
    SAMPLE = window.claude && claude.use ? await claude.use("sample") : null;
    if (SAMPLE) {
      const l = await SAMPLE.limits().catch(() => null);
      SAMPLE_IMG = !!(l && l.images);
    }
  } catch (e) {
    SAMPLE = null;
  }
  if (!$("#modal").hidden && LIB.tab === "ai") renderLib();
}
const AI_ERR = { not_granted: "Para generar modelos hay que permitir que esta p\xE1gina use Claude.", sampling_disabled: "Claude no est\xE1 disponible en esta cuenta.", rate_limited: "Demasiadas peticiones o l\xEDmite de uso alcanzado. Prueba m\xE1s tarde.", invalid_json: "La respuesta no fue un modelo v\xE1lido. Prueba con una descripci\xF3n m\xE1s simple.", empty_completion: "No hubo respuesta. Prueba otra vez con otra descripci\xF3n.", refused: "Claude no pudo generar eso. Cambia la descripci\xF3n.", session_expired: "Tu sesi\xF3n caduc\xF3. Vuelve a entrar en Claude.", image_rejected: "No se pudo usar esa imagen. Prueba con otra (JPG, PNG o WebP).", prompt_too_large: "La descripci\xF3n es demasiado larga." };
async function generateAI() {
  const st = $("#aiStat");
  const setSt = (t, err) => {
    if (st) {
      st.textContent = t;
      st.classList.toggle("err", !!err);
    }
  };
  if (!SAMPLE) {
    setSt("Esta funci\xF3n solo est\xE1 disponible dentro de Claude.", true);
    return;
  }
  const desc = LIB.prompt.trim();
  if (!desc && !LIB.img) {
    setSt("Escribe qu\xE9 quieres crear o adjunta una imagen de referencia.", true);
    return;
  }
  const H = +LIB.size || 32, N = { bajo: 14, medio: 28, alto: 48 }[LIB.detail] || 28;
  const ex = '{"name":"zorro","bones":[{"name":"cuerpo","pivot":[0,8,0],"parent":null,"cubes":[{"name":"torso","from":[-3,5,-6],"to":[3,11,5],"color":"#d9772b","faces":{"down":"#f3e6d3"}}]},{"name":"cabeza","pivot":[0,9,-6],"parent":"cuerpo","cubes":[{"name":"craneo","from":[-3,7,-11],"to":[3,13,-5],"color":"#d9772b","faces":{"north":"#f3e6d3"}}]}]}';
  const prompt = "Eres un modelador 3D de bloques para Minecraft Bedrock (estilo Blockbench). " + (desc ? "Dise\xF1a: \xAB" + desc + "\xBB." : "Dise\xF1a el objeto de la imagen adjunta.") + (LIB.img ? " Usa la imagen adjunta como referencia de forma y colores." : "") + "\n\nReglas:\n- Unidades en p\xEDxeles (16 px = 1 bloque). Eje Y hacia arriba. El modelo mira hacia -Z, est\xE1 centrado en X=0 y Z=0 y apoya sus pies o su base en Y=0.\n- Altura total aproximada: " + H + " px. Usa como m\xE1ximo " + N + ' cubos.\n- Agrupa los cubos en huesos con el pivote en la articulaci\xF3n natural (hombros, caderas, cuello, cola, bisagra\u2026). Un hueso puede tener "parent" con el nombre de otro hueso, o null.\n- Cada cubo lleva "from" [x,y,z] y "to" [x,y,z] con from menor que to en cada eje, y un "color" hex. Opcional: "faces" con colores por cara (north,south,east,west,up,down) para ojos, boca, detalles.\n- Para aletas, hojas o l\xE1minas usa un cubo de 0.5 a 1 px de grosor.\n- Nombres en espa\xF1ol, en min\xFAsculas y sin espacios (usa guion bajo).\n- Usa colores variados y con car\xE1cter, no un solo color.\n\nResponde SOLO con JSON, sin texto extra, con este formato (ejemplo reducido):\n' + ex;
  const ctl = new AbortController();
  LIB.ctl = ctl;
  LIB.busy = true;
  setBusy(true);
  setSt("Pensando\u2026");
  try {
    const opts = { signal: ctl.signal, cache: false, modelTier: "default", onText: ({ text }) => setSt("Escribiendo el modelo\u2026 " + text.length + " caracteres") };
    if (LIB.img && SAMPLE_IMG) opts.images = [LIB.img];
    const spec = await SAMPLE.json(prompt, opts);
    const n = buildFromSpec(spec, LIB.mode);
    LIB.busy = false;
    closeModal();
    toast("Modelo generado: " + n + " cubos. Ajusta lo que quieras.");
  } catch (e) {
    LIB.busy = false;
    setBusy(false);
    if (e && e.code === "cancelled") setSt("Cancelado.");
    else setSt(e && AI_ERR[e.code] || e && e.message || "No se pudo generar el modelo.", true);
  }
}
function setBusy(b) {
  const g = $("#aiGo"), s = $("#aiStop");
  if (g) g.disabled = b;
  if (s) s.hidden = !b;
}
const LIB = { tab: "tpl", mode: "replace", prompt: "", detail: "medio", size: "32", busy: false, ctl: null, img: null };
function openLibrary(tab) {
  LIB.tab = tab || LIB.tab;
  LIB.mode = Object.keys(S.elements).length ? LIB.mode : "replace";
  openModal("Biblioteca de modelos", '<div id="libBody"></div>');
  renderLib();
}
function renderLib() {
  const b = $("#libBody");
  if (!b) return;
  const T = [["tpl", "Plantillas", "cube"], ["ai", "Generar con IA", "sparkles"], ["load", "Cargar", "upload"], ["mine", "Mis modelos", "save"]];
  let h = '<div class="tabs">' + T.map((t) => '<button data-ltab="' + t[0] + '" class="' + (LIB.tab === t[0] ? "on" : "") + '">' + icon(t[2], "sm") + "<span>" + t[1] + "</span></button>").join("") + "</div>";
  const hasScene = Object.keys(S.elements).length > 0;
  if (hasScene && LIB.tab !== "mine") h += '<div class="row wrap" style="margin-bottom:12px"><span class="lbl" style="min-width:auto">Al cargar:</span><button class="chip' + (LIB.mode === "replace" ? " on" : "") + '" data-lmode="replace">Reemplazar la escena</button><button class="chip' + (LIB.mode === "add" ? " on" : "") + '" data-lmode="add">A\xF1adir a la escena</button></div>';
  if (LIB.tab === "tpl") {
    h += '<div class="cards">' + Object.keys(TEMPLATES).map((k) => '<button class="card" data-tpl="' + k + '">' + icon(TEMPLATES[k].icon) + "<b>" + esc(TEMPLATES[k].name) + "</b><span>" + esc(TEMPLATES[k].desc) + "</span></button>").join("") + "</div>";
  } else if (LIB.tab === "ai") {
    const ok = !!SAMPLE;
    h += '<div class="sec"><h4>Describe tu modelo</h4><textarea class="txt" id="aiPrompt" rows="4" placeholder="Ej: un zorro peque\xF1o con cola grande, orejas puntiagudas y patas oscuras" ' + (ok ? "" : "disabled") + ">" + esc(LIB.prompt) + '</textarea><div class="chips" style="margin-top:8px">' + ["Zorro", "Robot peque\xF1o", "Casa de aldea", "Espada de fuego", "Drag\xF3n beb\xE9", "Tortuga"].map((x) => '<button class="chip" data-ex="' + x + '">' + x + "</button>").join("") + '</div></div><div class="sec"><h4>Opciones</h4><div class="row"><span class="lbl" style="min-width:70px">Detalle</span><select class="sel" id="aiDetail"><option value="bajo">Bajo (\u224814 cubos)</option><option value="medio">Medio (\u224828 cubos)</option><option value="alto">Alto (\u224848 cubos)</option></select></div><div class="row"><span class="lbl" style="min-width:70px">Tama\xF1o</span><select class="sel" id="aiSize"><option value="16">Peque\xF1o (16 px)</option><option value="32">Mediano (32 px)</option><option value="64">Grande (64 px)</option></select></div>' + (SAMPLE_IMG ? '<div class="row"><span class="lbl" style="min-width:70px">Referencia</span><label class="btn sm" style="cursor:pointer">' + icon("image", "sm") + '<span id="aiImgName">' + (LIB.img ? esc(LIB.img.name || "imagen") : "Adjuntar imagen") + '</span><input type="file" id="aiImg" accept="image/png,image/jpeg,image/webp" hidden></label>' + (LIB.img ? '<button class="btn sm ghost" data-aiimg-clear>Quitar</button>' : "") + "</div>" : "") + '</div><div class="row wrap"><button class="btn pri" id="aiGo"' + (ok ? "" : " disabled") + ">" + icon("sparkles", "sm") + 'Generar modelo</button><button class="btn ghost" id="aiStop" hidden>Detener</button></div><div class="stat" id="aiStat">' + (ok ? "" : "FireCode AI no est\xE1 configurada.") + '</div><p class="hint" style="margin:10px 0 0">FireCode AI propone huesos, cubos, colores o animaciones; despu\xE9s lo ajustas a mano. Se usa el mismo servicio configurado en el editor (Ajustes de FireCode AI).</p>';
  } else if (LIB.tab === "load") {
    h += '<button class="drop" id="dz">' + icon("upload") + '<b>Suelta un archivo aqu\xED o toca para elegirlo</b><span class="hint">.firedex.json \xB7 .bbmodel (Blockbench) \xB7 .geo.json (Bedrock) \xB7 imagen PNG</span></button><div class="sec" style="margin-top:16px"><h4>Pegar JSON</h4><textarea class="txt" id="pasteTa" rows="4" placeholder="Pega aqu\xED un proyecto, un .geo.json, un .bbmodel o un modelo con \xABbones\xBB"></textarea><div class="row wrap" style="margin-top:8px"><button class="btn pri" id="pasteGo">' + icon("check", "sm") + 'Importar texto</button><button class="btn" id="pngGo">' + icon("image", "sm") + 'Importar textura PNG</button></div></div><p class="hint" style="margin:0">Los archivos tambi\xE9n se pueden arrastrar a cualquier parte del editor. Si importas una geometr\xEDa sin textura, selecciona los cubos y carga un PNG para texturizarla.</p>';
  } else {
    const L = libList();
    h += '<div class="row"><input class="txt" id="mineName" value="' + esc(S.name) + '" maxlength="40" aria-label="Nombre"><button class="btn pri" id="mineSave">' + icon("save", "sm") + "Guardar actual</button></div>";
    h += L.length ? L.map((it) => '<div class="lib"><div class="li"><b>' + esc(it.name) + "</b><span>" + it.cubes + " cubos \xB7 " + new Date(it.ts).toLocaleDateString() + '</span></div><button class="btn sm" data-mopen="' + it.id + '">Abrir</button><button class="btn sm" data-madd="' + it.id + '">A\xF1adir</button><button class="ibtn" data-mdel="' + it.id + '" aria-label="Borrar">' + icon("trash", "sm") + "</button></div>").join("") : '<div class="empty"><b>Todav\xEDa no guardaste modelos</b>Se guardan solo en este navegador. Para llevarlos a otro dispositivo, usa Archivo \u25B8 Guardar.</div>';
  }
  b.innerHTML = h;
  const sd = $("#aiDetail");
  if (sd) sd.value = LIB.detail;
  const ss = $("#aiSize");
  if (ss) ss.value = LIB.size;
  if (LIB.busy) setBusy(true);
}
function initModal() {
  const m = $("#modal");
  m.addEventListener("click", (e) => {
    if (e.target.id === "modal" || e.target.closest("[data-close]")) {
      closeModal();
      return;
    }
    const t = e.target;
    let x;
    if (x = t.closest("[data-ltab]")) {
      LIB.tab = x.dataset.ltab;
      renderLib();
      return;
    }
    if (x = t.closest("[data-lmode]")) {
      LIB.mode = x.dataset.lmode;
      renderLib();
      return;
    }
    if (x = t.closest("[data-tpl]")) {
      const k = x.dataset.tpl, mode = LIB.mode;
      closeModal();
      loadTemplate(k, mode);
      toast(mode === "add" ? "Plantilla a\xF1adida" : "Plantilla cargada");
      return;
    }
    if (x = t.closest("[data-ex]")) {
      LIB.prompt = x.dataset.ex;
      const ta = $("#aiPrompt");
      if (ta) ta.value = LIB.prompt;
      return;
    }
    if (t.closest("[data-aiimg-clear]")) {
      LIB.img = null;
      renderLib();
      return;
    }
    if (t.closest("#aiGo")) {
      generateAI();
      return;
    }
    if (t.closest("#aiStop")) {
      try {
        LIB.ctl.abort();
      } catch (e2) {
      }
      return;
    }
    if (t.closest("#dz")) {
      openFileDialog(LIB.mode);
      return;
    }
    if (t.closest("#pasteGo")) {
      const v = $("#pasteTa").value.trim();
      if (!v) {
        toast("Pega primero el JSON");
        return;
      }
      closeModal();
      importText(v, LIB.mode);
      return;
    }
    if (t.closest("#pngGo")) {
      closeModal();
      importPngDialog();
      return;
    }
    if (t.closest("#mineSave")) {
      if (libSave($("#mineName").value.trim())) renderLib();
      return;
    }
    if (x = t.closest("[data-mopen]")) {
      const id = x.dataset.mopen;
      closeModal();
      libOpen(id, "replace");
      return;
    }
    if (x = t.closest("[data-madd]")) {
      const id = x.dataset.madd;
      closeModal();
      libOpen(id, "add");
      return;
    }
    if (x = t.closest("[data-mdel]")) {
      libWrite(libList().filter((q) => q.id !== x.dataset.mdel));
      renderLib();
      return;
    }
  });
  m.addEventListener("input", (e) => {
    if (e.target.id === "aiPrompt") LIB.prompt = e.target.value;
  });
  m.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "aiDetail") LIB.detail = t.value;
    else if (t.id === "aiSize") LIB.size = t.value;
    else if (t.id === "aiImg") {
      LIB.img = t.files[0] || null;
      renderLib();
    }
  });
  m.addEventListener("dragover", (e) => {
    const z = e.target.closest("#dz");
    if (z) {
      e.preventDefault();
      z.classList.add("over");
    }
  });
  m.addEventListener("dragleave", (e) => {
    const z = e.target.closest("#dz");
    if (z) z.classList.remove("over");
  });
  m.addEventListener("drop", (e) => {
    const z = e.target.closest("#dz");
    if (z) {
      e.preventDefault();
      e.stopPropagation();
      z.classList.remove("over");
      const f = e.dataTransfer.files[0];
      if (f) {
        closeModal();
        handleFile(f, LIB.mode);
      }
    }
  });
}
function initDrop() {
  document.addEventListener("dragover", (e) => {
    if (e.dataTransfer && [...e.dataTransfer.types || []].includes("Files")) e.preventDefault();
  });
  document.addEventListener("drop", (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    handleFile(f);
  });
}
function addDemoAnims() {
}
function openSettings() {
  openModal("Ajustes", '<div class="sec"><h4>Modelado</h4><div class="row"><span class="lbl" style="min-width:110px">Ajuste de posici\xF3n</span><select class="sel" id="sPos"><option value="0">Libre</option><option value=".25">0,25 px</option><option value=".5">0,5 px</option><option value="1">1 px</option><option value="2">2 px</option><option value="4">4 px</option></select></div><div class="row"><span class="lbl" style="min-width:110px">Ajuste de rotaci\xF3n</span><select class="sel" id="sRot"><option value="0">Libre</option><option value="1">1\xB0</option><option value="5">5\xB0</option><option value="15">15\xB0</option><option value="22.5">22,5\xB0</option><option value="45">45\xB0</option></select></div><div class="row"><label class="row" style="margin:0;gap:8px"><input type="checkbox" id="sAuto">Colores distintos en cada cara de un cubo nuevo</label></div><div class="row"><label class="row" style="margin:0;gap:8px"><input type="checkbox" id="sEdges">Contorno fino en los cubos</label></div></div><div class="sec"><h4>Animaci\xF3n</h4><div class="row"><span class="lbl" style="min-width:110px">Cuadros por segundo</span><input class="txt" id="sFps" type="number" min="1" max="120" value="' + S.set.fps + '"></div><div class="row"><label class="row" style="margin:0;gap:8px"><input type="checkbox" id="sKey">Crear keyframe autom\xE1tico al mover (desactivado por defecto)</label></div></div><div class="sec"><h4>Datos</h4><div class="row wrap"><button class="btn danger" id="sWipe">Borrar copia autom\xE1tica</button></div><div class="hint">El proyecto se guarda solo en este navegador. Usa Archivo \u25B8 Guardar para tener un archivo.</div></div>', '<button class="btn pri" data-close>Listo</button>');
  $("#sPos").value = String(S.set.snapPos);
  $("#sRot").value = String(S.set.snapRot);
  $("#sAuto").checked = S.set.autoColor;
  $("#sEdges").checked = S.set.edges;
  $("#sKey").checked = !!S.set.autokey;
  const d = $(".dlg");
  d.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "sPos") S.set.snapPos = parseFloat(t.value);
    else if (t.id === "sRot") S.set.snapRot = parseFloat(t.value);
    else if (t.id === "sAuto") S.set.autoColor = t.checked;
    else if (t.id === "sEdges") setEdges(t.checked);
    else if (t.id === "sKey") {
      S.set.autokey = t.checked;
      renderTools();
    } else if (t.id === "sFps") {
      S.set.fps = clamp(parseInt(t.value, 10) || 20, 1, 120);
      renderTimeline();
      renderAnimPanel();
    }
  });
  $("#sWipe").onclick = () => {
    try {
      localStorage.removeItem("firedex.autosave");
    } catch (e) {
    }
    toast("Copia autom\xE1tica borrada");
  };
}
function openHelp() {
  const K = [["Mover / Rotar / Escalar", "G \xB7 R \xB7 S"], ["Seleccionar", "V"], ["Nuevo cubo", "Ctrl+B"], ["Agrupar", "Ctrl+G"], ["Duplicar", "Ctrl+D"], ["Copiar \xB7 Pegar", "Ctrl+C \xB7 Ctrl+V"], ["Eliminar", "Supr"], ["Deshacer \xB7 Rehacer", "Ctrl+Z \xB7 Ctrl+Y"], ["Mover con teclado", "Flechas \xB7 Re P\xE1g \xB7 Av P\xE1g"], ["Encuadrar", "F"], ["Vistas", "1 2 3 4 5 6 \xB7 0"], ["Pincel \xB7 Borrador \xB7 Relleno \xB7 Gotero", "B \xB7 E \xB7 F \xB7 I"], ["Reproducir animaci\xF3n", "Espacio"], ["A\xF1adir keyframe", "K"], ["Orbitar \xB7 Desplazar \xB7 Zoom", "Clic der. \xB7 Clic central / Shift \xB7 Rueda"]];
  openModal("Ayuda y atajos", '<div class="sec"><h4>C\xF3mo se trabaja</h4><p class="hint" style="margin:0 0 6px"><b>Modelar:</b> a\xF1ade cubos, agr\xFApalos en huesos y ajusta pivotes. Cada cara tiene su propio color y su rect\xE1ngulo UV.<br><b>Pintar:</b> pinta sobre el modelo o sobre la textura. Usa capas, efectos y paletas.<br><b>Animar:</b> crea una animaci\xF3n vac\xEDa, elige un hueso, mueve el tiempo y arrastra el gizmo para posar; el keyframe solo se guarda al pulsar \u25C7 (o K). Nada se anima solo.</p></div><div class="sec"><h4>Pantalla t\xE1ctil</h4><p class="hint" style="margin:0 0 6px">Un dedo gira la vista o usa el gizmo \xB7 dos dedos acercan y mueven \xB7 el bot\xF3n de la mano fija el modo navegar \xB7 las pesta\xF1as de abajo abren los paneles y se pueden arrastrar desde la barrita.</p></div><div class="sec"><h4>Teclado y rat\xF3n</h4><table class="keys"><tbody>' + K.map((k) => "<tr><td>" + esc(k[0]) + '</td><td><span class="kbd">' + esc(k[1]) + "</span></td></tr>").join("") + '</tbody></table></div><div class="sec"><h4>Exportar</h4><p class="hint" style="margin:0">La geometr\xEDa y la animaci\xF3n siguen el formato de Minecraft Bedrock. Comprueba el resultado en Blockbench o en el juego antes de publicarlo: las animaciones solo cubren huesos (grupos).</p></div>', '<button class="btn pri" data-close>Entendido</button>');
}
function initKeys() {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#modal").hidden) {
        closeModal();
        return;
      }
      closeMenu();
      if (document.activeElement && document.activeElement.blur && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) document.activeElement.blur();
      else if (S.sel.length) selectIds([]);
      return;
    }
    const tg = e.target;
    if (tg && (/INPUT|SELECT|TEXTAREA/.test(tg.tagName) || tg.isContentEditable)) {
      if (e.key === "Enter" && tg.tagName === "INPUT" && tg.type === "number") tg.blur();
      return;
    }
    if (!$("#modal").hidden) return;
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    let h = true;
    if (ctrl) {
      if (k === "z") e.shiftKey ? redo() : undo();
      else if (k === "y") redo();
      else if (k === "c") opCopy();
      else if (k === "v") opPaste();
      else if (k === "d") opDuplicate();
      else if (k === "a") selectIds(Object.keys(S.elements));
      else if (k === "b") opAddCube();
      else if (k === "g") opAddGroup();
      else if (k === "s") doSave();
      else if (k === "o") openFileDialog();
      else h = false;
    } else if (e.altKey) {
      h = false;
    } else if (k === "delete" || k === "backspace") {
      if (S.mode === "animate" && S.selKf) {
        delSelKf();
      } else opDelete();
    } else if (k === " ") {
      if (S.mode === "animate") togglePlay();
      else h = false;
    } else if (k === "k" && S.mode === "animate") kfHere();
    else if (S.mode === "paint" && "beifulo".includes(k) && k.length === 1) {
      const m = { b: "brush", e: "eraser", f: "fill", i: "picker", l: "line", u: "rect", o: "ellipse" };
      if (m[k]) setTool(m[k]);
      else h = false;
    } else if (k === "v") setTool("select");
    else if (k === "g" && S.mode !== "paint") setTool("move");
    else if (k === "r" && S.mode !== "paint") setTool("rotate");
    else if (k === "s" && S.mode !== "paint") setTool("resize");
    else if (k === "f") frameAll();
    else if ("1234560".includes(k) && k.length === 1) {
      setView({ 1: "front", 2: "back", 3: "left", 4: "right", 5: "top", 6: "bottom", 0: "iso" }[k]);
    } else if (k === "arrowleft") opNudge(0, -1, e.shiftKey);
    else if (k === "arrowright") opNudge(0, 1, e.shiftKey);
    else if (k === "arrowup") opNudge(2, -1, e.shiftKey);
    else if (k === "arrowdown") opNudge(2, 1, e.shiftKey);
    else if (k === "pageup") opNudge(1, 1, e.shiftKey);
    else if (k === "pagedown") opNudge(1, -1, e.shiftKey);
    else h = false;
    if (h) e.preventDefault();
  });
}
function curThemeDark() {
  const d = document.documentElement.dataset.theme;
  if (d) return d === "dark";
  return window.matchMedia("(prefers-color-scheme:dark)").matches;
}
function syncThemeIcon() {
  $("#bTheme").innerHTML = icon(curThemeDark() ? "sun" : "moon");
}
function toggleTheme() {
  const next = curThemeDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem("firedex.theme", next);
  } catch (e) {
  }
  applyTheme3D();
  syncThemeIcon();
  drawUV();
}
