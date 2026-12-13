function replaceTexture(img, name, t) {
  t = t || curTexObj() || S.textures[0];
  if (!t) {
    importTexture(img, name);
    return;
  }
  const w = clamp(img.naturalWidth || img.width, 1, 1024), h = clamp(img.naturalHeight || img.height, 1, 1024);
  t.w = w;
  t.h = h;
  const l = { id: uid(), name: "Imagen", canvas: newCanvas(w, h), visible: true, opacity: 1 };
  l.canvas.getContext("2d").drawImage(img, 0, 0, w, h);
  t.layers = [l];
  t.noBake = true;
  if (name) t.name = name;
  setupTexObj(t);
  S.curTex = t.id;
  S.curLayer = l.id;
  Object.values(S.elements).forEach((e) => {
    if (e.boxUv && DIRS.some((d) => e.faces[d].tex === t.id)) syncBox(e);
  });
  clearMats();
  rebuildScene();
  commit();
  refreshAll();
  if (typeof scheduleSave === "function") scheduleSave();
}
function texDataURL(t) {
  flushTex();
  return t.comp.toDataURL("image/png");
}
function pickImageFile() {
  return new Promise((res) => {
    const f = document.createElement("input");
    f.type = "file";
    f.accept = "image/png,image/jpeg,image/webp,image/*";
    f.onchange = () => res(f.files[0] || null);
    f.click();
  });
}
async function fileToImg(file) {
  const u = URL.createObjectURL(file);
  try {
    return await loadImg(u);
  } finally {
    URL.revokeObjectURL(u);
  }
}
function openTextureDialog() {
  const t = curTexObj() || S.textures[0];
  const proj = typeof FDP !== "undefined" && FDP.project ? treeFiles(FDP.project.root).filter((f) => /\.(png|jpe?g|webp)$/i.test(f.node.name) && /^data:image/.test(f.node.content || "")) : [];
  const linked = new Set((FDP && FDP.links && FDP.links.tex || []).map((n) => n.id));
  const cur = FDP && FDP.texNode ? FDP.texNode.id : null;
  proj.sort((a, b) => linked.has(b.node.id) - linked.has(a.node.id) || a.path.localeCompare(b.path));
  const prev = t ? texDataURL(t) : "";
  const list = linkStatus("tex") + (proj.length ? '<div class="sec"><h4>Texturas del proyecto</h4><div class="texgrid">' + proj.map((f, i) => '<button class="texpick' + (f.node.id === cur ? " on" : "") + '" data-tp="' + i + '"><img src="' + f.node.content + '" alt=""><b>' + esc(f.node.name) + "</b><span>" + esc(f.path) + "</span>" + (linked.has(f.node.id) ? "<em>Vinculada</em>" : "") + "</button>").join("") + "</div></div>" : '<div class="empty"><b>Sin texturas en el proyecto</b>Sube un PNG al proyecto o usa \u00ABReemplazar con una imagen\u00BB.</div>');
  openModal(
    "Textura del modelo",
    '<div class="texcur"><div class="texprev" id="texDrop">' + (prev ? '<img src="' + prev + '" alt="">' : "<span>Sin textura</span>") + '</div><div class="texinfo"><b>' + esc(t ? t.name : "Sin textura") + "</b><span>" + (t ? t.w + " \xD7 " + t.h + " px" : "Importa o crea una") + "</span>" + (FDP && FDP.texNode ? "<span>Archivo: " + esc(relPathSafe(FDP.texNode)) + "</span>" : "") + '<div class="row wrap" style="margin-top:10px"><button class="btn pri" id="texRep">' + icon("upload", "sm") + 'Reemplazar con una imagen</button><button class="btn" id="texNew">' + icon("plus", "sm") + 'Nueva en blanco</button><button class="btn ghost" id="texDl">' + icon("download", "sm") + 'Descargar PNG</button></div><p class="hint" style="margin:8px 0 0">Tambi\xE9n puedes arrastrar una imagen sobre la vista previa. El tama\xF1o de la nueva imagen se adopta y las UV se mantienen.</p></div></div>' + list,
    '<button class="btn pri" data-close>Listo</button>'
  );
  const apply = async (file) => {
    if (!file) return;
    try {
      replaceTexture(await fileToImg(file), file.name.replace(/\.[^.]+$/, ""), t);
      toast("Textura reemplazada");
      closeModal();
      openTextureDialog();
    } catch (e) {
      toast("No se pudo leer la imagen");
    }
  };
  $("#texRep").onclick = async () => apply(await pickImageFile());
  $("#texNew").onclick = () => {
    const s = +prompt("Tama\xF1o (px, cuadrado)", t ? Math.max(t.w, t.h) : 64);
    if (!s) return;
    const n = makeTexture(t && t.name || "textura", clamp(s, 1, 1024), clamp(s, 1, 1024));
    n.noBake = true;
    S.textures.push(n);
    S.curTex = n.id;
    S.curLayer = n.layers[0].id;
    Object.values(S.elements).forEach((e) => DIRS.forEach((d) => {
      e.faces[d].tex = n.id;
    }));
    clearMats();
    rebuildScene();
    commit();
    refreshAll();
    if (FDP) FDP.texId = n.id;
    closeModal();
    toast("Textura nueva");
  };
  $("#texDl").onclick = () => {
    if (t) saveFile((t.name || "textura") + ".png", dataToBlob(texDataURL(t)));
  };
  const drop = $("#texDrop");
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.add("over");
  }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("over")));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer.files[0];
    if (f && /^image\//.test(f.type)) apply(f);
  });
  drop.addEventListener("click", async () => apply(await pickImageFile()));
  $$(".texpick").forEach((b) => b.onclick = async () => {
    const f = proj[+b.dataset.tp];
    const img = await loadImg(f.node.content);
    replaceTexture(img, f.node.name.replace(/\.\w+$/, ""), t);
    FDP.texNode = f.node;
    FDP.manual = Object.assign(FDP.manual || {}, { tex: true });
    if (typeof scheduleSave === "function") scheduleSave();
    toast("Ahora usa \xAB" + f.node.name + "\xBB");
    closeModal();
    openTextureDialog();
  });
}
function relPathSafe(n) {
  try {
    return relPath(n);
  } catch (e) {
    return n.name;
  }
}
function dataToBlob(url) {
  const p = url.split(","), m = /:(.*?);/.exec(p[0])[1], b = atob(p[1]), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new Blob([u], { type: m });
}

function linkStatus(kind) {
  if (typeof FDP === "undefined" || !FDP.project) return "";
  const L = FDP.links || {}, D = FDP.detected || {}, M = FDP.manual || {};
  const isTex = kind === "tex";
  let t, c;
  if (M[kind]) {
    t = "Asignada manualmente y guardada en el proyecto";
    c = "ok";
  } else if (isTex ? D.tex : D.anim) {
    t = "Detectada desde " + (L.entity ? (L.entity.kind || "entidad") + " \u00AB" + esc(L.entity.node.name) + "\u00BB" : "el proyecto");
    c = "ok";
  } else if (isTex ? D.guessTex : D.guessAnim) {
    t = "Sin archivo que la defina; se asign\u00F3 por el nombre del modelo. Puedes cambiarla";
    c = "wr";
  } else {
    t = "No se detect\u00F3 ning\u00FAn archivo que la defina. As\u00EDgnala manualmente";
    c = "wr";
  }
  return '<div class="lnkst ' + c + '"><span>' + esc(t) + "</span></div>";
}
function openAnimDialog() {
  if (typeof FDP === "undefined" || !FDP.project) {
    openModal("Animaciones", '<div class="empty"><b>Sin proyecto</b>Abre el modelador desde un .geo.json de un proyecto para vincular animaciones.</div>', '<button class="btn pri" data-close>Cerrar</button>');
    return;
  }
  const wanted = (FDP.links && FDP.links.anims) || {};
  const files = [];
  treeFiles(FDP.project.root).forEach((f) => {
    if (!/\.json$/i.test(f.node.name) || !/"animations"\s*:/.test(f.node.content || "")) return;
    let a;
    try {
      a = JSON.parse(f.node.content);
    } catch (e) {
      return;
    }
    if (!a.animations || typeof a.animations !== "object" || a["minecraft:client_entity"] || a["minecraft:attachable"] || /minecraft:(client_)?entity"/.test(f.node.content)) return;
    const names = Object.keys(a.animations);
    if (names.length) files.push({ f, names });
  });
  const inScene = (f, n) => S.anims.some((a) => a.name === n && (!a.src || a.src === f.node.id));
  const body = linkStatus("anim") + (files.length ? files.map((o, i) => '<div class="sec animf"><h4>' + esc(o.f.path) + "</h4>" + o.names.map((n, k) => '<label class="animrow"><input type="checkbox" data-f="' + i + '" data-n="' + k + '"' + (inScene(o.f, n) ? " checked" : "") + "><span>" + esc(n) + "</span>" + (wanted[n] ? "<em>Vinculada</em>" : "") + "</label>").join("") + "</div>").join("") : '<div class="empty"><b>Sin archivos de animaciones</b>Importa uno con Archivo \u203A Importar animaci\u00F3n o a\u00F1ade un .animation.json al proyecto.</div>');
  openModal("Animaciones del modelo", body, '<button class="btn" id="animLocal">Importar archivo\u2026</button><button class="btn pri" data-close>Listo</button>');
  const persist = () => {
    FDP.manual = Object.assign(FDP.manual || {}, { anim: true });
    S.curAnim = S.anims[0] && S.anims[0].id;
    commit();
    refreshAll();
    if (typeof scheduleSave === "function") scheduleSave();
  };
  $$(".animrow input").forEach((cb) => cb.onchange = () => {
    const o = files[+cb.dataset.f], n = o.names[+cb.dataset.n];
    if (cb.checked) {
      if (!inScene(o.f, n)) importAnimJSON(JSON.parse(o.f.node.content), true, new Set([n]), o.f.node.id);
      if (!FDP.animNode) FDP.animNode = o.f.node;
    } else {
      S.anims = S.anims.filter((a) => !(a.name === n && (!a.src || a.src === o.f.node.id)));
    }
    persist();
  });
  const lb = $("#animLocal");
  if (lb) lb.onclick = () => {
    closeModal();
    if (typeof doAct === "function") doAct("open");
  };
}
function askLinks(L, got) {
  if (typeof FDP === "undefined" || !FDP.project) return;
  const M = FDP.manual = FDP.manual || { tex: false, anim: false };
  if (M.asked || M.tex && M.anim) return;
  const explicitTex = L.tex.length === 1 && FDP.texNode === L.tex[0];
  const explicitAnim = got > 0 && Object.keys(L.anims).length > 0;
  const askTex = !M.tex && !explicitTex;
  const askAnim = !M.anim && !explicitAnim && (!L.entity || S.anims.length > 0);
  if (!askTex && !askAnim) return;
  const files = treeFiles(FDP.project.root);
  const pathOf = (id) => {
    const f = files.find((x) => x.node.id === id);
    return f ? f.path : "";
  };
  let tex = "";
  if (askTex) {
    tex = '<div class="sec"><h4>Textura</h4>' + (FDP.texNode ? '<div class="lkrow"><img src="' + FDP.texNode.content + '" alt=""><div><b>' + esc(FDP.texNode.name) + "</b><small>" + esc(pathOf(FDP.texNode.id)) + "</small><em>" + (L.entity ? "El archivo de la entidad no la define con claridad" : "Elegida por el parecido con el nombre del modelo") + "</em></div></div>" : '<div class="lkrow none"><div><b>No se encontró ninguna textura</b><small>Ningún archivo del proyecto la define para este modelo.</small></div></div>') + "</div>";
  }
  let an = "";
  if (askAnim) {
    const bySrc = {};
    S.anims.forEach((a) => {
      const k = a.src ? pathOf(a.src) || "archivo" : "sin archivo";
      (bySrc[k] = bySrc[k] || []).push(a.name);
    });
    const ks = Object.keys(bySrc);
    an = '<div class="sec"><h4>Animaciones</h4>' + (ks.length ? ks.map((k) => '<div class="lkrow"><div><b>' + esc(k) + "</b><small>" + esc(bySrc[k].slice(0, 6).join(", ")) + (bySrc[k].length > 6 ? " … +" + (bySrc[k].length - 6) : "") + "</small><em>" + (L.entity ? "La entidad no las enlaza" : "Elegidas por el parecido con el nombre del modelo") + "</em></div></div>").join("") : '<div class="lkrow none"><div><b>No se encontraron animaciones</b><small>Ningún archivo las enlaza con este modelo.</small></div></div>') + "</div>";
  }
  const found = !!(askTex && FDP.texNode) || ask2(askAnim);
  function ask2(a) {
    return a && S.anims.length > 0;
  }
  openModal(
    "¿Son estos los archivos correctos?",
    '<p class="hint" style="margin:0 0 10px">No pude confirmar con seguridad qué archivos usa este modelo. Revísalo; lo que elijas se guarda en el proyecto.</p>' + tex + an,
    (askTex ? '<button class="btn" id="lkTex">Cambiar textura</button>' : "") + (askAnim ? '<button class="btn" id="lkAnim">Cambiar animaciones</button>' : "") + '<button class="btn pri" id="lkOk">' + (found ? "Sí, son correctos" : "Seguir sin ellos") + "</button>"
  );
  const done = () => {
    M.asked = true;
    if (askTex) M.tex = true;
    if (askAnim) M.anim = true;
    if (typeof scheduleSave === "function") scheduleSave();
  };
  $("#lkOk").onclick = () => {
    done();
    closeModal();
  };
  const t = $("#lkTex"), a = $("#lkAnim");
  if (t) t.onclick = () => {
    M.asked = true;
    closeModal();
    openTextureDialog();
  };
  if (a) a.onclick = () => {
    M.asked = true;
    closeModal();
    openAnimDialog();
  };
}
